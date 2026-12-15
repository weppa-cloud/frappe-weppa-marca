"""Portada del alumno: «Continúa donde quedaste» y racha semanal.

LMS 16.7 ya trae la racha diaria (insignia de fuego) y las tarjetas «Mis cursos», pero no un
atajo a la lección donde quedó el alumno ni una racha por semana. Esto solo agrega esos dos
datos y reutiliza lo de LMS: la matrícula (`current_lesson`), el candado de lecciones
(`get_lesson_gate`) y las fechas de actividad de la racha diaria (`fetch_activity_dates`).
"""

from datetime import timedelta

import frappe
from frappe.utils import getdate

from lms.lms.api import fetch_activity_dates
from lms.lms.permissions import get_lesson_gate
from lms.lms.utils import get_lesson_index


def semanas_seguidas(fechas, hoy):
	"""Semanas (lunes a domingo) seguidas con actividad. La semana en curso suma si ya hubo
	actividad; si aún no, no corta la racha mientras la anterior la tuvo."""
	lunes = lambda d: d - timedelta(days=d.weekday())  # noqa: E731
	activas = {lunes(f) for f in fechas}
	semana = lunes(hoy)
	if semana not in activas:
		semana -= timedelta(days=7)
	n = 0
	while semana in activas:
		n += 1
		semana -= timedelta(days=7)
	return n


def _continuar(usuario):
	"""La matrícula sin terminar tocada más recientemente, con la lección a la que vuelve."""
	for m in frappe.get_all(
		"LMS Enrollment",
		{"member": usuario},
		["course", "current_lesson", "progress"],
		order_by="modified desc",
		limit=10,
	):
		if (m.progress or 0) >= 100:
			continue
		curso = frappe.db.get_value("LMS Course", m.course, ["title", "published"], as_dict=True)
		if not curso or not curso.published:
			continue
		_bloqueadas, retomar = get_lesson_gate(m.course)
		leccion = retomar or m.current_lesson
		if not leccion:
			continue
		titulo = frappe.db.get_value("Course Lesson", leccion, "title")
		if not titulo:
			continue
		return {
			"curso": m.course,
			"curso_titulo": curso.title,
			"leccion_titulo": titulo,
			"numero": get_lesson_index(leccion),
			"progreso": round(m.progress or 0),
		}
	return None


@frappe.whitelist(methods=["GET"])
def resumen():
	"""Datos de la portada del alumno. Solo lee lo del usuario de la sesión."""
	usuario = frappe.session.user
	if usuario == "Guest":
		frappe.throw(frappe._("Inicia sesión"), frappe.PermissionError)
	hoy = getdate()
	fechas = fetch_activity_dates(usuario)
	return {
		"continuar": _continuar(usuario),
		"semanas": semanas_seguidas(fechas, hoy),
		"activa_esta_semana": any(f >= hoy - timedelta(days=hoy.weekday()) for f in fechas),
	}
