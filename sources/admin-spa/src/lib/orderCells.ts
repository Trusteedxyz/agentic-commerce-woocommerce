/**
 * Qué dice cada celda de «Mis ventas».
 *
 * Hasta el 2026-10-10 una compra de agente (`platform: "ACP"`, la tabla
 * `acp_orders`) salía como «Otro canal», «👤 Persona» y «0.00 USD». Aquí:
 *  - el canal es protocolo + medio de pago (`channel`, `paymentRail`);
 *  - una fila ACP es SIEMPRE de un agente, venga o no `buyer` (API anterior);
 *  - un pedido de la tienda sin agente NO se afirma «persona»: no lo sabemos;
 *  - un total que no se pudo leer dice «Sin dato», y la moneda ISO `XXX`
 *    («sin moneda») no se pinta.
 */
import type { Translations } from "./i18n.js";

type Copy = Translations["misVentas"];

export interface OrderCellInput {
  readonly platform: string;
  readonly agentId: string | null;
  readonly channel?: string | null | undefined;
  readonly paymentRail: string | null;
  readonly buyer?:
    | {
        readonly kind: "agent" | "external_agent_suspected";
        readonly client: string | null;
        readonly verified: boolean;
      }
    | undefined;
  readonly total: { readonly amount: string; readonly currency: string };
  readonly totalKnown?: boolean | undefined;
}

const PLATFORM_KEY: Readonly<Record<string, keyof Copy>> = {
  SHOPIFY: "platformShopify",
  WOO: "platformWoo",
};

export function channelCell(t: Copy, o: OrderCellInput): string {
  if (o.platform !== "ACP") {
    const key = PLATFORM_KEY[o.platform];
    return key ? String(t[key]) : o.platform;
  }
  const canal = (o.channel && t.channels[o.channel]) || t.platformAcp;
  const rail = o.paymentRail ? (t.rails[o.paymentRail] ?? o.paymentRail) : null;
  return rail ? `${canal} · ${rail}` : canal;
}

export function buyerCell(
  t: Copy,
  o: OrderCellInput
): { readonly text: string; readonly hint: string | null } {
  // Pista de la ingesta, sin verificar: jamás se pinta como agente conocido.
  if (
    o.platform !== "ACP" &&
    !o.agentId &&
    o.buyer?.kind === "external_agent_suspected"
  ) {
    return {
      text: t.buyerExternalSuspected,
      hint: t.buyerExternalSuspectedHint,
    };
  }
  if (o.platform === "ACP" || o.buyer?.kind === "agent") {
    const client = o.buyer?.client
      ? (t.buyerClients[o.buyer.client] ?? o.buyer.client)
      : null;
    return {
      text: client ? `${t.buyerAgent} · ${client}` : t.buyerAgent,
      hint: client && o.buyer?.verified !== true ? t.buyerDeclaredHint : null,
    };
  }
  if (o.agentId) {
    return {
      text: t.buyerAuto.replace("{{id}}", o.agentId.slice(0, 8)),
      hint: null,
    };
  }
  return { text: t.buyerHuman, hint: null };
}

export function totalCell(t: Copy, o: OrderCellInput): string {
  if (o.totalKnown === false) return t.totalUnknown;
  return o.total.currency === "XXX"
    ? o.total.amount
    : `${o.total.amount} ${o.total.currency}`;
}
