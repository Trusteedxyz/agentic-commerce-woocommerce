/**
 * @agenticmcpstores/merchant-contracts — shared contracts.
 *
 * Re-exports schemas, DTOs, HTTP client, and errors. Hosts can import either
 * from the root or via subpath exports defined in package.json.
 */
export * from "./schemas/index.js";
export * from "./agent-readiness/remediation-kind.js";
export * from "./agent-readiness/probe-presentation.js";
export * from "./agent-readiness/observed-presentation.js";
// dto re-exports z.infer aliases for the schemas above. `MerchantRuleStats`
// is intentionally declared in both the schema module (GAP-B) and the dto
// barrel (existing DTO convention); they are the same z.infer type. Re-export
// the dto barrel without the duplicate to keep the root surface unambiguous.
export type {
  TrustScoreResponse,
  TrustScoreReady,
  TrustScorePending,
  TrustOnboardingChecklist,
  TrustReceipt,
  TrustReceiptsListResponse,
  TrustReceiptExportRequest,
  TrustReceiptExportResponse,
  KeyRotationGracePeriod,
  KeysStatus,
  AuditLogEntry,
  AuditLogQueryResponse,
  ComplianceResponse,
  ComplianceSummary,
  ComplianceActionRequired,
  TrustOverview,
  TrustReceiptByOrderResponse,
  MerchantOrder,
  MerchantOrderDetail,
  MerchantOrdersListResponse,
  PaymentMethodView,
  PaymentMethodsListResponse,
  PaymentMethodRotateRequest,
  MerchantAgentView,
  MerchantAgentsListResponse,
  AgentMutationAction,
  AgentMutationRequest,
  AgentBulkMutationRequest,
  MerchantCheckoutConfig,
  MerchantCheckoutConfigUpdateRequest,
  MerchantCertificationView,
  CertificationAreaView,
  MerchantWebmcpView,
  MerchantWebmcpSnippetResponse,
  MerchantNlwebStatus,
  MerchantNlwebReindexResponse,
  MerchantMcpTools,
} from "./dto/index.js";
export * from "./http/index.js";
