<?php
/**
 * AgenticMCP Stores — R043 HITL Gate / Compuerta HITL R043.
 *
 * Detección de la respuesta de `R043.agent-checkout-approval-required`. Cuando
 * /v1/rules/evaluate responde con aprobación humana (decision=BLOCK +
 * ucp.state=requires_escalation + reason_code con prefijo `trusteed:R043`), el
 * Trusteed_Checkout_Enforcer rechaza la compra ANTES de crear o cobrar el pedido. Esta clase solo reconoce la
 * respuesta y extrae el código de regla; no toca pedidos ni sesión.
 *
 * Detection contract (matches buildHitlResponse in
 * packages/shared/src/enforcement/rule-evaluator.service.ts):
 *   - response.decision === 'BLOCK'
 *   - response.ucp.state === 'requires_escalation'
 *   - response.ucp.reason_code === 'trusteed:R043.agent-checkout-approval-required'
 *
 * @package Trusteed
 * @since   1.6.0
 */

defined( 'ABSPATH' ) || exit;

if ( ! class_exists( 'Trusteed_R043_Hitl_Gate' ) ) {

	/**
	 * Detects R043 HITL outcomes from enforcement responses.
	 */
	class Trusteed_R043_Hitl_Gate {

		public const R043_REASON_PREFIX = 'trusteed:R043';

		/**
		 * Returns true if the evaluation response signals R043 HITL.
		 *
		 * @param array|object $response Raw decoded JSON from /v1/rules/evaluate.
		 * @return bool
		 */
		public static function is_hitl_response( $response ): bool {
			$arr = is_object( $response ) ? get_object_vars( $response ) : (array) $response;
			if ( ! isset( $arr['decision'] ) || 'BLOCK' !== $arr['decision'] ) {
				return false;
			}
			$ucp = $arr['ucp'] ?? array();
			if ( is_object( $ucp ) ) {
				$ucp = get_object_vars( $ucp );
			}
			if ( ! is_array( $ucp ) ) {
				return false;
			}
			$state = $ucp['state'] ?? '';
			$code  = $ucp['reason_code'] ?? '';
			if ( 'requires_escalation' !== $state ) {
				return false;
			}
			return is_string( $code ) && 0 === strncmp( $code, self::R043_REASON_PREFIX, strlen( self::R043_REASON_PREFIX ) );
		}

		/**
		 * Extracts the rule code from a HITL response (e.g. "R043.agent-checkout-approval-required").
		 *
		 * @param array|object $response
		 * @return string Empty string when not parseable.
		 */
		public static function rule_code_from( $response ): string {
			$arr = is_object( $response ) ? get_object_vars( $response ) : (array) $response;
			$ucp = $arr['ucp'] ?? array();
			if ( is_object( $ucp ) ) {
				$ucp = get_object_vars( $ucp );
			}
			$code = ( is_array( $ucp ) && isset( $ucp['reason_code'] ) ) ? (string) $ucp['reason_code'] : '';
			return '' !== $code && 0 === strncmp( $code, 'trusteed:', 9 ) ? substr( $code, 9 ) : '';
		}
	}
}
