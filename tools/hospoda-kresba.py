#!/usr/bin/env python3
"""Hlavní kresba zápisu 1: hostinec U Pastorku a za plotem malá koza hostinského.

python3 tools/hospoda-kresba.py  →  img/racice/1-hospoda.svg
Kozu bere z img/racice/1-koza.svg (bez pozadí, trávy a plotu), zmenší ji a postaví za vlastní plaňkový plot.
"""
import os, re

ROOT = os.path.join(os.path.dirname(__file__), "..")
INK = "#2f2c28"
P = "kx1koza-"  # filtry a šrafy sdílíme s kresbou kozy


def line(d, w=2.2, extra=""):
    return (f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" filter="url(#{P}w1)"{extra}/>'
            f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w * .6:.2f}" opacity=".35" stroke-linecap="round" stroke-linejoin="round" filter="url(#{P}w2)"/>')


def shape(d, fill, w=2.2, hatch=None, op=".55"):
    out = f'<path d="{d}" fill="{fill}"/>'
    if hatch: out += f'<path d="{d}" fill="url(#{P}{hatch})" opacity="{op}"/>'
    return out + line(d, w)


koza = open(os.path.join(ROOT, "img/racice/1-koza.svg"), encoding="utf-8").read()
defs = koza[koza.index("<defs>"):koza.index("</defs>") + 7]
telo = koza[koza.index("</defs>") + 7:koza.rindex("</svg>")]
# pryč: dva obdélníky pozadí, žlutá tráva a plot (oba tahy) a žlutý stín pod kozou – prvních 6 prvků
prvky = list(re.finditer(r"<[^>]+>", telo))
telo = telo[prvky[5].end():]
# po zmenšení by čáry kozy byly proti hospodě moc tenké: ztlustit
telo = re.sub(r'stroke-width="([\d.]+)"', lambda m: f'stroke-width="{float(m.group(1)) * 1.6:.2f}"', telo)

b = []
b.append(f'<rect width="200" height="150" fill="#f7f4ec"/><rect width="200" height="150" filter="url(#{P}paper)"/>')
# tráva
b.append(f'<path d="M4 134 C50 128 150 128 196 134 V146 H4Z" fill="url(#{P}yel)" opacity=".5" filter="url(#{P}w2)"/>')

# --- hostinec: přízemní stavení okapem do ulice, valbová střecha, komín ---
roof = "M8 70 L30 34 L112 34 L132 70 Z"
b.append(shape(roof, "#e8dfd0", 2.4, "h1", ".7"))
b.append(line("M18 56 L122 56 M24 46 L117 46", 1))           # řady tašek
b.append(shape("M92 25 L102 25 L102 36 L92 36 Z", "#e3dccd", 2, "h2", ".6"))  # komín
b.append(line("M97 22 C94 19 99 17 96 13", 1.1))               # kouř
wall = "M14 70 L126 70 L126 134 L14 134 Z"
b.append(shape(wall, "#fbf8f1", 2.4))
b.append(f'<path d="M14 126 L126 126 L126 134 L14 134 Z" fill="url(#{P}h2)" opacity=".5"/>')  # sokl
b.append(line("M14 126 L126 126", 1.2))
# štít s nápisem
b.append(shape("M30 76 L110 76 L110 90 L30 90 Z", "#fff", 1.8))
b.append(f'<text x="70" y="86.6" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="8.4" letter-spacing=".6" fill="{INK}">HOSTINEC</text>')
b.append(f'<text x="70" y="98.5" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-style="italic" font-weight="700" font-size="6" fill="{INK}">U Pastorku</text>')
# okna s křížem
for x in (22, 100):
    b.append(shape(f"M{x} 98 L{x + 18} 98 L{x + 18} 118 L{x} 118 Z", "#e9e5db", 2, "h1", ".45"))
    b.append(line(f"M{x + 9} 98 L{x + 9} 118 M{x} 107 L{x + 18} 107", 1.4))
    b.append(line(f"M{x - 2} 119 L{x + 20} 119", 1.8))
# dveře s obloukem
door = "M58 134 L58 108 C58 100 82 100 82 108 L82 134 Z"
b.append(shape(door, "#d9cbb4", 2.2, "h2", ".5"))
b.append(line("M70 103 L70 134", 1.1) + '<circle cx="76" cy="120" r="1.2" fill="%s"/>' % INK)
# vývěsní půllitr na rameni u rohu (jediná žlutá)
b.append(line("M126 76 L138 76 M134 76 L134 80", 1.6))
mug = "M128 80 L138 80 L137 94 L129 94 Z"
b.append(f'<path d="{mug}" fill="#eeb33b"/>' + line(mug, 1.6) + line("M138 83 C142 83 142 90 137.5 90", 1.4))
b.append(f'<path d="M127.5 80 C129 77 132 78 133 79 C134 77 137 77 138.5 80 Z" fill="#fffdf7"/>' + line("M127.5 80 C129 77 132 78 133 79 C134 77 137 77 138.5 80", 1.1))

# --- za hospodou: kopřivy, plaňkový plot a koza ---
for x in (146, 186):
    b.append(line(f"M{x} 134 l-2 -9 M{x} 134 l0 -11 M{x} 134 l3 -8 M{x - 2} 126 l-3 -2 M{x + 3} 127 l3 -2", 1.1))
plot = " ".join(f"M{x} 134 L{x} 116 L{x + 2} 113 L{x + 4} 116 L{x + 4} 134" for x in range(130, 197, 11))
b.append(line("M128 120 L198 120 M128 129 L198 129", 1.2))
b.append(line(plot, 1.1))
# koza před plotem (čáry se zmenšením ztenčí, proto o něco větší měřítko)
b.append(f'<g transform="translate(104 57) scale(.55)">{telo}</g>')

# zem
b.append(line("M4 134 L196 134", 1.8))

svg = (f'<svg data-barvy="1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150" role="img" '
       f'aria-label="Hostinec U Pastorku, za plotem se pase koza hostinského">{defs}{"".join(b)}</svg>\n')
cesta = os.path.join(ROOT, "img/racice/1-hospoda.svg")
open(cesta, "w", encoding="utf-8").write(svg)
print(cesta)
