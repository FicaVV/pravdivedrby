// Kresby stadionu pro stanoviště 5.
// Spuštění: node tools/stadion-kresby.mjs
//  - img/racice/5-stadion-hraje.svg  před hrou: ampliony na sloupu hrají hymnu (noty)
//  - img/racice/5-stadion.svg        po hře: ampliony pomačkané, ticho, kameny v trávě
//  - img/racice/5-stadion-hra.svg    pozadí minihry: náves s domy, hřiště v dálce (ampliony kreslí hra)
// Kreslí se ve stejném stylu jako ostatní kresby (roztřesená čára, šrafy, papír).
import { writeFileSync } from "node:fs";
const R = (p) => new URL("../" + p, import.meta.url);
const P = "kx5st-";
const INK = "#2f2c28";
const f1 = (n) => (Math.round(n * 10) / 10).toString();

// defs: roztřesená čára (w1–w3), šrafy, papír a barevné šrafy jako u ostatních kreseb
const defs = `<filter id="${P}w1"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="1.4"/></filter><filter id="${P}w2"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="11"/><feDisplacementMap in="SourceGraphic" scale="1.8"/></filter><filter id="${P}w3"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="21"/><feDisplacementMap in="SourceGraphic" scale="1.8"/></filter><filter id="${P}soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter><filter id="${P}graf" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.8 1.1"/><feComposite in="SourceGraphic" operator="in"/><feGaussianBlur stdDeviation=".35"/></filter><pattern id="${P}h1" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0 V4" stroke="#55514a" stroke-width=".7"/></pattern><pattern id="${P}h2" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-42)"><path d="M0 0 V4" stroke="#55514a" stroke-width=".6"/></pattern><pattern id="${P}scrib" width="8" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><path d="M0 4 L2 0 L4 4 L6 0 L8 4" fill="none" stroke="#4a4640" stroke-width=".8"/></pattern><pattern id="${P}yel" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><path d="M0 0 V3" stroke="#f0b800" stroke-width="1.5"/></pattern><filter id="${P}paper"><feTurbulence baseFrequency=".8" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 .4  0 0 0 0 .38  0 0 0 0 .33  0 0 0 .07 0"/></filter><pattern id="${P}cr" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><path d="M0 0 V3" stroke="#c2341e" stroke-width="1.15"/></pattern><pattern id="${P}cb" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(25)"><path d="M0 0 V3" stroke="#4f86c6" stroke-width="1.15"/></pattern>` +
  `<pattern id="${P}gr" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(70)"><path d="M0 0 V3.2" stroke="#8fae6a" stroke-width="1.1"/></pattern>` +
  `<pattern id="${P}net" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 0 H5 M0 0 V5" fill="none" stroke="#55514a" stroke-width=".45"/></pattern>` +
  `<pattern id="${P}wood" width="6" height="2.4" patternUnits="userSpaceOnUse"><path d="M0 2.2 H6" stroke="#8a6a44" stroke-width=".5"/></pattern>`;

const ln = (d, w = 1, c = INK, extra = "") =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round" filter="url(#${P}w1)"${extra}/>` +
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f1(w * 0.7)}" opacity=".35" stroke-linecap="round" stroke-linejoin="round" filter="url(#${P}w2)"/>`;
const fill = (d, f, o = 1, flt = "") => `<path d="${d}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ""}${flt ? ` filter="url(#${P}${flt})"` : ""}/>`;
const shape = (d, f, w = 1, hatch) => fill(d, f) + (hatch ? fill(d, `url(#${P}${hatch})`, 0.55) : "") + ln(d, w);
// křída: bílá čára s jemným obrysem, aby byla na papíře vidět
const chalk = (d, w = 1.6) =>
  `<path d="${d}" fill="none" stroke="#8e8a80" stroke-width="${f1(w + 0.9)}" stroke-linecap="round" stroke-linejoin="round" opacity=".55" filter="url(#${P}w1)"/>` +
  `<path d="${d}" fill="none" stroke="#fffdf6" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round" filter="url(#${P}w1)"/>`;

// ---------- pozadí: obloha, kopec, vesnice s kostelem, stromy ----------
function pozadi() {
  let s = `<rect width="200" height="150" fill="#f7f4ec"/><rect width="200" height="150" filter="url(#${P}paper)"/>`;
  s += ln("M18 22 C20 16 27 16 29 21 C35 19 39 24 35 27 H18 C14 26 15 22 18 22 Z", 0.8);
  s += ln("M118 14 C120 9 126 9 128 13 C133 11 136 15 133 18 H118 C115 17 115 14 118 14 Z", 0.7);
  // kopec za vsí
  s += fill("M0 78 C30 70 60 66 100 70 C140 74 170 66 200 70 V84 H0 Z", `url(#${P}gr)`, 0.35, "w2");
  s += ln("M0 78 C30 70 60 66 100 70 C140 74 170 66 200 70", 0.8);
  // stromy
  for (const [x, y, r] of [[8, 74, 8], [20, 72, 6], [196, 72, 7], [186, 74, 6]]) {
    const d = `M${x - r} ${y} C${x - r} ${y - r * 1.6} ${x + r} ${y - r * 1.6} ${x + r} ${y} Z`;
    s += shape(d, "#f9f7f1", 0.8, "scrib") + ln(`M${x} ${y} V${y + 6}`, 0.8);
  }
  // domky a kostel
  const domy = [[40, 76, 14, 8], [56, 77, 12, 7], [140, 76, 13, 8], [156, 77, 11, 7]];
  for (const [x, y, w, h] of domy) {
    s += shape(`M${x} ${y} V${y - h} H${x + w} V${y} Z`, "#fbfaf6", 0.8);
    s += shape(`M${x - 1.5} ${y - h} L${x + w / 2} ${y - h - 6} L${x + w + 1.5} ${y - h} Z`, "#f4e2d8", 0.8, "cr");
    s += ln(`M${x + w / 2 - 1.5} ${y - 2.5} h3`, 0.6);
  }
  // kostel s věží
  s += shape("M72 76 V64 H92 V76 Z", "#fbfaf6", 0.9) + shape("M70.5 64 L82 56 L93.5 64 Z", "#f4e2d8", 0.9, "cr");
  s += shape("M92 76 V48 H100 V76 Z", "#fbfaf6", 0.9) + shape("M91 48 L96 34 L101 48 Z", "#e9e5db", 0.9, "h1");
  s += ln("M96 34 V29 M94 31 H98", 0.7) + ln("M94.5 56 a1.5 2 0 0 1 3 0 V60 H94.5 Z", 0.6);
  return s;
}

// ---------- hřiště: tráva, plot s reklamou, čáry vápnem ----------
function hriste() {
  let s = fill("M0 84 H200 V150 H0 Z", `url(#${P}gr)`, 0.28, "w2");
  // dřevěný plot za brankou
  s += fill("M0 82 H200 V91 H0 Z", "#f6efe2") + fill("M0 82 H200 V91 H0 Z", `url(#${P}wood)`, 0.7);
  s += ln("M0 82 H200 M0 91 H200", 0.8);
  let sl = "";
  for (let x = 6; x < 200; x += 12) sl += `M${x} 80.5 V92 `;
  s += ln(sl, 0.7);
  // tabule na plotě
  s += shape("M144 79.5 H178 V92.5 H144 Z", "#fffdf7", 0.9);
  s += `<text x="161" y="89.2" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="6.6" textLength="29" lengthAdjust="spacingAndGlyphs" fill="#c2341e" filter="url(#${P}w1)">TJ RAČICE</text>`;
  // čáry: brankové čára, malé a velké vápno, pokutová značka
  s += chalk("M0 118 C50 117.5 150 117.5 200 118");
  s += chalk("M44 118 L38 127 H158 L152 118");
  s += chalk("M14 118 L-2 145 M202 145 L186 118");
  s += chalk("M-2 145 H202", 1.8);
  s += chalk("M99 137 h2", 2.4);
  // pokutový oblouk
  s += chalk("M78 145 C86 141 114 141 122 145");
  // čárovačka na vápno (správce má čáry čerstvě namalované)
  s += shape("M24 134 H36 L35 140 H25 Z", "#e9e5db", 0.9, "h2") + ln("M36 134 L44 126 M42 125.5 L46 127", 0.9);
  s += shape("M23 141 a2.6 2.6 0 1 0 5.2 0 a2.6 2.6 0 1 0 -5.2 0", "#f9f7f1", 0.8) + shape("M32 141 a2.6 2.6 0 1 0 5.2 0 a2.6 2.6 0 1 0 -5.2 0", "#f9f7f1", 0.8);
  s += fill("M22 145 C26 143.6 34 143.8 39 145 C34 146.4 26 146.4 22 145 Z", "#fffdf6", 0.9);
  // tráva v popředí
  s += ln("M8 150 l2 -7 l2 7 M14 150 l1 -4 l2 4 M182 150 l2 -6 l2 6 M190 150 l1 -4 l2 4 M60 150 l1 -4 l2 4 M140 150 l1 -5 l2 5", 0.6);
  return s;
}

// ---------- branka: široká (3 : 1), síť do hloubky ----------
function branka() {
  const L = 54, Rr = 142, T = 89, B = 118;          // přední rám
  const bl = 64, br = 132, bt = 94, bb = 109;      // zadní rám sítě (dál, tedy menší a výš)
  let s = "";
  // síť: zadní stěna, střecha a boky
  s += fill(`M${bl} ${bt} H${br} V${bb} H${bl} Z`, `url(#${P}net)`, 0.9);
  s += fill(`M${L} ${T} H${Rr} L${br} ${bt} H${bl} Z`, `url(#${P}net)`, 0.9);
  s += fill(`M${L} ${T} L${bl} ${bt} V${bb} L${L} ${B} Z`, `url(#${P}net)`, 0.9);
  s += fill(`M${Rr} ${T} L${br} ${bt} V${bb} L${Rr} ${B} Z`, `url(#${P}net)`, 0.9);
  s += ln(`M${bl} ${bt} H${br} V${bb} H${bl} Z M${L} ${T} L${bl} ${bt} M${Rr} ${T} L${br} ${bt} M${L} ${B} L${bl} ${bb} M${Rr} ${B} L${br} ${bb}`, 0.6);
  // přední rám: bílé tyče s obrysem
  const rm = `M${L} ${B} V${T} H${Rr} V${B}`;
  s += `<path d="${rm}" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linejoin="round" filter="url(#${P}w1)"/>`;
  s += `<path d="${rm}" fill="none" stroke="#fffdf6" stroke-width="2.6" stroke-linejoin="round" filter="url(#${P}w1)"/>`;
  return s;
}

// ---------- míč na pokutové značce ----------
function mic(x, y) {
  return shape(`M${x - 3.4} ${y} a3.4 3.4 0 1 0 6.8 0 a3.4 3.4 0 1 0 -6.8 0`, "#c99a63", 0.9) +
    ln(`M${x - 3} ${y - 1.2} C${x - 1} ${y - 0.4} ${x + 1} ${y - 0.4} ${x + 3} ${y - 1.4} M${x - 0.6} ${y - 3.3} C${x - 1.4} ${y - 1} ${x - 1.2} ${y + 1.4} ${x - 0.2} ${y + 3.3}`, 0.5) +
    fill(`M${x - 4} ${y + 3.6} C${x - 2} ${y + 5} ${x + 3} ${y + 5} ${x + 5} ${y + 3.6}`, "none");
}

// ---------- rozhlasovna: dřevěná budka vlevo s oknem, drát ke sloupu ----------
function rozhlasovna() {
  let s = shape("M6 118 V78 H34 V118 Z", "#f3e6cf", 1.1, "wood");
  s += shape("M3 78 L20 70 L37 78 Z", "#e9e5db", 1, "h2");
  s += shape("M11 84 H29 V96 H11 Z", "#fffdf7", 0.9) + ln("M20 84 V96 M11 90 H29", 0.6);
  s += shape("M24 103 H31 V118 H24 Z", "#f9f7f1", 0.8) + ln("M29.5 111 h.1", 1.4);
  s += ln("M20 70 V58 M17 60 L20 58 L23 60", 0.7);
  // správce v okně s mikrofonem
  s += shape("M15.5 96 C15.5 92 17 89.5 19 89.5 C21 89.5 22.5 92 22.5 96 Z", "#9fc3ee", 0.7);
  s += shape("M16.6 88 a2.4 2.4 0 1 0 4.8 0 a2.4 2.4 0 1 0 -4.8 0", "#f6e2da", 0.7) + ln("M16 86.6 C17 84.6 21 84.6 22 86.6 H16", 0.7);
  s += ln("M25.5 96 V91.5", 0.7) + shape("M24.5 91.5 a1 1.3 0 1 0 2 0 a1 1.3 0 1 0 -2 0", "#55514a", 0.5);
  return s;
}

// ---------- sloup s ampliony vpravo ----------
// stav: "hraje" (noty, rovné trychtýře) nebo "ticho" (pomačkané, jeden visí, kameny pod sloupem)
const HORN = "M0 -2.4 L17 -9 C22.5 -9 25 -4.8 25 0 C25 4.8 22.5 9 17 9 L0 2.4 Z";
const MOUTH = "M17 -9 C13.8 -9 12.8 -4.8 12.8 0 C12.8 4.8 13.8 9 17 9";
const DENT = "M0 -2.4 L8.5 -5.6 L10.6 -3.4 L12.8 -7.4 L17 -9 C22.5 -9 25 -4.8 25 0 C25 4.8 22.5 9 17 9 L11 6.6 L9.6 4.2 L7.6 5.4 L0 2.4 Z";
const DMOUTH = "M17 -9 C14.6 -8 13.6 -5 14.2 -1.5 C13.4 2 14 6.4 17 9";
function amplion(x, y, rot, sc, ticho, visi) {
  const t = `translate(${x} ${y}) rotate(${rot}) scale(${sc})`;
  const body = ticho ? DENT : HORN, mouth = ticho ? DMOUTH : MOUTH;
  let g = `<g transform="${t}">` + fill(body, "#f9f7f1") + fill(body, `url(#${P}h1)`, 0.25) + ln(body, 1.2 / sc) + ln(mouth, 0.9 / sc) +
    ln("M-1 -3.4 V3.4", 1.4 / sc);
  if (ticho) g += ln("M18.5 -5 L21 -1.5 L19.5 1.5 L22 4.5 M4 -1 L6.5 0.6", 0.7 / sc);
  g += "</g>";
  if (visi) g = `<g transform="rotate(${visi} ${x} ${y})">` + g + "</g>";
  return g;
}
function sloup(ticho) {
  const X = 186;
  let s = shape(`M${X - 2.2} 118 V20 H${X + 2.2} V118 Z`, "#f0e2c8", 1, "wood");
  s += shape(`M${X - 12} 30 H${X + 6} V33.5 H${X - 12} Z`, "#f0e2c8", 0.9);
  s += ln(`M${X - 8} 118 L${X - 2} 96 M${X + 8} 118 L${X + 2} 96`, 0.8);
  // drát z rozhlasovny ke sloupu
  s += ln(`M20 58 C70 66 130 52 ${X} 34`, 0.6, INK, ' opacity=".8"');
  if (!ticho) {
    s += amplion(X - 10, 27, 198, 1, false) + amplion(X - 3, 40, 172, 0.95, false) + amplion(X - 3, 52, 148, 0.85, false);
    // noty z trychtýřů
    const nota = (x, y, r, k) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">` +
      fill("M-3.2 0 a3.2 2.6 0 1 0 6.4 0 a3.2 2.6 0 1 0 -6.4 0", `url(#${P}yel)`) + ln("M-3.2 0 a3.2 2.6 0 1 0 6.4 0 a3.2 2.6 0 1 0 -6.4 0", 1) +
      ln("M3.2 0 V-14 l5 2.5", 1) + "</g>";
    s += nota(140, 14, -10, 0.85) + nota(128, 40, 8, 0.75) + nota(116, 26, -4, 0.65) + nota(134, 62, 10, 0.6);
    s += ln("M152 12 l-5 -3 M150 30 h-7 M154 50 l-5 3 M150 66 l-5 4", 0.8);
  } else {
    s += amplion(X - 10, 27, 214, 1, true) + amplion(X - 3, 40, 160, 0.95, true) + amplion(X - 3, 52, 150, 0.85, true, -62);
    // kameny pod sloupem a v trávě
    for (const [x, y, r] of [[170, 121, 2.6], [180, 124, 3], [160, 130, 2.2], [190, 132, 2.8], [174, 137, 2]])
      s += shape(`M${x - r} ${y} C${x - r} ${y - r * 1.1} ${x + r * 0.8} ${y - r * 1.2} ${x + r} ${y - 0.2} C${x + r} ${y + r * 0.8} ${x - r * 0.6} ${y + r * 0.9} ${x - r} ${y} Z`, "#c9c4b8", 0.8, "h2");
    s += ln("M160 16 l3 3 M166 12 l1 4", 0.6, INK, ' opacity=".7"');
  }
  return s;
}

function kresba(ticho) {
  return `<svg data-barvy="1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><defs>${defs}</defs>` +
    pozadi() + hriste() + branka() + rozhlasovna() + mic(100, 134) + sloup(ticho) + "</svg>\n";
}
// pozadí minihry „Umlč ampliony“: náves s domy (ampliony místního rozhlasu kreslí hra sama na sloupy),
// hřiště je v dálce na kopci
function vesHra() {
  let s = `<rect width="200" height="150" fill="#f7f4ec"/><rect width="200" height="150" filter="url(#${P}paper)"/>`;
  s += ln("M10 18 C12 12 19 12 21 17 C27 15 31 20 27 23 H10 C6 22 7 18 10 18 Z", 0.8);
  s += ln("M140 12 C142 7 148 7 150 11 C155 9 158 13 155 16 H140 C137 15 137 12 140 12 Z", 0.7);
  // kopec s hřištěm v dálce
  s += fill("M0 82 C30 72 70 66 110 68 C150 70 175 76 200 72 V100 H0 Z", `url(#${P}gr)`, 0.3, "w2");
  s += ln("M0 82 C30 72 70 66 110 68 C150 70 175 76 200 72", 0.8);
  s += ln("M48 74 H118", 0.6) + ln("M48 71 H118 M54 69.5 V74.5 M62 69.5 V74.5 M70 69.5 V74.5 M78 69.5 V74.5 M86 69.5 V74.5 M94 69.5 V74.5 M102 69.5 V74.5 M110 69.5 V74.5", 0.45);
  s += fill("M70 74 V64 H94 V74", "none") + `<path d="M70 74 V64.5 H94 V74" fill="none" stroke="${INK}" stroke-width="1.6" filter="url(#${P}w1)"/><path d="M70 74 V64.5 H94 V74" fill="none" stroke="#fffdf6" stroke-width=".8" filter="url(#${P}w1)"/>`;
  s += fill("M72 66 H92 V73.5 H72 Z", `url(#${P}net)`, 0.7);
  s += shape("M100 66.5 H114 V71 H100 Z", "#fffdf7", 0.5) + ln("M102 68.8 H112", 0.5, "#c2341e");
  s += chalk("M40 76 C70 75 110 75 130 76", 0.8);
  // kostel v dálce vpravo
  s += shape("M160 76 V68 H172 V76 Z", "#fbfaf6", 0.7) + shape("M159 68 L166 63 L173 68 Z", "#f4e2d8", 0.7, "cr");
  s += shape("M172 76 V58 H177 V76 Z", "#fbfaf6", 0.7) + shape("M171.5 58 L174.5 49 L177.5 58 Z", "#e9e5db", 0.7, "h1") + ln("M174.5 49 V45 M173 46.5 H176", 0.5);
  // stromy za domy
  for (const [x, y, r] of [[104, 108, 10], [192, 104, 9], [6, 106, 8]]) {
    const d = `M${x - r} ${y} C${x - r} ${y - r * 1.7} ${x + r} ${y - r * 1.7} ${x + r} ${y} Z`;
    s += shape(d, "#f9f7f1", 0.9, "scrib") + ln(`M${x} ${y} V${y + 16}`, 1);
  }
  // domy na návsi
  const dum = (x, w, h, base) => {
    let t = shape(`M${x} ${base} V${base - h} H${x + w} V${base} Z`, "#fbfaf6", 1.1);
    t += shape(`M${x - 3} ${base - h} L${x + w / 2} ${base - h - w * 0.42} L${x + w + 3} ${base - h} Z`, "#f4e2d8", 1.1, "cr");
    const ok = (ox) => shape(`M${ox} ${base - h + 7} H${ox + 8} V${base - h + 16} H${ox} Z`, "#e8eef4", 0.8) + ln(`M${ox + 4} ${base - h + 7} V${base - h + 16} M${ox} ${base - h + 11.5} H${ox + 8}`, 0.5);
    t += ok(x + 6) + ok(x + w - 14);
    t += shape(`M${x + w / 2 - 4} ${base} V${base - 13} H${x + w / 2 + 4} V${base} Z`, "#f0e2c8", 0.8, "wood");
    return t;
  };
  s += dum(38, 56, 24, 128) + dum(134, 36, 20, 128);
  // laťkový plot mezi domy
  let pl = "M94 122 H134 M94 126 H134 ";
  for (let x = 96; x < 134; x += 4) pl += `M${x} 119 V129 `;
  s += ln(pl, 0.6);
  // ulice a tráva v popředí
  s += fill("M0 128 H200 V150 H0 Z", "#efe9dc", 0.8);
  s += ln("M0 128 C60 127 140 127 200 128", 0.9) + ln("M0 146 C50 144 150 144 200 146", 0.6, INK, ' opacity=".5"');
  s += ln("M8 140 l2 -6 l2 6 M14 140 l1 -4 l2 4 M150 141 l2 -6 l2 6 M188 140 l1 -4 l2 4 M60 141 l1 -4 l2 4", 0.6);
  return s;
}
{
  const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><defs>${defs}</defs>` + vesHra() + "</svg>\n";
  writeFileSync(R("img/racice/5-stadion-hra.svg"), s);
  console.log("img/racice/5-stadion-hra.svg", s.length, "B");
}
for (const [f, t] of [["img/racice/5-stadion-hraje.svg", false], ["img/racice/5-stadion.svg", true]]) {
  const s = kresba(t);
  writeFileSync(R(f), s);
  console.log(f, s.length, "B");
}
