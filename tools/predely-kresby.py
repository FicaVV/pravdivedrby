#!/usr/bin/env python3
"""Malé kresby tužkou mezi odstavci příběhu (jeden předmět, bez pozadí).

python3 tools/predely-kresby.py  →  img/racice/<zápis>-predel-*.svg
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


# ---------- zápis 2: hasičárna ----------
def pullitr():
    p = "p2p-"
    glass = "M48 22 L90 22 L88 80 C88 84 84 86 80 86 L58 86 C54 86 50 84 50 80 Z"
    beer = "M50 34 L88 34 L87.2 80 C87 83 84 85 80 85 L58 85 C54 85 51 83 50.8 80 Z"
    b = f'<path d="{glass}" fill="#fbf8f1"/>' + f'<path d="{beer}" fill="#eeb33b" opacity=".85"/>'
    b += hatch(p, "M78 34 L88 34 L87.2 80 C87 83 84 85 80 85 L78 85 Z", ".5")
    b += line(p, "M90 32 C108 32 110 66 89 68 M89.5 40 C100 40 100 60 89 60", 2.2)
    b += line(p, glass, 2.3)
    for x in (58, 66, 74, 82):  # plošky skla
        b += line(p, f"M{x} 40 C{x - 1} 52 {x - 1} 66 {x} 78", .9)
    foam = "M44 26 C42 18 50 14 55 17 C58 10 70 10 72 16 C76 11 88 12 88 19 C95 19 96 28 89 30 C80 35 56 35 48 33 C42 32 42 28 44 26 Z"
    b += f'<path d="{foam}" fill="#fffdf7"/>' + line(p, foam, 2)
    b += line(p, "M52 24 C55 22 58 23 59 25 M70 22 C73 20 76 21 77 23", .9)
    b += '<g fill="#fffdf7" stroke="#2f2c28" stroke-width=".7"><circle cx="62" cy="50" r="1.4"/><circle cx="70" cy="62" r="1.1"/><circle cx="64" cy="72" r="1.2"/></g>'
    return svg(p, b, "Půllitr vychlazené desítky")


def prilba():
    """Hasičská přilba z 50. let z boku: vysoká černá klenba, mosazný hřeben, kšilt vpředu, delší týlní krempa vzadu."""
    p = "p2h-"
    dome = "M36 64 C32 40 46 18 70 17 C94 18 108 40 104 64 Z"
    b = f'<path d="{dome}" fill="#5b5750"/>' + hatch(p, dome, ".5", "x")
    b += '<path d="M46 40 C50 30 58 24 66 22" stroke="#fffdf7" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".7"/>'  # odlesk
    b += line(p, dome, 2.4)
    # vysoký mosazný hřeben (ploutev) přes temeno
    comb = "M44 34 C50 14 62 6 74 6 C86 6 96 16 98 34 C92 22 84 17 72 17 C60 17 50 23 44 34 Z"
    b += f'<path d="{comb}" fill="#eeb33b"/>' + hatch(p, "M84 9 C92 14 96 23 98 34 C94 26 90 21 84 19 Z", ".55") + line(p, comb, 1.9)
    for x0, y0, x1, y1 in ((52, 24, 50, 17), (60, 19, 59, 10), (68, 17, 68, 7), (77, 17, 78, 7), (86, 19, 88, 11), (93, 25, 95, 19)):
        b += line(p, f"M{x0} {y0} L{x1} {y1}", .9)
    for x, y in ((48, 30), (58, 21), (70, 18), (82, 19), (93, 27)):
        b += f'<circle cx="{x}" cy="{y}" r="1" fill="#2f2c28"/>'
    # krempa: vzadu (vlevo) delší týlní, vpředu (vpravo) kšilt šikmo dolů
    brim = "M18 74 C24 68 30 64 40 64 L100 64 C110 64 118 66 126 72 C120 75 110 73 100 70 L42 70 C34 71 26 74 18 74 Z"
    b += f'<path d="{brim}" fill="#47443e"/>' + line(p, brim, 2.2)
    # mosazná hvězda vpředu
    st = []
    for k in range(10):
        a = math.radians(-90 + k * 36); r = 7 if k % 2 == 0 else 3
        st.append(f"{95 + r * math.cos(a):.1f} {48 + r * math.sin(a):.1f}")
    star = "M" + " L".join(st) + " Z"
    b += f'<path d="{star}" fill="#eeb33b"/>' + line(p, star, 1.3)
    # podbradní řemínek
    b += line(p, "M44 70 C48 82 62 86 74 82", 1.4)
    return svg(p, b, "Hasičská přilba")


# ---------- zápis 3: školka ----------
def budik():
    p = "p3b-"
    b = ""
    b += line(p, "M52 78 L46 86 M88 78 L94 86", 2.2)
    for cx in (50, 90):
        bell = f"M{cx - 11} 30 C{cx - 11} 18 {cx + 11} 18 {cx + 11} 30 Z"
        b += f'<path d="{bell}" fill="#eeb33b" opacity=".9"/>' + line(p, bell, 2)
    b += line(p, "M70 16 L70 24 M66 14 L74 14", 2)
    face = "M70 26 a27 27 0 1 0 .1 0 Z"
    b += f'<path d="{face}" fill="#fbf8f1"/>' + hatch(p, "M88 33 a27 27 0 0 1 -18 47 a24 24 0 0 0 18 -47 Z", ".6") + line(p, face, 2.4)
    for k in range(12):
        a = math.radians(k * 30)
        r1, r2 = 21, (17 if k % 3 == 0 else 19)
        b += line(p, f"M{70 + r1 * math.sin(a):.1f} {53 - r1 * math.cos(a):.1f} L{70 + r2 * math.sin(a):.1f} {53 - r2 * math.cos(a):.1f}", 1.1)
    b += line(p, "M70 53 L70 37 M70 53 L82 58", 2)  # pozdě odpoledne
    b += '<circle cx="70" cy="53" r="2" fill="#2f2c28"/>'
    b += line(p, "M30 40 l-7 -3 M28 50 l-8 0 M30 60 l-7 3 M110 40 l7 -3 M112 50 l8 0 M110 60 l7 3", 1.4)
    return svg(p, b, "Budík zvoní, na syna se zapomnělo")


def stetec():
    p = "p3s-"
    b = ""
    b += '<g transform="translate(-6 4) rotate(-28 70 45)">'
    handle = "M68 4 C72 4 74 8 74 12 L76 40 L64 40 L66 12 C66 8 66 4 68 4 Z"
    b += f'<path d="{handle}" fill="#d9cbb4"/>' + hatch(p, handle, ".5") + line(p, handle, 2)
    b += f'<path d="M62 40 L78 40 L79 50 L61 50 Z" fill="#cfcfc8"/>' + line(p, "M62 40 L78 40 L79 50 L61 50 Z", 2)
    br = "M61 50 L79 50 L82 72 C76 76 64 76 58 72 Z"
    b += f'<path d="{br}" fill="#c2341e"/>' + line(p, br, 2) + line(p, "M64 54 L63 72 M70 54 L70 74 M76 54 L77 72", .8)
    b += "</g>"
    for x, y, l in ((78, 74, 8), (71, 77, 5)):
        drip = f"M{x - 2.5} {y} C{x - 2.5} {y + l} {x + 2.5} {y + l} {x + 2.5} {y} Z"
        b += f'<path d="{drip}" fill="#c2341e"/>'
    b += '<path d="M80 87 C86 83 98 84 100 88 Z" fill="#c2341e" opacity=".85"/>'
    return svg(p, b, "Štětec s červenou barvou na noční nápis")


def barva():
    p = "p3v-"
    b = ""
    can = "M42 34 L98 34 L96 82 C96 86 92 86 88 86 L52 86 C48 86 44 86 44 82 Z"
    b += f'<path d="{can}" fill="#e6e3da"/>' + hatch(p, "M84 34 L98 34 L96 82 C96 86 92 86 88 86 L84 86 Z", ".55") + line(p, can, 2.3)
    b += f'<path d="M48 48 L92 48 L91.5 68 L48.5 68 Z" fill="#fffdf7"/>' + line(p, "M48 48 L92 48 L91.5 68 L48.5 68 Z", 1.4)
    b += f'<text x="70" y="62" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="9" fill="{INK}">ŽLUŤ</text>'
    top = "M42 34 C42 28 98 28 98 34 C98 40 42 40 42 34 Z"
    b += f'<path d="{top}" fill="#eeb33b"/>' + line(p, top, 2)
    b += '<path d="M50 37 C50 44 54 46 54 40 M78 38 C78 48 83 50 83 39 M90 36 C90 42 93 43 93 37" fill="#eeb33b" stroke="#2f2c28" stroke-width="1"/>'
    b += line(p, "M42 34 C42 6 98 6 98 34", 1.6)
    return svg(p, b, "Plechovka žluté barvy")


# ---------- zápis 5: stadion ----------
def mic():
    p = "p5m-"
    b = ""
    ball = "M70 14 a32 32 0 1 0 .1 0 Z"
    b += f'<path d="{ball}" fill="#c9a77f"/>' + hatch(p, "M92 22 a32 32 0 0 1 -22 56 a28 28 0 0 0 22 -56 Z", ".6")
    b += f'<clipPath id="{p}c"><path d="{ball}"/></clipPath><g clip-path="url(#{p}c)">' + line(p, "M36 40 C58 33 82 33 104 40 M36 60 C58 67 82 67 104 60 M58 12 C47 34 47 66 58 88 M82 12 C93 34 93 66 82 88", 1.4) + "</g>"
    b += line(p, ball, 2.4)
    b += line(p, "M64 22 L76 22 M64 26 L76 26 M66 18 L66 30 M70 17 L70 30 M74 18 L74 30", 1.1)
    b += '<path d="M48 30 C52 24 58 21 62 20" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>'
    return svg(p, b, "Kožený fotbalový míč s tkaničkou")


def civka():
    p = "p5c-"
    b = ""
    reel = "M58 12 a30 30 0 1 0 .1 0 Z"
    b += f'<path d="{reel}" fill="#cfd3d6"/>' + line(p, reel, 2.3)
    b += f'<path d="M58 30 a12 12 0 1 0 .1 0 Z" fill="#6b5a3a" opacity=".85"/>' + line(p, "M58 30 a12 12 0 1 0 .1 0 Z", 1.6)
    for k in range(3):
        a = math.radians(k * 120 - 90)
        cx, cy = 58 + 20 * math.cos(a), 42 + 20 * math.sin(a)
        b += f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="5.5" fill="#f7f4ec"/>' + line(p, f"M{cx - 5.5:.1f} {cy:.1f} a5.5 5.5 0 1 0 11 0 a5.5 5.5 0 1 0 -11 0", 1.4)
    b += '<circle cx="58" cy="42" r="3" fill="#f7f4ec" stroke="#2f2c28" stroke-width="1.4"/>'
    # rozcuchaný, přetržený pásek
    b += '<path d="M68 52 C80 64 92 50 100 60 C110 72 90 80 104 84 C116 88 124 72 118 64 C112 56 100 74 112 78 M100 60 C106 52 120 50 124 58" fill="none" stroke="#6b5a3a" stroke-width="2.2" stroke-linecap="round"/>'
    b += line(p, "M122 56 l4 -3 M117 79 l3 3", 1.2)
    return svg(p, b, "Cívka magnetofonového pásku s rozcuchaným páskem")


# ---------- zápis 6: sochy ----------
def holinka():
    p = "p6h-"
    boot = "M52 10 L80 10 L80 56 C80 60 82 62 88 64 L104 70 C112 73 112 84 104 84 L50 84 C46 84 46 80 46 78 L48 30 Z"
    b = f'<path d="{boot}" fill="#4b4d44"/>' + hatch(p, boot, ".4") + line(p, boot, 2.4)
    b += f'<path d="M50 10 L82 10 L82 18 L50 18 Z" fill="#5d5f55"/>' + line(p, "M50 10 L82 10 L82 18 L50 18 Z", 2)
    b += line(p, "M46 78 L112 78", 1.6) + line(p, "M52 84 l4 -6 M62 84 l4 -6 M72 84 l4 -6 M82 84 l4 -6 M92 84 l4 -6", 1)
    b += '<path d="M56 24 L58 60" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>'
    return svg(p, b, "Gumák, ze kterého je odlitek Floriánovy nohy")


# ---------- zápis 7: sokolovna ----------
def kruhy():
    p = "p7k-"
    b = line(p, "M30 6 L110 6", 2.4)
    for x in (52, 88):
        b += f'<path d="M{x - 2} 6 L{x + 2} 6 L{x + 2} 52 L{x - 2} 52 Z" fill="#d9cbb4"/>' + line(p, f"M{x - 2} 6 L{x - 2} 52 M{x + 2} 6 L{x + 2} 52", 1.4)
        ring = f"M{x - 13} 66 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0 Z M{x - 9} 66 a9 9 0 1 1 18 0 a9 9 0 1 1 -18 0 Z"
        b += f'<path d="{ring}" fill="#c49a5a" fill-rule="evenodd"/>' + line(p, ring, 1.6)
        b += line(p, f"M{x - 3} 50 L{x - 3} 55 L{x + 3} 55 L{x + 3} 50", 1.4)
    b += '<path d="M60 26 l4 -4 M80 26 l-4 -4" stroke="#eeb33b" stroke-width="2" stroke-linecap="round"/>'
    return svg(p, b, "Gymnastické kruhy ze sokolovny")


# ---------- zápis 8: obecní úřad ----------
def razitko():
    p = "p8r-"
    b = ""
    b += f'<g transform="rotate(-6 70 70)"><ellipse cx="70" cy="70" rx="44" ry="13" fill="none" stroke="#c2341e" stroke-width="2.2" opacity=".85"/>' \
         f'<text x="70" y="74" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="10" letter-spacing="1" fill="#c2341e" opacity=".85">SCHVÁLENO</text></g>'
    knob = "M60 6 C60 0 80 0 80 6 C80 12 76 14 74 16 L74 30 L66 30 L66 16 C64 14 60 12 60 6 Z"
    b += f'<path d="{knob}" fill="#b8865a"/>' + hatch(p, knob, ".45") + line(p, knob, 2)
    base = "M50 30 L90 30 L90 40 L50 40 Z"
    b += f'<path d="{base}" fill="#d9cbb4"/>' + line(p, base, 2) + f'<path d="M52 40 L88 40 L88 44 L52 44 Z" fill="#c2341e"/>' + line(p, "M52 40 L88 40 L88 44 L52 44 Z", 1.4)
    b += line(p, "M44 50 l-4 3 M96 50 l4 3 M70 50 l0 4", 1.2)
    return svg(p, b, "Úřední razítko Schváleno")


def dudlik():
    p = "p8d-"
    b = ""
    for dx, rot, col in ((-18, -18, "#eeb33b"), (18, 18, "#9cc3e6")):
        g = f'<g transform="translate({dx} 0) rotate({rot} 70 46)">'
        ring = "M70 66 a12 12 0 1 0 .1 0 Z M70 70 a8 8 0 1 1 -.1 0 Z"
        g += f'<path d="M70 56 a12 12 0 1 0 .1 0 Z M70 60 a8 8 0 1 1 -.1 0 Z" fill="{col}" fill-rule="evenodd"/>' + line(p, "M70 56 a12 12 0 1 0 .1 0 Z", 1.8)
        shield = "M50 46 C50 38 90 38 90 46 C90 54 50 54 50 46 Z"
        g += f'<path d="{shield}" fill="{col}"/>' + line(p, shield, 2)
        nip = "M64 42 C62 30 64 16 70 16 C76 16 78 30 76 42 Z"
        g += f'<path d="{nip}" fill="#f2dfb8"/>' + hatch(p, nip, ".3") + line(p, nip, 1.8)
        g += line(p, "M70 52 L70 56", 1.6) + "</g>"
        b += g
    return svg(p, b, "Dva dudlíky, jeden pro každou obec")


KRESBY = {
    1: (("kopriva", kopriva), ("kase", kase), ("esus", esus)),
    2: (("pullitr", pullitr), ("prilba", prilba)),
    3: (("budik", budik), ("stetec", stetec), ("barva", barva)),
    5: (("mic", mic), ("civka", civka)),
    6: (("holinka", holinka),),
    7: (("kruhy", kruhy),),
    8: (("razitko", razitko), ("dudlik", dudlik)),
}


if __name__ == "__main__":
    for zapis, kresby in KRESBY.items():
        for nazev, fn in kresby:
            cesta = os.path.join(OUT, f"{zapis}-predel-{nazev}.svg")
            with open(cesta, "w", encoding="utf-8") as f:
                f.write(fn())
            print(cesta)
