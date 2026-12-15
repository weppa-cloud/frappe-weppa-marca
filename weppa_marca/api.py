"""Manifiesto PWA de la academia: el de LMS con nombre, descripción, íconos y colores de Weppa.

Instalada, la academia abre sola (standalone), en el catálogo, con el tema oscuro de la marca."""

import json

import frappe
from frappe import _
from werkzeug.wrappers import Response

from lms.lms.api import get_pwa_manifest as get_pwa_manifest_lms
from weppa_marca.colores import COLORES

NOMBRE = "Weppa Academy"  # es.po: «Academia Weppa»
ICONOS = "/assets/weppa_marca/icons"
DESCRIPCION = "Learn to work with your Weppa agent, with lessons, exercises and progress."


# nosemgrep: security.guest-whitelisted-method - igual que el de LMS: el manifiesto es público y solo lee la marca de Website Settings.
@frappe.whitelist(allow_guest=True)
def get_pwa_manifest():
	respuesta = get_pwa_manifest_lms()
	manifiesto = json.loads(respuesta.get_data(as_text=True))
	nombre = _(NOMBRE)
	ruta = manifiesto.get("scope") or manifiesto.get("id") or "/lms"
	manifiesto.update(
		name=nombre,
		short_name=nombre,
		description=_(DESCRIPCION),
		lang=frappe.local.lang,
		# `id` y `scope` siguen siendo los de LMS (la ruta); solo cambia dónde abre la app instalada.
		start_url=f"{ruta.rstrip('/')}/courses",
		display="standalone",
		# Un manifiesto lleva un solo color: el del tema oscuro de la marca (los <meta theme-color> siguen al sistema).
		theme_color=COLORES["oscuro"]["paper"],
		background_color=COLORES["oscuro"]["paper"],
		icons=[
			{"src": f"{ICONOS}/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
			{"src": f"{ICONOS}/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
			{"src": f"{ICONOS}/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
		],
	)
	return Response(json.dumps(manifiesto), status=200, content_type="application/manifest+json")
