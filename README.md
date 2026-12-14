# weppa_marca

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

Estas dos dependen del HTML de LMS: revisarlas en cada actualización.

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
