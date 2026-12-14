<?php
/**
 * Copia, en el dominio de la tienda, de los documentos de descubrimiento que la
 * API de Trusteed genera PARA ESA TIENDA. Se sirven sin redirección.
 *
 * Sólo los tres que existen por tienda. El origen sale de la configuración del
 * plugin (base de la API + slug guardado), nunca de la petición. Responde sólo
 * cuando WordPress iba a contestar 404: un fichero físico lo sirve antes el
 * servidor web y otro plugin que atienda la ruta no deja el 404.
 *
 * @package Trusteed
 * @since 2.5.19
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Trusteed_Well_Known_Mirror {

	/** Ruta en la tienda => ruta en la API (`%s` = slug). */
	const DOCUMENTS = array(
		'/.well-known/ucp'                   => '/.well-known/ucp?store=%s',
		'/.well-known/ucp-capabilities.json' => '/.well-known/ucp-capabilities.json?store=%s',
		'/.well-known/agent-card.json'       => '/%s/.well-known/agent-card.json',
	);

	const TTL_OK    = 300;
	const TTL_ERROR = 60;
	const MAX_BYTES = 262144;

	/** Firma del cuerpo que la API manda en cabeceras; el cuerpo se copia byte a byte. */
	const SIGNATURE_HEADERS = array( 'X-JWS-Signature', 'X-JWS-Kid', 'X-JWS-Signed-At', 'X-Manifest-Hash' );

	public function init(): void {
		// Antes de redirect_canonical (10), que añadiría barra final o «adivinaría» una entrada.
		add_action( 'template_redirect', array( $this, 'maybe_serve' ), 9 );
	}

	/** URL de origen del documento, o '' si la ruta no es nuestra o la tienda no está conectada. */
	public static function source_url( string $path ): string {
		if ( ! isset( self::DOCUMENTS[ $path ] ) ) {
			return '';
		}
		$slug = (string) get_option( 'agenticmcp_store_slug', '' );
		if ( 1 !== preg_match( '/^[a-z0-9][a-z0-9_-]{0,99}$/i', $slug ) || '' === Trusteed_Api_Client::get_stored_api_key() ) {
			return '';
		}
		$base = rtrim( (string) Trusteed_Options::get_option( 'api_base_url', TRUSTEED_API_BASE ), '/' );
		return preg_match( '#^https?://#i', $base ) ? $base . sprintf( self::DOCUMENTS[ $path ], $slug ) : '';
	}

	/**
	 * Documento (cacheado) para una ruta de la tienda.
	 *
	 * @param string $path Ruta `/.well-known/...` sin el subdirectorio de la instalación.
	 * @return array{status:int,body:string,headers:array<string,string>}|null Null = no es nuestra.
	 */
	public static function document( string $path ): ?array {
		$url = self::source_url( $path );
		if ( '' === $url ) {
			return null;
		}
		$key    = 'trusteed_wk_' . md5( $url );
		$cached = get_transient( $key );
		if ( is_array( $cached ) ) {
			return $cached;
		}

		$response = wp_remote_get(
			$url,
			array(
				'timeout'             => 5,
				'redirection'         => 0,
				'limit_response_size' => self::MAX_BYTES,
				'headers'             => array( 'Accept' => 'application/json' ),
			)
		);
		$status   = is_wp_error( $response ) ? 0 : (int) wp_remote_retrieve_response_code( $response );
		$body     = 200 === $status ? (string) wp_remote_retrieve_body( $response ) : '';

		if ( 200 === $status && is_array( json_decode( $body, true ) ) ) {
			$headers = array();
			foreach ( self::SIGNATURE_HEADERS as $name ) {
				$value = wp_remote_retrieve_header( $response, strtolower( $name ) );
				if ( is_string( $value ) && '' !== $value ) {
					$headers[ $name ] = str_replace( array( "\r", "\n" ), '', $value );
				}
			}
			$document = array(
				'status'  => 200,
				'body'    => $body,
				'headers' => $headers,
			);
		} else {
			// Nada del error de origen llega al visitante: 404 si no existe, 503 en lo demás.
			$document = array(
				'status'  => 404 === $status ? 404 : 503,
				'body'    => 404 === $status ? '{"error":"not_found"}' : '{"error":"unavailable"}',
				'headers' => array(),
			);
		}

		set_transient( $key, $document, 200 === $document['status'] ? self::TTL_OK : self::TTL_ERROR );
		return $document;
	}

	public function maybe_serve(): void {
		$method = isset( $_SERVER['REQUEST_METHOD'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REQUEST_METHOD'] ) ) : 'GET';
		if ( ! is_404() || ! in_array( $method, array( 'GET', 'HEAD', 'OPTIONS' ), true ) ) {
			return;
		}
		$uri  = isset( $_SERVER['REQUEST_URI'] ) && is_string( $_SERVER['REQUEST_URI'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REQUEST_URI'] ) ) : '';
		$path = (string) wp_parse_url( $uri, PHP_URL_PATH );
		// Instalación en subdirectorio: la ruta propia cuelga de home_url().
		$prefix = rtrim( (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH ), '/' );
		if ( '' !== $prefix && 0 === strpos( $path, $prefix . '/' ) ) {
			$path = substr( $path, strlen( $prefix ) );
		}

		if ( 'OPTIONS' === $method ) {
			if ( '' === self::source_url( $path ) ) {
				return;
			}
			status_header( 204 );
			header_remove( 'Expires' );
			header( 'Cache-Control: public, max-age=' . self::TTL_OK );
			header( 'Access-Control-Allow-Origin: *' );
			header( 'Access-Control-Allow-Methods: GET, OPTIONS' );
			header( 'Access-Control-Allow-Headers: *' );
			exit;
		}

		$document = self::document( $path );
		if ( null === $document ) {
			return;
		}
		status_header( $document['status'] );
		// WordPress ya mandó las cabeceras no-cache del 404: se sustituyen.
		header_remove( 'Expires' );
		header_remove( 'Pragma' );
		header( 'Cache-Control: public, max-age=' . ( 200 === $document['status'] ? self::TTL_OK : self::TTL_ERROR ) );
		header( 'Content-Type: application/json; charset=utf-8' );
		header( 'Access-Control-Allow-Origin: *' );
		header( 'Access-Control-Expose-Headers: ' . implode( ', ', self::SIGNATURE_HEADERS ) );
		header( 'X-Content-Type-Options: nosniff' );
		foreach ( $document['headers'] as $name => $value ) {
			header( $name . ': ' . $value );
		}
		echo $document['body']; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- JSON validado del origen configurado.
		exit;
	}
}
