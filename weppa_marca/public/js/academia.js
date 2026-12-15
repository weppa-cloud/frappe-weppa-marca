/* Portada del alumno («Continúa donde quedaste» y racha semanal) y acciones dentro de la lección.
   Sobre el SPA de LMS, sin copiarlo: solo agrega nodos propios (clase wm-) junto a los de LMS. */
(() => {
	// Los textos salen de __() (es.po de weppa_marca): cada usuario ve su idioma. El msgid es el inglés.
	// Sin traducciones cargadas todavía, sale el inglés; {0}, {1}… se reemplazan a mano.
	const t = (texto, ...args) => args.reduce((r, v, i) => r.split('{' + i + '}').join(v), window.__ ? window.__(texto) : texto)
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
		const huella = JSON.stringify(resumen) + (window.translatedMessages ? 'i' : 'o')
		if (previa && previa.dataset.wm === huella) return
		if (previa) previa.remove()
		if (!c && !resumen.semanas) return
		const caja = el('section', 'wm-continuar')
		caja.dataset.wm = huella
		caja.setAttribute('aria-label', t('Continue where you left off'))
		if (c) {
			const texto = el('div', 'wm-continuar-texto', null, caja)
			el('span', 'wm-continuar-etiqueta', t('Continue where you left off'), texto)
			el('strong', 'wm-continuar-leccion', c.leccion_titulo, texto)
			el('span', 'wm-continuar-curso', `${c.curso_titulo} · ${c.progreso} %`, texto)
			const barra = el('div', 'wm-barra', null, texto)
			el('div', 'wm-barra-lleno', null, barra).style.width = Math.max(0, Math.min(100, c.progreso)) + '%'
			const a = el('a', 'wm-boton', t('Continue'), caja)
			a.href = `/lms/courses/${encodeURIComponent(c.curso)}/learn/${encodeURIComponent(c.numero)}`
		}
		if (resumen.semanas) {
			const n = resumen.semanas
			const racha = el('div', 'wm-racha', null, caja)
			el('strong', null, n === 1 ? t('One week in a row') : t('{0} weeks in a row', n), racha)
			el('span', null, resumen.activa_esta_semana ? t('This week already counts') : t('Do a lesson this week to keep it'), racha)
		}
		zona.insertAdjacentElement('afterend', caja)
	}

	// ---------- Acciones dentro de la lección ----------
	const acciones = () => {
		const previo = document.querySelector('.wm-acciones')
		const m = location.pathname.match(/^\/lms\/courses\/([^/]+)\/learn\/(\d+-\d+)\/?$/)
		const cfg = window.weppaAcciones
		const clave = m && cfg && decodeURIComponent(m[1]) + '/' + m[2]
		const idioma = window.translatedMessages ? 'i' : 'o'
		const l = clave && cfg.lecciones && cfg.lecciones[clave]
		if (!l) { if (previo) previo.remove(); return }
		if (previo && previo.dataset.wm === clave + idioma) return
		if (previo) previo.remove()
		const h1 = document.querySelector('h1.text-4xl-semibold')
		const columna = h1 && h1.closest('[class*="sm:border-e"]')
		if (!columna) return

		const caja = el('section', 'wm-acciones')
		caja.dataset.wm = clave + idioma
		el('h2', 'wm-acciones-titulo', l.titulo || t('Put it to work and check it'), caja)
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
			const { fila } = paso(t('Deploy your app'), t('The wizard opens pre-filled. You confirm and see the price first.'))
			const q = new URLSearchParams()
			for (const [k, v] of [['recipe', d.receta], ['name', d.nombre], ['size', d.tamano]]) if (v) q.set(k, v)
			const a = el('a', 'wm-boton', t('Deploy ↗'), fila)
			a.href = `${cfg.visor}/apps/new${q.toString() ? '?' + q : ''}`
			a.target = '_blank'
			a.rel = 'noopener'
		}
		if (l.conecta) {
			const { fila } = paso(t('Connect your agent'), t('Copy the instruction and paste it into Claude, ChatGPT or Codex.'))
			const b = el('button', 'wm-boton wm-boton-borde', t('Copy instruction'), fila)
			b.type = 'button'
			b.onclick = () => {
				const listo = () => { b.textContent = t('Copied ✓'); setTimeout(() => { b.textContent = t('Copy instruction') }, 2500) }
				const falla = () => { window.prompt(t('Copy this message:'), cfg.mensaje) }
				if (navigator.clipboard) navigator.clipboard.writeText(cfg.mensaje).then(listo, falla)
				else falla()
			}
		}
		if (l.entrega) {
			const { fila, cuerpo } = paso(t('Hand in what you built'), t('Paste the address of your app.'))
			const campo = el('input', 'wm-campo', null, cuerpo)
			campo.type = 'url'
			campo.placeholder = t('https://my-app.example.com')
			campo.setAttribute('aria-label', t('Your app address'))
			const aviso = el('span', 'wm-aviso', '', cuerpo)
			aviso.setAttribute('role', 'status')
			const b = el('button', 'wm-boton', t('Hand in'), fila)
			b.type = 'button'
			b.onclick = () => {
				const url = campo.value.trim()
				if (!/^https?:\/\/\S+$/i.test(url)) { aviso.textContent = t('Type an address that starts with https://'); return }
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
						if (ok) { aviso.textContent = t('Handed in ✓'); campo.disabled = true; return }
						let msg = t('Could not hand in. Try again.')
						try { msg = JSON.parse(j._server_messages)[0] && JSON.parse(JSON.parse(j._server_messages)[0]).message.replace(/<[^>]+>/g, '') || msg } catch (e) { /* mensaje genérico */ }
						aviso.textContent = msg
						b.disabled = false
					})
					.catch(() => { aviso.textContent = t('No connection. Try again.'); b.disabled = false })
			}
		}
		if (!pasos) return
		caja.querySelector('.wm-acciones-sub').textContent = l.subtitulo || (pasos === 1 ? t('One action to finish') : pasos === 2 ? t('Two actions to finish') : t('Three actions to finish'))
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
