#!/usr/bin/env bash
# Empaqueta el plugin instalable para WooCommerce / WordPress.
# La carpeta raíz del zip == slug del plugin (text domain) == trusteed-for-woocommerce.
# El nombre del archivo sigue el patrón de distribución Trusteed (magento/prestashop).
# Excluye node_modules/, vendor/, tests/, screenshots y artefactos de desarrollo.
# Uso: bash build-zip.sh            paquete de GitHub (con traducciones .po/.mo y load_plugin_textdomain)
#      bash build-zip.sh --wporg    paquete de WordPress.org: sin .po/.mo ni load_plugin_textdomain (las pone
#                                   translate.wordpress.org); el .pot se queda. Mismo código fuente, una sola copia.
set -euo pipefail

PLUGIN_SLUG="trusteed-for-woocommerce"   # carpeta raíz dentro del zip (WordPress slug)
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VERSION=$(grep "Version:" "${REPO_DIR}/trusteed-for-woocommerce.php" | head -1 | sed 's/.*Version: *//' | tr -d ' \r')
OUTPUT_DIR="${REPO_DIR}/dist"
WPORG=0
if [ "${1:-}" = "--wporg" ]; then
  WPORG=1
fi
SUFFIX=""
[ "${WPORG}" = "1" ] && SUFFIX="-wporg"   # solo en el nombre del zip: la carpeta de dentro sigue siendo ${PLUGIN_SLUG}
OUTPUT="${OUTPUT_DIR}/trusteed-agentic-commerce-woocommerce-${VERSION}${SUFFIX}.zip"

echo "==> Empaquetando ${PLUGIN_SLUG} v${VERSION}"

TEMP_DIR="$(mktemp -d)"
trap 'rm -rf "${TEMP_DIR}"' EXIT
STAGE="${TEMP_DIR}/${PLUGIN_SLUG}"
mkdir -p "${STAGE}"

# Archivos de runtime que necesita el plugin instalado.
cp "${REPO_DIR}/trusteed-for-woocommerce.php" "${STAGE}/"
cp "${REPO_DIR}/uninstall.php"                "${STAGE}/"
cp "${REPO_DIR}/readme.txt"                   "${STAGE}/"
cp -r "${REPO_DIR}/includes/"                 "${STAGE}/includes/"
cp -r "${REPO_DIR}/assets/"                   "${STAGE}/assets/"
cp -r "${REPO_DIR}/languages/"                "${STAGE}/languages/"

# El manifest de Vite se publica sin el directorio oculto .vite/ (el loader lee ambas rutas).
if [ -f "${STAGE}/assets/admin-spa/.vite/manifest.json" ]; then
  mv "${STAGE}/assets/admin-spa/.vite/manifest.json" "${STAGE}/assets/admin-spa/manifest.json"
  rmdir "${STAGE}/assets/admin-spa/.vite"
fi

# Quitar de la copia lo que no debe distribuirse (PRIVACY_POLICY.md ya no se copia: lo cubre el readme.txt).
rm -rf "${STAGE}/assets/screenshots"
rm -f "${STAGE}"/assets/video-preview-*.gif   # vistas previas del README (5 MB), no del plugin instalado
if [ "${WPORG}" = "1" ]; then
  rm -f "${STAGE}"/languages/*.po "${STAGE}"/languages/*.mo
  # Recorta el bloque marcado de load_plugin_textdomain: exige UNA marca BEGIN y UNA END (si falta una, sed borraría
  # hasta el final del fichero y el PHP quedaría roto) y comprueba que no queda rastro.
  CP="${STAGE}/includes/class-plugin.php"
  if [ "$(grep -c 'BEGIN bundled-translations' "${CP}")" != "1" ] || [ "$(grep -c 'END bundled-translations' "${CP}")" != "1" ]; then
    echo "ERROR: class-plugin.php debe tener exactamente una marca BEGIN y una END de bundled-translations" >&2
    exit 1
  fi
  sed -i '/BEGIN bundled-translations/,/END bundled-translations/d' "${CP}"
  if grep -rn --include="*.php" "load_plugin_textdomain" "${STAGE}" >/dev/null; then
    echo "ERROR: queda load_plugin_textdomain en el paquete de WordPress.org" >&2
    exit 1
  fi
  # El readme del zip de WordPress.org no puede decir que el español viaja dentro ni que ya hay traducciones en translate.wordpress.org: aún no existe ese sitio para el plugin.
  RM="${STAGE}/readme.txt"
  if [ "$(grep -c '^Spanish (es_ES) is bundled with the plugin' "${RM}")" != "1" ]; then
    echo "ERROR: readme.txt debe tener exactamente una frase 'Spanish (es_ES) is bundled with the plugin'" >&2
    exit 1
  fi
  sed -i 's|^Spanish (es_ES) is bundled with the plugin.*|The plugin is written in English. Once it is in the WordPress.org directory, translations can be added at translate.wordpress.org.|' "${RM}"
  # El historial de 2.5.x dice que el plugin sigue cargando sus traducciones: en este zip ya no es cierto.
  if [ "$(grep -c '^\* Changed: The plugin keeps loading its bundled translations' "${RM}")" != "1" ]; then
    echo "ERROR: readme.txt debe tener exactamente una linea 'Changed: The plugin keeps loading its bundled translations'" >&2
    exit 1
  fi
  sed -i 's|^\* Changed: The plugin keeps loading its bundled translations.*|* Changed: This package does not include translation files; they can be added at translate.wordpress.org once the plugin is in the directory.|' "${RM}"
  # Puerta permanente: sintaxis de TODO el PHP del paquete y reglas de WordPress (phpcs). Cualquier error aborta.
  bash "${REPO_DIR}/tools/phpcs/check-package.sh" "${STAGE}"
fi
find "${STAGE}" -name "*.test.*" -delete
find "${STAGE}" -name ".gitignore" -delete
find "${STAGE}" -name ".DS_Store" -delete

mkdir -p "${OUTPUT_DIR}"
rm -f "${OUTPUT}"
# Zip reproducible: fecha fija (SOURCE_DATE_EPOCH o la del último commit), orden alfabético y sin atributos extra.
EPOCH="${SOURCE_DATE_EPOCH:-$(git -C "${REPO_DIR}" log -1 --format=%ct 2>/dev/null || echo 1767225600)}"
find "${TEMP_DIR}" -exec touch -h -d "@${EPOCH}" {} +
( cd "${TEMP_DIR}" && find "${PLUGIN_SLUG}" | LC_ALL=C sort | TZ=UTC zip -X -q "${OUTPUT}" -@ )

echo ""
echo "==> Paquete generado:"
echo "    ${OUTPUT}"
echo "    $(du -h "${OUTPUT}" | cut -f1)"
echo ""
echo "==> Estructura (carpeta raíz == slug del plugin):"
unzip -l "${OUTPUT}" | awk '{print $4}' | grep -E "^${PLUGIN_SLUG}/[^/]*$" | head
echo ""
echo "==> Instalar: WP Admin > Plugins > Añadir nuevo > Subir plugin > seleccionar el zip"
