/* Aviso de instalación de la app (PWA), discreto.
   LMS 16.7 abre un modal («Install Frappe Learning») en cuanto el navegador dispara
   `beforeinstallprompt`: tapa la inscripción y bloquea el desplazamiento. Este script se carga
   síncrono en el <head>, así que su listener corre antes que el del SPA: toma el evento, corta su
   propagación (el modal de LMS nunca se abre) y ofrece la instalación en una franja pequeña,
   en el flujo de la página, que se puede cerrar y no vuelve a cada visita.
   iPhone no dispara el evento: ahí la franja explica «Compartir > Añadir a pantalla de inicio».
   También marca como mostrado el globo de iOS de LMS (`learningIosInstallPromptShown`).
   Los textos salen de __() (es.po de weppa_marca). */
(() => {
	const CLAVE = 'wmInstalarProximo'
	const VISTO_DIAS = 7 // sin tocarla, vuelve a la semana
	const CERRADO_DIAS = 60 // con ✕, a los dos meses
	const DIA = 864e5

	const leer = (k) => { try { return localStorage.getItem(k) } catch (e) { return null } }
	const guardar = (k, v) => { try { localStorage.setItem(k, v) } catch (e) { /* modo privado */ }}
	const t = (texto) => (window.__ ? window.__(texto) : texto)
	const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
	const instalada = () => navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
	const movil = () => window.matchMedia && window.matchMedia('(max-width: 767px)').matches

	if (ios) guardar('learningIosInstallPromptShown', 'true') // sin el globo de LMS: lo reemplaza nuestra franja

	let evento = null
	let franja = null
	window.addEventListener('beforeinstallprompt', (e) => {
		e.preventDefault()
		e.stopImmediatePropagation() // LMS no abre su modal
		evento = e
		preparar()
	}, true)
	window.addEventListener('appinstalled', () => { evento = null; cerrar(DIA * 3650) })

	const cerrar = (ms) => {
		guardar(CLAVE, String(Date.now() + ms))
		if (franja) { franja.remove(); franja = null }
	}

	const toca = () => !instalada() && movil() && Date.now() >= Number(leer(CLAVE) || 0)

	const pintar = () => {
		if (franja || !toca() || !(evento || ios) || !document.body) return
		franja = document.createElement('div')
		franja.className = 'wm-instalar'
		franja.setAttribute('role', 'region')
		franja.setAttribute('aria-label', t('Install the app'))
		const texto = document.createElement('span')
		texto.className = 'wm-instalar-texto'
		texto.textContent = evento ? t('Get the academy as an app on your phone') : t('To install the app on iPhone: tap Share, then “Add to Home Screen”.')
		franja.appendChild(texto)
		if (evento) {
			const b = document.createElement('button')
			b.type = 'button'
			b.className = 'wm-instalar-boton'
			b.textContent = t('Install app')
			b.addEventListener('click', () => {
				const e = evento
				evento = null
				cerrar(DIA * CERRADO_DIAS)
				if (e) e.prompt()
			})
			franja.appendChild(b)
		}
		const x = document.createElement('button')
		x.type = 'button'
		x.className = 'wm-instalar-cerrar'
		x.setAttribute('aria-label', t('Close'))
		x.textContent = '✕'
		x.addEventListener('click', () => cerrar(DIA * CERRADO_DIAS))
		franja.appendChild(x)
		document.body.insertBefore(franja, document.body.firstChild)
		guardar(CLAVE, String(Date.now() + DIA * VISTO_DIAS))
	}

	// Espera al cuerpo y a las traducciones (hasta 5 s) para no mostrar la franja en inglés y cambiarla.
	let intentos = 0
	function preparar() {
		if (franja) return
		if (!document.body || (!window.translatedMessages && intentos++ < 20)) { setTimeout(preparar, 250); return }
		pintar()
	}
	if (ios) {
		if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', preparar)
		else preparar()
	}
})()
