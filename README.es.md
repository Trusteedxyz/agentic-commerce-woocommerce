[English](README.md) | **Español** | [Français](README.fr.md) | [Deutsch](README.de.md)

# Trusteed para WooCommerce

Comprueba primero tu tienda: <https://trusteed.xyz/es/audit> · Agencias e integradores: <https://trusteed.xyz/es/partners>

Agentes de IA como ChatGPT o Claude ya pueden comprar por las personas. Este plugin te deja decidir qué puede hacer un agente en tu tienda y conserva un registro firmado de lo que hizo allí donde se emite un recibo.

Trusteed nunca tiene tu dinero y nunca ve números de tarjeta: los pagos van a tus propias cuentas, con tus propios métodos de pago. El plugin es gratuito.

## Qué obtienes

- **Tus reglas, comprobadas en tu checkout.** Fija límites de importe y de cantidad, bloquea para los agentes productos, categorías o bienes digitales, restringe países y horarios, y decide hasta dónde puede llegar un agente. En el checkout, el plugin pide a Trusteed que compruebe tus reglas.
- **Tu aprobación cuando la quieras.** Una regla puede dejar en pausa una compra hecha a través de Trusteed hasta que la apruebes en **Mis ventas → Por aprobar**. En el checkout propio de tu tienda, esa regla rechaza la compra de un agente que se identifica.
- **Recibos firmados, donde se emite uno.** Un recibo de confianza lo firma Trusteed y cualquier cambio posterior se detecta. Que se emita un recibo depende de cómo se hizo la compra y de la configuración de tu tienda. Los recibos emitidos aparecen en **Mis ventas → Ventas IA** y cada uno se puede descargar como ZIP. Un recibo es un registro verificable de lo que se hizo y de lo que decidieron tus reglas. No muestra quién es el agente ni quién es el comprador, y no es una firma ni un sello de tiempo electrónicos cualificados, así que por sí solo no es una evidencia lista para un banco o un tribunal.
- **Una vista clara de la actividad de los agentes.** Mira qué agentes pasaron, qué intentaron hacer y por qué canal. Marca a un agente como bloqueado, para vigilar o permitido de nuevo; tus reglas aplican esa elección en el checkout.
- **Una comprobación de lo que los agentes ven de verdad.** **Confianza → Preparación para agentes** compara lo que tu tienda anuncia con lo que responde, e indica qué no se pudo comprobar y por qué.

### En qué punto está cada parte

| Estado | Qué |
|--------|-----|
| Disponible | Descubrimiento del catálogo por los agentes (búsqueda, categorías, ficha de producto) y sincronización del catálogo |
| Con acompañamiento | Reglas en el checkout, aprobación de compras, recibos firmados, herramientas WebMCP de checkout para agentes de navegador |
| Previsto | El modo **Aplicar** del ajuste de firma de agentes de navegador (ver abajo) |
| En pruebas (sin dinero real) | Pagos que un agente liquida él mismo a través de Trusteed (x402, ACP, PayPal) |

## Vídeo guía

[Español](https://youtu.be/oEEeFR15Rm4) · [English (inglés)](https://youtu.be/GygOzOj7U7A)

## Requisitos

| Componente | Versión |
|------------|---------|
| WordPress | 6.6 o superior (probado hasta 7.2) |
| WooCommerce | 8.0 o superior (probado hasta 11.0) |
| PHP | 8.1 o superior |

Tu tienda debe ser accesible por HTTPS y los enlaces permanentes no pueden estar en «Plano». El plugin declara compatibilidad con el almacenamiento de pedidos de alto rendimiento (HPOS) de WooCommerce y con los bloques de Carrito/Checkout. Necesitas una cuenta de Trusteed; si no tienes, al conectar se crea.

## Instalación

1. En WordPress: **Plugins → Añadir nuevo**, busca «Trusteed for WooCommerce», pulsa **Instalar ahora** y luego **Activar**.
2. Como alternativa, descarga el `.zip` de la [última versión publicada](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/releases/latest) y usa **Plugins → Añadir nuevo → Subir plugin**.

Para generar el zip tú mismo:

```bash
git clone https://github.com/Trusteedxyz/agentic-commerce-woocommerce.git
cd agentic-commerce-woocommerce
bash build-zip.sh
```

## Conecta tu tienda

1. Abre el menú **Trusteed** en el administrador de WordPress. Mientras la tienda no esté conectada, el panel muestra un enlace, **WooCommerce → Trusteed**, a la página de conexión.
2. Escribe tu email de Trusteed y una contraseña y pulsa **Conectar mi tienda**. Si aún no tienes cuenta, se crea una. Una contraseña nueva necesita al menos 10 caracteres con mayúsculas y minúsculas, un número y un símbolo. Una cuenta que inicia sesión con Google no tiene contraseña y no puede usar este formulario.
3. La página muestra **Conectada** y el endpoint MCP de tu tienda. **Probar conexión** comprueba el enlace.
4. Tu catálogo no se envía en el momento de conectar. Se envía en segundo plano tras la próxima comprobación horaria del plugin, y otra vez cada vez que cambias un producto. Para enviarlo ya, pulsa **Sincronizar catálogo ahora**. Las tareas en segundo plano dependen de que las tareas programadas de tu sitio (Action Scheduler o WP-Cron) se ejecuten.

Para reconectar una tienda que ya existe en Trusteed, usa **Conectar con API key**; no puede crear una tienda nueva. Si Trusteed te pide demostrar que controlas el dominio, el plugin publica unos minutos un token temporal en `/.well-known/amcp-verify.txt` mientras reconectas.

La guía completa está en [`docs/MERCHANT_INSTALLATION_GUIDE.md`](docs/MERCHANT_INSTALLATION_GUIDE.md).

## Qué pueden hacer los agentes en tu tienda

- Buscar tus productos, explorar tus categorías y leer el detalle de un producto, incluidas las variaciones de los productos variables. Estas herramientas las sirve Trusteed a partir del catálogo que el plugin mantiene sincronizado.
- Armar un carrito y llevar al comprador a tu checkout normal de WooCommerce, donde tus propios métodos de pago cobran.
- Leer una guía breve en tu propio sitio, `/llms.txt`, que explica cómo comprarte. El plugin solo la sirve si la tienda está conectada y nada más responde en esa dirección. También refleja en tu dominio los documentos de descubrimiento que Trusteed genera para tu tienda (`/.well-known/ucp`, `/.well-known/ucp-capabilities.json`, `/.well-known/agent-card.json`), con una caché de 5 minutos. Tu servidor web debe pasar a WordPress las peticiones a `/.well-known/`.

Si quieres que los pedidos que cierra un agente se creen directamente en tu tienda, mira **Pedidos de agentes** más abajo. Está desactivado salvo que lo actives.

## Tu panel

Todo está en el menú **Trusteed** del administrador de WordPress:

| Menú | Qué haces ahí |
|------|---------------|
| **Inicio** | Estado de protección, confianza y actividad de los agentes de un vistazo |
| **Mis ventas** | Tus pedidos, **Ventas IA** (compras de agentes con su recibo, cuando se emitió uno), **Por aprobar** y el **Expediente de la operación** de una compra, paso a paso |
| **Agentes** | Qué agentes llegaron; bloquear a uno, marcarlo para vigilarlo o dejar que vuelva a comprar |
| **Mis reglas** | Activar o desactivar reglas y elegir hasta dónde pueden llegar los agentes: **Cotizar sin cobrar**, **Compra con aprobación** o **Compra delegada**. Cada escalón muestra su propio estado en el panel |
| **Métodos de pago** | Elegir los métodos de pago que aceptas de los agentes, incluida la cuenta de Stripe o PayPal que ya usas en WooCommerce. Los que aún no están disponibles figuran como «Próximamente» |
| **Confianza** | Resumen, **Preparación para agentes** y seguridad y auditoría |
| **Ajustes** | General, Checkout, Certificación y WebMCP, y la pestaña **Agencias con acceso**, que solo aparece cuando Trusteed la ofrece para tu tienda: ver qué agencias pueden consultar los datos de tu tienda y retirarles el acceso cuando quieras |

<!-- Capturas por rehacer desde una tienda de demostración para el menú de 7 entradas: Inicio, Mis ventas (Por aprobar), Agentes, Mis reglas (escalón de confianza), Métodos de pago, Confianza (Preparación para agentes), Ajustes. -->

### Preparación para agentes

**Confianza → Preparación para agentes** («¿Pueden comprar aquí los agentes de IA?») muestra tres miradas separadas y nunca las junta en una nota: **Lo que dicen otros** (herramientas independientes, citadas tal como las publican), **Lo que prometes frente a lo que haces** y **Lo que hemos visto** (agentes que pasaron y qué intentaron). Lo que no se pudo comprobar aparece como no comprobado, con el motivo.

## Ajustes opcionales

Abre **WooCommerce → Trusteed** (la página de conexión; **Ajustes → General** del panel enlaza a ella) y busca **Protección del checkout**:

| Ajuste | Por defecto | Qué hace |
|--------|-------------|----------|
| Si Trusteed no responde | **Bloquear (recomendado)** | Un agente de IA que no se puede comprobar no pasa. No se bloquea a los compradores por esto. **Dejar pasar y registrarlo**: el checkout normalmente sigue adelante y se anota la comprobación que faltó; un agente cuya identidad no se puede verificar sigue parado. Pensado para un periodo breve de prueba. El cambio surte efecto al desactivar y volver a activar el plugin. |
| Agentes de IA que compran navegando, con firma | **Observar** | Comprueba la firma de un agente de IA que navega por tu sitio y anota el resultado, sin cambiar nada. **Aplicar** aparece en el ajuste pero solo surte efecto cuando Trusteed active la verificación completa de firmas (Previsto). **Desactivado** no comprueba firmas. |
| Herramientas WebMCP del checkout | **Apagado** | Añade herramientas a tu página de checkout para los agentes de IA que navegan por tu sitio. Nunca hacen el pedido ni cobran: el comprador confirma. |
| Pedidos de agentes | **Apagado** | Permite que Trusteed pida tarifas de envío y cree pedidos en tu tienda para agentes de IA, mediante tres conexiones protegidas (`/quote`, `/orders`, `/orders/{id}/paid`). Un pago solo se marca como pagado cuando tu propia cuenta de Stripe o PayPal lo confirma; si no, el pedido queda **En espera** para que lo revises. Los pagos que liquida el propio agente están en pruebas (sin dinero real). |

En esa misma página: **Página de devoluciones y desistimiento**. Elige la página publicada donde tu tienda explica las devoluciones y el derecho de desistimiento. Si no eliges ninguna, el plugin usa la página «Reembolsos y devoluciones» de WooCommerce (WooCommerce → Ajustes → Avanzado) si está publicada.

Cuando un asistente de IA compra a través de Trusteed, el pedido recibe una nota privada, visible solo para ti y tu equipo, con el momento en que se registró la aprobación. La nota no contiene datos personales.

## Si no se puede contactar con Trusteed

Cada comprobación en el checkout espera como máximo 5 segundos. Si Trusteed no responde, el plugin aplica en local un conjunto limitado de tus reglas de toda la tienda (por ejemplo un importe máximo de pedido o países bloqueados), con una copia firmada de tus reglas descargada en los últimos minutos, si hay una disponible. Lo que ocurre entonces con el checkout de un agente depende de **Si Trusteed no responde**. Una caída no retiene por sí sola el checkout de un comprador; solo puede hacerlo una regla de toda la tienda que hayas fijado para todos y que el plugin pueda aplicar en local.

## Qué sale de tu tienda

Todas las peticiones usan HTTPS y van a la API de Trusteed (`api.trusteed.xyz`, salvo que tu instalación esté configurada de otro modo), excepto las comprobaciones de pago que se describen abajo. La lista completa, petición por petición, con lo que lleva cada una y cuándo ocurre, está en **External services** de [`readme.txt`](readme.txt). En resumen:

- **Catálogo**: de cada producto publicado, su id, nombre, SKU, precio y precio rebajado, moneda, estado y cantidad de stock, enlace, descripción y descripción corta (sin etiquetas), categorías, imágenes (URL y texto alternativo), etiquetas, tipo y, en los productos variables, sus variaciones. No datos de clientes ni el historial de pedidos.
- **En cada checkout, también el de clientes normales sin ningún agente de IA**: los datos necesarios para comprobar tus reglas: total del carrito, moneda, número de artículos, códigos de cupón, id de producto, cantidad y precio unitario de cada línea, categorías de los productos, país de facturación y de envío, id del método de pago y señales como «bien digital» o «tarjeta regalo». No el nombre, email, teléfono ni dirección postal del cliente.
- **Cuando un pedido pasa a Completado**, en todos los pedidos y no solo en los de agentes: id y número del pedido, moneda, total, fechas de creación y finalización y, en pedidos de agentes, la referencia de Trusteed. Sin datos del cliente.
- **Cuando se realiza, reembolsa o cancela un pedido de agente, o no pudieron ejecutarse sus comprobaciones**: el identificador del agente, el id del pedido y, en un pedido nuevo, su total y moneda.
- **Cada hora**: una comprobación con tus ajustes de visualización de impuestos y la dirección, título y fecha de última modificación de tus páginas publicadas de Términos, Privacidad y Devoluciones. Si la última sincronización completa del catálogo tiene más de unas 4,5 horas, se encola una completa.
- **Una vez al día, al cambiar ajustes y cuando cambia el estado de esa casilla en los ajustes del puente WebMCP**: un informe firmado con la versión del plugin, qué señales de carrito aporta, si «Pedidos de agentes» está activado y si el ajuste «Catalog and score for browser agents» del puente está activado. Ese ajuste pertenece al plugin del puente WebMCP, que es independiente, y viene apagado por defecto; este plugin no lo cambia, solo informa de su estado. Si el reloj del servidor de tu tienda está desviado más de 10 minutos, Trusteed no activa ese ajuste hasta que se corrija la hora; el apagado siempre se aplica.
- **Si activas la opción de Stripe o PayPal en Métodos de pago**: tu clave de Stripe o tus credenciales de PayPal, enviadas desde tu servidor a Trusteed cuando lo activas y de nuevo si esas credenciales cambian. Desactivado por defecto. Recomendamos una clave restringida de Stripe (`rk_…`) con solo «PaymentIntents: Write». Trusteed solo acepta claves restringidas (una `sk_` se rechaza). Para dejar de compartirla, usa el botón de desactivar del panel y revócala en Stripe.
- **Si usas Pedidos de agentes**: tu tienda pregunta directamente a Stripe o PayPal, con tus propias credenciales, si se recibió el pago.

Desconectar o desinstalar también avisa a Trusteed para dar de baja tu tienda.

## Desconectar y desinstalar

- **Desconectar tienda** (en la página de conexión) cierra la conexión: tu API key caduca, la tienda queda inactiva para que los agentes ya no lleguen a ella y el plugin elimina sus credenciales guardadas. Los datos del catálogo ya sincronizados se conservan para que reconectar no exija una sincronización completa; para que se borren, consulta nuestra [Política de privacidad](https://trusteed.xyz/en/privacy).
- **Desactivar** el plugin lo detiene pero no desconecta la tienda. Desconecta antes.
- **Desinstalar** pide a Trusteed que dé de baja la tienda (si no se la puede contactar, la desinstalación continúa) y luego elimina de tu base de datos todos los ajustes y secretos del plugin.

## Solución de problemas

El plugin escribe sus diagnósticos en **WooCommerce → Estado → Registros**, origen `trusteed`. Las claves, tokens, cabeceras de autorización, contraseñas y emails se enmascaran, y las líneas de depuración solo se escriben con `WP_DEBUG` activo. Si el catálogo no llega, comprueba que las tareas programadas de tu sitio se ejecutan o pulsa **Sincronizar catálogo ahora**.

## Preguntas frecuentes

**¿Trusteed cobra?** No. Tus métodos de pago cobran, en tus propias cuentas. Trusteed nunca ve números de tarjeta.

**¿Qué agentes funcionan?** Agentes que admiten el Model Context Protocol (MCP), por ejemplo Claude o ChatGPT, o creados con LangChain, CrewAI o Vercel AI SDK.

**¿Ralentiza mi tienda?** Las páginas de tu tienda no esperan a Trusteed. En el checkout, el plugin pide a Trusteed que compruebe tus reglas y espera como máximo 5 segundos. Los cambios del catálogo se envían en segundo plano y hay una comprobación por hora.

**¿Salen datos de clientes de mi tienda?** El plugin no envía nombres, emails, teléfonos ni direcciones postales de clientes. Sí envía el país de facturación y de envío y el carrito en el checkout, y los totales de los pedidos completados: ver «Qué sale de tu tienda».

## Soporte

- Email: support@trusteed.xyz
- Incidencias: [GitHub](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/issues)
- Avisos de seguridad: ver [SECURITY.md](SECURITY.md)
- Reconocimientos de seguridad: ver [SECURITY.md](SECURITY.md)

## Historial de cambios

Todas las versiones: [CHANGELOG.md](CHANGELOG.md).

## Licencia

GPL-2.0-or-later. Consulta [LICENSE](LICENSE) para el texto completo.
