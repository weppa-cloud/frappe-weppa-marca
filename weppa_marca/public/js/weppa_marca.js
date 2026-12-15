/* Temario con miniaturas y banner del menú. Sobre el SPA de LMS, sin copiarlo:
   solo pone atributos en las filas (el dibujo lo hace temario.css) y agrega el banner. */
(() => {
	// Los rótulos son msgid en inglés: el idioma de cada usuario sale de es.po (__()).
	const t = (texto) => (window.__ ? window.__(texto) : texto)
	const TIPOS = {
		'icon-youtube': ['Video', '▶', 'video'],
		'icon-quiz': ['Quiz', '✓', 'cuestionario'],
		'icon-assignment': ['Assignment', '✎', 'tarea'],
		'icon-code': ['Code exercise', '</>', 'codigo'],
		'icon-list': ['Reading', '≡', 'lectura'],
	}
	const ACCIONES = ['One action', 'Two actions', 'Three actions']
	// Una lección con acciones (weppa_acciones) se rotula por lo que el alumno hará, como en el bloque de la lección.
	const accionesDe = (curso, numero) => {
		const a = (window.weppaAcciones && window.weppaAcciones.lecciones || {})[curso + '/' + numero]
		const n = a ? ['despliegue', 'conecta', 'entrega'].filter((k) => a[k]).length : 0
		return n ? ACCIONES[n - 1] : null
	}
	const cursos = new Map()

	const cursoActual = () => {
		const m = location.pathname.match(/^\/lms\/courses\/([^/]+)\/?$/)
		return m && decodeURIComponent(m[1])
	}

	const pedir = (curso) => {
		if (!cursos.has(curso)) {
			cursos.set(curso, null)
			fetch('/api/method/weppa_marca.temario.temario?course=' + encodeURIComponent(curso), { credentials: 'same-origin' })
				.then((r) => (r.ok ? r.json() : { message: [] }))
				.then((r) => { cursos.set(curso, r.message || []); pintar() })
				.catch(() => cursos.delete(curso))
		}
		return cursos.get(curso)
	}

	const temario = () => {
		const curso = cursoActual()
		const lecciones = curso && pedir(curso)
		if (!lecciones) return
		for (const fila of document.querySelectorAll('[data-testid="outline-lesson"]')) {
			const enlace = fila.firstElementChild
			const texto = enlace && enlace.firstElementChild
			if (!texto) continue
			const numero = ((enlace.getAttribute('href') || '').match(/(\d+-\d+)(?:#.*)?$/) || [])[1]
			const titulo = texto.textContent.trim()
			const l = lecciones.find((x) => x.numero === numero) || lecciones.find((x) => titulo.startsWith(x.titulo))
			if (!l || fila.dataset.wm === l.numero + l.titulo + (window.translatedMessages ? 'i' : 'o')) continue
			const [tipoBase, signo, clase] = TIPOS[l.icono] || TIPOS['icon-list']
			const tipo = t(accionesDe(curso, l.numero) || tipoBase)
			fila.dataset.wm = l.numero + l.titulo + (window.translatedMessages ? 'i' : 'o')
			fila.dataset.wmClase = clase
			fila.dataset.wmSigno = l.video ? '' : signo
			if (l.video) fila.style.setProperty('--wm-video', `url("https://i.ytimg.com/vi/${l.video}/mqdefault.jpg")`)
			else fila.style.removeProperty('--wm-video')
			enlace.dataset.wmTipo = tipo
			texto.dataset.wmN = l.numero.split('-').pop() + '. '
		}
	}

	const enlaceSeguro = (url) => typeof url === 'string' && /^(https:\/\/|\/(?!\/))/.test(url)

	const banner = () => {
		const b = window.weppaBanner
		if (!b || !b.titulo) return
		const menu = document.querySelector('nav[data-slot="sidebar"]')
		if (!menu || menu.querySelector('.wm-banner')) return
		const enlace = menu.querySelector('a[href*="/lms/"], [data-slot="sidebar-item"]')
		const zona = enlace ? enlace.closest('.flex-col') : null
		if (!zona || !zona.parentElement) return
		const caja = document.createElement('aside')
		caja.className = 'wm-banner'
		const poner = (etiqueta, clase, valor) => {
			const e = document.createElement(etiqueta)
			e.className = clase
			e.textContent = valor
			caja.appendChild(e)
			return e
		}
		poner('strong', 'wm-banner-titulo', b.titulo)
		if (b.texto) poner('p', 'wm-banner-texto', b.texto)
		if (b.boton && enlaceSeguro(b.enlace)) poner('a', 'wm-banner-boton', b.boton).href = b.enlace
		zona.insertAdjacentElement('afterend', caja)
	}

	let pendiente = false
	const pintar = () => {
		if (pendiente) return
		pendiente = true
		requestAnimationFrame(() => { pendiente = false; temario(); banner() })
	}

	new MutationObserver(pintar).observe(document.documentElement, { childList: true, subtree: true })
	pintar()
})()
