<?php
/**
 * Single logging entry point for the plugin.
 *
 * Writes through the WooCommerce logger (WooCommerce > Status > Logs, source
 * "trusteed") instead of PHP's error_log(). Messages and context are scrubbed
 * before they are written: secrets, tokens, authorization headers, e-mail
 * addresses and URL credentials/query strings never reach the log, and every
 * message is truncated.
 *
 * Never throws and never logs when WooCommerce (wc_get_logger) is unavailable.
 *
 * @package Trusteed
 * @since   2.5.14
 */

// Prevent direct access.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class Trusteed_Logger
 */
final class Trusteed_Logger {

	/**
	 * WooCommerce log source.
	 *
	 * @var string
	 */
	const SOURCE = 'trusteed';

	/**
	 * Maximum characters kept from a message or a context value.
	 *
	 * @var int
	 */
	const MAX_LENGTH = 500;

	/**
	 * Input is cut to this length before any scrubbing.
	 *
	 * @var int
	 */
	const PRE_SCRUB_LENGTH = 2000;

	/**
	 * Written instead of a message whose scrubbing failed.
	 *
	 * @var string
	 */
	const UNLOGGABLE = '[redacted: message not loggable]';

	/**
	 * Context keys whose value is never written.
	 *
	 * @var string
	 */
	const SENSITIVE_KEY_PATTERN = '/(secret|token|password|passwd|authorization|api[_-]?key|signature|cookie|bearer|credential|hmac|nonce|email)/i';

	/**
	 * Log an error.
	 *
	 * @param string $message Message (scrubbed).
	 * @param array  $context Optional scalar context (sensitive keys are redacted).
	 * @return void
	 */
	public static function error( string $message, array $context = array() ): void {
		self::write( 'error', $message, $context );
	}

	/**
	 * Log a warning.
	 *
	 * @param string $message Message (scrubbed).
	 * @param array  $context Optional scalar context.
	 * @return void
	 */
	public static function warning( string $message, array $context = array() ): void {
		self::write( 'warning', $message, $context );
	}

	/**
	 * Log an informational event.
	 *
	 * @param string $message Message (scrubbed).
	 * @param array  $context Optional scalar context.
	 * @return void
	 */
	public static function info( string $message, array $context = array() ): void {
		self::write( 'info', $message, $context );
	}

	/**
	 * Log a debug event. Only written when WP_DEBUG is on.
	 *
	 * @param string $message Message (scrubbed).
	 * @param array  $context Optional scalar context.
	 * @return void
	 */
	public static function debug( string $message, array $context = array() ): void {
		if ( ! ( defined( 'WP_DEBUG' ) && WP_DEBUG ) ) {
			return;
		}
		self::write( 'debug', $message, $context );
	}

	/**
	 * Scrub a free-text message: mask secrets, strip URL credentials and query
	 * strings, then truncate. Pure.
	 *
	 * @param string $message Raw message.
	 * @return string
	 */
	public static function scrub( string $message ): string {
		// Bound the work (and what a failing regex could leak) BEFORE scrubbing.
		$out = self::truncate( $message, self::PRE_SCRUB_LENGTH );

		$patterns = array(
			// URL userinfo and query string: https://user:pw@host/p?x=1 -> https://host/p.
			'#(https?://)[^/\s@]+@#i'                                   => '$1',
			'#(https?://[^\s?\#]+)\?[^\s]*#i'                           => '$1',
			// Authorization-style values.
			'/\b(Bearer|Basic)\s+[A-Za-z0-9._~+\/=-]+/i'                => '$1 [redacted]',
			// Any X-...-Key / Token / Secret / Auth* / Signature header.
			'/\bX-[\w-]*(?:key|token|secret|auth\w*|signature)[\w-]*\s*[:=]\s*\S+/i' => 'X-[redacted-header]: [redacted]',
			// key=value / key: value for sensitive names.
			'/\b([\w-]*(?:secret|token|password|passwd|authorization|api[_-]?key|signature|cookie|hmac)[\w-]*)\s*[=:]\s*[^\s,;&]+/i' => '$1=[redacted]',
			// JWS / JWT compact serialisation.
			'/\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}(?:\.[A-Za-z0-9_-]*)?/' => '[redacted-jws]',
			// E-mail addresses.
			'/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/'          => '[redacted-email]',
		);
		foreach ( $patterns as $pattern => $replacement ) {
			$replaced = preg_replace( $pattern, $replacement, $out );
			if ( ! is_string( $replaced ) ) {
				return self::UNLOGGABLE;
			}
			$out = $replaced;
		}

		// Long opaque strings (keys, hashes, base64 blobs), dashes included; UUIDs are kept.
		$replaced = preg_replace_callback(
			'/[A-Za-z0-9+\/_-]{32,}={0,2}/',
			static function ( array $m ): string {
				return 1 === preg_match( '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $m[0] ) ? $m[0] : '[redacted]';
			},
			$out
		);
		if ( ! is_string( $replaced ) ) {
			return self::UNLOGGABLE;
		}
		return self::truncate( $replaced, self::MAX_LENGTH );
	}

	/**
	 * Scrub a context array: sensitive keys are masked, scalars are scrubbed
	 * and truncated, anything else is dropped. Pure.
	 *
	 * @param array $context Raw context.
	 * @return array
	 */
	public static function scrub_context( array $context ): array {
		$clean = array();
		foreach ( $context as $key => $value ) {
			$key = (string) $key;
			if ( 'source' === $key ) {
				continue;
			}
			if ( preg_match( self::SENSITIVE_KEY_PATTERN, $key ) ) {
				$clean[ $key ] = '[redacted]';
			} elseif ( is_scalar( $value ) || null === $value ) {
				$clean[ $key ] = self::scrub( (string) $value );
			}
		}
		return $clean;
	}

	/**
	 * Truncate to $limit characters.
	 *
	 * @param string $text  Text.
	 * @param int    $limit Maximum length.
	 * @return string
	 */
	private static function truncate( string $text, int $limit ): string {
		if ( function_exists( 'mb_strlen' ) && function_exists( 'mb_substr' ) ) {
			return mb_strlen( $text ) > $limit ? mb_substr( $text, 0, $limit ) . '...' : $text;
		}
		return strlen( $text ) > $limit ? substr( $text, 0, $limit ) . '...' : $text;
	}

	/**
	 * Write through wc_get_logger(); silent when it is not available.
	 *
	 * @param string $level   PSR-3 level.
	 * @param string $message Raw message.
	 * @param array  $context Raw context.
	 * @return void
	 */
	private static function write( string $level, string $message, array $context ): void {
		if ( ! function_exists( 'wc_get_logger' ) ) {
			return;
		}
		try {
			$logger = wc_get_logger();
			if ( ! is_object( $logger ) || ! method_exists( $logger, 'log' ) ) {
				return;
			}
			$logger->log(
				$level,
				self::scrub( $message ),
				array_merge( self::scrub_context( $context ), array( 'source' => self::SOURCE ) )
			);
		} catch ( \Throwable $ignored ) {
			// Logging must never break a request.
			return;
		}
	}
}
