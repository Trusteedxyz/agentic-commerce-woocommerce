[English](README.md) | **Español** | [Français](README.fr.md) | [Deutsch](README.de.md)

# Trusteed Agentic Commerce para WooCommerce

Los agentes de IA son un tipo nuevo de comprador online. Con Trusteed, la red que conecta a negocios y agentes, pueden comprar en tu tienda con las condiciones que tú fijes.

- Define tus reglas de negocio: a quién dejas comprar, hasta qué importe, qué categorías no quieres ofrecer a los agentes, límites de precio, niveles de stock que te protejan de agentes fraudulentos, y más.
- Recibe recibos firmados. Cada compra que un agente hace por MCP a través de Trusteed genera un recibo firmado criptográficamente y verificable, en el que cualquier cambio posterior en su contenido se detecta, y que registra lo que el agente hizo realmente, un registro verificable del contexto firmado de la operación (no prueba la identidad del agente). Todavía no es una firma ni un sello de tiempo *cualificados*, así que por sí solo no sirve como evidencia de disputa lista para un banco o un tribunal.
- Consulta lo que hacen los agentes: cuánto gastan, qué productos compran y con qué frecuencia.
- Bloquea a los agentes que parezcan peligrosos o den problemas.
- Acepta compras en divisas digitales mediante el protocolo X402.
- Deja que agentes y comercios comercien directamente entre pares (peer-to-peer).
- Comprueba si los agentes pueden comprarte. El panel de preparación para agentes comprueba en vivo si los agentes de IA pueden comprar hoy en tu tienda. Ofrece tres vistas independientes (lo que dicen otros, lo que prometes frente a lo que haces, lo que hemos observado), y nada se puntúa hasta que se verifica.

## Vídeo guía

Explicación del plugin: instalación, conexión de la tienda y uso de cada panel.

[![Español](assets/video-preview-es.gif)](https://youtu.be/oEEeFR15Rm4)

[Español](https://youtu.be/oEEeFR15Rm4) · [English (inglés)](https://youtu.be/GygOzOj7U7A)

## Capturas de pantalla

Cada panel de abajo corresponde a un elemento del menú **Trusteed** dentro de WooCommerce.

| Inicio | Trust Center | Mis Ventas |
|------|--------------|----------|
| ![Home](assets/screenshots/home.png) | ![Trust Center](assets/screenshots/trust-center.png) | ![My Sales](assets/screenshots/my-sales.png) |

| Mis Reglas | Agentes | Merchant Center |
|----------|--------|-----------------|
| ![My Rules](assets/screenshots/my-rules.png) | ![Agents](assets/screenshots/agents.png) | ![Merchant Center](assets/screenshots/merchant-center.png) |

| Recibos de confianza (Mis Ventas → Ventas IA) | Agent Readiness |
|--------------------------------------|------------------|
| ![Trust Receipts](assets/screenshots/ai-receipts.png) | ![Agent Readiness](assets/screenshots/agent-readiness.png) |

Cada compra que un agente hace por MCP a través de Trusteed genera un recibo de confianza firmado criptográficamente y verificable, un registro en el que cualquier cambio posterior se detecta, que aparece en **Mis Ventas → Ventas IA**. Haz clic en una fila para ver el detalle: ID del agente, herramienta invocada, hashes de entrada y salida, JWS. También puedes descargar el recibo como ZIP. La exportación es una prueba verificable de la integridad del agente. Sirve de respaldo si un comprador afirma que nunca hizo el pedido, pero por sí sola no sustituye la evidencia que un banco o un tribunal pueda exigir en una disputa. Las demás vías de compra (ACP REST, WebMCP, pago en navegador) se miden por separado. La cobertura medida se publica en /status y /api/v1/health (`trust_receipt_coverage`).

## Características

El plugin conecta tu catálogo de productos con los agentes de compra de IA a través del **Model Context Protocol (MCP)**, un estándar abierto creado por Anthropic. Nunca procesa pagos ni accede a datos sensibles de clientes. El checkout siempre ocurre en tu checkout nativo de WooCommerce.

- Herramientas MCP para agentes: `search_products`, `browse_categories`, `get_product_details` y `create_cart`, que lleva al comprador al checkout nativo de WooCommerce.
- Sincronización automática del catálogo. Los productos se sincronizan mediante hooks de WooCommerce al crearlos, actualizarlos o eliminarlos, cambios de stock incluidos, y puedes lanzar una sincronización completa a mano desde la página de ajustes. Solo salen de tu tienda datos públicos del catálogo (títulos, descripciones, precios, imágenes, categorías, stock), nunca datos personales (PII) de clientes, pedidos ni información de pago.
- Verificación del token del agente: `create_cart` reenvía el token JWS del agente al checkout, de modo que la verificación de firma y de repetición (R002) se ejecuta en el flujo normal.
- Puerta de aplicación (HITL): aprobación humana (human-in-the-loop) configurable para pedidos de agentes de alto valor.
- Endurecimiento SSRF: la URL base de la API que lleva tus credenciales debe ser HTTPS y estar en una lista blanca exacta de hosts. Las direcciones IMDS de la nube (`169.254.0.0/16`, `100.100.100.200`, `metadata.google.internal`), IPv6 unique-local (`fc00::/7`) y link-local (`fe80::/10`) se bloquean en todos los entornos. Loopback y RFC1918 solo funcionan si activas explícitamente `TRUSTEED_ALLOW_LOCAL_API_BASE`, desactivado por defecto.
- Valores por defecto fail-closed: no se envía nada si el secreto de aplicación está vacío, y para reconectar hace falta demostrar que eres el dueño del dominio, lo que protege contra la apropiación entre comercios.

## Compatibilidad

| Componente | Compatible con |
|-----------|-----------|
| WordPress | 6.0 – 7.0 |
| WooCommerce | 8.0 – 11.0 |
| PHP | 7.4+ (probado en 8.0–8.3) |

## Requisitos

- WordPress 6.0+ con WooCommerce 8.0+
- PHP 7.4 o más reciente
- Una cuenta de Trusteed ([regístrate gratis en trusteed.xyz](https://trusteed.xyz))

## Instalación

### Subida manual (recomendado)

1. **Descarga el `.zip` instalable** desde el último Release de GitHub:
   [**⬇ Último release: trusteed-agentic-commerce-woocommerce-&lt;versión&gt;.zip**](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/releases/latest)
   o consulta todas las versiones en la [página de Releases](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/releases).
2. En tu panel de administración de WordPress: **Plugins → Añadir nuevo → Subir plugin**.
3. Selecciona el archivo `.zip` descargado y haz clic en **Instalar ahora**.
4. Haz clic en **Activar**.

### Desde el código fuente (compilar el zip tú mismo)

```bash
git clone https://github.com/Trusteedxyz/agentic-commerce-woocommerce.git
cd agentic-commerce-woocommerce
bash build-zip.sh        # outputs dist/trusteed-agentic-commerce-woocommerce-<version>.zip
```

## Configuración

1. Inicia sesión en tu **panel de administración** de WordPress.
2. Ve a **WooCommerce → Trusteed** (o al elemento de menú **Trusteed**).
3. Introduce tu correo y contraseña de Trusteed y pulsa **Conectar mi tienda** (*Connect my store*). Si aún no tienes cuenta, se crea una. Si prefieres no usar contraseña, pulsa **Conectar con API key** (*Connect with API key*) y pega tu API key desde [trusteed.xyz/dashboard/settings](https://trusteed.xyz/dashboard/settings).
4. El plugin registra tu tienda y sincroniza tu catálogo. **Probar conexión** (*Test connection*) comprueba el enlace y **Sincronizar catálogo ahora** (*Sync catalog now*) lanza una sincronización completa cuando quieras.

Una vez conectado, cualquier agente compatible con MCP (Claude, ChatGPT o uno propio construido con LangChain, CrewAI, Vercel AI SDK y herramientas parecidas) puede buscar tus productos, explorar categorías, leer los detalles de un producto y construir carritos. Cuando el cliente quiere comprar, el agente lo lleva a tu checkout nativo de WooCommerce, y tus pasarelas de pago de siempre (Stripe, PayPal, …) cobran.

La guía completa para comercios está en [`docs/MERCHANT_INSTALLATION_GUIDE.md`](docs/MERCHANT_INSTALLATION_GUIDE.md).

## Preguntas frecuentes

**¿Qué datos se envían?** Solo el catálogo público de productos: títulos, precios, descripciones, imágenes, categorías y estado del stock. Ningún dato personal (PII) de clientes, información de pago ni historial de pedidos. Toda la comunicación usa HTTPS.

**¿Qué agentes son compatibles?** Cualquier agente compatible con MCP: Claude (Anthropic), ChatGPT (OpenAI) y agentes propios construidos con LangChain, CrewAI, Vercel AI SDK o cualquier otro framework que soporte el Model Context Protocol.

**¿Ralentiza mi tienda?** Añade una petición en el checkout. El plugin también se comunica con Trusteed cuando cambia tu catálogo y cuando un agente actúa en tu tienda. Cuando un cliente hace un pedido, sea un agente o una persona, el plugin pide a Trusteed que evalúe tus reglas. Esa petición caduca a los 5 segundos. Si no se puede contactar con Trusteed, el plugin aplica tus reglas del último snapshot firmado que descargó. Si tampoco es posible, el resultado depende de la opción `trusteed_failure_mode`: `enforce` (el valor por defecto) bloquea el pedido y `observe` lo permite.

## El panel de preparación agéntica

**¿Me encuentran los agentes?** es una página dentro de tu panel de
administración que responde a una sola pregunta: cuando un agente de compra con
IA visita tu tienda, ¿se encuentra lo que tú crees que se encuentra?

Nunca enseña una nota única. Tres columnas, sin promediar, porque responden a
preguntas distintas y pueden contradecirse con toda legitimidad:

| Columna | Qué es |
| --- | --- |
| **Lo que dice un tercero** | El veredicto de un escáner externo, citado tal cual. Nunca reinterpretado a una escala nuestra: en cuanto reescalas la nota de otro, estás corrigiendo tu propio examen |
| **¿Coincide lo que dices con lo que haces?** | 16 comprobaciones que contrastan lo que tu tienda **anuncia** con lo que **responde de verdad**. Esta es la parte que ningún escáner externo puede hacer: necesita tus credenciales |
| **Lo que hemos visto pasar** | Tráfico agéntico real en la ventana elegida: qué agentes llegaron, qué herramientas usaron, hasta dónde llegaron y dónde fallaron |

Una comprobación que no se ha podido hacer se informa como **sin comprobar**,
con el motivo. Nunca se descarta en silencio ni se cuenta como aprobado. «No
hemos podido mirar» y «hemos mirado y está bien» son respuestas distintas, y la
página dice cuál de las dos es.

### Qué mira cada comprobación

| Comprobación | Qué detecta |
| --- | --- |
| C1 | Anuncias herramientas que tu tienda no sirve |
| C2 | Anuncias un protocolo de compra cuyo endpoint no responde |
| C3 | El precio del catálogo no es el que se cobra |
| C4 | Se anuncia disponible lo que no lo está |
| C5 | Tu política de devoluciones dice cosas distintas según dónde se mire |
| C6 | Anuncias como disponible algo que está apagado |
| C7 | Reglas activadas que no pueden actuar por falta de datos |
| C8 | Tus reglas observan pero no bloquean |
| C9 | La forma de identificarse que anuncias no funciona |
| C10 | Un agente puede comprar cualquier importe sin tu confirmación |
| C11 | El punto de venta usa reglas caducadas |
| C12 | Operaciones sin comprobante firmado |
| C13 | Direcciones anunciadas que no funcionan |
| C14 | Los agentes ven datos desfasados de tu tienda |
| C15 | Credenciales de identidad a punto de caducar |
| C16 | El plazo de entrega que prometes no es el que cumples |

Algunas comprobaciones necesitan algo más que tu configuración para ejecutarse, y
la página lo dice en vez de dejar un hueco:

- **Necesita tu tienda conectada** (C3, C4, C5, C14): comparan contra tu catálogo
  real, y sin credenciales no hay con qué comparar.
- **Necesita pedidos entregados** (C16): compara lo que prometes con lo que has
  cumplido de verdad, y eso no se puede sin historial.
- **Esta vez no había nada que comparar**: por ejemplo, C12 no tiene nada que
  mirar hasta que un agente haya completado una compra. Eso no es un suspenso.

Las comprobaciones se ejecutan una vez al día y la página enseña el resultado
**con su fecha**, para que un veredicto de ayer se vea como un veredicto de ayer.
Un «todo bien» guardado y presentado como actual sería justo el autoengaño que
esta página existe para cazar.

## Historial de cambios

### 2.5.18

- Añadido: nueva pestaña «Agencias con acceso» en Ajustes del panel: ves qué agencias pueden consultar los datos de tu tienda, cuándo accedió cada una por última vez y su registro de accesos. Puedes confirmar un acceso pendiente o retirarlo cuando quieras.
- Añadido: «Ventas por agente»: las ventas que hicieron agentes en los últimos 30 días, por agente y por canal. Aparece cuando Trusteed tiene los datos.
- Añadido: un selector del peldaño de confianza de tus reglas para agentes y la opción de bloquear o permitir un agente concreto.
- Cambiado: los importes de las reglas se muestran en la moneda de la tienda y no en céntimos, y el aviso de campo obligatorio sale solo si el campo falta.
- Cambiado: cuando una cifra no se puede medir, el panel dice «no medido» en lugar de mostrar un 0.
- Cambiado: textos más claros de las acciones de agentes en los recibos y en las pantallas de peldaños y de agentes.
- Sin cambios en la base de datos ni en los ajustes: no hay nada que ejecutar tras actualizar.

### 2.5.17

- Cambiado: la regla «Sin bienes digitales para agentes» (R048) ya puede dispararse. El plugin envía a Trusteed qué artículos del carrito son virtuales o descargables (o tarjetas regalo), una señal que antes no enviaba, de modo que la regla que eliges en «Mis reglas» bloquea las compras de agentes de esos productos.

### 2.5.16

- Cambiado: limpieza de marca. El aviso del administrador, los metadatos de Composer y la cabecera User-Agent usan ya el nombre Trusteed. Esta versión incluye también los cambios de la 2.5.12 a la 2.5.15, que no se publicaron como versiones separadas.

Historial completo de todas las versiones (en inglés): [CHANGELOG.md](CHANGELOG.md).

## Soporte

- Correo de soporte: support@trusteed.xyz
- Incidencias en GitHub: [github.com/Trusteedxyz/agentic-commerce-woocommerce/issues](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/issues)

## Licencia

GPL-2.0-or-later. Consulta [LICENSE](LICENSE) para el texto completo.
