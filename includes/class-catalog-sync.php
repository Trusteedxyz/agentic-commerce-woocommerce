<?php
/**
 * Catalog synchronization between WooCommerce and AgenticMCPStores.
 *
 * @package Trusteed
 * @since   1.0.0
 */

// Prevent direct access.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class Trusteed_Catalog_Sync
 *
 * Handles product sync on create, update, stock change, and delete events.
 * Also provides a full catalog sync triggered manually from the settings page.
 *
 * @since 1.0.0
 */
class Trusteed_Catalog_Sync {

	/**
	 * Number of products per batch during full sync.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	const BATCH_SIZE = 100;

	/**
	 * Largest request body per batch: under the API's 1 MiB limit.
	 */
	const MAX_BATCH_BYTES = 921600;

	/**
	 * Option holding where the background full sync is (page, run id, last progress).
	 */
	const FULL_SYNC_STATE = 'agenticmcp_full_sync_state';

	/**
	 * Seconds without progress after which a background full sync starts over.
	 */
	const FULL_SYNC_STALE_AFTER = 86400;

	/**
	 * API client instance.
	 *
	 * @since 1.0.0
	 * @var Trusteed_Api_Client
	 */
	private $api_client;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param Trusteed_Api_Client $api_client API client instance.
	 */
	public function __construct( Trusteed_Api_Client $api_client ) {
		$this->api_client = $api_client;
	}

	/**
	 * Hook name of the async worker (Action Scheduler / WP-Cron).
	 */
	const SYNC_HOOK = 'trusteed_catalog_sync_product';

	/**
	 * Handle product created/updated.
	 *
	 * Hooked to 'woocommerce_new_product' and 'woocommerce_update_product',
	 * which fire AFTER WooCommerce has persisted price/stock (unlike
	 * 'save_post_product'). Never does HTTP: it only schedules the sync.
	 *
	 * @param int $product_id Product ID.
	 *
	 * @return void
	 */
	public function on_product_changed( $product_id ) {
		$this->enqueue_product_sync( $product_id );
	}

	/**
	 * Handle stock change of a product (also fires inside checkout).
	 *
	 * Hooked to 'woocommerce_product_set_stock'. Only schedules the sync:
	 * no HTTP on the buyer's payment request.
	 *
	 * @param WC_Product $product The product whose stock changed.
	 *
	 * @return void
	 */
	public function on_stock_change( $product ) {
		if ( ! $product instanceof \WC_Product ) {
			return;
		}

		$this->enqueue_product_sync( $this->sync_target_id( $product ) );
	}

	/**
	 * Handle stock change of a variation.
	 *
	 * Hooked to 'woocommerce_variation_set_stock'; syncs the parent product,
	 * whose payload carries the variations.
	 *
	 * @param WC_Product $variation The variation whose stock changed.
	 *
	 * @return void
	 */
	public function on_variation_stock_change( $variation ) {
		$this->on_stock_change( $variation );
	}

	/**
	 * Parent id for variations, own id otherwise.
	 *
	 * @param WC_Product $product Product or variation.
	 *
	 * @return int
	 */
	private function sync_target_id( $product ) {
		$parent_id = method_exists( $product, 'get_parent_id' ) ? absint( $product->get_parent_id() ) : 0;

		return $parent_id > 0 ? $parent_id : absint( $product->get_id() );
	}

	/**
	 * Schedule a deduplicated, non-blocking product sync.
	 *
	 * Action Scheduler (bundled with WooCommerce) when available, WP-Cron
	 * single event otherwise. Skipped while the store is not connected.
	 *
	 * @param int $product_id Product ID.
	 *
	 * @return void
	 */
	public function enqueue_product_sync( $product_id ) {
		$product_id = absint( $product_id );

		if ( 0 === $product_id || ! $this->is_connected() ) {
			return;
		}

		$args = array( $product_id );

		if ( function_exists( 'as_enqueue_async_action' ) ) {
			if ( function_exists( 'as_has_scheduled_action' ) && as_has_scheduled_action( self::SYNC_HOOK, $args, 'trusteed' ) ) {
				return;
			}
			as_enqueue_async_action( self::SYNC_HOOK, $args, 'trusteed' );
			return;
		}

		if ( ! wp_next_scheduled( self::SYNC_HOOK, $args ) ) {
			wp_schedule_single_event( time() + 5, self::SYNC_HOOK, $args );
		}
	}

	/**
	 * Async worker: send one product to the API.
	 *
	 * @param int $product_id Product ID.
	 *
	 * @return void
	 */
	public function sync_product( $product_id ) {
		$product_id = absint( $product_id );

		if ( 0 === $product_id || ! $this->is_connected() ) {
			return;
		}

		// Only sync published products.
		if ( 'publish' !== get_post_status( $product_id ) ) {
			return;
		}

		$product = wc_get_product( $product_id );

		if ( ! $product instanceof \WC_Product ) {
			return;
		}

		$payload = $this->sanitize_payload( $this->product_to_payload( $product ) );

		if ( null === $payload ) {
			$this->log_skipped( array( $product_id ) );
			return;
		}

		$response = $this->api_client->post(
			'/api/v1/plugin/catalog/sync',
			array(
				'products' => array( $payload ),
			)
		);

		$this->log_sync_outcome( 'sync_product', $product_id, $response );
	}

	/**
	 * Whether the store has an API key (no calls, no log noise otherwise).
	 *
	 * @return bool
	 */
	protected function is_connected() {
		return '' !== Trusteed_Api_Client::get_stored_api_key();
	}

	/**
	 * Handle product deletion or trashing.
	 *
	 * Hooked to 'woocommerce_delete_product' and 'woocommerce_trash_product'.
	 * Notifies the API to remove the product from the remote catalog.
	 *
	 * @since 1.0.0
	 *
	 * @param int $post_id Post ID of the deleted product.
	 *
	 * @return void
	 */
	public function on_product_delete( $post_id ) {
		$post_id = absint( $post_id );

		if ( 0 === $post_id ) {
			return;
		}

		$response = $this->api_client->post(
			'/api/v1/plugin/catalog/delete',
			array(
				'external_ids' => array( strval( $post_id ) ),
			)
		);

		$this->log_sync_outcome( 'on_product_delete', $post_id, $response );
	}

	/**
	 * Perform a full catalog sync in this request (the settings page button).
	 *
	 * Paginates through all published WooCommerce products in batches and sends
	 * each batch to the API. It supersedes the background sync.
	 *
	 * @since 1.0.0
	 *
	 * @return array {
	 *     Sync results.
	 *
	 *     @type int    $total_synced  Total products sent to the API.
	 *     @type int    $total_created Products created on the remote side.
	 *     @type int    $total_updated Products updated on the remote side.
	 *     @type int    $total_errors  Number of failed batch requests.
	 *     @type string $last_sync     ISO 8601 timestamp of the sync.
	 * }
	 */
	public function sync_full_catalog() {
		// El botón sustituye a la cadena en curso y frena al latido para que no se solapen.
		delete_option( self::FULL_SYNC_STATE );
		if ( function_exists( 'wp_clear_scheduled_hook' ) ) {
			wp_clear_scheduled_hook( Trusteed_Heartbeat::FULL_SYNC_HOOK );
		}
		if ( function_exists( 'as_unschedule_all_actions' ) ) {
			as_unschedule_all_actions( Trusteed_Heartbeat::FULL_SYNC_HOOK, array(), 'trusteed' );
		}
		set_transient( 'agenticmcp_full_sync_pause', 1, Trusteed_Heartbeat::FULL_SYNC_MAX_AGE );

		$page          = 1;
		$total_synced  = 0;
		$total_skipped = 0;
		$total_created = 0;
		$total_updated = 0;
		$total_errors  = 0;

		do {
			$batch          = $this->send_page( $page++ );
			$total_synced  += $batch['sent'];
			$total_skipped += $batch['skipped'];
			$total_created += $batch['created'];
			$total_updated += $batch['updated'];
			$total_errors  += $batch['failed'] ? 1 : 0;
			// Fewer products than a batch means the end was reached.
		} while ( self::BATCH_SIZE === $batch['found'] );

		$is_full_success    = ( 0 === $total_errors );
		$prior_last_success = get_option( 'agenticmcp_last_sync_success', null );
		$last_sync_attempt  = $this->record_full_sync( $is_full_success );

		return array(
			'total_synced'      => $total_synced,
			'total_skipped'     => $total_skipped,
			'total_created'     => $total_created,
			'total_updated'     => $total_updated,
			'total_errors'      => $total_errors,
			'last_sync_attempt' => $last_sync_attempt,
			'last_sync_success' => $is_full_success ? $last_sync_attempt : $prior_last_success,
			// Legacy field — equals last_sync_success when all batches passed,
			// otherwise null (preserves prior behaviour for already-green stores).
			'last_sync'         => $is_full_success ? $last_sync_attempt : null,
		);
	}

	/**
	 * Background full sync: one page per Action Scheduler (or WP-Cron) run.
	 *
	 * Each run sends one batch and queues the next one without arguments; the
	 * position lives in an option, so a run that dies or a batch that fails is
	 * resumed at that page by a later heartbeat. Only the last page marks success.
	 *
	 * @since 2.5.19
	 *
	 * @return void
	 */
	public function sync_full_catalog_step() {
		// shortcut: no lock between runs, parallel chains only duplicate upserts; add one in a later version.
		if ( ! $this->is_connected() ) {
			delete_option( self::FULL_SYNC_STATE );
			return;
		}

		$state = get_option( self::FULL_SYNC_STATE );

		if ( ! is_array( $state ) || time() - (int) ( $state['started'] ?? 0 ) >= self::FULL_SYNC_STALE_AFTER ) {
			$state = array(
				'page'    => 1,
				'run'     => uniqid( '', true ),
				'started' => time(),
			);
			update_option( self::FULL_SYNC_STATE, $state, false );
		}

		$batch = $this->send_page( $state['page'] );

		// The button or a disconnect may have removed the state while this batch was in flight.
		if ( function_exists( 'wp_cache_delete' ) ) {
			wp_cache_delete( self::FULL_SYNC_STATE, 'options' );
		}
		$current = get_option( self::FULL_SYNC_STATE );
		if ( ! is_array( $current ) || $current['run'] !== $state['run'] ) {
			return;
		}

		if ( $batch['failed'] ) {
			$this->record_full_sync( false );
			return;
		}

		if ( self::BATCH_SIZE !== $batch['found'] ) {
			delete_option( self::FULL_SYNC_STATE );
			$this->record_full_sync( true );
			return;
		}

		$next = array_merge(
			$state,
			array(
				'page'    => $state['page'] + 1,
				'started' => time(),
			)
		);
		update_option( self::FULL_SYNC_STATE, $next, false );

		// No "already scheduled" check: the running action would match itself.
		if ( function_exists( 'as_enqueue_async_action' ) ) {
			as_enqueue_async_action( Trusteed_Heartbeat::FULL_SYNC_HOOK, array(), 'trusteed' );
			return;
		}
		wp_schedule_single_event( time() + 5, Trusteed_Heartbeat::FULL_SYNC_HOOK );
	}

	/**
	 * Send one page of published products, leaving out those the API would reject.
	 *
	 * @param int $page Page number, from 1.
	 *
	 * @return array{found:int, sent:int, skipped:int, created:int, updated:int, failed:bool}
	 */
	private function send_page( $page ) {
		$products = wc_get_products(
			array(
				'limit'   => self::BATCH_SIZE,
				'page'    => $page,
				'status'  => 'publish',
				'return'  => 'objects',
				// Stable order: products published mid-sync land on the last page.
				'orderby' => 'ID',
				'order'   => 'ASC',
			)
		);

		$payloads = array();
		$skipped  = array();
		foreach ( (array) $products as $product ) {
			$payload = $this->sanitize_payload( $this->product_to_payload( $product ) );
			if ( null !== $payload ) {
				$payloads[] = $payload;
			} else {
				$skipped[] = $product->get_id();
			}
		}

		$batch = array(
			'found'   => count( (array) $products ),
			'sent'    => 0,
			'skipped' => count( $skipped ),
			'created' => 0,
			'updated' => 0,
			'failed'  => false,
		);

		if ( $skipped ) {
			$this->log_skipped( $skipped );
		}

		// Nothing sendable means no chunks: the API rejects an empty batch.
		foreach ( $this->split_by_size( $payloads ) as $chunk ) {
			$response = $this->api_client->post( '/api/v1/plugin/catalog/sync', array( 'products' => $chunk ) );

			if ( is_wp_error( $response ) ) {
				Trusteed_Logger::error( sprintf( '[amcp.catalog_sync] sync_full_catalog WP_Error page=%d: %s', $page, $response->get_error_message() ) );
				return array_merge( $batch, array( 'failed' => true ) );
			}

			$status_code = isset( $response['status'] ) ? absint( $response['status'] ) : 0;

			if ( $status_code >= 400 || $status_code < 200 ) {
				Trusteed_Logger::error( sprintf( '[amcp.catalog_sync] sync_full_catalog HTTP %d page=%d batch_size=%d', $status_code, $page, count( $chunk ) ) );
				return array_merge( $batch, array( 'failed' => true ) );
			}

			$body = isset( $response['body'] ) ? $response['body'] : $response;
			$data = is_array( $body ) && isset( $body['data'] ) ? $body['data'] : $body;

			$batch = array_merge(
				$batch,
				array(
					'sent'    => $batch['sent'] + count( $chunk ),
					'created' => $batch['created'] + ( is_array( $data ) && isset( $data['created'] ) ? absint( $data['created'] ) : 0 ),
					'updated' => $batch['updated'] + ( is_array( $data ) && isset( $data['updated'] ) ? absint( $data['updated'] ) : 0 ),
				)
			);
		}

		return $batch;
	}

	/**
	 * Group payloads, in order, into request bodies of at most MAX_BATCH_BYTES.
	 *
	 * @param array[] $payloads Payloads, each one already under the limit.
	 *
	 * @return array[][]
	 */
	private function split_by_size( array $payloads ) {
		$chunks = array();
		$chunk  = array();
		$bytes  = strlen( '{"products":[]}' );

		foreach ( $payloads as $payload ) {
			// Measured as the API client encodes it; +1 for the comma.
			$size = strlen( (string) wp_json_encode( $payload ) ) + 1;
			if ( $chunk && $bytes + $size > self::MAX_BATCH_BYTES ) {
				$chunks[] = $chunk;
				$chunk    = array();
				$bytes    = strlen( '{"products":[]}' );
			}
			$chunk[] = $payload;
			$bytes  += $size;
		}

		if ( $chunk ) {
			$chunks[] = $chunk;
		}

		return $chunks;
	}

	/**
	 * Fit a payload to the API schema (`productSchema`): one rejected item fails its whole batch.
	 *
	 * Optional fields and list elements the API would reject are dropped.
	 *
	 * @param array $payload Product payload.
	 *
	 * @return array|null Null when a required field is unusable.
	 */
	private function sanitize_payload( array $payload ) {
		$payload['price'] = (string) $payload['price'];

		if (
			'' === $payload['price']
			|| '' === (string) $payload['name']
			|| ! in_array( $payload['stock_status'], array( 'instock', 'outofstock', 'onbackorder' ), true )
			|| ! $this->is_url( $payload['permalink'] )
		) {
			return null;
		}

		// Byte length is never below the API's character count.
		if ( isset( $payload['sku'] ) && strlen( (string) $payload['sku'] ) > 191 ) {
			unset( $payload['sku'] );
		}
		if ( isset( $payload['currency'] ) && 3 !== strlen( (string) $payload['currency'] ) ) {
			unset( $payload['currency'] );
		}
		// Decimal-quantity plugins return floats; the API takes integers only.
		if ( isset( $payload['stock_quantity'] ) ) {
			if ( (float) (int) $payload['stock_quantity'] === (float) $payload['stock_quantity'] ) {
				$payload['stock_quantity'] = (int) $payload['stock_quantity'];
			} else {
				unset( $payload['stock_quantity'] );
			}
		}

		$payload['categories'] = array_values(
			array_filter(
				$payload['categories'],
				static function ( $category ) {
					return '' !== (string) $category['name'];
				}
			)
		);
		$payload['images']     = array_values(
			array_filter(
				$payload['images'],
				function ( $image ) {
					return $this->is_url( $image['src'] );
				}
			)
		);

		if ( isset( $payload['variations'] ) ) {
			$payload['variations'] = array_values(
				array_filter(
					$payload['variations'],
					static function ( $variation ) {
						return '' !== (string) $variation['title'] && '' !== (string) $variation['stock_status'];
					}
				)
			);
		}

		// Alone over the body limit it could never be sent.
		if ( strlen( (string) wp_json_encode( array( 'products' => array( $payload ) ) ) ) > self::MAX_BATCH_BYTES ) {
			return null;
		}

		return $payload;
	}

	/**
	 * Absolute http(s) URL with a usable host and port, as the API's URL check needs.
	 *
	 * @param mixed $url Candidate.
	 *
	 * @return bool
	 */
	private function is_url( $url ) {
		return 1 === preg_match( '~^https?://(?:[^\s/?#@]*@)?(?:\[[0-9a-f:.]+\]|[^\s/?#@:<>\[\]^|\\\\%]+)(?::([0-9]{0,5}))?(?:[/?#]|$)~i', (string) $url, $m )
			&& (int) ( $m[1] ?? 0 ) <= 65535;
	}

	/**
	 * @param int[] $product_ids Products left out of the sync.
	 *
	 * @return void
	 */
	private function log_skipped( array $product_ids ) {
		Trusteed_Logger::error( sprintf( '[amcp.catalog_sync] skipped %d product(s) without price, name, valid URL or a supported stock status, or too large to send: %s', count( $product_ids ), implode( ',', array_map( 'absint', $product_ids ) ) ) );
	}

	/**
	 * Record a full sync attempt; success only advances when every batch passed.
	 *
	 * @param bool $success Whether the whole catalog was accepted.
	 *
	 * @return string ISO 8601 time of the attempt.
	 */
	private function record_full_sync( $success ) {
		// F3.T6 — `attempt` always updates (audit trail); `success` and the legacy
		// `agenticmcp_last_sync` (settings UI) only when all batches succeeded.
		$now = gmdate( 'c' );
		update_option( 'agenticmcp_last_sync_attempt', $now );
		if ( $success ) {
			update_option( 'agenticmcp_last_sync_success', $now );
			update_option( 'agenticmcp_last_sync', $now );
		}
		return $now;
	}

	/**
	 * AJAX handler for manual catalog sync from the settings page.
	 *
	 * Verifies nonce and capability before executing the sync.
	 * Returns JSON response with sync results.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function ajax_sync_catalog() {
		// El JS de la página de ajustes manda el nonce como `_ajax_nonce` (convención de WordPress);
		// `nonce` se sigue aceptando por compatibilidad. Antes solo se leía `nonce` y el botón nunca
		// llegaba a sincronizar (P1 de A1, 2026-11-23).
		$raw_nonce = '';
		if ( isset( $_POST['_ajax_nonce'] ) ) {
			$raw_nonce = sanitize_text_field( wp_unslash( $_POST['_ajax_nonce'] ) );
		} elseif ( isset( $_POST['nonce'] ) ) {
			$raw_nonce = sanitize_text_field( wp_unslash( $_POST['nonce'] ) );
		}

		if ( '' === $raw_nonce || ! wp_verify_nonce( $raw_nonce, 'agenticmcp_sync_nonce' ) ) {
			wp_send_json_error(
				array( 'message' => __( 'Invalid security token.', 'trusteed-for-woocommerce' ) ),
				403
			);
			return;
		}

		// Verify user capability.
		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			wp_send_json_error(
				array( 'message' => __( 'Insufficient permissions.', 'trusteed-for-woocommerce' ) ),
				403
			);
			return;
		}

		$results = $this->sync_full_catalog();
		$synced  = isset( $results['total_synced'] ) ? (int) $results['total_synced'] : 0;
		$errors  = isset( $results['total_errors'] ) ? (int) $results['total_errors'] : 0;

		// El mensaje dice lo que pasó: la tienda pulsa el botón para saber si su catálogo llegó.
		if ( $errors > 0 ) {
			// Sin código HTTP de error: el JS solo muestra el mensaje cuando la petición HTTP va bien.
			wp_send_json_error(
				array_merge(
					$results,
					array(
						'message' => sprintf(
							/* translators: 1: number of failed requests, 2: number of products sent. */
							__( 'The sync finished with errors: %1$d request(s) failed and %2$d product(s) were sent. See the PHP error log for details.', 'trusteed-for-woocommerce' ),
							$errors,
							$synced
						),
					)
				)
			);
			return;
		}

		$skipped = isset( $results['total_skipped'] ) ? (int) $results['total_skipped'] : 0;

		if ( 0 === $synced && 0 === $skipped ) {
			$message = __( 'There are no published products to sync.', 'trusteed-for-woocommerce' );
		} else {
			$message = sprintf(
				/* translators: %d: number of products. */
				__( '%d product(s) synced to Trusteed.', 'trusteed-for-woocommerce' ),
				$synced
			);
		}

		if ( $skipped > 0 ) {
			$message .= ' ' . sprintf(
				/* translators: %d: number of products. */
				__( '%d product(s) were skipped: no price, no name, no valid link, an unsupported stock status or too much data.', 'trusteed-for-woocommerce' ),
				$skipped
			);
		}

		wp_send_json_success( array_merge( $results, array( 'message' => $message ) ) );
	}

	/**
	 * Log the outcome of a fire-and-forget sync request.
	 *
	 * Replaces the previous silent fire-and-forget behaviour so merchants
	 * have a trail when product/stock/delete syncs fail at transport or
	 * HTTP level. Does not throw — sync events must never break the
	 * WooCommerce hook chain.
	 *
	 * @since 1.0.0
	 *
	 * @param string         $context  Caller name (e.g. 'on_product_save').
	 * @param int            $entity_id Product / post ID being synced.
	 * @param array|WP_Error $response  Result returned by Trusteed_Api_Client::post().
	 *
	 * @return void
	 */
	private function log_sync_outcome( $context, $entity_id, $response ) {
		if ( is_wp_error( $response ) ) {
			Trusteed_Logger::error( sprintf( '[amcp.catalog_sync] %s WP_Error entity=%d code=%s message=%s', $context, absint( $entity_id ), $response->get_error_code(), $response->get_error_message() ) );
			return;
		}

		if ( ! is_array( $response ) ) {
			Trusteed_Logger::error( sprintf( '[amcp.catalog_sync] %s unexpected response type entity=%d', $context, absint( $entity_id ) ) );
			return;
		}

		$status_code = isset( $response['status'] ) ? absint( $response['status'] ) : 0;

		if ( $status_code < 200 || $status_code >= 400 ) {
			Trusteed_Logger::error( sprintf( '[amcp.catalog_sync] %s HTTP %d entity=%d', $context, $status_code, absint( $entity_id ) ) );
		}
	}

	/**
	 * Convert a WooCommerce product to the API payload format.
	 *
	 * @since 1.0.0
	 *
	 * @param WC_Product $product WooCommerce product object.
	 *
	 * @return array Associative array suitable for the catalog sync API.
	 */
	private function product_to_payload( $product ) {
		$payload = array(
			'external_id'       => strval( $product->get_id() ),
			'name'              => $product->get_name(),
			'sku'               => $product->get_sku(),
			'price'             => $product->get_price(),
			'stock_status'      => $product->get_stock_status(),
			'stock_quantity'    => $product->get_stock_quantity(),
			'permalink'         => $product->get_permalink(),
			'description'       => wp_strip_all_tags( $product->get_description() ),
			'short_description' => wp_strip_all_tags( $product->get_short_description() ),
		);

		// The API schema (productSchema.stock_quantity) accepts an integer or an
		// absent key, but rejects null: omit it for products that do not manage stock.
		if ( null === $payload['stock_quantity'] ) {
			unset( $payload['stock_quantity'] );
		}

		// Compare-at price: only include when regular price differs from sale price.
		$regular_price = $product->get_regular_price();
		$sale_price    = $product->get_sale_price();

		if ( '' !== $regular_price && '' !== $sale_price && $regular_price !== $sale_price ) {
			$payload['compare_at_price'] = $regular_price;
		}

		// Categories.
		$payload['categories'] = $this->get_product_categories( $product );

		// Images (featured + gallery).
		$payload['images'] = $this->get_product_images( $product );

		// F2.T5 — Gap #7: currency / tags / product_type ingest.
		// Required by enforcement rules (R027 giftcard discovery,
		// tag-based product matching) and multi-currency stores.
		if ( function_exists( 'get_woocommerce_currency' ) ) {
			$payload['currency'] = get_woocommerce_currency();
		}

		// Product tag term names (e.g. ["sale", "limited-edition"]).
		$tag_terms = get_the_terms( $product->get_id(), 'product_tag' );
		if ( is_array( $tag_terms ) ) {
			$payload['tags'] = wp_list_pluck( $tag_terms, 'name' );
		} else {
			$payload['tags'] = array();
		}

		// Product type: "simple" | "variable" | "subscription" |
		// "giftcard" (when WC Gift Cards plugin installed) | etc.
		$payload['product_type'] = $product->get_type();

		// 2026-10-16 — variaciones de los productos variables. Sin ellas el
		// catálogo guardaba `variants: []`, `create_cart` no podía exigir
		// `variant_id` y la cotización de la tienda devolvía 409
		// line_unavailable (`variation_id: 0`). Sólo los variables las llevan.
		$variations = $this->get_product_variations( $product );
		if ( null !== $variations ) {
			$payload['variations'] = $variations;
		}

		return $payload;
	}

	/**
	 * Máximo de variaciones por producto en el payload (mismo tope que la API).
	 */
	const MAX_VARIATIONS_PER_PRODUCT = 100;

	/**
	 * Variaciones de un producto variable para el payload; `null` si no es variable.
	 *
	 * Una variación sin precio se omite: la API exige `price` no vacío y una sola
	 * fila inválida tumbaría el lote entero. `attributes` va como objeto para
	 * que un mapa vacío se serialice `{}` y no `[]`.
	 *
	 * @since 2.4.9
	 *
	 * @param WC_Product $product WooCommerce product object.
	 *
	 * @return array|null
	 */
	private function get_product_variations( $product ) {
		if ( ! is_callable( array( $product, 'is_type' ) ) || ! $product->is_type( 'variable' ) ) {
			return null;
		}

		$out = array();
		foreach ( (array) $product->get_children() as $child_id ) {
			if ( count( $out ) >= self::MAX_VARIATIONS_PER_PRODUCT ) {
				break;
			}
			$variation = wc_get_product( $child_id );
			if ( ! $variation ) {
				continue;
			}
			$price = (string) $variation->get_price();
			if ( '' === $price ) {
				continue;
			}

			$options = array();
			foreach ( (array) $variation->get_variation_attributes( false ) as $key => $value ) {
				$label = function_exists( 'wc_attribute_label' ) ? wc_attribute_label( $key, $product ) : $key;
				$name  = (string) $value;
				if ( taxonomy_exists( $key ) ) {
					$term = get_term_by( 'slug', $value, $key );
					if ( $term ) {
						$name = $term->name;
					}
				}
				if ( '' !== $name ) {
					$options[ (string) $label ] = $name;
				}
			}

			$title = implode( ' / ', array_values( $options ) );
			$item  = array(
				'external_id'  => strval( $variation->get_id() ),
				'title'        => '' !== $title ? $title : $variation->get_name(),
				'price'        => $price,
				'sku'          => (string) $variation->get_sku(),
				'stock_status' => $variation->get_stock_status(),
				'purchasable'  => (bool) $variation->is_purchasable(),
				'attributes'   => (object) $options,
			);
			$qty = $variation->get_stock_quantity();
			if ( null !== $qty ) {
				$item['stock_quantity'] = (int) $qty;
			}
			$out[] = $item;
		}

		return $out;
	}

	/**
	 * Get product categories as an array of {id, name} objects.
	 *
	 * @since 1.0.0
	 *
	 * @param WC_Product $product WooCommerce product object.
	 *
	 * @return array Array of associative arrays with 'id' and 'name' keys.
	 */
	private function get_product_categories( $product ) {
		$category_ids = $product->get_category_ids();
		$categories   = array();

		foreach ( $category_ids as $cat_id ) {
			$term = get_term( absint( $cat_id ), 'product_cat' );

			if ( $term instanceof \WP_Term ) {
				$categories[] = array(
					// The API schema (productSchema.categories[].id) requires a string.
					'id'   => (string) $term->term_id,
					'name' => $term->name,
				);
			}
		}

		return $categories;
	}

	/**
	 * Get product images (featured image first, then gallery).
	 *
	 * @since 1.0.0
	 *
	 * @param WC_Product $product WooCommerce product object.
	 *
	 * @return array Array of associative arrays with 'src' and 'alt' keys.
	 */
	private function get_product_images( $product ) {
		$images            = array();
		$featured_image_id = $product->get_image_id();

		if ( $featured_image_id ) {
			$image = $this->attachment_to_image( absint( $featured_image_id ) );

			if ( null !== $image ) {
				$images[] = $image;
			}
		}

		$gallery_ids = $product->get_gallery_image_ids();

		foreach ( $gallery_ids as $attachment_id ) {
			$image = $this->attachment_to_image( absint( $attachment_id ) );

			if ( null !== $image ) {
				$images[] = $image;
			}
		}

		return $images;
	}

	/**
	 * Convert a WordPress attachment ID to an image array.
	 *
	 * @since 1.0.0
	 *
	 * @param int $attachment_id WordPress attachment post ID.
	 *
	 * @return array|null Array with 'src' and 'alt' keys, or null if not found.
	 */
	private function attachment_to_image( $attachment_id ) {
		$src = wp_get_attachment_url( $attachment_id );

		if ( ! $src ) {
			return null;
		}

		$alt = get_post_meta( $attachment_id, '_wp_attachment_image_alt', true );

		return array(
			'src' => esc_url( $src ),
			'alt' => sanitize_text_field( $alt ),
		);
	}
}
