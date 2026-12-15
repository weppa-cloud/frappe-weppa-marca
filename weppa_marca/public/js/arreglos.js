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
				// Instructor genérico: se va el bloque entero (avatar con su inicial, punto separador y nombre),
				// no solo el nombre. Es el primer ancestro que contiene un avatar y casi nada más de texto.
				for (let p = el.parentElement, n = 0; p && n < 6; p = p.parentElement, n++) {
					if (p.textContent.trim().length > texto.length + 3) break
					if (p.querySelector('img, [class*="avatar" i]')) { ocultar(p); break }
				}
				continue
			}
			const m = texto.match(conEtiqueta) || porNumero.map((r) => texto.match(r)).find(Boolean)
			if (m && Number(m[1]) < MINIMO) ocultar(el.closest('.flex.items-center') && el.closest('.flex.items-center').textContent.trim().length < 60 ? el.closest('.flex.items-center') : el)
		}
		// Contadores con icono (tarjeta del catálogo y cabecera): usuarios por debajo del mínimo, estrella en 0.
		for (const icono of document.querySelectorAll('.lucide-users, [class*="lucide-star"], svg[class*="fill-ink-amber"]')) {
			const caja = icono.closest('.relative.z-10') || icono.parentElement
			if (!caja || caja.hasAttribute('data-wm-oculto')) continue
			const numero = parseFloat((caja.textContent.match(/\d+(?:[.,]\d+)?/) || ['0'])[0].replace(',', '.'))
			const sinAporte = icono.classList.contains('lucide-users') ? numero < MINIMO : !(numero > 0)
			if (sinAporte) ocultar(caja.parentElement && caja.parentElement.children.length === 1 ? caja.parentElement : caja)
		}
	}

	// Ítems vacíos del menú y de la barra inferior (Grupos, Trabajos, Estadísticas): solo los ve un administrador.
	// Lista por `weppa_menu_oculto` (nombres de LMS en inglés). Solo oculta en pantalla; las rutas siguen existiendo.
	const menuVacio = () => {
		if (admin) return
		const nombres = Array.isArray((window.weppaOculto || {}).menu) ? window.weppaOculto.menu : []
		const rotulos = nombres.flatMap((x) => [x, t(x)])
		if (!rotulos.length) return
		for (const hoja_ of document.querySelectorAll('nav span, nav a, [data-slot="sidebar"] span, [data-slot="sidebar"] a, [data-slot="sidebar-item"] span')) {
			if (!hoja(hoja_) || hoja_.hasAttribute('data-wm-oculto') || !rotulos.includes(hoja_.textContent.trim())) continue
			const item = hoja_.closest('button, a, [data-slot="sidebar-item"], li')
			if (item && !item.closest('header')) ocultar(item)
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
	// Aparece cuando el botón original sale de la pantalla y se esconde mientras se ve. Un solo observador,
	// que cambia de blanco; el estado inicial se calcula al crear la barra (sin parpadeo). El texto vive
	// siempre en el DOM: `visibility:hidden` lo saca de innerText, por eso una lectura «sin texto» solo
	// significa «escondido porque el botón original se ve».
	let barra = null
	let visor = null
	let blanco = null
	const visible = (el) => {
		const r = el.getBoundingClientRect()
		return r.bottom > 0 && r.top < window.innerHeight
	}
	const quitarCta = () => {
		if (visor) { visor.disconnect(); visor = null }
		blanco = null
		if (barra) { barra.remove(); barra = null }
		raiz.style.removeProperty('--wm-cta-h')
	}
	const cta = () => {
		const enCurso = /^\/[^/]+\/courses\/[^/]+\/?$/.test(location.pathname)
		// Hay dos copias del botón (móvil y escritorio, una con display:none): vale la que se ve.
		const original = enCurso && [...document.querySelectorAll('button')].find((b) => b.querySelector('.lucide-book-text') && !b.closest('.wm-cta') && b.getClientRects().length)
		if (!original) { quitarCta(); return }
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
			b.addEventListener('click', () => { const o = barra && barra._original; if (o) o.click() })
			visor = new IntersectionObserver((entradas) => {
				const e = entradas[entradas.length - 1]
				if (barra && e) barra.classList.toggle('wm-cta-oculta', e.isIntersecting)
			})
		}
		barra._original = original
		if (barra.firstChild.textContent !== rotulo) barra.firstChild.textContent = rotulo
		if (blanco !== original) {
			if (blanco) visor.unobserve(blanco)
			blanco = original
			barra.classList.toggle('wm-cta-oculta', visible(original))
			visor.observe(original)
		}
		const nav = document.querySelector('nav.pb-safe-0')
		raiz.style.setProperty('--wm-nav-h', (nav ? nav.offsetHeight : 0) + 'px')
	}

	let pendiente = false
	const pasar = () => {
		if (pendiente) return
		pendiente = true
		requestAnimationFrame(() => { pendiente = false; cerrarEstadisticas(); sobrante(); menuVacio(); sinPartir(); cta() })
	}
	new MutationObserver(pasar).observe(raiz, { childList: true, subtree: true })
	pasar()
})()
