/*
 * Minihry na stanovištích (kromě dojení kozy, to je v app.js).
 * Každá hra: window.PD_HRY[typ](b, hotovo, onDone) → prvek .hra
 *   b.hra = { typ, nadpis, zadani, hotovo, kicker? }
 *   hotovo = stanoviště už je v kronice → hra se ukáže rovnou dohraná
 *   onDone se zavolá jednou po dohrání (ne při znovuotevření)
 * Kresby jsou tužka + žlutá jako zbytek hry, zvuky se syntetizují přes Web Audio (bez souborů, offline).
 */
(function () {
  var INK = "#2f2c28";
  var HRY = window.PD_HRY = window.PD_HRY || {};

  // ---------- pomocníci ----------
  function E(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k === "html") n.innerHTML = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function vibrate(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
  function img(src) { return (window.PD_IMG && window.PD_IMG[src]) || src; }
  function f1(n) { return (Math.round(n * 10) / 10).toString(); }
  function restart(node, cls) { node.classList.remove(cls); void (node.getBBox ? node.getBBox() : node.offsetWidth); node.classList.add(cls); }
  // souřadnice prstu v jednotkách kresby (viewBox 200 × 150, scéna má poměr 4:3)
  // (hra může mít přiblížený viewBox, pak se přepočítá podle něj)
  function pt(svg, e) {
    var r = svg.getBoundingClientRect(), v = svg.viewBox && svg.viewBox.baseVal;
    if (!v || !v.width) v = { x: 0, y: 0, width: 200, height: 150 };
    return { x: v.x + (e.clientX - r.left) / r.width * v.width, y: v.y + (e.clientY - r.top) / r.height * v.height };
  }
  // jednoduchý opakovatelný náhodný generátor (ať kaše vypadá pokaždé stejně)
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- tužka ----------
  function defs(P, extra) {
    return '<defs>' +
      '<filter id="' + P + 'w1"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="1.4"/></filter>' +
      '<filter id="' + P + 'w2"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="11"/><feDisplacementMap in="SourceGraphic" scale="1.8"/></filter>' +
      '<filter id="' + P + 'paper"><feTurbulence baseFrequency=".8" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 .4  0 0 0 0 .38  0 0 0 0 .33  0 0 0 .07 0"/></filter>' +
      '<pattern id="' + P + 'x" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0 V4" stroke="#55514a" stroke-width=".6"/></pattern>' +
      '<pattern id="' + P + 'xx" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-42)"><path d="M0 0 V3" stroke="#55514a" stroke-width=".7"/></pattern>' +
      '<pattern id="' + P + 'red" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)"><path d="M0 0 V3" stroke="#c2341e" stroke-width=".9"/></pattern>' +
      '<pattern id="' + P + 'yel" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><path d="M0 0 V3" stroke="#f0b800" stroke-width="1.5"/></pattern>' +
      (extra || "") + '</defs>';
  }
  function ln(P, d, w, extra, col) {
    col = col || INK;
    return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" filter="url(#' + P + 'w1)"' + (extra || "") + '/>' +
      '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + f1(w * 0.6) + '" opacity=".35" stroke-linecap="round" stroke-linejoin="round" filter="url(#' + P + 'w2)"/>';
  }
  function shape(P, d, fill, w) { return '<path d="' + d + '" fill="' + fill + '"/>' + ln(P, d, w || 1.6); }
  function paper(P, ground) {
    return '<rect width="200" height="150" fill="#f7f4ec"/><rect width="200" height="150" filter="url(#' + P + 'paper)"/>' +
      (ground === false ? "" :
        '<path d="M6 136 C50 128 150 128 196 136 V146 H6Z" fill="url(#' + P + 'yel)" opacity=".5" filter="url(#' + P + 'w2)"/>' +
        ln(P, "M6 140 C40 139 70 141 100 140 C130 139 160 141 194 140", 1));
  }
  function backdrop(src) { return '<image href="' + img(src) + '" width="200" height="150"/>'; }

  // ---------- zvuky: nahrávky z audio/zvuky/ (NAHR níž), syntéza ve Web Audiu jako záloha ----------
  var AC = null, NOISE = null;
  function ac() {
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
    if (AC && AC.state === "suspended") AC.resume();
    return AC;
  }
  function env(c, g, t, peak, att, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function noise(o) {
    var c = ac(); if (!c) return;
    var t = o.at || c.currentTime;
    if (!NOISE) {
      NOISE = c.createBuffer(1, c.sampleRate, c.sampleRate);
      var d = NOISE.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = c.createBufferSource(); s.buffer = NOISE;
    var f = c.createBiquadFilter(); f.type = o.type || "bandpass"; f.frequency.value = o.f || 1000; f.Q.value = o.q || 1;
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.dur);
    var g = c.createGain(); env(c, g, t, o.gain || 0.4, o.att || 0.004, o.dur);
    s.connect(f); f.connect(g); g.connect(c.destination);
    s.start(t, Math.random() * 0.4); s.stop(t + o.dur + 0.05);
  }
  function tone(o) {
    var c = ac(); if (!c) return;
    var t = o.at || c.currentTime;
    var s = c.createOscillator(); s.type = o.type || "sine";
    s.frequency.setValueAtTime(o.f, t);
    if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + o.dur);
    var g = c.createGain(); env(c, g, t, o.gain || 0.3, o.att || 0.005, o.dur);
    s.connect(g); g.connect(c.destination); s.start(t); s.stop(t + o.dur + 0.05);
  }
  var SFX = {
    spray: function () { noise({ f: 2600, q: 0.7, dur: 0.38, gain: 0.25, att: 0.02 }); },
    hiss: function () { noise({ f: 3800, to: 1200, q: 1.2, dur: 0.6, gain: 0.22, att: 0.03 }); },
    wipe: function () { noise({ f: 900, q: 0.6, dur: 0.14, gain: 0.12, att: 0.02 }); },
    clap: function (at) { noise({ f: 1500, q: 1.4, dur: 0.11, gain: 0.7, at: at }); noise({ f: 3000, q: 1, dur: 0.06, gain: 0.3, at: at }); },
    drum: function (at, hi) { tone({ f: hi ? 150 : 115, to: 45, dur: 0.28, gain: 0.9, at: at }); noise({ f: 300, q: 0.8, dur: 0.08, gain: 0.25, at: at }); },
    thump: function () { tone({ f: 110, to: 40, dur: 0.18, gain: 0.8 }); noise({ type: "lowpass", f: 700, dur: 0.12, gain: 0.5 }); },
    slide: function () { noise({ f: 700, to: 2400, q: 0.5, dur: 0.35, gain: 0.12, att: 0.05 }); },
    pen: function () { noise({ f: 4200, q: 2, dur: 0.09, gain: 0.06, att: 0.01 }); },
    pop: function () { tone({ f: 420, to: 160, dur: 0.12, gain: 0.35, type: "triangle" }); },
    match: function () { noise({ f: 2200, to: 600, q: 0.8, dur: 0.45, gain: 0.3, att: 0.01 }); },
    bell: function () { [523.25, 1046.5, 1568].forEach(function (f, i) { tone({ f: f, dur: 2.4 - i * 0.5, gain: 0.16 / (i + 1), att: 0.01 }); }); },
    tick: function () { tone({ f: 1320, dur: 0.08, gain: 0.12 }); },
    whoosh: function () { noise({ f: 600, to: 1400, q: 0.7, dur: 0.2, gain: 0.15, att: 0.03 }); },
    fanfare: function () {
      var c = ac(); if (!c) return; var t = c.currentTime + 0.05;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone({ f: f, dur: i === 3 ? 0.9 : 0.22, gain: 0.18, type: "triangle", at: t + i * 0.13 }); });
    }
  };

  // ---------- nahrávky (b.hra.zvuk) ----------
  // MP3 se načte a dekóduje do Web Audia (jde pak přehrávat úryvky a víckrát přes sebe).
  // Když se nenačte (bez sítě a mimo cache, jednosouborová ukázka), hra použije syntetický zvuk.
  var BUF = {};
  function loadSample(src) {
    var c = ac(); if (!src || !c || BUF[src]) return;
    BUF[src] = "loading";
    fetch(src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (a) { return new Promise(function (ok, ko) { c.decodeAudioData(a, ok, ko); }); })
      .then(function (buf) { BUF[src] = buf; }, function () { delete BUF[src]; });
  }
  // o = { offset, dur, gain, rate, loop, fadeIn, fadeOut } → { stop() } nebo null (nahrávka není připravená)
  function sample(src, o) {
    var c = ac(), buf = src && BUF[src];
    if (!c || !buf || buf === "loading") { loadSample(src); return null; }
    o = o || {};
    var t = Math.max(c.currentTime, o.at || 0), peak = o.gain || 1, fi = o.fadeIn || 0.015, fo = o.fadeOut || 0.12;
    var s = c.createBufferSource(); s.buffer = buf; s.loop = !!o.loop;
    if (o.rate) s.playbackRate.value = o.rate;
    var gn = c.createGain();
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(peak, t + fi);
    var off = (o.offset || 0) % buf.duration;
    s.connect(gn); gn.connect(c.destination); s.start(t, off);
    if (o.dur) {
      gn.gain.setValueAtTime(peak, t + Math.max(fi, o.dur - fo)); gn.gain.linearRampToValueAtTime(0, t + o.dur);
      s.stop(t + o.dur + 0.05);
    }
    return { src: s, gain: gn, stop: function () {
      var n = c.currentTime;
      try { gn.gain.cancelScheduledValues(n); gn.gain.setValueAtTime(gn.gain.value, n); gn.gain.linearRampToValueAtTime(0, n + 0.15); s.stop(n + 0.2); } catch (e) {}
    } };
  }

  // Efekty z nahrávek (Freesound, CC0, viz audio/zvuky/LICENSE.md). Každý SFX.x nejdřív zkusí nahrávku
  // a teprve když není načtená (první klepnutí, bez sítě mimo cache), zahraje syntetickou zálohu.
  // o: gain, rate (výška), vary (náhodná odchylka výšky), slice (náhodný úryvek dané délky)
  var NAHR = {
    spray: null, wipe: null, match: null, slide: null, // mají vlastní nahrávku ve hře (b.hra.zvuk) nebo se nepoužívají
    hiss: { src: "audio/zvuky/syk.mp3", gain: 0.9 },
    clap: null,
    drum: { src: "audio/zvuky/buben.mp3", gain: 0.9 },
    thump: { src: "audio/zvuky/zbuch.mp3", gain: 0.9, vary: 0.12 },
    pen: { src: "audio/zvuky/tuzka.mp3", gain: 0.55, slice: 0.16 },
    pop: { src: "audio/zvuky/pop.mp3", gain: 0.8, vary: 0.2 },
    bell: { src: "audio/zvuky/zvonek.mp3", gain: 0.8 },
    tick: { src: "audio/zvuky/klik.mp3", gain: 0.8, vary: 0.1 },
    whoosh: { src: "audio/zvuky/hod.mp3", gain: 0.8, vary: 0.1 },
    fanfare: { src: "audio/zvuky/fanfara.mp3", gain: 0.8 },
    // jen nahrávky (dřív tón přímo ve hře)
    zasah: { src: "audio/zvuky/zasah.mp3", gain: 1, vary: 0.08 },
    dopad: { src: "audio/zvuky/zbuch.mp3", gain: 0.35, rate: 1.3, vary: 0.1 },
    vzplanuti: { src: "audio/zvuky/vzplanuti.mp3", gain: 0.6, vary: 0.15 },
    sud: { src: "audio/zvuky/sud.mp3", gain: 0.8 },
    praskani: { src: "audio/zvuky/praskani.mp3" }, // smyčka, hraje ji hasičárna sama (ne přes SFX)
    // školka: pexeso a kluk s kýblem
    karta: { src: "audio/zvuky/karta.mp3", gain: 0.9, vary: 0.1 },
    karta2: { src: "audio/zvuky/karta-2.mp3", gain: 0.9, vary: 0.1 },
    kopnuti: { src: "audio/zvuky/kopnuti.mp3", gain: 0.9 },
    plesk: { src: "audio/zvuky/plesk.mp3", gain: 0.9, vary: 0.15 },
    plesk2: { src: "audio/zvuky/plesk-2.mp3", gain: 0.9, vary: 0.15 },
    stetec: { src: "audio/zvuky/stetec.mp3", gain: 0.9 },
    // kříž: svíčka
    skrtani: { src: "audio/zvuky/skrtani.mp3", gain: 0.9, vary: 0.15 },
    vitr: { src: "audio/zvuky/vitr.mp3", gain: 0.9, vary: 0.08 },
    sfouknuti: { src: "audio/zvuky/sfouknuti.mp3", gain: 0.9 },
    // sochy: jízda Moskvičem
    motor: { src: "audio/zvuky/motor.mp3" }, // smyčka, hraje ji hra sama (výška podle rychlosti)
    klakson: { src: "audio/zvuky/klakson.mp3", gain: 0.7 },
    smyk: { src: "audio/zvuky/smyk.mp3", gain: 0.9 },
    naraz: { src: "audio/zvuky/naraz.mp3", gain: 1 },
    kameni: { src: "audio/zvuky/kameni.mp3", gain: 0.8 },
    vymol: { src: "audio/zvuky/vymol.mp3", gain: 1, vary: 0.15 },
    kolac: { src: "audio/zvuky/kolac.mp3", gain: 1, vary: 0.15 },
    slepice: { src: "audio/zvuky/slepice.mp3", gain: 0.8, vary: 0.15 },
    kun: { src: "audio/zvuky/kun.mp3", gain: 0.7 },
    zvonekKolo: { src: "audio/zvuky/zvonek-kolo.mp3", gain: 0.6 },
    sirena: { src: "audio/zvuky/sirena.mp3" } // smyčka, hraje ji hra sama
  };
  var ZALOHA = {
    zasah: function () { tone({ f: 880, to: 300, dur: 0.35, gain: 0.18, type: "square" }); },
    dopad: function () { tone({ f: 180, to: 90, dur: 0.08, gain: 0.25, type: "triangle" }); },
    vzplanuti: function () { noise({ f: 300, to: 900, q: 0.7, dur: 0.4, gain: 0.12, att: 0.05 }); },
    sud: function () { noise({ type: "lowpass", f: 260, dur: 1.1, gain: 0.35, att: 0.15 }); },
    praskani: function () {},
    karta: function () { SFX.tick(); }, karta2: function () { SFX.tick(); },
    kopnuti: function () { SFX.thump(); },
    plesk: function () { SFX.pop(); }, plesk2: function () { SFX.pop(); },
    stetec: function () { SFX.pen(); },
    skrtani: function () { SFX.wipe(); },
    vitr: function () { noise({ f: 500, to: 300, q: 0.4, dur: 1.1, gain: 0.18, att: 0.2 }); },
    sfouknuti: function () { noise({ f: 700, to: 250, q: 0.5, dur: 0.5, gain: 0.15, att: 0.05 }); },
    motor: function () {},
    klakson: function () { tone({ f: 330, dur: 0.18, gain: 0.12, type: "square" }); tone({ f: 330, dur: 0.3, gain: 0.12, type: "square", at: (ac() || {}).currentTime + 0.25 }); },
    smyk: function () { noise({ f: 2400, to: 1600, q: 6, dur: 1.2, gain: 0.25, att: 0.05 }); },
    naraz: function () { SFX.thump(); noise({ f: 1800, to: 400, q: 0.6, dur: 0.5, gain: 0.35, att: 0.005 }); },
    kameni: function () { noise({ f: 900, to: 300, q: 0.5, dur: 0.7, gain: 0.25, att: 0.01 }); },
    vymol: function () { SFX.thump(); },
    kolac: function () { noise({ type: "lowpass", f: 500, to: 200, dur: 0.25, gain: 0.4, att: 0.01 }); },
    slepice: function () { [0, 0.12, 0.2].forEach(function (d, i) { tone({ f: 900 - i * 120, to: 600, dur: 0.09, gain: 0.08, type: "sawtooth", at: (ac() || {}).currentTime + d }); }); },
    kun: function () { tone({ f: 700, to: 400, dur: 0.6, gain: 0.08, type: "sawtooth" }); },
    zvonekKolo: function () { tone({ f: 2100, dur: 0.5, gain: 0.08 }); tone({ f: 2100, dur: 0.5, gain: 0.08, at: (ac() || {}).currentTime + 0.18 }); },
    sirena: function () {}
  };
  Object.keys(NAHR).forEach(function (k) {
    var n = NAHR[k], syn = SFX[k] || ZALOHA[k];
    if (!n) return;
    SFX[k] = function (at, hi, o) {
      o = o || {};
      var buf = BUF[n.src], d = n.slice && buf && buf.duration;
      var rate = (o.rate || n.rate || 1) * (hi ? 1.25 : 1) * (1 + (n.vary || 0) * (Math.random() - 0.5));
      var h = sample(n.src, { at: at, gain: (n.gain || 1) * (o.gain || 1), rate: rate, fadeIn: 0.004, fadeOut: n.slice ? 0.05 : 0.02,
        offset: d ? Math.random() * (d - n.slice) : 0, dur: d ? n.slice : 0 });
      if (!h) syn(at, hi);
    };
  });
  function nactiZvuky() { Object.keys(NAHR).forEach(function (k) { if (NAHR[k]) loadSample(NAHR[k].src); }); }

  // ---------- společný rámeček minihry ----------
  // o = { svg, dots, tip, label } → api { box, stage, svg, set(n), say(t), finish(), finished }
  function shell(b, hotovo, o) {
    var h = b.hra;
    nactiZvuky();
    var box = E("div", { class: "hra hr-" + h.typ });
    box.appendChild(E("span", { class: "kicker", text: h.kicker || "Úkol" }));
    box.appendChild(E("h3", { text: h.nadpis }));
    box.appendChild(E("p", { text: h.zadani }));
    var stage = E("div", { class: "dj-stage hr-stage", html: o.svg });
    if (o.label) { stage.setAttribute("role", "group"); stage.setAttribute("aria-label", o.label); }
    box.appendChild(stage);
    var tip = null;
    if (o.tip && !hotovo) { tip = E("span", { class: "dj-tip hr-tip" + (o.tipTop ? " hr-tip-top" : ""), text: o.tip }); stage.appendChild(tip); }
    var dots = E("div", { class: "dj-dots", "aria-hidden": "true" });
    for (var k = 0; k < (o.dots || 0); k++) dots.appendChild(E("i"));
    if (o.dots) box.appendChild(dots);
    var live = E("p", { class: "dj-count", "aria-live": "polite" });
    box.appendChild(live);
    var fb = E("div", { class: "feedback ok", hidden: "", text: h.hotovo });
    box.appendChild(fb);
    var api = {
      box: box, stage: stage, svg: stage.querySelector("svg"), finished: !!hotovo,
      set: function (n) { Array.prototype.forEach.call(dots.children, function (d, k) { d.className = k < n ? "on" : ""; }); },
      say: function (t) { live.textContent = t || ""; },
      hideTip: function () { if (tip) tip.hidden = true; },
      tip: function (t) { if (tip) { tip.textContent = t; tip.hidden = false; } },
      bump: function () { if (!reduced) restart(stage, "bump"); },
      // quiet: bez zvuku a bez onDone; bezFanfary: onDone ano, ale bez vítězné fanfáry (kříž: konec až po modlitbě)
      finish: function (quiet, bezFanfary) {
        api.finished = true; api.hideTip(); api.say("");
        box.classList.add("done"); fb.hidden = false; api.set(o.dots || 0);
        if (quiet) return;
        if (!bezFanfary) { vibrate([30, 60, 30, 60, 90]); SFX.fanfare(); }
        if (onDoneRef) setTimeout(onDoneRef, 900);
      }
    };
    var onDoneRef = null;
    api.onDone = function (fn) { onDoneRef = fn; };
    if (hotovo) { box.classList.add("done"); fb.hidden = false; api.set(o.dots || 0); }
    return api;
  }
  // tlačítko přes část kresby (x, y = střed v jednotkách kresby; w, h v procentech scény)
  // vb = viewBox hry [x, y, šířka, výška], když je přiblížená
  function hotspot(x, y, w, h, label, vb) {
    vb = vb || [0, 0, 200, 150];
    return E("button", { class: "hr-hot", "aria-label": label,
      style: "left:" + f1((x - vb[0]) / vb[2] * 100) + "%;top:" + f1((y - vb[1]) / vb[3] * 100) + "%;width:" + w + "%;height:" + h + "%" });
  }

  // =====================================================================
  // 2) Hasičárna: uhas hasičárnu pivem
  // =====================================================================
  HRY.haseni = function (b, hotovo, onDone) {
    var P = "hs-";
    // [x, y] = pata plamene; okna, věž a střecha zbrojnice
    var F = [[36, 92], [96, 92], [126, 71], [126, 99], [30, 70], [100, 69]];
    var HP = 2; // kolik stříknutí plamen potřebuje
    var flame = "M-6 0 C-9 -6 -4 -9 -3.5 -14 C-1 -10 1.5 -11 1 -17 C5 -12 9 -7 6 0 Z";
    var core = "M-3 0 C-4.5 -3 -1.5 -5 -0.5 -8.5 C1 -5.5 4 -3.5 3 0 Z";
    // 1. kolo voda z cisterny ve vratech, 2. kolo pivo ze sudu; vyhrává rychlejší čas
    var NOZ_PIVO = { x: 150, y: 95 }, NOZ_VODA = { x: 95, y: 117 }, NOZ = NOZ_PIVO;
    var VB = [20, 40, 150, 112.5]; // přiblížení na zbrojnici, ať se na telefonu líp trefuje
    var svg = '<svg viewBox="' + VB.join(" ") + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Hořící hasičská zbrojnice a sud piva s hadicí">' +
      defs(P, '<radialGradient id="' + P + 'saze" cx=".5" cy=".75" r=".6"><stop offset="0" stop-color="#2f2c28" stop-opacity=".8"/>' +
        '<stop offset=".6" stop-color="#3a3631" stop-opacity=".45"/><stop offset="1" stop-color="#3a3631" stop-opacity="0"/></radialGradient>') +
      backdrop("img/racice/2-zbrojnice.svg") +
      // proudnice napojená na sud (2. kolo)
      '<g class="hs-proud-pivo">' + ln(P, "M168 108 C166 100 160 97 154 96.5", 2.4) +
      '<path d="M146 93 L155 94.5 L154.4 98.6 L145.6 97.4 Z" fill="#e9e5db"/>' + ln(P, "M146 93 L155 94.5 L154.4 98.6 L145.6 97.4 Z", 1.4) + '</g>' +
      // proudnice od cisterny ve vratech (1. kolo)
      '<g class="hs-proud-voda">' + ln(P, "M86 128 C92 128 96 126 97.5 121", 2.2, "", "#8a847a") +
      '<path d="M93.4 113 L97.6 113.6 L98.6 121.4 L95.4 121.8 Z" fill="#e9e5db"/>' + ln(P, "M93.4 113 L97.6 113.6 L98.6 121.4 L95.4 121.8 Z", 1.2) + '</g>' +
      F.map(function (p, k) {
        return '<g class="hs-fire" data-k="' + k + '" transform="translate(' + p[0] + ' ' + p[1] + ') scale(1.35)">' +
          // po uhašení: saze nad oknem, kaluž pivní pěny a slabý kouř
          '<g class="hs-saze"><ellipse cx="0" cy="-12" rx="8" ry="13" fill="url(#' + P + 'saze)" filter="url(#' + P + 'w2)"/>' +
            ln(P, "M-4 -3 C-5 -9 -3 -14 -4 -19 M0 -2 C1 -8 -1 -15 1 -21 M4 -3 C5 -9 3 -13 4 -17", 0.6, ' opacity=".55"') + '</g>' +
          '<g class="hs-kaluz"><path d="M-7 1.2 C-6 -0.6 -2 -0.4 0 0 C3 -0.6 7 -0.4 7.5 1.2 C5 2.6 -5 2.6 -7 1.2 Z" fill="#fff6d6"/>' +
            ln(P, "M-7 1.2 C-6 -0.6 -2 -0.4 0 0 C3 -0.6 7 -0.4 7.5 1.2 C5 2.6 -5 2.6 -7 1.2 Z", 0.5) +
            '<g fill="#fffdf7" stroke="' + INK + '" stroke-width=".35"><circle cx="-3" cy="0" r="1"/><circle cx="2" cy="-0.3" r="1.2"/><circle cx="5" cy="0.4" r=".7"/></g></g>' +
          '<g class="hs-dym" fill="#b8b2a6"><circle cx="-1" cy="-14" r="2.6"/><circle cx="1" cy="-14" r="3"/><circle cx="0" cy="-14" r="2.2"/></g>' +
          '<g class="hs-smoke" fill="#b8b2a6" opacity="0"><circle cx="-2" cy="-6" r="3"/><circle cx="2" cy="-11" r="3.6"/><circle cx="-1" cy="-17" r="4"/></g>' +
          '<g class="hs-fl" style="animation-delay:-' + (k * 0.17).toFixed(2) + 's">' +
            '<path d="' + flame + '" fill="#f6dcc9"/><path d="' + flame + '" fill="url(#' + P + 'red)" opacity=".9"/>' +
            ln(P, flame, 1.1) +
            '<path d="' + core + '" fill="#eeb33b"/>' + ln(P, core, 0.7) +
          '</g></g>';
      }).join("") +
      // proud (barvy podle kola v CSS) a pěna
      '<g class="hs-beer"><path class="hs-jet hs-jet-a" pathLength="100" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<path class="hs-jet hs-jet-b" pathLength="100" stroke-width="1.8" fill="none" stroke-linecap="round"/></g>' +
      '<g class="hs-foam" fill="#fffdf7" stroke="' + INK + '" stroke-width=".5"><circle r="2.2"/><circle r="1.8"/><circle r="1.6"/><circle r="1.3"/></g>' +
      // nový sud: přikutálí se zprava, když dojde pivo
      '<g transform="translate(144 129)"><g class="hs-sud"><g class="hs-sud-in">' +
        '<circle r="10" fill="#e3c79a"/><circle r="10" fill="url(#' + P + 'x)" opacity=".35"/>' +
        ln(P, "M0 -10 A10 10 0 1 1 -.1 -10 Z", 1.4) + ln(P, "M0 -7.4 A7.4 7.4 0 1 1 -.1 -7.4 Z", 0.9) +
        ln(P, "M-7 -3 L7 -3 M-7.4 1 L7.4 1 M-6 5 L6 5", 0.6) +
        '<circle cx="0" cy="-5" r="1.4" fill="#5b5750"/>' +
      '</g></g></g>' +
      '</svg>';
    var g = shell(b, hotovo, { svg: svg, tip: "Klepej na plameny", label: "Hořící zbrojnice" });
    g.onDone(onDone);
    if (!hotovo) loadSample(b.hra.zvuk);
    // Na začátku hoří čtyři místa. Plamen, který nikdo nehasí, po chvíli přeskočí na sousední okno
    // a přiškrcený plamen se zase rozhoří. Piva je v sudu omezeně; když dojde, hostinský přivalí nový sud.
    var BEER = 16, SPREAD = 3000, REGROW = 2600;
    var beerLeft = BEER, started = false, refilling = false, timer = null, lastHit = F.map(function () { return 0; });
    var START = [0, 2, 3, 5];
    var hp = F.map(function (p, k) { return hotovo ? 0 : START.indexOf(k) >= 0 ? HP : 0; });
    var ohorelo = F.map(function (p, k) { return START.indexOf(k) >= 0; }); // tady zůstanou saze
    var sud = g.svg.querySelector(".hs-sud"), praskani = null;
    var fires = g.svg.querySelectorAll(".hs-fire");
    var jets = g.svg.querySelectorAll(".hs-jet"), beer = g.svg.querySelector(".hs-beer"), foam = g.svg.querySelector(".hs-foam");
    // ukazatel piva v sudu (vpravo nahoře)
    var gauge = document.createElementNS("http://www.w3.org/2000/svg", "g");
    gauge.setAttribute("class", "hs-gauge");
    gauge.innerHTML = '<rect x="154" y="44" width="10" height="34" rx="2" fill="#fffdf7"/>' +
      '<rect class="hs-level" x="154" y="44" width="10" height="34" rx="2" fill="#eeb33b"/>' +
      ln(P, "M154 44 H164 V78 H154 Z", 1.1) +
      '<text class="hs-co" x="159" y="85" text-anchor="middle" font-family="Atkinson Hyperlegible Next, sans-serif" font-weight="700" font-size="5.4" fill="' + INK + '">PIVO</text>' +
      // stopky
      '<text class="hs-cas" x="159" y="94" text-anchor="middle" font-family="Atkinson Hyperlegible Next, sans-serif" font-weight="700" font-size="5.8" fill="' + INK + '"></text>';
    g.svg.appendChild(gauge);
    var level = gauge.querySelector(".hs-level"), coEl = gauge.querySelector(".hs-co"), casEl = gauge.querySelector(".hs-cas");
    // kolo: 0 = voda, 1 = pivo; casy[kolo] = sekundy
    var kolo = hotovo ? 1 : 0, casy = [null, null], t0 = 0, mezi = false, stopky = null;
    function sekundy(x) { return x.toFixed(1).replace(".", ",") + " s"; }
    function nastavKolo() {
      g.svg.classList.toggle("hs-voda", kolo === 0);
      NOZ = kolo === 0 ? NOZ_VODA : NOZ_PIVO;
      coEl.textContent = kolo === 0 ? "VODA" : "PIVO";
    }
    function burning() { return hp.filter(function (x) { return x > 0; }).length; }
    function mist(n) { return n === 1 ? "jedno místo" : n + (n < 5 ? " místa" : " míst"); }
    function paint() {
      Array.prototype.forEach.call(fires, function (f, k) {
        f.setAttribute("data-hp", hp[k]);
        if (hp[k] > 0) ohorelo[k] = true;
        f.classList.toggle("ohorele", ohorelo[k] && hp[k] === 0);
        var fl = f.querySelector(".hs-fl"); fl.style.transform = hp[k] === HP ? "" : hp[k] ? "scale(.55)" : "scale(0)";
        btns[k].disabled = g.finished || hp[k] === 0;
      });
      var r = kolo === 0 ? 1 : beerLeft / BEER;
      level.setAttribute("y", f1(44 + 34 * (1 - r))); level.setAttribute("height", f1(34 * r));
      gauge.classList.toggle("low", kolo === 1 && beerLeft <= 3);
      // praskání ohně: čím víc plamenů, tím hlasitěji
      if (praskani) {
        var c = ac(), v = g.finished || mezi ? 0 : 0.15 + 0.85 * burning() / F.length;
        if (c) praskani.gain.gain.setTargetAtTime(v * 0.7, c.currentTime, 0.25);
        if (g.finished || mezi) { praskani.stop(); praskani = null; }
      }
    }
    function sprayTo(tx, ty) {
      var mx = (NOZ.x + tx) / 2, my = Math.min(NOZ.y, ty) - 30;
      var d = "M" + NOZ.x + " " + NOZ.y + " Q" + f1(mx) + " " + f1(my) + " " + f1(tx) + " " + f1(ty);
      Array.prototype.forEach.call(jets, function (j) { j.setAttribute("d", d); });
      restart(beer, "go");
      Array.prototype.forEach.call(foam.children, function (c, i) {
        c.setAttribute("cx", f1(tx - 4 + i * 2.7)); c.setAttribute("cy", f1(ty + 2 - (i % 2) * 3));
      });
      restart(foam, "go");
      // syčení hadice: kus nahrávky b.hra.zvuk, pokaždé odjinud
      if (!sample(b.hra.zvuk, { offset: Math.random() * 2, dur: 0.75, gain: 0.9, fadeOut: 0.25, rate: 0.95 + Math.random() * 0.1 })) SFX.spray();
    }
    // stříknutí stojí pivo; vrací false, když je sud prázdný
    function useBeer() {
      if (kolo === 0) return true; // vody má cisterna dost
      if (refilling) { g.say("Hostinský teprve valí nový sud…"); g.bump(); return false; }
      beerLeft--;
      if (beerLeft <= 0) {
        refilling = true;
        g.say("Sud je prázdný! Hostinský valí nový, a oheň zatím nečeká.");
        // hostinský přikutálí nový sud, narazí ho a teprve pak teče
        setTimeout(function () { sud.classList.remove("pryc"); sud.classList.add("vali"); SFX.sud(); }, 300);
        setTimeout(function () { SFX.thump(0, false, { gain: 0.6 }); }, 1500);
        setTimeout(function () { SFX.tick(0, false, { rate: 0.8 }); setTimeout(function () { SFX.tick(0, false, { rate: 0.7 }); }, 160); }, 2050);
        setTimeout(function () {
          refilling = false; beerLeft = BEER; paint();
          sud.classList.remove("vali"); sud.classList.add("pryc");
          if (!g.finished) g.say("Nový sud je naražený. Šetři pivem!");
        }, 2600);
      }
      return true;
    }
    function start() {
      if (started || hotovo || mezi) return;
      started = true; t0 = performance.now(); lastSpread = 0;
      timer = setInterval(tick, 400);
      stopky = setInterval(function () {
        if (!g.box.isConnected || !started) { clearInterval(stopky); return; }
        casEl.textContent = sekundy((performance.now() - t0) / 1000);
      }, 100);
      praskani = sample(NAHR.praskani.src, { loop: true, gain: 0.0001, fadeIn: 0.01 });
      paint();
    }
    var lastSpread = 0;
    function tick() {
      if (g.finished || !g.box.isConnected) { clearInterval(timer); if (praskani) { praskani.stop(); praskani = null; } return; }
      var now = performance.now(); if (!lastSpread) lastSpread = now;
      // přiškrcený plamen se po chvíli znovu rozhoří
      hp.forEach(function (x, k) { if (x > 0 && x < HP && now - lastHit[k] > REGROW) { hp[k] = HP; paint(); } });
      if (now - lastSpread < SPREAD) return;
      lastSpread = now;
      // plamen přeskočí na nejbližší nehořící místo
      var cand = [];
      hp.forEach(function (x, k) {
        if (x !== HP) return;
        F.forEach(function (q, j) { if (hp[j] === 0 && Math.hypot(q[0] - F[k][0], q[1] - F[k][1]) < 45) cand.push(j); });
      });
      if (!cand.length) return;
      var j = cand[Math.floor(Math.random() * cand.length)];
      hp[j] = HP; lastHit[j] = now;
      restart(fires[j], "puff");
      SFX.vzplanuti();
      g.say("Oheň přeskočil! Hoří už " + mist(burning()) + ".");
      paint();
    }
    var btns = F.map(function (p, k) {
      var btn = hotspot(p[0], p[1] - 10, 18, 22, "Uhasit plamen " + (k + 1), VB);
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (g.finished || mezi || hp[k] === 0) return;
        g.hideTip(); start();
        if (!useBeer()) { paint(); return; }
        hp[k]--; lastHit[k] = performance.now();
        sprayTo(p[0], p[1] - 8);
        vibrate(20);
        if (hp[k] === 0) {
          setTimeout(function () { SFX.hiss(); restart(fires[k], "puff"); }, 280);
          g.say(burning() ? "Uhašeno! Ještě hoří " + mist(burning()) + "." : "");
        }
        setTimeout(paint, 250);
        if (!burning()) konecKola();
      });
      g.stage.appendChild(btn);
      return btn;
    });
    function konecKola() {
      var t = (performance.now() - t0) / 1000;
      casy[kolo] = t; started = false; clearInterval(timer); clearInterval(stopky);
      casEl.textContent = sekundy(t);
      if (kolo === 0) {
        // mezihra: chlapi hasičárnu zapálí podruhé, teď se hasí pivem
        mezi = true; paint();
        g.say("Vodou za " + sekundy(t) + ". Chlapi zapalují podruhé, teď to zkusí pivem…");
        setTimeout(function () {
          if (!g.box.isConnected) return;
          kolo = 1; mezi = false; beerLeft = BEER;
          START.forEach(function (k) { hp[k] = HP; restart(fires[k], "puff"); });
          SFX.vzplanuti(); nastavKolo(); casEl.textContent = "";
          paint(); g.tip("Teď pivem! Klepej na plameny"); g.say("Hasičárna zase hoří. Čas na vodu: " + sekundy(t) + ".");
        }, 2600);
        return;
      }
      g.finished = true; paint();
      var v = casy[0], pv = casy[1], d = Math.abs(v - pv);
      var verdikt = d < 0.5 ? "Voda " + sekundy(v) + ", pivo " + sekundy(pv) + ". Nerozhodně! Sázka se bude opakovat, ale už ne na hasičárně."
        : pv < v ? "Voda " + sekundy(v) + ", pivo " + sekundy(pv) + ". Pivo vyhrálo o " + sekundy(d) + "! Na oslavu padl zbytek sudu."
        : "Voda " + sekundy(v) + ", pivo " + sekundy(pv) + ". Voda vyhrála o " + sekundy(d) + ". Chlapi ale prohlásili, že pivo bylo málo vychlazené, a výsledek neuznali.";
      var fb = g.box.querySelector(".feedback");
      if (fb) fb.textContent = verdikt + " " + b.hra.hotovo;
      setTimeout(function () { g.finish(); }, 700);
    }
    // stříknutí vedle stojí taky pivo
    g.stage.addEventListener("click", function (e) {
      if (g.finished || hotovo || mezi || e.target.closest(".hr-hot, .hr-sr")) return;
      var p = pt(g.svg, e);
      if (p.x > 140) return;
      g.hideTip(); start();
      if (!useBeer()) { paint(); return; }
      sprayTo(p.x, p.y);
      paint();
    });
    nastavKolo();
    if (!hotovo) g.tip("1. kolo: vodou z cisterny. Klepej na plameny");
    paint();
    return g.box;
  };

  // =====================================================================
  // 3) Školka: setři kaši a přemaluj školku na žluto (nápis NA KAŠI ZÁLEŽÍ → NAŠÍ MLÁDEŽI)
  // =====================================================================
  // Dole je dnešní žlutá školka (3-skolka.svg), nahoře bílá s kaší (3-skolka-bila.svg, tools/skolka-kresby.mjs).
  // Kudy hráč přejede prstem, tam se horní vrstva „setře“ a pod ní je žlutá barva i nový nápis.
  HRY.kase = function (b, hotovo, onDone) {
    var P = "ks-", R = 10, HOTOVO = 0.86; // poloměr štětce, kolik fasády stačí
    var BILA = (b.ilustrace && b.ilustrace.predtim) || "img/racice/3-skolka-bila.svg";
    // fasáda školky (obdélníky x0, y0, x1, y1), podle ní se měří, kolik je hotovo
    var ZDI = [[6, 62, 64, 140], [136, 62, 194, 140], [62, 34, 138, 140]];
    var svg = '<svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bílá školka zamazaná kaší s nápisem NA KAŠI ZÁLEŽÍ">' +
      defs(P, '<mask id="' + P + 'm" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="150"><rect width="200" height="150" fill="#fff"/>' +
        '<g class="ks-rag" fill="none" stroke="#000" stroke-width="' + (R * 2) + '" stroke-linecap="round" stroke-linejoin="round"></g></mask>') +
      backdrop(b.ilustrace && b.ilustrace.obrazek || "img/racice/3-skolka.svg") +
      '<g class="ks-top" mask="url(#' + P + 'm)">' + backdrop(BILA) + '</g>' +
      '<g class="ks-splats"></g>' +
      // kluk v období vzdoru s kýblem kaše; vykoukne zespodu a hází
      '<g class="ks-kid" transform="translate(-40 0)"><g class="ks-kid-in">' +
        shape(P, "M-7 0 C-7 -10 -5 -16 0 -16 C5 -16 7 -10 7 0 Z", "#9fc3ee", 1.3) +
        '<circle cx="0" cy="-21" r="6.2" fill="#f6e2da"/>' + ln(P, "M-6.2 -21 A6.2 6.2 0 1 0 6.2 -21 A6.2 6.2 0 1 0 -6.2 -21", 1.3) +
        ln(P, "M-5.5 -24 C-3 -29 3 -29 5.8 -24 M-3 -27 L-1 -24 M1 -27.5 L2.5 -24", 1.1) +
        ln(P, "M-2.4 -21.5 L-1.2 -20.6 M2.4 -21.5 L1.2 -20.6 M-2 -17.8 C-1 -18.8 1 -18.8 2 -17.8", 0.9) +
        '<g class="ks-arm">' + ln(P, "M5 -13 L11 -22", 1.6) + '<path d="M8 -27 C8 -31 15 -31 15 -27 L14 -22 L9 -22 Z" fill="#e9e5db"/>' + ln(P, "M8 -27 C8 -31 15 -31 15 -27 L14 -22 L9 -22 Z", 1.1) + '</g>' +
        ln(P, "M-5 -13 L-9 -6", 1.6) +
      '</g></g>' +
      '<g class="ks-fly"><circle r="3" fill="#f3e3b0"/>' + ln(P, "M-3 0 A3 3 0 1 0 3 0 A3 3 0 1 0 -3 0", 0.8) + '</g>' +
      '<g class="ks-shine" fill="none" stroke="' + INK + '" stroke-width="1" stroke-linecap="round"></g>' +
      '</svg>';
    var DOTS = 8;
    var g = shell(b, hotovo, { svg: svg, dots: DOTS, tip: "Přejížděj prstem po školce", label: "Školka zamazaná kaší, setři ji a natři tažením prstu" });
    g.onDone(onDone);
    var rag = g.svg.querySelector(".ks-rag"), top = g.svg.querySelector(".ks-top");
    // body na fasádě, které je potřeba přetřít
    var pts = [];
    ZDI.forEach(function (z) {
      for (var x = z[0] + 2; x < z[2]; x += 4) for (var y = z[1] + 2; y < z[3]; y += 4) {
        if (pts.some(function (p) { return Math.abs(p[0] - x) < 2 && Math.abs(p[1] - y) < 2; })) continue;
        pts.push([x, y, false]);
      }
    });
    var hit = 0, step = 0;
    function podil() { return hit / pts.length; }
    if (hotovo) top.style.opacity = 0;

    // ---- kluk s kýblem: znovu hází kaši na natřená místa, klepnutí na něj ho na chvíli uklidní ----
    var NS = "http://www.w3.org/2000/svg", KIDX = [24, 100, 176], KR = 7;
    var kid = g.svg.querySelector(".ks-kid"), fly = g.svg.querySelector(".ks-fly"), splatG = g.svg.querySelector(".ks-splats");
    var splats = [], kidAt = null, kidUntil = 0, calmUntil = 0, nextThrow = 0, kidTimer = null, painting = false;
    function kidShow(x) {
      kidAt = x; kid.setAttribute("transform", "translate(" + x + " 150)");
      restart(kid, "up");
    }
    function kidHide() { kid.classList.remove("up"); kidAt = null; }
    function blob(cx, cy, seed) {
      var r = rng(seed), d = "";
      for (var i = 0; i < 9; i++) {
        var a = i / 9 * Math.PI * 2, rr = KR * (0.65 + r() * 0.55);
        d += (i ? " L" : "M") + f1(cx + Math.cos(a) * rr) + " " + f1(cy + Math.sin(a) * rr * 0.85);
      }
      return d + " Z";
    }
    function splat(tx, ty) {
      var gg = document.createElementNS(NS, "g"), d = blob(tx, ty, Math.floor(tx * 31 + ty * 7));
      gg.setAttribute("class", "ks-splat");
      gg.innerHTML = '<path d="' + d + '" fill="#f3e3b0"/>' + ln(P, d, 1) + '<circle cx="' + f1(tx + KR + 2) + '" cy="' + f1(ty - 3) + '" r="1.4" fill="#f3e3b0" stroke="' + INK + '" stroke-width=".6"/>';
      splatG.appendChild(gg);
      var mine = pts.filter(function (sp) { return Math.hypot(sp[0] - tx, sp[1] - ty) < KR + 1; });
      mine.forEach(function (sp) { if (sp[2]) { sp[2] = false; hit--; } });
      splats.push({ el: gg, pts: mine });
      SFX.pop(); vibrate([15, 30, 15]);
      g.say("Plesk! Kluk zase hází kaši. Klepni na něj, ať dá pokoj.");
      paintSteps();
    }
    function throwAt() {
      var cand = pts.filter(function (sp) { return sp[2] && !splats.some(function (q) { return q.pts.indexOf(sp) >= 0; }); });
      if (!cand.length || kidAt === null) return;
      var t = cand[Math.floor(Math.random() * cand.length)], from = { x: kidAt + 12, y: 120 }, t0 = performance.now();
      restart(kid, "throw");
      fly.style.opacity = 1;
      (function stp() {
        var q = Math.min(1, (performance.now() - t0) / 450);
        var x = from.x + (t[0] - from.x) * q, y = from.y + (t[1] - from.y) * q - Math.sin(q * Math.PI) * 30;
        fly.setAttribute("transform", "translate(" + f1(x) + " " + f1(y) + ")");
        if (q < 1 && !g.finished) requestAnimationFrame(stp);
        else { fly.style.opacity = 0; if (!g.finished) splat(t[0], t[1]); }
      })();
    }
    function kidTick() {
      if (g.finished || !g.box.isConnected) { clearInterval(kidTimer); kidHide(); return; }
      var now = performance.now();
      if (now < calmUntil || podil() < 0.15) return;
      if (kidAt === null && now > nextThrow) { kidShow(KIDX[Math.floor(Math.random() * KIDX.length)]); kidUntil = now + 2600; setTimeout(function () { if (kidAt !== null && splats.length < 4) throwAt(); }, 700); return; }
      if (kidAt !== null && now > kidUntil) { kidHide(); nextThrow = now + 1800 + Math.random() * 1600; }
    }
    function calm() {
      kidHide(); calmUntil = performance.now() + 6000;
      SFX.pop(); vibrate(20);
      g.say("Kluk se uklidnil. Chvíli bude pokoj.");
    }
    function paintSteps() {
      var k = Math.min(DOTS, Math.floor(podil() / HOTOVO * DOTS));
      if (k < step) { step = k; g.set(k); }
    }
    function cleanSplats() {
      splats = splats.filter(function (q) {
        var done = q.pts.filter(function (sp) { return sp[2]; }).length >= q.pts.length * 0.8;
        if (done) { q.el.classList.add("pryc"); setTimeout(function () { q.el.remove(); }, 400); }
        return !done;
      });
    }

    var line = null, last = null, sndStop = null, sndT = 0;
    function rub(p) {
      pts.forEach(function (sp) {
        if (sp[2]) return;
        var dx = sp[0] - p.x, dy = sp[1] - p.y;
        if (dx * dx + dy * dy < R * R) { sp[2] = true; hit++; }
      });
      if (splats.length) cleanSplats();
      var k = Math.min(DOTS, Math.floor(podil() / HOTOVO * DOTS));
      if (k > step) {
        step = k; g.set(k); vibrate(15);
        if (k < DOTS) { SFX.pop(); sparkle(p.x, p.y - 6); g.say("Natřeno " + Math.round(k / DOTS * 100) + " %."); }
      }
      if (podil() >= HOTOVO && !splats.length && !g.finished) {
        top.classList.add("pryc"); // zbytek kaše zmizí sám
        zvuk(false); clearInterval(kidTimer); kidHide();
        g.finish();
      }
    }
    function sparkle(x, y) {
      var sh = g.svg.querySelector(".ks-shine");
      var gg = document.createElementNS("http://www.w3.org/2000/svg", "g");
      gg.setAttribute("class", "ks-spark");
      gg.setAttribute("transform", "translate(" + f1(x) + " " + f1(y) + ")");
      gg.innerHTML = '<path d="M0 -5 V5 M-5 0 H5 M-3 -3 L3 3 M3 -3 L-3 3"/>';
      sh.appendChild(gg);
      setTimeout(function () { gg.remove(); }, 900);
    }
    // zvuk drhnutí hraje, dokud se prst hýbe (nahrávka b.hra.zvuk, jinak syntetický šum)
    function zvuk(on) {
      clearTimeout(sndT);
      if (!on) { if (sndStop) { sndStop(); sndStop = null; } return; }
      if (!sndStop) {
        var h = sample(b.hra.zvuk, { loop: true, offset: Math.random() * 3, gain: 0.9, fadeIn: 0.06 });
        sndStop = h ? h.stop : null;
        if (!h) SFX.wipe();
      }
      sndT = setTimeout(function () { zvuk(false); }, 180);
    }
    function add(p) {
      if (!line) return;
      if (last) {
        var dx = p.x - last.x, dy = p.y - last.y, dist = Math.sqrt(dx * dx + dy * dy), steps = Math.ceil(dist / 3);
        for (var i = 1; i <= steps; i++) rub({ x: last.x + dx * i / steps, y: last.y + dy * i / steps });
        if (dist > 1.2 && !g.finished) zvuk(true);
      } else rub(p);
      line.setAttribute("points", (line.getAttribute("points") || "") + " " + f1(p.x) + "," + f1(p.y));
      last = p;
    }
    var st = g.stage;
    st.addEventListener("pointerdown", function (e) {
      if (g.finished) return;
      g.hideTip();
      var p0 = pt(g.svg, e);
      if (kidAt !== null && Math.abs(p0.x - kidAt) < 18 && p0.y > 112) { e.preventDefault(); calm(); return; }
      if (!kidTimer && !hotovo) kidTimer = setInterval(kidTick, 300);
      loadSample(b.hra.zvuk);
      try { st.setPointerCapture(e.pointerId); } catch (x) {}
      line = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
      rag.appendChild(line); last = null;
      add(pt(g.svg, e));
      e.preventDefault();
    });
    st.addEventListener("pointermove", function (e) { if (line && !g.finished) add(pt(g.svg, e)); });
    function end() { line = null; last = null; zvuk(false); }
    st.addEventListener("pointerup", end);
    st.addEventListener("pointercancel", end);
    if (!hotovo) { st.classList.add("hr-draw"); loadSample(b.hra.zvuk); }
    // bez dotyku a myši (čtečka obrazovky): tlačítko natře další kus fasády
    var kb = E("button", { class: "hr-sr", text: "Natřít další kus školky" });
    kb.addEventListener("click", function () {
      var z = ZDI.filter(function (w) { return pts.some(function (p) { return !p[2] && p[0] > w[0] && p[0] < w[2] && p[1] > w[1] && p[1] < w[3]; }); })[0];
      if (!z) return;
      line = document.createElementNS("http://www.w3.org/2000/svg", "polyline"); rag.appendChild(line); last = null;
      for (var y = z[1]; y <= z[3]; y += 12) { add({ x: z[0], y: y }); add({ x: z[2], y: y + 6 }); }
      end();
    });
    if (!hotovo) g.box.appendChild(kb);
    return g.box;
  };

  // =====================================================================
  // 3) Mateřská škola: pexeso se školkovými značkami (6 dvojic, pokaždé jinak zamíchané)
  // Stopky a počet otočení, nic se neukládá.
  // =====================================================================
  var ZNACKY = {
    hruska: { jm: "hruška", d: [
      ["M20 10 C16 10 15.5 14 15.5 17 C15.5 20.5 10 22 10 28.5 C10 34 15 36 20 36 C25 36 30 34 30 28.5 C30 22 24.5 20.5 24.5 17 C24.5 14 24 10 20 10 Z", "#d6dc7a"],
      ["M20 10 C20 7.5 21 5.5 22.5 4", 0],
      ["M21.5 7.5 C24 4.5 28 4.5 30 6 C27.5 9 24 9.5 21.5 7.5 Z", "#8fb85a"]] },
    hribek: { jm: "hříbek", d: [
      ["M15 23 C15 28 14.5 32 13 35.5 C17 36.5 23 36.5 27 35.5 C25.5 32 25 28 25 23", "#f3ead6"],
      ["M5.5 23 C5.5 12.5 12.5 7 20 7 C27.5 7 34.5 12.5 34.5 23 C26 25 14 25 5.5 23 Z", "#b5652b"],
      ["M13 13 A2 2 0 1 0 17 13 A2 2 0 1 0 13 13 M23 11.5 A1.6 1.6 0 1 0 26.2 11.5 A1.6 1.6 0 1 0 23 11.5 M26 18 A2 2 0 1 0 30 18 A2 2 0 1 0 26 18 M9.5 19 A1.4 1.4 0 1 0 12.3 19 A1.4 1.4 0 1 0 9.5 19", "#fffdf7", 0.9]] },
    tresne: { jm: "třešně", d: [
      ["M13 24 C15 17 19 10 25 6 M27 25 C26 18 26 11 25 6", 0],
      ["M25 6 C29 2.5 34 3.5 36 5.5 C33 9.5 28 9.5 25 6 Z", "#8fb85a"],
      ["M7 29 A6 6 0 1 0 19 29 A6 6 0 1 0 7 29 Z", "#c2341e"],
      ["M21 30 A6 6 0 1 0 33 30 A6 6 0 1 0 21 30 Z", "#c2341e"],
      ["M10 27 C10.5 25.5 11.5 25 12.5 24.8 M24 28 C24.5 26.5 25.5 26 26.5 25.8", 0, 1]] },
    slunicko: { jm: "sluníčko", d: [
      ["M20 3.5 V8 M20 32 V36.5 M3.5 20 H8 M32 20 H36.5 M8.3 8.3 L11.5 11.5 M28.5 28.5 L31.7 31.7 M31.7 8.3 L28.5 11.5 M11.5 28.5 L8.3 31.7", 0],
      ["M11 20 A9 9 0 1 0 29 20 A9 9 0 1 0 11 20 Z", "#eeb33b"],
      ["M16.5 18.5 V19.3 M23.5 18.5 V19.3 M16 22.5 C18 25 22 25 24 22.5", 0, 1.3]] },
    kyticka: { jm: "kytička", d: [
      ["M20 21 V37", 0],
      ["M20 31 C23.5 27 28 27.5 30 29 C27.5 32.5 23 33 20 31 Z", "#8fb85a"],
      ["M20 3.5 A4.6 4.6 0 0 1 24.4 10.4 A4.6 4.6 0 0 1 26.8 17.8 A4.6 4.6 0 0 1 20 22 A4.6 4.6 0 0 1 13.2 17.8 A4.6 4.6 0 0 1 15.6 10.4 A4.6 4.6 0 0 1 20 3.5 Z", "#f2a7b8"],
      ["M16.6 13.6 A3.4 3.4 0 1 0 23.4 13.6 A3.4 3.4 0 1 0 16.6 13.6 Z", "#eeb33b"]] },
    rybicka: { jm: "rybička", d: [
      ["M28 20 L36 12.5 L35 27.5 Z", "#9fc3ee"],
      ["M5 20 C10.5 11.5 23 10.5 29.5 20 C23 29.5 10.5 28.5 5 20 Z", "#9fc3ee"],
      ["M12.5 17.5 V18.6 M8 22 C8.8 22.6 9.6 22.6 10.4 22 M19 14.5 C21 17.5 21 22.5 19 25.5", 0, 1.2]] },
    destnik: { jm: "deštník", d: [
      ["M20 21 V32.5 C20 35.5 15 35.5 15 32.5 M20 7 V3.8", 0],
      ["M4.5 21.5 C4.5 12.5 11.5 7 20 7 C28.5 7 35.5 12.5 35.5 21.5 C33.5 19.5 30.5 19.5 28.5 21.5 C26.5 19.5 23 19.5 20 21.5 C17 19.5 13.5 19.5 11.5 21.5 C9.5 19.5 6.5 19.5 4.5 21.5 Z", "#c2341e"],
      ["M20 7 C16 11 15 16 15.6 20.2 M20 7 C24 11 25 16 24.4 20.2", 0, 1]] },
    lodicka: { jm: "lodička", d: [
      ["M20 27 V5.5", 0],
      ["M21.5 8 L32 24.5 H21.5 Z", "#fffdf7"],
      ["M20 5.5 L25.5 7.5 L20 9.6 Z", "#c2341e", 1],
      ["M5.5 27 H34.5 L30 34 H10 Z", "#b5652b"],
      ["M3.5 37.5 C7.5 35.5 10.5 39.5 14.5 37.5 C18.5 35.5 21.5 39.5 25.5 37.5 C29.5 35.5 32.5 39.5 36.5 37.5", 0, 1.2, "#1f5fbf"]] }
  };
  function znackaSvg(P, k) {
    return '<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + ZNACKY[k].d.map(function (c) {
      return (c[1] ? '<path d="' + c[0] + '" fill="' + c[1] + '"/>' : "") + ln(P, c[0], c[2] || 1.6, "", c[3]);
    }).join("") + '</svg>';
  }
  function pxCas(s) {
    var m = Math.floor(s / 60), r = (s - m * 60).toFixed(1).replace(".", ",");
    return m ? m + ":" + (s - m * 60 < 10 ? "0" : "") + r : r + " s";
  }
  HRY.pexeso = function (b, hotovo, onDone) {
    var P = "px-", PARU = 6;
    var klice = Object.keys(ZNACKY);
    // pokaždé jiný výběr šesti značek i jiné rozložení (Fisher–Yates)
    function zamichej(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    var vyber = zamichej(klice.slice()).slice(0, PARU);
    var karty = zamichej(vyber.concat(vyber));
    var html = '<svg class="px-defs" width="0" height="0" aria-hidden="true">' + defs(P) + '</svg><div class="px-grid">' +
      karty.map(function (k, i) {
        return '<button type="button" class="px-k" data-i="' + i + '" aria-label="Kartička ' + (i + 1) + ', otočená rubem">' +
          '<span class="px-in"><span class="px-rub"></span><span class="px-lic">' + znackaSvg(P, k) + '</span></span></button>';
      }).join("") + '</div>';
    var g = shell(b, hotovo, { svg: html, dots: PARU, tip: "Otoč dvě kartičky", label: "Pexeso se školkovými značkami, 12 kartiček" });
    g.onDone(onDone);
    var fb = g.box.querySelector(".feedback");
    var bar = E("div", { class: "px-bar", "aria-live": "off" });
    var casEl = E("span", { class: "px-cas", text: "0,0 s" }), tahEl = E("span", { class: "px-tahy", text: "0 otočení" });
    bar.appendChild(casEl); bar.appendChild(tahEl);
    g.box.insertBefore(bar, g.stage);
    var els = Array.prototype.slice.call(g.stage.querySelectorAll(".px-k"));
    var otoc = [], hotovych = 0, tahy = 0, t0 = 0, stopky = null, zamek = false;

    if (hotovo) {
      els.forEach(function (el) { el.classList.add("lic", "par"); el.disabled = true; });
      bar.hidden = true;
      fb.textContent = "Všechny značky mají svou dvojici. Zahraj si znovu a zkus být rychlejší!";
      return g.box;
    }
    function tik() { casEl.textContent = pxCas((performance.now() - t0) / 1000); }
    function konec() {
      clearInterval(stopky);
      var t = Math.round((performance.now() - t0) / 100) / 10;
      casEl.textContent = pxCas(t);
      var posledni = ZNACKY[karty[otoc[0]]];
      var cas = pxCas(t) + " a " + tahy + " otočení", h = (b.hra.hotovo || "").replace("{znacka}", posledni ? posledni.jm : "");
      fb.textContent = h.indexOf("{cas}") >= 0 ? h.replace("{cas}", cas) : h + " Tvůj čas: " + cas + ".";
      g.finish();
    }
    els.forEach(function (el) {
      el.addEventListener("click", function () {
        if (g.finished || zamek || el.classList.contains("lic")) return;
        if (!t0) { t0 = performance.now(); stopky = setInterval(tik, 100); g.hideTip(); }
        el.classList.add("lic"); el.setAttribute("aria-label", "Kartička: " + ZNACKY[karty[+el.dataset.i]].jm);
        (Math.random() < 0.5 ? SFX.karta : SFX.karta2)(); vibrate(8);
        otoc.push(+el.dataset.i);
        if (otoc.length < 2) return;
        tahy++; tahEl.textContent = tahy + " otočení";
        var a = els[otoc[0]], c = els[otoc[1]];
        if (karty[otoc[0]] === karty[otoc[1]]) {
          hotovych++; g.set(hotovych);
          setTimeout(function () { a.classList.add("par"); c.classList.add("par"); a.disabled = c.disabled = true; SFX.pop(); vibrate(20); }, 250);
          var posl = otoc[0]; otoc = [];
          if (hotovych === PARU) { otoc = [posl]; setTimeout(konec, 700); }
          else g.say("Dvojice! Zbývá " + (PARU - hotovych) + ".");
        } else {
          zamek = true;
          setTimeout(function () {
            [a, c].forEach(function (e) { e.classList.remove("lic"); e.setAttribute("aria-label", "Kartička " + (+e.dataset.i + 1) + ", otočená rubem"); });
            otoc = []; zamek = false; SFX.karta(undefined, false, { gain: 0.6, rate: 0.9 });
          }, 850);
        }
      });
    });
    return g.box;
  };

  // ---------- 3) Najdi rozdíly: dvě bílé školky nad sebou, dole je 6 změn ----------
  // [id, x, y, poloměr zásahu, kresba] v souřadnicích kresby 200 × 150
  var ROZDILY = [
    ["kocka", 31, 54, 10, function (P) {
      return '<g transform="translate(31 62)">' + shape(P, "M-5 0 C-6 -5 -4 -9 -1 -9 C1 -9 4 -7 4 0 Z", "#8a847a", 1) +
        shape(P, "M-3 -9 C-4 -12 -3 -14 -2.2 -15.5 L-0.6 -13.2 L1 -15.5 C2 -14 2.4 -11.5 1.6 -9 Z", "#8a847a", 1) +
        ln(P, "M4 -1 C8 -1 9 -5 7 -8", 1) + '</g>';
    }],
    ["komin", 185, 50, 11, function (P) {
      return shape(P, "M181 62 V50 H189 V62", "#c9a38a", 1.1) + ln(P, "M180 50 H190", 1.2) +
        '<g fill="#d8d3c8">' + '<circle cx="186" cy="44" r="3"/><circle cx="189" cy="38" r="3.6"/><circle cx="185" cy="32" r="3"/></g>' +
        ln(P, "M183 44 A3 3 0 1 1 189 44 M185.5 38 A3.6 3.6 0 1 1 192.5 38 M182 32 A3 3 0 1 1 188 32", 0.7);
    }],
    ["prapor", 105, 11, 10, function (P) {
      return ln(P, "M100 20 V3.5", 1.1) + shape(P, "M100.5 4 C104 3 108 5.5 113 4.2 V11 C108 12.3 104 9.8 100.5 11 Z", "#c2341e", 1);
    }],
    ["kvetina", 152, 84, 9, function (P) {
      return ln(P, "M152.5 87 V80", 0.9) + shape(P, "M152.5 80 m-2.6 0 a2.6 2.6 0 1 0 5.2 0 a2.6 2.6 0 1 0 -5.2 0", "#f2a7b8", 0.8) +
        shape(P, "M148.5 87 H156.5 L155.6 92 H149.4 Z", "#b5652b", 1);
    }],
    ["okno", 47, 120, 11, function () {
      return '<rect x="38.6" y="106.6" width="16.8" height="26.8" fill="#fbfaf6"/>';
    }],
    ["kybl", 105, 135, 8, function (P) {
      return shape(P, "M100.6 131 H109.4 L108.4 140 H101.6 Z", "#9fc3ee", 1) + ln(P, "M100.6 131 C101 126.5 109 126.5 109.4 131", 0.8) +
        '<ellipse cx="105" cy="131" rx="4.4" ry="1.1" fill="#f7e6a4"/>';
    }]
  ];
  HRY.rozdily = function (b, hotovo, onDone) {
    var P = "rz-", CISTA = b.hra.obrazek || "img/racice/3-skolka-cista.svg", DY = 156;
    var svg = '<svg viewBox="0 0 200 306" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Dva obrázky školky nad sebou, dole je šest rozdílů">' +
      defs(P) + backdrop(CISTA) +
      '<g transform="translate(0 ' + DY + ')">' + backdrop(CISTA) + ROZDILY.map(function (r) { return r[4](P); }).join("") + '</g>' +
      '<path d="M0 153 H200" stroke="' + INK + '" stroke-width="1.2" stroke-dasharray="3 3"/>' +
      '<g class="rz-krouzky" fill="none" stroke="#c2341e" stroke-width="1.8"></g><g class="rz-vedle"></g></svg>';
    var g = shell(b, hotovo, { svg: svg, dots: ROZDILY.length, tip: "Klepni na rozdíl", label: "Najdi šest rozdílů mezi obrázky" });
    g.onDone(onDone);
    var kr = g.svg.querySelector(".rz-krouzky"), vedle = g.svg.querySelector(".rz-vedle");
    var nasel = {};
    function krouzek(r) {
      [0, DY].forEach(function (dy) {
        var c = document.createElementNS("http://www.w3.org/2000/svg", "ellipse");
        c.setAttribute("cx", r[1]); c.setAttribute("cy", r[2] + dy); c.setAttribute("rx", r[3] + 1); c.setAttribute("ry", r[3]);
        c.setAttribute("filter", "url(#" + P + "w1)"); c.setAttribute("class", "rz-kr");
        kr.appendChild(c);
      });
    }
    if (hotovo) { ROZDILY.forEach(krouzek); return g.box; }
    g.stage.addEventListener("click", function (e) {
      if (g.finished) return;
      var p = pt(g.svg, e), y = p.y >= DY - 3 ? p.y - DY : p.y;
      g.hideTip();
      var r = ROZDILY.filter(function (q) { return !nasel[q[0]] && Math.hypot(q[1] - p.x, q[2] - y) < q[3] + 3; })[0];
      if (r) {
        nasel[r[0]] = 1; krouzek(r); SFX.pop(); vibrate(20);
        var n = Object.keys(nasel).length; g.set(n);
        if (n === ROZDILY.length) g.finish();
        else g.say("Máš " + n + " z " + ROZDILY.length + ".");
      } else {
        var x = document.createElementNS("http://www.w3.org/2000/svg", "path");
        x.setAttribute("d", "M" + (p.x - 3) + " " + (p.y - 3) + " l6 6 m0 -6 l-6 6");
        x.setAttribute("class", "rz-x"); vedle.appendChild(x);
        setTimeout(function () { x.remove(); }, 700);
        SFX.tick(); g.bump();
      }
    });
    return g.box;
  };

  // ---------- 3) Kopnutí do kýble: krátká animace bez hraní ----------
  HRY.kopanec = function (b, hotovo, onDone) {
    var P = "kp-";
    var svg = '<svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Kluk u školky a kýbl s kaší">' +
      defs(P) + backdrop(b.hra.obrazek || "img/racice/3-skolka-cista.svg") +
      '<g class="kp-kase">' + backdrop(b.hra.potom || "img/racice/3-skolka-kase.svg") + '</g>' +
      // v noci přibude protestní nápis (bílá školka s kaší a NA KAŠI ZÁLEŽÍ)
      '<g class="kp-napis">' + backdrop(b.hra.noc || "img/racice/3-skolka-bila.svg") + '</g>' +
      '<g class="kp-kid" transform="translate(120 130) scale(1.5)">' +
        '<g class="kp-noha">' + ln(P, "M2 -1 L3 6", 2) + '</g>' + ln(P, "M-2 -1 L-3 6", 2) +
        shape(P, "M-7 0 C-7 -10 -5 -16 0 -16 C5 -16 7 -10 7 0 Z", "#9fc3ee", 1.3) +
        '<circle cx="0" cy="-21" r="6.2" fill="#f6e2da"/>' + ln(P, "M-6.2 -21 A6.2 6.2 0 1 0 6.2 -21 A6.2 6.2 0 1 0 -6.2 -21", 1.3) +
        ln(P, "M-5.5 -24 C-3 -29 3 -29 5.8 -24 M-3 -27 L-1 -24 M1 -27.5 L2.5 -24", 1.1) +
        '<g class="kp-zly">' + ln(P, "M-3 -23 L-1 -22 M3 -23 L1 -22 M-2 -17.8 C-1 -18.8 1 -18.8 2 -17.8", 0.9) + '</g>' +
        '<g class="kp-smich">' + ln(P, "M-2.4 -21.5 V-20.6 M2.4 -21.5 V-20.6 M-2.4 -18.6 C-1 -16.6 1 -16.6 2.4 -18.6", 0.9) + '</g>' +
        ln(P, "M-5 -13 L-9 -6 M5 -13 L9 -6", 1.6) +
      '</g>' +
      '<g class="kp-kybl" transform="translate(134 140)">' + shape(P, "M-5 -10 H5 L4 0 H-4 Z", "#9fc3ee", 1.1) +
        ln(P, "M-5 -10 C-4.6 -15 4.6 -15 5 -10", 0.8) + '<ellipse cx="0" cy="-10" rx="4.8" ry="1.2" fill="#f7e6a4"/></g>' +
      '</svg>';
    var g = shell(b, hotovo, { svg: svg, label: "Kluk u školky a kýbl s kaší" });
    g.onDone(onDone);
    var kid = g.svg.querySelector(".kp-kid"), kybl = g.svg.querySelector(".kp-kybl");
    if (hotovo) { g.svg.classList.add("kp-po", "kp-noc"); kybl.style.display = "none"; return g.box; }
    var btn = E("button", { class: "btn btn-primary btn-block", type: "button", text: "A co bylo dál?" });
    g.box.insertBefore(btn, g.box.querySelector(".dj-count"));
    btn.addEventListener("click", function () {
      btn.hidden = true;
      kid.classList.add("kopa"); SFX.kopnuti(); vibrate(30);
      var t0 = performance.now(), D = 700;
      (function let_() {
        var k = Math.min(1, (performance.now() - t0) / D);
        var x = 134 - 40 * k, y = 140 - 70 * Math.sin(k * Math.PI * 0.85) - 10 * k;
        kybl.setAttribute("transform", "translate(" + f1(x) + " " + f1(y) + ") rotate(" + f1(-200 * k) + ")");
        if (k < 1) return requestAnimationFrame(let_);
        g.svg.classList.add("kp-po");
        var c = ac(); [0, 0.14, 0.3].forEach(function (d, k) { (k % 2 ? SFX.plesk2 : SFX.plesk)(c && d ? c.currentTime + d : undefined); });
        vibrate([20, 40, 20, 40, 40]);
        kybl.style.display = "none"; kid.classList.remove("kopa");
        setTimeout(function () { g.svg.classList.add("kp-noc"); SFX.stetec(); }, 1400);
        setTimeout(function () { g.finish(false, true); }, 2600);
      })();
    });
    return g.box;
  };

  // ---------- 3) Zabav kluka: pexeso → rozdíly → kopnutí, jeden úkol z několika kroků ----------
  HRY.zabav = function (b, hotovo, onDone) {
    var wrap = E("div", { class: "hr-zabav" });
    var kroky = b.hra.kroky || [];
    var hlas = window.PD_UKOL_HLAS || function (n) { return n; };
    function sub(k) { return { id: b.id, ilustrace: b.ilustrace, hra: k }; }
    var karta = null; // jedna karta úkolu: další krok se do ní „přelije“ místo nové karty pod ní
    function sloucit(n, k) {
      if (!karta) { karta = n; wrap.appendChild(n); return; }
      var kick = karta.querySelector(".kicker"), h3 = karta.querySelector("h3");
      if (kick) kick.textContent = k.kicker || kick.textContent;
      if (h3) h3.textContent = k.nadpis;
      // zadání a ovládání předchozího kroku pryč, jeho výsledek (feedback) zůstane jako most
      Array.prototype.slice.call(karta.children).forEach(function (c) {
        if (!c.classList.contains("feedback") && !c.classList.contains("ukol-hlava") && !c.classList.contains("kicker") && c.tagName !== "H3") c.remove();
      });
      karta.classList.remove("done");
      Array.prototype.slice.call(n.children).forEach(function (c) {
        if (c.classList.contains("ukol-hlava") || c.classList.contains("kicker") || c.tagName === "H3") return;
        if (c.classList.contains("dj-stage")) c.classList.add("hr-prolni");
        karta.appendChild(c);
      });
      karta.className = n.className;
    }
    if (hotovo) { kroky.forEach(function (k) { sloucit(hlas(HRY[k.typ](sub(k), true, null), k), k); }); return wrap; }
    var i = 0;
    (function dalsi() {
      if (i >= kroky.length) { if (onDone) onDone(); return; }
      var k = kroky[i++];
      sloucit(hlas(HRY[k.typ](sub(k), false, dalsi), k), k);
      if (i > 1) setTimeout(function () { karta.scrollIntoView({ behavior: "smooth", block: "start" }); }, 150);
    })();
    return wrap;
  };

  // =====================================================================
  // 4) Kříž: zapal svíčku
  // =====================================================================
  HRY.svicka = function (b, hotovo, onDone) {
    var P = "sv-";
    var flame = "M0 0 C-4 -3 -4 -9 0 -18 C4 -9 4 -3 0 0 Z", core = "M0 -1 C-1.8 -3 -1.8 -6 0 -10 C1.8 -6 1.8 -3 0 -1 Z";
    // čtyři svíčky ve skleničkách na podstavci kříže, krabička sirek v trávě vpravo
    var JARS = [18, 36, 54, 72], JT = 91, JB = 110, WY = 96;
    var PROSBY = b.hra.prosby || ["První svíčka hoří.", "Dvě svíčky hoří.", "Tři svíčky hoří.", "Všechny svíčky hoří."];
    function jar(x, k) {
      var l = x - 7, r = x + 7;
      return '<g class="sv-c" data-k="' + k + '">' +
        '<circle class="sv-glow" cx="' + x + '" cy="' + (WY - 4) + '" r="20" fill="url(#' + P + 'glow)"/>' +
        '<path d="M' + (l + 1) + ' ' + JB + ' L' + l + ' ' + JT + ' H' + r + ' L' + (r - 1) + ' ' + JB + ' Z" fill="#fbf8f0" opacity=".85"/>' +
        shape(P, "M" + (x - 4.5) + " " + JB + " V" + (WY + 2) + " C" + (x - 4.5) + " " + WY + " " + (x + 4.5) + " " + WY + " " + (x + 4.5) + " " + (WY + 2) + " V" + JB + " Z", "#fffdf7", 1) +
        '<path d="M' + (l + 1) + ' ' + JB + ' L' + l + ' ' + JT + ' H' + r + ' L' + (r - 1) + ' ' + JB + ' Z" fill="url(#' + P + 'red)" opacity=".28"/>' +
        ln(P, "M" + (l + 1) + " " + JB + " L" + l + " " + JT + " M" + r + " " + JT + " L" + (r - 1) + " " + JB + " M" + l + " " + JT + " C" + l + " " + (JT - 2) + " " + r + " " + (JT - 2) + " " + r + " " + JT + " C" + r + " " + (JT + 2) + " " + l + " " + (JT + 2) + " " + l + " " + JT, 1.1) +
        ln(P, "M" + (l + 2) + " " + (JT + 4) + " L" + (l + 2.6) + " " + (JB - 4), 0.6, ' opacity=".5"', "#fff") +
        ln(P, "M" + x + " " + WY + " C" + x + " " + (WY - 1.5) + " " + (x + 0.6) + " " + (WY - 2.4) + " " + x + " " + (WY - 3), 0.9) +
        '<g class="sv-flame" transform="translate(' + x + " " + (WY - 2.6) + ') scale(.55)"><g class="sv-fl"><path d="' + flame + '" fill="#ffe9a0"/>' + ln(P, flame, 1.6) +
        '<path d="' + core + '" fill="#eeb33b"/></g></g></g>';
    }
    var svg = '<svg viewBox="0 30 168 126" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Čtyři svíčky ve skleničkách na podstavci památného kříže a krabička sirek">' +
      defs(P, '<radialGradient id="' + P + 'glow"><stop offset="0" stop-color="#ffd84a" stop-opacity=".75"/><stop offset=".5" stop-color="#ffd84a" stop-opacity=".25"/><stop offset="1" stop-color="#ffd84a" stop-opacity="0"/></radialGradient>') +
      paper(P) +
      ln(P, "M0 112 C40 106 110 100 168 106", 0.8) + ln(P, "M120 52 C123 46 130 46 132 51 C138 49 142 54 138 57 H120 C116 56 117 52 120 52 Z", 0.8) +
      ln(P, "M0 140 C60 139 120 141 168 140", 1) + ln(P, "M88 140 l2 -6 l2 6 M94 140 l1 -4 l2 4 M20 150 l2 -5 l2 5 M70 152 l1 -4 l2 4 M120 149 l2 -5 l2 5 M150 151 l1 -4 l2 4", 0.6) +
      // kříž: dřík s příčným ramenem a podstavec
      shape(P, "M37 0 H53 V96 H37 Z", "#f9f7f1", 1.6) + '<path d="M37 0 H53 V96 H37 Z" fill="url(#' + P + 'x)" opacity=".5"/>' +
      shape(P, "M18 44 H72 V52 H18 Z", "#f9f7f1", 1.6) + ln(P, "M43 60 L47 72 L44 82", 0.7) +
      shape(P, "M14 96 H76 V110 H14 Z", "#f9f7f1", 1.6) + shape(P, "M6 110 H84 V140 H6 Z", "#f9f7f1", 1.6) +
      '<path d="M6 110 H84 V140 H6 Z" fill="url(#' + P + 'xx)" opacity=".35"/>' + ln(P, "M26 122 H64 M30 128 H60", 0.8) +
      JARS.map(jar).join("") +
      // krabička sirek se škrtátkem
      '<g class="sv-box">' + shape(P, "M100 122 H164 V140 H100 Z", "#e9e5db", 1.4) +
        '<path d="M100 116 H164 V122 H100 Z" fill="#8a5a3a"/>' + ln(P, "M100 116 H164 V122 H100 Z", 1.1) +
        ln(P, "M104 118 L108 120 M112 118 L116 120 M120 118 L124 120 M128 118 L132 120 M136 118 L140 120 M144 118 L148 120 M152 118 L156 120", 0.6, ' opacity=".6"', "#fff") +
        '<g class="sv-left"></g></g>' +
      // vítr: čárky zleva
      '<g class="sv-wind" fill="none" stroke="' + INK + '" stroke-width="1.2" stroke-linecap="round">' +
        '<path d="M60 62 C80 58 96 66 116 60"/><path d="M74 78 C96 74 108 82 130 76"/><path d="M58 96 C76 92 88 100 106 94"/>' +
        '<path d="M120 66 C124 62 128 66 125 69" /></g>' +
      // sirka v ruce: hlavička je v počátku, dřívko vede dolů doprava k prstu
      '<g class="sv-match" transform="translate(-50 -50)"><g class="sv-stick">' +
        '<path d="M0 0 L22 18" stroke="#d8b98a" stroke-width="3.2" stroke-linecap="round"/>' + ln(P, "M0 0 L22 18", 0.6) +
        '<path class="sv-char" d="M0 0 L22 18" stroke="#3a3230" stroke-width="3.3" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100"/>' +
        '<circle class="sv-head" cx="0" cy="0" r="2.6" fill="#c2341e"/></g>' +
        '<g class="sv-mf" transform="translate(-1 -2) rotate(-38)"><path d="' + flame + '" transform="scale(.55)" fill="#ffe9a0" stroke="' + INK + '" stroke-width="1.6"/></g></g>' +
      '</svg>';
    var g = shell(b, hotovo, { svg: svg, dots: JARS.length, tipTop: true, tip: "Vezmi sirku a škrtni o krabičku", label: "Čtyři svíčky u kříže a krabička sirek" });
    g.onDone(onDone);
    if (!hotovo) loadSample(b.hra.zvuk);
    // Sirku vezmeš prstem, škrtneš švihem přes hnědé škrtátko a hořící doneseš ke knotům.
    // Jedna sirka může zapálit víc svíček, když stihneš. S každou zapálenou svíčkou fouká častěji a déle
    // a sirka hoří kratší dobu. Při větru zhasne, pokud není ve skleničce.
    var STRIP = [98, 108, 166, 126], OFF = { x: -20, y: -17 };
    var s = g.svg, match = s.querySelector(".sv-match"), char = s.querySelector(".sv-char"), wind = s.querySelector(".sv-wind"), left = s.querySelector(".sv-left");
    var cs = [].slice.call(s.querySelectorAll(".sv-c"));
    var MATCHES = 8, have = MATCHES, used = 0, n = 0, on = {}, holding = false, burning = false, burnT0 = 0, burnLen = 0, lastP = null, lastT = 0, raf = 0, nextGust = 0, gustPhase = 0, gustT = 0;
    function lvl() { return { burn: 7000 - n * 700, gap: 2600 - n * 500, warn: 900 - n * 130, len: 1100 + n * 350 }; }
    function drawLeft() {
      var h = "";
      for (var i = 0; i < have; i++) h += '<path d="M' + (107 + i * 7) + ' 127 V138" stroke="#d8b98a" stroke-width="2.4" stroke-linecap="round"/><circle cx="' + (107 + i * 7) + '" cy="126" r="1.7" fill="#c2341e"/>';
      left.innerHTML = h;
    }
    function lit() { s.classList.add("lit"); match.style.opacity = 0; cs.forEach(function (c) { c.classList.add("on"); }); }
    if (hotovo) lit(); else drawLeft();
    function place(p) { match.setAttribute("transform", "translate(" + f1(p.x + OFF.x) + " " + f1(p.y + OFF.y) + ")"); }
    function head(p) { return { x: p.x + OFF.x, y: p.y + OFF.y }; }
    function inGlass(q) { return JARS.some(function (x) { return q.x > x - 9 && q.x < x + 9 && q.y > JT - 3 && q.y < JB + 2; }); }
    function out(msg) {
      burning = false; holding = false; cancelAnimationFrame(raf);
      s.classList.remove("holding", "burning"); wind.classList.remove("warn", "on");
      match.style.opacity = 0; char.setAttribute("stroke-dasharray", "0 100");
      if (!have) { have = MATCHES; setTimeout(function () { if (!g.finished) { drawLeft(); g.say("Sirky došly, ale kostelník ti podal novou krabičku."); } }, 900); }
      g.say(msg); g.tip("Vezmi další sirku");
      vibrate([20, 40, 20]);
    }
    function frame() {
      if (!burning || g.finished) return;
      var now = performance.now(), q = Math.min(1, (now - burnT0) / burnLen), L = lvl();
      char.setAttribute("stroke-dasharray", f1(q * 100) + " 100");
      s.querySelector(".sv-mf").style.transform = "scale(" + f1(1 - q * 0.45) + ")";
      if (q >= 1) { out("Sirka dohořela a spálila prsty. Au! Příště rychleji."); return; }
      // poryvy větru: varování, foukání, klid
      if (gustPhase === 0 && now > nextGust) { gustPhase = 1; gustT = now; wind.classList.add("warn"); g.say("Zvedá se vítr!"); }
      else if (gustPhase === 1 && now - gustT > L.warn) { gustPhase = 2; gustT = now; wind.classList.remove("warn"); wind.classList.add("on"); SFX.vitr(); }
      else if (gustPhase === 2) {
        if (lastP && !inGlass(head(lastP))) { SFX.sfouknuti(); out("Fouklo a sirka zhasla. Při větru ji schovej do skleničky."); return; }
        if (now - gustT > L.len) { gustPhase = 0; wind.classList.remove("on"); nextGust = now + L.gap + Math.random() * 1400; g.say(""); }
      }
      raf = requestAnimationFrame(frame);
    }
    function ignite() {
      var L = lvl();
      burning = true; burnT0 = performance.now(); burnLen = L.burn; gustPhase = 0; nextGust = burnT0 + 1500 - n * 250 + Math.random() * 1000;
      s.classList.add("burning"); s.querySelector(".sv-mf").style.transform = "";
      if (!sample(b.hra.zvuk, { gain: 1 })) SFX.match();
      vibrate(25); g.say(n ? "Hoří! Další svíčka." : "Hoří! Teď ke knotu."); g.hideTip();
      raf = requestAnimationFrame(frame);
    }
    function zapal(k) {
      on[k] = 1; cs[k].classList.add("on"); n++; g.set(n);
      SFX.pop(); vibrate(30);
      if (n === JARS.length) { done(); return; }
      g.say(PROSBY[n - 1] + (n === JARS.length - 1 ? " Poslední svíčka, vítr sílí." : " Vítr sílí."));
    }
    function done() {
      burning = false; cancelAnimationFrame(raf); wind.classList.remove("warn", "on");
      var fb = g.box.querySelector(".feedback");
      if (fb && b.hra.hotovo) fb.textContent = b.hra.hotovo.replace("{sirky}", used + " " + (used === 1 ? "sirku" : used < 5 ? "sirky" : "sirek"));
      setTimeout(function () { g.say(PROSBY[JARS.length - 1]); }, 50);
      lit(); SFX.bell(); vibrate(40); g.finish(false, true);
    }
    var st = g.stage;
    st.addEventListener("pointerdown", function (e) {
      if (g.finished || holding) return;
      e.preventDefault(); ac();
      try { st.setPointerCapture(e.pointerId); } catch (x) {}
      var p = pt(s, e);
      holding = true; have--; drawLeft();
      g.hideTip(); g.say("Škrtni švihem přes hnědé škrtátko.");
      s.classList.add("holding"); match.style.opacity = 1; char.setAttribute("stroke-dasharray", "0 100");
      lastP = p; lastT = performance.now(); place(p);
    });
    st.addEventListener("pointermove", function (e) {
      if (!holding || g.finished) return;
      var p = pt(s, e), now = performance.now(), hd = head(p), dt = Math.max(1, now - lastT);
      var v = Math.hypot(p.x - lastP.x, p.y - lastP.y) / dt;
      place(p);
      if (!burning && hd.x > STRIP[0] && hd.x < STRIP[2] && hd.y > STRIP[1] && hd.y < STRIP[3]) {
        if (v > 0.12) { used++; ignite(); } else if (Math.random() < 0.08) SFX.skrtani();
      }
      if (burning) JARS.forEach(function (x, k) { if (!on[k] && !g.finished && Math.hypot(hd.x - x, hd.y - (WY - 3)) < 6) zapal(k); });
      lastP = p; lastT = now;
    });
    function up() {
      if (!holding || g.finished) return;
      if (burning) out("Sirka spadla do trávy a zhasla.");
      else { holding = false; have++; drawLeft(); s.classList.remove("holding"); match.style.opacity = 0; g.say(""); g.tip("Vezmi sirku a škrtni o krabičku"); }
    }
    st.addEventListener("pointerup", up);
    st.addEventListener("pointercancel", up);
    if (!hotovo) st.classList.add("hr-draw");
    // bez dotyku: tlačítko zapálí další svíčku
    var kb = E("button", { class: "hr-sr", text: "Škrtnout sirkou a zapálit další svíčku" });
    kb.addEventListener("click", function () {
      if (g.finished) return;
      if (!sample(b.hra.zvuk, { gain: 1 })) SFX.match();
      used++; for (var k = 0; k < JARS.length; k++) if (!on[k]) { zapal(k); break; }
    });
    if (!hotovo) g.box.appendChild(kb);
    return g.box;
  };

  // =====================================================================
  // 5) Stadion: umlč ampliony kamenem
  // =====================================================================
  // Švihnutí prstem hodí kámen: směr a síla podle švihu, letí po oblouku. Z amplionů hraje hymna
  // (b.hra.zvuk), každý zásah ji ztiší a rozladí, po posledním amplionu je ticho.
  HRY.amplion = function (b, hotovo, onDone) {
    var P = "am-", GRAV = 250, K = 3.6, VMAX = 330, HAND = { x: 100, y: 132 }, HITR = 17, HS = 1.35; // HS = zvětšení trychtýřů
    // x, y = vršek sloupu, d = kam míří trychtýř (1 doprava, -1 doleva)
    var AMP = [{ x: 28, y: 56, d: 1 }, { x: 122, y: 42, d: -1 }, { x: 178, y: 66, d: -1 }];
    AMP.forEach(function (a) { a.cx = a.x + a.d * 15 * HS; a.cy = a.y; });
    var horn = "M0 -2.6 L18 -9.5 C24 -9.5 26.5 -5 26.5 0 C26.5 5 24 9.5 18 9.5 L0 2.6 Z";
    var mouth = "M18 -9.5 C14.5 -9.5 13.5 -5 13.5 0 C13.5 5 14.5 9.5 18 9.5";
    var note = "M0 0 C0 -2 3.4 -2 3.4 0 C3.4 2 0 2 0 0 Z M3.2 -.2 V-8 L6.6 -6.4";
    var svg = '<svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Tři ampliony na sloupech u fotbalového hřiště, z nich hraje hymna">' +
      defs(P) + backdrop(b.hra.pozadi || "img/racice/5-stadion-hra.svg") +
      AMP.map(function (a, k) {
        return '<g class="am-amp" data-k="' + k + '">' +
          shape(P, "M" + (a.x - 1.6) + " " + a.y + " H" + (a.x + 1.6) + " V140 H" + (a.x - 1.6) + " Z", "#e9e5db", 1.3) +
          '<g transform="translate(' + a.x + ' ' + a.y + ') scale(' + (a.d * HS) + ' ' + HS + ')"><g class="am-horn">' +
            shape(P, horn, "#f9f7f1", 1.5) + ln(P, mouth, 1.2) +
            '<g class="am-dent">' + ln(P, "M20 -6 L16.5 -1.5 L20.5 1 L17 5.5", 1.1) + ln(P, "M7 -5 L10 -3.4 M8 3.6 L11 4.6", 0.8) + '</g>' +
          '</g></g>' +
          '<g class="am-notes" transform="translate(' + (a.x + a.d * 42) + ' ' + (a.y - 10) + ')">' +
            '<path class="am-note" d="' + note + '" fill="none" stroke="' + INK + '" stroke-width="1.1" stroke-linecap="round"/>' +
            '<path class="am-note" d="' + note + '" transform="translate(' + (a.d * 6) + ' 6)" fill="none" stroke="' + INK + '" stroke-width="1.1" stroke-linecap="round"/>' +
          '</g>' +
          '<g class="am-bonk" transform="translate(' + a.cx + ' ' + a.cy + ')">' + ln(P, "M-13 -9 L-8 -5 M13 -9 L8 -5 M0 -15 V-10 M-14 4 L-9 3 M14 4 L9 3", 1.2) + '</g>' +
        '</g>';
      }).join("") +
      // hromádka kamenů a kámen v ruce
      shape(P, "M84 140 C84 135 92 134 94 138 C96 133 104 134 104 140 Z", "#d6d1c6", 1.1) +
      '<g class="am-aim"></g>' +
      '<g class="am-stone" transform="translate(' + HAND.x + ' ' + HAND.y + ')">' + shape(P, "M-3.6 0 C-3.6 -3 -1 -3.8 .6 -3.6 C3.4 -3.2 3.8 -1 3.6 .6 C3.2 3.2 1 3.6 -.8 3.6 C-3 3.4 -3.6 1.8 -3.6 0 Z", "#bdb6a8", 1) + '</g>' +
      '</svg>';
    var g = shell(b, hotovo, { svg: svg, dots: AMP.length, tipTop: true, tip: "Táhni prstem nahoru a pusť", label: "Ampliony u hřiště: švihnutím prstu hodíš kámen" });
    g.onDone(onDone);
    var s = g.svg, amps = s.querySelectorAll(".am-amp"), stone = s.querySelector(".am-stone"), aim = s.querySelector(".am-aim");
    var hit = AMP.map(function () { return !!hotovo; }), hits = hotovo ? AMP.length : 0;
    var music = null, synth = 0, flying = null, drag = null;
    if (hotovo) { Array.prototype.forEach.call(amps, function (n) { n.classList.add("hit"); }); s.classList.add("all"); }
    else loadSample(b.hra.zvuk);
    g.set(hits);

    // ---- hymna z amplionů ----
    var GAIN = [0.6, 0.38, 0.2], RATE = [1, 0.93, 0.84];
    function playMusic() {
      if (music || synth || g.finished) return;
      music = sample(b.hra.zvuk, { gain: GAIN[0], loop: true, offset: 2, fadeIn: 0.4 });
      if (music) { watch(); return; }
      // nahrávka ještě není: zkus to znovu, po chvíli hraj aspoň bubny RA-ČI-CE
      var tries = 0;
      (function retry() {
        if (music || synth || g.finished || !g.box.isConnected) return;
        music = sample(b.hra.zvuk, { gain: GAIN[Math.min(hits, 2)], loop: true, offset: 2, fadeIn: 0.4 });
        if (music) { tune(); watch(); return; }
        if (++tries < 12) { setTimeout(retry, 150); return; }
        synth = setInterval(function () {
          if (g.finished || !g.box.isConnected) { clearInterval(synth); return; }
          var c = ac(); if (!c) return; var t = c.currentTime + 0.02, beat = 0.28 / RATE[Math.min(hits, 2)];
          [0, 1, 2].forEach(function (i) { SFX.drum(t + i * beat, i === 2); });
        }, 1700);
      })();
    }
    // čím víc zásahů, tím tišší, pomalejší a rozladěnější
    function tune() {
      if (!music || !music.src) return;
      var c = ac(), t = c.currentTime, k = Math.min(hits, 2);
      try {
        music.gain.gain.cancelScheduledValues(t); music.gain.gain.setTargetAtTime(GAIN[k], t, 0.15);
        music.src.playbackRate.setTargetAtTime(RATE[k], t, 0.2);
        if (k > 0) {
          if (!music.lfo) {
            music.lfo = c.createOscillator(); music.lfoG = c.createGain();
            music.lfo.frequency.value = 5.5; music.lfo.connect(music.lfoG); music.lfoG.connect(music.src.playbackRate); music.lfo.start();
          }
          music.lfoG.gain.setTargetAtTime(k * 0.025, t, 0.2);
        }
      } catch (e) {}
    }
    function stopMusic(windDown) {
      if (synth) { clearInterval(synth); synth = 0; }
      if (!music) return;
      var m = music; music = null;
      try {
        if (windDown && m.src) {
          var c = ac(), t = c.currentTime;
          m.src.playbackRate.cancelScheduledValues(t); m.src.playbackRate.setValueAtTime(m.src.playbackRate.value, t);
          m.src.playbackRate.linearRampToValueAtTime(0.25, t + 0.9);
          setTimeout(function () { m.stop(); if (m.lfo) m.lfo.stop(); }, 850);
        } else { m.stop(); if (m.lfo) m.lfo.stop(); }
      } catch (e) {}
    }
    function watch() {
      var iv = setInterval(function () {
        if (!music) { clearInterval(iv); return; }
        if (!g.box.isConnected || document.hidden) { stopMusic(); clearInterval(iv); }
      }, 400);
    }

    // ---- házení ----
    function vel(d) {
      var vx = d.x * K, vy = d.y * K, m = Math.hypot(vx, vy);
      if (m > VMAX) { vx *= VMAX / m; vy *= VMAX / m; }
      return { x: vx, y: vy };
    }
    function showAim(v) {
      var h = "";
      for (var i = 1; i <= 7; i++) {
        var t = i * 0.055, x = HAND.x + v.x * t, y = HAND.y + v.y * t + GRAV * t * t / 2;
        h += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(1.8 - i * 0.12) + '" fill="' + INK + '" opacity="' + f1(0.85 - i * 0.08) + '"/>';
      }
      aim.innerHTML = h;
    }
    function bonk(k) {
      hit[k] = true; hits++; g.set(hits);
      var n = amps[k]; n.classList.add("hit"); restart(n, "bonk");
      SFX.zasah(); vibrate(40); g.bump();
      tune();
      if (hits < AMP.length) g.say(hits === 1 ? "Trefa! Hymna trochu zeslábla. Ještě dva." : "Už jen jeden amplion a bude klid.");
      else {
        stopMusic(true); g.say("");
        setTimeout(function () { s.classList.add("all"); g.finish(); }, 900);
      }
    }
    function throwStone(v) {
      var p = { x: HAND.x, y: HAND.y }, last = performance.now();
      flying = true; SFX.whoosh(); g.hideTip();
      (function step(ts) {
        if (!g.box.isConnected) return;
        var dt = Math.min(0.04, (ts - last) / 1000); last = ts;
        // po malých krocích, ať rychlý kámen amplion nepřeskočí
        for (var i = 0; i < 4; i++) {
          var h = dt / 4;
          v.y += GRAV * h; p.x += v.x * h; p.y += v.y * h;
          for (var k = 0; k < AMP.length; k++) {
            if (!hit[k] && Math.hypot(p.x - AMP[k].cx, p.y - AMP[k].cy) < HITR) { bonk(k); return land(); }
          }
        }
        stone.setAttribute("transform", "translate(" + f1(p.x) + " " + f1(p.y) + ") rotate(" + f1(p.x * 6) + ")");
        if (p.y > 146 || p.x < -10 || p.x > 210) {
          if (p.y > 140) SFX.dopad();
          if (!g.finished) g.say(v.y < 0 || p.y < 60 ? "Vedle. Zamiř víc k amplionu." : "Krátký hod. Táhni prstem dál.");
          return land();
        }
        requestAnimationFrame(step);
      })(last);
    }
    function land() {
      flying = false;
      stone.setAttribute("transform", "translate(" + HAND.x + " " + HAND.y + ")");
      if (!g.finished) restart(stone, "new");
    }
    var st = g.stage;
    st.classList.add("hr-draw");
    st.addEventListener("pointerdown", function (e) {
      if (g.finished || flying) return;
      e.preventDefault(); ac(); playMusic();
      try { st.setPointerCapture(e.pointerId); } catch (x) {}
      var p = pt(s, e);
      drag = { s: p, hist: [{ p: p, t: performance.now() }] };
    });
    st.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var p = pt(s, e), now = performance.now();
      drag.hist.push({ p: p, t: now });
      while (drag.hist.length > 2 && now - drag.hist[0].t > 140) drag.hist.shift();
      var d = { x: p.x - drag.s.x, y: p.y - drag.s.y };
      if (Math.hypot(d.x, d.y) > 6) showAim(vel(d));
    });
    function up(e) {
      if (!drag) return;
      var p = e && e.clientX != null ? pt(s, e) : drag.hist[drag.hist.length - 1].p;
      var d = { x: p.x - drag.s.x, y: p.y - drag.s.y };
      drag = null; aim.innerHTML = "";
      if (g.finished) return;
      if (d.y > -6 || Math.hypot(d.x, d.y) < 10) { g.say("Táhni prstem nahoru, směrem k amplionu, a pusť."); return; }
      throwStone(vel(d));
    }
    st.addEventListener("pointerup", up);
    st.addEventListener("pointercancel", function () { drag = null; aim.innerHTML = ""; });
    // bez dotyku: tlačítko trefí další amplion
    var kb = E("button", { class: "hr-sr", text: "Hodit kámen na další amplion" });
    kb.addEventListener("click", function () {
      if (g.finished || flying) return;
      ac(); playMusic();
      var k = hit.indexOf(false); if (k >= 0) bonk(k);
    });
    if (!hotovo) g.box.appendChild(kb);
    return g.box;
  };

  // =====================================================================
  // 6) Sochy: slep sádrový gumák z rozbitých kusů
  // =====================================================================
  // Keramičce praskla forma a odlitek vysoké gumové boty se rozpadl na 9 kusů (rozstříhaný obrázek).
  // Kusy se táhnou prstem na obrys boty; neotáčejí se. Kus zapadne, jen když je u svého místa.
  HRY.gumaky = function (b, hotovo, onDone) {
    // SNAP = jak blízko svého místa musí kus pustit (v jednotkách kresby; kus má asi 32 × 34), v telefonu stačí zhruba
    var P = "gm-", NS = "http://www.w3.org/2000/svg", SNAP = 20, TS = 0.62; // TS = zmenšení kusů v hromádce
    // mřížka řezů přes botu: sloupce a řádky (okraje s rezervou), prázdné buňky (nad špičkou) se vynechají
    var XS = [94, 128, 158, 194], YS = [6, 40, 74, 108, 148];
    var CELLS = [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2], [0, 3], [1, 3], [2, 3]];
    var bootOut = "M103 15 C103 9 149 9 149 15 L147 100 C147 106 151 110 158 112 C174 116 187 123 188 134 L188 141 C188 144 186 146 183 146 L107 146 C104 146 102 144 102 141 L101 118 Z";
    var art =
      '<path d="' + bootOut + '" fill="#e9e5db"/>' +
      '<path d="M134 16 L132 100 C132 108 140 116 152 119 C168 123 182 128 186 136 L186 141 H150 C140 138 132 128 128 112 L126 16 Z" fill="url(#' + P + 'xx)" opacity=".35"/>' +
      // horní lem, žlutý pruh, poutko
      '<path d="M103 15 C103 21 149 21 149 15 L149 24 C149 29 103 29 103 24 Z" fill="#eeb33b"/>' +
      ln(P, "M103 15 C103 21 149 21 149 15 M103 24 C103 29 149 29 149 24", 1.1) +
      ln(P, "M103 15 C103 9 149 9 149 15", 1.2) + '<path d="M106 13.5 C112 11 140 11 146 13.5" fill="none" stroke="#8a847a" stroke-width=".8"/>' +
      ln(P, "M110 30 V40 M110 40 C112 43 115 43 117 40 V30", 0.9) +
      // výztuha kotníku a nártu
      ln(P, "M102 100 C112 96 132 96 146 101", 0.9) + ln(P, "M146 101 C150 108 156 112 166 114", 0.9, ' opacity=".7"') +
      ln(P, "M114 58 L113 90", 0.7, ' opacity=".5"', "#fff") + ln(P, "M120 40 L119 92", 0.6, ' opacity=".35"', "#fff") +
      // podrážka s dezénem a podpatkem
      '<path d="M102 134 H188 V141 C188 144 186 146 183 146 H107 C104 146 102 144 102 141 Z" fill="#3a3632"/>' +
      ln(P, "M108 140 H112 M118 140 H122 M128 140 H132 M140 140 H144 M152 140 H156 M164 140 H168 M176 140 H180", 1, "", "#8a847a") +
      ln(P, "M132 134 V146", 1, "", "#16130f") +
      ln(P, bootOut, 1.6);
    // vlnitý řez (v rozích přesně na mřížce, ať na sebe kusy navazují)
    function wave(a0, a1, base, k, vert) {
      var pts = [], n = 8;
      for (var i = 0; i <= n; i++) {
        var t = i / n, a = a0 + (a1 - a0) * t, o = 2.2 * Math.sin(Math.PI * t) * Math.sin(a * 0.33 + k * 1.7);
        pts.push(vert ? [base + o, a] : [a, base + o]);
      }
      return pts;
    }
    function cellPoly(c, r) {
      var x0 = XS[c], x1 = XS[c + 1], y0 = YS[r], y1 = YS[r + 1];
      var top = r === 0 ? [[x0, y0], [x1, y0]] : wave(x0, x1, y0, r * 7 + c, false);
      var right = c === XS.length - 2 ? [[x1, y0], [x1, y1]] : wave(y0, y1, x1, c * 5 + r + 30, true);
      var bot = r === YS.length - 2 ? [[x1, y1], [x0, y1]] : wave(x0, x1, y1, (r + 1) * 7 + c, false).reverse();
      var left = c === 0 ? [[x0, y1], [x0, y0]] : wave(y0, y1, x0, (c - 1) * 5 + r + 30, true).reverse();
      return "M" + top.concat(right, bot, left).map(function (p) { return f1(p[0]) + " " + f1(p[1]); }).join(" L") + " Z";
    }
    var PCS = CELLS.map(function (cr, i) {
      return { c: cr[0], r: cr[1], cx: (XS[cr[0]] + XS[cr[0] + 1]) / 2, cy: (YS[cr[1]] + YS[cr[1] + 1]) / 2,
        hw: (XS[cr[0] + 1] - XS[cr[0]]) / 2, hh: (YS[cr[1] + 1] - YS[cr[1]]) / 2, d: cellPoly(cr[0], cr[1]) };
    });
    // hromádka vlevo: 3 × 3, zamíchané
    var SPOT = [[18, 26], [48, 30], [78, 24], [20, 74], [50, 78], [80, 72], [18, 122], [48, 126], [78, 120]];
    var MIX = [4, 8, 1, 6, 0, 3, 7, 2, 5];
    // Kresba boty jako obrázek: roztřesené čáry (SVG filtry) se pak nepřepočítávají při každém pohybu prstu,
    // jinak tažení v telefonu sekalo.
    var artImg = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150" width="600" height="450">' + defs(P) + art + '</svg>');
    var defsX = '<g id="' + P + 'bota"><image href="' + artImg + '" width="200" height="150"/></g><clipPath id="' + P + 'tvar"><path d="' + bootOut + '"/></clipPath>' + PCS.map(function (p, i) { return '<clipPath id="' + P + 'c' + i + '"><path d="' + p.d + '"/></clipPath>'; }).join("");
    var svg = '<svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Rozbitý sádrový odlitek vysoké gumové boty, kusy se skládají na obrys">' +
      defs(P, defsX) + paper(P, false) +
      '<text x="48" y="146" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="5.4" fill="#8a847a">kusy odlitku</text>' +
      ln(P, "M94 4 V146", 0.7, ' stroke-dasharray="2 3" opacity=".5"') +
      // obrys boty, kam se kusy skládají
      '<path class="gm-ghost" d="' + bootOut + '" fill="#fbfaf5" stroke="#8a847a" stroke-width="1" stroke-dasharray="2.4 1.8"/>' +
      '<g class="gm-pcs">' + PCS.map(function (p, i) {
        return '<g class="gm-pc" data-i="' + i + '"><g clip-path="url(#' + P + 'c' + i + ')"><use href="#' + P + 'bota"/></g>' +
          '<path class="gm-cut" d="' + p.d + '" fill="none" stroke="#8a847a" stroke-width=".7" clip-path="url(#' + P + 'tvar)"/></g>';
      }).join("") + '</g>' +
      '</svg>';
    var g = shell(b, hotovo, { svg: svg, dots: PCS.length, tip: "Táhni kusy na obrys boty", label: "Skládání rozbitého sádrového gumáku" });
    g.onDone(onDone);
    var s = g.svg, layer = s.querySelector(".gm-pcs"), els = s.querySelectorAll(".gm-pc"), st = g.stage;
    var q = PCS.map(function (p, i) { var h = SPOT[MIX.indexOf(i)]; return hotovo ? { x: p.cx, y: p.cy, sc: 1, on: true } : { x: h[0], y: h[1], sc: TS, on: false }; });
    function paint(i) {
      var p = PCS[i], o = q[i];
      els[i].setAttribute("transform", "translate(" + f1(o.x) + " " + f1(o.y) + ") scale(" + o.sc + ") translate(" + (-p.cx) + " " + (-p.cy) + ")");
      els[i].classList.toggle("on", o.on);
    }
    function order() {
      PCS.forEach(function (p, i) { if (q[i].on) layer.insertBefore(els[i], layer.firstChild); });
    }
    PCS.forEach(function (p, i) { paint(i); });
    order();
    function placed() { return q.filter(function (o) { return o.on; }).length; }
    g.set(placed());
    if (hotovo) { s.classList.add("all"); return g.box; }

    function hitAt(p) {
      for (var k = layer.children.length - 1; k >= 0; k--) {
        var i = +layer.children[k].getAttribute("data-i"), o = q[i], pc = PCS[i];
        if (o.on) continue;
        if (Math.abs(p.x - o.x) < pc.hw * o.sc + 6 && Math.abs(p.y - o.y) < pc.hh * o.sc + 6) return i;
      }
      return -1;
    }
    function back(i) { var h = SPOT[MIX.indexOf(i)]; q[i].x = h[0]; q[i].y = h[1]; q[i].sc = TS; paint(i); restart(els[i], "back"); }
    function drop(i) {
      var o = q[i], pc = PCS[i];
      if (Math.hypot(o.x - pc.cx, o.y - pc.cy) < SNAP) {
        o.x = pc.cx; o.y = pc.cy; o.on = true; paint(i); order();
        SFX.thump(); vibrate(25); g.set(placed());
        if (placed() === PCS.length) { g.say(""); setTimeout(function () { s.classList.add("all"); g.finish(); }, 400); }
        else g.say(placed() === PCS.length - 1 ? "Poslední kus!" : "");
        return;
      }
      if (o.x > 94) {
        // položený na botu, ale jinam: zkusit, jestli neleží u jiného místa
        var near = PCS.some(function (r, k) { return k !== i && !q[k].on && Math.hypot(o.x - r.cx, o.y - r.cy) < SNAP; });
        g.say(near ? "Tenhle kus patří jinam. Podívej se na tvar okrajů." : "");
        if (near) g.bump();
        back(i);
      } else { o.sc = TS; paint(i); }
    }
    var drag = null;
    st.addEventListener("pointerdown", function (e) {
      if (g.finished) return;
      var p = pt(s, e), i = hitAt(p);
      if (i < 0) return;
      e.preventDefault(); ac(); g.hideTip();
      try { st.setPointerCapture(e.pointerId); } catch (x) {}
      drag = { i: i, dx: q[i].x - p.x, dy: q[i].y - p.y };
      // při zvednutí se kus zvětší na skutečnou velikost (kolem prstu)
      q[i].sc = 1; drag.dx = 0; drag.dy = -6; q[i].x = p.x; q[i].y = p.y - 6; paint(i);
      layer.appendChild(els[i]); els[i].classList.add("lift"); SFX.tick();
    });
    // pohyb prstu se překreslí jednou za snímek (telefon posílá událostí víc, než stihne vykreslit)
    var mvRaf = 0;
    st.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var p = pt(s, e), o = q[drag.i];
      o.x = Math.max(4, Math.min(196, p.x + drag.dx)); o.y = Math.max(4, Math.min(146, p.y + drag.dy));
      if (!mvRaf) mvRaf = requestAnimationFrame(function () { mvRaf = 0; if (drag) paint(drag.i); });
    });
    function up() {
      if (!drag) return;
      cancelAnimationFrame(mvRaf); mvRaf = 0;
      var d = drag; drag = null; els[d.i].classList.remove("lift");
      drop(d.i);
    }
    st.addEventListener("pointerup", up);
    st.addEventListener("pointercancel", up);
    st.classList.add("hr-draw");
    // bez dotyku: tlačítko přiloží další kus
    var kb = E("button", { class: "hr-sr", text: "Přiložit další kus boty" });
    kb.addEventListener("click", function () {
      var i = q.map(function (o, k) { return k; }).filter(function (k) { return !q[k].on; })[0];
      if (i === undefined) return;
      q[i].x = PCS[i].cx; q[i].y = PCS[i].cy; q[i].sc = 1; drop(i);
    });
    g.box.appendChild(kb);
    return g.box;
  };

  // =====================================================================
  // 6) Sochy: ujeď s Moskvičem (pohled shora, tři pruhy)
  // =====================================================================
  // Hlídka StB spěchá na stadion. Ťuknutí na levou / pravou půlku scény = o pruh vlevo / vpravo.
  // Proti autu jedou výmoly, slepice (přebíhají), kravské koláče, povoz se senem a cyklista; auto zrychluje.
  // Po ~30 s přijde značka zatáčky a socha sv. Floriána u krajnice: tu nikdo nevybere, smyk a bum.
  HRY.moskvic = function (b, hotovo, onDone) {
    var P = "mq-", LANES = [72, 100, 128], CY = 120, T = 30, OBS = 1.2; // OBS = zvětšení překážek
    var carD = "M-8 -13 C-8 -16.5 -5 -17.5 0 -17.5 C5 -17.5 8 -16.5 8 -13 V13 C8 16.5 5 17.5 0 17.5 C-5 17.5 -8 16.5 -8 13 Z";
    var CAR = '<path d="' + carD + '" fill="#f9f7f1"/><path d="' + carD + '" fill="url(#' + P + 'blue)" opacity=".75"/>' + ln(P, carD, 1.4) +
      '<path d="M-6 -6 C-4 -9.5 4 -9.5 6 -6 V8 C4 10 -4 10 -6 8 Z" fill="#e7eef7"/>' + ln(P, "M-6 -6 C-4 -9.5 4 -9.5 6 -6 V8 C4 10 -4 10 -6 8 Z", 1) +
      ln(P, "M-6 -2.5 H6 M-6 5 H6", 0.7) +
      '<circle cx="-5" cy="-16" r="1.5" fill="#fff6c9"/><circle cx="5" cy="-16" r="1.5" fill="#fff6c9"/>' +
      '<path d="M-6 17 h3 M3 17 h3" stroke="#c2341e" stroke-width="1.4"/>' +
      '<circle class="mq-zare" cy="1.5" r="9" fill="#4f86c6" opacity="0"/>' +
      '<circle class="mq-majak" cy="1.5" r="2.4" fill="#cfe0f2" stroke="' + INK + '" stroke-width=".8"/>' +
      // poškození po nárazech (1. promáčklý blatník, 2. prasklé sklo, 3. utržený nárazník a rozbité světlo, 4. pomačkaný bok)
      '<g class="mq-p" style="display:none">' + shape(P, "M-8.4 -12.6 L-5.6 -10.4 L-7 -8.6 L-8.4 -9 Z", "#cfd5dc", 0.7) + ln(P, "M-7.6 -11.6 L-6 -10.2", 0.5) + '</g>' +
      '<g class="mq-p" style="display:none">' + ln(P, "M-4.6 -7.4 L-1 -4.4 L2.6 -7.6 M-1 -4.4 L0.4 0 M-1 -4.4 L-4.4 -2.6", 0.6) + '</g>' +
      '<g class="mq-p" style="display:none"><circle cx="5" cy="-16" r="1.6" fill="' + INK + '"/>' + ln(P, "M3 17.4 L6.4 20 M6.4 20 L8.6 19", 1.1, "", "#c2341e") + '</g>' +
      '<g class="mq-p" style="display:none">' + ln(P, "M8.4 -4 L6.6 -1 L8.6 2 L6.8 5 L8.4 8", 0.8) + ln(P, "M-8.4 4 L-6.8 6.6 L-8.4 9", 0.8) + '</g>';
    // překážky: kreslí se kolem (0, 0); w, h = rozměr pro srážku; rel = rychlost vůči silnici (povoz a kolo jedou s námi)
    var OB = {
      // překážky z boku (auto je shora): ať se na první pohled pozná, co je co
      vymol: { w: 18, h: 10, rel: 1, zvuk: function () { SFX.vymol(); }, hlaska: "Bum, výmol! Hlídka nadskočila až ke stropu.",
        svg: '<ellipse rx="10" ry="5.4" fill="#8b857a"/><ellipse rx="10" ry="5.4" fill="url(#' + P + 'xx)" opacity=".7"/>' + ln(P, "M-10 0 C-10 -6.5 10 -6.5 10 0 C10 6.5 -10 6.5 -10 0 Z", 1.2) +
          '<path d="M-5 -1 C-3 -2.6 2 -2.6 4 -1.4 C2 -.4 -3 -.2 -5 -1 Z" fill="#cfe0f2"/>' + ln(P, "M-10 0 L-14 -2 M10 1 L14 3 M3 5 L5 8 M-4 -5 L-6 -8", 0.7) },
      kolac: { w: 16, h: 10, rel: 1, zvuk: function () { SFX.kolac(); }, hlaska: "Plesk! Kravský koláč. Moskvič teď voní jako JZD.",
        svg: shape(P, "M-9 5 C-9 1 -6 -1 -3 -1 C-3 -4.5 3 -4.5 3 -1 C6 -1 9 1 9 5 Z", "#8a6a44", 1.1) + ln(P, "M-5 2 C-2 0.6 2 0.6 5 2 M-1.6 -2 C0 -3 1.4 -2.4 1.6 -1.2", 0.6, "", "#f7f4ec") +
          ln(P, "M-4 -6 C-5 -8 -3 -9 -4 -11 M1 -6.5 C0 -8.5 2 -9.5 1 -11.5 M5.5 -6 C4.5 -8 6.5 -9 5.5 -11", 0.6, ' opacity=".7"') +
          '<circle cx="-7" cy="-9" r=".9" fill="' + INK + '"/><circle cx="8" cy="-11" r=".9" fill="' + INK + '"/>' + ln(P, "M-8 -10 l-1 -1 M-6 -10 l1 -1 M7 -12 l-1 -1 M9 -12 l1 -1", 0.5) },
      slepice: { w: 16, h: 16, s: 0.65, rel: 1, chodi: true, zvuk: function () { SFX.slepice(); SFX.vymol(0, 0, { gain: 0.4 }); }, ozve: function () { if (Math.random() < 0.6) SFX.slepice(0, 0, { gain: 0.4 }); }, hlaska: "Kokodák! Slepice to přežila, jen peří lítá.",
        svg: ln(P, "M-1 4.5 V9 L-3 10 M-1 9 L1 10 M3 4.5 V9 L1 10 M3 9 L5 10", 0.8, "", "#c99a63") +
          shape(P, "M-5 -2 C-5 -7 3 -8 6 -4 L9.5 -10 L10.5 -1 C9 4 3 6 -1 5 C-4 4 -5 2 -5 -2 Z", "#fffdf7", 1.1) +
          ln(P, "M0 -1 C2 1 5 1 6.5 -1.5", 0.7) +
          shape(P, "M-9 -6 a3.2 3.2 0 1 0 6.4 0 a3.2 3.2 0 1 0 -6.4 0", "#fffdf7", 1) +
          '<path d="M-8.4 -9 C-8.6 -11.4 -6.6 -12 -6 -9.8 C-5.6 -11.6 -3.4 -11.4 -4 -8.8 Z" fill="#c2341e"/>' +
          '<path d="M-9 -6.6 L-11.8 -5.6 L-9 -4.6 Z" fill="#f0b800"/><path d="M-8.4 -4.2 C-9 -2.2 -7.2 -2 -7.2 -3.8 Z" fill="#c2341e"/>' +
          '<circle cx="-6.6" cy="-6.6" r=".7" fill="' + INK + '"/>' },
      povoz: { w: 26, h: 30, s: 0.8, rel: 0.45, zvuk: function () { SFX.vymol(); SFX.kun(); }, ozve: function () { SFX.kun(0, 0, { gain: 0.5 }); }, hlaska: "Do povozu se senem! Seno je všude, i za límcem.",
        // zezadu: povoz jede před námi po silnici, nad senem koukají koňské uši
        svg: shape(P, "M-3 -21 C-3 -26 3 -26 3 -21 V-15 H-3 Z", "#c99a63", 1) + ln(P, "M-2.4 -24 L-3.6 -28 L-1 -25.6 M2.4 -24 L3.6 -28 L1 -25.6", 0.9) +
          '<path d="M-11 -4 C-12 -19 12 -19 11 -4 Z" fill="#fff6c9"/><path d="M-11 -4 C-12 -19 12 -19 11 -4 Z" fill="url(#' + P + 'yel)" opacity=".85"/>' + ln(P, "M-11 -4 C-12 -19 12 -19 11 -4 Z", 1.1) +
          ln(P, "M-6 -13 l-2 -3 M4 -14 l2 -3 M0 -16 v-3", 0.6) +
          shape(P, "M-11 -4 H11 V4 H-11 Z", "#e3c79a", 1) + ln(P, "M-11 0 H11", 0.5) +
          shape(P, "M-14.4 -3 H-11.2 V9 H-14.4 Z", "#55514a", 0.9) + shape(P, "M11.2 -3 H14.4 V9 H11.2 Z", "#55514a", 0.9) },
      kolo: { w: 18, h: 30, s: 0.9, rel: 0.6, zvuk: function () { SFX.vymol(0, 0, { gain: 0.6 }); SFX.zvonekKolo(); }, ozve: function () { SFX.zvonekKolo(); }, hlaska: "Cyklista skončil v příkopu a nadává. Hlídka nezastavila.",
        // zezadu: záda cyklisty, tenké zadní kolo, ruce na řídítkách
        svg: shape(P, "M-1.5 1 H1.5 V12 H-1.5 Z", "#55514a", 0.9) + ln(P, "M-3 1 C-3 -1 3 -1 3 1", 0.9) +
          ln(P, "M-3.4 5 L-2.4 -2 M3.4 3 L2.4 -2", 1.3) +
          shape(P, "M-5 -2 L-4.4 -12 H4.4 L5 -2 Z", "#9fc3ee", 1) +
          ln(P, "M-4.2 -11 L-8 -14.4 M4.2 -11 L8 -14.4 M-9.6 -14.6 H9.6", 1.1) +
          shape(P, "M-3 -15 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0", "#f6e2da", 0.9) + shape(P, "M-3.4 -15.6 C-3.4 -19.4 3.4 -19.4 3.4 -15.6 Z", "#55514a", 0.8) }
    };
    var TYPY = ["vymol", "kolac", "slepice", "vymol", "povoz", "kolo", "slepice", "kolac"];
    // Florián u silnice (bokem, jako značka v mapě): pilíř, voják s praporem; nohy upadnou
    var SOCHA = shape(P, "M-8 0 V-14 H8 V0 Z", "#efebe2", 1.2) + shape(P, "M-9.5 -14 H9.5 V-17 H-9.5 Z", "#efebe2", 1) +
      '<g class="mq-nohy">' + ln(P, "M-2.4 -17 V-24 M2.4 -17 V-24", 2.2) + '</g>' +
      shape(P, "M-4.6 -24 L-5 -34 H5 L4.6 -24 Z", "#efebe2", 1) + '<path d="M4 -34 C9 -32 10 -27 8 -22 L5 -25 Z" fill="#f6e2da"/>' +
      shape(P, "M-3 -37 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0", "#efebe2", 0.9) + '<path d="M-2.6 -39.4 C-3 -43 2 -44 4 -41 Z" fill="#c2341e"/>' +
      ln(P, "M7 -18 L7.4 -48", 1) + '<path d="M7.4 -48 L16 -46 L7.4 -42 Z" fill="#f6e2da"/>' + ln(P, "M7.4 -48 L16 -46 L7.4 -42", 0.8);
    var ZNACKA = ln(P, "M0 0 V-14", 1.2) + '<path d="M0 -26 L8 -13 H-8 Z" fill="#fffdf7"/>' + ln(P, "M0 -26 L8 -13 H-8 Z", 1.4, "", "#c2341e") +
      ln(P, "M-2 -15.5 V-19 C-2 -21 2 -21 2 -22.6 M0.4 -24 L2.2 -22.6 L0.4 -21", 0.9);
    // kulisy z boku (pata kresby = y 0): strom, chalupa, plot, stoh sena
    var strom = function (r) {
      var c = "M-" + r + " " + (-r - 6) + " a" + r + " " + r + " 0 1 0 " + 2 * r + " 0 a" + r + " " + r + " 0 1 0 -" + 2 * r + " 0";
      return shape(P, "M-1.4 0 V-8 H1.4 V0 Z", "#c99a63", 1) + '<path d="' + c + '" fill="#e2eed3"/><path d="' + c + '" fill="url(#' + P + 'gscrib)" opacity=".8"/>' + ln(P, c, 1) + ln(P, "M-4 0 H4", 0.7);
    };
    var dum = shape(P, "M-12 0 V-13 H12 V0 Z", "#fbfaf6", 1.1) + '<path d="M-14 -13 L0 -24 L14 -13 Z" fill="#f4e2d8"/><path d="M-14 -13 L0 -24 L14 -13 Z" fill="url(#' + P + 'red)" opacity=".6"/>' + ln(P, "M-14 -13 L0 -24 L14 -13 Z", 1.1) +
      shape(P, "M-9 -10 H-3 V-4 H-9 Z", "#e7eef7", 0.8) + ln(P, "M-6 -10 V-4 M-9 -7 H-3", 0.5) + shape(P, "M3 0 V-9 H8 V0 Z", "#e9dcc6", 0.8) + ln(P, "M5 -24 V-28 H8 V-21", 0.9);
    var plot = ln(P, "M-13 -5 H13 M-13 -2 H13 M-12 0 V-8 M-6 0 V-8 M0 0 V-8 M6 0 V-8 M12 0 V-8", 0.8);
    var stoh = '<path d="M-9 0 C-9 -12 9 -12 9 0 Z" fill="#fff6c9"/><path d="M-9 0 C-9 -12 9 -12 9 0 Z" fill="url(#' + P + 'yel)" opacity=".85"/>' + ln(P, "M-9 0 C-9 -12 9 -12 9 0 Z M0 -9 V-13", 1);
    var DEC = [[26, 0, strom(8)], [178, 24, dum], [28, 64, dum], [180, 100, strom(9)], [22, 130, stoh], [176, 160, plot], [30, 186, strom(6)], [180, -36, strom(7)]];
    var svg = '<svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Silnice shora, Moskvič hlídky a překážky">' +
      defs(P, '<pattern id="' + P + 'blue" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(25)"><path d="M0 0 V3" stroke="#4f86c6" stroke-width="1.1"/></pattern>' +
        '<pattern id="' + P + 'gr" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(70)"><path d="M0 0 V3.2" stroke="#8fae6a" stroke-width="1"/></pattern>' +
        '<pattern id="' + P + 'st" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M2 2 h.1 M7 5 h.1 M4 8.5 h.1" stroke="#8b857a" stroke-width=".9" stroke-linecap="round"/></pattern>' +
        '<pattern id="' + P + 'gscrib" width="8" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><path d="M0 4 L2 0 L4 4 L6 0 L8 4" fill="none" stroke="#5f8f3e" stroke-width=".8"/></pattern>' +
        '<pattern id="' + P + 'scrib" width="8" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><path d="M0 4 L2 0 L4 4 L6 0 L8 4" fill="none" stroke="#4a4640" stroke-width=".8"/></pattern>') +
      '<rect width="200" height="150" fill="#f7f4ec"/><rect width="200" height="150" fill="url(#' + P + 'gr)" opacity=".35"/>' +
      '<path d="M56 0 H144 V150 H56 Z" fill="#efe7d6"/>' +
      '<g class="mq-sterk"><rect x="56" y="-20" width="88" height="190" fill="url(#' + P + 'st)"/></g>' +
      ln(P, "M56 -2 V152 M144 -2 V152", 1.2) +
      '<g class="mq-dec">' + DEC.map(function (d) { return '<g transform="translate(' + d[0] + ' ' + d[1] + ') scale(1.5)">' + d[2] + '</g>'; }).join("") + '</g>' +
      '<g class="mq-znacka" transform="translate(154 -40)">' + ZNACKA + '</g>' +
      '<g class="mq-socha" transform="translate(170 -60)">' + SOCHA + '</g>' +
      '<g class="mq-ob"></g>' +
      '<g class="mq-prach"></g>' +
      '<g class="mq-auto" transform="translate(100 ' + CY + ')"><g class="mq-auto-in">' + CAR + '</g></g>' +
      '<g class="mq-kusy"></g><g class="mq-cast"></g>' +
      '<g class="mq-sipky" opacity=".45">' + ln(P, "M22 128 L12 136 L22 144", 2.2) + ln(P, "M178 128 L188 136 L178 144", 2.2) + '</g>' +
      '</svg>';
    var g = shell(b, hotovo, { svg: svg, tip: "Ťukni a jeď! Vlevo a vpravo měníš pruh.", tipTop: true, label: "Jízda Moskvičem" });
    g.onDone(onDone);
    var s = g.svg, st = g.stage;
    var auto = s.querySelector(".mq-auto"), autoIn = s.querySelector(".mq-auto-in"), obG = s.querySelector(".mq-ob");
    var sterk = s.querySelector(".mq-sterk"), decs = s.querySelectorAll(".mq-dec > g");
    var znacka = s.querySelector(".mq-znacka"), socha = s.querySelector(".mq-socha"), kusy = s.querySelector(".mq-kusy");
    var fb = g.box.querySelector(".feedback");
    var lane = 1, carX = LANES[1], t = 0, last = 0, run = false, konec = false, spawnT = 0.6, off = 0, slow = 0;
    var obs = [], minuto = 0, naraz = 0, rnd = Math.random, znackaY = -40, sochaY = -60, typI = 0;
    var prachG = s.querySelector(".mq-prach"), castG = s.querySelector(".mq-cast"), skody = s.querySelectorAll(".mq-p");
    var parts = [], prachT = 0, kourT = 0, rečT = 7;
    // částice: prach od kol, kouř z kapoty a to, co odletí při nárazu (peří, seno, bláto, kamínky)
    var CAST = {
      prach: function () { return '<circle r="' + f1(1.4 + rnd() * 1.8) + '" fill="#dccfb4"/>'; },
      kour: function () { return '<circle r="' + f1(1.6 + rnd() * 1.6) + '" fill="#8b857a"/>'; },
      vymol: function () { return '<path d="M-1.2 -1 L1.4 -1.2 L1 1.2 L-1.4 .8 Z" fill="#8b857a" stroke="' + INK + '" stroke-width=".4"/>'; },
      kolac: function () { return '<path d="M-1.6 0 C-1.6 -1.8 1.8 -1.6 1.6 0 C1.4 1.6 -1.4 1.8 -1.6 0 Z" fill="#8a6a44"/>'; },
      slepice: function () { return '<path d="M0 -2.8 C1.7 -1 1.7 1 0 2.8 C-1.7 1 -1.7 -1 0 -2.8 Z M0 -2.8 V3.6" fill="#fffdf7" stroke="' + INK + '" stroke-width=".4"/>'; },
      povoz: function () { return '<path d="M-2.6 0 H2.6" stroke="#e0b23a" stroke-width="1.1" stroke-linecap="round"/>'; },
      kolo: function () { return '<path d="M-2.2 0 H2.2" stroke="#55514a" stroke-width=".9" stroke-linecap="round"/>'; }
    };
    function cast(druh, x, y, vx, vy, zivot, kam) {
      var el = document.createElementNS("http://www.w3.org/2000/svg", "g");
      el.innerHTML = CAST[druh](); (kam || castG).appendChild(el);
      parts.push({ el: el, x: x, y: y, vx: vx, vy: vy, t: zivot, max: zivot, r: rnd() * 360, vr: (rnd() - 0.5) * 400, sx: druh === "prach" || druh === "kour" });
    }
    function vybuch(druh, x, y) {
      for (var k = 0; k < 10; k++) { var a = rnd() * Math.PI * 2, sp = 25 + rnd() * 45; cast(druh, x, y, Math.cos(a) * sp, Math.sin(a) * sp - 20, 0.7 + rnd() * 0.5); }
    }
    // hlášky posádky nahlas: nahrávky z tools/namluvit.mjs (b.hra.hlasky, „Velitel:“ / „Řidič:“),
    // bez nahrávky hlas telefonu; nic se nevypisuje
    var HL = (b.hra && b.hra.hlasky) || {};
    var AUD = (window.PD_AUDIO && window.PD_AUDIO.files) || {};
    function hlKey(t) {
      var x = String(t).replace(/\s+/g, " ").trim(), h = 0x811c9dc5;
      for (var i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
      return ("0000000" + h.toString(16)).slice(-8);
    }
    (function () { Object.keys(HL).forEach(function (k) { [].concat.apply([], [].concat(HL[k])).forEach(function (t) { var f = AUD[hlKey(t)]; if (f) loadSample(f); }); }); })();
    var mluvi = null, mluviDo = 0, mluvGen = 0;
    function ticho() {
      mluvGen++;
      if (mluvi && mluvi.stop) mluvi.stop();
      try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
      mluvi = null; mluviDo = 0;
    }
    // řekne řádek (nebo dvojici řádků jako rozhovor); přeruší, co zrovna zní
    function rekni(radky) {
      ticho();
      var gen = mluvGen, list = [].concat(radky);
      (function dalsi(k) {
        if (gen !== mluvGen || k >= list.length || !g.box.isConnected) { if (gen === mluvGen) { mluviDo = 0; ztlum(false); } return; }
        var t = list[k], f = AUD[hlKey(t)], cist = t.replace(/^(Řidič|Velitel):\s*/i, "");
        var pak = function () { if (gen === mluvGen) setTimeout(function () { dalsi(k + 1); }, 250); };
        mluviDo = performance.now() + 6000; ztlum(true);
        var sm = f && sample(f, { gain: 1.4 });
        if (sm) { mluvi = sm; sm.src.onended = pak; return; }
        if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
          try {
            var u = new SpeechSynthesisUtterance(cist); u.lang = "cs-CZ"; u.rate = 1.15;
            u.pitch = /^Řidič/i.test(t) ? 1.25 : 0.8; u.onend = pak; u.onerror = pak;
            speechSynthesis.speak(u); return;
          } catch (e) {}
        }
        mluviDo = 0;
      })(0);
    }
    // siréna se při řeči ztiší, ať je posádku slyšet
    function ztlum(ano) {
      var c = ac(); if (!c || !sirena || !sirena.gain) return;
      try { sirena.gain.gain.cancelScheduledValues(c.currentTime); sirena.gain.gain.setTargetAtTime(ano ? 0.07 : 0.22, c.currentTime, 0.12); } catch (e) {}
    }
    function mluviPrave() { return mluviDo > performance.now(); }
    var reciI = 0;
    function nahodne(a) { return a[Math.floor(rnd() * a.length)]; }
    function text() {
      var m = minuto + " " + (minuto === 1 ? "překážku" : minuto > 1 && minuto < 5 ? "překážky" : "překážek");
      var n = naraz ? naraz + "×" : "ani jednou";
      if (fb && b.hra.hotovo) fb.textContent = b.hra.hotovo.replace("{minuto}", m).replace("{naraz}", n);
    }
    function crashScene() {
      socha.setAttribute("transform", "translate(170 70) scale(1.4)");
      socha.querySelector(".mq-nohy").style.display = "none";
      auto.setAttribute("transform", "translate(150 84) rotate(58)");
      var kus = function (x, y, r) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')">' + shape(P, "M-1.6 0 V-8 H1.6 V0 L.6 1 L-.4 -.6 Z", "#efebe2", 0.9) + '</g>'; };
      kusy.innerHTML = kus(188, 84, 70) + kus(178, 104, -40) + kus(162, 106, 15) +
        '<g transform="translate(160 62)">' + shape(P, "M0 -10 L3 -4 L10 -6 L5 0 L10 5 L3 3 L0 10 L-2 3 L-9 5 L-4 0 L-9 -6 L-2 -4 Z", "#fff6c9", 1.1) + '</g>';
      Array.prototype.forEach.call(decs, function (d, k) { if (DEC[k][0] > 150 && DEC[k][1] > -10 && DEC[k][1] < 120) d.style.display = "none"; });
      s.querySelector(".mq-sipky").style.display = "none";
    }
    if (hotovo) { crashScene(); return g.box; }
    function spawn() {
      var typ = TYPY[typI++ % TYPY.length];
      if (typI > TYPY.length) typ = TYPY[Math.floor(rnd() * TYPY.length)];
      var o = OB[typ], l = Math.floor(rnd() * 3);
      // stejný pruh jako předchozí překážka hned za sebou ne (ať je vždycky kudy projet)
      var pred = obs[obs.length - 1];
      if (pred && pred.y < 40 && pred.l === l) l = (l + 1 + Math.floor(rnd() * 2)) % 3;
      var el = document.createElementNS("http://www.w3.org/2000/svg", "g");
      el.innerHTML = o.svg; obG.appendChild(el);
      var x = LANES[l], cil = x;
      if (o.chodi) { cil = LANES[(l + (rnd() < 0.5 ? 1 : 2)) % 3]; }
      obs.push({ typ: typ, o: o, l: l, x: x, cil: cil, y: -24, el: el, hit: false });
      if (o.ozve) setTimeout(function () { if (!konec && g.box.isConnected) o.ozve(); }, 400);
    }
    function vel() { return (52 + 58 * Math.min(1, t / T)) * (slow > 0 ? 0.55 : 1); }
    function frame(now) {
      if (!g.box.isConnected) { motorStop(); return; }
      var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
      if (!konec) t += dt;
      slow = Math.max(0, slow - dt);
      var v = konec ? Math.max(0, vel() * (1 - (t - T) / 1.2)) : vel();
      if (motor) motor.rate(0.75 + v / 110 * 0.75);
      if (konec) t += dt;
      // silnice a kulisy
      off = (off + v * dt) % 10;
      sterk.setAttribute("transform", "translate(0 " + f1(off) + ")");
      Array.prototype.forEach.call(decs, function (d, k) {
        DEC[k][1] += v * dt; if (DEC[k][1] > 190) DEC[k][1] -= 245;
        d.setAttribute("transform", "translate(" + DEC[k][0] + " " + f1(DEC[k][1]) + ") scale(1.5)");
      });
      // auto: plynule do pruhu, při přejezdu natočené
      if (!konec) {
        var dx = LANES[lane] - carX; carX += dx * Math.min(1, dt * 12);
        auto.setAttribute("transform", "translate(" + f1(carX) + " " + CY + ") rotate(" + f1(dx * 0.6) + ")");
        autoIn.setAttribute("transform", slow > 0 ? "translate(" + f1(Math.sin(now / 25) * 1.2) + " 0)" : "");
      }
      // prach od zadních kol, kouř z kapoty po čtvrtém nárazu
      prachT -= dt; kourT -= dt;
      if (!konec && prachT <= 0) { prachT = 0.07; cast("prach", carX + (rnd() < 0.5 ? -6 : 6), CY + 16, (rnd() - 0.5) * 10, v * 0.25, 0.5, prachG); }
      if (!konec && naraz >= 4 && kourT <= 0) { kourT = 0.12; cast("kour", carX + (rnd() - 0.5) * 6, CY - 14, (rnd() - 0.5) * 8, -12, 0.7, castG); }
      parts = parts.filter(function (c) {
        c.t -= dt; if (c.t <= 0) { c.el.remove(); return false; }
        c.x += c.vx * dt; c.y += (c.vy + v) * dt; c.r += c.vr * dt;
        var k = c.t / c.max;
        c.el.setAttribute("transform", "translate(" + f1(c.x) + " " + f1(c.y) + ") rotate(" + f1(c.r) + ")" + (c.sx ? " scale(" + f1(1.8 - k) + ")" : ""));
        c.el.setAttribute("opacity", f1(c.sx ? k * 0.7 : Math.min(1, k * 2)));
        return true;
      });
      // posádka si občas něco řekne i bez nárazu (rozhovory po pořadí)
      if (!konec && t < T - 4) { rečT -= dt; if (rečT <= 0) { rečT = 6 + rnd() * 3; if (!mluviPrave() && HL.jizda && HL.jizda.length) rekni(HL.jizda[reciI++ % HL.jizda.length]); } }
      // překážky
      if (!konec && t < T - 2.5) {
        spawnT -= dt;
        if (spawnT <= 0) { spawn(); spawnT = 1.25 - 0.55 * Math.min(1, t / T) + rnd() * 0.25; }
      }
      obs = obs.filter(function (q) {
        q.y += v * q.o.rel * dt;
        if (q.o.chodi && q.y > 10) q.x += Math.sign(q.cil - q.x) * Math.min(Math.abs(q.cil - q.x), 18 * dt);
        q.el.setAttribute("transform", "translate(" + f1(q.x) + " " + f1(q.y) + ") scale(" + OBS * (q.o.s || 1) + ")");
        if (!q.hit && !konec && Math.abs(q.x - carX) < q.o.w * OBS * (q.o.s || 1) / 2 + 7 && Math.abs(q.y - CY) < q.o.h * OBS * (q.o.s || 1) / 2 + 15) {
          q.hit = true; naraz++; slow = 0.9; q.el.style.opacity = ".45";
          q.o.zvuk(); vibrate(60); g.bump(); g.say(q.o.hlaska);
          vybuch(q.typ, q.x, q.y); if (HL[q.typ] && !mluviPrave()) rekni(nahodne(HL[q.typ])); rečT = Math.max(rečT, 5 + rnd() * 3);
          if (skody[naraz - 1]) skody[naraz - 1].style.display = "";
        }
        if (q.y > 175) { if (!q.hit) minuto++; q.el.remove(); return false; }
        return true;
      });
      // konec: značka zatáčky, pak socha u krajnice
      if (t > T - 3.2 && znackaY === -40) SFX.klakson();
      if (t > T - 3.2) { znackaY += v * dt; znacka.setAttribute("transform", "translate(154 " + f1(znackaY) + ")"); }
      if (t > T - 1.8 && !konec) { sochaY += v * dt; socha.setAttribute("transform", "translate(170 " + f1(sochaY) + ") scale(1.4)"); }
      if (!konec && sochaY >= 10) { konec = true; T = t; smyk(); }
      requestAnimationFrame(frame);
    }
    function smyk() {
      Array.prototype.forEach.call(decs, function (d, k) { if (DEC[k][0] > 150 && DEC[k][1] > -10 && DEC[k][1] < 120) d.style.display = "none"; });
      g.hideTip(); g.say("Zatáčka u soch! Brzdy nepomohly…");
      ticho();
      SFX.smyk();
      var x0 = carX, t0 = performance.now(), D = 1300, y1 = sochaY;
      (function krok(n) {
        var k = Math.min(1, (n - t0) / D), e = 1 - Math.pow(1 - k, 2.2);
        var yS = y1 + (70 - y1) * e;
        socha.setAttribute("transform", "translate(170 " + f1(yS) + ") scale(1.4)");
        auto.setAttribute("transform", "translate(" + f1(x0 + (150 - x0) * e) + " " + f1(CY + (84 - CY) * e) + ") rotate(" + f1(58 * Math.sin(k * Math.PI * 0.5) + 25 * Math.sin(k * Math.PI)) + ")");
        if (k < 1) requestAnimationFrame(krok); else bum();
      })(t0);
    }
    function bum() {
      SFX.naraz(); setTimeout(function () { SFX.kameni(); }, 180); vibrate([80, 40, 120]); g.bump();
      motorStop();
      crashScene();
      g.say("Bum! Svatý Florián přišel o nohu.");
      vybuch("vymol", 168, 66); vybuch("vymol", 160, 72);
      if (HL.konec) setTimeout(function () { if (g.box.isConnected) rekni(nahodne(HL.konec)); }, 900);
      (function dobeh() { var n = performance.now(), l = n; (function f(m) { var dt = (m - l) / 1000; l = m;
        parts = parts.filter(function (c) { c.t -= dt; if (c.t <= 0) { c.el.remove(); return false; } c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt;
          c.el.setAttribute("transform", "translate(" + f1(c.x) + " " + f1(c.y) + ") rotate(" + f1(c.r) + ")"); c.el.setAttribute("opacity", f1(Math.min(1, c.t / c.max * 2))); return true; });
        if (parts.length && g.box.isConnected) requestAnimationFrame(f); })(n); })();
      text();
      setTimeout(function () { g.finish(); }, 1400);
    }
    // motor: nahrávka ve smyčce, výška podle rychlosti; bez nahrávky bručí oscilátor
    var motor = null;
    function motorStart() {
      var c = ac(); if (!c) return;
      var h = sample(NAHR.motor.src, { loop: true, gain: 0.35, fadeIn: 0.3 });
      if (h) { motor = { rate: function (r) { h.src.playbackRate.setTargetAtTime(r, c.currentTime, 0.15); }, stop: h.stop }; return; }
      var o = c.createOscillator(), f = c.createBiquadFilter(), gn = c.createGain();
      o.type = "sawtooth"; o.frequency.value = 48; f.type = "lowpass"; f.frequency.value = 320; gn.gain.value = 0.05;
      o.connect(f); f.connect(gn); gn.connect(c.destination); o.start();
      motor = { rate: function (r) { o.frequency.setTargetAtTime(40 * r, c.currentTime, 0.15); },
        stop: function () { gn.gain.setTargetAtTime(0, c.currentTime, 0.1); o.stop(c.currentTime + 0.5); } };
    }
    function motorStop() { if (!g.box.isConnected) ticho(); if (motor) { motor.stop(); motor = null; } if (sirena) { sirena.stop(); sirena = null; } clearInterval(blik); }
    // maják bliká, siréna houká (nahrávka ve smyčce, jinak dvoutónové „hú-há“ z oscilátoru)
    var sirena = null, blik = null, zare = s.querySelector(".mq-zare"), majak = s.querySelector(".mq-majak");
    function sirenaStart() {
      var on = false;
      blik = setInterval(function () { on = !on; zare.setAttribute("opacity", on ? ".45" : "0"); majak.setAttribute("fill", on ? "#4f86c6" : "#cfe0f2"); }, 260);
      var c = ac(); if (!c) return;
      var h = sample(NAHR.sirena.src, { loop: true, gain: 0.22, fadeIn: 0.3 });
      if (h) { sirena = h; return; }
      var o = c.createOscillator(), gn = c.createGain(), t0 = c.currentTime;
      o.type = "triangle"; gn.gain.value = 0.045;
      for (var k = 0; k < 80; k++) o.frequency.setValueAtTime(k % 2 ? 440 : 587, t0 + k * 0.5);
      o.connect(gn); gn.connect(c.destination); o.start();
      sirena = { stop: function () { gn.gain.setTargetAtTime(0, c.currentTime, 0.1); o.stop(c.currentTime + 0.5); } };
    }
    function start() {
      if (run) return; run = true; g.hideTip(); ac();
      SFX.klakson(); motorStart(); sirenaStart();
      if (HL.start) setTimeout(function () { if (!konec) rekni(nahodne(HL.start)); }, 900);
      last = performance.now(); requestAnimationFrame(frame);
    }
    function doleva() { if (!konec && lane > 0) { lane--; SFX.wipe(); } }
    function doprava() { if (!konec && lane < 2) { lane++; SFX.wipe(); } }
    st.addEventListener("pointerdown", function (e) {
      if (g.finished) return;
      if (!run) { start(); return; }
      var r = st.getBoundingClientRect();
      if (e.clientX - r.left < r.width / 2) doleva(); else doprava();
    });
    var kl = E("button", { class: "hr-sr", text: "O pruh vlevo" }), kp = E("button", { class: "hr-sr", text: "O pruh vpravo" });
    kl.addEventListener("click", function () { start(); doleva(); });
    kp.addEventListener("click", function () { start(); doprava(); });
    g.box.appendChild(kl); g.box.appendChild(kp);
    return g.box;
  };

  // =====================================================================
  // 7) Sokolovna: sestava na kruzích na přesnost (tachometr) a zlatá medaile z Berlína 1936
  // =====================================================================
  // Ručička tachometru pod obrázkem kmitá sem a tam. Klepnutí ve chvíli, kdy je v zeleném poli,
  // = Hudec předvede další prvek sestavy. Zelené pole je pokaždé jinde, užší a ručička rychlejší.
  // Po posledním prvku (seskok) přijde stupeň vítězů a zlatá medaile z OH v Berlíně 1936.
  HRY.kruhy = function (b, hotovo, onDone) {
    var P = "kr-", ROPE = [{ x: 72, y: 3 }, { x: 128, y: 3 }];
    // pozice těla: h = ruce (kruhy) [L, R], s = ramena, k = boky, n = chodidla [L, R]
    var POSE = {
      vis:   { h: [[88, 50], [112, 50]], s: [100, 60], k: [100, 86], n: [[98, 112], [102, 112]] },
      vzpor: { h: [[88, 74], [112, 74]], s: [100, 54], k: [100, 80], n: [[98, 106], [102, 106]] },
      kriz:  { h: [[68, 62], [132, 62]], s: [100, 62], k: [100, 89], n: [[98, 115], [102, 115]] },
      vznos: { h: [[88, 74], [112, 74]], s: [100, 54], k: [100, 78], n: [[126, 77], [126, 80]] },
      stoj:  { h: [[88, 74], [112, 74]], s: [100, 68], k: [100, 42], n: [[98, 16], [102, 16]] },
      toc:   { h: [[96, 52], [104, 52]], s: [108, 58], k: [133, 60], n: [[158, 60], [158, 64]] },
      dopad: { h: [[84, 64], [116, 64]], s: [100, 80], k: [100, 104], n: [[95, 129], [105, 129]] }
    };
    var PRVKY = [
      { p: "vzpor", t: "Výmyk do vzporu" }, { p: "kriz", t: "Kříž" }, { p: "vznos", t: "Vzpor vznesmo" },
      { p: "stoj", t: "Stoj na rukou" }, { p: "toc", t: "Velký toč" }, { p: "dopad", t: "Seskok s obratem" }
    ];
    // pole (± stupně) a perioda kmitu (s); po dvou chybách za sebou se pole rozšíří (EXTRA)
    var WIDTH = [22, 20, 18, 17, 16, 15], PERIOD = [2.9, 2.7, 2.5, 2.3, 2.1, 2.0], EXTRA = 0;
    // klepnutí platí i kousek po výjezdu ze zeleného (prst a displej mají zpoždění)
    var GRACE_MS = 160;
    var bars = function (x) {
      var d = "M" + x + " 14 V138 M" + (x + 16) + " 14 V138";
      for (var y = 22; y < 136; y += 9) d += " M" + x + " " + y + " H" + (x + 16);
      return ln(P, d, 0.9, ' opacity=".55"');
    };
    var wl = 'fill="none" stroke="' + INK + '" stroke-linecap="round" stroke-linejoin="round" filter="url(#' + P + 'w1)"';
    var svg = '<svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Alois Hudec cvičí sestavu na kruzích v sokolovně">' +
      defs(P) + paper(P, false) + bars(6) + bars(178) +
      ln(P, "M0 138 H200", 1) +
      shape(P, "M58 129 H142 L146 138 H54 Z", "#f1ece0", 1.3) + '<path d="M58 129 H142 L146 138 H54 Z" fill="url(#' + P + 'x)" opacity=".35"/>' +
      ln(P, "M30 3 H170", 2.2) +
      '<path class="kr-ropes" ' + wl + ' stroke-width="1.2"/>' +
      '<path class="kr-legs" ' + wl + ' stroke-width="3"/>' +
      '<path class="kr-torso" fill="#fff8d6" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round" filter="url(#' + P + 'w1)"/>' +
      '<path class="kr-arms" ' + wl + ' stroke-width="2.6"/>' +
      '<circle class="kr-head" r="6.6" fill="#fffdf7" stroke="' + INK + '" stroke-width="1.5" filter="url(#' + P + 'w1)"/>' +
      '<circle class="kr-ring kr-r0" r="5.6" fill="none" stroke="' + INK + '" stroke-width="2.2" filter="url(#' + P + 'w1)"/>' +
      '<circle class="kr-ring kr-r1" r="5.6" fill="none" stroke="' + INK + '" stroke-width="2.2" filter="url(#' + P + 'w1)"/>' +
      '<g class="kr-name"><rect x="40" y="10" width="120" height="16" rx="8" fill="' + INK + '"/><text x="100" y="21.4" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="8.4" fill="#eeb33b"></text></g>' +
      // stupeň vítězů a zlatá medaile (Berlín 1936)
      '<g class="kr-medal">' +
        '<rect width="200" height="150" fill="#f7f4ec" opacity=".96"/>' +
        '<text x="100" y="17" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="9" fill="' + INK + '">OLYMPIJSKÉ HRY BERLÍN 1936</text>' +
        '<text x="100" y="27" text-anchor="middle" font-family="Atkinson Hyperlegible Next, sans-serif" font-weight="700" font-size="6" fill="#554c40">Sportovní gymnastika, kruhy</text>' +
        shape(P, "M76 104 H124 V140 H76 Z", "#f9f7f1", 1.5) + shape(P, "M36 116 H76 V140 H36 Z", "#f9f7f1", 1.4) + shape(P, "M124 122 H164 V140 H124 Z", "#f9f7f1", 1.4) +
        '<text x="100" y="128" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="16" fill="' + INK + '">1</text>' +
        '<text x="56" y="133" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="11" fill="' + INK + '">2</text>' +
        '<text x="144" y="136" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="10" fill="' + INK + '">3</text>' +
        // Hudec na stupni, ruce nahoře
        ln(P, "M96 103 L98 86 M104 103 L102 86", 2.6) + shape(P, "M94 62 H106 L104 86 H96 Z", "#fff8d6", 1.4) +
        '<text x="100" y="77" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="5" fill="' + INK + '">S</text>' +
        ln(P, "M95 64 L86 46 M105 64 L114 46", 2.4) +
        shape(P, "M100 46 C104 46 106.5 49 106.5 53 C106.5 57 104 60 100 60 C96 60 93.5 57 93.5 53 C93.5 49 96 46 100 46 Z", "#fffdf7", 1.4) +
        ln(P, "M97.6 55.6 C99.2 57 100.8 57 102.4 55.6", 0.8) +
        // medaile na stuze
        '<g class="kr-gold">' + ln(P, "M96 62 L100 72 L104 62", 1.2, "", "#c2341e") +
          '<circle cx="100" cy="75" r="4.6" fill="#eeb33b" stroke="' + INK + '" stroke-width="1.1"/><text x="100" y="77" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="4.6" fill="' + INK + '">1</text></g>' +
        '<text x="100" y="40" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="7.5" fill="#c2341e">ZLATO: ALOIS HUDEC</text>' +
        // konfety
        '<g class="kr-konf"><rect x="40" y="50" width="3" height="5" fill="#eeb33b" transform="rotate(20 41 52)"/><rect x="152" y="58" width="3" height="5" fill="#c2341e" transform="rotate(-25 153 60)"/>' +
          '<rect x="62" y="74" width="3" height="5" fill="#9fc3ee" transform="rotate(40 63 76)"/><rect x="136" y="82" width="3" height="5" fill="#eeb33b" transform="rotate(-10 137 84)"/>' +
          '<rect x="28" y="92" width="3" height="5" fill="#c2341e"/><rect x="170" y="96" width="3" height="5" fill="#9fc3ee" transform="rotate(30 171 98)"/></g>' +
      '</g>' +
      '</svg>';
    var g = shell(b, hotovo, { svg: svg, dots: PRVKY.length, tip: "Klepni do obrázku, až bude ručička v zeleném", tipTop: true, label: "Kruhy: klepni, když je ručička tachometru v zeleném poli" });
    g.onDone(onDone);
    var s = g.svg, st = g.stage;
    // tachometr pod obrázkem
    var R = 80, CX = 100, CY = 92;
    function arcPt(a, r) { var t = (a - 90) * Math.PI / 180; return [CX + r * Math.cos(t), CY + r * Math.sin(t)]; }
    function arc(a0, a1, r) { var p0 = arcPt(a0, r), p1 = arcPt(a1, r); return "M" + f1(p0[0]) + " " + f1(p0[1]) + " A" + r + " " + r + " 0 0 1 " + f1(p1[0]) + " " + f1(p1[1]); }
    var ticks = ""; for (var a = -90; a <= 90; a += 15) { var t0 = arcPt(a, R - 6), t1 = arcPt(a, R + 2); ticks += "M" + f1(t0[0]) + " " + f1(t0[1]) + " L" + f1(t1[0]) + " " + f1(t1[1]) + " "; }
    var tacho = E("div", { class: "kr-tacho", html:
      '<svg viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="' + arc(-90, 90, R) + '" fill="none" stroke="#e9e5db" stroke-width="16"/>' +
        '<path class="kr-zone" d="" fill="none" stroke="#5cb85c" stroke-width="16"/>' +
        '<path d="' + arc(-90, 90, R + 8) + '" fill="none" stroke="' + INK + '" stroke-width="1.6"/>' +
        '<path d="' + arc(-90, 90, R - 8) + '" fill="none" stroke="' + INK + '" stroke-width="1"/>' +
        '<path d="' + ticks + '" stroke="' + INK + '" stroke-width="1.2"/>' +
        '<g class="kr-needle"><path d="M' + CX + ' ' + CY + ' L' + CX + ' ' + (CY - R - 4) + '" stroke="#c2341e" stroke-width="3.2" stroke-linecap="round"/></g>' +
        '<circle cx="' + CX + '" cy="' + CY + '" r="6" fill="' + INK + '"/>' +
      '</svg>' });
    // tachometr je přímo v obrázku (vpravo dole), ať hráč vidí ručičku i Hudce najednou a klepe kamkoli do obrázku
    g.stage.appendChild(tacho);
    var zoneEl = tacho.querySelector(".kr-zone"), needle = tacho.querySelector(".kr-needle");
    var nameEl = s.querySelector(".kr-name"), nameT = nameEl.querySelector("text");

    function lerp(a, c, t) { return a + (c - a) * t; }
    function mix(p, q, t) {
      function pt2(a, c) { return [lerp(a[0], c[0], t), lerp(a[1], c[1], t)]; }
      return { h: [pt2(p.h[0], q.h[0]), pt2(p.h[1], q.h[1])], s: pt2(p.s, q.s), k: pt2(p.k, q.k), n: [pt2(p.n[0], q.n[0]), pt2(p.n[1], q.n[1])] };
    }
    var cur = POSE[hotovo ? "dopad" : "vis"];
    function M(p) { return f1(p[0]) + " " + f1(p[1]); }
    function draw(p) {
      var dx = p.s[0] - p.k[0], dy = p.s[1] - p.k[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      var head = [p.s[0] + ux * 8.5, p.s[1] + uy * 8.5];
      var free = cur === POSE.dopad;
      // ruce drží kruhy, po seskoku kruhy visí volně
      var ring = free ? [[72, 48], [128, 48]] : p.h;
      s.querySelector(".kr-ropes").setAttribute("d", "M72 3 L" + M([ring[0][0], ring[0][1] - 5.6]) + " M128 3 L" + M([ring[1][0], ring[1][1] - 5.6]));
      s.querySelector(".kr-r0").setAttribute("cx", f1(ring[0][0])); s.querySelector(".kr-r0").setAttribute("cy", f1(ring[0][1]));
      s.querySelector(".kr-r1").setAttribute("cx", f1(ring[1][0])); s.querySelector(".kr-r1").setAttribute("cy", f1(ring[1][1]));
      s.querySelector(".kr-arms").setAttribute("d", "M" + M(p.h[0]) + " L" + M(p.s) + " L" + M(p.h[1]));
      // trup jako lichoběžník kolem osy ramena–boky
      var nx = -uy, ny = ux;
      var tor = [[p.s[0] + nx * 6.5, p.s[1] + ny * 6.5], [p.s[0] - nx * 6.5, p.s[1] - ny * 6.5], [p.k[0] - nx * 4.5, p.k[1] - ny * 4.5], [p.k[0] + nx * 4.5, p.k[1] + ny * 4.5]];
      s.querySelector(".kr-torso").setAttribute("d", "M" + tor.map(M).join(" L") + " Z");
      s.querySelector(".kr-legs").setAttribute("d", "M" + M(p.k) + " L" + M(p.n[0]) + " M" + M(p.k) + " L" + M(p.n[1]));
      var hd = s.querySelector(".kr-head"); hd.setAttribute("cx", f1(head[0])); hd.setAttribute("cy", f1(head[1]));
    }
    var anim = 0;
    function poseTo(name, ms, cb) {
      var from = cur, to = POSE[name], t0 = performance.now(); cur = to;
      cancelAnimationFrame(anim);
      (function stp() {
        var t = Math.min(1, (performance.now() - t0) / (reduced ? 1 : ms)), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        draw(mix(from, to, e));
        if (t < 1) anim = requestAnimationFrame(stp); else if (cb) cb();
      })();
    }
    draw(cur);
    if (hotovo) { s.classList.add("medal", "all"); tacho.hidden = true; g.set(PRVKY.length); return g.box; }

    var k = 0, zc = 0, ang = -90, ph = 0, last = 0, raf = 0, busy = false, misses = 0, lastIn = -1e9;
    function inZone(a) { return Math.abs(a - zc) <= WIDTH[k] + EXTRA; }
    function newZone() {
      var w = WIDTH[k];
      w += EXTRA;
      do { zc = Math.round(-80 + w + Math.random() * (160 - 2 * w)); } while (Math.abs(zc - ang) < 30);
      zoneEl.setAttribute("d", arc(zc - w, zc + w, R));
    }
    function loop(ts) {
      if (!g.box.isConnected || g.finished) return;
      var dt = Math.min(0.05, (ts - last) / 1000); last = ts;
      if (!busy) ph += dt * 2 * Math.PI / (PERIOD[k] * (1 + EXTRA / 30));
      ang = Math.sin(ph) * 88;
      needle.setAttribute("transform", "rotate(" + f1(ang) + " " + CX + " " + CY + ")");
      var uvnitr = inZone(ang);
      if (uvnitr) lastIn = ts;
      tacho.classList.toggle("in", uvnitr); st.classList.toggle("kr-in", uvnitr && !busy);
      raf = requestAnimationFrame(loop);
    }
    function showName(t) { nameT.textContent = t; restart(nameEl, "on"); }
    function hitTap(e) {
      if (e) e.preventDefault();
      if (g.finished || busy) return;
      ac(); g.hideTip();
      if (inZone(ang) || performance.now() - lastIn < GRACE_MS) {
        var pr = PRVKY[k]; busy = true; misses = 0; EXTRA = 0; st.classList.remove("kr-in");
        SFX.tick(0, false, { rate: 1 + k * 0.08 }); vibrate(30);
        showName(pr.t); g.say(pr.t + "!");
        var last6 = k === PRVKY.length - 1;
        poseTo(pr.p, last6 ? 900 : 600, function () {
          k++; g.set(k);
          if (last6) { SFX.thump(); setTimeout(medal, 900); return; }
          busy = false; newZone();
        });
      } else {
        misses++;
        // po dvou chybách za sebou trochu pomoct: širší pole a pomalejší ručička
        if (misses % 2 === 0 && EXTRA < 12) { EXTRA += 6; newZone(); }
        g.say(misses >= 2 ? "Vedle. Zelené pole je teď širší. Klepni, jakmile do něj ručička vjede." : "Vedle! Hudec zaváhal. Klepni, až bude ručička v zeleném.");
        vibrate([10, 30, 10]); restart(tacho, "miss"); noise({ f: 300, q: 0.7, dur: 0.15, gain: 0.15 });
      }
    }
    function medal() {
      tacho.hidden = true; g.say("Olympijské hry v Berlíně 1936: Alois Hudec vyhrál kruhy a získal zlatou medaili!");
      s.classList.add("medal"); SFX.bell();
      setTimeout(function () { s.classList.add("all"); g.finish(); }, 1600);
    }
    st.addEventListener("pointerdown", hitTap);
    g.box.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && e.target === kb) hitTap(e); });
    var kb = E("button", { class: "hr-sr", text: "Klepnout (ručička v zeleném)" });
    kb.addEventListener("click", function () { if (!busy && !g.finished) { ang = zc; hitTap(); } });
    g.box.appendChild(kb);
    st.classList.add("hr-draw");
    newZone();
    last = performance.now(); raf = requestAnimationFrame(loop);
    return g.box;
  };

  // =====================================================================
  // 8) Úřad: hraniční kameny nové obce, razítko a podpis
  // =====================================================================
  // Krok 1 (třída k2): plánek Račic a Pístovic, kamera najede na kolík nové hranice. Vedle kmitá síla úderu:
  //         klepnutí v zeleném = pořádná rána (kámen zajede hodně), ve žlutém půlka, jinak jen ťuknutí.
  //         Zatlučený kámen: kamera odjede, hranice se dotáhne k dalšímu kolíku.
  // Krok 2 (třída k3): orazítkuje a podepíše výnos.
  HRY.vynos = function (b, hotovo, onDone) {
    var P = "vy-", SIGN = 70;
    var ST = { x: 74, y: 112 };
    var VES = [{ x: 62, y: 66, name: "Račice", n: 8 }, { x: 140, y: 92, name: "Pístovice", n: 7 }];
    // ---- krok 1: hraniční kameny ----
    // STONES = paty kamenů na plánku; DEEP = kolik jednotek musí kámen zajet (výška 14, vykukuje 3)
    var STONES = [[24, 62], [62, 34], [118, 44], [172, 66], [174, 112], [110, 126], [44, 106]], DEEP = 11, ZOOM = 3.2;
    var SILA = [{ od: 0.8, sink: 5.6, t: "BUM!", c: "#c2341e" }, { od: 0.5, sink: 3, t: "Bum.", c: INK }, { od: 0, sink: 1.2, t: "ťuk", c: "#8a847a" }];
    function houses(v) {
      var r = rng(v.n * 97), h = "";
      for (var i = 0; i < v.n; i++) {
        var ang = i / v.n * Math.PI * 2 + r(), d = 4 + r() * 12, x = v.x + Math.cos(ang) * d * 1.3, y = v.y + Math.sin(ang) * d * 0.8;
        h += shape(P, "M" + f1(x - 3) + " " + f1(y - 2.5) + " H" + f1(x + 3) + " V" + f1(y + 2.5) + " H" + f1(x - 3) + " Z", i % 3 ? "#e9e5db" : "#eeb33b", 0.9);
        h += ln(P, "M" + f1(x - 3.6) + " " + f1(y - 2.3) + " L" + f1(x) + " " + f1(y - 5) + " L" + f1(x + 3.6) + " " + f1(y - 2.3), 0.8);
      }
      return h;
    }
    function trees(list) {
      return list.map(function (t) {
        return shape(P, "M" + t[0] + " " + (t[1] - 9) + " C" + (t[0] + 5) + " " + (t[1] - 9) + " " + (t[0] + 6) + " " + (t[1] - 2) + " " + t[0] + " " + (t[1] - 1) +
          " C" + (t[0] - 6) + " " + (t[1] - 2) + " " + (t[0] - 5) + " " + (t[1] - 9) + " " + t[0] + " " + (t[1] - 9) + " Z", "#dde5c4", 0.8) + ln(P, "M" + t[0] + " " + (t[1] - 1) + " V" + (t[1] + 2), 0.8);
      }).join("");
    }
    function stones() {
      return STONES.map(function (s, i) {
        return '<g class="vy-st" data-i="' + i + '" transform="translate(' + s[0] + ' ' + s[1] + ')">' +
          '<g class="vy-flag">' + ln(P, "M0 0 V-12", 1) + '<path d="M0 -12 L6 -10 L0 -8 Z" fill="#c2341e"/></g>' +
          '<ellipse class="vy-ring" cx="0" cy="-3" rx="11" ry="11" fill="none" stroke="#eeb33b" stroke-width="2.2"/>' +
          '<path class="vy-grass" d="M-9 0 l1.4 -3 l.8 3 M-6.5 0 l1 -2.2 l.6 2.2 M6 0 l1 -2.6 l.8 2.6 M8.6 0 l.8 -2 l.6 2" fill="none" stroke="#6b8f3a" stroke-width=".6" stroke-linecap="round"/>' +
          '<g clip-path="url(#' + P + 'kc)"><g class="vy-stone">' +
            shape(P, "M-4.5 0 L-3.8 -14 Q0 -16.5 3.8 -14 L4.5 0 Z", "#d6d1c6", 1.1) +
            '<path d="M-4.2 -6 L-3.9 -12 Q-2 -13 -1.4 -12 L-1.6 -6 Z" fill="url(#' + P + 'x)" opacity=".45"/>' +
            '<text x="0" y="-10.6" text-anchor="middle" font-family="Atkinson Hyperlegible Next, sans-serif" font-weight="700" font-size="3.4" fill="' + INK + '">R·P</text>' +
            '<text x="0" y="-6.4" text-anchor="middle" font-family="Atkinson Hyperlegible Next, sans-serif" font-weight="700" font-size="2.4" fill="' + INK + '">' + (i + 1) + '</text>' +
          '</g></g>' +
          '<path class="vy-dirt" d="M-6 0 C-5 -1.6 5 -1.6 6 0 C5 1.6 -5 1.6 -6 0 Z" fill="#a8643a" opacity=".5"/>' +
          '<g class="vy-crumbs" fill="#a8643a"><circle cx="-6" cy="-1" r=".9"/><circle cx="-8" cy="-3" r=".7"/><circle cx="6.5" cy="-1.5" r=".9"/><circle cx="8.5" cy="-3.2" r=".6"/><circle cx="-3" cy="-2.5" r=".5"/></g>' +
        '</g>';
      }).join("");
    }
    var scene2 = '<g class="vy-sc vy-sc2"><rect width="200" height="150" fill="#f3eddc"/><rect width="200" height="150" filter="url(#' + P + 'paper)"/>' +
      '<g class="vy-pl">' +
        // pole a louky (žlutá šrafura), silnice, potok s mostkem, cesty mezi obcemi
        '<path d="M100 4 C130 8 160 16 196 14 V40 C170 42 150 36 128 30 C116 24 104 14 100 4 Z" fill="url(#' + P + 'yel)" opacity=".35"/>' +
        '<path d="M4 120 C20 118 30 126 34 146 H4 Z" fill="url(#' + P + 'yel)" opacity=".35"/>' +
        '<path d="M150 124 C164 120 182 124 196 130 V146 H156 Z" fill="url(#' + P + 'xx)" opacity=".18"/>' +
        ln(P, "M0 112 C40 104 70 90 100 82 C130 76 170 70 200 74", 1.6, ' opacity=".55"') + // silnice
        ln(P, "M0 112 C40 104 70 90 100 82 C130 76 170 70 200 74", 0.5, ' stroke-dasharray="3 3" opacity=".6"', "#fff") +
        ln(P, "M62 66 C80 74 100 84 140 92", 0.9, ' stroke-dasharray="1.5 2" opacity=".7"') +
        ln(P, "M20 150 C50 130 90 128 120 118 C150 108 180 112 200 104", 2.4, "", "#9fc3ee") + // potok
        ln(P, "M114 116 L118 126 M120 114 L124 124", 0.9) +
        trees([[18, 30], [26, 36], [150, 46], [92, 108], [186, 92], [36, 132], [160, 132]]) +
        '<path class="vy-new-fill" d="M' + STONES.map(function (s) { return s.join(" "); }).join(" L") + ' Z" fill="url(#' + P + 'yel)" opacity=".55"/>' +
        VES.map(function (v) {
          return '<g class="vy-old"><ellipse cx="' + v.x + '" cy="' + v.y + '" rx="27" ry="19" fill="none" stroke="#8a847a" stroke-width="1" stroke-dasharray="3 2"/></g>' +
            houses(v) +
            '<text x="' + v.x + '" y="' + (v.y - 22) + '" text-anchor="middle" font-family="Atkinson Hyperlegible Next, sans-serif" font-weight="700" font-size="6" fill="' + INK + '">' + v.name + '</text>';
        }).join("") +
        '<path class="vy-line" d="" fill="none" stroke="#c2341e" stroke-width="1.8" stroke-dasharray="4 2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path class="vy-line-go" d="" fill="none" stroke="#c2341e" stroke-width="1.8" stroke-dasharray="4 2" stroke-linecap="round" opacity=".45"/>' +
        stones() +
        '<g class="vy-ham-pos"><g class="vy-ham">' +
          shape(P, "M-11 -.9 H0 V.9 H-11 Z", "#a8643a", 0.6) + shape(P, "M-17 -3.6 H-9 V3.2 H-17 Z", "#8a847a", 0.8) +
          '<path d="M-16.2 -3 H-9.8 V-1.6 H-16.2 Z" fill="#fff" opacity=".35"/>' +
        '</g></g>' +
        '<text class="vy-bum" x="0" y="0" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="4" fill="' + INK + '">BUM!</text>' +
      '</g>' +
      '<text x="8" y="12" class="vy-title" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="6.5" fill="' + INK + '">Plánek obcí · ONV Vyškov</text>' +
      '<text class="vy-new-name" x="100" y="141" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="8" fill="#c2341e">RAČICE-PÍSTOVICE</text>' +
      // síla úderu (jen při přiblížení na kámen)
      '<g class="vy-power">' +
        '<rect x="170" y="22" width="24" height="112" rx="5" fill="#fffdf7" fill-opacity=".9" stroke="' + INK + '" stroke-width="1"/>' +
        '<text x="182" y="31" text-anchor="middle" font-family="Atkinson Hyperlegible Next, sans-serif" font-weight="700" font-size="5.4" fill="' + INK + '">SÍLA</text>' +
        '<rect x="176" y="36" width="12" height="92" rx="2" fill="#e9e5db"/>' +
        '<rect x="176" y="' + f1(36 + 92 * 0.5 - 92 * 0.3) + '" width="12" height="' + f1(92 * 0.3) + '" fill="#eeb33b"/>' +
        '<rect class="vy-pw-top" x="176" y="36" width="12" height="' + f1(92 * 0.2) + '" rx="2" fill="#5cb85c"/>' +
        '<rect x="176" y="36" width="12" height="92" rx="2" fill="none" stroke="' + INK + '" stroke-width="1.1"/>' +
        '<g class="vy-pw-m"><path d="M171 0 L176 -3 V3 Z M193 0 L188 -3 V3 Z" fill="' + INK + '"/><rect x="175" y="-1" width="14" height="2" fill="' + INK + '"/></g>' +
      '</g>' +
    '</g>';
    // výnos (jedno vyhotovení)
    var sheet = '<g class="vy-sheet" transform="rotate(-1.2 100 75)">' +
      shape(P, "M38 6 H162 V144 H38 Z", "#fffdf7", 1.3) +
      '<text x="100" y="24" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="13" letter-spacing="1.5" fill="' + INK + '">VÝNOS</text>' +
      '<text x="100" y="32" text-anchor="middle" font-family="Atkinson Hyperlegible Next, sans-serif" font-size="4.4" fill="' + INK + '">Okresního národního výboru ve Vyškově</text>' +
      '<text x="100" y="44" text-anchor="middle" font-family="Atkinson Hyperlegible Next, sans-serif" font-weight="700" font-size="6" fill="' + INK + '">o sloučení obcí Račice a Pístovice</text>' +
      ln(P, "M48 56 H150 M48 62 H142 M48 68 H150 M48 74 H142 M48 80 H150 M48 86 H110", 0.8, ' opacity=".45"') +
      '<circle cx="' + ST.x + '" cy="' + ST.y + '" r="15" fill="none" stroke="#8a847a" stroke-width=".8" stroke-dasharray="2 2"/>' +
      '<text x="' + ST.x + '" y="' + (ST.y + 1.6) + '" text-anchor="middle" font-family="Atkinson Hyperlegible Next, sans-serif" font-size="4.6" fill="#8a847a">M. P.</text>' +
      ln(P, "M104 124 H154", 0.9) + '<text x="129" y="130" text-anchor="middle" font-family="Atkinson Hyperlegible Next, sans-serif" font-size="4" fill="#554c40">předseda ONV</text>' +
      '<g class="vy-imprint" transform="translate(' + ST.x + ' ' + ST.y + ') rotate(-12)">' +
        '<path id="' + P + 'c" d="M-10 0 A10 10 0 1 1 10 0 A10 10 0 1 1 -10 0" fill="none"/>' +
        '<circle r="13.4" fill="none" stroke="#c2341e" stroke-width="1.5"/><circle r="8.2" fill="none" stroke="#c2341e" stroke-width=".7"/>' +
        '<text font-family="Atkinson Hyperlegible Next, sans-serif" font-weight="700" font-size="3.5" fill="#c2341e" letter-spacing=".3"><textPath href="#' + P + 'c">MNV V RAČICÍCH ★ OKRES VYŠKOV ★</textPath></text>' +
        '<text y="2" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="5.6" fill="#c2341e">1960</text>' +
      '</g>' +
    '</g>';
    var svg = '<svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Jesle v Račicích, plánek obcí s hraničními kameny a výnos o sloučení">' +
      defs(P, '<clipPath id="' + P + 'kc"><rect x="-9" y="-30" width="18" height="30.3"/></clipPath>') +
      scene2 +
      // krok 3: výnos
      '<g class="vy-sc vy-sc3"><rect width="200" height="150" fill="#eadcc0"/><rect width="200" height="150" fill="url(#' + P + 'x)" opacity=".18"/><rect width="200" height="150" filter="url(#' + P + 'paper)"/>' +
        sheet +
        '<g class="vy-stamp" transform="translate(182 116)">' +
          shape(P, "M-11 6 H11 V12 H-11 Z", "#d9cfbd", 1.3) + '<path d="M-11 10 H11 V12 H-11 Z" fill="#c2341e"/>' +
          shape(P, "M-3.5 6 V-6 H3.5 V6 Z", "#e9e5db", 1.2) +
          shape(P, "M0 -16 C5 -16 7 -12 7 -9 C7 -6 4 -5 0 -5 C-4 -5 -7 -6 -7 -9 C-7 -12 -5 -16 0 -16 Z", "#a8643a", 1.3) +
        '</g>' +
        '<path class="vy-ink" fill="none" stroke="#1f3f8f" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</g>' +
      '</svg>';
    var g = shell(b, hotovo, { svg: svg, dots: 3, tipTop: true, tip: "Klepni, až bude SÍLA v zeleném", label: "Úřední kolečko: hraniční kameny nové obce a výnos" });
    g.onDone(onDone);
    var s = g.svg, st = g.stage, step = 0;
    var line = s.querySelector(".vy-line"), ink = s.querySelector(".vy-ink"), sh = s.querySelector(".vy-sheet");
    var SIG = "M110 121 C112 112 116 112 115 121 C114 127 118 113 122 117 C124 120 126 112 130 118 C133 123 136 114 140 119 L150 117";
    function go(k) {
      step = k; s.classList.remove("k1", "k2", "k3"); s.classList.add("k" + k);
      st.classList.toggle("hr-draw", k !== 3);
    }

    // ---- krok 1: hraniční kameny ----
    var cur = 0, sunk = 0, zoomed = false, cam = { x: 100, y: 75, z: 1 }, camRaf = 0, pwRaf = 0, pwPh = 0, pwLast = 0, pwVal = 0, swinging = false, weak = 0;
    var stEls = Array.prototype.slice.call(s.querySelectorAll(".vy-st")), hamPos = s.querySelector(".vy-ham-pos"), ham = s.querySelector(".vy-ham"), bum = s.querySelector(".vy-bum");
    var pl = s.querySelector(".vy-pl"), lineGo = s.querySelector(".vy-line-go"), pwM = s.querySelector(".vy-pw-m");
    function seg(k) { return STONES.slice(0, k + 1).map(function (p, i) { return (i ? "L" : "M") + p[0] + " " + p[1]; }).join(" "); }
    // kamera: střed (x, y) a přiblížení z; plynule přejede za ms
    function camTo(x, y, z, ms, cb) {
      var a = { x: cam.x, y: cam.y, z: cam.z }, t0 = performance.now();
      cancelAnimationFrame(camRaf);
      (function stp() {
        if (!g.box.isConnected) return;
        var t = Math.min(1, (performance.now() - t0) / (reduced ? 1 : ms)), e = t * t * (3 - 2 * t);
        cam.x = a.x + (x - a.x) * e; cam.y = a.y + (y - a.y) * e; cam.z = a.z + (z - a.z) * e;
        // ať se plánek nevysune z rámu
        var hw = 100 / cam.z, hh = 75 / cam.z, cx = Math.max(hw, Math.min(200 - hw, cam.x)), cy = Math.max(hh, Math.min(150 - hh, cam.y));
        pl.setAttribute("transform", "translate(100 75) scale(" + cam.z.toFixed(3) + ") translate(" + f1(-cx) + " " + f1(-cy) + ")");
        if (t < 1) camRaf = requestAnimationFrame(stp); else if (cb) cb();
      })();
    }
    function aim() {
      if (cur >= STONES.length) return;
      stEls.forEach(function (el, i) { el.classList.toggle("cur", i === cur); el.classList.toggle("set", i < cur); el.classList.toggle("todo", i > cur); });
      var p = STONES[cur];
      hamPos.setAttribute("transform", "translate(" + (p[0] + 14) + " " + f1(p[1] - 14 + sunk - 2) + ")");
      stEls[cur].querySelector(".vy-stone").setAttribute("transform", "translate(0 " + f1(sunk) + ")");
      lineGo.setAttribute("d", cur > 0 ? "M" + STONES[cur - 1].join(" ") + " L" + p.join(" ") : "");
    }
    function zoomIn() {
      if (step !== 2 || g.finished) return;
      var p = STONES[cur];
      aim(); hamPos.classList.remove("gone");
      camTo(p[0] - 4, p[1] - 8, ZOOM, 700, function () {
        zoomed = true; s.classList.add("vy-zoom");
        pwLast = performance.now(); pwPh = Math.random() * 2; cancelAnimationFrame(pwRaf); pwRaf = requestAnimationFrame(power);
      });
    }
    // síla úderu kmitá nahoru a dolů; po chybách zpomalí
    function power(ts) {
      if (!g.box.isConnected || !zoomed) return;
      var dt = Math.min(0.05, (ts - pwLast) / 1000); pwLast = ts;
      if (!swinging) pwPh += dt * Math.PI * 2 / (1.25 + Math.min(weak, 4) * 0.12 + cur * -0.03);
      pwVal = (1 - Math.cos(pwPh)) / 2;
      pwM.setAttribute("transform", "translate(0 " + f1(128 - pwVal * 92) + ")");
      s.classList.toggle("vy-pw-ok", pwVal >= SILA[0].od);
      pwRaf = requestAnimationFrame(power);
    }
    function toStep2() {
      g.set(0); go(2); cur = 0; sunk = 0;
      stEls.forEach(function (el, i) { el.classList.toggle("todo", i > 0); });
      g.say("Jedna obec na tolik dětí nestačí. Zatluč hraniční kameny nové společné obce. Klepni, až bude síla úderu v zeleném.");
      g.tip("Klepni, až bude SÍLA v zeleném");
      camTo(100, 75, 1, 1);
      setTimeout(zoomIn, 900);
    }
    function hit(sila) {
      if (step !== 2 || g.finished || cur >= STONES.length || !zoomed || swinging) return;
      ac(); g.hideTip();
      var v = sila === undefined ? pwVal : sila, z = SILA.filter(function (q) { return v >= q.od; })[0];
      swinging = true;
      restart(ham, "hit");
      setTimeout(function () {
        swinging = false;
        sunk = Math.min(DEEP, sunk + z.sink);
        aim(); vibrate(z === SILA[0] ? 40 : 15); g.bump();
        if (z === SILA[0]) { SFX.thump(); restart(stEls[cur], "drt"); weak = 0; }
        else if (z === SILA[1]) { SFX.thump(0, false, { gain: 0.6 }); weak++; }
        else { SFX.tick(); weak++; }
        var p = STONES[cur];
        bum.textContent = z.t; bum.setAttribute("fill", z.c);
        bum.setAttribute("x", f1(p[0] + 6)); bum.setAttribute("y", f1(p[1] - 18 + sunk * 0.5)); restart(bum, "on");
        if (sunk >= DEEP) return stoneDone();
        g.say(z === SILA[0] ? "Pořádná rána!" : z === SILA[1] ? "Zajel jen trochu. Silněji, až bude v zeleném." : weak >= 3 ? "Ťuk ťuk… Počkej, až se síla vyšplhá nahoru do zeleného." : "To je jen pohlazení. Počkej na zelenou.");
      }, 130);
    }
    function stoneDone() {
      var k = cur; zoomed = false; s.classList.remove("vy-zoom", "vy-pw-ok"); cancelAnimationFrame(pwRaf);
      hamPos.classList.add("gone");
      cur++; sunk = 0; weak = 0;
      stEls[k].classList.remove("cur"); stEls[k].classList.add("set");
      SFX.pop();
      if (k > 0) line.setAttribute("d", seg(k));
      lineGo.setAttribute("d", "");
      if (cur >= STONES.length) {
        line.setAttribute("d", seg(k) + " Z");
        camTo(100, 75, 1, 900, function () {
          s.classList.add("merged"); SFX.bell(); g.set(1);
          g.say("Hranice je zatlučená. Račice a Pístovice jsou jedna obec. Teď už jen razítko a podpis.");
          setTimeout(function () { go(3); g.say(""); g.tip("Klepni na M. P."); stampBtn.hidden = false; }, 2200);
        });
        return;
      }
      g.say("Kámen " + cur + " ze " + STONES.length + " sedí. Další!");
      // odjet na celý plánek, ať je vidět, jak hranice roste, a pak na další kámen
      camTo(100, 75, 1.4, 650, function () { setTimeout(zoomIn, 250); });
    }
    st.addEventListener("pointerdown", function (e) {
      if (step !== 2 || g.finished) return;
      e.preventDefault();
      hit();
    });

    // ---- krok 3: razítko a podpis ----
    var stamped = false, inkD = "", inkLen = 0, drawing = false, lastP = null, lastSnd = 0;
    var stampBtn = hotspot(ST.x, ST.y, 22, 28, "Orazítkovat výnos");
    stampBtn.hidden = true; st.appendChild(stampBtn);
    stampBtn.addEventListener("click", function () {
      if (step !== 3 || g.finished || stamped) return;
      g.hideTip(); stamped = true;
      sh.classList.add("stamped"); restart(sh.querySelector(".vy-imprint"), "pop");
      s.querySelector(".vy-stamp").classList.add("used");
      SFX.thump(); vibrate(40); g.bump(); g.set(2);
      stampBtn.hidden = true;
      g.say("Ještě podpis na čáru.");
      setTimeout(function () { g.tip("Podepiš se prstem na čáru"); st.classList.add("hr-draw", "vy-sign"); }, 400);
    });
    st.addEventListener("pointerdown", function (e) {
      if (step !== 3 || g.finished || !stamped) return;
      var p = pt(s, e);
      if (p.y < 92 || p.x < 40 || p.x > 165) return; // podpis jen dole na listu
      e.preventDefault(); g.hideTip();
      try { st.setPointerCapture(e.pointerId); } catch (x) {}
      drawing = true; lastP = p; inkD += "M" + f1(p.x) + " " + f1(p.y) + " "; ink.setAttribute("d", inkD);
    });
    st.addEventListener("pointermove", function (e) {
      if (!drawing) return;
      var p = pt(s, e), d = Math.hypot(p.x - lastP.x, p.y - lastP.y);
      if (d < 0.8) return;
      inkLen += d; lastP = p; inkD += "L" + f1(p.x) + " " + f1(p.y) + " "; ink.setAttribute("d", inkD);
      var now = Date.now(); if (now - lastSnd > 90) { SFX.pen(); lastSnd = now; }
    });
    function up3() {
      if (!drawing) return; drawing = false;
      if (inkLen >= SIGN) { g.set(3); st.classList.remove("hr-draw"); g.finish(); }
      else g.say("To je spíš parafa. Podepiš se celým jménem.");
    }
    st.addEventListener("pointerup", up3);
    st.addEventListener("pointercancel", up3);

    // bez dotyku: každý krok jedním tlačítkem
    var kb = E("button", { class: "hr-sr", text: "Udělat další úřední krok" });
    kb.addEventListener("click", function () {
      if (g.finished) return;
      if (step === 2) { if (zoomed) hit(1); }
      else if (!stamped) stampBtn.click();
      else { ink.setAttribute("d", SIG); g.set(3); g.finish(); }
    });

    if (hotovo) {
      go(3); sh.classList.add("stamped"); ink.setAttribute("d", SIG); st.classList.remove("hr-draw");
    } else {
      g.box.appendChild(kb);
      toStep2();
    }
    return g.box;
  };
})();
