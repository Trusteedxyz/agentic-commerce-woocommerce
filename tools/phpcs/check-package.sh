#!/usr/bin/env bash
# Puerta del paquete de WordPress.org: `php -l` a todo el PHP y phpcs con las reglas de seguridad, base de datos,
# funciones e i18n de WordPress. Falla (salida 1) con cualquier ERROR; los avisos se listan y no fallan.
# Uso: check-package.sh <carpeta-del-paquete>
# Necesita docker: composer:2 (una vez, instala phpcs y WPCS en ~/.cache/trusteed-phpcs) y php:8.2-cli.
# Limite: es WPCS con un conjunto de reglas parecido al de Plugin Check; los sniffs propios de Plugin Check
# (cabeceras, readme, archivos prohibidos) se pasan aparte con `wp plugin check`.
set -euo pipefail
PKG="$(cd "${1:?uso: check-package.sh <carpeta>}" && pwd)"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CACHE="${XDG_CACHE_HOME:-$HOME/.cache}/trusteed-phpcs"
command -v docker >/dev/null || { echo "ERROR: hace falta docker para la puerta de phpcs" >&2; exit 1; }
LOCK_SUM="$(sha256sum "${HERE}/composer.lock" | cut -d' ' -f1)"
if [ ! -x "${CACHE}/vendor/bin/phpcs" ] || [ "$(cat "${CACHE}/.lock.sha256" 2>/dev/null)" != "${LOCK_SUM}" ]; then
  echo "==> Instalando phpcs y las reglas de WordPress en ${CACHE} (hace falta red: solo la primera vez o si cambia composer.lock)"
  # Borrado con docker: una caché hecha por una versión anterior de este script puede ser de root.
  if [ -d "${CACHE}" ]; then
    docker run --rm -v "$(dirname "${CACHE}"):/p" php:8.2-cli rm -rf "/p/$(basename "${CACHE}")"
  fi
  mkdir -p "${CACHE}"
  cp "${HERE}/composer.json" "${HERE}/composer.lock" "${CACHE}/"
  docker run --rm --user "$(id -u):$(id -g)" --memory 768m -v "${CACHE}:/w" -w /w -e COMPOSER_HOME=/tmp composer:2 install --no-interaction --quiet \
    || { echo "ERROR: no se pudo instalar phpcs (sin red o sin docker). Sin él no hay zip --wporg." >&2; exit 1; }
  echo "${LOCK_SUM}" > "${CACHE}/.lock.sha256"
fi
echo "==> php -l sobre todo el PHP del paquete"
bad=0
while IFS= read -r f; do
  docker run --rm -i php:8.2-cli php -l /dev/stdin < "$f" >/dev/null 2>&1 || { echo "ERROR de sintaxis: $f" >&2; bad=1; }
done < <(find "${PKG}" -name '*.php' -type f)
[ "${bad}" = "0" ] || exit 1
echo "==> phpcs (WordPress)"
docker run --rm --memory 768m -v "${CACHE}:/t:ro" -v "${PKG}:/p:ro" -v "${HERE}/ruleset.xml:/ruleset.xml:ro" -w /p php:8.2-cli \
  php -d memory_limit=600M /t/vendor/bin/phpcs --standard=/ruleset.xml --report=full -s --warning-severity=0 /p
echo "==> phpcs sin errores"
