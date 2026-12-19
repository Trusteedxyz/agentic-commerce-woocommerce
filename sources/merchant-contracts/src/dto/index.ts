/**
 * DTOs derived from Zod schemas via z.infer. These are the TypeScript types
 * consumers should use for typed responses, mutation payloads, etc.
 */
import type { z } from "zod";
import type {
  TrustScoreResponseSchema,
  TrustScoreReadySchema,
  TrustScorePendingSchema,
  TrustOnboardingChecklistSchema,
  TrustReceiptSchema,
  TrustReceiptsListResponseSchema,
  TrustReceiptExportRequestSchema,
  TrustReceiptExportResponseSchema,
  KeyRotationGracePeriodSchema,
  KeysStatusSchema,
  AuditLogEntrySchema,
  AuditLogQueryResponseSchema,
  ComplianceResponseSchema,
  ComplianceSummarySchema,
  ComplianceActionRequiredSchema,
  TrustOverviewSchema,
  TrustReceiptByOrderResponseSchema,
} from "../schemas/trust/index.js";
import type {
  MerchantOrderSchema,
  MerchantOrderDetailSchema,
  MerchantOrdersListResponseSchema,
  PaymentMethodViewSchema,
  PaymentMethodsListResponseSchema,
  PaymentMethodRotateRequestSchema,
  MerchantAgentViewSchema,
  MerchantAgentsListResponseSchema,
  AgentMutationActionSchema,
  AgentMutationRequestSchema,
  AgentBulkMutationRequestSchema,
  MerchantCheckoutConfigSchema,
  MerchantCheckoutConfigUpdateRequestSchema,
  MerchantCertificationViewSchema,
  CertificationAreaViewSchema,
  MerchantWebmcpViewSchema,
  MerchantWebmcpSnippetResponseSchema,
  MerchantNlwebStatusSchema,
  MerchantNlwebReindexResponseSchema,
  MerchantRuleStatsSchema,
  MerchantMcpToolsSchema,
} from "../schemas/merchant/index.js";

// Trust DTOs
export type TrustScoreResponse = z.infer<typeof TrustScoreResponseSchema>;
export type TrustScoreReady = z.infer<typeof TrustScoreReadySchema>;
export type TrustScorePending = z.infer<typeof TrustScorePendingSchema>;
export type TrustOnboardingChecklist = z.infer<
  typeof TrustOnboardingChecklistSchema
>;
export type TrustReceipt = z.infer<typeof TrustReceiptSchema>;
export type TrustReceiptsListResponse = z.infer<
  typeof TrustReceiptsListResponseSchema
>;
export type TrustReceiptExportRequest = z.infer<
  typeof TrustReceiptExportRequestSchema
>;
export type TrustReceiptExportResponse = z.infer<
  typeof TrustReceiptExportResponseSchema
>;
export type KeyRotationGracePeriod = z.infer<
  typeof KeyRotationGracePeriodSchema
>;
export type KeysStatus = z.infer<typeof KeysStatusSchema>;
export type AuditLogEntry = z.infer<typeof AuditLogEntrySchema>;
export type AuditLogQueryResponse = z.infer<typeof AuditLogQueryResponseSchema>;
export type ComplianceResponse = z.infer<typeof ComplianceResponseSchema>;
export type ComplianceSummary = z.infer<typeof ComplianceSummarySchema>;
export type ComplianceActionRequired = z.infer<
  typeof ComplianceActionRequiredSchema
>;
export type TrustOverview = z.infer<typeof TrustOverviewSchema>;
export type TrustReceiptByOrderResponse = z.infer<
  typeof TrustReceiptByOrderResponseSchema
>;

// Merchant DTOs
export type MerchantOrder = z.infer<typeof MerchantOrderSchema>;
export type MerchantOrderDetail = z.infer<typeof MerchantOrderDetailSchema>;
export type MerchantOrdersListResponse = z.infer<
  typeof MerchantOrdersListResponseSchema
>;
export type PaymentMethodView = z.infer<typeof PaymentMethodViewSchema>;
export type PaymentMethodsListResponse = z.infer<
  typeof PaymentMethodsListResponseSchema
>;
export type PaymentMethodRotateRequest = z.infer<
  typeof PaymentMethodRotateRequestSchema
>;
export type MerchantAgentView = z.infer<typeof MerchantAgentViewSchema>;
export type MerchantAgentsListResponse = z.infer<
  typeof MerchantAgentsListResponseSchema
>;
export type AgentMutationAction = z.infer<typeof AgentMutationActionSchema>;
export type AgentMutationRequest = z.infer<typeof AgentMutationRequestSchema>;
export type AgentBulkMutationRequest = z.infer<
  typeof AgentBulkMutationRequestSchema
>;
export type MerchantCheckoutConfig = z.infer<
  typeof MerchantCheckoutConfigSchema
>;
export type MerchantCheckoutConfigUpdateRequest = z.infer<
  typeof MerchantCheckoutConfigUpdateRequestSchema
>;
export type MerchantCertificationView = z.infer<
  typeof MerchantCertificationViewSchema
>;
export type CertificationAreaView = z.infer<typeof CertificationAreaViewSchema>;
export type MerchantWebmcpView = z.infer<typeof MerchantWebmcpViewSchema>;
export type MerchantWebmcpSnippetResponse = z.infer<
  typeof MerchantWebmcpSnippetResponseSchema
>;
export type MerchantNlwebStatus = z.infer<typeof MerchantNlwebStatusSchema>;
export type MerchantNlwebReindexResponse = z.infer<
  typeof MerchantNlwebReindexResponseSchema
>;
export type MerchantRuleStats = z.infer<typeof MerchantRuleStatsSchema>;
export type MerchantMcpTools = z.infer<typeof MerchantMcpToolsSchema>;
