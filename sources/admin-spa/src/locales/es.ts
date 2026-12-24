// src/locales/es.ts — Spanish translations for the WP Admin SPA
// All user-visible strings extracted from pages under src/pages/

export const es = {
  common: {
    loading: "Cargando...",
    error: "Error",
    errorUnknown: "Error desconocido",
    save: "Guardar",
    cancel: "Cancelar",
    close: "Cerrar",
    back: "Volver",
    retry: "Intentar de nuevo",
    active: "Activo",
    inactive: "Inactivo",
    enabled: "Habilitado",
    disabled: "Deshabilitado",
    noData: "Sin datos",
    notifications: "Notificaciones",
    closeNotification: "Cerrar notificación",
    loadingMore: "Cargando…",
    loadMore: "Cargar más",
    configSaved: "Configuración guardada correctamente.",
  },

  menu: {
    inicio: "Inicio",
    misVentas: "Mis ventas",
    agentes: "Agentes",
    misReglas: "Mis reglas",
    metodosPago: "Métodos de pago",
    confianza: "Confianza",
    ajustes: "Ajustes",
  },

  confianza: {
    tabsAriaLabel: "Secciones de Confianza",
    tabResumen: "Resumen",
    tabPreparacion: "Preparación para agentes",
    tabSeguridad: "Seguridad y auditoría",
    loading: "Cargando...",
  },

  ajustes: {
    tabsAriaLabel: "Secciones de Ajustes",
    tabGeneral: "General",
    tabCheckout: "Checkout",
    tabAgencias: "Agencias con acceso",
    tabCertWebmcp: "Certificación y WebMCP",
    loading: "Cargando...",
  },

  agencias: {
    intro:
      "Estas son las agencias que pueden ver los datos de tu tienda. Puedes retirarles el acceso cuando quieras.",
    empty: "Ninguna agencia tiene acceso a esta tienda.",
    loading: "Cargando...",
    loadError:
      "No hemos podido cargar los datos. Vuelve a intentarlo en un momento.",
    logError: "No hemos podido cargar el registro.",
    actionError: "No hemos podido completar la acción. Inténtalo de nuevo.",
    statusPending: "Pendiente de confirmar",
    statusActive: "Activo",
    statusPaused: "Suspendido",
    scopeRead: "Solo lectura",
    scopeManage: "Gestión completa",
    since: "desde el {{date}}",
    lastAccess: "Último acceso",
    noAccessYet: "Sin accesos todavía",
    unknownPerson: "Persona sin nombre",
    confirm: "Confirmar",
    viewLog: "Ver registro",
    withdraw: "Retirar acceso",
    withdrawYes: "Sí, retirar",
    cancel: "Cancelar",
    withdrawWarning:
      "{{name}} dejará de ver tu tienda ahora mismo. Podrás volver a darle acceso con una nueva invitación o un código.",
    changes: {
      LINK_ACTIVATED: "Acceso activado",
      LINK_REVOKED: "Acceso retirado",
      LINK_SUSPENDED: "Acceso en pausa",
      LINK_CONFIRMED: "Acceso confirmado",
      INVITATION_CREATED: "Invitación enviada",
      INVITATION_ACCEPTED: "Invitación aceptada",
      INVITATION_REJECTED: "Invitación rechazada",
      INVITATION_EXPIRED: "Invitación caducada o anulada",
      MANAGE_GRANTED: "Gestión completa activada",
      MANAGE_WITHDRAWN: "Gestión completa retirada",
      RULE_CHANGED_BY_AGENCY: "Regla cambiada por la agencia",
      MODE_CHANGED_BY_AGENCY: "Modo de una regla cambiado por la agencia",
      HITL_DELEGATION_GRANTED:
        "Permiso para decidir compras en pausa concedido",
      HITL_DELEGATION_WITHDRAWN:
        "Permiso para decidir compras en pausa retirado",
      HITL_DECIDED_BY_AGENCY: "Compra en pausa decidida por la agencia",
    } as Record<string, string>,
  },

  inicio: {
    title: "¿Cómo va mi tienda hoy?",
    subtitle:
      "Lo que necesita tu atención y lo que hacen los agentes de compra.",
    freshness: "Actualizado {{age}} · {{date}}",
    freshnessDelayed:
      "No se pudo actualizar el resumen. Se muestran datos de {{date}}.",
    freshnessUnknown: "Sin hora de actualización todavía.",
    attentionTitle: "Atención",
    attentionChecking: "Comprobando si hay algo pendiente…",
    attentionAllClear:
      "Todo en orden. No hay nada que necesite tu decisión ahora mismo.",
    attentionPartial:
      "No se pudo comprobar todo. Revisa las tarjetas de abajo que marcan error o falta de permiso.",
    attentionProtectionTitle:
      "Las compras de agentes en tu tienda aún no llevan recibo firmado",
    attentionProtectionDesc:
      "Activa la protección para que las compras de agentes que pasan por el checkout de Trusteed lleven recibo firmado.",
    activate: "Activar mi protección",
    activating: "Activando…",
    activateError: "No se pudo activar la protección:",
    attentionAgentsOne: "1 agente espera tu decisión",
    attentionAgentsMany: "{{count}} agentes esperan tu decisión",
    attentionAgentsAction: "Revisar agentes",
    attentionApprovalsOne: "1 compra de un agente espera tu aprobación",
    attentionApprovalsMany:
      "{{count}} compras de agentes esperan tu aprobación",
    attentionApprovalsDesc:
      "Si no la apruebas antes de que caduque, el agente no podrá completarla.",
    attentionApprovalsAction: "Revisar compras",
    attentionComplianceAction: "Ver en Confianza",
    severityCritical: "Urgente",
    severityWarning: "Aviso",
    kpisTitle: "Indicadores",
    kpiLoading: "Cargando {{name}}",
    kpiRetry: "Reintentar",
    kpiErrorTitle: "No se pudo cargar",
    kpiErrorBody: "El resto de la pantalla no se ve afectado.",
    kpiForbiddenTitle: "Sin permiso",
    kpiForbiddenBody:
      "Tu usuario no puede ver este dato. Pide acceso al administrador de la tienda.",
    kpiDelayed: "No se pudo actualizar. Datos de {{date}}.",
    protectionName: "Protección",
    protectionQuestion: "¿Mis ventas quedan firmadas?",
    protectionActive: "Activa",
    protectionActiveDetail: "Clave {{kid}}",
    protectionGraceDetail: "{{count}} clave en periodo de gracia",
    protectionGraceDetailMany: "{{count}} claves en periodo de gracia",
    protectionInactive: "Sin activar",
    protectionInactiveDetail:
      "Las compras de agentes aún no llevan recibo firmado.",
    protectionLink: "Ver seguridad",
    trustName: "Trust Score",
    trustQuestion: "¿Se fían de mi tienda los agentes?",
    trustComputing: "Calculando",
    trustComputingDetail:
      "Trusteed está analizando tu tienda. Vuelve en unos minutos.",
    trustInsufficient: "Datos insuficientes",
    trustInsufficientDetail:
      "Aún no hay evidencia suficiente para puntuar tu tienda.",
    trustScoreValue: "{{score}} / 100",
    trustStale: "Desactualizado",
    trustLevelColdStart: "Tienda nueva",
    trustLevelHumanEstablished: "Con historial de ventas",
    trustLevelAgentThin: "Pocas ventas de agentes",
    trustLevelAgentVerified: "Verificada con agentes",
    trustLevelInsufficient: "Datos insuficientes",
    trustEvidence:
      "Pedidos registrados por tu tienda que cuentan para la nota: {{agent}} con agente identificado · {{human}} sin agente identificado · conectada hace {{days}} días",
    trustCap: "Tope actual: {{cap}} / 100",
    trustComputedAt: "Calculado: {{date}}",
    trustLink: "Ver detalle",
    salesName: "Ventas por agentes",
    salesQuestion: "¿Cuánto me están comprando?",
    salesPeriod: "Últimos 30 días (UTC)",
    salesOrdersOne: "1 pedido",
    salesOrdersMany: "{{count}} pedidos",
    salesCompareLine:
      "{{agentAmount}} de {{totalAmount}} ({{agentOrders}} de {{totalOrders}} pedidos) por agentes en {{days}} días",
    salesCompareLineOne:
      "{{agentAmount}} de {{totalAmount}} ({{agentOrders}} de 1 pedido) por agentes en {{days}} días",
    salesIncomplete: "Dato incompleto",
    salesExcludedOne: "1 pedido sin importe conocido",
    salesExcludedMany: "{{count}} pedidos sin importe conocido",
    salesTruncated:
      "Resumen parcial: la tienda tiene más pedidos de los que se pudieron leer en este periodo",
    salesEmpty: "Sin ventas a agentes",
    salesEmptyDetail: "En los últimos 30 días ningún agente ha comprado.",
    salesLink: "Ver mis ventas",
    byAgentTitle: "Ventas por agente",
    byAgentIntro:
      "Ventas que hicieron agentes en los últimos 30 días, por agente y por canal.",
    byAgentDefinition:
      "Pedidos realizados: confirmados y no cancelados. No incluye compras de prueba.",
    byAgentEmpty: "Todavía no hay ventas de agentes en este periodo.",
    byAgentError: "No hemos podido calcular las ventas ahora mismo.",
    byAgentRetry: "Reintentar",
    byAgentLoading: "Calculando las ventas por agente",
    byAgentOfTotal:
      "{{agentAmount}} de {{totalAmount}} ({{agentOrders}} de {{totalOrders}} pedidos)",
    byAgentColAgent: "Agente",
    byAgentColSource: "Cómo lo sabemos",
    byAgentColOrders: "Pedidos",
    byAgentColAmount: "Importe",
    byAgentColRefunded: "Reembolsados",
    byAgentChannels: "Por canal",
    byAgentChannelUnregistered: "Canal no registrado",
    byAgentSourceReceipt: "Con recibo firmado",
    byAgentSourceVerified: "Agente verificado",
    byAgentSourceDeclared: "Indicado por tu tienda",
    byAgentSourceUnidentified: "Agente sin identificar",
    byAgentSourceSession: "Por sesión de compra",
    byAgentUnnamed: "Agente",
    byAgentTruncated:
      "Hay demasiados pedidos para mostrar el detalle en este periodo; prueba con un periodo más corto.",
    byAgentUnknownAmounts:
      "{{count}} pedidos sin importe conocido no se suman.",
    byAgentUnattributed: "{{count}} pedidos de agentes sin desglosar.",
    rulesName: "Bloqueos de reglas",
    rulesQuestion: "¿Mis reglas frenan compras?",
    rulesPeriod: "Últimos 7 días",
    rulesBlocksOne: "1 bloqueo",
    rulesBlocksMany: "{{count}} bloqueos",
    rulesPendingOne: "1 compra necesitaba aprobación",
    rulesPendingMany: "{{count}} compras necesitaban aprobación",
    rulesFailOpenOne: "1 comprobación no se pudo evaluar",
    rulesFailOpenMany: "{{count}} comprobaciones no se pudieron evaluar",
    rulesEstimated: "Compras permitidas: cifra estimada",
    rulesEmpty: "Sin actividad",
    rulesEmptyDetail:
      "Tus reglas no han registrado actividad en los últimos 7 días.",
    rulesLink: "Ver mis reglas",
    agentsName: "Agentes",
    agentsQuestion: "¿Quién me compra y qué espera mi decisión?",
    agentsPeriod: "Agentes con identidad propia e invitados",
    agentsActiveOne: "1 activo",
    agentsActiveMany: "{{count}} activos",
    agentsPendingOne: "1 por revisar",
    agentsPendingMany: "{{count}} por revisar",
    agentsGuestsOne: "1 agente invitado",
    agentsGuestsMany: "{{count}} agentes invitados",
    agentsEmpty: "Sin agentes con identidad propia",
    agentsEmptyDetail:
      "Tampoco hay agentes invitados. Los agentes que solo dicen su nombre (ChatGPT, Claude…) se ven en Mis ventas.",
    agentsLink: "Ver agentes",
    readinessLink: "Ver cómo te leen los agentes (Preparación para agentes)",
    recentTitle: "Últimas ventas a agentes",
    recentTableLabel: "Últimas ventas a agentes de compra",
    recentColDate: "Fecha",
    recentColType: "Tipo",
    recentColAgent: "Agente",
    recentColReceipt: "Recibo",
    recentReceipt: "Ver recibo",
    recentNoReceipt: "Sin recibo",
    recentAgentUnnamed: "Agente de compra",
    recentEmpty: "Aún no tienes ventas a agentes en estos 30 días.",
    recentEmptyDesc:
      "Cuando un agente de compra compre en tu tienda, aparecerá aquí.",
    recentAttemptsOne: "Pendiente de confirmar: aún no consta como venta.",
    recentAttemptsMany:
      "{{count}} pendientes de confirmar: aún no constan como venta.",
    salesPendingOne: "1 pendiente de confirmar, aún no consta como venta",
    salesPendingMany:
      "{{count}} pendientes de confirmar, aún no constan como venta",
    recentViewAll: "Ver todas mis ventas",
    platformShopify: "Shopify",
    platformWoo: "WooCommerce",
    platformAcp: "ACP",
    platformMagento: "Magento",
    platformPrestashop: "PrestaShop",
    platformOdoo: "Odoo",
    platformWix: "Wix",
  },

  notConnected: {
    title: "Conecta tu tienda primero",
    body: "Este panel necesita que la tienda esté conectada con Trusteed. Conéctala en",
    link: "WooCommerce → Trusteed",
  },

  trustCenter: {
    title: "Trust Center",
    tabOverview: "Resumen",
    tabReceipts: "Ventas IA",
    tabKeys: "Claves",
    tabAudit: "Auditoría",
    tabsAriaLabel: "Trust Center tabs",
    loading: "Cargando...",
  },

  trustReceipts: {
    panelTitle: "Panel de confianza",
    scoringMethodLink: "Cómo establecemos la puntuación de tu tienda",
    errorLoadingData:
      "Los datos de tu tienda se cargarán en cuanto el servicio esté disponible.",
    noData: "Sin datos.",
    scoreLow: "0 — Bajo",
    scoreMid: "50 — Medio",
    scoreCap: "Techo: {{cap}}/100",
    scoreHigh: "90–100 — Excelente",
    scoreCurrent: "Techo actual: {{cap}}/100",
    scoreComputing: "Calculando…",
    scoreExcellent: "Excelente",
    scoreImprovable: "Mejorable",
    scoreNeedsAttention: "Necesita atención",
    coldStartDesc:
      "Tu tienda acaba de empezar. Esta puntuación sube a medida que configuras los pasos básicos y recibes tus primeras ventas.",
    humanEstablishedDesc:
      "Tienes un buen historial como vendedor. Tu puntuación puede llegar hasta 85/100 antes de tu primera venta a un agente de compra.",
    scoreHighDesc:
      "Tu tienda tiene una puntuación muy alta. Mantén al día tu catálogo, tus políticas y tus envíos.",
    scoreMidDesc:
      "Tu tienda está bien valorada entre los agentes. Revisa las áreas en amarillo para seguir subiendo.",
    scoreLowDesc:
      "Algunos agentes de compra tienen dudas. Actúa sobre las áreas en rojo lo antes posible.",
    computedAt: "Calculado el {{date}} UTC",
    pendingActionsOne: "mejora pendiente",
    pendingActionsMany: "mejoras pendientes",
    breakdownTitle: "Desglose por área",
    coldStartNotice:
      "Tu tienda acaba de empezar. La puntuación de historial como vendedor y la experiencia con agentes estarán disponibles cuando tengas más actividad — es normal, no es negativo.",
    // «¿Por qué esta cifra?». Explica la cifra publicada;
    // no la modifica. Solo con GET /v1/embed/merchant/trust-score/evidence.
    evidence: {
      toggleShow: "¿Por qué esta cifra?",
      toggleHide: "Ocultar la explicación",
      loading: "Cargando la explicación…",
      unavailable: "Todavía no hay una explicación disponible para tu tienda.",
      // I7 — una avería (500, fallo de esquema) es DISTINTA de la ruta
      // apagada o del motivo "sin v4.1": se dice como tal, no como "todavía
      // no hay explicación", que suena a que nunca la habrá.
      readFailed:
        "No hemos podido leer la explicación ahora. Prueba más tarde.",
      note: "Esta explicación es informativa: no cambia la cifra publicada ni forma parte de la nota firmada que ven los agentes.",
      statusMeasured: "Medido",
      statusNotApplicable: "No aplica",
      statusUnreadable: "No se pudo leer",
      weightLabel: "peso {{pct}}%",
      humanOrdersOne: "{{n}} pedido de una persona",
      humanOrdersMany: "{{n}} pedidos de personas",
      agentOrdersOne: "{{n}} pedido de un agente",
      agentOrdersMany: "{{n}} pedidos de agentes",
      storeAgeDaysOne: "{{n}} día desde la apertura",
      storeAgeDaysMany: "{{n}} días desde la apertura",
      receiptsTotalOne: "{{n}} recibo en los últimos {{days}} días",
      receiptsTotalMany: "{{n}} recibos en los últimos {{days}} días",
      receiptsUnreadable: "No hemos podido leer los recibos ahora.",
      flagsTitle: "Incidencias abiertas",
      flagsNone: "Ninguna incidencia abierta.",
      flagsUnreadable: "No hemos podido leer las incidencias ahora.",
      // C3 — mientras no haya un mapa de tipos en lenguaje de comercio, solo
      // se cuenta y se fecha: ni el tipo ni la severidad en bruto, ni el
      // estado (siempre "abierta", y el título ya lo dice).
      flagsCountOne: "{{n}} incidencia abierta",
      flagsCountMany: "{{n}} incidencias abiertas",
      flagOpenedAt: "abierta el {{date}}",
      // C3 — nombre de comercio para cada componente/subcomponente de la
      // evidencia, en vez del id interno (`agenticEvidence`, `R043`…).
      componentLabels: {
        merchantReliabilityBase: "Historial como vendedor",
        agenticReadiness: "Preparación para agentes de compra",
        agenticEvidence: "Experiencia de los agentes con tu tienda",
        externalAssurance: "Verificación externa",
      },
      // I8 — el motivo de un componente que no puntúa, traducido por código:
      // el servidor lo redacta siempre en castellano y sin esto el panel en
      // inglés mostraba la frase en castellano.
      reasonCodes: {
        not_enough_data:
          "Aún no hay datos suficientes para medirlo. No cuenta en la nota; su peso se reparte entre las demás partes.",
        no_agent_purchases_observed:
          "Aún no hay compras de agentes observadas. No cuenta en la nota; su peso se reparte entre las demás partes.",
        no_fulfillment_data: "Aún no hay entregas medidas en la ventana.",
        no_dispute_data: "Aún no hay una tasa de disputas disponible.",
        not_measured_yet:
          "Este indicador todavía no se mide. No cuenta en la nota; su peso se reparte entre las demás partes.",
        no_verifiable_age:
          "No hay una antigüedad de la tienda que se pueda verificar.",
        no_orders_in_window: "Aún no hay pedidos de personas en la ventana.",
        integrity_not_scored:
          "La integridad de los recibos no forma parte de la nota.",
        no_receipts_in_window: "No hay recibos en la ventana para medirla.",
        source_unreadable: "No se pudo leer la fuente en este cálculo.",
      },
    },
    notApplicable: "No aplica aún",
    weightLabel: "peso {{pct}}%",
    noDataLabel: "Sin datos",
    countWillActivate: "Contará cuando se active:",
    measuredNow: "Lo que se mide en tu etapa actual",
    checklistTitle: "¿Qué hago para mejorar mi puntuación?",
    checklistProgress: "{{done}} de {{total}} completados",
    checklistMissingMany: "— te faltan {{count}} cosas para llegar al máximo",
    checklistMissingOne: "— te falta {{count}} cosa para llegar al máximo",
    checklistAllDone: "— ya tienes todo en orden para empezar",
    checklistNow: "Ahora mismo",
    checklistAutoTitle: "Con tus primeras ventas",
    checklistAutoNote:
      "Estos factores se miden solos cuando empiezan a llegar pedidos. No tienes que hacer nada — el sistema los recoge automáticamente.",
    checklistAutoActiveNote:
      "Estos factores ya se están midiendo con tus ventas reales y cuentan para tu puntuación.",
    practicesTitle: "Tres cosas que siempre funcionan",
    faqTitle: "Preguntas que se hace todo el mundo",
    securityTitle: "¿Está protegida tu tienda?",
    securityActiveDesc:
      "Las compras de agentes que pasan por el checkout de Trusteed llevan recibo firmado.",
    securityProtectionActive: "Protección activa.",
    securityRotationWarning:
      "Hace más de {{days}} días que no se renueva la protección. Contacta con soporte si ves algo raro.",
    securityNotActive:
      "Tu tienda todavía no tiene el sello de confianza activado.",
    securityActivate: "Activar mi protección →",
    goToKeys: "Activar mi protección",
    // Etiquetas de próximo hito por valor `milestone.<key>` de la API.
    milestoneText: {
      no_store: "Abre tu tienda para empezar a construir tu reputación.",
      cold_start:
        "Completa el onboarding y haz tus primeras ventas para subir tu puntuación.",
      human_established:
        "Haz tus primeras ventas a agentes de compra para desbloquear el nivel máximo.",
    } as Record<string, string>,
    // Etiquetas de recomendación por valor `rec.<key>` de la API.
    recText: {
      activate_security_key: "Activa tu sello de confianza (clave de firma).",
      add_return_policy: "Añade una política de devoluciones clara.",
      add_shipping_policy: "Añade un tiempo estimado de envío.",
      complete_first_agent_sale:
        "Completa tu primera venta a un agente de compra.",
      more_agent_sales: "Consigue más ventas a agentes de compra.",
      improve_fulfillment_rate: "Mejora tu tasa de envíos a tiempo.",
      reduce_disputes: "Reduce disputas y reembolsos.",
      external_assurance_unavailable:
        "La garantía externa aún no está disponible.",
    } as Record<string, string>,
    checklistSello: "Sello de seguridad activo",
    checklistSelloDetail:
      "Crea la clave con la que Trusteed firma los comprobantes de tus ventas a agentes de compra.",
    checklistCompliance: "Sin acciones de cumplimiento pendientes",
    checklistComplianceDetail:
      "Hay acciones de cumplimiento pendientes (RGPD, eIDAS, PCI o schema.org). Empieza por revisar los ajustes de pago de tu tienda.",
    checklistComplianceAction: "Abrir ajustes de pago en WooCommerce",
    checklistDevoluciones: "Política de devoluciones",
    checklistDevolucionesDetail:
      "¿Cuántos días tiene el cliente? ¿Pagas el envío de vuelta? Si no está escrito, un agente no puede comprobarlo.",
    checklistDevolucionesAction: "Abrir página de políticas en WooCommerce",
    checklistEnvio: "Tiempo estimado de envío",
    checklistEnvioDetail:
      "Indica cuántos días tardas en enviar. Si no lo pones, parece que no tienes claro tu propio proceso.",
    checklistEnvioAction: "Abrir ajustes de envíos en WooCommerce",
    checklistSomeUnchecked: "— lo demás no se ha podido comprobar",
    checklistUnverified: "No hemos podido comprobarla en tu tienda",
    checklistUnverifiedHint:
      "Buscamos una página publicada de devoluciones/envíos en tu tienda. No cuenta ni como hecha ni como pendiente.",
    checklistCatalogo: "Catálogo con fotos, precios y descripciones",
    checklistCatalogoDetail:
      "Tus productos necesitan foto, precio real, stock actualizado y descripción. Esto ya cuenta desde el primer día.",
    checklistCatalogoAction: "Abrir listado de productos",
    checklistFulfillment: "Envíos a tiempo",
    checklistFulfillmentDetail:
      "Se mide sola — el % que llegan en el plazo prometido.",
    checklistDisputes: "Pocas disputas y reembolsos",
    checklistDisputesDetail:
      "Se mide sola — el % de pedidos con reclamación en los últimos 90 días.",
    storeAgeLine: "Tu tienda lleva",
    storeActive: "activa",
    storeYear: "año",
    storeYears: "años",
    storeDays: "días",
    practice1Title: "Mantén tu catálogo al día",
    practice1Body:
      "Actualiza el stock, los precios y las fotos para que los compradores automáticos vean lo mismo que tienes en la trastienda. Si lo que muestras no coincide con lo que tienes, la confianza baja.",
    practice2Title: "Pon tus normas de devolución por escrito",
    practice2Body:
      "¿Cuántos días tiene el cliente para devolver? ¿Pagas tú el envío? ¿Se devuelve el dinero o solo vale cambio? Si no lo tienes escrito, los compradores automáticos lo cuentan en tu contra.",
    practice3Title: "Envía rápido y sin sorpresas",
    practice3Body:
      "Cuando un pedido llega tarde o hay una reclamación, tu puntuación baja. No hace falta ser Amazon — solo cumplir lo que prometes. Si dices 3 días, envía en 3 días.",
    faq1Q:
      "¿Esta puntuación es lo mismo que las estrellas que me ponen los clientes?",
    faq1A:
      "No. Las estrellas te las pone la gente que compra. Esta puntuación la calcula Trusteed mirando cómo funciona tu tienda por dentro: si el stock cuadra, si los pedidos llegan, si hay reclamaciones. Es una cosa completamente distinta.",
    faq2Q: "¿Si tengo 100 puntos vendo más?",
    faq2A:
      "No directamente. La puntuación es una señal más sobre tu tienda, no una promesa de más ventas. Que compren o no depende de tus precios, tu catálogo y lo que vendas.",
    faq3Q: "¿Me pueden quitar visibilidad antes de cerrarme la tienda?",
    faq3A:
      "Sí. Si la puntuación baja mucho, primero apareces menos en las búsquedas. Si sigue bajando, la tienda se oculta. Y si no se arregla, se puede llegar a suspender. Por eso conviene actuar antes de que llegue a ese punto.",
    humanOrders: "pedido",
    humanOrdersPlural: "pedidos",
    humanOrdersOf: "sin agente identificado",
    agentSale: "pedido",
    agentSalePlural: "pedidos",
    agentSalesOf: "con agente identificado",
    confidenceInsufficient: "Completa la configuración para ver tu puntuación",
    confidenceColdStart: "Sin historial suficiente",
    confidenceHumanEstablished: "Vendedor con historial humano",
    confidenceAgentThin: "Primeras ventas a agentes",
    confidenceAgentVerified: "Verificado con agentes",
    unlockAreaDefault:
      "Esta área se activará cuando tengas más actividad en tu tienda.",
    unlockMerchantColdStart:
      "Se activa cuando tengas al menos 5 ventas a clientes. Aún no tienes historial suficiente.",
    unlockAgentColdStart:
      "Se activa con tus primeras ventas a agentes de compra.",
    unlockAgentHuman: "Se activa con tus primeras ventas a agentes de compra.",
    dimMerchantReliability: "🏪 ¿Qué historial tienes como vendedor?",
    dimAgenticReadiness: "⚙️ ¿Está tu tienda lista para agentes de compra?",
    dimAgenticEvidence:
      "🤝 ¿Qué experiencia han tenido los agentes con tu tienda?",
    subDim: {
      setupQuality: "Catálogo, políticas y precios",
      protocolSecurity: "Sello de seguridad (firma digital)",
      complianceHealth: "Sin errores en tus métodos de pago",
      integrationFreshness: "Catálogo al día y sincronizado",
      fulfillmentPerformance: "Pedidos enviados en el plazo prometido",
      disputeAndRefundHealth: "Pocas reclamaciones o devoluciones",
      orderCompletionHealth: "Pedidos completados sin cancelar",
      catalogOperationalQuality: "Catálogo completo y actualizado",
      storeAgeConfidence: "Antigüedad de tu tienda",
      humanOrderVolumeConfidence: "Número de clientes atendidos",
      agentCheckoutSuccessRate: "Compras de agentes completadas",
      agentFulfillmentOnTimeRate: "Envíos a compradores automáticos a tiempo",
      agentDisputeRefundHealth: "Pocas disputas en ventas a agentes",
      receiptIntegrity: "Recibos digitales firmados",
      agentLatencyAndToolReliability: "Rapidez al responder a agentes",
      repeatAgentSuccess: "Agentes que vuelven a comprar",
      policyEscalationResolution: "Aprobaciones pendientes resueltas a tiempo",
      policyStateConsistency:
        "Tu tienda no cambia entre la aprobación y la compra",
      fulfillmentRate: "Pedidos enviados a tiempo",
      disputeRate: "Pocas quejas o devoluciones",
      returnWindowClarity: "Tienes escritas las normas de devolución",
      catalogCompleteness: "Productos con fotos, precios y stock",
      storeAgeBonus: "Cuánto tiempo lleva abierta tu tienda",
      hasActiveKey: "Clave de firma digital activa",
      hasShippingPolicy: "Tienes escrito cuánto tardas en enviar",
      hasReturnPolicy: "Tienes escritas las normas de devolución",
      paymentMethodsSetup: "Puedes recibir pagos",
      mcpEndpointHealthy: "Los agentes de compra pueden llegar a tu tienda",
      agentOrderSuccessRate: "Agentes de compra completan sus pedidos",
      trustReceiptCoverage:
        "Recibos firmados en compras por el checkout de Trusteed con protección activa",
      agentConsentCompliance: "Los agentes pueden comprar sin inconvenientes",
    },
  },

  paymentMethods: {
    title: "Metodos de pago",
    ariaLoading: "Cargando metodos de pago",
    errorLoading: "No se pudieron cargar los metodos de pago:",
    noMethods: "No hay metodos de pago configurados.",
    listAriaLabel: "Lista de metodos de pago",
    rotateBtnLabel: "Rotar credenciales de {{label}}",
    rotateBtn: "Rotar credenciales",
    dialogTitle: "Rotar credenciales",
    dialogDesc:
      "Confirmas la rotacion de credenciales? Esta accion no se puede deshacer.",
    confirmBtn: "Confirmar",
    cancelBtn: "Cancelar",
    rotating: "Rotando...",
    rotateSuccess: "Credenciales rotadas correctamente",
    rotateErrorFallback: "Error al rotar credenciales",
    closeNotification: "Cerrar notificacion",
    statePending: "Pendiente",
    stateActive: "Activo",
    stateError: "Error",
    stateDisabled: "Deshabilitado",
  },

  aprobaciones: {
    title: "Compras que esperan tu aprobación",
    intro:
      "Tienes una regla que pide tu visto bueno antes de que un agente complete ciertas compras. Mientras no decidas, la compra está en pausa; cuando caduque, el agente tendrá que empezar de nuevo.",
    loading: "Cargando compras por aprobar…",
    errorLoading: "No se pudieron cargar las compras por aprobar:",
    empty: "No hay ninguna compra esperando tu aprobación.",
    listLabel: "Compras por aprobar",
    agent: "Agente",
    amountUnknown: "Importe no disponible",
    itemsOne: "1 artículo",
    itemsMany: "{{count}} artículos",
    expiresIn: "Caduca en {{min}} min",
    expiresSoon: "Caduca en menos de 1 min",
    approve: "Aprobar",
    reject: "Rechazar",
    deciding: "Guardando…",
    decisionError: "No se pudo guardar tu decisión:",
    decisionExpired:
      "Esta compra ya había caducado: el agente tendrá que empezar de nuevo.",
    decisionAlreadyResolved: "Esta compra ya se había decidido.",
    approvedTitle: "Compra aprobada",
    approvedDetail:
      "Si el agente sigue esperando, podrá completarla al reintentar con el mismo carrito. Esta pantalla no le avisa por sí sola.",
    rejectedTitle: "Compra rechazada",
    rejectedDetail:
      "El agente recibirá el rechazo y tendrá que empezar de nuevo si quiere volver a intentarlo.",
    dismiss: "Entendido",
    ruleR043: "Compra que pide tu aprobación",
    ruleR044: "Primeras compras de un agente",
    ruleR066: "Agente en vigilancia",
    ruleR067: "Envío estimado en el total",
    reasonR043: "Tu regla de aprobación de compras de agentes",
    reasonR070: "El agente no dijo qué pidió el comprador",
    ruleR070: "El agente no dijo qué pidió el comprador",
  },
  escalera: {
    title: "¿Hasta dónde dejas llegar a los agentes?",
    intro:
      "Elige cuánto pueden hacer en tu tienda. Siempre decides tú cuándo subir y puedes volver atrás cuando quieras. Tu tienda sigue siendo la que vende: tú pones las reglas de antemano y, cuando existe recibo, tienes la prueba después.",
    loading: "Cargando tu peldaño de confianza…",
    errorLoading:
      "No hemos podido cargar este apartado. Tu configuración no ha cambiado; inténtalo en unos minutos.",
    errorSaving:
      "No hemos podido guardar el cambio. Tu configuración sigue como estaba.",
    saving: "Guardando…",
    current: "Tu peldaño actual",
    statusAvailable: "Disponible",
    statusSupported: "Con acompañamiento",
    statusPlanned: "Previsto",
    cotizarCaveat:
      "Detiene las compras de agentes por MCP. En otros canales de compra se aplican tus reglas habituales.",
    aprobacionCaveat:
      "La aprobación se aplica a las compras de agentes por MCP. En otros canales de compra se aplican tus reglas habituales.",
    notMeasuredAll: "No medido",
    unknownFact: "Otro dato",
    bandInvalid:
      "Escribe un importe mayor que 0 y de hasta 100.000, con un máximo de dos decimales.",
    personalizado:
      "Ahora tienes una configuración personalizada de reglas. Si eliges un peldaño, se ajustan los modos de las reglas y se conservan tus topes.",
    rungs: {
      cotizar: {
        title: "Cotizar sin cobrar",
        description:
          "Los agentes pueden buscar, ver tus condiciones y pedir un total con envío. Si un agente intenta pagar, tus reglas miran sin bloquear y ves qué habrían hecho.",
      },
      con_aprobacion: {
        title: "Compra con aprobación",
        description:
          "El agente prepara el pedido y tú lo apruebas antes del cobro, desde este panel. Cuando la compra genera recibo, queda firmado.",
      },
      delegada: {
        title: "Compra delegada",
        description:
          "El agente compra por su cuenta dentro de tus topes. Por encima del importe que elijas, sigues aprobando tú.",
      },
    },
    supportedReconfirm:
      "Repreguntar si cambia el precio antes del cobro: Con acompañamiento.",
    previstoPresence:
      "Confirmación del comprador con su llave de acceso: Previsto.",
    readinessTitle: "Lo que hemos visto en este peldaño",
    readinessGoal: "Para subir a «{{to}}»",
    guidance:
      "Como referencia: unos {{days}} días y {{approvals}} aprobaciones decididas. Es orientativo, no un requisito.",
    guidanceMet: "Lo que hemos visto encaja con lo habitual para subir.",
    guidanceNotMet:
      "Con poco movimiento esto tarda. Puedes subir cuando quieras; siempre puedes volver.",
    notMeasured: "No hemos podido comprobar este dato ahora mismo.",
    factMet: "Cumplido",
    factNotMet: "Aún no",
    facts: {
      days_in_rung: "Días en este peldaño",
      agents_seen: "Agentes que han llegado",
      purchase_attempts_stopped:
        "Intentos de compra que ha parado este peldaño",
      rules_would_have_fired: "Reglas que habrían saltado",
      approvals_decided: "Aprobaciones decididas",
      approvals_expired: "Aprobaciones caducadas sin decidir",
      price_reconfirmations: "Reconfirmaciones por cambio de precio",
      receipts_without_unknown_outcome: "Recibos con desenlace conocido",
    },
    bandLabel: "Importe a partir del cual sigues aprobando tú (opcional)",
    bandHint:
      "Déjalo vacío para conservar el que ya tienes. Si no tienes ninguno, se aplica el habitual: 200, en la moneda de tu tienda.",
    confirmFromCustom: {
      title: "Cambiar desde una configuración personalizada",
      body: "Ahora tus reglas están configuradas a mano. Al elegir un peldaño, el modo de las reglas del Kit de Inicio cambia para coincidir con él: algunas pasarán de aplicar a solo observar, o al revés. Las reglas avanzadas y tus topes no se tocan.",
    },
    confirmDelegada: {
      title: "Pasar a compra delegada",
      body: "Los agentes podrán comprar por MCP sin pedirte permiso en cada pedido, siempre dentro de tus topes; por encima del importe que indiques, seguirás aprobando tú. Tus topes se conservan y puedes volver al peldaño anterior cuando quieras.",
      confirm: "Confirmar",
      cancel: "Cancelar",
    },
  },
  expediente: {
    title: "Expediente de la operación",
    intro:
      "Lo que pasó en esta compra, paso a paso, con quién lo confirma y cuándo. Si algo aún no está confirmado, lo decimos.",
    back: "Volver a mis pedidos",
    openLink: "Ver expediente",
    openLinkFor: "Ver expediente del pedido {{order}}",
    overdueBadge: "Recibo vencido",
    openLinkTitle: "Ver qué pasó en esta compra, paso a paso",
    loading: "Cargando el expediente…",
    notFound: "No encontramos esta operación en tu tienda.",
    unreadable: "No pudimos leer el expediente ahora; vuelve a intentarlo.",
    retry: "Intentar de nuevo",
    stepsAriaLabel: "Pasos de la operación",
    sourceLabel: "Fuente",
    updatedAt: "Expediente generado el {{date}}",
    incoherencesTitle: "Qué conviene revisar",
    nextActionsTitle: "Siguientes pasos",
    state: {
      confirmed: "Confirmado",
      pending: "Pendiente de confirmar",
      failed: "Fallido",
      unavailable: "No disponible",
      read_failed: "No se pudo leer",
      none: "Sin registro",
    } as Record<string, string>,
    steps: {
      request: "Solicitud del agente",
      authorization: "Autorización",
      conditions: "Condiciones de tu tienda",
      consulted: "Lo consultado",
      decision: "Decisión",
      approvals: "Aprobaciones",
      order: "Pedido",
      payment: "Pago",
      delivery: "Entrega",
      receipts: "Recibos firmados",
    } as Record<string, string>,
  },

  misVentas: {
    title: "Mis ventas",
    tabOrders: "Mis pedidos",
    tabReceipts: "Ventas IA",
    tabKeys: "Claves",
    tabAudit: "Auditoría",
    tabApprovals: "Por aprobar",
    tabsAriaLabel: "Secciones de Mis ventas",
    ordersSection: "Todos mis pedidos",
    ordersSectionDesc:
      "Aquí aparecen todos los pedidos que han entrado en tu tienda, tanto de compradores normales como de agentes de compra.",
    ordersErrorLoading: "No se pudieron cargar los pedidos:",
    ordersEmpty: "Aún no tienes pedidos registrados.",
    ordersEmptyDesc:
      "Cuando alguien compre en tu tienda, el pedido aparecerá aquí.",
    ordersTableLabel: "Lista de pedidos",
    colOrderNumber: "Nº pedido",
    colStore: "Canal",
    colStatus: "Estado",
    colTotal: "Total",
    colBuyer: "Quién compró",
    colDate: "Fecha",
    platformShopify: "Shopify",
    platformWoo: "WooCommerce",
    // Sólo para una API anterior que no manda `channel`: toda fila ACP es una
    // compra de agente, nunca «otro canal».
    platformAcp: "Compra de agente",
    // Protocolo por el que llegó la compra (`order.channel`).
    channels: {
      MCP: "Agente · MCP",
      UCP: "Agente · UCP",
      ACP: "Agente · ACP",
      WEBMCP: "Agente · WebMCP",
      BROWSER: "Agente · pago en navegador",
    } as Record<string, string>,
    // Medio de pago (`order.paymentRail`).
    rails: {
      x402: "x402 (USDC)",
      stripe: "Stripe",
      stripe_spt: "Stripe (token compartido)",
      merchant_card: "Tarjeta · tu Stripe",
      paypal: "PayPal",
      kyapay: "KYAPay",
      mock: "Pago simulado",
    } as Record<string, string>,
    totalUnknown: "Sin dato",
    openReceipt: "Ver el recibo firmado de esta compra",
    receiptLoadError: "No se pudo abrir el recibo:",
    statusCreated: "Creada",
    statusUpdated: "Actualizada",
    statusPaid: "Pagada",
    statusFulfilled: "Completada",
    statusCancelled: "Cancelada",
    statusRefunded: "Reembolsada",
    buyerAuto: "🤖 Comprador automático #{{id}}",
    // Una compra de agente dice qué agente fue (declarado por él mismo salvo
    // firma verificada). Un pedido de la tienda sin agente atribuido NO se
    // etiqueta «persona»: no lo sabemos.
    buyerHuman: "Sin agente identificado",
    buyerAgent: "🤖 Agente",
    buyerClients: {
      chatgpt: "ChatGPT",
      claude: "Claude",
      gemini: "Gemini",
      grok: "Grok",
      script: "script",
      other: "otro agente",
    } as Record<string, string>,
    buyerDeclaredHint:
      "Identificación declarada por el propio agente, no verificada.",
    buyerExternalSuspected: "Probable agente externo (no verificado)",
    buyerExternalSuspectedHint:
      "Pista por las señales del pedido, no una identificación: puede no ser un agente. No pasó por Trusteed.",
    loadMoreOrders: "Cargar más pedidos →",
    receiptsSection: "Comprobantes de ventas a agentes de compra",
    receiptsSectionDesc:
      "Cuando un agente compra por el checkout de Trusteed con la protección activada, Trusteed emite un comprobante firmado con la fecha y hora de emisión. Las compras hechas en la página de pago propia de tu tienda, sin pasar por el checkout de Trusteed, no tienen comprobante de Trusteed.",
    receiptsBenefits:
      "✅ ¿Para qué sirve? Si un comprador dice 'yo no hice ese pedido', este comprobante — firmado y a prueba de manipulación — es un respaldo sólido: puedes descargarlo y aportarlo a tu banco o abogado. Por sí solo no sustituye a la evidencia que te pidan en una disputa. Nosotros lo guardamos automáticamente el tiempo que exige la ley de tu país (entre 5 y 10 años), sin que hagas nada.",
    receiptsRegulation:
      "🏛️ Nivel técnico: estos comprobantes están diseñados siguiendo la norma europea de firma electrónica (eIDAS) y llevan una firma digital de Trusteed con la hora de emisión; todavía no llevan sello de tiempo de un tercero independiente. Aún no son firma ni sello cualificados (eso requiere una autoridad certificadora en la lista de confianza de la UE): valen como prueba de integridad verificable, no como evidencia de disputa lista para banco o tribunal.",
    receiptsErrorLoading: "No se pudieron cargar los comprobantes:",
    receiptsEmpty: "Aún no hay comprobantes de ventas automáticas.",
    receiptsEmptyDesc:
      "Cuando una compra pase por el checkout de Trusteed con la protección activada, su comprobante aparecerá aquí.",
    receiptsTableLabel: "Comprobantes IA",
    colReceiptNumber: "Nº comprobante",
    colType: "Tipo",
    colAction: "Qué hizo",
    colBuyer2: "Comprador",
    bucketCheckout: "Compra",
    bucketCustomer: "Consulta",
    bucketDiscovery: "Búsqueda",
  },

  misReglas: {
    title: "Mis Reglas",
    infoNotice:
      "Estas reglas se aplican automáticamente a cualquier agente de compra que intente comprar en tu tienda. Actívalas o desactívalas con un clic. Cada regla activa bloquea los pedidos que cumplan su condición y puede rechazar también compras legítimas: activa solo las que necesites.",
    errorNotice:
      "No hemos podido cargar tus reglas: esta lista es provisional y aparecen todas apagadas aunque alguna esté activa. Recarga la página para ver el estado real antes de cambiar nada.",
    rulesByCategoryTitle: "Reglas por categoría",
    activeCountLabel: "{{active}} de {{total}} reglas activas",
    ruleActive: "Activa",
    ruleInactive: "Inactiva",
    blockedLast7d: "{{count}} bloqueados 7d",
    failOpenLast7d: "{{count}} fail-open 7d",
    noEvaluationsLast7d: "Sin evaluaciones 7d",
    evaluatedNoBlocksLast7d: "{{count}} evaluadas · 0 bloqueos 7d",
    evaluationsNotMeasured: "Actividad no medida",
    wouldHaveBlockedLast7d: "{{count}} habría bloqueado 7d",
    // R070 (`ReglaIntencionRequerida`)
    r070: {
      partialTitle: "Dónde actúa.",
      partial:
        "Solo actúa en las compras que hace un agente a través de Trusteed. Las compras de tu tienda que no pasan por ahí no llevan la intención del comprador, así que esta regla no las detiene.",
      note: "Para las compras de agentes que llegan sin decir qué pidió el comprador. Puedes pedir que te llegue a ti para aprobarla (opción por defecto) o bloquearla, si quieres solo a partir de un importe. Con «bloquear», el agente tiene que volver diciendo qué pidió el comprador antes de pagar; si quieres revisarlo tú, elige «pedir mi aprobación».",
      observe:
        "Con «registrar» ninguna compra cambia. En la actividad de agentes verás cuándo te habría pedido aprobación o habría bloqueado.",
      noSignal:
        "Disponible cuando se active la comprobación de lo que pidió el comprador. Hasta entonces no cambia ninguna compra.",
    },
    // R071 (`ReglaIntencionComprador`)
    r071: {
      partialTitle: "Dónde actúa.",
      partial:
        "Solo actúa en las compras que hace un agente a través de Trusteed. Las compras de tu tienda que no pasan por ahí no llevan la intención del comprador, así que esta regla no las detiene.",
      note: "Para las compras de agentes que no coinciden con lo que el agente dijo que pidió el comprador: otro artículo, otra talla, color o cantidad, o algo que nadie pidió. Puedes bloquearlas o exigir que el comprador las apruebe con su passkey. Tu aprobación no vale en lugar de la suya: aquí decide el comprador. Si la compra llega sin decir qué se pidió, se ocupa la regla «El agente debe decir qué pidió el comprador». Lo que declara el agente no prueba lo que dijo el comprador.",
      observe:
        "Con «registrar» ninguna compra cambia. En la actividad de agentes, en «Habría bloqueado», verás las compras que habría parado o para las que habría pedido la passkey del comprador.",
      noSignal:
        "Disponible cuando se active la comprobación de lo que pidió el comprador. Hasta entonces no cambia ninguna compra.",
      noChannelTitle:
        "Tu tienda todavía no puede pedirle la passkey al comprador.",
      noChannel:
        "Si eliges «exigir la passkey», las compras que no coincidan con lo pedido se pararán, porque no hay forma de pedírsela. Al agente se le dice que cambie el carrito para que coincida.",
    },
    // R043 `buyerPresence` (`ReglaPresenciaComprador`)
    r043: {
      noChannelTitle:
        "Tu tienda todavía no puede pedir la confirmación del comprador.",
      noChannel:
        "Mientras tanto, las compras por encima de este importe no se podrán completar; las de importe menor siguen con normalidad.",
    },
    pendingConfirmationLast7d: "{{count}} necesitaban aprobación (7 días)",
    // por regla EN OBSERVACIÓN: cuántas veces habría
    // pausado o bloqueado. Solo recuentos (D8): nunca «falso positivo».
    impact: {
      observeOrderNote:
        "Las reglas en observación solo cuentan si ninguna regla anterior ha bloqueado la compra",
      // C1 — algunas reglas de "pausa" (p. ej. R047) le piden confirmación
      // al COMPRADOR, no al comercio: decir "tu aprobación" sería falso ahí.
      wouldHavePaused:
        "En los últimos {{days}} días habría dejado {{n}} compras en espera de una confirmación.",
      wouldHaveBlocked:
        "En los últimos {{days}} días habría bloqueado {{n}} compras.",
      // I3 — un cero MEDIDO (la regla está en observación y no frenó nada)
      // es distinto de "sin datos": el servidor sólo devuelve fila para
      // reglas en observación, así que esta fila ya es información.
      none: "En los últimos {{days}} días no habría frenado ninguna compra.",
      readFailed:
        "No hemos podido leer esto ahora. No significa que sean cero; prueba más tarde.",
    },
    // qué pasó después de que la regla, YA EN
    // ENFORCE, parase o bloquease una compra. Textos fijados con Rules;
    // rótulo de la sección: (pendiente).
    outcome: {
      sectionTitle: "Qué pasó con las compras que esta regla detuvo",
      pausedSummary:
        "En los últimos {{days}} días, esta regla dejó {{paused}} compras esperando tu decisión. Aprobaste {{approved}}; {{completed}} de ellas se completaron después.",
      // I4 — cada parte solo si es mayor que cero, para que el resumen no
      // deje compras sin explicar ("faltan 3" sin decirlo) ni diga "Rechazaste 0.".
      rejectedLine: "Rechazaste {{rejected}}.",
      expiredLine: "{{expired}} caducaron sin que nadie decidiera.",
      pendingLine: "{{pending}} siguen esperando tu decisión.",
      // C4b — pausas sin sesión verificada no se pueden seguir: se dicen
      // como tal, no se pierden dentro de "pausadas" sin explicación.
      untracked:
        "{{n}} no se pueden seguir porque no tenían una sesión verificada.",
      // I5 — reescrito: no todas las reglas de pausa tienen un "umbral"
      // (p. ej. una lista de monedas o de proveedores no lo tiene), y en
      // castellano "para" se leía ambiguo.
      pausedHint:
        "Si sueles aprobar las compras que esta regla detiene, puedes revisar cómo está configurada. Si las rechazas, la regla está haciendo lo que le pediste.",
      blockedSummary:
        "En los últimos {{days}} días, esta regla bloqueó {{blocked}} compras. En {{completed}} de ellas el agente acabó comprando en la misma sesión, por ejemplo tras cambiar el carrito.",
      // I6 — sin el nombre técnico "WebMCP".
      blockedPartial:
        "Sólo vemos los bloqueos con justificante; los de compras hechas por agentes directamente en tu web, el pago en el navegador y el checkout de tu plataforma no aparecen aquí.",
      blockedNotComputable:
        "Para ver qué pasó después de un bloqueo hacen falta los justificantes de bloqueo, que no están activos en tu tienda.",
      readFailed:
        "No hemos podido leer estos datos ahora. No significa que sean cero; prueba más tarde.",
    },
    toggleAriaActive: "Desactivar regla",
    toggleAriaInactive: "Activar regla",
    howItWorksTitle: "¿Cómo funcionan las reglas?",
    howInactive:
      "No se aplica. El agente de compra pasa sin ser evaluado por este criterio.",
    howInactiveLabel: "Regla inactiva:",
    howActive:
      "Se evalúa en cada compra. Si el agente de compra la incumple, se bloquea o se pone en revisión según la gravedad.",
    howActiveLabel: "Regla activa:",
    howStats:
      "Las insignias junto a cada regla muestran cuántos compradores han sido afectados en los últimos 7 días.",
    howStatsLabel: "Estadísticas en tiempo real:",
    ruleActivatedMsg: "Regla activada",
    ruleDeactivatedMsg: "Regla desactivada",
    ruleChangeError: "No se pudo cambiar la regla. Inténtalo de nuevo.",
    humanCheckoutOptionLabel:
      "Aplicar también a compradores humanos (compras normales de tu tienda)",
    humanCheckoutActiveNotice:
      "Esta regla también puede bloquear compras normales de personas en tu tienda.",
    humanCheckoutAlwaysNotice:
      "También bloquea compras normales de personas en tu tienda, no sólo las de agentes.",
    humanCheckoutAssistantNote:
      "Las compras hechas a través de un asistente de IA cuentan como compras de agente.",
    ruleOutsideCanary:
      "Esta regla pide aprobación del comerciante, y esa vía sólo existe en el canario de tres cubos (/mcp/checkout), al que esta tienda aún no pertenece. Actívala en OBSERVE o pide que la tienda entre en el canario.",
    paramsTitle: "Parámetros",
    paramsSaveBtn: "Guardar parámetros",
    paramsResetBtn: "Descartar",
    paramsCsvHint: "Valores separados por comas",
    taxonomyUnavailable:
      "La búsqueda de categorías de Shopify no está disponible en esta plataforma",
    taxonomySearchPlaceholder: "Buscar categoría…",
    taxonomyRemoveLabel: "Quitar {{name}}",
    // Avisos informativos (sin exponer nombres de flags internos al merchant).
    r001r009Redundancy:
      "R009 se ejecutará en modo sombra (mismo veredicto que R001 — gana la primera coincidencia). No cambiará resultados, solo separa la telemetría.",
    r002WithoutR001:
      "R001 está OFF, por lo que R002 solo bloquea tokens inválidos presentados. Activa R001 para exigir token en todas las solicitudes.",
    paramsRequiredHint: "Para activar la regla, rellena:",
    paramsCsvPlaceholder: "valor1, valor2",
    verifiedIdentityPluginOutdated:
      "Para activar esta opción, actualiza el plugin de Trusteed a la versión 2.5.1 o posterior.",
    verifiedIdentityPlatformUnsupported:
      "Esta opción todavía no está disponible para tu plataforma.",
    verifiedIdentityCheckUnavailable:
      "No hemos podido comprobar tu instalación. Inténtalo de nuevo en unos minutos.",
    paramsCurrencyRequired:
      "Elige la moneda del importe máximo antes de activar esta regla: esta tienda aún no tiene una moneda conocida.",
    paramsRequiredError: "Falta parámetro requerido:",
    params: {
      "R001.requireAgentId": "Requerir ID del agente",
      "R001.merchantTier": "Nivel del comercio (high = exigir ID siempre)",
      "R001.requireVerifiedIdentity":
        "Exigir identidad verificada (firma o inicio de sesión OAuth; la credencial de invitado no basta)",
      "R001.requireVerifiedIdentity.help":
        "Hoy casi todas las compras de agente llegan sin identidad verificada; al activarlo se rechazarán. El veto se aplica a las compras que se completan a través de Trusteed; en WooCommerce, las compras de agente que terminan en la página de pago propia de tu tienda también se rechazan mientras esté activado.",
      "R004.maxKeyAgeHours": "Antigüedad máx. de la clave (horas)",
      "R009.requireAgentId": "Requerir ID del agente",
      "R010.minCompletedOrders": "Pedidos completados mínimos",
      "R003.allowedCategories": "Categorías permitidas (del comercio)",
      "R012.categories": "Categorías bloqueadas",
      "option.alcohol": "Alcohol",
      "option.tobacco": "Tabaco",
      "option.firearms": "Armas de fuego",
      "option.pharmaceuticals": "Farmacéuticos",
      "option.adult": "Contenido adulto",
      "option.gambling": "Apuestas / Juego",
      "option.cbd": "CBD",
      "option.electronics_high_value": "Electrónica de alto valor",
      "option.jewelry": "Joyería",
      "option.crypto": "Cripto",
      "option.gift_cards": "Tarjetas regalo",
      "option.subscriptions": "Suscripciones",
      "R014.highRiskCountries": "Países de alto riesgo (ISO-2)",
      "R030.maxAmountCents": "Importe máximo del pedido (moneda de la tienda)",
      "R030.maxAmountCurrency": "Moneda del tope (ISO 4217)",
      "R030.allowedCountries": "Países permitidos (ISO-2)",
      "R014.maxCancellations": "Cancelaciones máximas",
      "R014.windowDays": "Ventana (días)",
      "R015.maxDeltaBps": "Delta máx. de precio (bps)",
      "R016.minStock": "Stock mínimo",
      "R018.spikeMultiplier": "Multiplicador de pico",
      "R018.merchantAvgOrderCents":
        "Ticket medio del comercio (moneda de la tienda)",
      "R018.maxItemCount": "Ítems máx. por carrito",
      "R018.maxSingleSkuQty": "Cantidad máx. por SKU",
      "R021.minCompletedOrders": "Pedidos completados mín. para primera compra",
      "R022.allowedPaymentMethods": "Métodos de pago permitidos",
      "R022.blockedPaymentMethods": "Métodos de pago bloqueados",
      "option.card": "Tarjeta",
      "option.paypal": "PayPal",
      "option.bnpl": "Compra ahora, paga después (BNPL)",
      "option.klarna": "Klarna",
      "option.afterpay": "Afterpay",
      "option.bank_transfer": "Transferencia bancaria",
      "option.apple_pay": "Apple Pay",
      "option.google_pay": "Google Pay",
      "option.gift_card": "Tarjeta regalo",
      "R023.windowDays": "Ventana (días)",
      "R023.maxRatio": "Ratio máx. de reembolsos (0–1)",
      "R024.windowDays": "Ventana (días)",
      "R024.maxDisputes": "Disputas máximas",
      "R025.blockPoBox": "Bloquear apartados postales",
      "R025.blockFreightForwarder": "Bloquear reexpedidores",
      "R026.requireConsent": "Requerir consentimiento explícito",
      "R027.maxStoredValueCents": "Valor almacenado máx. (moneda de la tienda)",
      "R028.requirePurchaseOrder": "Requerir orden de compra",
      "R032.blockedCategoryIds": "Categorías bloqueadas",
      "R034.blockedSkus": "SKU bloqueados",
      "R035.maxCents": "Importe máx. del pedido (moneda de la tienda)",
      "R036.maxCentsPerLine": "Importe máx. por línea (moneda de la tienda)",
      "R035.maxAmountCurrency": "Moneda del tope (ISO 4217)",
      "R036.maxAmountCurrency": "Moneda del tope (ISO 4217)",
      "R043.minAmountCurrency": "Moneda del umbral (ISO 4217)",
      "R047.minAmountCurrency": "Moneda del umbral (ISO 4217)",
      "R038.maxQuantity": "Artículos máx. por pedido",
      "R039.maxPerSku": "Cantidad máx. por producto",
      "R043.ttlMinutes": "Validez de la aprobación (minutos)",
      "R043.minCents": "Aprobar a mano solo a partir de (moneda de la tienda)",
      "R043.buyerPresence":
        "Pedir también la confirmación del comprador por encima de este importe",
      "R043.buyerPresence.help":
        "Además de tu aprobación, el comprador la confirmará con la llave de acceso (passkey) de su propio dispositivo. Si acaba de registrarlo, podrá hacerlo pasadas 24 h desde el aviso que le enviamos. Solo actúa en las compras que hace un agente a través de Trusteed, y solo cuando Trusteed lo activa para tu tienda.",
      "option.buyerPresence.none": "No",
      "option.buyerPresence.passkey_over_threshold":
        "Sí, con la passkey (clave de acceso) del comprador",
      "R047.minCents":
        "Pedir aprobación de la plataforma a partir de (moneda de la tienda)",
      "R045.allowedProviderIds": "Agentes permitidos",
      "R045.allowedProviderIds.help":
        "Solo estos agentes podrán comprar. Escribe el identificador del proveedor del agente (por ejemplo openai, anthropic, amazon, visa o mastercard), separados por comas. Vale el mismo identificador sea cual sea el camino por el que llegue el agente.",
      "R046.blockedProviderIds": "Agentes bloqueados",
      "R046.blockedProviderIds.help":
        "Estos agentes no podrán comprar. Escribe el identificador del proveedor del agente (por ejemplo openai, anthropic, amazon, visa o mastercard), separados por comas. Vale el mismo identificador sea cual sea el camino por el que llegue el agente.",
      "R048.blockedTypes": "Tipos digitales bloqueados",
      "R063.maxPriceDeltaBps":
        "Deriva de precio tolerada (puntos básicos; 500 = 5 %)",
      "R063.maxStockShortfall": "Unidades de stock que pueden faltar",
      "R070.onMissing":
        "Si el agente no dice qué pidió el comprador: pedir mi aprobación o bloquear la compra",
      "R070.onMissing.help":
        "Por defecto la compra te llega para que la apruebes o la rechaces.",
      "R070.minCents": "Actuar a partir de (moneda de la tienda)",
      "R070.minAmountCurrency": "Moneda de ese importe",
      "R070.ttlMinutes": "Validez de la aprobación (minutos)",
      "R071.onMismatch":
        "Si la compra no coincide: bloquear o exigir la passkey (clave de acceso) del comprador",
      "R071.countInferred":
        "Contar también lo que el agente solo dedujo (recomendado)",
      "R071.minCents": "Actuar a partir de (moneda de la tienda)",
      "R071.minAmountCurrency": "Moneda de ese importe",
      "R065.allowedCurrencies": "Monedas permitidas (código ISO, p. ej. EUR)",
      "R066.minCents": "Revisar a mano a partir de (moneda de la tienda)",
      "R066.minAmountCurrency": "Moneda del umbral (ISO 4217)",
      "R066.ttlMinutes": "Validez de la aprobación (minutos)",
      "R067.minCents":
        "Revisar envíos estimados a partir de (moneda de la tienda)",
      "R067.minAmountCurrency": "Moneda del umbral (ISO 4217)",
      "R067.ttlMinutes": "Validez de la aprobación (minutos)",
      "option.license_key": "Clave de licencia",
      "option.downloadable": "Descargable",
      "option.stored_value": "Valor almacenado",
    },
    helpLinkLabel: "¿Qué hace esta regla? →",
    helpBase: "https://trusteed.xyz/es/agent-rules",
    categoryLabels: {
      identity: "Identidad",
      behavior: "Comportamiento",
      transaction: "Transacción",
      postsale: "Posventa",
      general: "General",
      other: "Otra",
    },
    rulesMeta: {
      "R001.verified-agent-required": {
        category: "identity" as const,
        title: "El agente debe identificarse",
        description:
          "Si un agente o asistente quiere comprar en tu tienda, tiene que presentar su 'DNI digital'. Sin identificación, no hay compra.",
      },
      "R002.signature-spoof-block": {
        category: "identity" as const,
        title: "Bloquear firma falsificada",
        description:
          "Si el agente intenta comprar con una firma digital que no cuadra, lo paramos de inmediato.",
      },
      "R003.mandate-boundary-match": {
        category: "identity" as const,
        title: "Tope de pedido y categorías permitidas por el comercio",
        description:
          "Si fijas un máximo de 100 € y el asistente pone 250 € en el carrito, o compra una categoría que no permites, el pedido se cancela. No lee ningún mandato del asistente.",
      },
      "R004.new-key-friction": {
        category: "identity" as const,
        title: "Clave de identidad muy nueva",
        description:
          "Si la clave de identidad del agente tiene menos horas de antigüedad que el mínimo que fijes (24 horas por defecto), se bloquea la compra. No hay espera: bloquea mientras la clave sea más nueva.",
      },
      "R005.revoked-agent-block": {
        category: "identity" as const,
        title: "Agente con el acceso revocado",
        description:
          "Si el asistente está en la lista negra de Trusteed, no puede comprar en ninguna tienda.",
      },
      "R006.provider-confidence-tier": {
        category: "identity" as const,
        title: "Bloquear compradores con mala reputación",
        description:
          "Si el proveedor de identidad del agente nos dice que su confianza es muy baja, no le dejo comprar.",
      },
      "R007.cross-merchant-abuse-signal": {
        category: "identity" as const,
        title: "Agente que ya ha hecho daño en otras tiendas",
        description:
          "Si el asistente ha tenido problemas serios en otras tiendas de Trusteed, lo bloqueamos aquí también.",
      },
      "R008.scope-escalation-detection": {
        category: "identity" as const,
        title: "El agente pide más permisos de los autorizados",
        description:
          "Si el asistente intenta acceder a zonas de tu tienda para las que no tiene permiso, lo paramos.",
      },
      "R009.agent-verification-required": {
        category: "behavior" as const,
        title: "Verificación de agente obligatoria",
        description:
          "Para ciertas operaciones, el asistente debe demostrar su identidad antes de continuar.",
      },
      "R010.new-agent-probation": {
        category: "behavior" as const,
        title: "Agente sin historial en tu tienda",
        description:
          "Si este asistente tiene menos pedidos completados en tu tienda que el mínimo que fijes, no le dejamos comprar.",
      },
      "R011.repeat-failed-checkout": {
        category: "behavior" as const,
        title: "Detectar compras sospechosamente rápidas",
        description:
          "Si el agente falla varias veces seguidas en el pago en pocos minutos, lo pausamos.",
      },
      "R012.high-risk-category": {
        category: "behavior" as const,
        title: "Categoría de producto de riesgo alto",
        description:
          "Si el carrito incluye una de las categorías de riesgo que marques (tarjetas regalo, alcohol, tabaco…), el pedido se bloquea.",
      },
      "R013.return-policy-guard": {
        category: "behavior" as const,
        title: "El agente no acepta tu política de devoluciones",
        description:
          "Si el asistente no ha aceptado las condiciones de devolución de tu tienda, el pedido se para.",
      },
      "R014.delivery-risk-guard": {
        category: "behavior" as const,
        title: "País de envío de riesgo alto",
        description:
          "Si el país de envío está en tu lista de países de riesgo (si no pones ninguna, se usa una por defecto: KP, IR, SY, CU), o el agente supera el máximo de cancelaciones tras el envío en el periodo (3 en 90 días por defecto), el pedido se bloquea. Por defecto sólo en compras de agentes; puedes extenderla a las compras de personas.",
      },
      "R015.price-change-guard": {
        category: "transaction" as const,
        title: "El precio cambió mucho durante el proceso",
        description:
          "Si el precio de un artículo sube o baja más de un % configurado entre que se pone en el carrito y se paga, lo paramos.",
      },
      "R016.stock-confidence-guard": {
        category: "transaction" as const,
        title: "Stock insuficiente para el agente",
        description:
          "Si el producto con menos stock del carrito está por debajo del mínimo que fijes, se bloquea el pedido del agente.",
      },
      "R017.coupon-discount-anomaly": {
        category: "transaction" as const,
        title: "Detectar búsqueda repetida de descuentos",
        description:
          "Si el agente prueba muchos cupones de descuento de forma anormal, lo marcamos como sospechoso.",
      },
      "R018.cart-composition-guard": {
        category: "transaction" as const,
        title: "Detectar pedidos grandes o inusuales",
        description:
          "Si el carrito supera los límites que fijes (múltiplo del pedido medio, artículos por pedido o unidades por producto), el pedido se bloquea. Por defecto sólo en compras de agentes; puedes extenderla a las compras de personas.",
      },
      "R019.country-jurisdiction": {
        category: "transaction" as const,
        title: "País no permitido en tu tienda",
        description:
          "Si el comprador intenta facturar desde un país fuera de tu lista de países autorizados, el pedido se cancela. Por defecto sólo en compras de agentes; puedes extenderla a las compras de personas.",
      },
      "R020.business-hours": {
        category: "transaction" as const,
        title: "Compras solo en horario comercial",
        description:
          "Si configuras un horario de atención, no se podrán completar pedidos fuera de ese horario. Por defecto sólo afecta a las compras de agentes; si activas la opción para compradores humanos, también a las compras normales de tu tienda.",
      },
      "R021.first-purchase-with-merchant": {
        category: "postsale" as const,
        title: "Primera compra del agente en tu tienda",
        description:
          "Si el agente tiene menos pedidos completados en tu tienda que el mínimo que fijes (1 por defecto: su primera compra se bloquea), no le dejamos comprar, aunque sea conocido en otras tiendas.",
      },
      "R022.payment-rail-restriction": {
        category: "postsale" as const,
        title: "Método de pago no permitido",
        description:
          "Si el agente intenta pagar con BNPL, Klarna u otro método que tú no aceptas para agentes, lo paramos.",
      },
      "R023.refund-abuse-guard": {
        category: "postsale" as const,
        title: "Vigilar devoluciones excesivas",
        description:
          "Si la proporción de reembolsos del asistente supera el máximo que fijes (ventana de 90 días por defecto), no le dejamos comprar.",
      },
      "R024.dispute-history-guard": {
        category: "postsale" as const,
        title: "Bloquear si tiene disputas recientes",
        description:
          "Si el asistente tiene más disputas que el máximo que fijes en el periodo (30 días por defecto), no le dejamos comprar.",
      },
      "R025.sensitive-delivery-address": {
        category: "postsale" as const,
        title: "Dirección de envío sospechosa",
        description:
          "Si el paquete va a un apartado de correos o a un almacén de reenvío, el pedido se bloquea. Por defecto sólo en compras de agentes; puedes extenderla a las compras de personas.",
      },
      "R026.subscription-autorenew-guard": {
        category: "postsale" as const,
        title: "Suscripción sin consentimiento de renovación",
        description:
          "Si el agente quiere activar una suscripción y el cliente no ha dado el OK explícito a la renovación, lo paramos.",
      },
      "R027.gift-card-stored-value": {
        category: "postsale" as const,
        title: "Compra de tarjetas regalo",
        description:
          "Puedes limitar o bloquear la compra de tarjetas regalo o productos de valor almacenado. Por defecto sólo en compras de agentes; puedes extenderla a las compras de personas.",
      },
      "R028.b2b-po-guard": {
        category: "postsale" as const,
        title: "Pedido B2B sin orden de compra",
        description:
          "Si el pedido es empresarial y no incluye un número de orden de compra válido, lo paramos.",
      },
      "R035.max-order-value": {
        category: "transaction" as const,
        title: "Limitar el importe total del pedido",
        description:
          "Bloquea los pedidos de agentes cuyo total, impuestos y envío incluidos, supere el límite que fijes. Un tope financiero del comercio.",
      },
      "R036.max-line-item-value": {
        category: "transaction" as const,
        title: "Limitar el importe por línea",
        description:
          "Bloquea cualquier línea del carrito que supere el importe que fijes.",
      },
      "R038.max-items-per-order": {
        category: "transaction" as const,
        title: "Limitar el número de artículos por pedido",
        description:
          "Bloquea los pedidos de agentes con más artículos de los que permitas. Control anti-acaparamiento.",
      },
      "R039.max-quantity-per-sku": {
        category: "transaction" as const,
        title: "Limitar la cantidad por producto",
        description:
          "Bloquea comprar más unidades del mismo SKU de las que permitas.",
      },
      "R034.sku-blocklist": {
        category: "transaction" as const,
        title: "Bloquear productos concretos (SKU) para agentes",
        description:
          "Impide que los agentes compren los productos exactos que indiques por SKU.",
      },
      "R032.category-blocklist": {
        category: "transaction" as const,
        title: "Bloquear categorías concretas para agentes",
        description:
          "Impide que los agentes compren productos de las categorías que elijas (p. ej. bienes restringidos o de riesgo alto).",
      },
      "R048.no-digital-goods-for-agents": {
        category: "transaction" as const,
        title: "Bloquear bienes digitales para agentes",
        description:
          "Impide que los agentes compren tarjetas regalo y otros productos digitales o de valor almacenado.",
      },
      "R070.buyer-intent-required": {
        category: "transaction" as const,
        title: "El agente debe decir qué pidió el comprador",
        description:
          "Para las compras de agentes que llegan sin decir qué pidió el comprador. Puedes pedir que te llegue a ti para aprobarla (opción por defecto) o bloquearla, si quieres solo a partir de un importe. Con «bloquear», el agente tiene que volver diciendo qué pidió el comprador antes de pagar; si quieres revisarlo tú, elige «pedir mi aprobación». Lo que declara el agente no prueba lo que dijo el comprador: la confirmación que cuenta es la del propio comprador con su passkey. Se comprueba justo antes del cobro, en las compras que los agentes hacen con Trusteed. «Registrar» no cambia ninguna compra: te enseña lo que la regla habría hecho.",
      },
      "R071.buyer-intent-mismatch": {
        category: "transaction" as const,
        title: "La compra no coincide con lo pedido",
        description:
          "Para las compras de agentes que no coinciden con lo que el agente dijo que pidió el comprador: otro artículo, otra talla, color o cantidad, o algo que nadie pidió. Puedes bloquearlas o exigir que el comprador las apruebe con su passkey. Tu aprobación no vale en lugar de la suya: aquí decide el comprador. Si la compra llega sin decir qué se pidió, se ocupa la regla «El agente debe decir qué pidió el comprador». Lo que declara el agente no prueba lo que dijo el comprador. Se comprueba justo antes del cobro, en las compras que los agentes hacen con Trusteed. «Registrar» no cambia ninguna compra: te enseña lo que la regla habría hecho.",
      },
      "R063.approved-state-drift": {
        category: "transaction" as const,
        title: "Cambio de precio entre la aprobación y el cobro",
        description:
          "Si el precio o el stock cambian entre que el agente enseña el total y cobra, decides cuánto se tolera. Por encima, el agente tiene que volver a confirmar o se bloquea. Se aplica en las compras que pasan por el checkout de Trusteed con vista previa del total, cuando Trusteed tiene activada esta comprobación.",
      },
      "R065.currency-allowlist": {
        category: "transaction" as const,
        title: "Aceptar sólo ciertas monedas",
        description:
          "Tus límites de importe están en la moneda de tu tienda. Si un agente paga en otra, lo paramos para que un tope no signifique otra cosa.",
      },
      "R066.watchlist-step-up": {
        category: "postsale" as const,
        title: "Revisar compras de agentes vigilados",
        description:
          "Si un agente está en la lista de vigilancia de la plataforma o has suspendido su clave, sus compras esperan tu aprobación. La lista de vigilancia sólo actúa si el despliegue la tiene activada; la clave suspendida solo se aplica cuando el agente compra por el checkout de Trusteed.",
      },
      "R067.estimated-shipping-in-total": {
        category: "transaction" as const,
        title: "Revisar pedidos con envío estimado",
        description:
          "Si el total que paga el agente incluye un envío que es sólo una estimación, el pedido espera tu aprobación. Hoy casi todo el envío en el checkout de Trusteed es estimado: sin importe mínimo se revisa casi todo pedido con envío.",
      },
      "R043.agent-checkout-approval-required": {
        category: "postsale" as const,
        title: "Requerir tu aprobación para checkouts de agente",
        description:
          "Las compras de agentes quedan en espera de tu aprobación manual antes de completarse. Añade una validación humana.",
      },
      "R029.merchant-preset": {
        category: "general" as const,
        title: "Perfil de seguridad de tu tienda",
        description:
          "Elige entre 'abierto', 'equilibrado', 'estricto' o 'regulado' para aplicar un conjunto de reglas predefinido.",
      },
      "R030.simple-controls": {
        category: "general" as const,
        title: "Controles básicos: importe máximo y países",
        description:
          "Fija un importe máximo por pedido, impuestos y envío incluidos, y una lista de países permitidos. Rápido de configurar. Se aplica a todas las compras, también a las normales de personas.",
      },
    },
  },

  agentReadiness: {
    title: "¿Pueden comprar aquí los agentes de IA?",
    subtitle:
      "Tres miradas distintas y separadas. No las juntamos en una nota: cada una la da quien la puede dar.",
    windowLabel: "Periodo",
    windows: {
      "24h": "Últimas 24 horas",
      "7d": "Última semana",
      "30d": "Último mes",
    },
    columnsTitle: "Las tres miradas",
    loading: "Cargando…",
    error:
      "No hemos podido cargar los datos. Vuelve a intentarlo en un momento.",
    notBuiltYet: "Todavía no disponible",
    generatedAt: "Datos de {fecha}",
    // la API no pudo leer el bloque. No es «nunca comprobado».
    unreadBlock: {
      title: "No hemos podido leer esta sección ahora mismo.",
      hint: "El fallo es nuestro, no de tu tienda: no significa que no se haya comprobado, sino que ahora no podemos enseñártelo. Vuelve a mirar en unos minutos.",
    },
    external: {
      title: "Lo que dicen otros",
      // «o Google» se retiró: no hay cliente de PageSpeed (T302), y el texto
      // prometía una fuente que no existe. Y «su valoración tal cual» dejó de
      // ser cierto para isagentready.com, que sólo publica una nota: de ése
      // enseñamos sus hallazgos, no la nota.
      hint: "Análisis de herramientas independientes como Cloudflare o isagentready.com. Enseñamos lo que publican, con su fecha y un enlace a la fuente, sin convertirlo en una nota nuestra. Si un proveedor sólo publica una nota, enseñamos sus hallazgos y no la nota.",
      // «No consultado» NO es «no construido»: el código existe, lo que no ha
      // pasado es la consulta.
      notQueried: "No lo hemos consultado todavía.",
      // Sin «se piden una vez al día» a secas: con el análisis externo
      // apagado no se piden nunca, y la frase prometía una consulta que no
      // iba a llegar.
      notQueriedHint:
        "Cuando el análisis externo está activo se pide una vez al día. Si acabas de conectar la tienda, aún no le ha tocado.",
      scannedAt: "Escaneado el {fecha}.",
      // Si el proveedor no publica resumen, no se le fabrica uno.
      noHeadline: "El proveedor no publicó un resumen; míralo en la fuente.",
      viewSource: "Ver el informe completo",
      scanners: {
        // Sólo los proveedores que EXISTEN. Había una entrada
        // `psi: "Google · PageSpeed Insights"` sin cliente detrás: no la
        // veía nadie —ningún escaneo puede traer ese `scannerId`— pero una
        // etiqueta preparada se lee como capacidad y acabó citada como tal
        // en la copia pública. Cuando exista el cliente (T302) se vuelve a
        // añadir; hasta entonces, un id desconocido cae a su propio nombre
        // por el respaldo `?? e.scannerId`.
        "cloudflare-agent-readiness": "Cloudflare · Agent Readiness",
        // Salía con su id crudo: el mapa sólo conocía a Cloudflare.
        isagentready: "isagentready.com",
      },
      // los hallazgos de un proveedor que sólo publica nota. Son SUYOS:
      // nombre, estado y recomendación tal cual, en su idioma.
      findingsTitle: "Lo que ha encontrado (tal cual lo publica)",
      noFindings:
        "El proveedor no publicó hallazgos en este análisis. Míralos en su informe.",
      // Se enseñan los dos aunque no coincidan. La contradicción informa; que
      // decidiéramos nosotros quién gana, no.
      disagreementHint:
        "Si dos análisis no coinciden, verás los dos. Miden cosas distintas y no los mezclamos en una nota.",
    },
    claims: {
      title: "Lo que tu tienda afirma",
      hint: "Cada cosa que prometes a un agente, con el respaldo que tiene hoy. Lo que no hemos podido comprobar lo decimos: no cuenta como aprobado.",
      neverRun: "Todavía no hemos comprobado ninguna de tus afirmaciones.",
      neverRunHint:
        "Esta comprobación se hace una vez al día. Si acabas de conectar la tienda, aún no le ha tocado.",
      lastRunAt: "Última comprobación: {fecha}",
      youPromise: "Prometes",
      // Los cuatro estados que NO son un aprobado, y que dicen cosas
      // distintas. El primero habla de NOSOTROS; los otros tres, de la tienda.
      stateNeverChecked:
        "Todavía no lo hemos mirado. No sabemos si lo declaras ni si lo cumples.",
      stateInsufficient:
        "Aún no hay pedidos suficientes para comprobarlo. Sigue vendiendo y te lo medimos.",
      stateUnverifiable:
        "No hay ninguna señal con la que podamos comprobar esto, ni la habrá con lo que tu plataforma nos envía.",
      stateNotDeclared: "No lo declaras en ningún sitio.",
      stateDeclared: "Lo dices tú. Nadie lo ha comprobado.",
      stateCorroborated: "Tu plataforma dice lo mismo.",
      stateObserved: "Comprobado contra tus pedidos reales.",
      // un estado que la API ya emite y esta versión del panel aún no.
      stateUnknown:
        "Esta versión del panel no reconoce este estado. Actualiza el plugin para verlo.",
      // A5 — los vencidos sin enviar ya cuentan en la tasa. «No se contaron»
      // NO es «ninguno»: confundirlos es el verde falso que A5 vino a quitar.
      // Contra qué promesa se juzgó (decisión del usuario, 2026-09-26): la
      // fila dice que incumple y el comerciante tiene derecho a saber contra
      // qué, para corregirla o discutirla. Si no lo sabemos, se dice.
      basisAtOrder:
        "Comparado con el plazo que prometías cuando se hizo cada pedido.",
      basisCurrent:
        "Comparado con el plazo que declaras hoy, no con el que prometías cuando se hizo cada pedido: si lo has cambiado hace poco, eso afecta a todo el historial.",
      basisMixed:
        "Comparado en parte con el plazo que prometías en cada pedido y, donde no quedó guardado, con el que declaras hoy.",
      basisUnknown: "No sabemos contra qué plazo prometido se comparó.",
      overdueSome:
        "{n} pedidos vencidos y aún sin enviar: cuentan como incumplidos en la tasa.",
      overdueNone: "Ningún pedido vencido sin enviar en el periodo medido.",
      overdueNotMeasured:
        "Todavía no se han contado los pedidos vencidos sin enviar: la tasa sólo mira los que ya salieron.",
      // El sustituto se dice en la propia fila, no en una nota al pie.
      basisIngest:
        "Medido sobre el aviso de envío que nos llega, no sobre el reloj de tu plataforma.",
      basisUpstream: "Medido sobre las fechas que nos manda tu plataforma.",
      claimNames: {
        price: "Precio",
        stock: "Disponibilidad",
        shipping_eta: "Plazo de entrega",
        return_window: "Devoluciones",
        rating: "Valoraciones",
        review_count: "Número de reseñas",
        warranty: "Garantía",
      },
    },
    coherence: {
      title: "Lo que prometes frente a lo que haces",
      hint: "Comprobamos que lo que tu tienda anuncia se cumple de verdad: que el precio del catálogo sea el del cobro, que las herramientas que declaras respondan, que tus reglas de protección estén realmente activas.",
      // «Comprobándose ahora» y «comprobado y limpio» NO son lo mismo, y la
      // pantalla tiene que decir cuál de las dos es.
      //
      // Antes decía «aún no le ha tocado… se comprueba una vez al día», que
      // era falso en el único momento en que se lee: abrir el panel dispara el
      // barrido en segundo plano (la ruta llama a `requestCoherenceRun` cuando
      // no hay ejecución guardada). El comerciante se quedaba esperando a
      // mañana algo que ya estaba corriendo.
      checking: "Lo estamos comprobando ahora mismo.",
      checkingHint:
        "Tu visita ha puesto en marcha la comprobación; esta página se actualiza sola en cuanto termine. Después se repite una vez al día.",
      checkedAt: "Comprobado el {fecha}.",
      // 0.10 — esta tienda ha salido del barrido nocturno: lo que se ve es
      // la última comprobación y no se va a actualizar sola.
      outOfSweep:
        "Esta tienda ya no entra en la comprobación automática de cada noche: lo que ves es la última que se hizo y no se actualizará sola. Usa «Volver a comprobar» para verla al día.",
      // De dónde sale el veredicto de la fila. Sólo se pinta en las sondas que
      // SÍ se pudieron evaluar: un «coincide» medido con un sustituto es
      // evidencia más débil que uno medido directamente, y esa diferencia se
      // pierde si las dos filas se pintan igual.
      quality: {
        measured: "medido directamente",
        proxy: "medido con un sustituto",
        declared: "sólo declarado",
        unavailable: "sin señal",
      },
      clean: "No hemos encontrado nada que no cuadre.",
      incoherences: "{n} cosas no cuadran",
      // Esta línea existe para que un «0 problemas» no se lea como aprobado
      // cuando media lista no se pudo mirar.
      // Sólo las que siguen pendientes de algo (un ajuste, datos, un
      // reintento). Las que no aplican a la plataforma no están «pendientes»
      // de nada y van en su propia línea.
      notEvaluated: "{n} aún sin veredicto: abajo verás qué falta en cada una",
      notApplicableCount: "{n} no aplican a tu tienda",
      noText: "No hemos podido comprobarlo.",
      outcome: {
        incoherent: "No cuadra",
        coherent: "Correcto",
        // Sólo para ejecuciones guardadas sin categoría (API anterior). Lo
        // normal es que la insignia diga QUÉ falta: ver `pending`.
        not_evaluated: "Pendiente",
        // T3.4 — configurado así por el comercio: informativo, no es un fallo.
        merchant_decision: "Decisión tuya",
        // resultado que esta versión no sabe nombrar.
        unknown: "Estado no reconocido",
      },
      // La insignia de una fila sin veredicto dice qué la tiene parada, no un
      // «sin comprobar» genérico que se lee como avería de la tienda.
      pending: {
        needs_setup: "Falta un ajuste",
        awaiting_data: "Esperando datos",
        not_applicable: "No aplica",
        check_failed: "Reintentaremos",
      },
      unknownOutcomeHint:
        "Esta versión del panel no reconoce este resultado. Actualiza el plugin para ver qué significa.",
      total: "{n} comprobaciones en total",
      // Un «sin comprobar» mudo se lee como avería. Estas tres líneas dicen si
      // falta conectar la tienda, si falta historial, o si simplemente esta vez
      // no hubo datos con los que comparar.
      whyConnector:
        "Necesita tu tienda conectada: comparamos contra tu catálogo real, y sin credenciales no hay con qué comparar.",
      whyReadAccess:
        "La conexión de tu plugin o módulo nos envía el catálogo pero no nos deja leer la tienda en vivo. Añade credenciales de lectura de la API para activar esta comprobación.",
      whyNotApplicable:
        "Esto no se puede comprobar en tu plataforma con su conexión: no tienes nada que configurar.",
      whyCheckFailed:
        "Esta vez no hemos podido completar la comprobación. El fallo es nuestro, no de tu tienda: no tienes que hacer nada, y lo volvemos a intentar en la próxima pasada.",
      whyOrderHistory:
        "Necesita pedidos entregados: comparamos lo que prometes con lo que has cumplido, y eso no se puede sin historial.",
      // P2 — «no cuadra» sin fecha no distingue lo que se rompió anoche de lo
      // que lleva roto tres semanas, y eso decide a qué mirar primero.
      since: "desde el {fecha}",
      whyNoData:
        "Esta vez no había nada que comparar. No es un suspenso: simplemente no hubo datos.",
      // Las tres que faltaban para que esta SPA y la app de Shopify expliquen
      // lo mismo con la misma lógica (`whyNotCheckedKey`, merchant-contracts).
      whyTokenUnusable:
        "Nuestro acceso a tu tienda ha caducado. Vuelve a conectar la tienda y la comprobación correrá en la siguiente pasada diaria.",
      whyAwaitingData:
        "Aún no hay datos suficientes para comprobarlo. No tienes que tocar nada: se comprobará sola en cuanto los haya.",
      whyNeedsSetup:
        "Falta un ajuste para que esta comprobación pueda medir. Mira el grupo «Se desbloquean configurando algo».",
      // Lo declarado, al lado de lo que responde. La columna se llama «lo que
      // anuncias frente a lo que respondes» y hasta ahora sólo enseñaba la
      // segunda mitad: la premisa entera era invisible.
      declaredLabel: "Tú dices",
      observedLabel: "Tu tienda responde",
      // Averías NUESTRAS (C6, C9, C11, C13). Van aparte y no se cuentan como
      // incoherencias del comerciante: no puede tocarlas, y cobrárselas quita
      // credibilidad a las que sí son suyas.
      platformTitle: "Esto es cosa nuestra, no tuya",
      platformHint:
        "Son fallos de la plataforma Trusteed. No cuentan como problemas de tu tienda y no tienes que hacer nada: ya lo vemos nosotros.",
      platformLink: "Ver el estado de Trusteed →",
      // La cifra la da el servidor (`platformIncidentCount`), no un recuento aquí.
      platformCount: "{n} incidencias nuestras",
      // G7 — el cubo de «sin comprobar» partido por lo que lo desbloquea. Es la
      // mitad más grande de esta columna (nueve a trece sondas por tienda en
      // producción) y hasta ahora era una lista plana de grises: «no aplica»,
      // «te falta conectar» y «aún no hay pedidos» se leían igual, pidiendo
      // acciones opuestas. El orden pone delante lo único accionable.
      unevaluated: {
        needs_setup: "Se desbloquean configurando algo ({n})",
        needs_setupHint:
          "Dependen de un ajuste: conectar tu tienda, declarar un plazo de entrega, instalar la protección o renovar credenciales.",
        awaiting_data: "Esperando datos ({n})",
        awaiting_dataHint:
          "No hay nada que tocar. Se comprobarán solas en cuanto haya pedidos o compras de agentes suficientes.",
        not_applicable: "No aplican a tu tienda ({n})",
        not_applicableHint:
          "Tu plataforma no permite esta comprobación. No es un suspenso y no hay nada que puedas hacer.",
        check_failed: "No hemos podido comprobarlas ({n})",
        check_failedHint:
          "Se nos cayó la comprobación: es cosa nuestra, no de tu tienda. Volvemos a intentarlo en el próximo repaso.",
        // Ejecuciones guardadas cuya frase ya no está en el catálogo. Sin
        // categoría no se inventa ninguna: van juntas y sin clasificar.
        unclassified: "Pendientes ({n})",
      },
    },
    // Acción recomendada por categoría de sonda (`RemediationKind` en
    // `@agenticmcpstores/merchant-contracts`, compartido con la app de
    // Shopify — misma clasificación, destino de enlace propio de cada app).
    // Ni ficheros del monorepo ni rutas internas de Shopify: el comerciante
    // no puede tocar ninguno de los dos.
    remediation: {
      merchantRules: "Se corrige desde Mis Reglas, sin salir de este panel.",
      merchantRulesCta: "Abrir Mis Reglas →",
      verification:
        "Se corrige renovando tus credenciales desde el panel Trusteed.",
      verificationCta: "Abrir verificación →",
      storePolicy:
        "Se corrige desde la ficha de tu tienda en el panel Trusteed.",
      storePolicyCta: "Abrir tiendas →",
      merchantPlatform:
        "Se corrige directamente en tu tienda (no en Trusteed) — se actualizará solo en la próxima sincronización.",
      technical:
        "Esto es un ajuste técnico de la plataforma, no algo que puedas cambiar tú desde aquí. Nuestro equipo ya lo tiene identificado.",
    },
    // P1 — el botón que cierra el ciclo. Sin él, el comerciante arregla algo
    // y espera al barrido nocturno para saber si ha servido.
    recheck: {
      button: "Volver a comprobar",
      checking: "Comprobando…",
      checkingHint:
        "Estamos repasando tu tienda. Tarda unos segundos y el resultado aparece solo.",
      // El freno protege TU tienda: cada comprobación lanza 16 consultas
      // contra ella. Por eso se dice cuánto falta, en vez de dejar el botón
      // apagado sin explicación.
      tooSoon: "Espera {n} s para volver a comprobar.",
      failed:
        "No hemos podido lanzar la comprobación. Inténtalo de nuevo en un momento.",
    },
    // P2 — la otra mitad del bucle: sin esto el comerciante arregla algo y la
    // lista encoge en silencio, sin decirle que lo arregló él.
    changes: {
      title: "Qué ha cambiado",
      hint: "Los últimos cambios de estado de tu tienda, del más reciente al más antiguo.",
      // `{antes}`/`{ahora}` usan las mismas etiquetas que la lista de sondas.
      moved: "pasó de «{antes}» a «{ahora}»",
      // Primera vez que se mira: NO es «venía de estar bien».
      firstSeen: "lo miramos por primera vez: «{estado}»",
    },
    findings: {
      title: "Qué conviene arreglar",
      // NO promete dinero. Decía «ordenado por lo que está costando dinero o
      // ventas» apoyándose en el importe de carritos abandonados, que NADIE
      // emite: siempre 0, criterio inerte. El 2026-09-02 se retiró del
      // comparador tras verificar que no hay escritor en ningún paquete. Lo
      // que ordena es el impacto medido —intentos fallidos y agentes
      // afectados— y, sólo cuando no hay ninguno, la gravedad.
      hint: "Primero lo que hemos visto fallar de verdad; lo que no hemos podido medir va después, ordenado por gravedad.",
      none: "Nada que arreglar ahora mismo.",
      noneHint:
        "Con lo que hemos podido comprobar, no hay nada pendiente. Volveremos a mirar mañana.",
      // U6 — una lista vacía no es un aprobado cuando no se ha mirado nada, o
      // cuando se ha mirado una parte.
      neverChecked: "Aún no hemos comprobado tu tienda.",
      neverCheckedHint:
        "Tu visita ha puesto en marcha la comprobación. En cuanto termine verás aquí lo que conviene arreglar.",
      nothingEvaluated:
        "Todavía no hemos podido comprobar nada ({total} comprobaciones sin resultado).",
      nothingEvaluatedHint:
        "Una lista vacía aquí no significa que todo esté bien: mira arriba por qué no se pudieron hacer.",
      partial:
        "Nada que arreglar en lo que pudimos comprobar: {evaluated} de {total} comprobaciones.",
      partialHint:
        "Las demás no se pudieron hacer; mira arriba por qué. Volveremos a mirar mañana.",
      whatTitle: "Qué pasa",
      howTitle: "Qué hacer",
      owner: "Lo lleva",
      effort: "Trabajo",
      risk: "Riesgo",
      failedCalls: "{n} intentos fallaron",
      agentsAffected: "{n} agentes afectados",
      owners: {
        business: "Negocio",
        marketing: "Marketing",
        frontend: "Web",
        backend: "Técnico",
        security: "Seguridad",
        unknown: "Sin asignar",
      },
      levels: { low: "Poco", medium: "Medio", high: "Mucho", unknown: "—" },
      // La gravedad viajaba en el contrato desde el primer día y no se pintaba
      // en ninguna parte de este panel: dos hallazgos con impacto medido igual
      // se leían idénticos siendo uno crítico y el otro menor.
      severity: "Gravedad",
      severities: {
        critical: "Crítica",
        high: "Alta",
        medium: "Media",
        low: "Baja",
        unknown: "sin clasificar",
      },
      // sugerencia de regla en observación para un hallazgo.
      // El texto de «qué hace la regla» lo compone la API (ya en el idioma
      // del panel); aquí sólo van el botón y los desenlaces de activarla.
      suggestion: {
        activateButton: "Activar en observación",
        activating: "Activando…",
        activatedMsg:
          "Activada en observación. Podrás verla y ajustarla en «Mis reglas».",
        unreadable:
          "No hemos podido comprobar si hay una sugerencia para este hallazgo.",
        errorNotSuggestible: "Esta sugerencia ya no está disponible.",
        errorInvalidParams:
          "No hemos podido preparar esta sugerencia. Vuelve a intentarlo más tarde.",
        errorAlreadyActive: "Esta regla ya está activa en tu tienda.",
        errorNoSignal:
          "Esta regla no puede funcionar en tu tienda ahora mismo: necesita datos que tu tienda no envía.",
        errorApplyRejected: "No hemos podido activarla. Vuelve a intentarlo.",
        errorChangedMeanwhile:
          "La regla cambió mientras tanto; vuelve a revisar cómo está ahora y decide de nuevo.",
        errorReadFailed:
          "No hemos podido leer las reglas ahora. Prueba más tarde.",
        errorGeneric: "No hemos podido activarla. Vuelve a intentarlo.",
      },
    },
    observed: {
      title: "Lo que hemos visto",
      agentsTitle: "Agentes que han pasado por tu tienda",
      identifiersOne: "1 identificador de agente distinto",
      identifiersMany: "{n} identificadores de agente distintos",
      verifiedOne: "1 verificado",
      verifiedMany: "{n} verificados",
      toolsTitle: "Qué han intentado hacer",
      agent: "Agente",
      provider: "De quién es",
      calls: "Veces",
      tool: "Acción",
      success: "Salió bien",
      p95: "Tardó (95%)",
      cost: "Coste aproximado",
      unknown: "Sin identificar",
      // Mismo aviso que ya enseñaba la app de Shopify.
      unverified: "sin verificar",
      notMeasured: "No medido",
      tokensApprox: "~{n} tokens",
      failureReasons: "Motivos de fallo",
      zeroResults: "Sin resultados",
      funnelTitle: "Dónde llegan las llamadas",
      funnelCallsNotVisitors:
        "Son LLAMADAS, no visitantes: hoy no podemos saber si dos llamadas vienen del mismo agente, así que no hay porcentaje de conversión entre etapas.",
      stageCalls: "{n} llamadas",
      stageFailed: "{n} fallidas",
      stages: {
        search: "Búsqueda",
        detail: "Ficha de producto",
        cart: "Carrito",
        checkout: "Intento de compra",
        unknown: "Otra etapa",
      },
      noAgents: "Ningún agente se ha identificado en este periodo.",
      noTraffic: "No hemos observado ningún agente en este periodo.",
      noTrafficHint:
        "Esto no significa que tu tienda esté mal: significa que no ha pasado nada por aquí que podamos contarte. En cuanto llegue el primer agente, lo verás.",
      deploymentHint: "Estos datos vienen del despliegue {id}.",
      webMcpBrowser:
        "Si tienes el bridge WebMCP instalado, sus herramientas se ejecutan en el navegador de tu visitante: solo su telemetría y las herramientas de red opcionales llegan a nuestros servidores. Lo que hace el agente dentro de tu tienda no se observa desde aquí. No es una avería, es el diseño.",
      webMcpNotApplicable:
        "Canal WebMCP: no aplica. Esta plataforma no tiene bridge WebMCP, así que no hay nada que medir (no es un cero).",
      // U4 — las tres clases de vacío piden acciones distintas y se pintaban
      // igual («no hemos observado nada»), que es falso cuando falló la lectura.
      readFailed: "No hemos podido leer el tráfico de este periodo.",
      readFailedHint:
        "El fallo es nuestro, no de tu tienda. No significa que no haya habido agentes: significa que ahora mismo no lo sabemos.",
      unknownEmpty: "No hay medición de tráfico para este periodo.",
      unknownEmptyHint:
        "Esta versión del panel no reconoce el motivo. Actualiza el plugin para verlo.",
      // B11 — un bloqueo previsto es la protección funcionando, no un fallo.
      deniedCalls: "{n} bloqueos previstos (no cuentan como fallo)",
      allDenied: "Todas fueron bloqueos previstos",
    },
  },
  seguridad: {
    title: "Seguridad de tu tienda",
    protectionSection: "¿Está protegida tu tienda?",
    errorChecking: "No se pudo comprobar la seguridad:",
    notActivatedTitle: "Protección aún no activada",
    notActivatedDesc:
      "Tu tienda todavía no tiene sello de confianza. Actívalo desde Inicio para que las compras de agentes por el checkout de Trusteed lleven recibo firmado.",
    protectionBadge: "Sí, todo en orden",
    protectionDesc:
      "Tu tienda tiene protección activa. Las compras de agentes que pasan por el checkout de Trusteed llevan recibo firmado, y si alguien altera ese recibo, se nota.",
    lastRenewal: "Última renovación: hace {{days}} días",
    graceKeysNotice:
      "Hay {{count}} protección anterior que sigue siendo válida para comprobar ventas pasadas. No necesitas hacer nada — desaparece sola en los próximos días.",
    activitySection: "¿Qué ha pasado en tu tienda?",
    activitySectionDesc:
      "Cada acceso de un agente de IA a tu tienda y cada cambio de seguridad de tu cuenta. Los pedidos están en «Mis ventas › Ventas IA».",
    chainOk:
      "✓ El registro es correcto — nadie ha tocado el historial de tu tienda.",
    chainBroken:
      "⚠ Algo no cuadra en el historial de tu tienda. Esto es raro. Por favor contacta con soporte cuanto antes.",
    errorLoadingActivity: "No se pudo cargar el historial:",
    activityEmpty: "Aún no hay actividad registrada.",
    activityEmptyDesc: "Cuando ocurra algo en tu tienda, aparecerá aquí.",
    tableLabel: "Historial de actividad",
    colWhen: "Cuándo",
    colFrom: "Desde dónde",
    colResult: "Resultado",
    colWhat: "Qué pasó",
    colBuyerType: "Tipo de comprador",
    buyerBot: "🤖 Agente",
    buyerHuman: "Sin agente identificado",
    viewMoreActivity: "Ver más actividad →",
  },

  // Herramientas MCP servidas — la contraparte, dentro del admin de la propia
  // tienda, del hallazgo C1 «tu tienda sirve menos herramientas de las que
  // anuncia el catálogo». El texto carga con casi todo el trabajo: sin él,
  // unas casillas sueltas harían pensar al comerciante que la lista corta la
  // eligió él.
  mcpTools: {
    section: "Herramientas que sirve tu tienda",
    sectionDesc:
      "El catálogo público de Trusteed anuncia una lista de herramientas a los agentes. Aquí eliges cuáles atiende tu tienda de verdad.",
    usingDefaultTitle: "Ahora mismo sirves el conjunto básico",
    usingDefaultBody:
      "No has guardado ninguna lista, así que tu tienda sirve el conjunto básico que trae la plataforma. Eso no lo elegiste tú: por eso el panel de preparación te lo señala.",
    ownListTitle: "Sirves tu propia lista",
    ownListBody:
      "Estas son las herramientas que guardaste. El panel de preparación ya no cuenta como fallo nuestro lo que dejes fuera.",
    counter: "{{served}} de {{total}} marcadas",
    bucketDiscovery: "Descubrimiento",
    bucketDiscoveryHint: "Lo que un agente puede mirar sin identificarse.",
    bucketCustomer: "Cliente",
    bucketCustomerHint:
      "Pedidos, devoluciones y envíos de un comprador identificado.",
    bucketCheckout: "Compra",
    bucketCheckoutHint: "Carrito, pago y mandatos. Exigen identidad de agente.",
    needsStoreFlagShort: "no basta con marcarla",
    needsStoreFlag:
      "Con esta no basta con marcarla: además exige que tu tienda tenga activada la opción «{{flag}}».",
    save: "Guardar lista",
    saving: "Guardando…",
    saved: "Guardado. Tu tienda sirve ahora la lista que has marcado.",
    saveWarning:
      "En cuanto guardes, esta lista pasará a contar como decisión tuya: el panel de preparación dejará de avisarte de lo que quede fuera.",
    saveError: "No se pudo guardar la lista:",
    unsupportedApi:
      "Tu conexión con Trusteed todavía no publica esta pantalla. Actualiza el plugin o vuelve a intentarlo más tarde.",
  },

  settings: {
    title: "Ajustes",
    failureModeSection: "Modo de fallo del sistema de enforcement",
    failureModeSectionDesc:
      "Controla el comportamiento cuando la API de Trusteed no está disponible. Las reglas de nivel 1 (R001, R007) siempre se aplican sin conexión.",
    failureModeWpDesc:
      "Qué pasa con las compras de agentes cuando Trusteed no responde.",
    failureModeWpPre:
      "En WooCommerce, qué pasa si Trusteed no responde se elige en ",
    failureModeWpLink: "WooCommerce → Trusteed",
    failureModeWpPost: " (Modo de fallo: Enforce / Observe).",
    configSaved: "Configuración guardada correctamente.",
    errorSavingConfig: "No se pudo guardar la configuración:",
    optionBalanced: "Equilibrado (recomendado)",
    optionBalancedHint:
      "Reglas críticas (R001, R007) siempre activas; reglas avanzadas permiten el pedido si hay problemas de red.",
    optionStrict: "Estricto",
    optionStrictHint:
      "Bloquea todos los pedidos si no se puede verificar al agente. Máxima protección.",
    optionPermissive: "Permisivo",
    optionPermissiveHint:
      "Solo registra incidencias. Los pedidos nunca se bloquean por problemas de red.",
    paymentSection: "¿Cómo quiero que me paguen los agentes de compra?",
    paymentSectionNotice:
      "Cuando un agente de compra hace un pedido, Trusteed intenta cobrar en el orden de abajo. Si el primero falla, prueba con el siguiente. Para cambiar este orden, contacta con soporte.",
    paymentErrorLoading: "No se pudo cargar la configuración:",
    paymentNoRails:
      "Aún no tienes ningún método de pago activo. Ve a Métodos de pago (menú Trusteed) para conectar Stripe, PayPal u otro proveedor.",
    paymentOrder: "Orden de cobro:",
    paymentRailEnabled: "✅ Activo",
    paymentRailDisabled: "❌ Desactivado",
    paymentRailMin: "Mínimo: {{amount}}",
    paymentRailMax: "Máximo: {{amount}}",
    paymentRailCurrencies: "Solo: {{currencies}}",
    paymentChangeNote:
      "Para cambiar el orden o activar/desactivar formas de pago, contacta con tu gestor de Trusteed.",
    railStripe: "Pago con tarjeta (Stripe)",
    railX402: "Pago en criptomoneda (x402, en pruebas, sin dinero real)",
    railAcp: "Pago ACP (en pruebas, sin dinero real)",
    railPaypal: "PayPal",
    railEidas: "eIDAS",
  },

  merchantCenter: {
    title: "Merchant Center",
    showingStore: "Mostrando datos de tienda #{{id}}",
    tabsAriaLabel: "Merchant Center tabs",
    tabOrders: "Pedidos",
    tabPayments: "Pagos",
    tabAgents: "Agentes",
    tabCheckout: "Checkout",
    tabCertNlweb: "Certificación & NLWeb",
    loading: "Cargando...",
  },

  // Fila del registro de auditoría (src/lib/auditEntry.ts).
  auditEntry: {
    outcomeSuccess: "Aceptado",
    outcomeRejected: "Rechazado",
    outcomeNoCredentials: "Consulta pública",
    outcomeTokenRefresh: "Sesión renovada",
    outcomeConsentWithdrawn: "Consentimiento retirado",
    eventPublicBrowse: "Un agente consultó tu tienda sin identificarse",
    eventCheckout: "Paso de compra de un agente",
    eventDiscovery: "Un agente exploró el catálogo",
    eventCustomer: "Un agente consultó un pedido de cliente",
    eventAgentConnected: "Un agente se conectó",
    eventToolsList: "Un agente consultó qué puede hacer en tu tienda",
    eventPing: "Un agente comprobó la conexión",
    toolCloseAttempt: "Intentar cerrar la compra",
    eventEmbedKeyRotated: "Se renovó la clave de conexión del panel",
    eventEsignWithdrawn: "Se retiró el consentimiento de firma electrónica",
    eventEsignTermsUpdated:
      "Se actualizaron las condiciones de firma electrónica",
    eventReceiptPolicyChanged: "Cambió la política de recibos",
    eventGdprErasure: "Se borraron datos de un cliente (RGPD)",
    eventDashboardLookup: "Consulta desde el panel de Trusteed",
    eventOther: "Otro evento de la cuenta",
    agentAnonymous: "Anónimo",
    failNoValidCredentials: "sin credencial válida",
    sourceShopify: "Desde Shopify",
    sourceWp: "Desde WordPress",
    sourcePortal: "Desde el portal",
    sourceApi: "Sistema automático",
    sourceMcp: "Agente de IA",
    sourceWebhook: "Notificación automática",
  },

  trustAuditLog: {
    bookDescription:
      "📋 El registro de accesos de tu tienda: cada vez que un agente de IA se conecta (se identifique o sólo mire el catálogo) y cada cambio de seguridad de tu cuenta. «Consulta pública» es un agente mirando tu tienda sin identificarse: es normal y no compra nada. «Rechazado» es alguien que intentó hacer algo sin credencial válida y se le paró. Los pedidos y sus recibos están en «Ventas IA».",
    integrityVerified: "Integridad verificada",
    integrityError: "Error de integridad en la cadena de auditoría",
    filterAgentId: "ID del agente",
    filterAgentIdAria: "Filtrar por ID del agente",
    filterSource: "Todas las fuentes",
    filterSourceAria: "Filtrar por fuente",
    filterDateFrom: "Fecha desde",
    filterDateTo: "Fecha hasta",
    errorLoading: "No se pudo cargar el audit log:",
    tableLabel: "Audit log de Trust",
    colDate: "Fecha",
    colSource: "Origen",
    colTool: "Qué pasó",
    colOutcome: "Resultado",
    colAgentId: "Agente",
    noEntries: "Sin entradas de audit para los filtros seleccionados.",
    loadMore: "Cargar mas",
  },

  trustKeys: {
    description:
      '🔑 Las llaves de tu tienda. Estas claves son las "firmas" que el sistema pone a los comprobantes de Trusteed para que no se pueda manipular sin que se detecte. Esta pantalla solo las muestra: aquí no hay un botón para cambiarlas.',
    ariaLoading: "Cargando claves",
    errorLoading: "No se pudo cargar el estado de claves:",
    notActivatedTitle: "Aún sin sello de confianza",
    notActivatedDesc:
      "Tu tienda todavía no ha generado su clave de firma. Activa tu protección desde Inicio; cuando esté activa, los detalles de la clave aparecerán aquí.",
    overdueWarning:
      "Recomendamos renovar la clave — llevan {{days}} días sin renovarse.",
    activeKeyTitle: "Sello de confianza activo",
    fieldIdentifier: "Identificador",
    fieldLastRenewal: "Última renovación",
    fieldDaysActive: "Días activo",
    fieldDaysActiveSuffix: "días",
    retiredKeysTitle: "Sellos anteriores (aún válidos)",
    retiredKeysAriaLabel: "Sellos anteriores aún válidos",
    retiredColIdentifier: "Identificador",
  },

  trustReceiptDetail: {
    ariaLabel: "Detalle del Trust Receipt",
    title: "Detalle del recibo",
    closeAriaLabel: "Cerrar panel",
    fieldReceiptId: "ID de recibo",
    fieldBucket: "Categoría",
    fieldTool: "Herramienta",
    fieldAgentId: "ID de agente",
    fieldSigningKey: "Clave de firma (kid)",
    fieldInputHash: "Hash de entrada",
    fieldOutputHash: "Hash de salida",
    fieldDate: "Fecha",
    showJws: "Ver JWS completo",
    hideJws: "Ocultar JWS completo",
    copyJwksUrl: "Copiar URL JWKS",
    copied: "¡Copiado!",
    closeBtn: "Cerrar",
    downloadBundle: "Descargar comprobante (ZIP)",
    downloading: "Preparando…",
    downloadHint:
      "Registro verificable del contexto firmado de la operación — no prueba la identidad del agente ni es, por sí solo, evidencia de disputa para tu banco o proveedor de pagos.",
    downloadErrorInvalid: "No se reconoce este comprobante.",
    downloadErrorLegacy: "Este comprobante no es exportable de forma offline.",
    downloadErrorGeneric: "No se pudo descargar el comprobante.",
  },

  trustReceiptsList: {
    colClient: "Cliente",
    colOutcome: "Resultado",
    outcomeSuccess: "Correcto",
    outcomeFailure: "Fallido",
    outcomeUnknown: "—",
    activitySummary: "Otra actividad de agentes (sin venta)",
    activityHint:
      "Pasos del recorrido de compra (carrito, envío, resumen, intentos de cierre…) que no han terminado en un pedido confirmado por tu tienda. No son ventas: se conservan como evidencia del recorrido.",
    // Recibos de cierre (complete_checkout y equivalentes). Sólo es venta si
    // la plataforma confirmó un pedido.
    typeSale: "Venta",
    actionSaleCompleted: "Completó la compra",
    actionSentToPayment: "Envió al comprador a pagar",
    actionAttemptFailed: "Intentó cerrar la compra",
    outcomeOrderConfirmed: "Pedido confirmado",
    outcomeNoOrder: "Sin pedido",
    description:
      "🤖 Compras hechas por agentes de compras. Cuando un agente compra por el checkout de Trusteed con la protección activada, aquí queda el comprobante firmado — como un ticket de caja, pero para ventas automáticas. Haz clic en una fila para ver todos los detalles de esa venta.",
    merchantBenefits:
      "✅ ¿Para qué te sirve? Si un agente de compra dice que no hizo el pedido, este comprobante — a prueba de manipulación y verificable de forma independiente — es un respaldo sólido: puedes descargarlo y aportarlo a tu banco o abogado. Por sí solo no sustituye a la evidencia que te pidan en una disputa. Nosotros lo guardamos entre 5 y 10 años según la ley de tu país — sin que tengas que hacer nada.",
    merchantRegulation:
      "🏛️ Nivel técnico: tus comprobantes están diseñados siguiendo los estándares de firma electrónica de Europa (eIDAS), Estados Unidos (ESIGN) y Reino Unido (UK DIATF), con una firma digital de Trusteed y la hora de emisión; todavía sin sello de tiempo de un tercero independiente. Aún no son firma ni sello cualificados (eso requiere una autoridad certificadora en la lista de confianza de la UE): sirven como prueba de integridad verificable que puedes aportar como respaldo, no como evidencia de disputa lista para banco o tribunal. Lo guardamos entre 5 y 10 años según la ley de tu país, sin que hagas nada.",
    learnMore: "Conoce como funciona y para que sirve",
    filtersAria: "Filtros de comprobantes",
    filterSearch: "Buscar por ID de comprobante o de llamada",
    filterSearchAria: "Buscar comprobante",
    filterToolAria: "Filtrar por herramienta",
    filterToolTodas: "Todas las herramientas",
    filterOrder: "ID de venta (nº de pedido)",
    filterOrderAria: "Filtrar por ID de venta",
    filterProductAria: "Filtrar por producto",
    filterProductTodos: "Todos los productos",
    filterApply: "Aplicar filtro",
    filterDateOrder: "La fecha «desde» no puede ser posterior a «hasta».",
    colSale: "Pedido",
    colProduct: "Producto",
    filterBuyerId: "ID del comprador",
    filterBuyerIdAria: "Filtrar por ID del comprador",
    filterTypeTodos: "Todos los tipos",
    filterTypeDiscovery: "Búsqueda",
    filterTypeCustomer: "Consulta",
    filterTypeCheckout: "Pago",
    filterTypeAria: "Filtrar por tipo",
    filterDateFrom: "Fecha desde",
    filterDateTo: "Fecha hasta",
    errorLoading: "No se pudieron cargar las ventas:",
    tableLabel: "Lista de ventas a agentes de compra",
    colNumber: "Nº",
    colOperation: "Operación",
    colType: "Tipo",
    colBuyer: "Comprador",
    colDate: "Fecha",
    noEntries: "Sin ventas para los filtros seleccionados.",
    // Lista de actividad (kind=activity): no son ventas, no se nombran así.
    activityErrorLoading: "No se pudo cargar la actividad:",
    activityTableLabel: "Actividad intermedia de los agentes",
    activityNoEntries: "Sin actividad para los filtros seleccionados.",
    loadMore: "Cargar mas",
    bucketDiscovery: "Búsqueda",
    bucketCustomer: "Consulta",
    bucketCheckout: "Pago",
    // Acción pedida por el agente (el backend manda el id técnico de la
    // herramienta MCP). En infinitivo: es cierta salga bien o mal; el
    // resultado va en su columna. Las de cierre no están (`receiptDisplay.ts`).
    // Cobertura del registro: `lib/__tests__/receiptToolActions.test.ts`.
    toolActions: {
      search_tools: "Buscar herramientas disponibles",
      get_tool_details: "Consultar el detalle de una herramienta",
      get_site_map: "Consultar el mapa del sitio de Trusteed",
      get_page_content: "Leer una página de Trusteed",
      search_products: "Buscar productos",
      search_products_enriched: "Buscar productos con detalle",
      get_product_details: "Consultar un producto",
      compare_products: "Comparar productos",
      create_sandbox_key: "Pedir una credencial de pruebas",
      create_agent_credential: "Pedir una credencial de invitado",
      browse_categories: "Ver las categorías",
      nlweb_ask: "Preguntar a la tienda",
      search_docs: "Buscar en la documentación",
      get_merchant_profile: "Consultar el perfil de la tienda",
      ucp_get_catalog: "Consultar el catálogo (UCP)",
      onx_get_inventory: "Consultar existencias",
      explore_store: "Explorar la tienda",
      run_scenario: "Ejecutar un escenario de demostración",
      get_payment_methods: "Consultar los medios de pago",
      get_store_trust: "Consultar la confianza de la tienda",
      run_agent_ready_audit: "Lanzar una auditoría de preparación para agentes",
      get_agent_ready_audit:
        "Consultar el resultado de una auditoría de preparación para agentes",
      get_checkout_conditions: "Consultar las condiciones de compra vigentes",
      await_checkout_approval: "Esperar la aprobación del comprador",
      get_purchase_guide: "Consultar la guía de compra para agentes",
      onx_get_orders: "Consultar los pedidos del cliente",
      onx_get_returns: "Consultar devoluciones",
      onx_get_fulfillments: "Consultar los envíos de un pedido",
      onx_create_return: "Solicitar una devolución",
      onx_cancel_order: "Solicitar la cancelación de un pedido",
      enroll_payment_method: "Registrar un medio de pago",
      check_agent_consent: "Consultar el consentimiento del agente",
      create_cart: "Crear un carrito",
      update_cart: "Cambiar el carrito",
      cancel_checkout: "Cancelar la compra",
      attach_agent_identity: "Identificar al agente",
      verify_age_over_n: "Verificar la edad del comprador",
      verify_residence_country: "Verificar el país de residencia",
      verify_legal_person_authorization:
        "Verificar la autorización de una empresa",
      apply_discount: "Aplicar un descuento",
      get_shipping_rates: "Consultar gastos de envío",
      select_shipping_option: "Elegir el envío",
      preview_checkout: "Revisar el resumen de compra",
      create_payment_mandate: "Crear un mandato de pago",
      update_payment_mandate: "Modificar un mandato de pago",
      cancel_payment_mandate: "Cancelar un mandato de pago",
      process_agent_payment: "Cobrar con el pago del agente (Mastercard)",
      complete_visa_payment: "Completar un pago Visa",
      ucp_create_checkout: "Crear un checkout (UCP)",
      ucp_update_checkout: "Modificar el checkout (UCP)",
      ucp_add_items_to_checkout: "Añadir productos al checkout (UCP)",
      ucp_preview_checkout: "Revisar el checkout (UCP)",
      ucp_get_checkout: "Consultar el checkout (UCP)",
      ucp_cancel_checkout: "Cancelar el checkout (UCP)",
      get_checkout_state: "Consultar el estado de la compra",
      quote_checkout: "Pedir un presupuesto de la compra",
      get_trust_receipt: "Consultar un comprobante",
      verify_trust_receipt: "Verificar un comprobante",
      get_acp_orders: "Consultar pedidos (ACP)",
      browse_catalog_feed: "Recorrer el catálogo",
    } as Record<string, string>,
  },

  clientLabels: {
    chatgpt: "ChatGPT / OpenAI",
    claude: "Claude",
    gemini: "Gemini / Google",
    grok: "Grok / xAI",
    script: "Script o SDK",
    other: "Otro cliente",
    unknown: "Sin identificar",
    declared: "declarado",
    verified: "verificado",
    note: "El cliente se declara a sí mismo y puede no ser cierto; solo «verificado» está comprobado con su firma. ChatGPT, un GPT creado desde ChatGPT y Codex llegan igual.",
  },
  guestCheckout: {
    section: "Compras de invitado",
    intro:
      "Algunos agentes compran en tu tienda como invitados, con una credencial de 24 horas que no se puede bloquear uno a uno (cada vez piden otra). Aquí puedes cortarlas todas a la vez.",
    toggleLabel: "Permitir compras de invitado",
    active: "Activadas",
    inactive: "Desactivadas",
    onDesc:
      "Los agentes pueden conseguir una credencial de invitado y comprar con tu tienda.",
    offDesc:
      "Ningún agente puede conseguir una credencial de invitado en tu tienda. Las compras con otras identidades siguen sus reglas.",
    disable: "Desactivar compras de invitado",
    enable: "Activar compras de invitado",
    notAvailable:
      "Las compras de invitado no están habilitadas en tu tienda por la plataforma.",
    saveError: "No se pudo guardar el cambio.",
    agentsHeading: "Agentes de invitado (últimos 30 días)",
    agentsEmpty: "Ningún agente ha comprado como invitado todavía.",
    colAgent: "Credencial",
    colClient: "Cliente",
    colCalls: "Llamadas",
    colLast: "Última actividad",
    revoked: "Revocada",
    loadError: "No se pudo cargar los agentes de invitado.",
    clientTypesHeading: "Tipos de cliente",
    clientTypesIntro:
      "Bloquea un tipo entero de cliente de agentes para que no compre como invitado en tu tienda.",
    clientTypesHonesty:
      "El tipo lo declara el propio cliente (User-Agent), así que frena a quien no lo falsifica; no es una garantía.",
    clientTypesDisabled:
      "Activa las compras de invitado arriba para gestionar los tipos de cliente.",
    clientTypesBroadWarn:
      "Bloquear «Sin identificar» u «Otro cliente» puede bloquear a casi todos los agentes.",
    clientTypeBlock: "Bloquear",
    clientTypeBlocked: "Bloqueado",
    clientTypeCredOne: "{{count}} credencial",
    clientTypeCredMany: "{{count}} credenciales",
    clientTypeCallOne: "{{count}} llamada en 30 días",
    clientTypeCallMany: "{{count}} llamadas en 30 días",
    clientTypeDesc: {
      chatgpt: "ChatGPT, los GPT creados con ChatGPT y Codex.",
      claude: "Claude y sus aplicaciones.",
      gemini: "Gemini y los agentes de Google.",
      grok: "Grok y los agentes de xAI.",
      script: "curl, python-requests, axios y herramientas parecidas.",
      other: "Un cliente declarado que no reconocemos.",
      unknown: "No declara ningún cliente.",
    },
  },
  merchantAgentsPanel: {
    copyAgentId: "Copiar el identificador completo del agente",
    copiedAgentId: "Copiado",
    title: "Agentes",
    description:
      "Aquí ves los agentes de compra que ya han intentado comprar en tu tienda. Puedes bloquearlos, marcarlos para vigilar o volver a permitirles comprar.",
    errorLoading: "No se pudieron cargar los agentes:",
    countersCanBuy: "Pueden comprar",
    countersWatching: "Los vigilo",
    countersBanned: "Bloqueados",
    tableLabel: "Lista de agentes de compra",
    colWho: "Quién es",
    colStatus: "Estado",
    colReputation: "Reputación",
    colActivity: "Actividad",
    colActions: "Qué quiero hacer",
    emptyTitle: "Aún no tienes agentes de compra conectados",
    emptyDesc: "Cuando un agente quiera comprar en tu tienda, aparecerá aquí.",
    defaultAgentName: "Comprador automático",
    purchasesOne: "1 compra en 30 días",
    purchasesMany: "{{count}} compras en 30 días",
    purchasesNone: "Sin compras en 30 días",
    activityNone: "—",
    stateCanBuy: "Puede comprar",
    stateWatching: "Marcado para vigilar (puede comprar)",
    stateBanned: "Bloqueado",
    statePending: "Pendiente de revisar",
    noData: "Sin datos",
    trustVeryReliable: "Muy de fiar",
    trustAcceptable: "Aceptable — vigílalo",
    trustLow: "Poca confianza — ojo",
    revokeBtn: "🚫 Bloquear",
    probationBtn: "👁️ Vigilar — solo una marca para ti",
    probationHint:
      "Es una marca para ti: el agente sigue pudiendo comprar. Para frenarlo, usa Bloquear.",
    allowBtn: "✅ Permitir",
    closeNotification: "Cerrar notificación",
    toastRevoked: "Agente bloqueado",
    toastProbation: "Agente marcado para vigilar (sigue pudiendo comprar)",
    toastAllowed: "Agente permitido",
    toastError: "Error al actualizar agente",
    // Motivo de auditoría registrado para la acción (neutral de plataforma;
    // reemplaza el "… vía WP Admin" hardcodeado). {{action}} es el enum crudo.
    auditReason: "Cambiado desde el panel del comercio ({{action}})",
    guideTitle: "¿Cómo sé si un agente de compra es de fiar?",
    guide80: "80 - 100 puntos:",
    guide80Desc: "Muy de fiar. Lleva tiempo comprando sin problemas.",
    guide50: "50 - 79 puntos:",
    guide50Desc: "Aceptable pero vigílalo. Puede tener algún incidente menor.",
    guide0: "0 - 49 puntos:",
    guide0Desc:
      "Poca confianza. Trusteed te recomienda bloquearlo o ponerlo en vigilancia.",
    notifications: "Notificaciones",
  },

  // M4 (2026-12-06): identidad por credencial y bloqueo por agente. Bloque propio.
  merchantAgentsIdentity: {
    colCredential: "Credencial",
    colSignature: "Firma",
    colDeclared: "Se presenta como (declarado)",
    colBlocked: "Rechazos tuyos (30 días)",
    credentialApiKey: "Clave del agente",
    credentialOauth: "Cuenta conectada (OAuth)",
    sigVerified: "Verificada",
    sigVerifiedHint: "Comprobamos su firma.",
    sigUnverified: "Sin verificar",
    sigUnverifiedHint: "Trae firma, pero no la hemos podido comprobar.",
    sigSpoofed: "No válida",
    sigSpoofedHint: "La firma que presenta no es válida.",
    sigNone: "Sin firma",
    sigNoneHint: "No presenta firma.",
    sigNotMeasured: "No hemos podido comprobarlo",
    declaredHint:
      "Es lo que el agente dice de sí mismo; no lo podemos comprobar y no cambia si puede comprar.",
    declaredNone: "No indica nada",
    blockedMany: "{{count}} intentos rechazados",
    blockedOne: "1 intento rechazado",
    blockedNone: "Ninguno",
    notMeasured: "No medido",
    confirmBlock:
      "Este agente no podrá comprar en tu tienda con esta credencial. Los demás siguen igual. Puedes deshacerlo cuando quieras.",
    confirmBlockYes: "Sí, bloquear",
    confirmCancel: "Cancelar",
    actionUnavailable:
      "No pudimos actualizar el agente ahora mismo. No ha cambiado nada.",
    listUnavailable:
      "No pudimos cargar los agentes ahora mismo. No ha cambiado nada.",
    credentialRevoked: "Bloqueado por revocación de la credencial",
    limitsTitle: "Qué cubre y qué no",
    limitIdentity:
      "Si un agente cambia de identidad, aparece como uno nuevo. Cuando esté disponible, podrás quedarte solo con los agentes que permitas (Próximamente).",
    onlyAllowedLabel: "Solo los agentes que yo permita",
    comingSoon: "Próximamente",
    limitGuests:
      "Las compras de invitado no se pueden bloquear una a una: se permiten o no en bloque.",
    limitRails:
      "WebMCP y el pago en el navegador no tienen credencial de agente: en esos canales no se puede bloquear a un agente concreto.",
    blockedBasis:
      "Se bloquea la credencial con la que el agente entra, nunca lo que dice de sí mismo.",
  },

  merchantCertNlweb: {
    errorCert: "Error al cargar certificación.",
    errorNlweb: "Error al cargar estado NLWeb.",
    errorWebmcp: "Error al cargar estado WebMCP.",
    certTitle: "Certificación",
    nlwebTitle: "NLWeb",
    webmcpTitle: "WebMCP",
    nlwebStatus: "Estado",
    nlwebLastIndex: "Última indexación",
    nlwebProductsIndexed: "Productos indexados",
    nlwebReindex: "Re-indexar",
    nlwebReindexing: "Iniciando...",
    nlwebReindexSuccess: "Re-indexación iniciada",
    nlwebReindexError: "Error al iniciar re-indexación",
    webmcpStatus: "Estado",
    webmcpEnabled: "Habilitado",
    webmcpDisabled: "Deshabilitado",
    webmcpAdapter: "Adaptador detectado",
    webmcpLastConnection: "Última conexión",
    notifications: "Notificaciones",
    closeNotification: "Cerrar notificacion",
    // Etiquetas localizadas de estado de certificación (por enum).
    certStatusLabels: {
      active: "Activa",
      expiring_soon: "Caduca pronto",
      expired: "Caducada",
      pending: "Pendiente",
      not_applicable: "No aplica",
    } as Record<string, string>,
    // Etiquetas localizadas de estado de NLWeb (por enum).
    nlwebStatusLabels: {
      idle: "Inactivo",
      indexing: "Indexando",
      error: "Error",
      never_indexed: "Nunca indexado",
    } as Record<string, string>,
  },

  merchantCheckoutConfig: {
    description:
      "Configuración de los métodos de pago habilitados para agentes en checkout.",
    ariaLoading: "Cargando configuración",
    errorLoading: "No se pudo cargar la configuración:",
    railsAriaLabel: "Rails de checkout",
    enabled: "Habilitado",
    disabled: "Deshabilitado",
    noRails:
      "Aún no hay rails de pago configurados. Conecta un método de pago para habilitar el checkout para agentes.",
  },

  merchantOrders: {
    errorLoading: "No se pudieron cargar los pedidos:",
    tableLabel: "Lista de pedidos",
    colPlatform: "Plataforma",
    colOrderId: "ID de pedido",
    colStatus: "Estado",
    colTotal: "Total",
    colDate: "Fecha",
    noOrders: "No hay pedidos disponibles.",
    loadMore: "Cargar más",
  },

  merchantPaymentMethods: {
    description:
      "Conecta los métodos de cobro que aceptas de agentes de compra. Puedes activarlos, desactivarlos o desconectarlos en cualquier momento.",
    // Descripciones por rail (por id de método). Sustituyen al `description`
    // del catálogo de la API para que el texto siga el idioma del panel.
    methodDescriptions: {
      stripe:
        "Procesador de tarjetas global. Acepta Visa, Mastercard, Amex y métodos locales. Conéctalo con tu Secret Key.",
      x402: "Pagos en USDC sobre Base/Solana vía protocolo x402. En pruebas (sin dinero real).",
      acp: "Pagos delegados por agentes IA vía ACP (powered by Stripe). Para checkout iniciado por agente. En pruebas (sin dinero real).",
      paypal: "Acepta pagos con PayPal en tu propia cuenta.",
      visa_vic:
        "Acepta pagos con Visa mediante credenciales digitales verificadas. Próximamente disponible.",
      mastercard_mcap:
        "Acepta pagos con Mastercard mediante agentes IA. Próximamente disponible.",
      kyapay:
        "Verificación de identidad de agentes (Skyfire KYA). No es un medio de pago: el cobro con KYApay no está disponible.",
    } as Record<string, string>,
    methodNames: {
      kyapay: "KYApay (identidad de agente)",
    } as Record<string, string>,
    changeCredentialsBtn: "Cambiar credenciales",
    errorLoading: "No se pudieron cargar los métodos de pago:",
    sectionAvailable: "Disponibles ahora",
    sectionComingSoon: "Próximamente",
    noMethods: "No hay métodos de pago disponibles en este momento.",
    comingSoonLabel: "Disponible pronto",
    statusConnected: "Conectado",
    statusVerifying: "Verificando",
    statusError: "Error",
    statusDisabled: "Desactivado",
    statusAvailable: "Sin conectar",
    paypalClientId: "Client ID de tu app de PayPal",
    paypalSecret: "Secret de tu app de PayPal",
    connectApiKey: "Clave secreta de API",
    connectWallet: "Dirección de cartera",
    connectWalletBtn: "Conectar cartera",
    walletHint:
      "Tu cartera te pedirá firmar un mensaje para probar que es tuya. No se mueven fondos.",
    walletNoProvider:
      "No se encontró ninguna cartera en el navegador. Instala o desbloquea una extensión como MetaMask e inténtalo de nuevo.",
    walletUnsupportedChain:
      "Cambia tu cartera a Base (o a Base Sepolia para pruebas) e inténtalo de nuevo.",
    walletRejected: "Has rechazado la solicitud en tu cartera.",
    connectViaStripe: "Conectar con mi cuenta de Stripe",
    connectViaStripeHint:
      "ACP liquida a través de Stripe. Requiere tener Stripe conectado antes. No hace falta otra clave.",
    wooStripeSyncBtn: "Usar la cuenta Stripe de WooCommerce",
    wooStripeSyncHint:
      "Envía a Trusteed la clave de la pasarela Stripe de tu WooCommerce y la mantiene al día si la cambias. Trusteed sólo la usa para crear y consultar PaymentIntents.",
    wooStripeSyncFailed: "No se pudo conectar Stripe: ",
    wooStripeSyncConfirmAsk:
      "¿Seguro? Se enviará a Trusteed la clave restringida (rk_…) de la pasarela Stripe de tu WooCommerce y se mantendrá al día si la cambias. Trusteed solo la usa para crear y consultar PaymentIntents.",
    wooStripeSyncConfirmYes: "Sí, enviar la clave",
    wooStripeSyncCancel: "Cancelar",
    wooStripeStopBtn: "Dejar de compartir la clave",
    wooStripeStopAsk:
      "¿Seguro? Se apaga la sincronización en esta tienda: Trusteed deja de recibir cambios de tu clave de Stripe. La clave que Trusteed ya recibió sigue activa hasta que la revoques en el panel de Stripe.",
    wooStripeStopYes: "Sí, dejar de compartir",
    wooStripeStopFailed:
      "No se pudo dejar de compartir la clave. Inténtalo de nuevo.",
    wooStripeSecretKeyRejected:
      "Trusteed solo acepta claves restringidas (rk_…), con solo “PaymentIntents: Write”. Crea una en Stripe y pégala en el plugin de Stripe.",
    wooPaypalSyncBtn: "Usar la cuenta PayPal de WooCommerce",
    wooPaypalSyncHint:
      "Envía a Trusteed las credenciales que ya tiene WooCommerce PayPal Payments, las mantiene al día si las cambias y desconecta PayPal aquí si lo desconectas allí. Los pagos van a tu propia cuenta de PayPal.",
    wooPaypalSyncFailed: "No se pudo conectar PayPal: ",
    psPaypalSyncBtn: "Usar la cuenta PayPal de PrestaShop",
    psPaypalSyncHint:
      "Envía a Trusteed las credenciales que ya tiene el módulo PayPal de PrestaShop, las mantiene al día si las cambias y desconecta PayPal aquí si lo desconectas allí. Los pagos van a tu propia cuenta de PayPal.",
    connectBtn: "Conectar",
    connecting: "Conectando…",
    enableBtn: "✅ Activar",
    disableBtn: "Desactivar",
    deleteCredentialsBtn: "Borrar credenciales guardadas",
    deleteCredentialsAsk:
      "¿Seguro? Se borran las credenciales guardadas de este método y dejará de estar disponible para tus compradores. Puedes volver a conectarlo cuando quieras.",
    deleteCredentialsYes: "Sí, borrarlas",
    deleteCredentialsCancel: "Cancelar",
    stripeRestrictedKeyOnly:
      "Trusteed solo acepta claves restringidas (rk_…) con solo “PaymentIntents: Write”. Crea una en el panel de Stripe.",
    actionConnected: "Conectado",
    actionReconnected: "Reconectado",
    actionDisconnected: "Desconectado",
    actionEnabled: "Activado",
    actionDisabled: "Desactivado",
    actionError: "Error",
    verifiedAt: "Verificado: {{date}}",
    closeBtn: "Cerrar",
    notifications: "Notificaciones",
  },

  shopSwitcher: {
    superAdmin: "Super-admin",
    superAdminTitle: "Super-administrador — acceso a todas las tiendas",
    changeSrOnly: "Cambiar tienda",
    shopLabel: "Tienda #{{id}}",
  },

  operatorsInstallations: {
    title: "Agentes operadores",
    description:
      "Los agentes operadores actúan en esta tienda en tu nombre. Cada acción con privilegios la firma la clave de tu tienda y queda registrada en el Trust Center.",
    errorLoading: "No se pudieron cargar las instalaciones: ",
    errorUnknown: "Error desconocido",
    loadingAria: "Cargando instalaciones",
    tableLabel: "Instalaciones de agentes operadores",
    colVendorApp: "Proveedor / App",
    colVersion: "Versión",
    colModelHash: "Hash del modelo",
    colPlatform: "Plataforma",
    colStatus: "Estado",
    colInstalled: "Instalado",
    colLastAction: "Última acción",
    colReputation: "Reputación (V/A/I)",
    noInstallations:
      "No hay agentes operadores instalados. Ve al Trust Center para añadir uno.",
    justNow: "ahora mismo",
  },
  comprasPendientes: {
    title: "Compras pendientes de tu cliente",
    notConfirmedMany:
      "{{n}} compras no se hicieron porque el comprador no las confirmó a tiempo. No se cobró nada.",
    notConfirmedOne:
      "1 compra no se hizo porque el comprador no la confirmó a tiempo. No se cobró nada.",
    rejectedMany: "En {{n}} el comprador decidió no seguir.",
    rejectedOne: "En 1 el comprador decidió no seguir.",
    rateWithPct: "Confirmadas: {{a}} de {{p}} ({{pct}} %)",
    rateCounts: "Confirmadas: {{a}} de {{p}}",
    value: "Valor de las compras sin confirmar: {{x}}",
    withoutAmount: "Hay compras sin importe registrado que no se suman.",
    notApplicable: "Tu tienda no pide confirmación al comprador.",
    empty: "Ninguna compra ha quedado pendiente de confirmar en este periodo.",
    notMeasured: "No medido",
    notMeasuredWhy:
      "No hemos podido leer estos datos ahora mismo. No significa que no haya compras pendientes.",
    byAgent: "Por agente",
    unidentifiedClient: "Confirmación por correo o cliente sin identificar",
    notRecording: "Todavía no se registran estas confirmaciones en tu tienda.",
    byAgentMore: "y {{n}} agentes más",
    partialSince: "Datos parciales: se miden desde {{date}}.",
    truncated:
      "Cifras parciales: había más registros de los que se pueden mostrar.",
    byAgentRow:
      "{{agent}}: {{c}} confirmadas, {{nc}} sin confirmar, {{r}} rechazadas",
  },
  support: {
    buttonTitle: "Reportar un problema",
    modalTitle: "¿Algo no funciona?",
    description:
      "Cuéntanos qué pasó con tus propias palabras. Incluiremos automáticamente información técnica para que podamos ayudarte más rápido.",
    placeholder: "Ej: Al entrar en 'Mis ventas' la página se queda en blanco…",
    autoLogsNote:
      "Se adjuntarán automáticamente los últimos errores del panel (sin datos de clientes).",
    send: "Enviar",
    sending: "Enviando…",
    successTitle: "¡Ticket enviado!",
    ticketLabel: "Número de ticket:",
    successHint:
      "Recibirás respuesta en el correo asociado a tu cuenta. Normalmente respondemos en menos de 24 h.",
  },
} as const;

// Recursively widens all leaf string literals to `string` so other locales
// can satisfy this type without matching exact Spanish string literals.
type DeepStringify<T> = {
  [K in keyof T]: T[K] extends Record<string, unknown>
    ? DeepStringify<T[K]>
    : string;
};

export type Translations = DeepStringify<typeof es>;
