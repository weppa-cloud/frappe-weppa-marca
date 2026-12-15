/* Arreglos de la vista pública del LMS, sin copiarlo: oculta lo que no aporta al visitante
   (insignia «Publicado», contadores en cero, «Administrator»), cierra la ruta de estadísticas y
   pone un solo CTA fijo en móvil. Solo oculta en pantalla: no borra ni cambia datos.
   Los textos salen de __() (es.po de weppa_marca): cada usuario ve su idioma. */
(() => {
	const t = (texto) => (window.__ ? window.__(texto) : texto)
	const raiz = document.documentElement
	const admin = raiz.hasAttribute('data-wm-admin')
	const minimo = Number((window.weppaOculto || {}).minimoInscritos)
	const MINIMO = Number.isFinite(minimo) ? minimo : 20

	const ocultar = (el) => { if (el && !el.hasAttribute('data-wm-oculto')) el.setAttribute('data-wm-oculto', '') }
	const hoja = (el) => el.children.length === 0
	const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

	// Estadísticas: quien no es administrador vuelve al catálogo (el servidor ya redirige al recargar).
	const cerrarEstadisticas = () => {
		if (!admin && /\/statistics\/?$/.test(location.pathname)) location.replace(location.pathname.replace(/\/statistics\/?$/, '/courses'))
	}

	// Insignia «Publicado», contadores y estrella en cero, instructor «Administrator».
	const sobrante = () => {
		if (admin) return
		const publicado = [t('Published'), 'Published']
		const generico = [t('Administrator'), 'Administrator']
		const etiquetas = ['Students', 'Enrolled'].flatMap((x) => [t(x), x]).map(escapar)
		const porNumero = [t('{0} enrolled').format('(\\d+)'), '(\\d+) enrolled'].map((x) => new RegExp('^' + x + '$', 'i'))
		const conEtiqueta = new RegExp('^(?:' + etiquetas.join('|') + ')\\s*:?\\s*(\\d+)$', 'i')

		for (const el of document.querySelectorAll('span, div, a, p')) {
			if (!hoja(el) || el.hasAttribute('data-wm-oculto')) continue
			const texto = el.textContent.trim()
			if (!texto || texto.length > 40) continue
			if (publicado.includes(texto) && /bg-surface-green|green/.test(el.className)) { ocultar(el); continue }
			if (generico.includes(texto) && !el.closest('nav, [role="menu"], [data-slot="sidebar"]')) {
				ocultar(el)
				const antes = el.previousElementSibling
				if (antes && (antes.matches('img, [class*="avatar" i]') || antes.querySelector('img, [class*="avatar" i]'))) ocultar(antes)
				continue
			}
			const m = texto.match(conEtiqueta) || porNumero.map((r) => texto.match(r)).find(Boolean)
			if (m && Number(m[1]) < MINIMO) ocultar(el.closest('.flex.items-center') && el.closest('.flex.items-center').textContent.trim().length < 60 ? el.closest('.flex.items-center') : el)
		}
		// Contadores con icono (tarjeta del catálogo y cabecera): usuarios por debajo del mínimo, estrella en 0.
		for (const icono of document.querySelectorAll('.lucide-users, .lucide-star')) {
			const caja = icono.closest('.relative.z-10') || icono.parentElement
			if (!caja || caja.hasAttribute('data-wm-oculto')) continue
			const numero = parseFloat((caja.textContent.match(/\d+(?:[.,]\d+)?/) || ['0'])[0].replace(',', '.'))
			const sinAporte = icono.classList.contains('lucide-users') ? numero < MINIMO : !(numero > 0)
			if (sinAporte) ocultar(caja.parentElement && caja.parentElement.children.length === 1 ? caja.parentElement : caja)
		}
	}

	// «Iniciar sesión» no se parte en dos líneas.
	const sinPartir = () => {
		const rotulos = [t('Log in'), 'Log in']
		for (const el of document.querySelectorAll('button, a')) {
			if (el.classList.contains('wm-nopartir')) continue
			if (rotulos.includes(el.textContent.trim())) el.classList.add('wm-nopartir')
		}
	}

	// CTA fijo en móvil (página de curso, curso gratis): reenvía el clic al botón de inscripción de LMS.
	let barra = null
	let visor = null
	const cta = () => {
		const enCurso = /^\/[^/]+\/courses\/[^/]+\/?$/.test(location.pathname)
		const original = enCurso && [...document.querySelectorAll('button')].find((b) => b.querySelector('.lucide-book-text') && !b.closest('.wm-cta'))
		if (!original) { if (barra) { barra.remove(); barra = null; if (visor) visor.disconnect() } raiz.style.removeProperty('--wm-cta-h'); return }
		const gratis = ![...document.querySelectorAll('button')].some((b) => b.querySelector('.lucide-credit-card')) &&
			[...document.querySelectorAll('span, div')].some((e) => hoja(e) && [t('Free'), 'Free'].includes(e.textContent.trim()))
		const rotulo = gratis ? t('Enroll me for free') : original.textContent.trim()
		if (!barra) {
			barra = document.createElement('div')
			barra.className = 'wm-cta'
			const b = document.createElement('button')
			b.type = 'button'
			barra.appendChild(b)
			document.body.appendChild(barra)
			visor = new IntersectionObserver(([e]) => barra && barra.classList.toggle('wm-cta-oculta', e.isIntersecting))
			b.addEventListener('click', () => { const o = barra && barra._original; if (o) o.click() })
		}
		barra._original = original
		barra.firstChild.textContent = rotulo
		if (visor) { visor.disconnect(); visor.observe(original) }
		const nav = document.querySelector('nav.pb-safe-0')
		raiz.style.setProperty('--wm-nav-h', (nav ? nav.offsetHeight : 0) + 'px')
	}

	let pendiente = false
	const pasar = () => {
		if (pendiente) return
		pendiente = true
		requestAnimationFrame(() => { pendiente = false; cerrarEstadisticas(); sobrante(); sinPartir(); cta() })
	}
	new MutationObserver(pasar).observe(raiz, { childList: true, subtree: true })
	pasar()
})()
