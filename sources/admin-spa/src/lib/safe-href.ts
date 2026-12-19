/**
 * Un enlace que viene de la API sólo se pinta si es `https:` absoluto o una
 * ruta relativa que empieza por `/` (sin `//` ni `/\`). Todo lo demás
 * (`javascript:`, `data:`, `http:`, protocolo-relativo) devuelve `undefined`
 * y el llamador no pinta el enlace. Con la API comprometida, un `href` sin
 * comprobar sería XSS en el admin del comercio.
 */
export function safeHref(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  // Los caracteres de control y espacios iniciales sirven para disfrazar esquemas.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000- \u007f]/.test(value)) return undefined;
  if (/^\/(?![/\\])/.test(value)) return value;
  if (/^https:\/\/[^/\\\s]/i.test(value)) return value;
  return undefined;
}
