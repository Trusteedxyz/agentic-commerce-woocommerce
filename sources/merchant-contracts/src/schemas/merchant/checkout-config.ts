/**
 * Merchant checkout config.
 *
 * Endpoints:
 *   GET /v1/merchant/checkout/config
 *   PUT /v1/merchant/checkout/config
 */
import { z } from "zod";

export const CheckoutRailSchema = z.enum([
  "stripe-connect",
  "x402",
  "acp",
  "paypal",
  "eidas",
]);

export const CheckoutRailRuleSchema = z.object({
  rail: CheckoutRailSchema,
  enabled: z.boolean().default(true),
  minAmount: z
    .string()
    .regex(/^-?\d+(\.\d+)?$/)
    .nullable()
    .default(null),
  maxAmount: z
    .string()
    .regex(/^-?\d+(\.\d+)?$/)
    .nullable()
    .default(null),
  currencyAllowlist: z.array(z.string().length(3)).default([]),
});

// GET: railsPriority puede ser [] cuando no hay métodos de pago activos todavía.
// El .min(1) vive en MerchantCheckoutConfigUpdateRequestSchema (solo escritura).
export const MerchantCheckoutConfigSchema = z.object({
  railsPriority: z.array(CheckoutRailSchema),
  rules: z.array(CheckoutRailRuleSchema).default([]),
  updatedAt: z.string().datetime(),
});

export const MerchantCheckoutConfigUpdateRequestSchema = z.object({
  railsPriority: z.array(CheckoutRailSchema).min(1),
  rules: z.array(CheckoutRailRuleSchema).optional(),
});
