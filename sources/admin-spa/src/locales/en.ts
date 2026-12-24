// src/locales/en.ts — English translations for the WP Admin SPA
import type { Translations } from "./es.js";

export const en: Translations = {
  common: {
    loading: "Loading...",
    error: "Error",
    errorUnknown: "Unknown error",
    save: "Save",
    cancel: "Cancel",
    close: "Close",
    back: "Back",
    retry: "Try again",
    active: "Active",
    inactive: "Inactive",
    enabled: "Enabled",
    disabled: "Disabled",
    noData: "No data",
    notifications: "Notifications",
    closeNotification: "Close notification",
    loadingMore: "Loading…",
    loadMore: "Load more",
    configSaved: "Settings saved successfully.",
  },

  menu: {
    inicio: "Home",
    misVentas: "My sales",
    agentes: "Agents",
    misReglas: "My rules",
    metodosPago: "Payment methods",
    confianza: "Trust",
    ajustes: "Settings",
  },

  confianza: {
    tabsAriaLabel: "Trust sections",
    tabResumen: "Overview",
    tabPreparacion: "Agent readiness",
    tabSeguridad: "Security and audit",
    loading: "Loading...",
  },

  ajustes: {
    tabsAriaLabel: "Settings sections",
    tabGeneral: "General",
    tabCheckout: "Checkout",
    tabAgencias: "Agencies with access",
    tabCertWebmcp: "Certification and WebMCP",
    loading: "Loading...",
  },

  agencias: {
    intro:
      "These are the agencies that can see your store's data. You can withdraw their access whenever you like.",
    empty: "No agency has access to this store.",
    loading: "Loading...",
    loadError: "We could not load the data. Try again in a moment.",
    logError: "We could not load the log.",
    actionError: "We could not complete the action. Please try again.",
    statusPending: "Pending confirmation",
    statusActive: "Active",
    statusPaused: "Suspended",
    scopeRead: "Read-only",
    scopeManage: "Full management",
    since: "since {{date}}",
    lastAccess: "Last access",
    noAccessYet: "No access yet",
    unknownPerson: "Unnamed person",
    confirm: "Confirm",
    viewLog: "View log",
    withdraw: "Withdraw access",
    withdrawYes: "Yes, withdraw",
    cancel: "Cancel",
    withdrawWarning:
      "{{name}} will stop seeing your store right away. You can give access again with a new invitation or a code.",
    changes: {
      LINK_ACTIVATED: "Access turned on",
      LINK_REVOKED: "Access withdrawn",
      LINK_SUSPENDED: "Access paused",
      LINK_CONFIRMED: "Access confirmed",
      INVITATION_CREATED: "Invitation sent",
      INVITATION_ACCEPTED: "Invitation accepted",
      INVITATION_REJECTED: "Invitation rejected",
      INVITATION_EXPIRED: "Invitation expired or cancelled",
      MANAGE_GRANTED: "Full management turned on",
      MANAGE_WITHDRAWN: "Full management withdrawn",
      RULE_CHANGED_BY_AGENCY: "Rule changed by the agency",
      MODE_CHANGED_BY_AGENCY: "Rule mode changed by the agency",
      HITL_DELEGATION_GRANTED: "Permission to decide paused purchases granted",
      HITL_DELEGATION_WITHDRAWN:
        "Permission to decide paused purchases withdrawn",
      HITL_DECIDED_BY_AGENCY: "Paused purchase decided by the agency",
    } as Record<string, string>,
  },

  inicio: {
    title: "How is my store doing today?",
    subtitle: "What needs your attention and what shopping agents are doing.",
    freshness: "Updated {{age}} · {{date}}",
    freshnessDelayed:
      "Could not refresh the summary. Showing data from {{date}}.",
    freshnessUnknown: "No update time yet.",
    attentionTitle: "Needs attention",
    attentionChecking: "Checking whether anything is pending…",
    attentionAllClear: "All good. Nothing needs your decision right now.",
    attentionPartial:
      "Not everything could be checked. Review the cards below that show an error or missing permission.",
    attentionProtectionTitle:
      "Agent purchases in your store don't carry a signed receipt yet",
    attentionProtectionDesc:
      "Turn on protection so agent purchases that go through the Trusteed checkout carry a signed receipt.",
    activate: "Activate my protection",
    activating: "Activating…",
    activateError: "Could not activate protection:",
    attentionAgentsOne: "1 agent is waiting for your decision",
    attentionAgentsMany: "{{count}} agents are waiting for your decision",
    attentionAgentsAction: "Review agents",
    attentionApprovalsOne: "1 agent purchase is waiting for your approval",
    attentionApprovalsMany:
      "{{count}} agent purchases are waiting for your approval",
    attentionApprovalsDesc:
      "If you don't approve it before it expires, the agent won't be able to complete it.",
    attentionApprovalsAction: "Review purchases",
    attentionComplianceAction: "View in Trust",
    severityCritical: "Urgent",
    severityWarning: "Notice",
    kpisTitle: "Key figures",
    kpiLoading: "Loading {{name}}",
    kpiRetry: "Retry",
    kpiErrorTitle: "Could not load",
    kpiErrorBody: "The rest of the screen is not affected.",
    kpiForbiddenTitle: "No permission",
    kpiForbiddenBody:
      "Your user cannot see this data. Ask the store administrator for access.",
    kpiDelayed: "Could not refresh. Data from {{date}}.",
    protectionName: "Protection",
    protectionQuestion: "Are my sales signed?",
    protectionActive: "Active",
    protectionActiveDetail: "Key {{kid}}",
    protectionGraceDetail: "{{count}} key in grace period",
    protectionGraceDetailMany: "{{count}} keys in grace period",
    protectionInactive: "Not activated",
    protectionInactiveDetail:
      "Agent purchases do not carry a signed receipt yet.",
    protectionLink: "View security",
    trustName: "Trust Score",
    trustQuestion: "Do agents trust my store?",
    trustComputing: "Computing",
    trustComputingDetail:
      "Trusteed is analysing your store. Come back in a few minutes.",
    trustInsufficient: "Not enough data",
    trustInsufficientDetail:
      "There is not enough evidence yet to score your store.",
    trustScoreValue: "{{score}} / 100",
    trustStale: "Out of date",
    trustLevelColdStart: "New store",
    trustLevelHumanEstablished: "Has sales history",
    trustLevelAgentThin: "Few agent sales",
    trustLevelAgentVerified: "Verified with agents",
    trustLevelInsufficient: "Not enough data",
    trustEvidence:
      "Orders reported by your store that count towards the score: {{agent}} with an identified agent · {{human}} without an identified agent · connected {{days}} days ago",
    trustCap: "Current cap: {{cap}} / 100",
    trustComputedAt: "Computed: {{date}}",
    trustLink: "View details",
    salesName: "Sales by agents",
    salesQuestion: "How much are they buying from me?",
    salesPeriod: "Last 30 days (UTC)",
    salesOrdersOne: "1 order",
    salesOrdersMany: "{{count}} orders",
    salesCompareLine:
      "{{agentAmount}} of {{totalAmount}} ({{agentOrders}} of {{totalOrders}} orders) by agents in {{days}} days",
    salesCompareLineOne:
      "{{agentAmount}} of {{totalAmount}} ({{agentOrders}} of 1 order) by agents in {{days}} days",
    salesIncomplete: "Incomplete data",
    salesExcludedOne: "1 order with no known amount",
    salesExcludedMany: "{{count}} orders with no known amount",
    salesTruncated:
      "Partial summary: the store has more orders than could be read in this period",
    salesEmpty: "No sales to agents",
    salesEmptyDetail: "No agent has bought in the last 30 days.",
    salesLink: "View my sales",
    byAgentTitle: "Sales by agent",
    byAgentIntro:
      "Sales made by agents in the last 30 days, by agent and by channel.",
    byAgentDefinition:
      "Realized orders: confirmed and not cancelled. Test purchases are not included.",
    byAgentEmpty: "There are no agent sales in this period yet.",
    byAgentError: "We could not calculate sales right now.",
    byAgentRetry: "Try again",
    byAgentLoading: "Calculating sales by agent",
    byAgentOfTotal:
      "{{agentAmount}} of {{totalAmount}} ({{agentOrders}} of {{totalOrders}} orders)",
    byAgentColAgent: "Agent",
    byAgentColSource: "How we know",
    byAgentColOrders: "Orders",
    byAgentColAmount: "Amount",
    byAgentColRefunded: "Refunded",
    byAgentChannels: "By channel",
    byAgentChannelUnregistered: "Channel not recorded",
    byAgentSourceReceipt: "With signed receipt",
    byAgentSourceVerified: "Verified agent",
    byAgentSourceDeclared: "Reported by your store",
    byAgentSourceUnidentified: "Unidentified agent",
    byAgentSourceSession: "By purchase session",
    byAgentUnnamed: "Agent",
    byAgentTruncated:
      "There are too many orders to show the detail for this period; try a shorter period.",
    byAgentUnknownAmounts:
      "{{count}} orders with no known amount are not added up.",
    byAgentUnattributed: "{{count}} agent orders not broken down.",
    rulesName: "Rule blocks",
    rulesQuestion: "Are my rules stopping purchases?",
    rulesPeriod: "Last 7 days",
    rulesBlocksOne: "1 block",
    rulesBlocksMany: "{{count}} blocks",
    rulesPendingOne: "1 purchase needed approval",
    rulesPendingMany: "{{count}} purchases needed approval",
    rulesFailOpenOne: "1 check could not be evaluated",
    rulesFailOpenMany: "{{count}} checks could not be evaluated",
    rulesEstimated: "Allowed purchases: estimated figure",
    rulesEmpty: "No activity",
    rulesEmptyDetail:
      "Your rules have recorded no activity in the last 7 days.",
    rulesLink: "View my rules",
    agentsName: "Agents",
    agentsQuestion: "Who buys from me and what awaits my decision?",
    agentsPeriod: "Agents with their own identity and guests",
    agentsActiveOne: "1 active",
    agentsActiveMany: "{{count}} active",
    agentsPendingOne: "1 to review",
    agentsPendingMany: "{{count}} to review",
    agentsGuestsOne: "1 guest agent",
    agentsGuestsMany: "{{count}} guest agents",
    agentsEmpty: "No agents with their own identity",
    agentsEmptyDetail:
      "There are no guest agents either. Agents that only state their name (ChatGPT, Claude…) show up in My sales.",
    agentsLink: "View agents",
    readinessLink: "See how agents read your store (Agent readiness)",
    recentTitle: "Latest sales to agents",
    recentTableLabel: "Latest sales to shopping agents",
    recentColDate: "Date",
    recentColType: "Type",
    recentColAgent: "Agent",
    recentColReceipt: "Receipt",
    recentReceipt: "View receipt",
    recentNoReceipt: "No receipt",
    recentAgentUnnamed: "Shopping agent",
    recentEmpty: "You have no sales to agents in the last 30 days.",
    recentEmptyDesc:
      "When a shopping agent buys from your store, it will appear here.",
    recentAttemptsOne: "Awaiting confirmation: not yet recorded as a sale.",
    recentAttemptsMany:
      "{{count}} awaiting confirmation: not yet recorded as sales.",
    salesPendingOne: "1 awaiting confirmation, not yet recorded as a sale",
    salesPendingMany:
      "{{count}} awaiting confirmation, not yet recorded as sales",
    recentViewAll: "View all my sales",
    platformShopify: "Shopify",
    platformWoo: "WooCommerce",
    platformAcp: "ACP",
    platformMagento: "Magento",
    platformPrestashop: "PrestaShop",
    platformOdoo: "Odoo",
    platformWix: "Wix",
  },

  notConnected: {
    title: "Connect your store first",
    body: "This panel needs the store to be connected to Trusteed. Connect it in",
    link: "WooCommerce → Trusteed",
  },

  trustCenter: {
    title: "Trust Center",
    tabOverview: "Resumen",
    tabReceipts: "Ventas IA",
    tabKeys: "Claves",
    tabAudit: "Auditoría",
    tabsAriaLabel: "Trust Center tabs",
    loading: "Loading...",
  },

  trustReceipts: {
    panelTitle: "Trust panel",
    scoringMethodLink: "How we determine your store score",
    errorLoadingData:
      "Your store data will load as soon as the service is available.",
    noData: "No data.",
    scoreLow: "0 — Low",
    scoreMid: "50 — Medium",
    scoreCap: "Cap: {{cap}}/100",
    scoreHigh: "90–100 — Excellent",
    scoreCurrent: "Current cap: {{cap}}/100",
    scoreComputing: "Computing…",
    scoreExcellent: "Excellent",
    scoreImprovable: "Improvable",
    scoreNeedsAttention: "Needs attention",
    coldStartDesc:
      "Your store is just getting started. This score rises as you complete the basic steps and receive your first sales.",
    humanEstablishedDesc:
      "You have a good track record as a seller. Your score can reach up to 85/100 before your first sale to a shopping agent.",
    scoreHighDesc:
      "Your store has a very high score. Keep your catalogue, policies and shipping up to date.",
    scoreMidDesc:
      "Your store is well rated among agents. Review the yellow areas to keep improving.",
    scoreLowDesc:
      "Some buying agents have doubts. Act on the red areas as soon as possible.",
    computedAt: "Computed on {{date}} UTC",
    pendingActionsOne: "pending improvement",
    pendingActionsMany: "pending improvements",
    breakdownTitle: "Score breakdown",
    coldStartNotice:
      "Your store is just getting started. The seller history score and agent experience will be available when you have more activity — this is normal, not negative.",
    // "Why this figure?". Explains the published score;
    // does not change it. Only via GET /v1/embed/merchant/trust-score/evidence.
    evidence: {
      toggleShow: "Why this figure?",
      toggleHide: "Hide the explanation",
      loading: "Loading the explanation…",
      unavailable: "There isn't an explanation available for your store yet.",
      readFailed:
        "We couldn't read the explanation right now. Try again later.",
      note: "This explanation is for information only: it doesn't change the published figure and isn't part of the signed score agents see.",
      statusMeasured: "Measured",
      statusNotApplicable: "Not applicable",
      statusUnreadable: "Could not be read",
      weightLabel: "weight {{pct}}%",
      humanOrdersOne: "{{n}} order from a person",
      humanOrdersMany: "{{n}} orders from people",
      agentOrdersOne: "{{n}} order from an agent",
      agentOrdersMany: "{{n}} orders from agents",
      storeAgeDaysOne: "{{n}} day since opening",
      storeAgeDaysMany: "{{n}} days since opening",
      receiptsTotalOne: "{{n}} receipt in the last {{days}} days",
      receiptsTotalMany: "{{n}} receipts in the last {{days}} days",
      receiptsUnreadable: "We couldn't read the receipts right now.",
      flagsTitle: "Open issues",
      flagsNone: "No open issues.",
      flagsUnreadable: "We couldn't read the issues right now.",
      flagsCountOne: "{{n}} open issue",
      flagsCountMany: "{{n}} open issues",
      flagOpenedAt: "opened on {{date}}",
      componentLabels: {
        merchantReliabilityBase: "Seller history",
        agenticReadiness: "Readiness for shopping agents",
        agenticEvidence: "Agent experience with your store",
        externalAssurance: "External verification",
      },
      reasonCodes: {
        not_enough_data:
          "There isn't enough data to measure this yet. It doesn't count toward the score; its weight is shared among the other parts.",
        no_agent_purchases_observed:
          "There are no observed agent purchases yet. It doesn't count toward the score; its weight is shared among the other parts.",
        no_fulfillment_data:
          "There aren't any measured deliveries in the window yet.",
        no_dispute_data: "There isn't a dispute rate available yet.",
        not_measured_yet:
          "This indicator isn't measured yet. It doesn't count toward the score; its weight is shared among the other parts.",
        no_verifiable_age: "There isn't a verifiable store age.",
        no_orders_in_window:
          "There aren't any orders from people in the window yet.",
        integrity_not_scored: "Receipt integrity isn't part of the score.",
        no_receipts_in_window:
          "There aren't any receipts in the window to measure it.",
        source_unreadable: "We couldn't read the source for this calculation.",
      },
    },
    notApplicable: "Not applicable yet",
    weightLabel: "weight {{pct}}%",
    noDataLabel: "No data",
    countWillActivate: "Will count when activated:",
    measuredNow: "What is measured at your current stage",
    checklistTitle: "What can I do to improve my score?",
    checklistProgress: "{{done}} of {{total}} completed",
    checklistMissingMany:
      "— you still need {{count}} things to reach the maximum",
    checklistMissingOne:
      "— you still need {{count}} thing to reach the maximum",
    checklistAllDone: "— everything is in order to get started",
    checklistNow: "Right now",
    checklistAutoTitle: "With your first sales",
    checklistAutoNote:
      "These factors are measured automatically when orders start coming in. You don't need to do anything — the system collects them automatically.",
    checklistAutoActiveNote:
      "These factors are now being measured from your real sales and already count toward your score.",
    practicesTitle: "Three things that always work",
    faqTitle: "Questions everyone asks",
    securityTitle: "Is your store protected?",
    securityActiveDesc:
      "Agent purchases that go through the Trusteed checkout carry a signed receipt.",
    securityProtectionActive: "Active protection.",
    securityRotationWarning:
      "It has been more than {{days}} days since protection was last renewed. Contact support if you notice anything unusual.",
    securityNotActive: "Your store does not yet have the trust seal activated.",
    securityActivate: "Activate my protection →",
    goToKeys: "Activate my protection",
    // Next-milestone labels keyed by the API `milestone.<key>` value.
    milestoneText: {
      no_store: "Open your store to start building your reputation.",
      cold_start:
        "Complete onboarding and make your first sales to raise your score.",
      human_established:
        "Make your first sales to shopping agents to unlock the top score tier.",
    } as Record<string, string>,
    // Recommendation labels keyed by the API `rec.<key>` value.
    recText: {
      activate_security_key: "Activate your trust seal (signing key).",
      add_return_policy: "Add a clear return policy.",
      add_shipping_policy: "Add an estimated shipping time.",
      complete_first_agent_sale:
        "Complete your first sale to a shopping agent.",
      more_agent_sales: "Get more sales to shopping agents.",
      improve_fulfillment_rate: "Improve your on-time shipping rate.",
      reduce_disputes: "Reduce disputes and refunds.",
      external_assurance_unavailable:
        "External assurance is not available yet.",
    } as Record<string, string>,
    checklistSello: "Security seal active",
    checklistSelloDetail:
      "Creates the key Trusteed uses to sign the receipts of your sales to shopping agents.",
    checklistCompliance: "No pending compliance actions",
    checklistComplianceDetail:
      "There are pending compliance actions (GDPR, eIDAS, PCI or schema.org). Start by reviewing your store's payment settings.",
    checklistComplianceAction: "Open payment settings in WooCommerce",
    checklistDevoluciones: "Returns policy",
    checklistDevolucionesDetail:
      "How many days does the customer have? Do you cover return shipping? If it is not written down, an agent cannot check it.",
    checklistDevolucionesAction: "Open policies page in WooCommerce",
    checklistEnvio: "Estimated shipping time",
    checklistEnvioDetail:
      "Specify how many days you take to ship. If you don't, it looks like you're unsure about your own process.",
    checklistEnvioAction: "Open shipping settings in WooCommerce",
    checklistSomeUnchecked: "— the rest could not be checked",
    checklistUnverified: "We could not check it on your store",
    checklistUnverifiedHint:
      "We look for a published returns/shipping page on your store. It counts neither as done nor as pending.",
    checklistCatalogo: "Catalogue with photos, prices and descriptions",
    checklistCatalogoDetail:
      "Your products need a photo, real price, updated stock and a description. This counts from day one.",
    checklistCatalogoAction: "Open product list",
    checklistFulfillment: "On-time shipping",
    checklistFulfillmentDetail:
      "Measured automatically — the % that arrive within the promised timeframe.",
    checklistDisputes: "Few disputes and refunds",
    checklistDisputesDetail:
      "Measured automatically — the % of orders with a claim in the last 90 days.",
    storeAgeLine: "Your store has been open for",
    storeActive: "active",
    storeYear: "year",
    storeYears: "years",
    storeDays: "days",
    practice1Title: "Keep your catalogue up to date",
    practice1Body:
      "Update stock, prices and photos so automated buyers see what you actually have. If what you show doesn't match what you have, trust goes down.",
    practice2Title: "Put your return rules in writing",
    practice2Body:
      "How many days does the customer have to return? Do you cover return shipping? Store credit or full refund? If it's not written down, automated buyers count it against you.",
    practice3Title: "Ship fast and without surprises",
    practice3Body:
      "When an order arrives late or a claim is made, your score drops. You don't need to be Amazon — just do what you promise. If you say 3 days, ship in 3 days.",
    faq1Q: "Is this score the same as the star ratings customers give me?",
    faq1A:
      "No. Stars are given by people who buy. This score is calculated by Trusteed by looking at how your store works internally: whether stock matches, whether orders arrive, whether there are claims. It's a completely different thing.",
    faq2Q: "If I have 100 points, will I sell more?",
    faq2A:
      "Not directly. The score is one more signal about your store, not a promise of more sales. Whether they buy or not depends on your prices, your catalogue and what you sell.",
    faq3Q: "Can I lose visibility before my store gets closed?",
    faq3A:
      "Yes. If the score drops a lot, you first appear less in searches. If it keeps dropping, the store gets hidden. And if it's not fixed, it can be suspended. That's why it's best to act before it reaches that point.",
    humanOrders: "order",
    humanOrdersPlural: "orders",
    humanOrdersOf: "without an identified agent",
    agentSale: "order",
    agentSalePlural: "orders",
    agentSalesOf: "with an identified agent",
    confidenceInsufficient: "Complete the setup to see your score",
    confidenceColdStart: "Insufficient history",
    confidenceHumanEstablished: "Seller with human history",
    confidenceAgentThin: "First agent sales",
    confidenceAgentVerified: "Verified with agents",
    unlockAreaDefault:
      "This area will activate when you have more activity in your store.",
    unlockMerchantColdStart:
      "Activates when you have at least 5 customer sales. You don't have enough history yet.",
    unlockAgentColdStart: "Activates with your first sales to shopping agents.",
    unlockAgentHuman: "Activates with your first sales to shopping agents.",
    dimMerchantReliability: "🏪 What is your track record as a seller?",
    dimAgenticReadiness: "⚙️ Is your store ready for shopping agents?",
    dimAgenticEvidence: "🤝 What experience have agents had with your store?",
    subDim: {
      setupQuality: "Catalog, policies & pricing",
      protocolSecurity: "Security seal (digital signature)",
      complianceHealth: "No errors in your payment methods",
      integrationFreshness: "Catalog up to date & synced",
      fulfillmentPerformance: "Orders shipped on time",
      disputeAndRefundHealth: "Few claims or returns",
      orderCompletionHealth: "Orders completed without cancellation",
      catalogOperationalQuality: "Complete & up-to-date catalog",
      storeAgeConfidence: "Store age & history",
      humanOrderVolumeConfidence: "Number of customers served",
      agentCheckoutSuccessRate: "Agent purchases completed",
      agentFulfillmentOnTimeRate: "On-time shipping to agent buyers",
      agentDisputeRefundHealth: "Few disputes on agent sales",
      receiptIntegrity: "Signed digital receipts",
      agentLatencyAndToolReliability: "Response speed to agents",
      repeatAgentSuccess: "Agents that come back to buy",
      policyEscalationResolution: "Pending approvals resolved in time",
      policyStateConsistency:
        "Your store does not change between approval and purchase",
      fulfillmentRate: "Orders shipped on time",
      disputeRate: "Few complaints or returns",
      returnWindowClarity: "Return rules are written down",
      catalogCompleteness: "Products with photos, prices and stock",
      storeAgeBonus: "How long your store has been open",
      hasActiveKey: "Active digital signing key",
      hasShippingPolicy: "Shipping time is written down",
      hasReturnPolicy: "Return rules are written down",
      paymentMethodsSetup: "You can receive payments",
      mcpEndpointHealthy: "Shopping agents can reach your store",
      agentOrderSuccessRate: "Shopping agents complete their orders",
      trustReceiptCoverage:
        "Signed receipts on Trusteed checkout purchases with protection on",
      agentConsentCompliance: "Shopping agents have accepted your store terms",
    },
  },

  paymentMethods: {
    title: "Payment methods",
    ariaLoading: "Loading payment methods",
    errorLoading: "Could not load payment methods:",
    noMethods: "No payment methods configured.",
    listAriaLabel: "Payment methods list",
    rotateBtnLabel: "Rotate credentials for {{label}}",
    rotateBtn: "Rotate credentials",
    dialogTitle: "Rotate credentials",
    dialogDesc:
      "Are you sure you want to rotate the credentials? This action cannot be undone.",
    confirmBtn: "Confirm",
    cancelBtn: "Cancel",
    rotating: "Rotating...",
    rotateSuccess: "Credentials rotated successfully",
    rotateErrorFallback: "Error rotating credentials",
    closeNotification: "Close notification",
    statePending: "Pending",
    stateActive: "Active",
    stateError: "Error",
    stateDisabled: "Disabled",
  },

  aprobaciones: {
    title: "Purchases waiting for your approval",
    intro:
      "You have a rule that asks for your approval before an agent completes certain purchases. Until you decide, the purchase is paused; once it expires, the agent has to start over.",
    loading: "Loading purchases to approve…",
    errorLoading: "Couldn't load the purchases to approve:",
    empty: "No purchase is waiting for your approval.",
    listLabel: "Purchases to approve",
    agent: "Agent",
    amountUnknown: "Amount not available",
    itemsOne: "1 item",
    itemsMany: "{{count}} items",
    expiresIn: "Expires in {{min}} min",
    expiresSoon: "Expires in less than 1 min",
    approve: "Approve",
    reject: "Reject",
    deciding: "Saving…",
    decisionError: "Couldn't save your decision:",
    decisionExpired:
      "This purchase had already expired: the agent will have to start over.",
    decisionAlreadyResolved: "This purchase had already been decided.",
    approvedTitle: "Purchase approved",
    approvedDetail:
      "If the agent is still waiting, it can complete the purchase by retrying with the same cart. This screen does not notify it by itself.",
    rejectedTitle: "Purchase rejected",
    rejectedDetail:
      "The agent will see the rejection and must start again if it wants to retry.",
    dismiss: "Got it",
    ruleR043: "Purchase that needs your approval",
    ruleR044: "An agent's first purchases",
    ruleR066: "Agent under watch",
    ruleR067: "Estimated shipping in the total",
    reasonR043: "Your approval rule for agent purchases",
    reasonR070: "The agent did not say what the buyer asked for",
    ruleR070: "The agent did not say what the buyer asked for",
  },
  escalera: {
    title: "How far do you let agents go?",
    intro:
      "Choose how much they can do in your store. You always decide when to move up, and you can go back whenever you like. Your store remains the seller: you set the rules up front and, when a receipt exists, you have the proof afterwards.",
    loading: "Loading your trust step…",
    errorLoading:
      "We could not load this section. Your configuration has not changed; try again in a few minutes.",
    errorSaving:
      "We could not save the change. Your configuration is as it was.",
    saving: "Saving…",
    current: "Your current step",
    statusAvailable: "Available",
    statusSupported: "With support",
    statusPlanned: "Planned",
    cotizarCaveat:
      "Stops agent purchases through MCP. Other purchase channels follow your usual rules.",
    aprobacionCaveat:
      "Approval applies to agent purchases through MCP. Other purchase channels follow your usual rules.",
    notMeasuredAll: "Not measured",
    unknownFact: "Other data point",
    bandInvalid:
      "Enter an amount greater than 0 and up to 100,000, with at most two decimals.",
    personalizado:
      "You currently have a custom rule setup. If you pick a step, the rule modes are adjusted and your limits are kept.",
    rungs: {
      cotizar: {
        title: "Quote without charging",
        description:
          "Agents can search, read your conditions and ask for a total with shipping. If an agent tries to pay, your rules watch without blocking and you see what they would have done.",
      },
      con_aprobacion: {
        title: "Purchase with approval",
        description:
          "The agent prepares the order and you approve it before payment, from this panel. When the purchase issues a receipt, it is signed.",
      },
      delegada: {
        title: "Delegated purchase",
        description:
          "The agent buys on its own within your limits. Above the amount you choose, you still approve.",
      },
    },
    supportedReconfirm:
      "Asking again if the price changes before payment: With support.",
    previstoPresence: "Buyer confirmation with their passkey: Planned.",
    readinessTitle: "What we have seen on this step",
    readinessGoal: "To move up to “{{to}}”",
    guidance:
      "As a reference: about {{days}} days and {{approvals}} decided approvals. It is a guide, not a requirement.",
    guidanceMet: "What we have seen fits what is usual before moving up.",
    guidanceNotMet:
      "With little activity this takes time. You can move up whenever you like; you can always go back.",
    notMeasured: "We could not check this data right now.",
    factMet: "Met",
    factNotMet: "Not yet",
    facts: {
      days_in_rung: "Days on this step",
      agents_seen: "Agents that have come by",
      purchase_attempts_stopped: "Purchase attempts this step stopped",
      rules_would_have_fired: "Rules that would have triggered",
      approvals_decided: "Approvals decided",
      approvals_expired: "Approvals that expired undecided",
      price_reconfirmations: "Re-confirmations after a price change",
      receipts_without_unknown_outcome: "Receipts with a known outcome",
    },
    bandLabel: "Amount above which you keep approving (optional)",
    bandHint:
      "Leave it empty to keep the one you already have. If you have none, the usual one applies: 200, in your store currency.",
    confirmFromCustom: {
      title: "Change from a custom setup",
      body: "Your rules are currently set by hand. Choosing a step changes the mode of the Starter Kit rules to match it: some will go from enforcing to observe-only, or the other way round. Advanced rules and your limits are not touched.",
    },
    confirmDelegada: {
      title: "Move to delegated purchase",
      body: "Agents will be able to buy through MCP without asking your permission for each order, always within your limits; above the amount you set, you keep approving. Your limits are kept and you can go back to the previous step whenever you like.",
      confirm: "Confirm",
      cancel: "Cancel",
    },
  },
  expediente: {
    title: "Operation record",
    intro:
      "What happened in this purchase, step by step, who confirms it and when. If something is not confirmed yet, we say so.",
    back: "Back to my orders",
    openLink: "View record",
    openLinkFor: "View record for order {{order}}",
    overdueBadge: "Receipt overdue",
    openLinkTitle: "See what happened in this purchase, step by step",
    loading: "Loading the record…",
    notFound: "We could not find this operation in your store.",
    unreadable: "We could not read the record right now; please try again.",
    retry: "Try again",
    stepsAriaLabel: "Operation steps",
    sourceLabel: "Source",
    updatedAt: "Record generated on {{date}}",
    incoherencesTitle: "Worth checking",
    nextActionsTitle: "Next steps",
    state: {
      confirmed: "Confirmed",
      pending: "Pending confirmation",
      failed: "Failed",
      unavailable: "Not available",
      read_failed: "Could not be read",
      none: "No record",
    } as Record<string, string>,
    steps: {
      request: "Agent request",
      authorization: "Authorization",
      conditions: "Your store's conditions",
      consulted: "What was checked",
      decision: "Decision",
      approvals: "Approvals",
      order: "Order",
      payment: "Payment",
      delivery: "Delivery",
      receipts: "Signed receipts",
    } as Record<string, string>,
  },

  misVentas: {
    title: "My sales",
    tabOrders: "My orders",
    tabReceipts: "AI Sales",
    tabKeys: "Keys",
    tabAudit: "Audit",
    tabApprovals: "To approve",
    tabsAriaLabel: "My sales sections",
    ordersSection: "All my orders",
    ordersSectionDesc:
      "Here you can see all orders placed in your store, from both regular and shopping agents.",
    ordersErrorLoading: "Could not load orders:",
    ordersEmpty: "You have no orders registered yet.",
    ordersEmptyDesc:
      "When someone buys from your store, the order will appear here.",
    ordersTableLabel: "Orders list",
    colOrderNumber: "Order no.",
    colStore: "Channel",
    colStatus: "Status",
    colTotal: "Total",
    colBuyer: "Who bought",
    colDate: "Date",
    platformShopify: "Shopify",
    platformWoo: "WooCommerce",
    platformAcp: "Agent purchase",
    channels: {
      MCP: "Agent · MCP",
      UCP: "Agent · UCP",
      ACP: "Agent · ACP",
      WEBMCP: "Agent · WebMCP",
      BROWSER: "Agent · in-browser payment",
    } as Record<string, string>,
    rails: {
      x402: "x402 (USDC)",
      stripe: "Stripe",
      stripe_spt: "Stripe (shared token)",
      merchant_card: "Card · your Stripe",
      paypal: "PayPal",
      kyapay: "KYAPay",
      mock: "Simulated payment",
    } as Record<string, string>,
    totalUnknown: "No data",
    openReceipt: "Open the signed receipt for this purchase",
    receiptLoadError: "Could not open the receipt:",
    statusCreated: "Created",
    statusUpdated: "Updated",
    statusPaid: "Paid",
    statusFulfilled: "Fulfilled",
    statusCancelled: "Cancelled",
    statusRefunded: "Refunded",
    buyerAuto: "🤖 Shopping agent #{{id}}",
    buyerHuman: "No agent identified",
    buyerAgent: "🤖 Agent",
    buyerClients: {
      chatgpt: "ChatGPT",
      claude: "Claude",
      gemini: "Gemini",
      grok: "Grok",
      script: "script",
      other: "other agent",
    } as Record<string, string>,
    buyerDeclaredHint: "Identity declared by the agent itself, not verified.",
    buyerExternalSuspected: "Probable external agent (unverified)",
    buyerExternalSuspectedHint:
      "A hint from the order's signals, not an identification: it may not be an agent. It did not go through Trusteed.",
    loadMoreOrders: "Load more orders →",
    receiptsSection: "Receipts from shopping agent sales",
    receiptsSectionDesc:
      "When an agent buys through the Trusteed checkout with protection turned on, Trusteed issues a signed receipt with the date and time of issue. Purchases made on your store's own checkout page, without going through the Trusteed checkout, have no Trusteed receipt.",
    receiptsBenefits:
      "✅ What is it for? If a buyer claims 'I never placed that order', this receipt — signed and tamper-evident — is solid backup: you can download it and hand it to your bank or solicitor. On its own it does not replace the evidence they may require in a dispute. We store it automatically for as long as the law in your country requires (5–10 years), with nothing to do on your end.",
    receiptsRegulation:
      "🏛️ Technical level: these receipts are designed to follow the EU electronic-signature standard (eIDAS) and carry a Trusteed digital signature with the time of issue; they do not yet carry a timestamp from an independent third party. They are not yet a qualified signature or timestamp (that requires a certificate authority on the EU trusted list): they count as a verifiable integrity proof, not ready-made dispute evidence for a bank or court.",
    receiptsErrorLoading: "Could not load receipts:",
    receiptsEmpty: "No automated sale receipts yet.",
    receiptsEmptyDesc:
      "When a purchase goes through the Trusteed checkout with protection turned on, its receipt will appear here.",
    receiptsTableLabel: "AI Receipts",
    colReceiptNumber: "Receipt no.",
    colType: "Type",
    colAction: "Action",
    colBuyer2: "Buyer",
    bucketCheckout: "Purchase",
    bucketCustomer: "Query",
    bucketDiscovery: "Search",
  },

  misReglas: {
    title: "My Rules",
    infoNotice:
      "These rules are applied automatically to any buying agent that tries to purchase in your store. Enable or disable them with one click. Every active rule blocks the orders that meet its condition and can also reject legitimate purchases: enable only the ones you need.",
    errorNotice:
      "We could not load your rules: this list is provisional and all rules appear off even if some are on. Reload the page to see the real state before changing anything.",
    rulesByCategoryTitle: "Rules by category",
    activeCountLabel: "{{active}} of {{total}} rules active",
    ruleActive: "Active",
    ruleInactive: "Inactive",
    blockedLast7d: "{{count}} blocked 7d",
    failOpenLast7d: "{{count}} fail-open 7d",
    noEvaluationsLast7d: "No evaluations 7d",
    evaluatedNoBlocksLast7d: "{{count}} evaluated · 0 blocked 7d",
    evaluationsNotMeasured: "Activity not measured",
    wouldHaveBlockedLast7d: "{{count}} would have blocked 7d",
    // R070 (`ReglaIntencionRequerida`)
    r070: {
      partialTitle: "Where it applies.",
      partial:
        "It only acts on purchases an agent makes through Trusteed. Purchases in your store that do not go through it carry no buyer intent, so this rule does not stop them.",
      note: "For agent purchases that arrive without saying what the buyer asked for. You can have them sent to you for approval (the default) or block them, optionally only from an amount. With “block”, the agent has to come back stating what the buyer asked for before paying; if you want to review it yourself, choose “ask for my approval”.",
      observe:
        "With “record” no purchase changes. In agent activity you will see when it would have asked for your approval or blocked.",
      noSignal:
        "Available once the check of what the buyer asked for is enabled. Until then it changes no purchase.",
    },
    // R071 (`ReglaIntencionComprador`)
    r071: {
      partialTitle: "Where it applies.",
      partial:
        "It only acts on purchases an agent makes through Trusteed. Purchases in your store that do not go through it carry no buyer intent, so this rule does not stop them.",
      note: "For agent purchases that do not match what the agent said the buyer asked for: a different item, size, colour or quantity, or something nobody asked for. You can block them or require the buyer to approve them with their passkey. Your approval does not count in place of theirs: here the buyer decides. If the purchase arrives without saying what was asked for, the rule “Agent must state what the buyer asked for” handles it. What the agent declares is not proof of what the buyer said.",
      observe:
        "With “record” no purchase changes. In agent activity, under “Would have blocked”, you will see the purchases it would have stopped or sent to the buyer for their passkey.",
      noSignal:
        "Available once the check of what the buyer asked for is enabled. Until then it changes no purchase.",
      noChannelTitle: "Your store cannot ask the buyer for a passkey yet.",
      noChannel:
        "If you choose “require the passkey”, purchases that do not match the request will be stopped, because there is no way to ask for it. The agent is told to change the cart to match.",
    },
    // R043 `buyerPresence` (`ReglaPresenciaComprador`)
    r043: {
      noChannelTitle:
        "Your store cannot yet ask the buyer for this confirmation.",
      noChannel:
        "Until then, purchases above this amount cannot be completed; smaller ones carry on as normal.",
    },
    pendingConfirmationLast7d: "{{count}} needed approval (7 days)",
    // per rule IN OBSERVATION: how many times it would
    // have paused or blocked. Counts only (D8): never "false positive".
    impact: {
      observeOrderNote:
        "Rules in observe mode only count if no earlier rule has blocked the purchase",
      wouldHavePaused:
        "In the last {{days}} days it would have put {{n}} purchases on hold for a confirmation.",
      wouldHaveBlocked:
        "In the last {{days}} days it would have blocked {{n}} purchases.",
      none: "In the last {{days}} days it wouldn't have stopped any purchase.",
      readFailed:
        "We couldn't read this right now. It doesn't mean zero; try again later.",
    },
    // what happened after a rule already IN
    // ENFORCE paused or blocked a purchase. Wording fixed with Rules;
    // section title: (pendiente).
    outcome: {
      sectionTitle: "What happened to the purchases this rule stopped",
      pausedSummary:
        "In the last {{days}} days, this rule held {{paused}} purchases for your decision. You approved {{approved}}; {{completed}} of them were completed afterwards.",
      rejectedLine: "You declined {{rejected}}.",
      expiredLine: "{{expired}} expired without a decision.",
      pendingLine: "{{pending}} are still waiting for your decision.",
      untracked:
        "{{n}} can't be followed because they had no verified session.",
      pausedHint:
        "If you usually approve the purchases this rule holds, you may want to review how it's set up. If you decline them, the rule is doing what you asked.",
      blockedSummary:
        "In the last {{days}} days, this rule blocked {{blocked}} purchases. In {{completed}} of them the agent went on to buy in the same session, for example after changing the cart.",
      blockedPartial:
        "We only see blocks that left a receipt; those from agent purchases made directly on your website, in-browser payment and your platform's own checkout are not included.",
      blockedNotComputable:
        "Seeing what happened after a block needs block receipts, which are not active for your store.",
      readFailed:
        "We couldn't read this data right now. It doesn't mean zero; try again later.",
    },
    toggleAriaActive: "Disable rule",
    toggleAriaInactive: "Enable rule",
    howItWorksTitle: "How do rules work?",
    howInactive:
      "Not applied. The buying agent passes without being evaluated by this criterion.",
    howInactiveLabel: "Inactive rule:",
    howActive:
      "Evaluated on every purchase. If the buying agent breaks it, they are blocked or placed under review depending on severity.",
    howActiveLabel: "Active rule:",
    howStats:
      "The badges next to each rule show how many buyers have been affected in the last 7 days.",
    howStatsLabel: "Real-time statistics:",
    ruleActivatedMsg: "Rule activated",
    ruleDeactivatedMsg: "Rule deactivated",
    ruleChangeError: "Could not change the rule. Please try again.",
    humanCheckoutOptionLabel:
      "Also apply to human buyers (normal purchases in your store)",
    humanCheckoutActiveNotice:
      "This rule can also block normal purchases made by people in your store.",
    humanCheckoutAlwaysNotice:
      "It also blocks normal purchases made by people in your store, not only those made by agents.",
    humanCheckoutAssistantNote:
      "Purchases made through an AI assistant count as agent purchases.",
    ruleOutsideCanary:
      "This rule asks for merchant approval, which only exists in the three-bucket canary (/mcp/checkout), and this store is not in it yet. Turn it on in OBSERVE or ask for the store to join the canary.",
    paramsTitle: "Parameters",
    paramsSaveBtn: "Save parameters",
    paramsResetBtn: "Reset",
    paramsCsvHint: "Comma-separated values",
    taxonomyUnavailable:
      "Shopify category search is unavailable on this platform",
    taxonomySearchPlaceholder: "Search category…",
    taxonomyRemoveLabel: "Remove {{name}}",
    // Informational banners (no internal flag names exposed to merchants).
    r001r009Redundancy:
      "R009 will run in shadow mode (same verdict as R001 — first match wins). It will not change outcomes, only separate telemetry.",
    r002WithoutR001:
      "R001 is OFF, so R002 only blocks invalid tokens that are presented. Enable R001 to require a token on every request.",
    paramsRequiredHint: "To enable this rule, fill in:",
    paramsCsvPlaceholder: "value1, value2",
    verifiedIdentityPluginOutdated:
      "To turn this on, update the Trusteed plugin to version 2.5.1 or later.",
    verifiedIdentityPlatformUnsupported:
      "This option is not available for your platform yet.",
    verifiedIdentityCheckUnavailable:
      "We couldn't check your installation. Try again in a few minutes.",
    paramsCurrencyRequired:
      "Choose the currency of the maximum amount before turning this rule on: this store has no known currency yet.",
    paramsRequiredError: "Required parameter missing:",
    params: {
      "R001.requireAgentId": "Require agent ID",
      "R001.merchantTier": "Merchant tier (high = always require agent ID)",
      "R001.requireVerifiedIdentity":
        "Require verified identity (signature or OAuth sign-in; a guest credential is not enough)",
      "R001.requireVerifiedIdentity.help":
        "Today almost all agent purchases arrive without a verified identity; once enabled, they will be rejected. The veto applies to purchases completed through Trusteed; on WooCommerce, agent purchases finished at your store's own checkout page are also refused while this is on.",
      "R004.maxKeyAgeHours": "Max key age (hours)",
      "R009.requireAgentId": "Require agent ID",
      "R010.minCompletedOrders": "Minimum completed orders",
      "R003.allowedCategories": "Allowed categories (merchant)",
      "R012.categories": "Blocked categories",
      "option.alcohol": "Alcohol",
      "option.tobacco": "Tobacco",
      "option.firearms": "Firearms",
      "option.pharmaceuticals": "Pharmaceuticals",
      "option.adult": "Adult content",
      "option.gambling": "Gambling",
      "option.cbd": "CBD",
      "option.electronics_high_value": "High-value electronics",
      "option.jewelry": "Jewelry",
      "option.crypto": "Crypto",
      "option.gift_cards": "Gift cards",
      "option.subscriptions": "Subscriptions",
      "R014.highRiskCountries": "High-risk countries (ISO-2)",
      "R030.maxAmountCents": "Maximum order amount (store currency)",
      "R030.maxAmountCurrency": "Currency of the maximum amount (ISO 4217)",
      "R030.allowedCountries": "Allowed countries (ISO-2)",
      "R014.maxCancellations": "Max cancellations",
      "R014.windowDays": "Window (days)",
      "R015.maxDeltaBps": "Max price delta (bps)",
      "R016.minStock": "Minimum stock",
      "R018.spikeMultiplier": "Spike multiplier",
      "R018.merchantAvgOrderCents": "Merchant avg order (store currency)",
      "R018.maxItemCount": "Max items per cart",
      "R018.maxSingleSkuQty": "Max qty per SKU",
      "R021.minCompletedOrders": "Min completed orders before first purchase",
      "R022.allowedPaymentMethods": "Allowed payment methods",
      "R022.blockedPaymentMethods": "Blocked payment methods",
      "option.card": "Card",
      "option.paypal": "PayPal",
      "option.bnpl": "Buy now, pay later (BNPL)",
      "option.klarna": "Klarna",
      "option.afterpay": "Afterpay",
      "option.bank_transfer": "Bank transfer",
      "option.apple_pay": "Apple Pay",
      "option.google_pay": "Google Pay",
      "option.gift_card": "Gift card",
      "R023.windowDays": "Window (days)",
      "R023.maxRatio": "Max refund ratio (0–1)",
      "R024.windowDays": "Window (days)",
      "R024.maxDisputes": "Max disputes",
      "R025.blockPoBox": "Block PO Box addresses",
      "R025.blockFreightForwarder": "Block freight forwarders",
      "R026.requireConsent": "Require explicit consent",
      "R027.maxStoredValueCents": "Max stored value (store currency)",
      "R028.requirePurchaseOrder": "Require purchase order",
      "R032.blockedCategoryIds": "Blocked categories",
      "R034.blockedSkus": "Blocked SKUs",
      "R035.maxCents": "Max order total (store currency)",
      "R036.maxCentsPerLine": "Max amount per line (store currency)",
      "R035.maxAmountCurrency": "Currency of the cap (ISO 4217)",
      "R036.maxAmountCurrency": "Currency of the cap (ISO 4217)",
      "R043.minAmountCurrency": "Currency of the threshold (ISO 4217)",
      "R047.minAmountCurrency": "Currency of the threshold (ISO 4217)",
      "R038.maxQuantity": "Max items per order",
      "R039.maxPerSku": "Max quantity per SKU",
      "R043.ttlMinutes": "Approval window (minutes)",
      "R043.minCents": "Only require manual approval from (store currency)",
      "R043.buyerPresence": "Also ask the buyer to confirm above this amount",
      "R043.buyerPresence.help":
        "In addition to your approval, the buyer will confirm it with the passkey on their own device. If they have just registered it, they can do so 24 hours after the notice we send them. It only acts on purchases an agent makes through Trusteed, and only once Trusteed has switched it on for your store.",
      "option.buyerPresence.none": "No",
      "option.buyerPresence.passkey_over_threshold":
        "Yes, with the buyer's passkey (device sign-in)",
      "R047.minCents": "Ask for the platform approval from (store currency)",
      "R045.allowedProviderIds": "Allowed agents",
      "R045.allowedProviderIds.help":
        "Only these agents will be able to buy. Enter the agent provider identifier (e.g. openai, anthropic, amazon, visa or mastercard), separated by commas. The same identifier applies whichever way the agent arrives.",
      "R046.blockedProviderIds": "Blocked agents",
      "R046.blockedProviderIds.help":
        "These agents will not be able to buy. Enter the agent provider identifier (e.g. openai, anthropic, amazon, visa or mastercard), separated by commas. The same identifier applies whichever way the agent arrives.",
      "R048.blockedTypes": "Blocked digital types",
      "R063.maxPriceDeltaBps": "Tolerated price drift (basis points; 500 = 5%)",
      "R063.maxStockShortfall": "Units of stock that may be missing",
      "R070.onMissing":
        "If the agent does not say what the buyer asked for: ask for my approval or block the purchase",
      "R070.onMissing.help":
        "By default the purchase comes to you to approve or reject.",
      "R070.minCents": "Act from (store currency)",
      "R070.minAmountCurrency": "Currency of that amount",
      "R070.ttlMinutes": "Approval validity (minutes)",
      "R071.onMismatch":
        "If the purchase does not match: block, or require the buyer's passkey (device sign-in)",
      "R071.countInferred":
        "Also count what the agent only inferred (recommended)",
      "R071.minCents": "Act from (store currency)",
      "R071.minAmountCurrency": "Currency of that amount",
      "R065.allowedCurrencies": "Allowed currencies (ISO code, e.g. EUR)",
      "R066.minCents": "Review by hand from (store currency)",
      "R066.minAmountCurrency": "Currency of the threshold (ISO 4217)",
      "R066.ttlMinutes": "Approval window (minutes)",
      "R067.minCents": "Review estimated shipping from (store currency)",
      "R067.minAmountCurrency": "Currency of the threshold (ISO 4217)",
      "R067.ttlMinutes": "Approval window (minutes)",
      "option.license_key": "License key",
      "option.downloadable": "Downloadable",
      "option.stored_value": "Stored value",
    },
    helpLinkLabel: "What does this rule do? →",
    helpBase: "https://trusteed.xyz/en/agent-rules",
    categoryLabels: {
      identity: "Identity",
      behavior: "Behavior",
      transaction: "Transaction",
      postsale: "Post-sale",
      general: "General",
      other: "Other",
    },
    rulesMeta: {
      "R001.verified-agent-required": {
        category: "identity" as const,
        title: "Agent must identify itself",
        description:
          "If an agent or assistant wants to buy in your store, it must present its 'digital ID'. Without identification, no purchase.",
      },
      "R002.signature-spoof-block": {
        category: "identity" as const,
        title: "Block forged signature",
        description:
          "If the agent tries to buy with a digital signature that doesn't match, we stop it immediately.",
      },
      "R003.mandate-boundary-match": {
        category: "identity" as const,
        title: "Order cap and allowed categories set by the merchant",
        description:
          "If you set a €100 maximum and the assistant adds €250 to the cart, or buys a category you do not allow, the order is cancelled. It does not read any mandate from the assistant.",
      },
      "R004.new-key-friction": {
        category: "identity" as const,
        title: "Very new identity key",
        description:
          "If the agent's identity key is younger than the minimum you set (24 hours by default), the purchase is blocked. There is no waiting period: it blocks while the key is newer than that.",
      },
      "R005.revoked-agent-block": {
        category: "identity" as const,
        title: "Agent with revoked access",
        description:
          "If the assistant is on Trusteed's blacklist, it cannot buy in any store.",
      },
      "R006.provider-confidence-tier": {
        category: "identity" as const,
        title: "Block buyers with poor reputation",
        description:
          "If the agent's identity provider tells us its confidence is very low, I don't let it buy.",
      },
      "R007.cross-merchant-abuse-signal": {
        category: "identity" as const,
        title: "Agent that has already caused harm in other stores",
        description:
          "If the assistant has had serious problems in other Trusteed stores, we block it here too.",
      },
      "R008.scope-escalation-detection": {
        category: "identity" as const,
        title: "Agent requests more permissions than authorised",
        description:
          "If the assistant tries to access areas of your store it doesn't have permission for, we stop it.",
      },
      "R009.agent-verification-required": {
        category: "behavior" as const,
        title: "Agent verification required",
        description:
          "For certain operations, the assistant must prove its identity before continuing.",
      },
      "R010.new-agent-probation": {
        category: "behavior" as const,
        title: "Agent with no history in your store",
        description:
          "If this assistant has fewer completed orders in your store than the minimum you set, we do not let it buy.",
      },
      "R011.repeat-failed-checkout": {
        category: "behavior" as const,
        title: "Detect suspiciously fast purchases",
        description:
          "If the agent fails several times in a row at payment within a few minutes, we pause it.",
      },
      "R012.high-risk-category": {
        category: "behavior" as const,
        title: "High-risk product category",
        description:
          "If the cart includes one of the risk categories you tick (gift cards, alcohol, tobacco…), the order is blocked.",
      },
      "R013.return-policy-guard": {
        category: "behavior" as const,
        title: "Agent does not accept your return policy",
        description:
          "If the assistant has not accepted your store's return conditions, the order is paused.",
      },
      "R014.delivery-risk-guard": {
        category: "behavior" as const,
        title: "High-risk shipping country",
        description:
          "If the shipping country is on your list of high-risk countries (if you set none, a default list is used: KP, IR, SY, CU), or the agent exceeds the maximum post-shipment cancellations in the period (3 in 90 days by default), the order is blocked. By default only for agent purchases; you can extend it to purchases made by people.",
      },
      "R015.price-change-guard": {
        category: "transaction" as const,
        title: "Price changed significantly during the process",
        description:
          "If the price of an item rises or falls more than a configured % between adding to cart and paying, we stop it.",
      },
      "R016.stock-confidence-guard": {
        category: "transaction" as const,
        title: "Insufficient stock for the agent",
        description:
          "If the lowest-stock product in the cart is below the minimum you set, the agent's order is blocked.",
      },
      "R017.coupon-discount-anomaly": {
        category: "transaction" as const,
        title: "Detect repeated discount searching",
        description:
          "If the agent tests many discount coupons abnormally, we flag it as suspicious.",
      },
      "R018.cart-composition-guard": {
        category: "transaction" as const,
        title: "Detect large or unusual orders",
        description:
          "If the cart exceeds the limits you set (multiple of the average order, items per order or units per product), the order is blocked. By default only for agent purchases; you can extend it to purchases made by people.",
      },
      "R019.country-jurisdiction": {
        category: "transaction" as const,
        title: "Country not permitted in your store",
        description:
          "If the buyer tries to invoice from a country outside your list of authorised countries, the order is cancelled. By default only for agent purchases; you can extend it to purchases made by people.",
      },
      "R020.business-hours": {
        category: "transaction" as const,
        title: "Purchases only during business hours",
        description:
          "If you configure a business hours window, orders cannot be completed outside those hours. By default it only affects agent purchases; if you turn on the option for human buyers, it also affects normal purchases in your store.",
      },
      "R021.first-purchase-with-merchant": {
        category: "postsale" as const,
        title: "Agent's first purchase in your store",
        description:
          "If the agent has fewer completed orders in your store than the minimum you set (1 by default: its first purchase is blocked), we do not let it buy, even if it is known in other stores.",
      },
      "R022.payment-rail-restriction": {
        category: "postsale" as const,
        title: "Payment method not permitted",
        description:
          "If the agent tries to pay with BNPL, Klarna or another method you don't accept for agents, we stop it.",
      },
      "R023.refund-abuse-guard": {
        category: "postsale" as const,
        title: "Monitor excessive returns",
        description:
          "If the assistant's refund ratio exceeds the maximum you set (90-day window by default), we do not let it buy.",
      },
      "R024.dispute-history-guard": {
        category: "postsale" as const,
        title: "Block if recent disputes exist",
        description:
          "If the assistant has more disputes than the maximum you set in the period (30 days by default), we do not let it buy.",
      },
      "R025.sensitive-delivery-address": {
        category: "postsale" as const,
        title: "Suspicious delivery address",
        description:
          "If the package goes to a PO box or a re-shipping warehouse, the order is blocked. By default only for agent purchases; you can extend it to purchases made by people.",
      },
      "R026.subscription-autorenew-guard": {
        category: "postsale" as const,
        title: "Subscription without renewal consent",
        description:
          "If the agent wants to activate a subscription and the customer has not given explicit OK to renewal, we stop it.",
      },
      "R027.gift-card-stored-value": {
        category: "postsale" as const,
        title: "Gift card or stored-value purchase",
        description:
          "You can limit or block the purchase of gift cards or stored-value products. By default only for agent purchases; you can extend it to purchases made by people.",
      },
      "R028.b2b-po-guard": {
        category: "postsale" as const,
        title: "B2B order without purchase order",
        description:
          "If the order is corporate and does not include a valid purchase order number, we stop it.",
      },
      "R035.max-order-value": {
        category: "transaction" as const,
        title: "Cap the total order amount",
        description:
          "Blocks agent orders whose total, taxes and shipping included, exceeds the limit you set. A merchant-side financial guardrail.",
      },
      "R036.max-line-item-value": {
        category: "transaction" as const,
        title: "Cap the amount per line item",
        description: "Blocks any single cart line above the amount you set.",
      },
      "R038.max-items-per-order": {
        category: "transaction" as const,
        title: "Cap the number of items per order",
        description:
          "Blocks agent orders with more total items than you allow. Anti-hoarding control.",
      },
      "R039.max-quantity-per-sku": {
        category: "transaction" as const,
        title: "Cap the quantity per product",
        description: "Blocks buying more units of the same SKU than you allow.",
      },
      "R034.sku-blocklist": {
        category: "transaction" as const,
        title: "Block specific products (SKUs) for agents",
        description:
          "Stops agents from buying the exact products you list by SKU.",
      },
      "R032.category-blocklist": {
        category: "transaction" as const,
        title: "Block specific categories for agents",
        description:
          "Stops agents from buying products in categories you choose (e.g. restricted or high-risk goods).",
      },
      "R048.no-digital-goods-for-agents": {
        category: "transaction" as const,
        title: "Block digital goods for agents",
        description:
          "Stops agents from buying gift cards and other digital or stored-value products.",
      },
      "R070.buyer-intent-required": {
        category: "transaction" as const,
        title: "Agent must state what the buyer asked for",
        description:
          "For agent purchases that arrive without saying what the buyer asked for. You can have them sent to you for approval (the default) or block them, optionally only from an amount. With “block”, the agent has to come back stating what the buyer asked for before paying; if you want to review it yourself, choose “ask for my approval”. What the agent declares is not proof of what the buyer said: the confirmation that counts is the buyer's own, with their passkey. It is checked just before the charge, on purchases agents make through Trusteed. “Record” changes no purchase: it shows you what the rule would have done.",
      },
      "R071.buyer-intent-mismatch": {
        category: "transaction" as const,
        title: "Purchase does not match the request",
        description:
          "For agent purchases that do not match what the agent said the buyer asked for: a different item, size, colour or quantity, or something nobody asked for. You can block them or require the buyer to approve them with their passkey. Your approval does not count in place of theirs: here the buyer decides. If the purchase arrives without saying what was asked for, the rule “Agent must state what the buyer asked for” handles it. What the agent declares is not proof of what the buyer said. It is checked just before the charge, on purchases agents make through Trusteed. “Record” changes no purchase: it shows you what the rule would have done.",
      },
      "R063.approved-state-drift": {
        category: "transaction" as const,
        title: "Price change between approval and charge",
        description:
          "If the price or the stock change between the agent showing the total and paying, you decide how much is tolerated. Beyond that the agent must reconfirm or it is blocked. It applies to purchases that go through the Trusteed checkout with a total preview, when Trusteed has this check turned on.",
      },
      "R065.currency-allowlist": {
        category: "transaction" as const,
        title: "Accept only certain currencies",
        description:
          "Your amount limits are in your store currency. If an agent pays in another one, we stop it so that a limit does not mean something else.",
      },
      "R066.watchlist-step-up": {
        category: "postsale" as const,
        title: "Review purchases by watched agents",
        description:
          "If an agent is on the platform watchlist or you suspended its key, its purchases wait for your approval. The watchlist only acts if the deployment has it enabled; the suspended key only applies when the agent buys through the Trusteed checkout.",
      },
      "R067.estimated-shipping-in-total": {
        category: "transaction" as const,
        title: "Review orders with estimated shipping",
        description:
          "If the total the agent pays includes a shipping amount that is only an estimate, the order waits for your approval. Almost all shipping at the Trusteed checkout is estimated today: without a minimum amount nearly every shipped order is reviewed.",
      },
      "R043.agent-checkout-approval-required": {
        category: "postsale" as const,
        title: "Require your approval for agent checkouts",
        description:
          "Agent purchases are held pending your manual approval before completing. Adds a human-in-the-loop gate.",
      },
      "R029.merchant-preset": {
        category: "general" as const,
        title: "Store security profile",
        description:
          "Choose between 'open', 'balanced', 'strict' or 'regulated' to apply a predefined set of rules.",
      },
      "R030.simple-controls": {
        category: "general" as const,
        title: "Basic controls: maximum amount and countries",
        description:
          "Set a maximum order amount (taxes and shipping included) and a list of allowed countries. Quick to configure. It applies to all purchases, including normal purchases made by people.",
      },
    },
  },

  agentReadiness: {
    title: "Can AI agents buy here?",
    subtitle:
      "Three separate views. We don't merge them into one score: each is given by whoever can actually give it.",
    windowLabel: "Period",
    windows: { "24h": "Last 24 hours", "7d": "Last week", "30d": "Last month" },
    columnsTitle: "The three views",
    loading: "Loading…",
    error: "We couldn't load the data. Please try again in a moment.",
    notBuiltYet: "Not available yet",
    generatedAt: "Data from {fecha}",
    // la API no pudo leer el bloque. No es «nunca comprobado».
    unreadBlock: {
      title: "We could not read this section right now.",
      hint: "The failure is on our side, not your store's: it does not mean it was never checked, only that we cannot show it to you right now. Look again in a few minutes.",
    },
    external: {
      title: "What others say",
      hint: "Analysis from independent tools such as Cloudflare or isagentready.com. We show what they publish, with its date and a link to the source, without turning it into a score of our own. When a provider only publishes a score, we show its findings and not the score.",
      notQueried: "We haven't queried it yet.",
      notQueriedHint:
        "When external analysis is enabled it is requested once a day. If you've just connected the store, its turn hasn't come round yet.",
      scannedAt: "Scanned on {fecha}.",
      noHeadline: "The provider published no summary; check it at the source.",
      viewSource: "View the full report",
      scanners: {
        // Sólo los proveedores que EXISTEN. Había una entrada
        // `psi: "Google · PageSpeed Insights"` sin cliente detrás: no la
        // veía nadie —ningún escaneo puede traer ese `scannerId`— pero una
        // etiqueta preparada se lee como capacidad y acabó citada como tal
        // en la copia pública. Cuando exista el cliente (T302) se vuelve a
        // añadir; hasta entonces, un id desconocido cae a su propio nombre
        // por el respaldo `?? e.scannerId`.
        "cloudflare-agent-readiness": "Cloudflare · Agent Readiness",
        isagentready: "isagentready.com",
      },
      findingsTitle: "What it found (as published)",
      noFindings:
        "The provider published no findings in this analysis. Check its report.",
      disagreementHint:
        "If two analyses disagree, you'll see both. They measure different things and we don't blend them into one score.",
    },
    claims: {
      title: "What your store asserts",
      hint: "Every promise you make to an agent, with the backing it has today. What we could not verify, we say so: it does not count as a pass.",
      neverRun: "We have not checked any of your assertions yet.",
      neverRunHint:
        "This check runs once a day. If you just connected the store, its turn has not come up yet.",
      lastRunAt: "Last checked: {fecha}",
      youPromise: "You promise",
      stateNeverChecked:
        "We have not looked at this yet. We do not know whether you declare it, or whether you meet it.",
      stateInsufficient:
        "Not enough orders to check this yet. Keep selling and we will measure it.",
      stateUnverifiable:
        "There is no signal we can use to check this, and there will not be one with what your platform sends us.",
      stateNotDeclared: "You do not declare this anywhere.",
      stateDeclared: "You say so. Nobody has checked it.",
      stateCorroborated: "Your platform says the same.",
      stateObserved: "Checked against your real orders.",
      stateUnknown:
        "This version of the panel doesn't recognise this status. Update the plugin to see it.",
      basisAtOrder:
        "Compared against the delivery time you promised when each order was placed.",
      basisCurrent:
        "Compared against the delivery time you declare today, not the one you promised when each order was placed: if you changed it recently, that affects the whole history.",
      basisMixed:
        "Compared partly against the delivery time promised on each order and, where it wasn't stored, against the one you declare today.",
      basisUnknown:
        "We don't know which promised delivery time it was compared against.",
      overdueSome:
        "{n} overdue orders not yet shipped: they count as missed in the rate.",
      overdueNone: "No overdue unshipped orders in the measured period.",
      overdueNotMeasured:
        "Overdue unshipped orders have not been counted yet: the rate only looks at orders that already shipped.",
      basisIngest:
        "Measured from the shipping notice we receive, not from your platform's own clock.",
      basisUpstream: "Measured from the dates your platform sends us.",
      claimNames: {
        price: "Price",
        stock: "Availability",
        shipping_eta: "Delivery time",
        return_window: "Returns",
        rating: "Ratings",
        review_count: "Review count",
        warranty: "Warranty",
      },
    },
    coherence: {
      title: "What you promise vs. what you do",
      hint: "We check that what your store advertises actually holds: that the catalogue price is the price charged, that the tools you declare do respond, that your protection rules are really active.",
      checking: "We're checking right now.",
      checkingHint:
        "Your visit kicked off the check; this page refreshes on its own as soon as it finishes. After that it repeats once a day.",
      checkedAt: "Checked on {fecha}.",
      // 0.10 — this store dropped out of the nightly sweep: what you see is
      // the last check and it will not refresh on its own.
      outOfSweep:
        'This store is no longer part of the automatic nightly check: what you see is the last one that ran, and it will not refresh on its own. Use "Re-check" to bring it up to date.',
      quality: {
        measured: "measured directly",
        proxy: "measured with a stand-in",
        declared: "declared only",
        unavailable: "no signal",
      },
      clean: "We found nothing out of place.",
      incoherences: "{n} things don't add up",
      notEvaluated:
        "{n} still without a verdict: see below what each one needs",
      notApplicableCount: "{n} do not apply to your store",
      noText: "We couldn't check this one.",
      outcome: {
        incoherent: "Doesn't add up",
        coherent: "Fine",
        not_evaluated: "Pending",
        // T3.4 — configured this way by the merchant: informative, not a fault.
        merchant_decision: "Your choice",
        unknown: "Unrecognised status",
      },
      pending: {
        needs_setup: "Needs a setting",
        awaiting_data: "Waiting for data",
        not_applicable: "Does not apply",
        check_failed: "We will retry",
      },
      unknownOutcomeHint:
        "This version of the panel doesn't recognise this result. Update the plugin to see what it means.",
      total: "{n} checks in total",
      whyConnector:
        "Needs your store connected: we compare against your real catalogue, and without credentials there is nothing to compare with.",
      whyReadAccess:
        "Your plugin or module connection sends us your catalogue but does not let us read the live store. Add API read credentials to enable this check.",
      whyNotApplicable:
        "This cannot be checked on your platform with its connection: there is nothing for you to configure.",
      whyCheckFailed:
        "We could not complete the check this time. That failure is on our side, not your store's: nothing for you to fix, and we try again on the next pass.",
      whyOrderHistory:
        "Needs delivered orders: we compare what you promise against what you actually met, and that cannot be done without history.",
      // P2 — "does not add up" with no date cannot tell what broke last night
      // from what has been broken for three weeks, and that decides what to
      // look at first.
      since: "since {fecha}",
      whyNoData:
        "Nothing to compare this time. It is not a failing grade: it simply had no data.",
      whyTokenUnusable:
        "Our access to your store has expired. Reconnect the store and the check will run on the next daily pass.",
      whyAwaitingData:
        "There isn't enough data to check this yet. Nothing for you to do: it will run on its own once there is.",
      whyNeedsSetup:
        'A setting is missing before this check can measure anything. See the "Unblocked by configuring something" group.',
      // What you declare, next to what you actually answer. The column is
      // called "what you advertise vs. what you serve" and it only ever showed
      // the second half: the whole premise was invisible.
      declaredLabel: "You say",
      observedLabel: "Your store answers",
      // OUR failures (C6, C9, C11, C13). Listed apart and never counted as the
      // merchant's incoherences: they cannot touch them, and charging those to
      // them undermines the ones that really are theirs.
      platformTitle: "This one is on us, not on you",
      platformHint:
        "These are Trusteed platform failures. They do not count as problems with your store and there is nothing for you to do: we are already on it.",
      platformCount: "{n} of our own incidents",
      platformLink: "See Trusteed status →",
      // G7 — the "not checked" bucket split by what would unblock each check.
      // It is the largest half of this column (nine to thirteen probes per
      // store in production) and used to be one flat grey list, where
      // "does not apply", "you still have to connect" and "no orders yet" read
      // the same while asking for opposite actions. Actionable goes first.
      unevaluated: {
        needs_setup: "Unblocked by configuring something ({n})",
        needs_setupHint:
          "These depend on a setting: connecting your store, declaring a delivery time, installing the protection or renewing credentials.",
        awaiting_data: "Waiting for data ({n})",
        awaiting_dataHint:
          "Nothing to do here. They will check themselves as soon as there are enough orders or agent purchases.",
        not_applicable: "Do not apply to your store ({n})",
        not_applicableHint:
          "Your platform does not support this check. It is not a failure and there is nothing you can do.",
        check_failed: "We could not check these ({n})",
        check_failedHint:
          "The check itself failed: that is on us, not on your store. We will try again on the next sweep.",
        // Saved runs whose message is no longer in the catalogue. With no
        // category we do not invent one: they stay together, unclassified.
        unclassified: "Pending ({n})",
      },
    },
    remediation: {
      merchantRules: "Fix this from My Rules, without leaving this panel.",
      merchantRulesCta: "Open My Rules →",
      verification:
        "Fix this by renewing your credentials in the Trusteed dashboard.",
      verificationCta: "Open verification →",
      storePolicy: "Fix this from your store's page in the Trusteed dashboard.",
      storePolicyCta: "Open stores →",
      merchantPlatform:
        "Fix this directly in your store (not in Trusteed) — it will update on the next sync.",
      technical:
        "This is a platform-level technical fix, not something you can change here. Our team already has it flagged.",
    },
    // P1 — the button that closes the loop. Without it the merchant fixes
    // something and waits for the nightly sweep to find out whether it worked.
    recheck: {
      button: "Check again",
      checking: "Checking…",
      checkingHint:
        "We are going over your store. It takes a few seconds and the result appears on its own.",
      // The floor protects YOUR store: each check fires 16 queries against it.
      // Hence saying how long is left, instead of a dead button with no
      // explanation.
      tooSoon: "Wait {n}s before checking again.",
      failed: "We could not start the check. Please try again in a moment.",
    },
    // P2 — the other half of the loop: without it the merchant fixes something
    // and the list quietly shrinks, never telling them they fixed it.
    changes: {
      title: "What changed",
      hint: "The most recent state changes in your store, newest first.",
      // `{antes}`/`{ahora}` reuse the same labels as the probe list.
      moved: "went from \u201C{antes}\u201D to \u201C{ahora}\u201D",
      // First time we looked: NOT "it used to be fine".
      firstSeen: "we looked for the first time: \u201C{estado}\u201D",
    },
    findings: {
      title: "What's worth fixing",
      // Does NOT promise money. It used to say "ordered by what is costing you
      // money or sales", leaning on the abandoned-cart amount, which NOBODY
      // emits: always 0, an inert criterion. Removed from the comparator on
      // 2026-09-02 after verifying no writer exists in any package. What
      // actually orders the list is measured impact — failed attempts and
      // agents affected — and only then severity.
      hint: "What we have actually seen fail comes first; what we could not measure comes after, ordered by severity.",
      none: "Nothing to fix right now.",
      noneHint:
        "With what we were able to check, there's nothing pending. We'll look again tomorrow.",
      neverChecked: "We haven't checked your store yet.",
      neverCheckedHint:
        "Your visit has started the check. As soon as it finishes you'll see here what is worth fixing.",
      nothingEvaluated:
        "We haven't been able to check anything yet ({total} checks without a result).",
      nothingEvaluatedHint:
        "An empty list here does not mean everything is fine: see above why they could not run.",
      partial:
        "Nothing to fix in what we could check: {evaluated} of {total} checks.",
      partialHint:
        "The rest could not run; see above why. We'll look again tomorrow.",
      whatTitle: "What's happening",
      howTitle: "What to do",
      owner: "Owner",
      effort: "Effort",
      risk: "Risk",
      failedCalls: "{n} attempts failed",
      agentsAffected: "{n} agents affected",
      owners: {
        business: "Business",
        marketing: "Marketing",
        frontend: "Web",
        backend: "Technical",
        security: "Security",
        unknown: "Unassigned",
      },
      levels: { low: "Low", medium: "Medium", high: "High", unknown: "—" },
      // Severity travelled in the contract from day one and was painted
      // nowhere in this panel: two findings with the same measured impact read
      // identically even when one was critical and the other minor.
      severity: "Severity",
      severities: {
        critical: "Critical",
        high: "High",
        medium: "Medium",
        low: "Low",
        unknown: "unclassified",
      },
      // rule suggestion in observation for a finding. The "what
      // this rule does" text is composed by the API (already in the panel's
      // language); only the button and the outcomes of turning it on go here.
      suggestion: {
        activateButton: "Turn on in observation",
        activating: "Turning on…",
        activatedMsg:
          'Turned on in observation. You\'ll see it and can adjust it under "My rules".',
        unreadable:
          "We couldn't check whether there's a suggestion for this finding.",
        errorNotSuggestible: "This suggestion is no longer available.",
        errorInvalidParams:
          "We couldn't prepare this suggestion. Please try again later.",
        errorAlreadyActive: "This rule is already active in your store.",
        errorNoSignal:
          "This rule can't work in your store right now: it needs data your store doesn't send.",
        errorApplyRejected: "We couldn't turn it on. Please try again.",
        errorChangedMeanwhile:
          "The rule changed in the meantime; check its current state and decide again.",
        errorReadFailed:
          "We couldn't read the rules right now. Try again later.",
        errorGeneric: "We couldn't turn it on. Please try again.",
      },
    },
    observed: {
      title: "What we've seen",
      agentsTitle: "Agents that visited your store",
      identifiersOne: "1 distinct agent identifier",
      identifiersMany: "{n} distinct agent identifiers",
      verifiedOne: "1 verified",
      verifiedMany: "{n} verified",
      toolsTitle: "What they tried to do",
      agent: "Agent",
      provider: "Belongs to",
      calls: "Times",
      tool: "Action",
      success: "Worked",
      p95: "Took (95%)",
      cost: "Approximate cost",
      unknown: "Unidentified",
      unverified: "unverified",
      notMeasured: "Not measured",
      tokensApprox: "~{n} tokens",
      failureReasons: "Failure reasons",
      zeroResults: "Empty results",
      funnelTitle: "How far the calls get",
      funnelCallsNotVisitors:
        "These are CALLS, not visitors: we cannot currently tell whether two calls came from the same agent, so there is no conversion rate between stages.",
      stageCalls: "{n} calls",
      stageFailed: "{n} failed",
      stages: {
        search: "Search",
        detail: "Product page",
        cart: "Cart",
        checkout: "Purchase attempt",
        unknown: "Other stage",
      },
      noAgents: "No agent identified itself in this period.",
      noTraffic: "We haven't observed any agent in this period.",
      noTrafficHint:
        "This doesn't mean something is wrong with your store: it means nothing has come through that we could report. As soon as the first agent arrives, you'll see it here.",
      deploymentHint: "This data comes from deployment {id}.",
      webMcpBrowser:
        "If you have the WebMCP bridge installed, its tools run in your visitor's browser: only their telemetry and the optional network tools reach our servers. What the agent does inside your store cannot be observed from here. This is not a fault, it is by design.",
      webMcpNotApplicable:
        "WebMCP channel: not applicable. This platform has no WebMCP bridge, so there is nothing to measure (this is not a zero).",
      readFailed: "We couldn't read the traffic for this period.",
      readFailedHint:
        "The failure is on our side, not your store's. It doesn't mean there were no agents: it means we don't know right now.",
      unknownEmpty: "There is no traffic measurement for this period.",
      unknownEmptyHint:
        "This version of the panel doesn't recognise the reason. Update the plugin to see it.",
      deniedCalls: "{n} expected blocks (not counted as failures)",
      allDenied: "All of them were expected blocks",
    },
  },
  seguridad: {
    title: "Store security",
    protectionSection: "Is your store protected?",
    errorChecking: "Could not verify security:",
    notActivatedTitle: "Protection not activated yet",
    notActivatedDesc:
      "Your store does not have a trust seal yet. Activate it from Home so agent purchases through the Trusteed checkout carry a signed receipt.",
    protectionBadge: "Yes, all in order",
    protectionDesc:
      "Your store has active protection. Agent purchases that go through the Trusteed checkout carry a signed receipt, and any change to that receipt is detectable.",
    lastRenewal: "Last renewal: {{days}} days ago",
    graceKeysNotice:
      "There are {{count}} previous protection keys still valid for verifying past sales. You don't need to do anything — they expire automatically in the coming days.",
    activitySection: "What has happened in your store?",
    activitySectionDesc:
      "Every access by an AI agent to your store and every security change to your account. Orders are in “My sales › AI sales”.",
    chainOk:
      "✓ The log is correct — no one has tampered with your store history.",
    chainBroken:
      "⚠ Something is off in your store history. This is unusual. Please contact support as soon as possible.",
    errorLoadingActivity: "Could not load activity history:",
    activityEmpty: "No activity recorded yet.",
    activityEmptyDesc:
      "When something happens in your store, it will appear here.",
    tableLabel: "Activity history",
    colWhen: "When",
    colFrom: "From",
    colResult: "Result",
    colWhat: "What happened",
    colBuyerType: "Buyer type",
    buyerBot: "🤖 Agent",
    buyerHuman: "No agent identified",
    viewMoreActivity: "View more activity →",
  },

  mcpTools: {
    section: "Tools your store serves",
    sectionDesc:
      "Trusteed's public catalogue advertises a list of tools to agents. Here you choose which ones your store actually handles.",
    usingDefaultTitle: "Right now you serve the basic set",
    usingDefaultBody:
      "You haven't saved a list, so your store serves the basic set the platform ships with. You didn't choose that — which is why the readiness panel flags it.",
    ownListTitle: "You serve your own list",
    ownListBody:
      "These are the tools you saved. The readiness panel no longer counts what you leave out as our failure.",
    counter: "{{served}} of {{total}} selected",
    bucketDiscovery: "Discovery",
    bucketDiscoveryHint:
      "What an agent can look at without identifying itself.",
    bucketCustomer: "Customer",
    bucketCustomerHint:
      "Orders, returns and shipments for an identified buyer.",
    bucketCheckout: "Checkout",
    bucketCheckoutHint:
      "Cart, payment and mandates. They require agent identity.",
    needsStoreFlagShort: "ticking it isn't enough",
    needsStoreFlag:
      "For this one, ticking it isn't enough: it also requires your store to have the «{{flag}}» option switched on.",
    save: "Save list",
    saving: "Saving…",
    saved: "Saved. Your store now serves the list you selected.",
    saveWarning:
      "Once you save, this list counts as your decision: the readiness panel will stop flagging whatever you leave out.",
    saveError: "Could not save the list:",
    unsupportedApi:
      "Your Trusteed connection doesn't serve this screen yet. Update the plugin or try again later.",
  },

  settings: {
    title: "Settings",
    failureModeSection: "Enforcement system failure mode",
    failureModeSectionDesc:
      "Controls behaviour when the Trusteed API is unavailable. Level-1 rules (R001, R007) are always applied offline.",
    failureModeWpDesc:
      "What happens to agent purchases when Trusteed does not respond.",
    failureModeWpPre:
      "On WooCommerce, what happens when Trusteed does not respond is set in ",
    failureModeWpLink: "WooCommerce → Trusteed",
    failureModeWpPost: " (Fallback mode: Enforce / Observe).",
    configSaved: "Settings saved successfully.",
    errorSavingConfig: "Could not save settings:",
    optionBalanced: "Balanced (recommended)",
    optionBalancedHint:
      "Critical rules (R001, R007) always active; advanced rules allow the order if there are network issues.",
    optionStrict: "Strict",
    optionStrictHint:
      "Blocks all orders if the agent cannot be verified. Maximum protection.",
    optionPermissive: "Permissive",
    optionPermissiveHint:
      "Only logs incidents. Orders are never blocked due to network issues.",
    paymentSection: "How do I want shopping agents to pay me?",
    paymentSectionNotice:
      "When a shopping agent places an order, Trusteed tries to charge in the order below. If the first one fails, it tries the next. To change this order, contact support.",
    paymentErrorLoading: "Could not load configuration:",
    paymentNoRails:
      "You have no active payment method yet. Go to Payment methods (Trusteed menu) to connect Stripe, PayPal or another provider.",
    paymentOrder: "Charge order:",
    paymentRailEnabled: "✅ Active",
    paymentRailDisabled: "❌ Disabled",
    paymentRailMin: "Minimum: {{amount}}",
    paymentRailMax: "Maximum: {{amount}}",
    paymentRailCurrencies: "Only: {{currencies}}",
    paymentChangeNote:
      "To change the order or enable/disable payment methods, contact your Trusteed manager.",
    railStripe: "Card payment (Stripe)",
    railX402: "Crypto payment (x402, in testing, no real money)",
    railAcp: "ACP payment (in testing, no real money)",
    railPaypal: "PayPal",
    railEidas: "eIDAS",
  },

  merchantCenter: {
    title: "Merchant Center",
    showingStore: "Showing data for store #{{id}}",
    tabsAriaLabel: "Merchant Center tabs",
    tabOrders: "Orders",
    tabPayments: "Payments",
    tabAgents: "Agents",
    tabCheckout: "Checkout",
    tabCertNlweb: "Certification & NLWeb",
    loading: "Loading...",
  },

  // Audit log row (src/lib/auditEntry.ts).
  auditEntry: {
    outcomeSuccess: "Accepted",
    outcomeRejected: "Rejected",
    outcomeNoCredentials: "Public browsing",
    outcomeTokenRefresh: "Session refreshed",
    outcomeConsentWithdrawn: "Consent withdrawn",
    eventPublicBrowse:
      "An agent looked at your store without identifying itself",
    eventCheckout: "Agent purchase step",
    eventDiscovery: "An agent browsed the catalog",
    eventCustomer: "An agent looked up a customer order",
    eventAgentConnected: "An agent connected",
    eventToolsList: "An agent checked what it can do in your store",
    eventPing: "An agent checked the connection",
    toolCloseAttempt: "Try to complete the purchase",
    eventEmbedKeyRotated: "Panel connection key renewed",
    eventEsignWithdrawn: "E-signature consent withdrawn",
    eventEsignTermsUpdated: "E-signature terms updated",
    eventReceiptPolicyChanged: "Receipt policy changed",
    eventGdprErasure: "Customer data erased (GDPR)",
    eventDashboardLookup: "Lookup from the Trusteed dashboard",
    eventOther: "Other account event",
    agentAnonymous: "Anonymous",
    failNoValidCredentials: "no valid credential",
    sourceShopify: "From Shopify",
    sourceWp: "From WordPress",
    sourcePortal: "From the portal",
    sourceApi: "Automated system",
    sourceMcp: "AI agent",
    sourceWebhook: "Automated notification",
  },

  trustAuditLog: {
    bookDescription:
      "📋 Your store's access log: every time an AI agent connects (whether it identifies itself or just looks at the catalog) and every security change to your account. “Public browsing” is an agent looking at your store without identifying itself: it is normal and buys nothing. “Rejected” is someone who tried to do something without a valid credential and was stopped. Orders and their receipts are in “AI sales”.",
    integrityVerified: "Integrity verified",
    integrityError: "Chain integrity error in the audit log",
    filterAgentId: "Agent ID",
    filterAgentIdAria: "Filter by agentId",
    filterSource: "All sources",
    filterSourceAria: "Filter by source",
    filterDateFrom: "Date from",
    filterDateTo: "Date to",
    errorLoading: "Could not load the audit log:",
    tableLabel: "Trust audit log",
    colDate: "Date",
    colSource: "Source",
    colTool: "What happened",
    colOutcome: "Outcome",
    colAgentId: "Agent",
    noEntries: "No audit entries for the selected filters.",
    loadMore: "Load more",
  },

  trustKeys: {
    description:
      '🔑 Your store\'s keys. These keys are the "signatures" the system puts on receipts so any tampering is detectable. This screen only shows them: there is no button here to change them.',
    ariaLoading: "Loading keys",
    errorLoading: "Could not load key status:",
    notActivatedTitle: "No trust seal yet",
    notActivatedDesc:
      "Your store has not generated its signing key yet. Activate your protection from Home; once active, the key details appear here.",
    overdueWarning:
      "We recommend renewing the key — it has been {{days}} days since the last renewal.",
    activeKeyTitle: "Active trust seal",
    fieldIdentifier: "Identifier",
    fieldLastRenewal: "Last renewal",
    fieldDaysActive: "Days active",
    fieldDaysActiveSuffix: "days",
    retiredKeysTitle: "Previous seals (still valid)",
    retiredKeysAriaLabel: "Previous seals still valid",
    retiredColIdentifier: "Identifier",
  },

  trustReceiptDetail: {
    ariaLabel: "Trust Receipt detail",
    title: "Receipt detail",
    closeAriaLabel: "Close panel",
    fieldReceiptId: "Receipt ID",
    fieldBucket: "Bucket",
    fieldTool: "Tool",
    fieldAgentId: "Agent ID",
    fieldSigningKey: "Signing Key (kid)",
    fieldInputHash: "Input Hash",
    fieldOutputHash: "Output Hash",
    fieldDate: "Date",
    showJws: "View full JWS",
    hideJws: "Hide full JWS",
    copyJwksUrl: "Copy JWKS URL",
    copied: "Copied!",
    closeBtn: "Close",
    downloadBundle: "Download receipt (ZIP)",
    downloading: "Preparing…",
    downloadHint:
      "Verifiable record of the signed context of the operation — it does not prove the agent's identity and is not, on its own, dispute evidence for your bank or PSP.",
    downloadErrorInvalid: "This receipt was not recognised.",
    downloadErrorLegacy: "This receipt is not offline-exportable.",
    downloadErrorGeneric: "Could not download the receipt.",
  },

  trustReceiptsList: {
    colClient: "Client",
    colOutcome: "Result",
    outcomeSuccess: "Succeeded",
    outcomeFailure: "Failed",
    outcomeUnknown: "—",
    activitySummary: "Other agent activity (no sale)",
    activityHint:
      "Steps of the purchase journey (cart, shipping, summary, checkout attempts…) that did not end in an order confirmed by your store. These are not sales: they are kept as evidence of the journey.",
    // Closing receipts (complete_checkout and equivalents). Only a sale if the
    // platform confirmed an order.
    typeSale: "Sale",
    actionSaleCompleted: "Completed the purchase",
    actionSentToPayment: "Sent the buyer to payment",
    actionAttemptFailed: "Tried to complete the purchase",
    outcomeOrderConfirmed: "Order confirmed",
    outcomeNoOrder: "No order",
    description:
      "🤖 Purchases made by buying agents. When an agent buys through the Trusteed checkout with protection turned on, a signed receipt is kept here — like a till receipt, but for automated sales. Click on a row to see all the details of that sale.",
    merchantBenefits:
      "✅ What's in it for you? If a shopping agent claims they never placed that order, this receipt — tamper-evident and independently verifiable — is solid backup: you can download it and hand it to your bank or solicitor. On its own it does not replace the evidence they may require in a dispute. We store it for 5–10 years as required by law in your country — nothing for you to do.",
    merchantRegulation:
      "🏛️ Technical level: your receipts are designed to follow the electronic-signature standards of the EU (eIDAS), the United States (ESIGN) and the United Kingdom (UK DIATF), carrying a Trusteed digital signature and the time of issue, without a timestamp from an independent third party yet. They are not yet a qualified signature or timestamp (that requires a certificate authority on the EU trusted list): they serve as a verifiable integrity proof you can submit as backup, not ready-made dispute evidence for a bank or court. We store them for 5–10 years as required by your country's law, automatically.",
    learnMore: "Learn how it works and what it's for",
    filtersAria: "Receipt filters",
    filterSearch: "Search by receipt or call ID",
    filterSearchAria: "Search receipt",
    filterToolAria: "Filter by tool",
    filterToolTodas: "All tools",
    filterOrder: "Sale ID (order no.)",
    filterOrderAria: "Filter by sale ID",
    filterProductAria: "Filter by product",
    filterProductTodos: "All products",
    filterApply: "Apply filter",
    filterDateOrder: "The “from” date cannot be after “to”.",
    colSale: "Order",
    colProduct: "Product",
    filterBuyerId: "Buyer ID",
    filterBuyerIdAria: "Filter by buyer ID",
    filterTypeTodos: "All types",
    filterTypeDiscovery: "Search",
    filterTypeCustomer: "Query",
    filterTypeCheckout: "Checkout",
    filterTypeAria: "Filter by type",
    filterDateFrom: "Date from",
    filterDateTo: "Date to",
    errorLoading: "Could not load sales:",
    tableLabel: "Sales to shopping agents list",
    colNumber: "No.",
    colOperation: "Operation",
    colType: "Type",
    colBuyer: "Buyer",
    colDate: "Date",
    noEntries: "No sales for the selected filters.",
    activityErrorLoading: "Could not load activity:",
    activityTableLabel: "Intermediate agent activity",
    activityNoEntries: "No activity for the selected filters.",
    loadMore: "Load more",
    bucketDiscovery: "Search",
    bucketCustomer: "Query",
    bucketCheckout: "Checkout",
    toolActions: {
      search_tools: "Search available tools",
      get_tool_details: "Look up a tool's details",
      get_site_map: "Look up the Trusteed site map",
      get_page_content: "Read a Trusteed page",
      search_products: "Search products",
      search_products_enriched: "Search products with details",
      get_product_details: "Look up a product",
      compare_products: "Compare products",
      create_sandbox_key: "Request a test credential",
      create_agent_credential: "Request a guest credential",
      browse_categories: "Browse categories",
      nlweb_ask: "Ask the store",
      search_docs: "Search the documentation",
      get_merchant_profile: "Look up the store profile",
      ucp_get_catalog: "Look up the catalog (UCP)",
      onx_get_inventory: "Check stock",
      explore_store: "Explore the store",
      run_scenario: "Run a demo scenario",
      get_payment_methods: "Look up payment methods",
      get_store_trust: "Look up the store's trust score",
      run_agent_ready_audit: "Run an agent-readiness audit",
      get_agent_ready_audit: "Check the result of an agent-readiness audit",
      get_checkout_conditions: "Look up the current checkout conditions",
      await_checkout_approval: "Wait for the buyer's approval",
      get_purchase_guide: "Look up the purchase guide for agents",
      onx_get_orders: "Look up the customer's orders",
      onx_get_returns: "Look up returns",
      onx_get_fulfillments: "Look up an order's shipments",
      onx_create_return: "Request a return",
      onx_cancel_order: "Request an order cancellation",
      enroll_payment_method: "Enroll a payment method",
      check_agent_consent: "Check the agent's consent",
      create_cart: "Create a cart",
      update_cart: "Change the cart",
      cancel_checkout: "Cancel the checkout",
      attach_agent_identity: "Identify the agent",
      verify_age_over_n: "Verify the buyer's age",
      verify_residence_country: "Verify the country of residence",
      verify_legal_person_authorization: "Verify a company's authorization",
      apply_discount: "Apply a discount",
      get_shipping_rates: "Look up shipping rates",
      select_shipping_option: "Choose shipping",
      preview_checkout: "Review the order summary",
      create_payment_mandate: "Create a payment mandate",
      update_payment_mandate: "Update a payment mandate",
      cancel_payment_mandate: "Cancel a payment mandate",
      process_agent_payment: "Charge via the agent's payment (Mastercard)",
      complete_visa_payment: "Complete a Visa payment",
      ucp_create_checkout: "Create a checkout (UCP)",
      ucp_update_checkout: "Update the checkout (UCP)",
      ucp_add_items_to_checkout: "Add items to the checkout (UCP)",
      ucp_preview_checkout: "Review the checkout (UCP)",
      ucp_get_checkout: "Look up the checkout (UCP)",
      ucp_cancel_checkout: "Cancel the checkout (UCP)",
      get_checkout_state: "Check the purchase status",
      quote_checkout: "Request a purchase quote",
      get_trust_receipt: "Look up a receipt",
      verify_trust_receipt: "Verify a receipt",
      get_acp_orders: "Look up orders (ACP)",
      browse_catalog_feed: "Browse the catalog feed",
    },
  },

  clientLabels: {
    chatgpt: "ChatGPT / OpenAI",
    claude: "Claude",
    gemini: "Gemini / Google",
    grok: "Grok / xAI",
    script: "Script or SDK",
    other: "Other client",
    unknown: "Unidentified",
    declared: "declared",
    verified: "verified",
    note: 'The client declares itself and may not be telling the truth; only "verified" is checked against its signature. ChatGPT, a GPT built from ChatGPT and Codex look the same.',
  },
  guestCheckout: {
    section: "Guest purchases",
    intro:
      "Some agents buy from your store as guests, with a 24-hour credential that cannot be blocked one by one (they request a new one each time). Here you can cut them all at once.",
    toggleLabel: "Allow guest purchases",
    active: "On",
    inactive: "Off",
    onDesc: "Agents can get a guest credential and buy from your store.",
    offDesc:
      "No agent can get a guest credential in your store. Purchases with other identities still follow your rules.",
    disable: "Turn off guest purchases",
    enable: "Turn on guest purchases",
    notAvailable:
      "Guest purchases are not enabled for your store by the platform.",
    saveError: "Could not save the change.",
    agentsHeading: "Guest agents (last 30 days)",
    agentsEmpty: "No agent has bought as a guest yet.",
    colAgent: "Credential",
    colClient: "Client",
    colCalls: "Calls",
    colLast: "Last activity",
    revoked: "Revoked",
    loadError: "Could not load guest agents.",
    clientTypesHeading: "Client types",
    clientTypesIntro:
      "Block a whole type of agent client from buying as a guest in your store.",
    clientTypesHonesty:
      "The type is declared by the client itself (User-Agent), so this stops those who do not fake it; it is not a guarantee.",
    clientTypesDisabled:
      "Turn on guest purchases above to manage client types.",
    clientTypesBroadWarn:
      'Blocking "Unidentified" or "Other client" may block almost all agents.',
    clientTypeBlock: "Block",
    clientTypeBlocked: "Blocked",
    clientTypeCredOne: "{{count}} credential",
    clientTypeCredMany: "{{count}} credentials",
    clientTypeCallOne: "{{count}} call in 30 days",
    clientTypeCallMany: "{{count}} calls in 30 days",
    clientTypeDesc: {
      chatgpt: "ChatGPT, GPTs built from it and Codex.",
      claude: "Claude and its apps.",
      gemini: "Gemini and Google agents.",
      grok: "Grok and xAI agents.",
      script: "curl, python-requests, axios and similar tools.",
      other: "A declared client that we do not recognize.",
      unknown: "Does not declare any client.",
    },
  },
  merchantAgentsPanel: {
    copyAgentId: "Copy the agent's full identifier",
    copiedAgentId: "Copied",
    title: "Shopping Agents",
    description:
      "Here you can see the shopping agents that have already tried to purchase in your store. You can block them, flag them to watch, or let them buy again.",
    errorLoading: "Could not load agents:",
    countersCanBuy: "Can buy",
    countersWatching: "Watching",
    countersBanned: "Blocked",
    tableLabel: "Shopping agents list",
    colWho: "Who",
    colStatus: "Status",
    colReputation: "Reputation",
    colActivity: "Activity",
    colActions: "Action",
    emptyTitle: "No shopping agents connected yet",
    emptyDesc:
      "When an agent wants to buy from your store, they will appear here.",
    defaultAgentName: "Shopping agent",
    purchasesOne: "1 purchase in 30 days",
    purchasesMany: "{{count}} purchases in 30 days",
    purchasesNone: "No purchases in 30 days",
    activityNone: "—",
    stateCanBuy: "Can buy",
    stateWatching: "Marked to watch (can buy)",
    stateBanned: "Blocked",
    statePending: "Pending review",
    noData: "No data",
    trustVeryReliable: "Very reliable",
    trustAcceptable: "Acceptable — watch them",
    trustLow: "Low trust — be careful",
    revokeBtn: "🚫 Block",
    probationBtn: "👁️ Watch — just a note for you",
    probationHint:
      "This is a note for you: the agent can still buy. To stop it, use Block.",
    allowBtn: "✅ Allow",
    closeNotification: "Close notification",
    toastRevoked: "Agent blocked",
    toastProbation: "Agent marked to watch (can still buy)",
    toastAllowed: "Agent allowed",
    toastError: "Error updating agent",
    // Audit reason recorded for the action (platform-neutral; replaces the
    // hardcoded Spanish "… vía WP Admin"). {{action}} is the raw action enum.
    auditReason: "Changed from merchant admin ({{action}})",
    guideTitle: "How do I know if a shopping agent is trustworthy?",
    guide80: "80 - 100 points:",
    guide80Desc: "Very reliable. Has been buying without issues for a while.",
    guide50: "50 - 79 points:",
    guide50Desc:
      "Acceptable but watch them. They may have had minor incidents.",
    guide0: "0 - 49 points:",
    guide0Desc:
      "Low trust. Trusteed recommends blocking them or putting them on watch.",
    notifications: "Notifications",
  },

  // M4 (2026-12-06): per-credential identity and per-agent blocking. Own block.
  merchantAgentsIdentity: {
    colCredential: "Credential",
    colSignature: "Signature",
    colDeclared: "Presents itself as (declared)",
    colBlocked: "Your rejections (30 days)",
    credentialApiKey: "Agent key",
    credentialOauth: "Connected account (OAuth)",
    sigVerified: "Verified",
    sigVerifiedHint: "We checked its signature.",
    sigUnverified: "Unverified",
    sigUnverifiedHint: "It sends a signature, but we could not check it.",
    sigSpoofed: "Invalid",
    sigSpoofedHint: "The signature it presents is not valid.",
    sigNone: "No signature",
    sigNoneHint: "It does not present a signature.",
    sigNotMeasured: "We could not check it",
    declaredHint:
      "This is what the agent says about itself; we cannot verify it and it does not change whether it can buy.",
    declaredNone: "States nothing",
    blockedMany: "{{count}} attempts rejected",
    blockedOne: "1 attempt rejected",
    blockedNone: "None",
    notMeasured: "Not measured",
    confirmBlock:
      "This agent will not be able to buy in your store with this credential. Other agents are not affected. You can undo this whenever you like.",
    confirmBlockYes: "Yes, block",
    confirmCancel: "Cancel",
    actionUnavailable:
      "We could not update the agent right now. Nothing has changed.",
    listUnavailable:
      "We could not load the agents right now. Nothing has changed.",
    credentialRevoked: "Blocked by revocation of the credential",
    limitsTitle: "What this covers and what it does not",
    limitIdentity:
      "If an agent changes identity, it shows up as a new one. When available, you will be able to keep only the agents you allow (Coming soon).",
    onlyAllowedLabel: "Only the agents I allow",
    comingSoon: "Coming soon",
    limitGuests:
      "Guest purchases cannot be blocked one by one: they are allowed or not as a group.",
    limitRails:
      "WebMCP and in-browser payment have no agent credential: on those channels a specific agent cannot be blocked.",
    blockedBasis:
      "We block the credential the agent signs in with, never what it says about itself.",
  },

  merchantCertNlweb: {
    errorCert: "Error loading certification.",
    errorNlweb: "Error loading NLWeb status.",
    errorWebmcp: "Error loading WebMCP status.",
    certTitle: "Certification",
    nlwebTitle: "NLWeb",
    webmcpTitle: "WebMCP",
    nlwebStatus: "Status",
    nlwebLastIndex: "Last indexed",
    nlwebProductsIndexed: "Indexed products",
    nlwebReindex: "Re-index",
    nlwebReindexing: "Starting...",
    nlwebReindexSuccess: "Re-indexing started",
    nlwebReindexError: "Error starting re-indexing",
    webmcpStatus: "Status",
    webmcpEnabled: "Enabled",
    webmcpDisabled: "Disabled",
    webmcpAdapter: "Detected adapter",
    webmcpLastConnection: "Last connection",
    notifications: "Notifications",
    closeNotification: "Close notification",
    // Localized certification status labels (keyed by raw enum).
    certStatusLabels: {
      active: "Active",
      expiring_soon: "Expiring soon",
      expired: "Expired",
      pending: "Pending",
      not_applicable: "Not applicable",
    } as Record<string, string>,
    // Localized NLWeb status labels (keyed by raw enum).
    nlwebStatusLabels: {
      idle: "Idle",
      indexing: "Indexing",
      error: "Error",
      never_indexed: "Never indexed",
    } as Record<string, string>,
  },

  merchantCheckoutConfig: {
    description:
      "Configuration of payment methods enabled for agents at checkout.",
    ariaLoading: "Loading configuration",
    errorLoading: "Could not load configuration:",
    railsAriaLabel: "Checkout rails",
    enabled: "Enabled",
    disabled: "Disabled",
    noRails:
      "No payment rails configured yet. Connect a payment method to enable agent checkout.",
  },

  merchantOrders: {
    errorLoading: "Could not load orders:",
    tableLabel: "Orders list",
    colPlatform: "Platform",
    colOrderId: "Order ID",
    colStatus: "Status",
    colTotal: "Total",
    colDate: "Date",
    noOrders: "No orders available.",
    loadMore: "Load more",
  },

  merchantPaymentMethods: {
    description:
      "Connect the payment methods you accept from shopping agents. You can enable, disable or disconnect them at any time.",
    // Localized per-rail descriptions keyed by method id. Overrides the API
    // catalog's `description` (which ships a single Spanish string) so the
    // copy follows the admin locale.
    methodDescriptions: {
      stripe:
        "Global card processor. Accepts Visa, Mastercard, Amex and local methods. Connect with your Secret Key.",
      x402: "USDC payments over Base/Solana via the x402 protocol. In testing (no real money).",
      acp: "Agent-delegated payments via ACP (powered by Stripe). For agent-initiated checkout. In testing (no real money).",
      paypal: "Accept PayPal payments into your own account.",
      visa_vic:
        "Accept Visa payments via verified digital credentials. Coming soon.",
      mastercard_mcap: "Accept Mastercard payments via AI agents. Coming soon.",
      kyapay:
        "Agent identity verification (Skyfire KYA). It is not a payment method: charging with KYApay is not available.",
    } as Record<string, string>,
    methodNames: {
      kyapay: "KYApay (agent identity)",
    } as Record<string, string>,
    changeCredentialsBtn: "Change credentials",
    errorLoading: "Could not load payment methods:",
    sectionAvailable: "Available now",
    sectionComingSoon: "Coming soon",
    noMethods: "No payment methods available at this time.",
    comingSoonLabel: "Coming soon",
    statusConnected: "Connected",
    statusVerifying: "Verifying",
    statusError: "Error",
    statusDisabled: "Disabled",
    statusAvailable: "Not connected",
    paypalClientId: "PayPal app Client ID",
    paypalSecret: "PayPal app Secret",
    connectApiKey: "Secret API key",
    connectWallet: "Wallet address",
    connectWalletBtn: "Connect wallet",
    walletHint:
      "Your wallet will ask you to sign a message to prove you own it. No funds are moved.",
    walletNoProvider:
      "No browser wallet found. Install or unlock a wallet extension such as MetaMask and try again.",
    walletUnsupportedChain:
      "Switch your wallet to Base (or Base Sepolia for tests) and try again.",
    walletRejected: "You rejected the request in your wallet.",
    connectViaStripe: "Connect with my Stripe account",
    connectViaStripeHint:
      "ACP settles through Stripe. Requires Stripe to be connected first. No extra key needed.",
    wooStripeSyncBtn: "Use my WooCommerce Stripe account",
    wooStripeSyncHint:
      "Sends the Stripe key of your WooCommerce gateway to Trusteed and keeps it in sync when you change it. Trusteed only uses it to create and look up PaymentIntents.",
    wooStripeSyncFailed: "Could not connect Stripe: ",
    wooStripeSyncConfirmAsk:
      "Are you sure? This sends the restricted key (rk_…) of your WooCommerce Stripe gateway to Trusteed and keeps it in sync when you change it. Trusteed only uses it to create and look up PaymentIntents.",
    wooStripeSyncConfirmYes: "Yes, send the key",
    wooStripeSyncCancel: "Cancel",
    wooStripeStopBtn: "Stop sharing the key",
    wooStripeStopAsk:
      "Are you sure? Syncing is switched off on this store: Trusteed stops receiving changes to your Stripe key. The key Trusteed already received stays active until you revoke it in the Stripe dashboard.",
    wooStripeStopYes: "Yes, stop sharing",
    wooStripeStopFailed: "Could not stop sharing the key. Please try again.",
    wooStripeSecretKeyRejected:
      "Trusteed only accepts restricted keys (rk_…) with just “PaymentIntents: Write”. Create one in Stripe and paste it into the Stripe plugin.",
    wooPaypalSyncBtn: "Use my WooCommerce PayPal account",
    wooPaypalSyncHint:
      "Sends the credentials already set in WooCommerce PayPal Payments to Trusteed, keeps them in sync when you change them, and disconnects PayPal here if you disconnect it there. Payments go to your own PayPal account.",
    wooPaypalSyncFailed: "Could not connect PayPal: ",
    psPaypalSyncBtn: "Use my PrestaShop PayPal account",
    psPaypalSyncHint:
      "Sends the credentials already set in the PrestaShop PayPal module to Trusteed, keeps them in sync when you change them, and disconnects PayPal here if you disconnect it there. Payments go to your own PayPal account.",
    connectBtn: "Connect",
    connecting: "Connecting…",
    enableBtn: "✅ Enable",
    disableBtn: "Disable",
    deleteCredentialsBtn: "Delete saved credentials",
    deleteCredentialsAsk:
      "Are you sure? The saved credentials for this method are deleted and it stops being available to your buyers. You can connect it again whenever you want.",
    deleteCredentialsYes: "Yes, delete them",
    deleteCredentialsCancel: "Cancel",
    stripeRestrictedKeyOnly:
      "Trusteed only accepts restricted keys (rk_…) with just “PaymentIntents: Write”. Create one in the Stripe dashboard.",
    actionConnected: "Connected",
    actionReconnected: "Reconnected",
    actionDisconnected: "Disconnected",
    actionEnabled: "Enabled",
    actionDisabled: "Disabled",
    actionError: "Error",
    verifiedAt: "Verified: {{date}}",
    closeBtn: "Close",
    notifications: "Notifications",
  },

  shopSwitcher: {
    superAdmin: "Super-admin",
    superAdminTitle: "Super-administrator — access to all stores",
    changeSrOnly: "Change store",
    shopLabel: "Store #{{id}}",
  },

  operatorsInstallations: {
    title: "Operator agents",
    description:
      "Operator agents act on this store on your behalf. Every privileged action is signed by your store key and logged in Trust Center.",
    errorLoading: "Failed to load installations: ",
    errorUnknown: "Unknown error",
    loadingAria: "Loading installations",
    tableLabel: "Operator installations",
    colVendorApp: "Vendor / App",
    colVersion: "Version",
    colModelHash: "Model hash",
    colPlatform: "Platform",
    colStatus: "Status",
    colInstalled: "Installed",
    colLastAction: "Last action",
    colReputation: "Reputation (V/A/I)",
    noInstallations: "No operator agents installed. Visit Trust Center to add.",
    justNow: "just now",
  },

  comprasPendientes: {
    title: "Purchases awaiting your customer",
    notConfirmedMany:
      "{{n}} purchases weren't placed because the buyer didn't confirm them in time. Nothing was charged.",
    notConfirmedOne:
      "1 purchase wasn't placed because the buyer didn't confirm it in time. Nothing was charged.",
    rejectedMany: "In {{n}} the buyer chose not to go ahead.",
    rejectedOne: "In 1 the buyer chose not to go ahead.",
    rateWithPct: "Confirmed: {{a}} of {{p}} ({{pct}}%)",
    rateCounts: "Confirmed: {{a}} of {{p}}",
    value: "Value of unconfirmed purchases: {{x}}",
    withoutAmount:
      "Some purchases have no recorded amount and are not added up.",
    notApplicable: "Your store doesn't ask the buyer to confirm.",
    empty: "No purchase was left waiting for confirmation in this period.",
    notMeasured: "Not measured",
    notMeasuredWhy:
      "We couldn't read this data right now. It doesn't mean there are no pending purchases.",
    byAgent: "By agent",
    unidentifiedClient: "Email confirmation or unidentified client",
    notRecording:
      "These confirmations are not being recorded for your store yet.",
    byAgentMore: "and {{n}} more agents",
    partialSince: "Partial data: measured since {{date}}.",
    truncated: "Partial figures: there were more records than can be shown.",
    byAgentRow:
      "{{agent}}: {{c}} confirmed, {{nc}} not confirmed, {{r}} declined",
  },
  support: {
    buttonTitle: "Report a problem",
    modalTitle: "Something not working?",
    description:
      "Tell us what happened in your own words. We will automatically attach technical info so we can help you faster.",
    placeholder: "E.g. The 'My sales' page stays blank after loading…",
    autoLogsNote:
      "The last panel errors will be attached automatically (no customer data included).",
    send: "Send",
    sending: "Sending…",
    successTitle: "Ticket sent!",
    ticketLabel: "Ticket number:",
    successHint:
      "You will receive a reply to the email linked to your account. We usually reply within 24 hours.",
  },
};
