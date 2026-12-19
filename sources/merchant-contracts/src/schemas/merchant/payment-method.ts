/**
 * Merchant payment methods.
 *
 * Endpoints:
 *   GET  /v1/merchant/payment-methods
 *   GET  /v1/merchant/payment-methods/:id
 *   POST /v1/merchant/payment-methods/:id/rotate
 */
import { z } from "zod";

export const PaymentMethodTypeSchema = z.enum([
  "stripe-connect",
  "x402-wallet",
  "acp",
  "paypal",
  "eidas",
]);

export const PaymentMethodStateSchema = z.enum([
  "pending",
  "active",
  "error",
  "disabled",
]);

export const PaymentMethodViewSchema = z.object({
  id: z.string().min(1),
  type: PaymentMethodTypeSchema,
  state: PaymentMethodStateSchema,
  label: z.string().min(1),
  lastHealthCheck: z.string().datetime().nullable(),
  errorReason: z.string().nullable(),
  actions: z
    .array(z.enum(["rotate", "disable", "enable", "reconnect"]))
    .default([]),
  createdAt: z.string().datetime(),
});

export const PaymentMethodsListResponseSchema = z.object({
  items: z.array(PaymentMethodViewSchema),
});

export const PaymentMethodRotateRequestSchema = z.object({
  reason: z.string().min(3).max(500).optional(),
});

export const PaymentMethodRotateResponseSchema = z.object({
  id: z.string().min(1),
  state: PaymentMethodStateSchema,
  rotatedAt: z.string().datetime(),
});
