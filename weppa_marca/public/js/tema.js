/* Páginas de Frappe (login, etc.): el tema sigue al sistema, igual que el SPA de LMS.
   Sin esto el login sale claro aunque el LMS esté oscuro. */
(() => {
	const raiz = document.documentElement
	if (raiz.dataset.theme && raiz.dataset.theme !== 'light' && raiz.dataset.theme !== 'dark') return
	const mq = window.matchMedia('(prefers-color-scheme: dark)')
	const aplicar = () => { raiz.dataset.theme = mq.matches ? 'dark' : 'light' }
	aplicar()
	mq.addEventListener('change', aplicar)
})()
