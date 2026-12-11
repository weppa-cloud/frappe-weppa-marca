#!/usr/bin/env python3
"""Genera el CSS de marca y los colores en hex desde tokens.css del visor de Weppa.

Uso:  python3 scripts/generar_css.py RUTA/A/tokens.css [--sha COMMIT]

Nada de los valores se escribe a mano: cada `--color-*`, `--radius-*`, `--font-*` y sombra del visor
se lee de tokens.css, se resuelve a su valor claro y a su valor oscuro (light-dark(claro, oscuro)) y
se publica como `--weppa-*`. Después, `MAPA` solo dice qué variable de frappe-ui toma cada token
del visor. Salidas:
  weppa_marca/public/css/weppa_marca.css   (:root y [data-theme="dark"])
  weppa_marca/colores.py                   (hex para el theme-color y el manifiesto PWA)
"""
import argparse
import math
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
V = "var(--weppa-"


def mezcla(a, pct, b):
    return f"color-mix(in oklch, var(--weppa-{a}) {pct}%, var(--weppa-{b}))"


def v(n):
    return f"var(--weppa-{n})"


# ---- Mapa: variable de frappe-ui -> token del visor (nombre sin el prefijo `--`) -------------------
MAPA = {}


def poner(nombres, valor):
    for n in nombres.split():
        MAPA[n] = valor


# Superficies: página = paper, hojas y tarjetas = sheet, campos y hover = sunken (como el visor).
poner("surface-base", v("color-paper"))
poner("surface-sidebar surface-elevation-1 surface-elevation-2 surface-elevation-3", v("color-sheet"))
poner("surface-gray-1", v("color-sheet"))
poner("surface-gray-2", v("color-sunken"))
poner("surface-gray-3", v("color-rule"))
poner("surface-gray-4", mezcla("color-rule", 70, "color-ink-3"))
poner("surface-gray-5", mezcla("color-rule", 45, "color-ink-3"))
poner("surface-gray-6", mezcla("color-rule", 20, "color-ink-3"))
poner("surface-gray-7", v("color-ink-3"))
# gray-10 es el relleno del botón principal de frappe-ui (Button solid + gray); gray-9 y gray-8 son su hover y su pulsado.
poner("surface-gray-8", mezcla("color-accent-fill", 72, "color-ink"))
poner("surface-gray-9", mezcla("color-accent-fill", 86, "color-ink"))
poner("surface-gray-10", v("color-accent-fill"))
# Texto sobre ese relleno.
poner("ink-base", v("color-on-accent"))
poner("ink-gray-1", v("color-sunken"))
poner("ink-gray-2", v("color-rule"))
poner("ink-gray-3", v("color-edge"))
poner("ink-gray-4", mezcla("color-ink-3", 70, "color-paper"))
poner("ink-gray-5", v("color-ink-3"))
poner("ink-gray-6", v("color-ink-2"))
poner("ink-gray-7", v("color-ink-2"))
poner("ink-gray-8", v("color-ink"))
poner("ink-gray-9", v("color-ink"))
# Bordes: rule decorativo, edge de campos.
poner("outline-base", v("color-paper"))
poner("outline-gray-1 outline-gray-2", v("color-rule"))
poner("outline-gray-3", mezcla("color-rule", 50, "color-edge"))
poner("outline-gray-4 outline-gray-5 outline-gray-6", v("color-edge"))
poner("outline-gray-7 outline-gray-8 outline-gray-9", v("color-ink-3"))
poner("outline-elevation-1 outline-elevation-2", v("color-rule"))
# Enlaces y foco = acento.
poner("ink-blue-link", v("color-accent"))
for i in range(1, 6):
    poner(f"ink-blue-{i}", v("color-accent"))
    poner(f"outline-blue-{i}", v("color-accent"))
poner("focus-outline-default focus-outline-blue", f"2px solid color-mix(in oklch, var(--weppa-color-accent) 70%, transparent)")


def familia(color, tono, suave, lavado):
    """Rellenos suaves, rellenos fuertes (botón) y texto de una familia de estado."""
    poner(f"surface-{color}-1 surface-{color}-2", v(lavado))
    poner(f"surface-{color}-3", v(suave))
    poner(f"surface-{color}-4", mezcla(suave, 60, tono))
    poner(f"surface-{color}-5", mezcla(suave, 30, tono))
    poner(f"surface-{color}-6 surface-{color}-7 surface-{color}-8", v(tono))
    poner(f"surface-{color}-9", mezcla(tono, 80, "color-ink"))
    poner(f"surface-{color}-10", mezcla(tono, 60, "color-ink"))
    for i in range(1, 6):
        poner(f"ink-{color}-{i}", v(tono))
        poner(f"outline-{color}-{i}", v(tono))


familia("blue", "color-accent-fill", "color-accent-soft", "color-accent-wash")
# Completado y progreso = ok; error = fail; advertencia = problem.
familia("green", "color-ok", "color-ok-soft", "color-ok-wash")
familia("red", "color-fail", "color-fail-soft", "color-fail-wash")
for c in ("amber", "yellow", "orange"):
    familia(c, "color-problem", "color-problem-soft", "color-problem-wash")

# Radios: del visor (sm 10, md 16, xl 24, 2xl 28). Los de 0 a 3 y los de píldora no se tocan. Los botones y el menú
# (radius-4) quedan en sm; los campos y las tarjetas (radius-5) en md; las hojas grandes en xl y 2xl.
poner("radius-4", v("radius-sm"))
poner("radius-5", v("radius-md"))
poner("radius-6", v("radius-xl"))
poner("radius-7 radius-8", v("radius-2xl"))
# Sombras de lo que flota.
poner("elevation-md elevation-lg", v("shadow-card"))
poner("elevation-xl elevation-2xl", v("shadow-raised"))

# ---- Lectura de tokens.css ---------------------------------------------------------------------------


def partir_ld(s):
    """Separa los dos argumentos de light-dark(a, b) respetando paréntesis anidados."""
    prof, corte = 0, None
    for i, ch in enumerate(s):
        if ch == "(":
            prof += 1
        elif ch == ")":
            prof -= 1
        elif ch == "," and prof == 0:
            corte = i
            break
    return s[:corte].strip(), s[corte + 1:].strip()


def resolver(valor, tema):
    """Sustituye cada light-dark(a, b) por a (claro) o b (oscuro), también anidado."""
    while True:
        i = valor.find("light-dark(")
        if i < 0:
            return valor.strip()
        j, prof = i + len("light-dark("), 1
        k = j
        while prof:
            prof += {"(": 1, ")": -1}.get(valor[k], 0)
            k += 1
        a, b = partir_ld(valor[j:k - 1])
        valor = valor[:i] + (a if tema == 0 else b) + valor[k:]


def leer_tokens(ruta):
    txt = re.sub(r"/\*.*?\*/", "", Path(ruta).read_text(), flags=re.S)
    bloque = re.search(r":root\s*\{(.*?)\n\}", txt, flags=re.S).group(1)
    tokens = {}
    for m in re.finditer(r"^\s*--([a-z0-9-]+):\s*(.+?);\s*$", bloque, flags=re.M):
        tokens[m.group(1)] = m.group(2)
    return tokens


# ---- oklch -> hex ------------------------------------------------------------------------------------


def oklch_a_hex(s):
    m = re.fullmatch(r"oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)", s.strip())
    if not m:
        return None
    L, C, h = (float(x) for x in m.groups())
    a, b = C * math.cos(math.radians(h)), C * math.sin(math.radians(h))
    l_ = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m_ = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s_ = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    rgb = (
        4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
        -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
        -0.0041960863 * l_ - 0.7034186147 * m_ + 1.7076147010 * s_,
    )

    def gamma(x):
        x = min(1, max(0, x))
        return 12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055

    return "#" + "".join(f"{round(gamma(x) * 255):02X}" for x in rgb)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("tokens")
    ap.add_argument("--sha", default="desconocido", help="commit de weppa-app del que sale tokens.css")
    a = ap.parse_args()
    tok = leer_tokens(a.tokens)
    publicables = [n for n in tok if n.startswith(("color-", "radius-", "font-", "shadow-"))]
    tema = {0: {}, 1: {}}
    for n in publicables:
        for t in (0, 1):
            tema[t][n] = resolver(tok[n], t)
    # variables de los tokens que el mapa usa y que no existan: error claro.
    usados = set(re.findall(r"--weppa-([a-z0-9-]+)", " ".join(MAPA.values())))
    faltan = sorted(usados - set(publicables))
    if faltan:
        sys.exit(f"tokens.css no trae: {', '.join(faltan)}")

    def bloque(t):
        return "\n".join(f"  --weppa-{n}: {tema[t][n]};" for n in publicables)

    mapa = "\n".join(f"  --{k}: {x};" for k, x in MAPA.items())
    css = f"""/* GENERADO por scripts/generar_css.py desde src/app/tokens.css de weppa-app ({a.sha}). No lo edites: cambia el mapa y vuelve a generar. */

@font-face {{ font-family: "Nunito Sans"; font-style: normal; font-weight: 200 1000; font-display: swap;
  src: url("/assets/weppa_marca/fonts/NunitoSans-latin.woff2") format("woff2");
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }}
@font-face {{ font-family: "Outfit"; font-style: normal; font-weight: 100 900; font-display: swap;
  src: url("/assets/weppa_marca/fonts/Outfit-latin.woff2") format("woff2");
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }}

/* Tokens del visor, ya resueltos por tema. */
html:root {{
{bloque(0)}
}}
html:root[data-theme="dark"] {{
{bloque(1)}
}}

/* Mapa a las variables de frappe-ui. `html:root` sube la especificidad sobre :root y [data-theme="dark"] de frappe-ui. */
html:root,
html:root[data-theme="dark"] {{
{mapa}
}}

/* Tipografía: Nunito Sans en la interfaz, Outfit en los títulos. */
html, body, button, input, select, textarea, .font-sans {{ font-family: var(--weppa-font-sans); }}
h1, h2, h3, [class*="text-3xl"], [class*="text-2xl"], [class*="text-xl"], .font-display {{ font-family: var(--weppa-font-display); letter-spacing: -0.015em; }}
code, pre, kbd, samp, .font-mono {{ font-family: var(--weppa-font-mono); }}
html {{ -webkit-font-smoothing: antialiased; }}

/* Avance de un curso o una lección: lo completado y el progreso van en --color-ok, como en el visor. */
[role="progressbar"] > .bg-surface-gray-10,
.h-1 > .bg-surface-gray-10 {{ background-color: var(--weppa-color-ok); }}

/* Botón principal: el halo de lo activo del visor (solo se ve en oscuro). */
button.bg-surface-gray-10, a.bg-surface-gray-10 {{ box-shadow: var(--weppa-shadow-glow); }}

/* Enlaces del contenido de una lección (sin clase) = acento. */
a:not([class]) {{ color: var(--weppa-color-accent); }}

/* Bloques de código de una lección: el color de la consola del visor. */
pre.codeBoxHolder {{ background-color: var(--weppa-color-console) !important; }}
.codeBoxHolder .codeBoxTextArea {{ background-color: var(--weppa-color-console) !important; color: var(--weppa-color-on-console); border-radius: var(--weppa-radius-md); }}
"""
    destino = RAIZ / "weppa_marca" / "public" / "css" / "weppa_marca.css"
    destino.write_text(css)
    hexes = {}
    for t, nombre in ((0, "claro"), (1, "oscuro")):
        hexes[nombre] = {n[len("color-"):]: oklch_a_hex(tema[t][n]) for n in publicables if n.startswith("color-") and oklch_a_hex(tema[t][n])}
    py = '"""GENERADO por scripts/generar_css.py (colores del visor en hex). No lo edites."""\n\nCOLORES = {\n'
    for nombre in hexes:
        py += f'\t"{nombre}": {{\n' + "".join(f'\t\t"{k}": "{x}",\n' for k, x in hexes[nombre].items()) + "\t},\n"
    py += "}\n"
    (RAIZ / "weppa_marca" / "colores.py").write_text(py)
    print(f"{len(MAPA)} variables de frappe-ui mapeadas; {len(publicables)} tokens del visor; css {len(css)} bytes")


main()
