"""Inyecta el CSS de marca en el SPA de LMS sin copiar su HTML compilado.

LMS sirve /lms/... con la plantilla `_lms` (HTML compilado por Vite). Este renderizador
la genera con el TemplatePage normal y solo cambia el <head> de la respuesta, así que
sobrevive a las actualizaciones de LMS mientras la ruta `_lms` no cambie de nombre.
"""

import hashlib
import re
from functools import lru_cache
from pathlib import Path

import frappe
from frappe.website.page_renderers.template_page import TemplatePage

from weppa_marca import __version__
from weppa_marca.colores import COLORES

CSS = Path(__file__).parent / "public" / "css" / "weppa_marca.css"
THEME_COLOR = re.compile(r"""<meta\s+name=["']theme-color["'][^>]*>\s*""", re.I)


@lru_cache(maxsize=1)
def _version_css():
	try:
		return hashlib.sha1(CSS.read_bytes()).hexdigest()[:10]
	except OSError:
		return __version__


def inyectar(html: str) -> str:
	"""Devuelve el HTML con el CSS, las fuentes y el theme-color de Weppa antes de </head>."""
	v = _version_css()
	bloque = (
		f'<meta name="theme-color" content="{COLORES["claro"]["paper"]}" media="(prefers-color-scheme: light)">'
		f'<meta name="theme-color" content="{COLORES["oscuro"]["paper"]}" media="(prefers-color-scheme: dark)">'
		'<link rel="preload" href="/assets/weppa_marca/fonts/NunitoSans-latin.woff2" as="font" type="font/woff2" crossorigin>'
		'<link rel="preload" href="/assets/weppa_marca/fonts/Outfit-latin.woff2" as="font" type="font/woff2" crossorigin>'
		f'<link rel="stylesheet" href="/assets/weppa_marca/css/weppa_marca.css?v={v}">'
	)
	html = THEME_COLOR.sub("", html)
	return html.replace("</head>", bloque + "</head>", 1)


class WeppaLmsRenderer(TemplatePage):
	def can_render(self):
		return self.path == "_lms" and super().can_render()

	def render(self):
		html = inyectar(self.get_html())
		html = self.add_csrf_token(html)
		return self.build_response(html)
