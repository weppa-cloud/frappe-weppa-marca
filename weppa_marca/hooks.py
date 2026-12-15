app_name = "weppa_marca"
app_title = "Academia Weppa"
app_publisher = "Weppa LLC"
app_description = "Academia Weppa: marca, temario y acciones para Frappe LMS"
app_license = "AGPL-3.0-or-later"

required_apps = ["lms"]

# El SPA de LMS no carga web_include_css: lo inyecta el renderizador (renderer.py).
# web_include_css sí alcanza las páginas de Frappe que no son el SPA (/login, etc.).
web_include_css = ["/assets/weppa_marca/css/weppa_marca.css", "/assets/weppa_marca/css/arreglos.css"]

# Login y demás páginas de Frappe: el tema sigue al sistema, como el SPA de LMS.
web_include_js = "/assets/weppa_marca/js/tema.js"

# Atiende la ruta `_lms` (todo /lms/...) y agrega el CSS y el theme-color antes de </head>.
page_renderer = ["weppa_marca.renderer.WeppaLmsRenderer"]

# Manifiesto PWA en español y con los colores de Weppa (el original los fija en inglés y blanco).
override_whitelisted_methods = {
	"lms.lms.api.get_pwa_manifest": "weppa_marca.api.get_pwa_manifest",
}
