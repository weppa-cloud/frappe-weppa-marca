/* Portada del alumno («Continúa donde quedaste» y racha semanal) y acciones dentro de la lección.
   Sobre el SPA de LMS, sin copiarlo: solo agrega nodos propios (clase wm-) junto a los de LMS. */
(() => {
	const el = (etiqueta, clase, texto, padre) => {
		const e = document.createElement(etiqueta)
		if (clase) e.className = clase
		if (texto != null) e.textContent = texto
		if (padre) padre.appendChild(e)
		return e
	}

	const csrf = () => (window.csrf_token && window.csrf_token !== '{{ csrf_token }}' ? window.csrf_token : '')

	// ---------- Portada: Continúa donde quedaste + racha semanal ----------
	let resumen // undefined: sin pedir; null: pidiendo o sin datos
	const esPortada = () => /^\/lms\/?(home\/?)?$/.test(location.pathname)

	const pedirResumen = () => {
		if (resumen !== undefined) return
		resumen = null
		fetch('/api/method/weppa_marca.academia.resumen', { credentials: 'same-origin' })
			.then((r) => (r.ok ? r.json() : null))
			.then((r) => { resumen = (r && r.message) || null; pintar() })
			.catch(() => { resumen = undefined })
	}

	const portada = () => {
		const previa = document.querySelector('.wm-continuar')
		if (!esPortada()) { if (previa) previa.remove(); return }
		const titulo = document.querySelector('h1.text-2xl-bold')
		const zona = titulo && titulo.closest('.space-y-2')
		if (!zona) return
		pedirResumen()
		if (!resumen) return
		const c = resumen.continuar
		const huella = JSON.stringify(resumen)
		if (previa && previa.dataset.wm === huella) return
		if (previa) previa.remove()
		if (!c && !resumen.semanas) return
		const caja = el('section', 'wm-continuar')
		caja.dataset.wm = huella
		caja.setAttribute('aria-label', 'Continúa donde quedaste')
		if (c) {
			const texto = el('div', 'wm-continuar-texto', null, caja)
			el('span', 'wm-continuar-etiqueta', 'Continúa donde quedaste', texto)
			el('strong', 'wm-continuar-leccion', c.leccion_titulo, texto)
			el('span', 'wm-continuar-curso', `${c.curso_titulo} · ${c.progreso} %`, texto)
			const barra = el('div', 'wm-barra', null, texto)
			el('div', 'wm-barra-lleno', null, barra).style.width = Math.max(0, Math.min(100, c.progreso)) + '%'
			const a = el('a', 'wm-boton', 'Continuar', caja)
			a.href = `/lms/courses/${encodeURIComponent(c.curso)}/learn/${encodeURIComponent(c.numero)}`
		}
		if (resumen.semanas) {
			const n = resumen.semanas
			const racha = el('div', 'wm-racha', null, caja)
			el('strong', null, `${n} ${n === 1 ? 'semana' : 'semanas'} seguidas`, racha)
			el('span', null, resumen.activa_esta_semana ? 'Esta semana ya cuenta' : 'Haz una lección esta semana para no perderla', racha)
		}
		zona.insertAdjacentElement('afterend', caja)
	}

	// ---------- Acciones dentro de la lección ----------
	const acciones = () => {
		const previo = document.querySelector('.wm-acciones')
		const m = location.pathname.match(/^\/lms\/courses\/([^/]+)\/learn\/(\d+-\d+)\/?$/)
		const cfg = window.weppaAcciones
		const clave = m && cfg && decodeURIComponent(m[1]) + '/' + m[2]
		const l = clave && cfg.lecciones && cfg.lecciones[clave]
		if (!l) { if (previo) previo.remove(); return }
		if (previo && previo.dataset.wm === clave) return
		if (previo) previo.remove()
		const h1 = document.querySelector('h1.text-4xl-semibold')
		const columna = h1 && h1.closest('[class*="sm:border-e"]')
		if (!columna) return

		const caja = el('section', 'wm-acciones')
		caja.dataset.wm = clave
		el('h2', 'wm-acciones-titulo', l.titulo || 'Ponlo a trabajar y compruébalo', caja)
		let pasos = 0
		el('p', 'wm-acciones-sub', l.subtitulo || '', caja)

		const paso = (titulo, detalle) => {
			const fila = el('div', 'wm-paso', null, caja)
			el('span', 'wm-paso-n', String(++pasos), fila)
			const cuerpo = el('div', 'wm-paso-cuerpo', null, fila)
			el('strong', null, titulo, cuerpo)
			el('span', null, detalle, cuerpo)
			return { fila, cuerpo }
		}

		const d = l.despliegue
		if (d) {
			const { fila } = paso('Despliega tu app', 'Se abre el asistente ya relleno. Tú confirmas y ves el precio antes.')
			const q = new URLSearchParams()
			for (const [k, v] of [['recipe', d.receta], ['name', d.nombre], ['size', d.tamano]]) if (v) q.set(k, v)
			const a = el('a', 'wm-boton', 'Desplegar ↗', fila)
			a.href = `${cfg.visor}/apps/new${q.toString() ? '?' + q : ''}`
			a.target = '_blank'
			a.rel = 'noopener'
		}
		if (l.conecta) {
			const { fila } = paso('Conecta tu agente', 'Copia la instrucción y pégala en Claude, ChatGPT o Codex.')
			const b = el('button', 'wm-boton wm-boton-borde', 'Copiar instrucción', fila)
			b.type = 'button'
			b.onclick = () => {
				const listo = () => { b.textContent = 'Copiada ✓'; setTimeout(() => { b.textContent = 'Copiar instrucción' }, 2500) }
				const falla = () => { window.prompt('Copia este mensaje:', cfg.mensaje) }
				if (navigator.clipboard) navigator.clipboard.writeText(cfg.mensaje).then(listo, falla)
				else falla()
			}
		}
		if (l.entrega) {
			const { fila, cuerpo } = paso('Entrega lo que hiciste', 'Pega la dirección de tu app.')
			const campo = el('input', 'wm-campo', null, cuerpo)
			campo.type = 'url'
			campo.placeholder = 'https://mi-app.ejemplo.co'
			campo.setAttribute('aria-label', 'Dirección de tu app')
			const aviso = el('span', 'wm-aviso', '', cuerpo)
			aviso.setAttribute('role', 'status')
			const b = el('button', 'wm-boton', 'Entregar', fila)
			b.type = 'button'
			b.onclick = () => {
				const url = campo.value.trim()
				if (!/^https?:\/\/\S+$/i.test(url)) { aviso.textContent = 'Escribe una dirección que empiece por https://'; return }
				b.disabled = true
				aviso.textContent = ''
				// Entrega nativa de LMS: la misma que hace el formulario de la tarea (se califica y cuenta en la racha).
				fetch('/api/method/frappe.client.insert', {
					method: 'POST',
					credentials: 'same-origin',
					headers: { 'Content-Type': 'application/json', 'X-Frappe-CSRF-Token': csrf() },
					body: JSON.stringify({ doc: { doctype: 'LMS Assignment Submission', assignment: l.entrega, answer: url } }),
				})
					.then((r) => r.json().then((j) => ({ ok: r.ok, j })))
					.then(({ ok, j }) => {
						if (ok) { aviso.textContent = 'Entregado ✓'; campo.disabled = true; return }
						let msg = 'No se pudo entregar. Inténtalo otra vez.'
						try { msg = JSON.parse(j._server_messages)[0] && JSON.parse(JSON.parse(j._server_messages)[0]).message.replace(/<[^>]+>/g, '') || msg } catch (e) { /* mensaje genérico */ }
						aviso.textContent = msg
						b.disabled = false
					})
					.catch(() => { aviso.textContent = 'Sin conexión. Inténtalo otra vez.'; b.disabled = false })
			}
		}
		if (!pasos) return
		caja.querySelector('.wm-acciones-sub').textContent = l.subtitulo || `${pasos === 1 ? 'Una acción' : pasos === 2 ? 'Dos acciones' : 'Tres acciones'} para terminar`
		columna.appendChild(caja)
	}

	let pendiente = false
	const pintar = () => {
		if (pendiente) return
		pendiente = true
		requestAnimationFrame(() => { pendiente = false; portada(); acciones() })
	}
	new MutationObserver(pintar).observe(document.documentElement, { childList: true, subtree: true })
	pintar()
})()
