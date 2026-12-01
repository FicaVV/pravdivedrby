// Kresby pro stanoviště 6 (sochy sv. Floriána a Vendelína).
// Spuštění: node tools/florian-kresby.mjs
//  - img/racice/6-florian-pred.svg  před hrou: Florián bez nohou, úlomky v trávě, stopy smyku
//  - img/racice/6-florian.svg       po hře: Florián v gumácích
//  - img/racice/6-predel-moskvic.svg  malý předěl: Moskvič hlídky s majákem (funkce moskvic() kreslí starší velký obrázek, nepoužívá se)
// Florián stojí na pilíři v zídce před domem, Vendelín (přes cestu) v kresbě není.
import { writeFileSync } from "node:fs";
const R = (p) => new URL("../" + p, import.meta.url);
const INK = "#2f2c28";
const f1 = (n) => (Math.round(n * 10) / 10).toString();

function kit(P) {
  const defs = `<filter id="${P}w1"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="1.4"/></filter><filter id="${P}w2"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="11"/><feDisplacementMap in="SourceGraphic" scale="1.8"/></filter><filter id="${P}paper"><feTurbulence baseFrequency=".8" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 .4  0 0 0 0 .38  0 0 0 0 .33  0 0 0 .07 0"/></filter>` +
    `<pattern id="${P}h1" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0 V4" stroke="#55514a" stroke-width=".7"/></pattern>` +
    `<pattern id="${P}h2" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-42)"><path d="M0 0 V4" stroke="#55514a" stroke-width=".6"/></pattern>` +
    `<pattern id="${P}scrib" width="8" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><path d="M0 4 L2 0 L4 4 L6 0 L8 4" fill="none" stroke="#4a4640" stroke-width=".8"/></pattern>` +
    `<pattern id="${P}yel" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><path d="M0 0 V3" stroke="#f0b800" stroke-width="1.5"/></pattern>` +
    `<pattern id="${P}cr" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><path d="M0 0 V3" stroke="#c2341e" stroke-width="1.15"/></pattern>` +
    `<pattern id="${P}cb" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(25)"><path d="M0 0 V3" stroke="#4f86c6" stroke-width="1.15"/></pattern>` +
    `<pattern id="${P}gr" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(70)"><path d="M0 0 V3.2" stroke="#8fae6a" stroke-width="1.1"/></pattern>` +
    `<pattern id="${P}st" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M1 1 h.1 M3.5 3 h.1 M2 4.2 h.1" stroke="#8b857a" stroke-width=".8" stroke-linecap="round"/></pattern>`;
  const ln = (d, w = 1, c = INK, extra = "") =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round" filter="url(#${P}w1)"${extra}/>` +
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f1(w * 0.7)}" opacity=".35" stroke-linecap="round" stroke-linejoin="round" filter="url(#${P}w2)"/>`;
  const fill = (d, f, o = 1, flt = "") => `<path d="${d}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ""}${flt ? ` filter="url(#${P}${flt})"` : ""}/>`;
  const shape = (d, f, w = 1, hatch, ho = 0.55) => fill(d, f) + (hatch ? fill(d, `url(#${P}${hatch})`, ho) : "") + ln(d, w);
  const kruh = (x, y, r) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const papir = `<rect width="200" height="150" fill="#f7f4ec"/><rect width="200" height="150" filter="url(#${P}paper)"/>`;
  return { defs, ln, fill, shape, kruh, papir, P };
}

// ================= sochy =================
const K = kit("kx6fl-");
const { ln, fill, shape, kruh } = K;
const KAMEN = "#efebe2";

// podstavec: originál je kolem bodu (0,0) = spodní hrana, výška 33
function podstavec(napis) {
  if (napis === "pilir") {
    // hranolový pilíř zapuštěný do zídky (jako u skutečné sochy)
    let t = shape("M-19 0 H19 V-4 H-19 Z", KAMEN, 1, "h2", 0.3);
    t += shape("M-16 -4 V-27 H16 V-4 Z", KAMEN, 1, "h2", 0.18);
    t += shape("M-18.5 -27 H18.5 V-30 L16.5 -33 H-16.5 L-18.5 -30 Z", KAMEN, 1, "h2", 0.3);
    t += ln("M-11 -23 H11 V-9 H-11 Z", 0.5, INK, ' opacity=".7"');
    return t;
  }
  let s = shape("M-24 0 H24 V-6 H-24 Z", KAMEN, 1, "h2", 0.3);
  s += shape("M-18 -6 V-28 H18 V-6 Z", KAMEN, 1);
  s += shape("M-21.5 -28 H21.5 V-33 H-21.5 Z", KAMEN, 1, "h2", 0.3);
  s += ln("M-13 -24 H13 V-11 H-13 Z", 0.6);
  s += `<text x="0" y="-15.6" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="5.2" letter-spacing=".4" fill="${INK}" filter="url(#${K.P}w1)">${napis}</text>`;
  return s;
}

// sv. Florián: římský voják, přilba s chocholem, plášť, vědro a prapor, u nohou hořící domek
function florian(nohy, pilir) {
  let s = podstavec(pilir ? "pilir" : "S. FLORIAN");
  // plášť za zády
  s += shape("M7 -84 C19 -80 22 -64 17 -50 L10 -56 Z", "#f6e2da", 1, "cr", 0.75);
  // nohy
  if (nohy === "gumaky") {
    const boot = (m) => {
      const x = (v) => f1(m * v);
      return `M${x(2)} -56 H${x(9)} V-38 C${x(9)} -36 ${x(13)} -35.6 ${x(13.5)} -33 H${x(1.6)} C${x(1.6)} -35 ${x(2)} -36.5 ${x(2)} -38 Z`;
    };
    for (const m of [-1, 1]) {
      s += shape(boot(m), "#3b3935", 1);
      s += ln(`M${f1(m * 3.4)} -54 V-40`, 0.6, "#bdb7ab");
      s += ln(`M${f1(m * 1.8)} -52.5 H${f1(m * 9.2)}`, 0.6, "#bdb7ab");
    }
  } else if (nohy === "cele") {
    // původní kamenné nohy v sandálech
    for (const m of [-1, 1]) {
      const x = (v) => f1(m * v);
      s += shape(`M${x(2.4)} -56 H${x(8.6)} L${x(8)} -37 C${x(10.5)} -36 ${x(12)} -34.6 ${x(12)} -33 H${x(2)} L${x(3)} -37 Z`, KAMEN, 1);
      s += ln(`M${x(3)} -40 H${x(8)} M${x(3)} -44 H${x(8.2)}`, 0.5);
    }
  } else {
    // pahýly nad koleny, odlomené zubatě
    for (const m of [-1, 1]) {
      const x = (v) => f1(m * v);
      s += shape(`M${x(2)} -56 H${x(9)} V-51 L${x(7.5)} -52.6 L${x(6)} -50.4 L${x(4)} -52.8 L${x(2)} -50.8 Z`, KAMEN, 0.9);
    }
    // na podstavci zbyly jen chodidla
    s += shape("M-10.5 -33 C-11 -35.5 -9.5 -36.5 -8 -36.5 L-6.5 -35 L-4.8 -37 L-3 -35.4 C-2.5 -34 -2.4 -33.5 -2.4 -33 Z", KAMEN, 0.8);
    s += shape("M10.5 -33 C11 -35.5 9.5 -36.5 8 -36.5 L6.5 -35 L4.8 -37 L3 -35.4 C2.5 -34 2.4 -33.5 2.4 -33 Z", KAMEN, 0.8);
  }
  // sukně z pásků (pteryges)
  s += shape("M-11 -56 L-9 -67 H9 L11 -56 Z", KAMEN, 1);
  s += ln("M-6.5 -56.3 L-5.8 -66 M-2.2 -56 V-66.5 M2.2 -56 V-66.5 M6.5 -56.3 L5.8 -66", 0.6);
  // pancíř
  s += shape("M-9 -67 L-10.5 -84 C-6 -86.5 6 -86.5 10.5 -84 L9 -67 Z", KAMEN, 1, "h1", 0.25);
  s += ln("M-9.4 -70 C-4 -71.2 4 -71.2 9.4 -70 M-5 -80 C-3 -77.5 3 -77.5 5 -80", 0.6);
  // levá ruka s vědrem, voda na domek
  s += shape("M-9 -84.6 C-14.6 -80.6 -17.4 -74.6 -18.8 -68.6 L-15.4 -67.8 C-14.4 -72.6 -12 -77 -8.4 -79.6 Z", KAMEN, 0.9);
  s += `<g transform="rotate(-38 -19 -64)">` + shape("M-23 -67 H-15 L-16 -60 H-22 Z", "#e9e5db", 0.9, "h2", 0.4) + ln("M-23 -67 C-21 -71 -17 -71 -15 -67", 0.6) + "</g>";
  s += fill("M-23.6 -61 C-26 -55 -24 -47 -21 -43 C-22 -48 -22.6 -55 -20.5 -60 Z", "url(#kx6fl-cb)", 0.9);
  s += ln("M-23.6 -61 C-26 -55 -24 -47 -21 -43 M-21.6 -59 C-22.4 -54 -21.6 -49 -19.8 -45", 0.5, "#4f86c6");
  // hořící domek u nohou
  s += shape("M-19.5 -33 V-39 H-12.5 V-33 Z", "#fbfaf6", 0.8) + shape("M-20.6 -39 L-16 -43.4 L-11.4 -39 Z", "#f4e2d8", 0.8, "cr");
  s += fill("M-14.5 -42 C-15.5 -45 -13.5 -46 -12.6 -48.5 C-12 -46 -10.5 -45 -11.6 -42 Z", "url(#kx6fl-yel)", 0.95) + ln("M-14.5 -42 C-15.5 -45 -13.5 -46 -12.6 -48.5 C-12 -46 -10.5 -45 -11.6 -42", 0.5, "#c2341e");
  // pravá ruka s praporem
  s += ln("M16.5 -40 L16.9 -114", 1.2);
  s += shape("M16.5 -114 C22 -112 27 -114 33 -111 C28 -108 30 -104 33 -101 C27 -103 22 -101 16.5 -103 Z", "#f6e2da", 0.9, "cr", 0.8);
  s += shape("M8.4 -85.4 C12 -86.4 14.6 -88 15.6 -91.4 L18.6 -90 C17.6 -85.4 13.6 -81.6 9 -80.2 Z", KAMEN, 0.9);
  s += shape(kruh(16.8, -90.2, 2.4), KAMEN, 0.9) + ln("M14.6 -91.4 H19 M14.6 -89 H19", 0.4);
  // hlava a přilba s chocholem
  s += shape(kruh(0, -90.5, 5.4), KAMEN, 1);
  s += ln("M-2 -91 h.1 M2 -91 h.1", 1.3) + ln("M-1.4 -87.6 C-.5 -87 .5 -87 1.4 -87.6", 0.5);
  s += shape("M-6 -92 C-6 -99.5 6 -99.5 6 -92 Z", "#e9e5db", 0.9, "h2", 0.45);
  s += shape("M-5 -97.5 C-6 -104 3 -107 9 -102 C5 -102.5 1 -101 -1 -98 Z", "#f6e2da", 0.8, "cr", 0.85);
  return s;
}

// sv. Vendelín: pastýř v plášti, klobouk, hůl s háčkem, ovečka u nohou
function vendelin() {
  let s = podstavec("S. VENDELIN");
  // hábit
  s += shape("M-11.5 -33 C-11 -50 -10 -66 -9 -80 C-5 -83 5 -83 9 -80 C10 -66 11 -50 11.5 -33 Z", KAMEN, 1);
  s += ln("M-5 -34 C-5 -50 -4 -64 -3 -76 M4 -34 C3.6 -48 3 -62 2.6 -74", 0.6);
  // plášť přes rameno
  s += shape("M-9 -80 C-15 -70 -15 -52 -12.5 -38 L-8 -44 C-8.6 -58 -7.4 -70 -5 -78 Z", "#e7eef7", 0.9, "cb", 0.6);
  // ruka a pastýřská hůl
  s += ln("M8 -76 C11 -72 13 -70 14.6 -68", 2.6) + ln("M8 -76 C11 -72 13 -70 14.6 -68", 1.4, KAMEN);
  s += ln("M15 -34 V-100 C15 -107 23 -107 23 -101 C23 -98 21 -97 20 -98", 1.1);
  // hlava, vousy, klobouk
  s += shape(kruh(0, -87, 5.2), KAMEN, 1);
  s += shape("M-4.4 -85 C-4 -80 4 -80 4.4 -85 C2 -83.6 -2 -83.6 -4.4 -85 Z", "#e9e5db", 0.7, "h2", 0.5);
  s += ln("M-2 -88 h.1 M2 -88 h.1", 1.3);
  s += shape("M-12 -91 C-6 -94.6 6 -94.6 12 -91 C6 -89.4 -6 -89.4 -12 -91 Z", "#e9e5db", 0.9, "h1", 0.4);
  s += shape("M-5.5 -92.5 C-5.5 -99 5.5 -99 5.5 -92.5 Z", "#e9e5db", 0.9, "h1", 0.4);
  // ovečka na podstavci
  s += shape("M-20 -36 C-22 -40 -18 -43.5 -15 -42 C-13 -45 -8 -44 -8 -40.6 C-5.6 -40 -6 -35.6 -8.4 -35.6 H-18 C-20 -35.6 -21 -35 -20 -36 Z", "#fbfaf6", 0.8, "scrib", 0.35);
  s += shape("M-21.5 -40.5 C-24 -40.5 -24.4 -37 -22 -36.6 C-21 -37 -20.6 -39.4 -21.5 -40.5 Z", "#55514a", 0.6);
  s += ln("M-17 -35.6 V-33 M-11 -35.6 V-33", 0.8);
  return s;
}

// poklice z Moskviče, ležící v trávě
function poklice(x, y) {
  return shape(`M${x - 5} ${y} C${x - 5} ${y - 3} ${x + 5} ${y - 3} ${x + 5} ${y} C${x + 5} ${y + 2.2} ${x - 5} ${y + 2.2} ${x - 5} ${y} Z`, "#e3e6ea", 0.8, "h1", 0.3) +
    ln(`M${x - 2} ${y - 0.4} C${x - 1} ${y - 1.4} ${x + 1} ${y - 1.4} ${x + 2} ${y - 0.4}`, 0.5);
}

// kamenná šiška na sloupku zídky
function siska(x, y) {
  let s = shape(`M${x - 7} ${y} H${x + 7} V${y - 16} H${x - 7} Z`, KAMEN, 1, "h2", 0.2);
  s += shape(`M${x - 8.5} ${y - 16} H${x + 8.5} V${y - 19} H${x - 8.5} Z`, KAMEN, 0.9);
  s += shape(`M${x - 5} ${y - 19} C${x - 7} ${y - 25} ${x - 3} ${y - 32} ${x} ${y - 34} C${x + 3} ${y - 32} ${x + 7} ${y - 25} ${x + 5} ${y - 19} Z`, KAMEN, 0.9);
  s += ln(`M${x - 4.6} ${y - 23} L${x} ${y - 20} L${x + 4.6} ${y - 23} M${x - 4.4} ${y - 27.5} L${x} ${y - 24.5} L${x + 4.4} ${y - 27.5} M${x - 2.6} ${y - 31} L${x} ${y - 29} L${x + 2.6} ${y - 31}`, 0.5);
  return s;
}

function socha(pred) {
  let s = K.papir;
  // obloha a kopce (Drahanská vrchovina za vsí)
  s += ln("M18 20 C20 14 27 14 29 19 C35 17 39 22 35 25 H18 C14 24 15 20 18 20 Z", 0.8);
  s += fill("M120 72 C140 58 170 50 200 52 V80 H120 Z", "url(#kx6fl-scrib)", 0.25, "w2");
  s += ln("M118 72 C140 58 170 50 200 52", 0.8);
  s += fill("M0 66 C20 60 40 60 60 64 V80 H0 Z", "url(#kx6fl-scrib)", 0.22, "w2");
  s += ln("M0 66 C20 60 40 60 60 64", 0.7);
  // dům za zídkou: valbová střecha, okno, dveře
  s += shape("M58 96 V64 H176 V96 Z", "#f7ead8", 1.1);
  s += shape("M52 64 L82 40 H150 L182 64 Z", "#f4e2d8", 1.1, "cr", 0.35);
  s += ln("M82 40 L92 64 M150 40 L140 64", 0.5, INK, ' opacity=".5"');
  s += shape("M86 36 h5 v6 h-5 Z M140 34 h5 v7 h-5 Z", "#f4e2d8", 0.8);
  s += shape("M66 72 H86 V88 H66 Z", "#e8eef4", 0.9) + ln("M76 72 V88 M66 80 H86", 0.6);
  s += shape("M146 70 H158 V96 H146 Z", "#e9dcc6", 0.9, "h1", 0.3) + ln("M155.6 83 h.1", 1.4);
  s += shape("M163 72 H172 V86 H163 Z", "#e8eef4", 0.8) + ln("M167.5 72 V86", 0.5);
  // keř vlevo a dům sousedů
  s += shape("M0 100 C0 86 10 80 22 84 C32 80 46 86 46 100 Z", "#f9f7f1", 0.9, "scrib", 0.5);
  s += shape("M176 96 V70 H200 V96 Z", "#fbfaf6", 0.9) + shape("M176 70 L188 58 L200 66 V70 Z", "#f4e2d8", 0.9, "cr", 0.7);
  // nízká zídka se sloupky a šiškami
  s += shape("M40 112 V99 H192 V112 Z", KAMEN, 1, "h2", 0.15);
  s += ln("M40 99 H192", 1.4);
  s += siska(60, 112) + siska(172, 112);
  // Florián na pilíři uprostřed zídky
  s += `<g transform="translate(116 114) scale(.92)">${florian(pred ? "pahyly" : "gumaky", true)}</g>`;
  // silnice v popředí
  s += fill("M0 112 H200 V150 H0 Z", "#ebe7df");
  s += fill("M0 112 H200 V118 H0 Z", "url(#kx6fl-st)", 1);
  s += ln("M0 118 C60 117.4 140 117.4 200 118", 0.6, INK, ' opacity=".5"');
  s += ln("M0 112 H40 M192 112 H200", 0.9);
  s += fill("M0 140 C40 137 90 138 130 141 V150 H0 Z", "url(#kx6fl-gr)", 0.35, "w2");
  if (pred) {
    // stopy smyku přes silnici až k pilíři
    s += ln("M200 140 C176 138 150 132 132 122 C126 119 122 117 118 115", 1.6, "#55514a", ' opacity=".85"');
    s += ln("M200 132 C182 130 162 126 146 120 C140 118 136 116 132 115", 1.6, "#55514a", ' opacity=".85"');
    // úlomky nohou na krajnici a v silnici
    s += `<g transform="translate(92 122) rotate(-80)">` + shape("M0 0 L1.5 1.6 L3.4 -.4 L5.2 1.4 L7 0 L7.4 -16 C10 -17 11.6 -18.4 11.6 -20 H-.4 L.6 -16 Z", KAMEN, 1, "h2", 0.3) + ln("M.6 -16 H7.4 M.4 -12 H7.2", 0.5) + "</g>";
    s += `<g transform="translate(150 128) rotate(-104)">` + shape("M0 0 H7 V-10 L5 -11.6 L3.4 -9.6 L1.6 -11.2 L0 -10 Z", KAMEN, 0.9) + "</g>";
    s += shape("M110 126 l3 -2.6 l3 .8 l-1 2.4 Z M126 131 l2 -2 l2.4 1 l-1 1.6 Z M101 118 l2 -1.4 l1.6 1.4 Z", KAMEN, 0.6);
  }
  s += poklice(176, 142);
  s += ln("M60 150 l1 -4 l2 4 M188 150 l1 -4 l2 4", 0.6);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><defs>${K.defs}</defs>${s}</svg>\n`;
}

// ================= Moskvič ve smyku =================
const florianMaly = (M) => florian("cele", true).split("kx6fl-").join(M.P);
function moskvic() {
  const M = kit("kx6mo-");
  const { ln, fill, shape, kruh } = M;
  let s = M.papir;
  // cesta šikmo do zatáčky, krajnice, tráva
  s += fill("M0 104 C60 100 140 98 200 100 V130 C140 128 60 130 0 134 Z", "#efe7d6");
  s += fill("M0 104 C60 100 140 98 200 100 V130 C140 128 60 130 0 134 Z", "url(#kx6mo-st)", 0.7);
  s += ln("M0 104 C60 100 140 98 200 100", 0.9) + ln("M0 134 C60 130 140 128 200 130", 0.9);
  s += fill("M0 134 C60 130 140 128 200 130 V150 H0 Z", "url(#kx6mo-gr)", 0.32, "w2");
  s += fill("M0 104 C60 100 140 98 200 100 V60 C150 58 60 62 0 66 Z", "url(#kx6mo-gr)", 0.22, "w2");
  s += ln("M0 66 C60 62 150 58 200 60", 0.7);
  // stopy smyku
  s += ln("M0 121 C20 119 38 116 52 113", 1.8, "#55514a", ' opacity=".8"');
  s += ln("M0 110 C30 108 60 106 90 104", 1.8, "#55514a", ' opacity=".8"');
  // prach a kouř od kol
  const mrak = (x, y, r, o) => shape(`M${x - r} ${y} C${x - r * 1.2} ${y - r} ${x - r * .2} ${y - r * 1.5} ${x + r * .3} ${y - r * .8} C${x + r * 1.2} ${y - r * 1.4} ${x + r * 1.7} ${y - r * .2} ${x + r} ${y + r * .2} C${x + r * .6} ${y + r * .8} ${x - r * .8} ${y + r * .7} ${x - r} ${y} Z`, "#fbfaf6", 0.7, "scrib", o);
  s += mrak(30, 108, 9, 0.3) + mrak(14, 116, 7, 0.25) + mrak(46, 124, 8, 0.3) + mrak(24, 128, 6, 0.22);
  // auto: natočené, záď vybočuje
  // obloha, stromy na obzoru a Florián u silnice, ke kterému auto míří
  s += ln("M22 24 C24 18 31 18 33 23 C39 21 43 26 39 29 H22 C18 28 19 24 22 24 Z", 0.8);
  s += ln("M120 18 C122 13 128 13 130 17 C135 15 138 19 135 22 H120 C117 21 117 18 120 18 Z", 0.7);
  for (const [x, y, r] of [[60, 63, 6], [72, 62, 8], [140, 59, 6.5]]) {
    s += shape(`M${x - r} ${y} C${x - r} ${y - r * 1.7} ${x + r} ${y - r * 1.7} ${x + r} ${y} Z`, "#f9f7f1", 0.8, "scrib") + ln(`M${x} ${y} V${y + 5}`, 0.8);
  }
  s += `<g transform="translate(180 132) scale(.62)">${florianMaly(M)}</g>`;
  s += `<g transform="translate(-16 -4) scale(.86) rotate(-9 120 110)">`;
  const body = "M58 120 C58 112 66 106 78 105 C86 92 96 86 114 86 H134 C148 86 156 94 162 104 C176 105 186 110 187 120 C187 125 184 127 180 127 H62 C58 127 58 124 58 120 Z";
  s += shape(body, "#f9f7f1", 1.1, "cb", 0.7);
  // okna
  const okna = "M86 105 C91 96 98 92 112 92 V105 Z M118 92 H133 C142 92 149 97 154 105 H118 Z";
  s += shape(okna, "#e7eef7", 0.9, "h1", 0.6);
  // posádka (siluety v klobouku)
  s += fill("M100 105 C100 100 108 100 108 105 Z M138 105 C138 100 146 100 146 105 Z", "#55514a", 0.85);
  s += ln("M98.6 100.4 H109.4 M136.6 100.4 H147.4", 0.8);
  // linka, kliky, světla, nárazníky, mřížka
  s += ln("M62 115 H184 M115 105 V126", 0.6);
  s += ln("M104 111 h5 M128 111 h5", 0.9);
  s += shape("M181 110 C185 110 187 113 186 116 L181 116 Z", "#fff6c9", 0.7, "yel", 0.6);
  s += shape("M58.6 112 L62 112 L62 117 L58.4 117 Z", "#f6e2da", 0.7, "cr", 0.7);
  s += ln("M56 124 H66 M178 124 H190", 1.6);
  s += ln("M174 118 V124 M177 117.6 V124 M180 117.4 V124", 0.5);
  // kola (přední natočené)
  for (const [x, k] of [[80, 0], [164, 1]]) {
    s += shape(k ? `M${x - 9} 127 a9 7.5 0 1 0 18 0 a9 7.5 0 1 0 -18 0` : kruh(x, 127, 9), "#55514a", 1);
    s += shape(k ? `M${x - 4} 127 a4 3.4 0 1 0 8 0 a4 3.4 0 1 0 -8 0` : kruh(x, 127, 4), "#e3e6ea", 0.7);
  }
  s += "</g>";
  // odletující poklice a drn
  s += `<g transform="rotate(28 152 76)">` + shape("M146 76 C146 72.5 158 72.5 158 76 C158 78.5 146 78.5 146 76 Z", "#e3e6ea", 0.9, "h1", 0.3) + "</g>";
  s += ln("M142 82 l-3 2 M141 77 l-4 0 M146 86 l-2 3", 0.7);
  s += shape("M26 78 C28 74 34 73 36 76 C38 80 32 83 28 82 Z", "#efe7d6", 0.8, "gr", 0.5);
  s += ln("M30 74 l-1 -3 M33 73.6 l1 -3", 0.6);
  // pohybové čáry
  
  // tráva vpředu
  s += ln("M8 150 l2 -7 l2 7 M14 150 l1 -4 l2 4 M176 150 l2 -6 l2 6 M188 150 l1 -4 l2 4 M120 150 l1 -5 l2 5", 0.6);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><defs>${M.defs}</defs>${s}</svg>\n`;
}


// ================= malý předěl: Moskvič hlídky z boku (jako gumák) =================
function predelMoskvic() {
  const M = kit("kx6pm-");
  const { ln, fill, shape, kruh } = M;
  let s = "";
  // prach a čáry rychlosti za autem
  const mrak = (x, y, r) => shape(`M${x - r} ${y} C${x - r * 1.2} ${y - r} ${x - r * .2} ${y - r * 1.5} ${x + r * .3} ${y - r * .8} C${x + r * 1.2} ${y - r * 1.4} ${x + r * 1.7} ${y - r * .2} ${x + r} ${y + r * .2} C${x + r * .6} ${y + r * .8} ${x - r * .8} ${y + r * .7} ${x - r} ${y} Z`, "#fbfaf6", 0.8, "scrib", 0.3);
  s += mrak(14, 72, 6) + mrak(24, 78, 5);
  s += ln("M4 46 H18 M2 56 H14 M6 36 H16", 1, INK, ' opacity=".55"');
  s += `<g transform="translate(-42 -62) scale(.95)">`;
  const body = "M58 120 C58 112 66 106 78 105 C86 92 96 86 114 86 H134 C148 86 156 94 162 104 C176 105 186 110 187 120 C187 125 184 127 180 127 H62 C58 127 58 124 58 120 Z";
  // maják na střeše
  s += shape("M119 86 C119 80 129 80 129 86 Z", "#9fc3ee", 1, "cb", 0.8);
  s += ln("M116 78 L113 75 M124 76 V72 M132 78 L135 75", 0.9, "#4f86c6");
  s += shape(body, "#f9f7f1", 1.3, "cb", 0.7);
  s += shape("M86 105 C91 96 98 92 112 92 V105 Z M118 92 H133 C142 92 149 97 154 105 H118 Z", "#e7eef7", 1, "h1", 0.6);
  s += fill("M100 105 C100 100 108 100 108 105 Z M138 105 C138 100 146 100 146 105 Z", "#55514a", 0.85);
  s += ln("M98.6 100.4 H109.4 M136.6 100.4 H147.4", 0.8);
  s += ln("M62 115 H184 M115 105 V126", 0.7) + ln("M104 111 h5 M128 111 h5", 1);
  s += shape("M181 110 C185 110 187 113 186 116 L181 116 Z", "#fff6c9", 0.8, "yel", 0.6);
  s += shape("M58.6 112 L62 112 L62 117 L58.4 117 Z", "#f6e2da", 0.8, "cr", 0.7);
  s += ln("M56 124 H66 M178 124 H190", 1.8);
  for (const x of [80, 164]) s += shape(kruh(x, 127, 9), "#55514a", 1.2) + shape(kruh(x, 127, 4), "#e3e6ea", 0.8);
  s += "</g>";
  s += ln("M8 86 C40 84 100 84 134 86", 1);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 90" role="img" aria-label="Moskvič 402 hlídky s majákem na střeše"><defs>${M.defs}</defs>${s}</svg>\n`;
}

for (const [f, s] of [["img/racice/6-florian-pred.svg", socha(true)], ["img/racice/6-florian.svg", socha(false)], ["img/racice/6-predel-moskvic.svg", predelMoskvic()]]) {
  writeFileSync(R(f), s);
  console.log(f, s.length, "B");
}
