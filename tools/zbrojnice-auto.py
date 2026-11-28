#!/usr/bin/env python3
"""Otevřená vrata zbrojnice a v nich dobová hasičská Praga RN (zepředu, kapota a blatníky jako v 50. letech).

python3 tools/zbrojnice-auto.py  →  upraví img/racice/2-zbrojnice.svg na místě
Zavřená vrata (oblouk M40 140 V104 Q66 86 92 104 V140Z) nahradí tmavým vnitřkem, odklopenými křídly
a autem. Jde spustit opakovaně (skupina id="tatra" se jen přepíše).
"""
import os, re

INK = "#2f2c28"
RED = "#c2341e"
P = "kx2zbrojnice-"
CESTA = os.path.join(os.path.dirname(__file__), "..", "img", "racice", "2-zbrojnice.svg")
ARCH = "M40 140 V104 Q66 86 92 104 V140Z"


def ln(d, w=1.0, col=INK, extra=""):
    return (f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w:.2f}" stroke-linecap="round" stroke-linejoin="round" filter="url(#{P}w1)"{extra}/>'
            f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w * .7:.2f}" opacity=".35" stroke-linecap="round" stroke-linejoin="round" filter="url(#{P}w2)"/>')


def sh(d, fill, w=1.0, extra=""):
    return f'<path d="{d}" fill="{fill}"{extra}/>' + ln(d, w)


def auto():
    o = [f'<!--tatra--><g id="tatra"><clipPath id="{P}vrata"><path d="{ARCH}"/></clipPath>']
    # tmavý vnitřek garáže
    o.append(f'<path d="{ARCH}" fill="#4a4640"/><path d="{ARCH}" fill="url(#{P}h2)" opacity=".6"/>')
    o.append(f'<g clip-path="url(#{P}vrata)">')
    # stín a kola
    o.append(f'<ellipse cx="66" cy="140" rx="24" ry="2.2" fill="#2f2c28" opacity=".45"/>')
    for x in (46.5, 79.5):
        o.append(sh(f"M{x} 127 h6 v13 h-6 Z", "#2f2c28", .8))
    # kabina vzadu: širší, s děleným oknem; na střeše žebřík a zvon
    cab = "M48 112 V101 C48 99 49.4 98 51 98 H81 C82.6 98 84 99 84 101 V112 Z"
    o.append(sh(cab, RED, 1.1) + f'<path d="{cab}" fill="url(#{P}h1)" opacity=".3"/>')
    for x0, x1 in ((50.4, 65.2), (66.8, 81.6)):
        win = f"M{x0} 100.4 H{x1} V107.6 H{x0} Z"
        o.append(sh(win, "#cfdad8", .7))
        o.append(f'<path d="M{x0 + 2} 106.8 L{x0 + 6.5} 101.2" stroke="#fffdf7" stroke-width=".9" opacity=".8"/>')
    o.append(sh("M47 96.2 H85 V98 H47 Z", "#c9c2b4", .6))  # žebřík na střeše (z čela)
    o.append(ln("M52 96.2 V98 M58 96.2 V98 M64 96.2 V98 M70 96.2 V98 M76 96.2 V98 M82 96.2 V98", .4))
    o.append(sh("M80.6 101 C80.6 98.8 84.6 98.8 84.6 101 L85 102.4 H80.2 Z", "#eeb33b", .6))  # zvon u kabiny
    # oblé blatníky se světly nahoře
    for d in ("M44 128 V119 C44 114 47 112 51 112 C55 112 57 114 57 119 V128 Z",
              "M75 128 V119 C75 114 77 112 81 112 C85 112 88 114 88 119 V128 Z"):
        o.append(sh(d, RED, 1.0) + f'<path d="{d}" fill="url(#{P}h1)" opacity=".3"/>')
    for cx in (50.5, 81.5):
        o.append(f'<circle cx="{cx}" cy="112.6" r="3" fill="#fff6d6"/>' + ln(f"M{cx} 109.6 a3 3 0 1 0 .1 0 Z", .8))
        o.append(ln(f"M{cx - 1.6} 116 V118", .6))
    # úzká kapota s mřížkou ze svislých lišt a znakem PRAGA
    hood = "M57 128 V112.6 C57 109.6 59 108.4 61 108.4 H71 C73 108.4 75 109.6 75 112.6 V128 Z"
    o.append(sh(hood, RED, 1.1) + f'<path d="{hood}" fill="url(#{P}h1)" opacity=".3"/>')
    o.append(sh("M60 113.6 C60 112 61 111.4 62.4 111.4 H69.6 C71 111.4 72 112 72 113.6 V126 H60 Z", "#3a3631", .7))
    o.append(ln("M62 112.4 V125.4 M64 111.8 V125.4 M66 111.6 V125.4 M68 111.8 V125.4 M70 112.4 V125.4", .45, "#d8d2c4"))
    o.append(f'<path d="M62.6 109.4 H69.4 V111 H62.6 Z" fill="#eeb33b"/>')
    o.append(f'<text x="66" y="110.7" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="1.7" fill="{INK}">PRAGA</text>')
    # nárazník
    o.append(sh("M42 128 H90 V131.4 H42 Z", "#8a847a", .9))
    o.append('</g>')
    o.append(ln(ARCH, 1.0))
    # odklopená křídla vrat (z boku, opřená o zeď)
    for d in ("M40 140 V104 L33 106.5 V141 Z", "M92 140 V104 L99 106.5 V141 Z"):
        o.append(f'<path d="{d}" fill="#f6dcc9"/><path d="{d}" fill="url(#{P}h1)" opacity=".5"/>' + ln(d, .9, RED))
    o.append('</g><!--/tatra-->')
    return "".join(o)


def main():
    s = open(CESTA, encoding="utf-8").read()
    s = re.sub(r'<!--tatra-->.*?<!--/tatra-->', "", s, flags=re.S)
    if '<g id="tatra">' in s:
        raise SystemExit("nepodařilo se odstranit starou Tatru")
    # zavřená vrata pryč (oblouk se šrafou a svislá spára)
    n0 = len(s)
    s = re.sub(r'<path d="' + re.escape(ARCH) + r'"[^>]*/>', "", s)
    s = re.sub(r'<path d="M66 92 V140"[^>]*/>', "", s)
    if len(s) == n0:
        print("vrata už byla odstraněná")
    # auto vložit hned za zeď zbrojnice (před okna)
    kotva = '<path d="M30 80 h12 v12 h-12Z M90 80 h12 v12 h-12Z"'
    i = s.index(kotva)
    s = s[:i] + auto() + s[i:]
    open(CESTA, "w", encoding="utf-8").write(s)
    print(CESTA)


if __name__ == "__main__":
    main()
