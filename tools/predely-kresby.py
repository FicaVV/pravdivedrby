#!/usr/bin/env python3
"""Malé kresby tužkou mezi odstavci příběhu (jeden předmět, bez pozadí).

python3 tools/predely-kresby.py  →  img/racice/1-predel-*.svg
Styl jako ostatní kresby: zdvojená roztřesená čára, šrafy, jen trocha žluté.
"""
import math, os, random

INK = "#2f2c28"
OUT = os.path.join(os.path.dirname(__file__), "..", "img", "racice")


def defs(p):
    return (
        f'<defs><filter id="{p}w1"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="3"/>'
        f'<feDisplacementMap in="SourceGraphic" scale="1.4"/></filter>'
        f'<filter id="{p}w2"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="11"/>'
        f'<feDisplacementMap in="SourceGraphic" scale="1.8"/></filter>'
        f'<pattern id="{p}h" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">'
        f'<path d="M0 0 V4" stroke="#55514a" stroke-width=".6"/></pattern>'
        f'<pattern id="{p}x" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">'
        f'<path d="M0 0 V4" stroke="#55514a" stroke-width=".5"/></pattern></defs>'
    )


def line(p, d, w=2.2, fill="none"):
    """Tužková čára: plná + světlejší posunutá kopie."""
    f = f'<path d="{d}" fill="{fill}" stroke="none"/>' if fill != "none" else ""
    return (f + f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" filter="url(#{p}w1)"/>'
            f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w * .6:.2f}" opacity=".35" stroke-linecap="round" stroke-linejoin="round" filter="url(#{p}w2)"/>')


def hatch(p, d, op=".5", pat="h"):
    return f'<path d="{d}" fill="url(#{p}{pat})" opacity="{op}"/>'


def svg(p, body, label, vb="0 0 140 90"):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="{label}">'
            + defs(p) + body + "</svg>\n")


def zub(x0, y0, x1, y1, n, a):
    """Pilovitý okraj listu z (x0,y0) do (x1,y1): n zubů výšky a (kladná = doleva od směru)."""
    pts = []
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy); nx, ny = -dy / L, dx / L
    for k in range(1, n + 1):
        t0 = (k - .5) / n; t1 = k / n
        pts.append(f"L{x0 + dx * t0 + nx * a:.1f} {y0 + dy * t0 + ny * a:.1f}")
        pts.append(f"L{x0 + dx * t1:.1f} {y0 + dy * t1:.1f}")
    return " ".join(pts)


def list_(cx, cy, ang, dl, sir):
    """Kopřivový list: srdčitý základ, pilovité okraje, špička. Vrací (obrys, žilka)."""
    c, s = math.cos(ang), math.sin(ang)
    def P(u, v): return (cx + u * c - v * s, cy + u * s + v * c)
    base = P(0, 0); tip = P(dl, 0)
    l1 = P(dl * .35, -sir); r1 = P(dl * .35, sir)
    d = f"M{base[0]:.1f} {base[1]:.1f} " + zub(*base, *l1, 3, -1.6) + " " + zub(*l1, *tip, 5, -1.8)
    d += " " + zub(*tip, *r1, 5, -1.8) + " " + zub(*r1, *base, 3, -1.6) + " Z"
    vein = f"M{base[0]:.1f} {base[1]:.1f} L{tip[0]:.1f} {tip[1]:.1f}"
    return d, vein


def kopriva():
    p = "pk-"
    b = ""
    b += line(p, "M70 86 C69 70 71 52 70 34 C69.5 26 70 18 71 10", 2.4)
    leaves = [(70, 66, math.radians(200), 34, 11), (70, 62, math.radians(-20), 34, 11),
              (70, 44, math.radians(210), 26, 9), (70, 40, math.radians(-30), 26, 9),
              (70.5, 24, math.radians(235), 17, 6), (70.5, 22, math.radians(-55), 17, 6)]
    for cx, cy, a, dl, s in leaves:
        d, v = list_(cx, cy, a, dl, s)
        b += f'<path d="{d}" fill="#eef0e2"/>' + hatch(p, d, ".45") + line(p, d, 1.8) + line(p, v, .9)
    # chloupky (žahavé)
    random.seed(4)
    for y in range(16, 84, 7):
        side = -1 if (y // 7) % 2 else 1
        b += line(p, f"M{70 + side * .8:.1f} {y} l{side * 3.2:.1f} -2", .7)
    # malé „au“ jiskřičky žahnutí
    b += f'<g stroke="#c2341e" stroke-width="1.6" stroke-linecap="round" fill="none">' \
         f'<path d="M104 30 l5 -3 M106 37 l6 0 M104 44 l5 3"/><path d="M36 30 l-5 -3 M34 37 l-6 0"/></g>'
    return svg(p, b, "Kopřiva")


def kase():
    p = "pa-"
    b = ""
    plate = "M14 62 C14 52 126 52 126 62 C126 76 14 76 14 62 Z"
    b += f'<path d="{plate}" fill="#fffdf7"/>' + line(p, plate, 2.2)
    b += line(p, "M28 63 C30 56 110 56 112 63", 1, )
    b += hatch(p, "M14 62 C14 76 126 76 126 62 C120 72 20 72 14 62 Z", ".55")
    # kopec kaše
    mash = "M30 60 C26 50 34 44 40 46 C40 36 52 32 58 38 C62 30 74 32 74 40 C80 38 84 46 80 52 C84 56 80 62 74 61 Z"
    b += f'<path d="{mash}" fill="#f7e7b5"/>' + hatch(p, "M30 60 C34 54 44 54 50 58 C60 56 70 60 74 61 Z", ".5", "x") + line(p, mash, 2)
    b += line(p, "M44 50 C48 47 52 48 54 51 M60 44 C63 42 66 43 67 46", 1)
    # máslová louže (žlutá)
    b += f'<path d="M50 41 C53 38 60 38 61 42 C59 45 52 45 50 41 Z" fill="#eeb33b" opacity=".85"/>'
    # dva plátky krkovice
    for dx, rot in ((0, -8), (16, 6)):
        sl = "M82 58 C80 50 88 42 100 43 C112 44 116 52 112 59 C106 64 88 64 82 58 Z"
        b += f'<g transform="translate({dx} {-2 + dx * .1}) rotate({rot} 98 53)"><path d="{sl}" fill="#d9b8a8"/>' \
             + hatch(p, sl, ".5") + line(p, sl, 2) + line(p, "M88 52 C94 49 102 49 108 52", 1) + "</g>"
    # hořkost: zvlněné „smrádky“ nad kaší
    b += line(p, "M44 30 C40 26 48 22 44 16 M56 26 C52 22 60 18 56 12 M68 30 C64 26 72 22 68 16", 1.3)
    return svg(p, b, "Talíř bramborové kaše s uzenou krkovicí")


def esus():
    """Vojenský ešus z boku: hliníková „ledvina“ s drátěným uchem, víčko s plochou rukojetí,
    pod pootevřeným víčkem vykukují plátky krkovice a kolečko okurky."""
    p = "pe-"
    b = ""
    # drátěné ucho (za tělem)
    b += line(p, "M44 40 C44 10 98 10 98 40", 1.8)
    b += line(p, "M44 40 l-3 2 M98 40 l3 2", 1.4)
    body = "M40 40 L102 40 L102 76 C102 84 96 86 88 86 L54 86 C46 86 40 84 40 76 Z"
    b += f'<path d="{body}" fill="#d8d8d3"/>' + hatch(p, "M84 40 L102 40 L102 76 C102 84 96 86 88 86 L84 86 Z", ".55")
    # lesk hliníku
    b += '<path d="M50 46 L50 80 M56 46 L56 80" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>'
    b += line(p, body, 2.3)
    # prolis (žlábek) kolem těla
    b += line(p, "M40 50 C60 52 82 52 102 50", 1.1)
    # obsah pod pootevřeným víčkem
    b += f'<path d="M46 40 C46 30 58 28 66 32 C70 30 78 30 80 36 L80 40 Z" fill="#d9b8a8"/>' + hatch(p, "M46 40 C46 30 58 28 66 32 C70 30 78 30 80 36 L80 40 Z", ".45")
    b += line(p, "M46 40 C46 30 58 28 66 32 C70 30 78 30 80 36", 1.7) + line(p, "M52 36 C56 33 62 33 64 35", .9)
    b += '<circle cx="74" cy="37" r="5" fill="#e9efd6"/>' + line(p, "M69 37 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0", 1.3)
    b += f'<g fill="{INK}" opacity=".6"><circle cx="72.5" cy="36" r=".7"/><circle cx="75.6" cy="36.4" r=".7"/><circle cx="74" cy="39" r=".7"/></g>'
    # víčko (mělká miska) pootevřené, s plochou sklopnou rukojetí doprava
    lid = "M40 18 L104 34 L103 41 L38 25 Z"
    b += f'<path d="{lid}" fill="#e6e6e1"/>' + hatch(p, lid, ".3", "x") + line(p, lid, 2.1)
    b += line(p, "M104 35.5 L129 41.8 L128 47 L103 41", 1.9)
    b += '<circle cx="125" cy="43.6" r="1.3" fill="none" stroke="#2f2c28" stroke-width="1"/>'
    # pára
    b += line(p, "M30 22 C27 18 33 15 30 10 M24 30 C21 26 27 23 24 18", 1.2)
    return svg(p, b, "Ešus s krkovicí a okurkovým salátem")


if __name__ == "__main__":
    for nazev, fn in (("kopriva", kopriva), ("kase", kase), ("esus", esus)):
        cesta = os.path.join(OUT, f"1-predel-{nazev}.svg")
        with open(cesta, "w", encoding="utf-8") as f:
            f.write(fn())
        print(cesta)
