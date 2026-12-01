// Kresby pro stanoviště 6 (sochy sv. Floriána a Vendelína).
// Spuštění: node tools/florian-kresby.mjs
//  - img/racice/6-florian-pred.svg  před hrou: Florián bez nohou, úlomky v trávě, stopy smyku
//  - img/racice/6-florian.svg       po hře: Florián v gumácích
//  - img/racice/6-moskvic.svg       předěl: Moskvič 402 ve smyku
// Vendelín stojí přes cestu, Florián v popředí u krajnice.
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
  let s = shape("M-24 0 H24 V-6 H-24 Z", KAMEN, 1, "h2", 0.3);
  s += shape("M-18 -6 V-28 H18 V-6 Z", KAMEN, 1);
  s += shape("M-21.5 -28 H21.5 V-33 H-21.5 Z", KAMEN, 1, "h2", 0.3);
  s += ln("M-13 -24 H13 V-11 H-13 Z", 0.6);
  s += `<text x="0" y="-15.6" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="5.2" letter-spacing=".4" fill="${INK}" filter="url(#${K.P}w1)">${napis}</text>`;
  return s;
}

// sv. Florián: římský voják, přilba s chocholem, plášť, vědro a prapor, u nohou hořící domek
function florian(nohy) {
  let s = podstavec("S. FLORIAN");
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
  s += ln("M-10 -82 C-15 -78 -17 -73 -17.5 -68", 2.6);
  s += ln("M-10 -82 C-15 -78 -17 -73 -17.5 -68", 1.4, KAMEN);
  s += `<g transform="rotate(-38 -19 -64)">` + shape("M-23 -67 H-15 L-16 -60 H-22 Z", "#e9e5db", 0.9, "h2", 0.4) + ln("M-23 -67 C-21 -71 -17 -71 -15 -67", 0.6) + "</g>";
  s += fill("M-23.6 -61 C-26 -55 -24 -47 -21 -43 C-22 -48 -22.6 -55 -20.5 -60 Z", "url(#kx6fl-cb)", 0.9);
  s += ln("M-23.6 -61 C-26 -55 -24 -47 -21 -43 M-21.6 -59 C-22.4 -54 -21.6 -49 -19.8 -45", 0.5, "#4f86c6");
  // hořící domek u nohou
  s += shape("M-19.5 -33 V-39 H-12.5 V-33 Z", "#fbfaf6", 0.8) + shape("M-20.6 -39 L-16 -43.4 L-11.4 -39 Z", "#f4e2d8", 0.8, "cr");
  s += fill("M-14.5 -42 C-15.5 -45 -13.5 -46 -12.6 -48.5 C-12 -46 -10.5 -45 -11.6 -42 Z", "url(#kx6fl-yel)", 0.95) + ln("M-14.5 -42 C-15.5 -45 -13.5 -46 -12.6 -48.5 C-12 -46 -10.5 -45 -11.6 -42", 0.5, "#c2341e");
  // pravá ruka s praporem
  s += ln("M10 -82 C14 -84 15.5 -87 16 -90", 2.6);
  s += ln("M10 -82 C14 -84 15.5 -87 16 -90", 1.4, KAMEN);
  s += ln("M16.5 -40 V-114", 1.1);
  s += shape("M16.5 -114 C22 -112 27 -114 33 -111 C28 -108 30 -104 33 -101 C27 -103 22 -101 16.5 -103 Z", "#f6e2da", 0.9, "cr", 0.8);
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

function socha(pred) {
  let s = K.papir;
  // obloha a obláčky
  s += ln("M22 24 C24 18 31 18 33 23 C39 21 43 26 39 29 H22 C18 28 19 24 22 24 Z", 0.8);
  s += ln("M150 14 C152 9 158 9 160 13 C165 11 168 15 165 18 H150 C147 17 147 14 150 14 Z", 0.7);
  // pole v dálce
  s += fill("M0 74 C40 66 80 70 120 66 C150 64 180 68 200 66 V98 H0 Z", "url(#kx6fl-gr)", 0.3, "w2");
  s += ln("M0 74 C40 66 80 70 120 66 C150 64 180 68 200 66", 0.8);
  s += ln("M120 80 C150 77 180 78 200 76 M104 88 C140 85 170 86 200 85", 0.5, INK, ' opacity=".45"');
  // stromy v dálce
  for (const [x, y, r] of [[106, 70, 6], [116, 68, 7.5], [190, 68, 6]]) {
    s += shape(`M${x - r} ${y} C${x - r} ${y - r * 1.7} ${x + r} ${y - r * 1.7} ${x + r} ${y} Z`, "#f9f7f1", 0.8, "scrib") + ln(`M${x} ${y} V${y + 5}`, 0.8);
  }
  // Vendelín přes cestu
  s += `<g transform="translate(156 97) scale(.6)">${vendelin()}</g>`;
  // cesta (prašná, s kolejemi) a nezpevněná krajnice
  s += fill("M0 98 C60 96 140 96 200 98 V116 C140 114 60 114 0 116 Z", "#efe7d6");
  s += fill("M0 98 C60 96 140 96 200 98 V116 C140 114 60 114 0 116 Z", "url(#kx6fl-st)", 0.7);
  s += ln("M0 98 C60 96 140 96 200 98", 0.9) + ln("M0 116 C60 114 140 114 200 116", 0.9);
  s += fill("M0 116 C60 114 140 114 200 116 V122 C140 120 60 121 0 122 Z", "url(#kx6fl-st)", 1);
  s += ln("M0 122 C60 121 140 120 200 122", 0.5, INK, ' opacity=".5"');
  // tráva v popředí
  s += fill("M0 122 C60 121 140 120 200 122 V150 H0 Z", "url(#kx6fl-gr)", 0.3, "w2");
  if (pred) {
    // stopy smyku: z cesty obloukem na krajnici k podstavci
    s += ln("M200 104 C170 104 140 106 120 112 C108 116 100 120 96 123", 1.6, "#55514a", ' opacity=".85"');
    s += ln("M200 110 C172 110 146 112 128 117 C116 121 108 124 104 127", 1.6, "#55514a", ' opacity=".85"');
    // rozrytá krajnice, hlína
    s += ln("M92 124 l-3 -2 M95 121 l-2 -3 M110 131 l3 -1 M100 130 l1 3", 0.8);
  }
  // Florián v popředí
  s += `<g transform="translate(70 140)">${florian(pred ? "pahyly" : "gumaky")}</g>`;
  if (pred) {
    // úlomky nohou v trávě
    s += `<g transform="translate(110 137) rotate(-74)">` + shape("M0 0 L1.5 1.6 L3.4 -.4 L5.2 1.4 L7 0 L7.4 -16 C10 -17 11.6 -18.4 11.6 -20 H-.4 L.6 -16 Z", KAMEN, 1, "h2", 0.3) + ln("M.6 -16 H7.4 M.4 -12 H7.2", 0.5) + "</g>";
    s += `<g transform="translate(26 139) rotate(-102)">` + shape("M0 0 H7 V-10 L5 -11.6 L3.4 -9.6 L1.6 -11.2 L0 -10 Z", KAMEN, 0.9) + "</g>";
    s += shape("M120 141 l3 -2.6 l3 .8 l-1 2.4 Z M36 142 l2 -2 l2.4 1 l-1 1.6 Z M131 138 l2 -1.4 l1.6 1.4 Z", KAMEN, 0.6);
  } else {
    // pár kvítek u podstavce
    for (const [x, y] of [[36, 136], [104, 138], [112, 134]]) s += ln(`M${x} ${y + 5} V${y}`, 0.6) + shape(kruh(x, y - 1, 1.5), "#fff6c9", 0.5, "yel", 0.7);
  }
  s += poklice(150, 134);
  s += ln("M8 150 l2 -7 l2 7 M14 150 l1 -4 l2 4 M176 150 l2 -6 l2 6 M188 150 l1 -4 l2 4 M140 150 l1 -5 l2 5", 0.6);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><defs>${K.defs}</defs>${s}</svg>\n`;
}

// ================= Moskvič ve smyku =================
const florianMaly = (M) => florian("cele").split("kx6fl-").join(M.P);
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

for (const [f, s] of [["img/racice/6-florian-pred.svg", socha(true)], ["img/racice/6-florian.svg", socha(false)], ["img/racice/6-moskvic.svg", moskvic()]]) {
  writeFileSync(R(f), s);
  console.log(f, s.length, "B");
}
