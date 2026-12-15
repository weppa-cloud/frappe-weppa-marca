"""Manifiesto PWA de la academia: el de LMS, con descripción en español y colores de Weppa."""

import json

import frappe
from frappe import _
from werkzeug.wrappers import Response

from lms.lms.api import get_pwa_manifest as get_pwa_manifest_lms
from weppa_marca.colores import COLORES

DESCRIPCION = "Learn to work with your Weppa agent, with lessons, exercises and progress."


# nosemgrep: security.guest-whitelisted-method - igual que el de LMS: el manifiesto es público y solo lee la marca de Website Settings.
@frappe.whitelist(allow_guest=True)
def get_pwa_manifest():
	respuesta = get_pwa_manifest_lms()
	manifiesto = json.loads(respuesta.get_data(as_text=True))
	manifiesto.update(
		description=_(DESCRIPCION),
		lang=frappe.local.lang,
		theme_color=COLORES["claro"]["paper"],
		background_color=COLORES["claro"]["paper"],
	)
	return Response(json.dumps(manifiesto), status=200, content_type="application/manifest+json")
