# Imagen delgada: la imagen de LMS (sin weppa_marca) + solo esta app. Reconstruye en segundos y reutiliza la caché de
# las capas de Frappe y LMS. La imagen completa (Frappe + LMS + esta app) se construye con la receta oficial de
# frappe_docker en .github/workflows/imagen-completa.yml.
ARG BASE=ghcr.io/weppa-cloud/frappe-lms:v16.7.0
FROM ${BASE}
LABEL org.opencontainers.image.source="https://github.com/weppa-cloud/frappe-weppa-marca" \
      org.opencontainers.image.licenses="AGPL-3.0-or-later"
COPY --chown=1000:0 . /home/frappe/frappe-bench/apps/weppa_marca
RUN cd /home/frappe/frappe-bench \
 && chmod -R g=u apps/weppa_marca \
 && ./env/bin/pip install --no-cache-dir --no-deps -e apps/weppa_marca \
 && ln -s /home/frappe/frappe-bench/apps/weppa_marca/weppa_marca/public assets/weppa_marca \
 && ls -1 apps > sites/apps.txt && rm -rf sites/assets && ln -s ../assets sites/assets \
 && bench compile-po-to-mo --app weppa_marca --locale es --force \
 && test -f assets/locale/es/LC_MESSAGES/weppa_marca.mo
