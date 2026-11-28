#!/usr/bin/env python3
"""Otevřená vrata zbrojnice a v nich stará hasičská Tatra 148 (zepředu).

python3 tools/zbrojnice-tatra.py  →  upraví img/racice/2-zbrojnice.svg na místě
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


def tatra():
    o = [f'<!--tatra--><g id="tatra"><clipPath id="{P}vrata"><path d="{ARCH}"/></clipPath>']
    # tmavý vnitřek garáže
    o.append(f'<path d="{ARCH}" fill="#4a4640"/><path d="{ARCH}" fill="url(#{P}h2)" opacity=".6"/>')
    o.append(f'<g clip-path="url(#{P}vrata)">')
    # kola a stín pod autem
    o.append(f'<ellipse cx="66" cy="140" rx="24" ry="2.2" fill="#2f2c28" opacity=".45"/>')
    for x in (47, 78):
        o.append(sh(f"M{x} 128 h7 v12 h-7 Z", "#2f2c28", .8))
    # kabina
    cab = "M47 103.5 C47 101.6 48.4 100.6 50 100.6 H82 C83.6 100.6 85 101.6 85 103.5 V113 H47 Z"
    o.append(sh(cab, RED, 1.1) + f'<path d="{cab}" fill="url(#{P}h1)" opacity=".35"/>')
    # dělené čelní sklo
    for x0, x1 in ((49.2, 65.2), (66.8, 82.8)):
        win = f"M{x0} 102.6 H{x1} V110.6 H{x0} Z"
        o.append(sh(win, "#cfdad8", .7))
        o.append(f'<path d="M{x0 + 2} 109.6 L{x0 + 7} 103.4" stroke="#fffdf7" stroke-width=".9" opacity=".8"/>')
    # stěrače
    o.append(ln("M57 110.4 L52.5 106.6 M74.6 110.4 L70.1 106.6", .5))
    # maják na střeše
    o.append(sh("M63.6 100.6 C63.6 97.6 68.4 97.6 68.4 100.6 Z", "#4f86c6", .7))
    # zrcátka
    o.append(ln("M47 104 L43.6 104 V109 M85 104 L88.4 104 V109", .7))
    o.append(sh("M42.2 104.6 h2.8 v4.6 h-2.8 Z M87 104.6 h2.8 v4.6 h-2.8 Z", "#5b5750", .5))
    # příď s mřížkou a světly
    front = "M46 113 H86 V127 H46 Z"
    o.append(sh(front, RED, 1.1) + f'<path d="{front}" fill="url(#{P}h1)" opacity=".3"/>')
    o.append(f'<path d="M46 113.2 H86 V115.2 H46 Z" fill="#fffdf7" opacity=".9"/>')  # bílý pruh
    o.append(sh("M55 116.8 H77 V125.4 H55 Z", "#3a3631", .8))
    o.append(ln("M55.6 118.6 H76.4 M55.6 120.6 H76.4 M55.6 122.6 H76.4 M55.6 124.4 H76.4", .45, "#d8d2c4"))
    o.append(f'<text x="66" y="118.4" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="2.3" fill="#fffdf7" letter-spacing=".25">TATRA</text>')
    for cx in (50.4, 81.6):
        o.append(f'<circle cx="{cx}" cy="121.4" r="2.6" fill="#fff6d6"/>' + ln(f"M{cx} 118.8 a2.6 2.6 0 1 0 .1 0 Z", .8))
    # nárazník
    o.append(sh("M44 127 H88 V130.6 H44 Z", "#8a847a", .9))
    o.append(f'<text x="66" y="129.7" text-anchor="middle" font-family="Atkinson Hyperlegible Next, sans-serif" font-weight="700" font-size="2.3" fill="{INK}">SDH</text>')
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
    # Tatru vložit hned za zeď zbrojnice (před okna)
    kotva = '<path d="M30 80 h12 v12 h-12Z M90 80 h12 v12 h-12Z"'
    i = s.index(kotva)
    s = s[:i] + tatra() + s[i:]
    open(CESTA, "w", encoding="utf-8").write(s)
    print(CESTA)


if __name__ == "__main__":
    main()
