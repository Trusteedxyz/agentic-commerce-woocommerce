/**
 * Cómo se presenta un recibo en la lista de comprobantes (2026-10-17).
 *
 * Que exista un recibo de `complete_checkout` no prueba una venta: se emite
 * en cada intento, también los fallidos, y en Shopify el «éxito» sólo es el
 * enlace de pago entregado — el pedido lo crea Shopify si el comprador paga.
 * La API marca `orderLinked: true` cuando el recibo está enlazado a un pedido
 * que la plataforma confirmó; sólo entonces la fila es una venta.
 *
 * Mismo criterio que `apps/shopify-admin/app/lib/receipt-display.js`.
 */

/** Herramientas que cierran el recorrido (espejo de `SALE_RECEIPT_TOOLS` de la API). */
export const CLOSING_TOOLS: readonly string[] = Object.freeze([
  "complete_checkout",
  "ucp_complete_checkout",
  "ucp_checkout",
]);

export type ReceiptType = "sale" | string;
export type ReceiptAction =
  | "saleCompleted"
  | "sentToPayment"
  | "attemptFailed"
  | "tool";
export type ReceiptResult =
  | "orderConfirmed"
  | "noOrder"
  | "success"
  | "failure"
  | "unknown";

export interface ReceiptView {
  readonly type: ReceiptType;
  readonly action: ReceiptAction;
  readonly result: ReceiptResult;
}

interface ReceiptInput {
  readonly bucket: string;
  readonly tool: string;
  readonly outcome?: "SUCCESS" | "FAILURE" | null;
  readonly orderLinked?: boolean | null;
}

function resultFromOutcome(outcome: ReceiptInput["outcome"]): ReceiptResult {
  if (outcome === "SUCCESS") return "success";
  if (outcome === "FAILURE") return "failure";
  return "unknown";
}

export function describeReceipt(receipt: ReceiptInput): ReceiptView {
  const { bucket, tool, outcome, orderLinked } = receipt;
  if (!CLOSING_TOOLS.includes(tool)) {
    return { type: bucket, action: "tool", result: resultFromOutcome(outcome) };
  }
  if (outcome === "FAILURE") {
    return { type: "checkout", action: "attemptFailed", result: "failure" };
  }
  if (orderLinked === true) {
    return { type: "sale", action: "saleCompleted", result: "orderConfirmed" };
  }
  return { type: "checkout", action: "sentToPayment", result: "noOrder" };
}
