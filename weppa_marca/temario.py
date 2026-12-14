"""Temario con miniaturas: número, tipo y video de cada lección para el SPA de LMS."""

import re

import frappe

from lms.lms.utils import can_modify_course, get_course_outline, get_membership

VIDEO = re.compile(
	r"""(?:youtu\.be/|youtube(?:-nocookie)?\.com/(?:watch\?v=|embed/|shorts/)|YouTubeVideo\(\s*["'])([A-Za-z0-9_-]{11})"""
)
ID = re.compile(r"^[A-Za-z0-9_-]{11}$")


def video_de(youtube, content, body):
	"""Id de YouTube de una lección, o None."""
	if youtube and ID.match(youtube.strip()):
		return youtube.strip()
	for texto in (youtube, content, body):
		hallado = VIDEO.search((texto or "").replace("\\/", "/"))
		if hallado:
			return hallado.group(1)
	return None


# nosemgrep: security.guest-whitelisted-method - solo devuelve lo que get_course_outline ya da al visitante; el video de una lección cerrada no sale.
@frappe.whitelist(allow_guest=True, methods=["GET"])
def temario(course: str):
	"""Lecciones visibles de un curso. El video (y con él la miniatura) solo sale si quien
	pregunta puede ver la lección: vista previa, inscrito o quien edita el curso."""
	capitulos = get_course_outline(course)
	if not capitulos:
		return []
	abierto = frappe.session.user != "Guest" and bool(can_modify_course(course) or get_membership(course))
	salida = []
	for capitulo in capitulos:
		for leccion in capitulo.get("lessons") or []:
			fila = frappe.db.get_value(
				"Course Lesson",
				leccion.get("name"),
				["include_in_preview", "youtube", "content", "body"],
				as_dict=True,
			)
			if not fila:
				continue
			visible = abierto or fila.include_in_preview
			salida.append(
				{
					"numero": str(leccion.get("number")),
					"titulo": leccion.get("title"),
					"icono": leccion.get("icon"),
					"video": video_de(fila.youtube, fila.content, fila.body) if visible else None,
				}
			)
	return salida
