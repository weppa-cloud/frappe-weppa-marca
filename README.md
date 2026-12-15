# Academia Weppa (paquete `weppa_marca`)

App de [Frappe](https://frappe.io) que pone la marca de Weppa en la academia de Weppa, hecha con [Frappe LMS](https://github.com/frappe/lms). No es para otros usos: sigue el aspecto del visor de Weppa.

## Qué hace

- **Colores, radios, sombras y tipografía del visor**, en tema claro y oscuro. El CSS se **genera** desde `tokens.css` del visor (`scripts/generar_css.py`); no hay valores copiados a mano. El botón principal usa `--color-accent-fill`, lo completado y el progreso usan `--color-ok` y los enlaces `--color-accent`.
- **Fuentes Outfit y Nunito Sans** (licencia OFL) servidas desde `/assets/weppa_marca/fonts/`.
- **Un `page_renderer`** que agrega el CSS y el `theme-color` al HTML de LMS sin copiarlo (el SPA de LMS no carga `web_include_css`).
- **Un manifiesto PWA** en español y con el color de Weppa (`override_whitelisted_methods` sobre `lms.lms.api.get_pwa_manifest`).

- **Temario con miniaturas** en la página del curso: número, tipo y portada del video (solo si quien mira puede ver la lección).
- **Banner del menú**, apagado por defecto. Se enciende sin reconstruir la imagen:
  `bench --site SITIO set-config -p weppa_banner '{"titulo": "…", "texto": "…", "boton": "…", "enlace": "https://…"}'`
  y se apaga con `"titulo": ""`.

- **Portada del alumno** (`academia.py` + `academia.js`): tarjeta «Continúa donde quedaste» (la matrícula sin terminar más reciente, respetando el candado de lecciones de LMS) y **racha semanal** (semanas seguidas con actividad). LMS 16.7 ya trae la racha *diaria* y las tarjetas «Mis cursos»; esto no las reemplaza.
- **Acciones dentro de la lección**: bloque «Ponlo a trabajar y compruébalo» con hasta tres pasos (desplegar una app en el visor, copiar el mensaje para conectar el agente, entregar la dirección de la app). Se enciende por lección, sin reconstruir la imagen:
  `bench --site SITIO set-config -p weppa_acciones '{"CURSO/1-3": {"despliegue": {"receta": "SLUG", "nombre": "mi-app"}, "conecta": true, "entrega": "ID-DE-LMS-ASSIGNMENT"}}'`
  Ejemplo del módulo 2 (receta elegida por el fundador): `{"despliegue": {"receta": "app-n8n", "nombre": "mi-n8n"}}`. El curso, el número de lección y el ID de la tarea los pone quien lo corre; no hay otros slugs en el repo. Cada paso es opcional. La entrega crea una *LMS Assignment Submission* nativa (la tarea debe ser de tipo URL), así que se califica y cuenta en la racha como cualquier tarea. La dirección del visor (`/apps/new?recipe=&name=&size=`) y el mensaje de conexión salen de weppa-app (`apps/new/page.tsx`, `agent-connect-copy.ts`); si cambian allá, cambian aquí.

- **Arreglos de la vista pública** (`arreglos.css`, `arreglos.js`, `tema.js`, `renderer.py`): sin «Built on Frappe»; el login sigue el tema del sistema (como el SPA); `/lms/statistics` solo para `System Manager` y `Moderator` (el servidor redirige al catálogo; el enlace no se pinta); al visitante se le oculta la insignia «Publicado», «Administrator» como instructor, inscritos por debajo de `weppa_minimo_inscritos` (20 por defecto, `set-config -p weppa_minimo_inscritos N`) y la estrella en 0; objetivos táctiles de 44 px en móvil; un CTA fijo «Inscribirme gratis» en el curso gratuito; descripción de la academia cuando LMS no trae una. Solo oculta en pantalla: no cambia datos.
- **Menú sin ítems vacíos**: Grupos, Trabajos y Estadísticas se ocultan (menú y barra inferior móvil) a quien no es `System Manager`/`Moderator`. Lista: `set-config -p weppa_menu_oculto '["Batches","Jobs"]'` (nombres de LMS en inglés; `[]` los muestra). Solo en pantalla.
- **App instalable (PWA)** (`instalar.js`, `api.py`, `renderer.py`): LMS abre un modal «Install Frappe Learning» al disparar `beforeinstallprompt`, que tapa la inscripción y bloquea el scroll. `instalar.js` (síncrono en `<head>`, antes del SPA) toma el evento, corta su propagación y ofrece «Instalar app» en una franja pequeña en el flujo de la página: se cierra con ✕ (60 días) y, sin tocarla, vuelve a la semana. iPhone no dispara el evento: la franja explica «Compartir > Añadir a pantalla de inicio» y se anula el globo de iOS de LMS. Manifiesto: «Academia Weppa» (traducible), íconos 192/512 y maskable de `weppa-app/branding/icons/app`, `standalone`, `start_url` al catálogo, colores del tema oscuro; `apple-touch-icon` y `apple-mobile-web-app-*` en el `<head>`.
- **Idioma:** ningún texto se fija en español. Las cadenas nuevas son msgid en inglés (`__()`, `_()`) con su traducción en `locale/es.po`; cada usuario ve su idioma. El `.mo` se compila en la imagen.

Las dos últimas, el temario y el banner dependen del HTML de LMS: revisarlas en cada actualización.

## Instalar

Va después de LMS en el `apps.json` de la imagen:

```json
[
  {"url": "https://github.com/frappe/payments", "branch": "version-16"},
  {"url": "https://github.com/frappe/lms", "branch": "v16.7.0"},
  {"url": "https://github.com/weppa-cloud/frappe-weppa-marca", "branch": "main"}
]
```

y en el sitio: `bench --site SITIO install-app weppa_marca` y `bench --site SITIO migrate`.

## Regenerar el CSS

```sh
python3 scripts/generar_css.py RUTA/A/weppa-app/src/app/tokens.css --sha COMMIT
```

## Licencia

AGPL-3.0-or-later, como Frappe y LMS. Las fuentes llevan su licencia OFL (`weppa_marca/public/fonts/`).
