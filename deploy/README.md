# Cambiar el estilo sin reconstruir la imagen

El nginx de la imagen (`ngx_http_sub_module` incluido: `nginx -V` → `--with-http_sub_module`) sirve el CSS desde un ConfigMap y le agrega el `<link>` con `sub_filter`.

1. `deploy/nginx/frappe.conf.template` es la plantilla de frappe_docker de la imagen con dos cambios: `location = /marca/weppa_marca.css` (alias a `/marca/`) y, en `@webserver`, `proxy_set_header Accept-Encoding ""` + `sub_filter '</head>' '<link ... /marca/weppa_marca.css?v=$request_id"></head>'`. El `?v=$request_id` evita la caché de 4 h que pone Cloudflare a los `.css`.
2. Dos ConfigMaps en el namespace de la app: `marca-css` (clave `weppa_marca.css`, montado como **directorio** en `/marca`) y `nginx-plantilla` (clave `frappe.conf.template`, montado con `subPath` en `/templates/nginx/frappe.conf.template`; solo se lee al arrancar el contenedor).
3. Para cambiar un color: regenerar el CSS (`scripts/generar_css.py`), actualizar `marca-css` y reiniciar el `frontend` (anotación nueva en la plantilla del pod). Sin el reinicio, el ConfigMap llega solo, pero tarda ≈1 min (sincronización de kubelet).

Cuando cambie la plantilla de nginx de frappe_docker, hay que volver a sacarla de la imagen y reaplicar los dos cambios.

## Tema: siempre el del sistema

La misma línea de `sub_filter` inyecta un `<script>` que fija `localStorage.themePreference = "system"` en cada carga (pisa una elección manual vieja) y oculta con un `MutationObserver` el ítem «Tema» del menú de usuario y la fila «Modo de color» del móvil. LMS ya escucha `prefers-color-scheme` en vivo (`utils/theme.ts`). Probado con emulación CDP de `prefers-color-scheme` en dos pestañas (visor y academia): cambian a la vez, sin recargar. Sin probar: la hoja de «Modo de color» en un teléfono real. Solo está en la vía de nginx; la imagen no lo trae.
