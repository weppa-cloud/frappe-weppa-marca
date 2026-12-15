"""Inyecta el CSS de marca en el SPA de LMS sin copiar su HTML compilado.

LMS sirve /lms/... con la plantilla `_lms` (HTML compilado por Vite). Este renderizador
la genera con el TemplatePage normal y solo cambia el <head> de la respuesta, así que
sobrevive a las actualizaciones de LMS mientras la ruta `_lms` no cambie de nombre.
"""

import hashlib
import html as _html
import json
import re
from functools import lru_cache
from pathlib import Path

import frappe
from frappe import _
from frappe.website.page_renderers.redirect_page import RedirectPage
from frappe.website.page_renderers.template_page import TemplatePage

from weppa_marca import __version__
from weppa_marca.colores import COLORES

PUBLIC = Path(__file__).parent / "public"
THEME_COLOR = re.compile(r"""<meta\s+name=["']theme-color["'][^>]*>\s*""", re.I)


@lru_cache(maxsize=8)
def _version(ruta):
	try:
		return hashlib.sha1((PUBLIC / ruta).read_bytes()).hexdigest()[:10]
	except OSError:
		return __version__


def _asset(ruta):
	return f"/assets/weppa_marca/{ruta}?v={_version(ruta)}"


def _banner():
	"""Banner del menú: `bench --site SITIO set-config -p weppa_banner '{...}'`. Sin clave, no hay banner."""
	banner = frappe.conf.get("weppa_banner")
	if not isinstance(banner, dict) or not banner.get("titulo"):
		return ""
	datos = {k: str(banner.get(k) or "") for k in ("titulo", "texto", "boton", "enlace")}
	# "<" escapado: un texto con </script> no puede cerrar la etiqueta.
	return f"<script>window.weppaBanner={json.dumps(datos).replace('<', chr(92) + 'u003c')}</script>"


VISOR = "https://visor.weppa.co"
MCP = "https://mcp.weppa.co/mcp"
# Mensaje corto para conectar el agente: es `connectMessage` de weppa-app (src/lib/i18n/agent-connect-copy.ts).
MENSAJE_CONEXION = f"Lee {MCP} y conéctame a Weppa."


def _acciones():
	"""Bloque de acciones dentro de una lección: `bench --site SITIO set-config -p weppa_acciones '{...}'`.

	Clave: `curso/N-M` (curso y número de lección, como en la URL). Valor, todo opcional:
	`titulo`, `subtitulo`, `despliegue` {`receta`, `nombre`, `tamano`}, `conecta` (true) y
	`entrega` (nombre de la LMS Assignment de tipo URL). Sin clave para la lección, no hay bloque."""
	acciones = frappe.conf.get("weppa_acciones")
	if not isinstance(acciones, dict) or not acciones:
		return ""
	datos = {"visor": VISOR, "mensaje": MENSAJE_CONEXION, "lecciones": acciones}
	return f"<script>window.weppaAcciones={json.dumps(datos).replace('<', chr(92) + 'u003c')}</script>"


# Quien administra la academia ve las estadísticas y la insignia «Publicado»; el visitante no.
ROLES_ADMIN = {"System Manager", "Moderator"}
DESCRIPCION_META = "Learn to work with your Weppa agent, with lessons, exercises and progress."
META_DESCRIPCION = re.compile(r"""<meta\s+[^>]*name=["']description["'][^>]*>\s*""", re.I)
APPLE_ICON = re.compile(r"""<link\s+[^>]*rel=["']apple-touch-icon["'][^>]*>\s*""", re.I)
META_VACIA = re.compile(r"""content=["']\s*["']""", re.I)


# Ítems del menú y de la barra inferior que hoy no tienen contenido: solo los ve un administrador
# (`weppa_menu_oculto`, lista con los nombres de LMS en inglés; `[]` los muestra todos).
MENU_VACIO = ["Batches", "Jobs", "Job Openings", "Statistics"]


def es_admin() -> bool:
	return frappe.session.user == "Administrator" or bool(ROLES_ADMIN & set(frappe.get_roles()))


def _acceso():
	"""Marca el HTML para el CSS/JS de arreglos: mínimo de inscritos visibles (`weppa_minimo_inscritos`, 20) y menú vacío."""
	minimo = frappe.conf.get("weppa_minimo_inscritos")
	minimo = minimo if isinstance(minimo, int) and minimo >= 0 else 20
	marca = 'document.documentElement.setAttribute("data-wm-admin","1");' if es_admin() else ""
	menu = frappe.conf.get("weppa_menu_oculto")
	menu = menu if isinstance(menu, list) and all(isinstance(x, str) for x in menu) else MENU_VACIO
	return f"<script>{marca}window.weppaOculto={{minimoInscritos:{minimo},menu:{json.dumps(menu).replace('<', chr(92) + 'u003c')}}}</script>"


def _descripcion(html: str) -> str:
	"""Si la página no trae descripción (catálogo: LMS Settings la deja vacía), pone la de la academia, traducida."""
	previa = META_DESCRIPCION.search(html)
	if previa and not META_VACIA.search(previa.group(0)):
		return html
	texto = _html.escape(_(DESCRIPCION_META), quote=True)
	nueva = f'<meta name="description" content="{texto}"><meta property="og:description" content="{texto}">'
	return META_DESCRIPCION.sub("", html, count=1).replace("</head>", nueva + "</head>", 1)


def _app_ios() -> str:
	"""iPhone: ícono de la marca y modo app al «Añadir a pantalla de inicio» (el ícono de LMS trae una ruta relativa rota)."""
	nombre = _html.escape(_("Weppa Academy"), quote=True)
	return (
		f'<link rel="apple-touch-icon" href="{_asset("icons/apple-touch-icon.png")}">'
		'<meta name="apple-mobile-web-app-capable" content="yes">'
		f'<meta name="apple-mobile-web-app-title" content="{nombre}">'
	)


def inyectar(html: str) -> str:
	"""Devuelve el HTML con el CSS, las fuentes y el theme-color de Weppa antes de </head>."""
	bloque = (
		f'<meta name="theme-color" content="{COLORES["claro"]["paper"]}" media="(prefers-color-scheme: light)">'
		f'<meta name="theme-color" content="{COLORES["oscuro"]["paper"]}" media="(prefers-color-scheme: dark)">'
		'<link rel="preload" href="/assets/weppa_marca/fonts/NunitoSans-latin.woff2" as="font" type="font/woff2" crossorigin>'
		'<link rel="preload" href="/assets/weppa_marca/fonts/Outfit-latin.woff2" as="font" type="font/woff2" crossorigin>'
		f'<link rel="stylesheet" href="{_asset("css/weppa_marca.css")}">'
		f'<link rel="stylesheet" href="{_asset("css/temario.css")}">'
		f'<link rel="stylesheet" href="{_asset("css/academia.css")}">'
		f'<link rel="stylesheet" href="{_asset("css/arreglos.css")}">'
		f'{_app_ios()}'
		f'<script src="{_asset("js/instalar.js")}"></script>'
		f'{_acceso()}'
		f'{_banner()}'
		f'{_acciones()}'
		f'<script defer src="{_asset("js/weppa_marca.js")}"></script>'
		f'<script defer src="{_asset("js/academia.js")}"></script>'
		f'<script defer src="{_asset("js/arreglos.js")}"></script>'
	)
	html = _descripcion(APPLE_ICON.sub("", THEME_COLOR.sub("", html)))
	return html.replace("</head>", bloque + "</head>", 1)


class WeppaLmsRenderer(TemplatePage):
	def can_render(self):
		return self.path == "_lms" and super().can_render()

	def render(self):
		# /lms/statistics es solo para administradores: el visitante vuelve al catálogo.
		if (frappe.form_dict.get("app_path") or "").strip("/") == "statistics" and not es_admin():
			destino = f"{frappe.request.path.rstrip('/').rsplit('/', 1)[0] or '/lms'}/courses"
			frappe.flags.redirect_location = destino
			return RedirectPage(destino, 302).render()
		html = inyectar(self.get_html())
		html = self.add_csrf_token(html)
		return self.build_response(html)
