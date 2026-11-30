/* Hravý kronikář – prototyp herní logiky (vanilla JS, bez build kroku). */
(function () {
  "use strict";

  var OBEC = window.PD_OBCE[0];
  var IN_ARTIFACT = !!window.PD_ARTIFACT;
  var KEY = "pd:v1:" + OBEC.id;
  var LETTERS = ["A", "B", "C", "D"];

  // ---------- úložiště (guest-first, jen v telefonu) ----------
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* soukromé okno apod. */ }
  }
  var state = Object.assign({ idx: 0, done: {}, sim: IN_ARTIFACT, edit: false, coords: {}, rating: 0, navrhy: [], finished: false, mapFull: false, test: false }, load() || {});
  if (IN_ARTIFACT) state.sim = true;

  // přenést ručně doladěné souřadnice
  OBEC.body.forEach(function (b) { if (state.coords[b.id]) b.pozice = state.coords[b.id]; });

  // ---------- pomocné ----------
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "class") n.className = attrs[k];
      else if (k === "text") n.textContent = attrs[k];
      else if (k === "html") n.innerHTML = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function toast(msg, ms) {
    var t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, ms || 2600);
  }
  var R = 6371000, rad = Math.PI / 180;
  function distance(a, b) {
    var dLat = (b[0] - a[0]) * rad, dLng = (b[1] - a[1]) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function bearing(a, b) {
    var y = Math.sin((b[1] - a[1]) * rad) * Math.cos(b[0] * rad);
    var x = Math.cos(a[0] * rad) * Math.sin(b[0] * rad) - Math.sin(a[0] * rad) * Math.cos(b[0] * rad) * Math.cos((b[1] - a[1]) * rad);
    return (Math.atan2(y, x) / rad + 360) % 360;
  }
  var DIRS = ["S", "SV", "V", "JV", "J", "JZ", "Z", "SZ"];
  var DIR_WORDS = { S: "na sever", SV: "na severovýchod", V: "na východ", JV: "na jihovýchod", J: "na jih", JZ: "na jihozápad", Z: "na západ", SZ: "na severozápad" };
  function fmtDist(m) {
    if (m >= 1000) return (m / 1000).toFixed(1).replace(".", ",") + "<small>km</small>";
    return Math.round(m) + "<small>m</small>";
  }
  function vibrate(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
  function current() { return OBEC.body[state.idx] || null; }
  function doneCount() { return Object.keys(state.done).length; }
  // osobní kronika: razítka, „Kde je koza?“, rodinné fotky, pohlednice (js/kronika.js)
  var K = window.PDK.init({ OBEC: OBEC, state: state, save: save, el: el, toast: toast, vibrate: vibrate });

  // ---------- úvod ----------
  function renderHome() {
    var card = $("#obec-card");
    card.querySelectorAll("[data-f]").forEach(function (n) {
      var f = n.getAttribute("data-f");
      n.textContent = f === "pocet" ? OBEC.body.length : OBEC[f];
    });
    var pl = $("#home-progress"); pl.innerHTML = "";
    OBEC.body.forEach(function (b) { pl.appendChild(el("i", { class: state.done[b.id] ? "on" : "" })); });
    var n = doneCount();
    $("#btn-start").textContent = state.finished ? "Přečíst dopsanou kroniku" : n ? "Pokračovat (" + n + "/" + OBEC.body.length + ")" : "Vyrazit na náves";
    $("#btn-reset").hidden = !n;
    $("#reset-confirm").hidden = true;
  }

  function show(id) {
    ["home", "play"].forEach(function (s) { $("#" + s).hidden = s !== id; });
    if (id === "play") {
      var first = !map; initMap();
      setMapFull(state.mapFull, true);
      setTimeout(function () { map.invalidateSize(); if (first) fitRoute(); placeMapToggle(); }, 50);
      startGeo(); update();
      startCompass(false);
      renderCompass(); setDlButtons();
    }
  }

  // ---------- mapa ----------
  var map, meMarker, accCircle, pins = {}, routeLine, tileOk = 0, tileErr = 0, schematic = false;
  var osmTiles = null, kreslenaMapa = null, kresbaAttr = false;
  var MAPA = (window.PD_MAPA || {})[OBEC.id] || null;
  var OSM_ATTR = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">přispěvatelé OpenStreetMap</a>';
  var KRESBA_ATTR = 'Kresba podle dat © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">přispěvatelé OpenStreetMap</a> (ODbL)';
  function initMap() {
    if (map) return;
    map = L.map("map", { zoomControl: false, attributionControl: true, zoomSnap: 0.25, maxZoom: 19 }).setView(OBEC.stred, 16);
    map.attributionControl.setPrefix(false);
    if (!window.PD_NO_TILES) {
      osmTiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: OSM_ATTR });
      osmTiles.on("tileload", function () { tileOk++; });
      osmTiles.on("tileerror", function () {
        tileErr++;
        if (tileErr > 4 && !tileOk) { if (kreslenaMapa) { setPodklad("kresba", true); toast("Skutečná mapa se bez signálu nenačte, ukazuji kreslenou."); } else goSchematic(); }
      });
    }
    if (MAPA && window.PD_KRESBA) {
      kreslenaMapa = PD_KRESBA.vytvor(map, MAPA, OBEC, { onKoza: function () { toast("Mééé! Koza se ti schovávala v mapě."); vibrate(60); } });
      kreslenaMapa.trasa.addTo(map);
      L.control.scale({ imperial: false, maxWidth: 90, position: "bottomleft" }).addTo(map);
      var rose = L.control({ position: "bottomleft" });
      rose.onAdd = function () {
        return el("div", { class: "pd-ruzice", "aria-hidden": "true", html: '<svg viewBox="0 0 40 52"><text x="20" y="11" text-anchor="middle">S</text><path d="M20 15 L26 33 L20 30 L14 33 Z" fill="#16130f"/><path d="M20 51 L26 33 L20 36 L14 33 Z" fill="#fff" stroke="#16130f" stroke-width="1.4" stroke-linejoin="round"/><circle cx="20" cy="33" r="17" fill="none" stroke="#2f2c28" stroke-width="1.3" stroke-dasharray="3 3"/></svg>' });
      };
      rose.addTo(map);
      var kartus = L.control({ position: "topleft" });
      kartus.onAdd = function () {
        return el("div", { class: "pd-kartus", "aria-hidden": "true" }, [el("small", { text: "Mapa výpravy" }), el("strong", { text: OBEC.nazev })]);
      };
      kartus.addTo(map);
    }
    if (!kreslenaMapa && !osmTiles) goSchematic();
    if (kreslenaMapa && osmTiles) {
      var sw = L.control({ position: "topright" });
      sw.onAdd = function () {
        var box = el("div", { class: "pd-podklad", role: "group", "aria-label": "Podklad mapy" }, [
          el("button", { "data-p": "kresba", text: "Kreslená" }),
          el("button", { "data-p": "osm", text: "Skutečná" })
        ]);
        L.DomEvent.disableClickPropagation(box);
        box.addEventListener("click", function (e) { var p = e.target.getAttribute("data-p"); if (p) setPodklad(p); });
        return box;
      };
      sw.addTo(map);
    }
    if (kreslenaMapa) setPodklad(state.podklad === "osm" && osmTiles ? "osm" : "kresba", true);
    else if (osmTiles) osmTiles.addTo(map);
    routeLine = L.polyline([], { color: "#142019", weight: 3, dashArray: "6 8", opacity: .55 });
    if (!kreslenaMapa) routeLine.addTo(map);
    OBEC.body.forEach(function (b, i) {
      var m = L.marker(b.pozice, { icon: pinIcon(b, i), keyboard: true, title: b.nazev }).addTo(map);
      m.on("click", function () { onPinClick(i); });
      m.on("dragend", function () {
        var p = m.getLatLng(); b.pozice = [+p.lat.toFixed(6), +p.lng.toFixed(6)];
        state.coords[b.id] = b.pozice; save(); drawRoute(); update(); renderCoords();
      });
      pins[b.id] = m;
    });
    drawRoute();
    map.on("click", function (e) {
      if (!state.sim || state.edit) return;
      setSim([e.latlng.lat, e.latlng.lng]);
    });
    fitRoute();
    refreshPins();
  }
  // Kreslená mapa (výchozí, je celá v telefonu) nebo skutečná mapa z dlaždic OpenStreetMap
  function setPodklad(p, quiet) {
    if (!kreslenaMapa) return;
    var osm = p === "osm" && !!osmTiles;
    state.podklad = osm ? "osm" : "kresba"; if (!quiet) save();
    kreslenaMapa.zobrazit(!osm);
    if (osmTiles) { if (osm) osmTiles.addTo(map); else osmTiles.remove(); }
    // kresba je odvozená z dat OSM (ODbL), proto uvádíme zdroj i licenci; dlaždice mají vlastní atribuci
    if (osm !== !kresbaAttr) { kresbaAttr = !osm; if (osm) map.attributionControl.removeAttribution(KRESBA_ATTR); else map.attributionControl.addAttribution(KRESBA_ATTR); }
    document.querySelectorAll(".pd-podklad button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-p") === state.podklad ? "true" : "false"); });
  }
  function fitRoute() {
    // u kreslené mapy víc okraje: kartičky stanovišť vyčnívají ze značek do stran
    var k = kreslenaMapa && state.podklad !== "osm";
    map.fitBounds(OBEC.body.map(function (b) { return b.pozice; }), { paddingTopLeft: [k ? 70 : 24, k ? 150 : 90], paddingBottomRight: [k ? 50 : 24, k ? 90 : 40] });
  }
  function goSchematic() {
    if (schematic) return; schematic = true;
    $("#map").classList.add("schematic");
    $("#map-badge").hidden = false;
    refreshPins();
  }
  function drawRoute() { routeLine.setLatLngs(OBEC.body.map(function (b) { return b.pozice; })); }
  function pinIcon(b, i) {
    var cls = state.done[b.id] ? "done" : i === state.idx ? "current" : "future";
    if (state.edit) cls += " draggable";
    var size = i === state.idx && !state.done[b.id] ? 42 : 34;
    return L.divIcon({ className: "", html: '<div class="pin ' + cls + '">' + (state.done[b.id] ? "✓" : b.id) + "</div>", iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
  }
  function refreshPins() {
    $("#edit-bar").hidden = !state.edit;
    renderTest();
    if (!map) return;
    if (kreslenaMapa) kreslenaMapa.update(state);
    OBEC.body.forEach(function (b, i) {
      var m = pins[b.id];
      if (!m) return; // značky ještě nevznikly (schematická mapa se zapne dřív)
      m.setIcon(pinIcon(b, i));
      // aktuální cíl vždy navrchu, ať ho nepřekryje sousední značka
      m.setZIndexOffset(i === state.idx && !state.done[b.id] ? 600 : state.done[b.id] ? 300 : 0);
      if (state.edit) m.dragging.enable(); else m.dragging.disable();
      m.unbindTooltip();
      if (state.edit || (schematic && i === state.idx)) m.bindTooltip(b.id + " " + b.nazev, { permanent: true, direction: "right", offset: [18, 0] });
    });
  }
  // ---------- testovací režim: skok na libovolné stanoviště ----------
  function jumpTo(i) {
    var b = OBEC.body[i];
    if (!state.done[b.id]) { state.idx = i; lastAuto = i; save(); refreshPins(); update(); }
    if (map) map.panTo(b.pozice);
    closeSheet("chronicle"); openStop(i);
  }
  function renderTest() {
    var panel = $("#test-panel"), box = $("#test-btns");
    panel.hidden = !state.test;
    box.innerHTML = "";
    if (!state.test) return;
    OBEC.body.forEach(function (b, i) {
      box.appendChild(el("button", { class: "test-btn" + (state.done[b.id] ? " done" : "") + (i === state.idx ? " cur" : ""), type: "button", text: String(b.id), "aria-label": b.id + ". " + b.nazev, onclick: function () { jumpTo(i); } }));
    });
  }
  function onPinClick(i) {
    var b = OBEC.body[i];
    if (state.edit) { toast("Je zapnutý Režim úprav bodů, značky se teď jen přetahují. Vypneš ho nahoře tlačítkem Hotovo.", 4000); return; }
    if (state.test) jumpTo(i);
    else if (state.done[b.id]) openStop(i);
    else if (i === state.idx) toast("Sem míříš: " + b.nazev);
    else toast(b.id + ". " + b.nazev + " – na řadu přijde později");
  }

  // ---------- poloha: GPS / simulace ----------
  var pos = null, gpsWatch = null, gpsState = "wait", lastAuto = -1;
  function startGeo() {
    $("#sim-panel").hidden = !state.sim;
    if (state.sim) {
      stopGps();
      if (!pos || pos.src !== "sim") {
        var t = current() ? current().pozice : OBEC.stred;
        setSim([t[0] - 0.0011, t[1] - 0.0012]);
      }
      return;
    }
    if (gpsWatch !== null) return;
    if (!("geolocation" in navigator)) { gpsFail("Tenhle prohlížeč polohu neumí. Zapni simulaci v nastavení."); return; }
    gpsState = "wait"; renderGps();
    try {
      gpsWatch = navigator.geolocation.watchPosition(function (p) {
        pos = { ll: [p.coords.latitude, p.coords.longitude], acc: p.coords.accuracy, src: "gps" };
        gpsState = p.coords.accuracy > 60 ? "weak" : "ok";
        renderGps(); drawMe(); update();
      }, function (err) {
        gpsFail(err.code === 1 ? "Poloha je zakázaná. Povol ji v prohlížeči, nebo zapni simulaci." : "GPS teď nechytá. Zkus to venku, nebo použij „Jsem tady“.");
      }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
    } catch (e) { gpsFail("Polohu se nepodařilo zjistit."); }
  }
  function stopGps() {
    if (gpsWatch !== null) { try { navigator.geolocation.clearWatch(gpsWatch); } catch (e) {} gpsWatch = null; }
  }
  function gpsFail(msg) { gpsState = "bad"; gpsMsg = msg; renderGps(); update(); }
  var gpsMsg = "";
  function renderGps() {
    var dot = $("#gps-dot"), txt = $("#gps-text");
    dot.className = "dot";
    if (state.sim) { dot.classList.add("sim"); txt.textContent = "Simulace: klepni do mapy, kam chceš jít"; return; }
    if (gpsState === "ok") { dot.classList.add("ok"); txt.textContent = "GPS ±" + Math.round(pos.acc) + " m"; }
    else if (gpsState === "weak") { dot.classList.add("bad"); txt.textContent = "Slabý signál GPS ±" + Math.round(pos.acc) + " m"; }
    else if (gpsState === "bad") { dot.classList.add("bad"); txt.textContent = gpsMsg; }
    else txt.textContent = "Hledám satelity…";
  }
  function setSim(ll) {
    pos = { ll: ll, acc: 5, src: "sim" };
    renderGps(); drawMe(); update();
  }
  function drawMe() {
    if (!map || !pos) return;
    var icon = L.divIcon({ className: "", html: '<div class="me-wrap"><div class="me-cone" hidden></div><div class="me' + (pos.src === "sim" ? " sim" : "") + '"></div></div>', iconSize: [20, 20], iconAnchor: [10, 10] });
    if (!meMarker) {
      meMarker = L.marker(pos.ll, { icon: icon, interactive: false, zIndexOffset: 1000 }).addTo(map);
      accCircle = L.circle(pos.ll, { radius: pos.acc, color: "#1f5fbf", weight: 1, fillOpacity: .08 }).addTo(map);
    } else {
      meMarker.setLatLng(pos.ll); accCircle.setLatLng(pos.ll); accCircle.setRadius(pos.acc);
      if (meMarker._pdSim !== pos.src) meMarker.setIcon(icon);
    }
    meMarker._pdSim = pos.src;
    drawHeading();
  }

  // ---------- mapa přes celý displej (volitelně) ----------
  function setMapFull(on, quiet) {
    state.mapFull = !!on; if (!quiet) save();
    $("#play").classList.toggle("map-full", state.mapFull);
    $("#btn-mapfull").setAttribute("aria-pressed", state.mapFull ? "true" : "false");
    $("#mapfull-lbl").textContent = state.mapFull ? "Zmenšit" : "Celá mapa";
    if (map) setTimeout(function () { map.invalidateSize(); placeMapToggle(); }, 30);
    placeMapToggle();
  }
  // tlačítko sedí kousek nad horní hranou radaru, ať je radar velký nebo plovoucí
  function placeMapToggle() {
    var play = $("#play"), radar = $(".radar");
    if (play.hidden) return;
    var gap = play.getBoundingClientRect().bottom - radar.getBoundingClientRect().top;
    play.style.setProperty("--toggle-bottom", Math.round(gap + 12) + "px");
  }
  window.addEventListener("resize", placeMapToggle);

  // ---------- kompas telefonu: šipka míří tam, kam jít, vzhledem k tomu, kam je telefon natočený ----------
  // Android/Chrome: deviceorientationabsolute (alpha vůči severu). iPhone: webkitCompassHeading,
  // ale až po povolení (DeviceOrientationEvent.requestPermission), a to jde jen po klepnutí.
  var heading = null, lastBearing = null, arrowRot = 0, roseRot = 0, compassOn = false, compassRaf = 0, hx = 0, hy = 0;
  var NEEDS_PERM = typeof window.DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function";
  function screenAngle() {
    var a = (screen.orientation && typeof screen.orientation.angle === "number") ? screen.orientation.angle : (window.orientation || 0);
    return +a || 0;
  }
  function onOrient(e) {
    var h = null;
    if (typeof e.webkitCompassHeading === "number" && !isNaN(e.webkitCompassHeading)) h = e.webkitCompassHeading; // iOS: už je vůči severu
    else if (e.absolute && typeof e.alpha === "number") h = 360 - e.alpha;
    if (h === null) return;
    h = (h + screenAngle() + 360) % 360;
    // vyhlazení přes jednotkový vektor (ať šipka neposkakuje a nepřetáčí se přes 0°/360°)
    var r = h * Math.PI / 180;
    if (heading === null) { hx = Math.cos(r); hy = Math.sin(r); } else { hx += (Math.cos(r) - hx) * .25; hy += (Math.sin(r) - hy) * .25; }
    heading = (Math.atan2(hy, hx) * 180 / Math.PI + 360) % 360;
    if (!compassRaf) compassRaf = requestAnimationFrame(function () { compassRaf = 0; pointArrow(); drawHeading(); });
    if (!$("#compass").classList.contains("live")) { $("#compass").classList.add("live"); renderCompass(); update(); }
  }
  function listenCompass() {
    if (compassOn) return; compassOn = true;
    if ("ondeviceorientationabsolute" in window) window.addEventListener("deviceorientationabsolute", onOrient);
    else window.addEventListener("deviceorientation", onOrient);
  }
  function startCompass(fromTap) {
    if (!("DeviceOrientationEvent" in window)) { if (fromTap) toast("Tenhle telefon kompas prohlížeči nepůjčí. Šipka ukazuje podle severu."); return; }
    if (NEEDS_PERM) {
      if (!fromTap) { listenCompass(); renderCompass(); return; } // povolení z minula může ještě platit
      DeviceOrientationEvent.requestPermission().then(function (r) {
        state.kompas = r === "granted"; save();
        if (state.kompas) { listenCompass(); toast("Kompas zapnutý. Drž telefon naplocho před sebou."); }
        else toast("Bez kompasu ukazuje šipka podle severu (S nahoře).");
        renderCompass();
      }, function () { toast("Kompas se nepodařilo zapnout."); });
      return;
    }
    listenCompass();
    if (fromTap && heading === null) toast("Kompas nereaguje. Šipka zatím ukazuje podle severu (S nahoře).");
  }
  function renderCompass() {
    var c = $("#compass"), live = heading !== null;
    c.classList.toggle("live", live);
    var ask = !live && NEEDS_PERM;
    $("#compass-lbl").textContent = live ? "" : ask ? "Zapnout kompas" : "S nahoře";
    c.setAttribute("aria-label", live ? "Šipka podle kompasu telefonu" : ask ? "Zapnout kompas telefonu" : "Šipka podle severu");
  }
  function turn(cur, target) { var d = ((target - cur) % 360 + 540) % 360 - 180; return cur + d; }
  function pointArrow() {
    if (lastBearing === null) return;
    var rel = heading === null ? lastBearing : lastBearing - heading;
    arrowRot = turn(arrowRot, rel); roseRot = turn(roseRot, heading === null ? 0 : -heading);
    $("#arrow").style.transform = "rotate(" + arrowRot + "deg)";
    $("#rose").style.transform = "rotate(" + roseRot + "deg)";
  }
  function relWords(a) {
    a = ((a % 360) + 540) % 360 - 180;
    var x = Math.abs(a);
    return x < 25 ? "rovně před tebou" : x < 70 ? (a > 0 ? "mírně doprava" : "mírně doleva") : x < 135 ? (a > 0 ? "doprava" : "doleva") : "za tebou";
  }
  function drawHeading() {
    var n = meMarker && meMarker.getElement && meMarker.getElement();
    var cone = n && n.querySelector(".me-cone");
    if (!cone) return;
    cone.hidden = heading === null;
    if (heading !== null) cone.style.transform = "rotate(" + heading + "deg)";
  }

  // ---------- Stáhnout na cestu: vše pro okruh do telefonu (aplikace, kresby, nahrávky, mapa) ----------
  // Kreslená mapa je součástí aplikace. Ze skutečné mapy OSM se stáhne jen okolí trasy, nejvýš
  // 250 dlaždic (víc pravidla tile.openstreetmap.org pro offline použití nedovolují).
  var OSM_MAX = 250;
  function routeTiles() {
    var pts = OBEC.body.map(function (b) { return b.pozice; });
    if (MAPA && MAPA.meze) pts = pts.concat(MAPA.meze);
    var la = pts.map(function (p) { return p[0]; }), ln = pts.map(function (p) { return p[1]; });
    var s = Math.min.apply(null, la), n = Math.max.apply(null, la), w = Math.min.apply(null, ln), e = Math.max.apply(null, ln);
    var out = [];
    function tx(lng, z) { return Math.floor((lng + 180) / 360 * Math.pow(2, z)); }
    function ty(lat, z) { var r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * Math.pow(2, z)); }
    for (var z = 14; z <= 18; z++) {
      var list = [];
      for (var x = tx(w, z); x <= tx(e, z); x++) for (var y = ty(n, z); y <= ty(s, z); y++)
        list.push("https://tile.openstreetmap.org/" + z + "/" + x + "/" + y + ".png");
      if (out.length + list.length > OSM_MAX) break;
      out = out.concat(list);
    }
    return out;
  }
  function canDownload() { return !IN_ARTIFACT && "serviceWorker" in navigator && "caches" in window && location.protocol !== "file:"; }
  var dl = null, dlJust = false;
  function downloadTrip(btn) {
    if (dl) return;
    if (!canDownload()) { toast("Stažení funguje jen v nainstalované hře (přes https)."); return; }
    if (navigator.onLine === false) { toast("Teď jsi bez signálu. Stáhni trasu, až budeš na Wi-Fi."); return; }
    dl = { done: 0, total: 1 };
    setDlButtons();
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
    navigator.serviceWorker.ready.then(function (reg) {
      var ch = new MessageChannel();
      ch.port1.onmessage = function (ev) {
        var m = ev.data || {};
        if (m.typ === "prubeh") { dl.done = m.hotovo; dl.total = m.celkem; setDlButtons(); }
        if (m.typ === "hotovo") {
          dl = null;
          state.stazeno = { t: Date.now(), v: m.verze, chybi: m.chyby || 0 }; save();
          dlJust = true; setDlButtons(); setTimeout(function () { dlJust = false; setDlButtons(); }, 4000);
          var mb = m.bajty ? " (" + (m.bajty / 1048576).toFixed(1).replace(".", ",") + " MB)" : "";
          toast(m.chyby ? "Staženo, jen " + m.chyby + " souborů se nepovedlo. Zkus to znovu na Wi-Fi." : "Hotovo, trasa je v telefonu" + mb + ". Mapa, příběhy i nahrávky půjdou i bez signálu.", 5000);
        }
      };
      (reg.active || navigator.serviceWorker.controller).postMessage({ typ: "stahni", dlazdice: routeTiles(), obec: OBEC.id }, [ch.port2]);
    }).catch(function () { dl = null; setDlButtons(); toast("Stažení se nepovedlo, zkus to znovu."); });
  }
  function setDlButtons() {
    document.querySelectorAll("[data-stahnout]").forEach(function (b) {
      var ok = !!state.stazeno && !state.stazeno.chybi && !dl, part = !!state.stazeno && !!state.stazeno.chybi && !dl;
      // na mapě tlačítko po stažení zmizí (zůstane na úvodu), ať nezaclání
      b.hidden = !canDownload() || (b.classList.contains("map-chip") && ok && !dlJust);
      b.disabled = !!dl;
      b.classList.toggle("ok", ok);
      var t = dl ? "Stahuji… " + Math.round(100 * dl.done / Math.max(1, dl.total)) + " %" : ok ? "Trasa je v telefonu" : part ? "Dostáhnout na cestu" : "Stáhnout na cestu";
      var lbl = b.querySelector(".lbl"); if (lbl) lbl.textContent = t; else b.textContent = t;
    });
  }

  // ---------- radar ----------
  function update() {
    var b = current();
    if (!b) {
      $("#target-num").textContent = "Okruh dokončen";
      placeMapToggle();
      $("#target-name").textContent = "Kronika je dopsaná";
      $("#dist-num").innerHTML = "✓"; $("#dist-lbl").textContent = "Všech " + OBEC.body.length + " stanovišť máš za sebou.";
      $("#btn-open").hidden = false; $("#btn-open").textContent = "Závěrečná stránka";
      $("#btn-here").hidden = true;
      return;
    }
    $("#btn-here").hidden = false;
    $("#target-num").innerHTML = "Zápis <b>" + b.id + " / " + OBEC.body.length + "</b>";
    $("#target-name").textContent = b.nazev;
    var heat = $("#heat").children, level = 0;
    if (!pos) {
      $("#dist-num").textContent = "–";
      $("#dist-lbl").textContent = gpsState === "bad" ? "Bez polohy. Mapa ti ukáže, kam jít." : "Hledám polohu…";
    } else {
      var d = distance(pos.ll, b.pozice), br = bearing(pos.ll, b.pozice);
      var dir = DIRS[Math.round(br / 45) % 8];
      var reach = OBEC.radius + Math.min(pos.acc || 0, 40);
      $("#dist-num").innerHTML = fmtDist(d);
      lastBearing = br; pointArrow();
      var lbl = d > 400 ? "Ještě kus cesty" : d > 150 ? "Přihřívá se" : d > 60 ? "Už jsi blízko" : d > reach ? "Skoro tam!" : "Jsi na místě!";
      $("#dist-lbl").textContent = lbl + (d > reach ? ", " + (heading !== null ? relWords(br - heading) : DIR_WORDS[dir]) : "");
      level = d > 600 ? 1 : d > 300 ? 2 : d > 120 ? 3 : d > reach ? 4 : 5;
      var arrived = d <= reach;
      $("#btn-open").hidden = !arrived;
      $("#btn-open").textContent = "Otevřít stanoviště";
      if (arrived && lastAuto !== state.idx && $("#stop").hidden) {
        lastAuto = state.idx; vibrate([120, 60, 120]); openStop(state.idx);
      }
    }
    for (var i = 0; i < heat.length; i++) {
      heat[i].className = i < level ? "on" + (level === 5 ? " hot" : "") : "";
    }
    placeMapToggle();
  }

  // ---------- předčítání ----------
  // 1) Namluvené MP3 (audio/audio.js, vygenerované přes tools/namluvit.mjs) – stejný přirozený hlas všude, i offline.
  // 2) Jinak hlas prohlížeče: vybíráme nejlepší dostupný český (Natural/Google/vylepšený), ne první v seznamu.
  var hasTTS = "speechSynthesis" in window;
  var AUDIO = window.PD_AUDIO || { files: {} };
  var ttsBtn = null, player = null, playing = false, gen = 0;
  var bgPlayer = null; // zvukový podklad pod předčítáním (např. zvony u kříže)
  var REC = "nahravka"; // hodnota state.voice pro namluveného vypravěče
  if (state.voice === undefined) state.voice = "";
  if (!state.rate) state.rate = 1;

  // stejný hash jako v tools/namluvit.mjs (FNV-1a 32 bit nad normalizovaným textem)
  function norm(t) { return String(t).replace(/\s+/g, " ").trim(); }
  function textKey(t) {
    var s = norm(t), h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ("0000000" + h.toString(16)).slice(-8);
  }
  function recordingsFor(segs) {
    var out = [];
    for (var i = 0; i < segs.length; i++) { var f = AUDIO.files[textKey(segs[i])]; if (!f) return null; out.push(f); }
    return out.length ? out : null;
  }
  function hasRecordings() { return Object.keys(AUDIO.files || {}).length > 0; }

  // Úseky k předčítání. Stejné texty skládá tools/namluvit.mjs, jinak by se nenašly nahrávky.
  // Sloka/možnost může být text, nebo pole řádků.
  function lines(x) { return [].concat(x).join(" "); }
  function prayerSegs(b) { return b.modlitba.concat(b.modlitbaKonec || []).map(lines); }
  function questionSegs(b) {
    return (b.predOtazkou ? [b.predOtazkou] : []).concat([b.otazka],
      b.moznosti.map(function (m, k) { return "Možnost " + LETTERS[k] + ". " + lines(m); }));
  }

  var voices = [];
  function csVoices() {
    return voices.filter(function (v) { return /^cs\b|^cs[-_]/i.test(v.lang); });
  }
  // čím vyšší skóre, tím přirozenější hlas
  function voiceScore(v) {
    var n = v.name, s = 0;
    if (/natural|neural|online/i.test(n)) s += 50;          // Edge: „Microsoft Antonín Online (Natural)“
    if (/premium|enhanced|vylepšen|siri/i.test(n)) s += 40; // iPhone/Mac: stažené vylepšené hlasy
    if (/google/i.test(n)) s += 30;                         // Chrome / Android
    if (/espeak|compact/i.test(n)) s -= 40;
    if (!v.localService) s += 5;
    return s;
  }
  function bestVoice() { return csVoices().slice().sort(function (a, b) { return voiceScore(b) - voiceScore(a); })[0] || null; }
  function chosenVoice() {
    if (state.voice && state.voice !== REC) {
      var v = csVoices().filter(function (x) { return x.voiceURI === state.voice; })[0];
      if (v) return v;
    }
    return bestVoice();
  }
  function loadVoices() { if (hasTTS) voices = window.speechSynthesis.getVoices() || []; }
  if (hasTTS) {
    loadVoices();
    // Chrome hlasy načítá se zpožděním – bez tohohle první přehrání mluvilo výchozím hlasem
    window.speechSynthesis.addEventListener && window.speechSynthesis.addEventListener("voiceschanged", function () {
      loadVoices(); if (!$("#settings").hidden) renderVoiceSelect();
    });
  }
  function canSpeak() { return hasTTS || hasRecordings(); }

  // segs = pole odstavců; o.bg = { src, uvod } – podklad, hlas nastoupí po `uvod` sekundách;
  // o.gap = pauza mezi úseky v sekundách (sloky modlitby, možnosti odpovědi)
  function speak(segs, btn, o) {
    o = o || {};
    var bg = o.bg, gap = (o.gap || 0) * 1000;
    if (playing) { var same = btn === ttsBtn; stopSpeak(); if (same) return; }
    ttsBtn = btn; gen++; onEndCb = o.onEnd || null; segCb = o.onSeg || null;
    var rec = state.voice === REC || state.voice === "" ? recordingsFor(segs) : null;
    if (!rec && !hasTTS) return;
    var my = gen, delay = bg ? (bg.uvod || 0) * 1000 : 0;
    var start = function () {
      if (my !== gen) return;
      if (rec) playFiles(rec, !!delay, gap); else if (gap) speakSegs(segs, gap); else speakTTS(segs.join(" "));
    };
    if (bg) startBg(bg.src);
    if (delay) {
      // iPhone pustí zvuk jen z klepnutí: přehrávač/hlas „odemknout“ hned teď, hrát začnou až po úvodu
      if (rec) {
        var pl = player = new Audio(rec[0]); pl.preload = "auto"; pl.muted = true;
        var pp = pl.play(); if (pp && pp.then) pp.then(function () { if (pl.muted) { pl.pause(); pl.muted = false; } }, function () { pl.muted = false; });
      }
      else { var u = new SpeechSynthesisUtterance(" "); u.volume = 0; window.speechSynthesis.speak(u); }
      setTimeout(start, delay);
    } else start();
    playing = true; setTtsBtn(true);
  }
  function startBg(src) {
    stopBg(true);
    bgPlayer = new Audio(src); bgPlayer.preload = "auto"; bgPlayer.volume = 1;
    var p = bgPlayer.play(); if (p && p.catch) p.catch(function () {});
  }
  // ztlumit a zastavit podklad (na iPhonu hlasitost nejde měnit, tam se jen zastaví)
  function stopBg(now) {
    var a = bgPlayer; bgPlayer = null;
    if (!a) return;
    if (now || a.paused) { a.pause(); return; }
    var v = 1, iv = setInterval(function () {
      v -= 0.05;
      if (v <= 0 || a.paused) { clearInterval(iv); a.pause(); return; }
      try { a.volume = v; } catch (e) { /* jen pro čtení */ }
    }, 120);
  }
  function playFiles(files, keep, gap) {
    var i = 0, my = gen;
    if (!keep || !player) player = new Audio();
    player.preload = "auto";
    var next = function () {
      if (!player || my !== gen) return;
      if (i >= files.length) { done(my); return; }
      seg(i, my); player.muted = false; player.src = files[i++]; player.playbackRate = state.rate;
      var p = player.play(); if (p && p.catch) p.catch(function () { done(my); });
    };
    player.addEventListener("ended", function () { if (gap && i < files.length) setTimeout(next, gap); else next(); });
    player.addEventListener("error", next);
    next();
  }
  function speakTTS(text, onEnd, keep) {
    var synth = window.speechSynthesis, voice = chosenVoice(), my = gen;
    if (!keep) synth.cancel();
    // Chrome utíná dlouhé promluvy – posíláme po větách
    var parts = text.match(/[^.!?…]+[.!?…“"]*\s*/g) || [text];
    parts.forEach(function (p, i) {
      var u = new SpeechSynthesisUtterance(p.trim());
      u.lang = voice ? voice.lang : "cs-CZ"; u.rate = state.rate * 0.95; u.pitch = 1;
      if (voice) u.voice = voice;
      if (i === parts.length - 1) u.onend = u.onerror = function () { if (my !== gen) return; if (onEnd) onEnd(); else done(my); };
      synth.speak(u);
    });
  }
  // hlas telefonu po úsecích s pauzou mezi nimi
  function speakSegs(segs, gap) {
    var i = 0, my = gen;
    var next = function () {
      if (my !== gen) return;
      if (i >= segs.length) { done(my); return; }
      var last = i === segs.length - 1; seg(i, my);
      speakTTS(segs[i], last ? null : function () { setTimeout(next, gap); }, i++ > 0);
    };
    next();
  }
  // dočteno až do konce (ne zastaveno): zavolat o.onEnd (kříž: zapsat kapitolu po modlitbě)
  var onEndCb = null;
  // o.onSeg(i): právě se čte úsek i (modlitba zvýrazní sloku); -1 = konec
  var segCb = null;
  function seg(i, my) { if (segCb && (my === undefined || my === gen)) segCb(i); }
  function endSeg() { var c = segCb; segCb = null; if (c) c(-1); }
  function done(my) {
    if (my !== gen) return; endSeg(); playing = false; if (player) { player.pause(); player = null; } stopBg(); setTtsBtn(false);
    var cb = onEndCb; onEndCb = null; if (cb) cb();
  }
  function stopSpeak() {
    gen++; endSeg();
    if (hasTTS) window.speechSynthesis.cancel();
    if (player) { player.pause(); player.removeAttribute("src"); player = null; }
    stopBg();
    playing = false; setTtsBtn(false);
  }
  function setTtsBtn(on) {
    if (!ttsBtn) return;
    if (ttsBtn.classList.contains("icon-btn")) {
      ttsBtn.classList.toggle("on", on);
      ttsBtn.setAttribute("aria-label", on ? "Zastavit předčítání" : ttsBtn.getAttribute("data-label"));
      return;
    }
    ttsBtn.textContent = on ? "■ Zastavit" : ttsBtn.getAttribute("data-label");
  }
  function ttsButton(label, getSegs, primary, opts) {
    var b = el("button", { class: "btn btn-small" + (primary ? " btn-primary" : ""), "data-label": label, text: label });
    b.addEventListener("click", function () { speak(getSegs(), b, opts); });
    if (!canSpeak()) b.hidden = true;
    return b;
  }

  // ---------- stanoviště ----------
  function sheetHead(title, onClose, extra) {
    return el("div", { class: "sheet-head" }, [
      el("button", { class: "icon-btn", "aria-label": "Zavřít", onclick: onClose, html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' }),
      el("h2", { text: title }), extra || null
    ]);
  }
  function stopPrehravace() { [].forEach.call(document.querySelectorAll(".prehravac"), function (p) { if (p.pdStop) p.pdStop(); }); }
  function closeSheet(id) { stopSpeak(); stopPrehravace(); $("#" + id).hidden = true; update(); }

  function openStop(i) {
    var b = OBEC.body[i], rec = state.done[b.id];
    stopPrehravace(); var sheet = $("#stop"); sheet.innerHTML = ""; sheet.hidden = false; sheet.scrollTop = 0;
    sheet.appendChild(stopHero(b));
    var body = el("div", { class: "sheet-body" });
    var num = el("div", { class: "stop-num" }, [el("b", { text: "Zápis " + b.id }), b.adresa || null]);
    body.appendChild(el("div", {}, [num, el("h2", { class: "stop-title", text: b.nazev })]));
    var ilu = b.ilustrace || {};
    if (ilu.obrazek) {
      var kozaInfo = b.koza && OBEC.hledatKozu ? K.kozaRadek(b) : null;
      body.appendChild(K.kresba(b, true, "ilu ilu-hlavni", function () { if (kozaInfo) kozaInfo.paint(); }));
      if (kozaInfo) body.appendChild(kozaInfo.el);
    }
    var story = el("div", { class: "story" });
    b.text.forEach(function (t, i) {
      story.appendChild(el("p", { text: t }));
      (ilu.mezi || []).forEach(function (m) { if (m.po === i) story.appendChild(obrazekKresby(m.src, m.popis, m.maly ? "ilu ilu-predel" : "ilu ilu-mezi")); });
    });
    body.appendChild(story);

    // Minihra (b.hra): dojení je tady v app.js, ostatní v js/hry.js (window.PD_HRY).
    // Bez otázky hra úkol nahrazuje. S otázkou (nebo na konci trasy) se zbytek odemkne až po dohrání.
    // hra.pred = true: hra jde ještě před nahrávku (kříž: nejdřív zapálit svíčku, pak modlitba).
    var hra = b.hra && (b.hra.typ === "dojeni" ? dojeni : window.PD_HRY && window.PD_HRY[b.hra.typ]);
    var hraJeUkol = !!hra && !b.otazka && !b.konec, pred = !!hra && !!b.hra.pred;
    var poHre = el("div", { class: "po-hre" }), dalsi = el("div");
    if (hra && !rec && (pred || !hraJeUkol)) poHre.hidden = true;
    var odemceno = false, preskoceno = false;
    // Kříž (hra.pred s modlitbou): po zapálení svíčky se odemkne modlitba, kapitola se zapíše
    // (a bouchne razítko) až po jejím dočtení nebo po klepnutí na „Amen“.
    var cekaNaModlitbu = hraJeUkol && pred && !!b.modlitba && !rec;
    var zapsano = false;
    // Dobová listina (b.listina, js/listiny.js): po zapsání kapitoly zůstane na stránce jako vlepený papír.
    // b.listina může být jedna listina, nebo pole listin
    var listiny = b.listina ? [].concat(b.listina) : [];
    var lsBox = listiny.length && window.PDL ? el("div", { class: "ls-na-strance" }, [el("span", { class: "kicker", text: listiny.length > 1 ? "Do kroniky přibyly listiny" : "Do kroniky přibyla listina" })].concat(listiny.map(function (l) { return PDL.nahled(l); }))) : null;
    if (lsBox && !rec) lsBox.hidden = true;
    function ukazListinu() { if (lsBox) lsBox.hidden = false; }
    function zapis() {
      if (zapsano) return; zapsano = true;
      markDone(b, preskoceno ? { ok: true, skip: true } : { ok: true }); ukazListinu();
      if (!dalsi.firstChild) dalsi.appendChild(nextButton(b, i, true));
      if (amen) amen.hidden = true;
      setTimeout(function () { dalsi.scrollIntoView({ behavior: "smooth", block: "center" }); }, 900);
    }
    var amen = null;
    function odemkni(skip) {
      if (odemceno) return; odemceno = true; preskoceno = !!skip;
      if (hraJeUkol && !cekaNaModlitbu) { markDone(b, skip ? { ok: true, skip: true } : { ok: true }); ukazListinu(); dalsi.appendChild(nextButton(b, i, true)); }
      // kresba „před“ (školka s kaší) se po splnění vymění za dnešní podobu
      var im = ilu.predtim && body.querySelector(".ilu-hlavni .ilu-img");
      if (im) setTimeout(function () { im.src = (window.PD_IMG && window.PD_IMG[ilu.obrazek]) || ilu.obrazek; }, 2400);
      poHre.hidden = false;
      var kam = hraJeUkol && !cekaNaModlitbu ? dalsi : poHre;
      setTimeout(function () { kam.scrollIntoView({ behavior: "smooth", block: kam === dalsi ? "center" : "start" }); }, 900);
    }
    // Hra jde zahrát znovu (i po splnění); opakování už nic nezapisuje, jen se hraje pro radost.
    function hraBlok() {
      var wrap = el("div", { class: "hra-wrap" });
      var znovu = el("button", { class: "btn btn-small hra-znovu", type: "button", html: ICO_ZNOVU + "Zahrát si znovu" });
      wrap.appendChild(znovu);
      var cur = ukolHlas(hra(b, !!rec, function () { odemkni(); znovu.hidden = false; skip.hidden = true; }), b.hra);
      wrap.insertBefore(cur, znovu);
      znovu.hidden = !rec;
      // Přeskočit úkol: v testovacím režimu hned, jinak až po minutě a půl hraní (kdyby to venku nešlo).
      // Tlačítko je NAD hrou: plocha hry v telefonu zachytává tah prstem, takže pod ni se nedalo doscrollovat.
      var skip = el("button", { class: "btn btn-small btn-ghost hra-preskocit", type: "button", text: state.test ? "Přeskočit úkol" : "Nejde to? Přeskočit úkol", hidden: "" });
      skip.addEventListener("click", function () { skip.hidden = true; znovu.hidden = false; odemkni(true); });
      wrap.insertBefore(skip, cur);
      if (!rec) {
        if (state.test) skip.hidden = false;
        else setTimeout(function () { if (!odemceno && wrap.isConnected) skip.hidden = false; }, 90000);
      }
      znovu.addEventListener("click", function () {
        var n = ukolHlas(hra(b, false, function () { znovu.hidden = false; }), b.hra);
        wrap.replaceChild(n, cur); cur = n; znovu.hidden = true;
        n.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      return wrap;
    }
    if (pred) body.appendChild(hraBlok());
    var media = pred ? poHre : body;
    if (b.modlitba) {
      var pr = el("div", { class: "prayer" });
      pr.innerHTML = b.modlitba.concat(b.modlitbaKonec || []).map(function (sl) { return "<p>" + [].concat(sl).map(esc).join("<br>") + "</p>"; }).join("");
      media.appendChild(el("div", { class: "tts-row" }, [ttsButton("▶ Přehrát nahrávku modlitby", function () { return prayerSegs(b); }, true,
        { bg: b.podklad, gap: 1.4, onEnd: function () { if (cekaNaModlitbu && odemceno) zapis(); },
          onSeg: function (i) {
            pr.classList.toggle("cte", i >= 0);
            [].forEach.call(pr.children, function (p, k) { p.classList.toggle("ted", k === i); });
            var t = pr.children[i];
            if (t && t.scrollIntoView) t.scrollIntoView({ behavior: "smooth", block: "center" });
          } })]));
      media.appendChild(pr);
      if (cekaNaModlitbu) {
        amen = el("button", { class: "btn btn-primary btn-block", type: "button", text: "Amen. Zapsat do kroniky", onclick: function () { stopSpeak(); zapis(); } });
        media.appendChild(el("div", { class: "tts-row" }, [amen]));
      }
    }
    if (b.hymna) media.appendChild(hymnBox(b.hymna, !b.otazka || !!rec));
    if (hra && !pred) body.appendChild(hraBlok());
    body.appendChild(poHre);

    if (lsBox) poHre.appendChild(lsBox);
    if (hraJeUkol) { if (rec) dalsi.appendChild(nextButton(b, i, true)); poHre.appendChild(dalsi); }
    else if (b.otazka) poHre.appendChild(task(b, i, rec));
    else {
      var box = el("div", { class: "task" });
      if (b.konec) {
        box.appendChild(el("span", { class: "kicker", text: "Poslední kapitola" }));
        box.appendChild(el("p", { text: "Tímhle je kronika kompletní. Zbývá ji podepsat a zapsat." }));
        box.appendChild(el("button", { class: "btn btn-primary btn-block", text: rec ? "Otevřít závěrečnou stránku" : "Zapsat poslední kapitolu", onclick: function () { markDone(b, { ok: true }); closeSheet("stop"); openFinale(); } }));
      } else {
        box.appendChild(el("span", { class: "kicker", text: "Úkol" }));
        box.appendChild(el("p", { text: b.poznamka || "Tady žádný úkol není, jen si to užij." }));
        box.appendChild(nextButton(b, i, !!rec));
      }
      poHre.appendChild(box);
    }
    sheet.appendChild(body);
  }
  // Karta minihry: vedle nadpisu úkolu kulaté tlačítko, které přečte nadpis a zadání nahlas.
  // Stejné úseky (hra.nadpis, hra.zadani) namlouvá tools/namluvit.mjs, takže čte namluvený vypravěč.
  // složené úkoly (js/hry.js → zabav) si hlavičku s předčítáním dělají pro každý krok zvlášť
  window.PD_UKOL_HLAS = function (box, h) { return ukolHlas(box, h); };
  function ukolHlas(box, h) {
    if (!box || !h || !h.zadani || !canSpeak()) return box;
    var k = box.querySelector(":scope > .kicker"), t = box.querySelector(":scope > h3");
    if (!k || !t) return box;
    var hd = el("div", { class: "ukol-hlava" });
    box.insertBefore(hd, k);
    hd.appendChild(el("div", {}, [k, t]));
    var btn = el("button", { class: "icon-btn tts tts-male", type: "button", "aria-label": "Přečíst úkol nahlas", "data-label": "Přečíst úkol nahlas",
      html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>' });
    btn.addEventListener("click", function () { speak([h.nadpis, h.zadani], btn); });
    hd.appendChild(btn);
    return box;
  }
  // Kresba tužkou (img/<obec>/*.svg). V jednosouborové ukázce jsou kresby vložené jako data URI v PD_IMG.
  function obrazekKresby(src, popis, cls) {
    var url = (window.PD_IMG && window.PD_IMG[src]) || src;
    return el("figure", { class: cls }, [el("img", { src: url, alt: popis || "", loading: "lazy", decoding: "async" })]);
  }
  // Fotka místa (b.foto = { src, popis, autor }); bez fotky se ukáže jen lišta s tlačítky.
  function stopHero(b) {
    var hero = el("div", { class: "stop-hero" });
    var f = b.foto && (typeof b.foto === "string" ? { src: b.foto } : b.foto);
    if (f && f.src) {
      hero.appendChild(el("img", { src: f.src, alt: f.popis || b.nazev, loading: "lazy", decoding: "async" }));
      if (f.autor) hero.appendChild(el("span", { class: "credit", text: "Foto: " + f.autor }));
    } else {
      // zatím bez fotek: nahoře jen tlačítka zpět a předčítání, žádný obrázek
      hero.classList.add("no-photo");
    }
    var tts = el("button", { class: "icon-btn tts", "aria-label": "Přečíst nahlas", "data-label": "Přečíst nahlas",
      html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>' });
    tts.addEventListener("click", function () { speak(b.text, tts); });
    if (!canSpeak()) tts.hidden = true;
    hero.appendChild(el("div", { class: "hero-btns" }, [
      el("button", { class: "icon-btn", "aria-label": "Zpět na mapu", onclick: function () { closeSheet("stop"); },
        html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>' }),
      tts
    ]));
    return hero;
  }
  // vlastní přehrávač nahrávky: kulaté tlačítko, posuvník s průběhem a čas (místo šedého přehrávače prohlížeče)
  function prehravac(src, nazev) {
    var a = new Audio(); a.preload = "metadata"; a.src = src;
    var hraj = el("button", { class: "pr-hraj", type: "button", "aria-label": "Přehrát " + nazev,
      html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="pr-play" d="M8 5.5 L19 12 L8 18.5 Z"/><path class="pr-pauza" d="M7 5 H10.5 V19 H7 Z M13.5 5 H17 V19 H13.5 Z"/></svg>' });
    var lista = el("div", { class: "pr-lista", role: "slider", tabindex: "0", "aria-label": "Průběh nahrávky", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": "0" });
    var hotovo = el("i", { class: "pr-hotovo" }), jezdec = el("i", { class: "pr-jezdec" });
    lista.appendChild(hotovo); lista.appendChild(jezdec);
    var cas = el("span", { class: "pr-cas", text: "0:00" });
    var vlny = el("span", { class: "pr-vlny", "aria-hidden": "true", html: "<i></i><i></i><i></i><i></i>" });
    var root = el("div", { class: "prehravac" }, [hraj, el("div", { class: "pr-stred" }, [lista, el("div", { class: "pr-radek" }, [vlny, cas])])]);
    function mm(t) { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ":" + ("0" + t % 60).slice(-2); }
    function kresli() {
      var d = a.duration, q = d ? a.currentTime / d : 0;
      hotovo.style.width = (q * 100).toFixed(2) + "%"; jezdec.style.left = (q * 100).toFixed(2) + "%";
      lista.setAttribute("aria-valuenow", Math.round(q * 100));
      cas.textContent = mm(a.currentTime) + (d && isFinite(d) ? " / " + mm(d) : "");
    }
    function stav() { root.classList.toggle("hraje", !a.paused); hraj.setAttribute("aria-label", (a.paused ? "Přehrát " : "Pozastavit ") + nazev); }
    hraj.addEventListener("click", function () { if (a.paused) { stopSpeak(); var p = a.play(); if (p && p.catch) p.catch(function () {}); } else a.pause(); });
    ["play", "pause", "ended"].forEach(function (e) { a.addEventListener(e, stav); });
    ["timeupdate", "loadedmetadata", "durationchange", "ended"].forEach(function (e) { a.addEventListener(e, kresli); });
    function skoc(e) {
      var r = lista.getBoundingClientRect(), q = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      if (a.duration) { a.currentTime = q * a.duration; kresli(); }
    }
    var tahne = false;
    lista.addEventListener("pointerdown", function (e) { tahne = true; try { lista.setPointerCapture(e.pointerId); } catch (x) {} skoc(e); });
    lista.addEventListener("pointermove", function (e) { if (tahne) skoc(e); });
    lista.addEventListener("pointerup", function () { tahne = false; });
    lista.addEventListener("keydown", function (e) {
      if (!a.duration) return;
      if (e.key === "ArrowRight") a.currentTime = Math.min(a.duration, a.currentTime + 5);
      else if (e.key === "ArrowLeft") a.currentTime = Math.max(0, a.currentTime - 5);
      else return;
      e.preventDefault(); kresli();
    });
    // při zavření stanoviště nahrávku zastavit
    root.pdStop = function () { a.pause(); };
    return root;
  }
  // Nahrávka u stanoviště (b.hymna = { src, nazev, popis, text: [sloky] }). Hraje offline ze sw.js cache.
  function hymnBox(h, showText) {
    var box = el("div", { class: "hymn" });
    box.appendChild(el("span", { class: "kicker", text: "Klubová hymna" }));
    if (h.nazev) box.appendChild(el("h3", { text: "„" + h.nazev + "“" }));
    if (h.popis) box.appendChild(el("p", { text: h.popis }));
    box.appendChild(prehravac(h.src, h.nazev || "nahrávku"));
    if (h.text && h.text.length) {
      var lyr = el("div", { class: "lyrics", hidden: "" });
      h.text.forEach(function (sloka) { lyr.appendChild(el("p", { html: [].concat(sloka).map(esc).join("<br>") })); });
      // text prozrazuje odpověď úkolu, proto se tlačítko ukáže až po vyřešení
      var t = el("button", { class: "btn btn-small lyrics-btn", text: "Zobrazit text hymny" });
      if (!showText) t.hidden = true;
      t.addEventListener("click", function () { lyr.hidden = !lyr.hidden; t.textContent = lyr.hidden ? "Zobrazit text hymny" : "Skrýt text hymny"; });
      box.appendChild(t); box.appendChild(lyr);
    }
    return box;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // ---------- minihra: dojení kozy (b.hra = { typ: "dojeni", ... }) ----------
  // Koza je kresba img/racice/1-dojeni-koza.svg (strakatá, tužka + žlutá, bez vemene).
  // Vemeno, vědro, mléko a bublina se kreslí tady, ať jdou animovat; vše funguje offline.
  // Vemeno je kreslené v „místních“ souřadnicích (vrch 112,62) a do kresby se zmenší přes UDDER.
  var UDDER = { x: 136, y: 97, s: 0.55 };    // kde vemeno visí na koze a jak je velké
  var BUCKET = { x: 136, y: 141, s: 0.55 }; // střed dna vědra na trávě
  function djUdderTip(scale, left) {         // špička struku v souřadnicích kresby
    return { x: UDDER.x + ((left ? 101.5 : 122.5) - 112) * UDDER.s, y: UDDER.y + (42 * scale + 1) * UDDER.s };
  }
  // výřezy v kresbě 1-dojeni-koza.svg: hlava s rohy, ušima a bradkou; spodní část zadní nohy od kolena
  var DJ_HLAVA = "M28 14 L82 14 L82 47 L64.5 48.5 L62.5 56 L58.5 63 L55 66 L54.2 79 L45.6 79 L45.2 66 L28 48 Z";
  var DJ_NOHA = "M145.8 113 L159.6 113 L159.6 140.4 L145.8 140.4 Z";
  // Kočky u vědra (dojení): tři kočky přijdou během dojení, na konci jedna ochutná hořké mléko.
  // Kresba je v místních souřadnicích 40 × 44 (dno = 44), hlavou doleva; strana "p" = zrcadleně (hlavou doprava).
  // cx = střed kočky ve scéně, s = měřítko. Ústa jsou v místních [14, 18.5].
  var DJ_ZEM = 141;
  var DJ_KOCKY = [
    { id: "rezava", cx: 172, s: 0.62, strana: "l", barva: "#e7a75b", vzor: "mourek", tmava: "#b8732d", mnau: 1, popis: "rezavá kočka" },
    { id: "strakata", cx: 62, s: 0.66, strana: "p", barva: "#f7f4ec", vzor: "straky", tmava: "#3a3631", mnau: 0.85, popis: "černobílá kočka" },
    { id: "kote", cx: 31, s: 0.48, strana: "p", barva: "#c4beb2", vzor: "mourek", tmava: "#7d776c", mnau: 1.45, popis: "šedé koťátko" }
  ];
  function djKockaPoz(k) {
    var x0 = k.cx - 20 * k.s, y0 = DJ_ZEM - 44 * k.s;
    return {
      x0: x0, y0: y0, w: 40 * k.s, h: 44 * k.s,
      tf: k.strana === "p" ? "translate(" + (k.cx + 20 * k.s).toFixed(2) + " " + y0.toFixed(2) + ") scale(" + (-k.s) + " " + k.s + ")"
                           : "translate(" + x0.toFixed(2) + " " + y0.toFixed(2) + ") scale(" + k.s + ")",
      usta: { x: k.strana === "p" ? k.cx + 20 * k.s - 14 * k.s : x0 + 14 * k.s, y: y0 + 18.5 * k.s }
    };
  }
  function djKockaSvg(k, ink, line) {
    var c = k.barva, t = k.tmava, pz = djKockaPoz(k), w = 1 / k.s; // čáry ve scéně zhruba stejně silné jako u kozy
    function L(d, sw) { return line(d, (sw * w * 0.5).toFixed(2)); }
    var telo = "M9 44 C5 37 8 26 15 21 C20 17 28 18 31 25 C35 32 36 40 33 44 Z";
    var hlava = "M5.5 13 C5.5 7.5 9.5 4.6 14.5 4.6 C19.5 4.6 23.5 7.5 23.5 13 C23.5 18 19.5 21.2 14.5 21.2 C9.5 21.2 5.5 18 5.5 13 Z";
    var ucho1 = "M7.4 9.6 L6 1.2 L12.6 6 Z", ucho2 = "M16.4 6 L23 1.2 L21.8 9.6 Z";
    var ocas = "M30 41 C40 41 43.5 33 39.5 25 C37.5 21 39 17.5 41.5 16.5";
    var o = '<g class="dj-kocka dj-kocka-' + k.strana + '" data-k="' + k.id + '">' +
      '<g transform="' + pz.tf + '"><g class="dj-k-in" style="transform-origin:20px 44px">' +
      // stín
      '<ellipse cx="21" cy="44" rx="15" ry="1.8" fill="' + ink + '" opacity=".12"/>' +
      // ocas za tělem
      '<g class="dj-k-ocas" style="transform-origin:30px 41px">' +
        '<path d="' + ocas + '" fill="none" stroke="' + ink + '" stroke-width="' + (5.4 * w * 0.5 + 2.2).toFixed(2) + '" stroke-linecap="round"/>' +
        '<path d="' + ocas + '" fill="none" stroke="' + (k.vzor === "straky" ? t : c) + '" stroke-width="' + (5.4 * w * 0.5 - 0.6).toFixed(2) + '" stroke-linecap="round"/>' +
        (k.vzor === "mourek" ? '<path d="M38 38 l3 -1.5 M41.3 31 l2.6 .4 M40.4 24.5 l2.4 -1.2" stroke="' + t + '" stroke-width="1.4" stroke-linecap="round"/>' : '') +
      '</g>' +
      // tělo
      '<path d="' + telo + '" fill="' + c + '"/>' +
      (k.vzor === "straky" ? '<path d="M19 19.5 C27 17.5 33 25 35.2 36 C35.5 41 34 44 31.5 44 L25 44 C24 36 22.5 28 17.5 22.5 Z" fill="' + t + '"/>' : '') +
      (k.vzor === "mourek" ? '<path d="M24 21 C26 23 26 26 25 28 M28.5 24.5 C31 27 31 30 30 32.5 M31.5 31.5 C33.5 34 33.5 37 32.5 39.5" fill="none" stroke="' + t + '" stroke-width="1.5" stroke-linecap="round"/>' : '') +
      '<path d="' + telo + '" fill="url(#dj-x)" opacity=".18"/>' +
      L(telo, 2.4) + L("M23.5 44 C21.5 38 24.5 32.5 30.5 32", 1.3) +
      // přední tlapky
      L("M12.2 31 L11.6 43.2 M17.2 31.5 L17.6 43.2", 1.4) +
      '<ellipse cx="11" cy="43.6" rx="2.8" ry="1.3" fill="' + c + '" stroke="' + ink + '" stroke-width="' + (0.9 * w * 0.5).toFixed(2) + '"/>' +
      '<ellipse cx="17.8" cy="43.6" rx="2.8" ry="1.3" fill="' + c + '" stroke="' + ink + '" stroke-width="' + (0.9 * w * 0.5).toFixed(2) + '"/>' +
      // hlava
      '<g class="dj-k-hlava" style="transform-origin:15px 19px">' +
        '<path d="' + ucho1 + '" fill="' + (k.vzor === "straky" ? t : c) + '"/>' + '<path d="' + ucho2 + '" fill="' + (k.vzor === "straky" ? t : c) + '"/>' +
        '<path d="M8.3 7.8 L7.5 3.6 L10.8 6.2 Z M17.9 6.2 L21.4 3.6 L20.8 7.8 Z" fill="#e8b4ad"/>' +
        L(ucho1, 1.8) + L(ucho2, 1.8) +
        '<path d="' + hlava + '" fill="' + c + '"/>' +
        (k.vzor === "straky" ? '<path d="M5.6 12.6 C5.4 7.2 9.6 4.6 14.5 4.6 C19.5 4.6 23.4 7.4 23.4 12.4 C21.6 10.4 18.6 9.4 16.4 10.6 L14.6 14.4 L12.8 10.6 C10.6 9.4 7.6 10.4 5.6 12.6 Z" fill="' + t + '"/>' : '') +
        (k.vzor === "mourek" ? '<path d="M11.8 5.4 L12.4 8.4 M14.5 5 L14.5 8.2 M17.2 5.4 L16.6 8.4 M6.2 13.5 L8.6 13.8 M22.8 13.5 L20.4 13.8" stroke="' + t + '" stroke-width="1.2" stroke-linecap="round"/>' : '') +
        L(hlava, 2.2) +
        // oči: normální (mrkají), při ochutnání zkroucené
        '<g class="dj-k-oci">' +
          '<ellipse cx="10.9" cy="12.2" rx="1.9" ry="2.3" fill="#d9c84e" stroke="' + ink + '" stroke-width=".7"/>' +
          '<ellipse cx="18.1" cy="12.2" rx="1.9" ry="2.3" fill="#d9c84e" stroke="' + ink + '" stroke-width=".7"/>' +
          '<ellipse cx="10.6" cy="12.3" rx=".65" ry="1.8" fill="' + ink + '"/><ellipse cx="17.8" cy="12.3" rx=".65" ry="1.8" fill="' + ink + '"/>' +
          '<circle cx="11.2" cy="11.3" r=".45" fill="#fff"/><circle cx="18.4" cy="11.3" r=".45" fill="#fff"/>' +
        '</g>' +
        '<g class="dj-k-fuj" fill="none" stroke="' + ink + '" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M8.6 10.6 L12.4 12.4 L8.6 14.2"/><path d="M20.4 10.6 L16.6 12.4 L20.4 14.2"/></g>' +
        // čumák, pusa, vousky
        '<path d="M13.5 15.4 L15.5 15.4 L14.5 16.7 Z" fill="#d98f8f" stroke="' + ink + '" stroke-width=".5"/>' +
        '<path class="dj-k-usmev" d="M12.5 17.8 C13.4 18.9 14.5 18.5 14.5 16.8 C14.5 18.5 15.6 18.9 16.5 17.8" fill="none" stroke="' + ink + '" stroke-width=".8" stroke-linecap="round"/>' +
        '<ellipse class="dj-k-pusa" cx="14.5" cy="18.4" rx="1.7" ry="1.5" fill="#7a2b22" stroke="' + ink + '" stroke-width=".6"/>' +
        '<path class="dj-k-jazyk" d="M13.2 18 C12.8 22.2 16.2 22.2 15.8 18 Z" fill="#e58b8b" stroke="' + ink + '" stroke-width=".6"/>' +
        '<path d="M10 16.4 L2.6 14.8 M10 17.6 L3 18.8 M19 16.4 L26.4 14.8 M19 17.6 L26 18.8" stroke="' + ink + '" stroke-width=".55" opacity=".7" stroke-linecap="round"/>' +
        // mléko na fousech po ochutnání
        '<g class="dj-k-mleko" fill="#fff" stroke="' + ink + '" stroke-width=".45"><circle cx="12" cy="19.6" r=".9"/><circle cx="16.8" cy="19.8" r=".8"/><circle cx="14.4" cy="20.6" r=".7"/></g>' +
      '</g>' +
      '</g></g></g>';
    return o;
  }
  function djRimY() { return BUCKET.y - 26 * BUCKET.s; }
  function dojeniSvg() {
    var P = "dj-", ink = "#2f2c28";
    function line(d, w, extra) {
      return '<path d="' + d + '" fill="none" stroke="' + ink + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" filter="url(#' + P + 'w1)"' + (extra || "") + '/>' +
        '<path d="' + d + '" fill="none" stroke="' + ink + '" stroke-width="' + (w * 0.6).toFixed(2) + '" opacity=".35" stroke-linecap="round" stroke-linejoin="round" filter="url(#' + P + 'w2)"/>';
    }
    var src = "img/racice/1-dojeni-koza.svg", url = (window.PD_IMG && window.PD_IMG[src]) || src;
    var udder = "M88 62 C86 72 88 84 96 90 C104 95 120 95 128 90 C136 84 138 72 136 62 Z";
    var teatL = "M98 89 C97 95 98 101 101 104 C104 104 106 101 106 94";
    var teatR = "M118 94 C118 101 120 104 123 104 C126 101 127 95 126 89";
    var bucket = "M80 120 L144 120 L138 146 L86 146 Z";
    function at(o) { return 'transform="translate(' + o.x + ' ' + o.y + ') scale(' + o.s + ') translate(-112 ' + (o === UDDER ? -62 : -146) + ')"'; }
    function stream(cls) {
      return '<g class="dj-stream ' + cls + '"><path stroke="' + ink + '" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".5"/>' +
        '<path stroke="#fff" stroke-width="1.4" stroke-linecap="round" fill="none"/></g>';
    }
    return '<svg class="dj-svg" viewBox="14 14 172 129" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Strakatá koza s nateklým vemenem a vědro pod ní">' +
      '<defs>' +
      '<filter id="' + P + 'w1"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="1.4"/></filter>' +
      '<filter id="' + P + 'w2"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="11"/><feDisplacementMap in="SourceGraphic" scale="1.8"/></filter>' +
      '<pattern id="' + P + 'x" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0 V4" stroke="#55514a" stroke-width=".6"/></pattern>' +
      '<pattern id="' + P + 'red" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)"><path d="M0 0 V3" stroke="#c2341e" stroke-width=".9"/></pattern>' +
      '<clipPath id="' + P + 'in"><path d="M82 121 L142 121 L136.6 144.5 L87.4 144.5 Z"/></clipPath>' +
      '</defs>' +
      // koza je jeden obrázek; hlava a zadní noha jsou jeho výřezy, které se při chybě pohnou
      // (zavrtění hlavou, kopnutí), tělo má v těch místech díru (evenodd)
      '<clipPath id="' + P + 'tel"><path clip-rule="evenodd" d="M0 0H200V150H0Z ' + DJ_HLAVA + ' ' + DJ_NOHA + '"/></clipPath>' +
      '<clipPath id="' + P + 'hla"><path d="' + DJ_HLAVA + '"/></clipPath>' +
      '<clipPath id="' + P + 'noh"><path d="' + DJ_NOHA + '"/></clipPath>' +
      '<image href="' + url + '" width="200" height="150" clip-path="url(#' + P + 'tel)"/>' +
      '<g class="dj-noha" style="transform-origin:152px 114px"><image href="' + url + '" width="200" height="150" clip-path="url(#' + P + 'noh)"/></g>' +
      '<g class="dj-hlava" style="transform-origin:55px 63px"><image href="' + url + '" width="200" height="150" clip-path="url(#' + P + 'hla)"/></g>' +
      // vemeno (nateklé, při dojení splaskne) a čárky bolesti kolem něj
      '<g ' + at(UDDER) + '>' +
        '<g class="dj-pain" fill="none" stroke="#c2341e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M74 70 L68 67 L72 75 L64 74"/><path d="M150 70 L156 67 L152 75 L160 74"/><path d="M80 88 L72 91"/><path d="M144 88 L152 91"/>' +
        '</g>' +
        '<g class="dj-udder" style="transform-origin:112px 62px">' +
          '<path d="' + teatL + ' Z" fill="#f6e2da"/>' + line(teatL, 2.4) +
          '<path d="' + teatR + ' Z" fill="#f6e2da"/>' + line(teatR, 2.4) +
          // který struk je na řadě: žlutý kroužek kolem něj
          '<g class="dj-hl dj-hl-l"><ellipse cx="101.5" cy="97" rx="13" ry="15" fill="#eeb33b" opacity=".6"/><ellipse cx="101.5" cy="97" rx="13" ry="15" fill="none" stroke="' + ink + '" stroke-width="2" stroke-dasharray="3 2.5"/></g>' +
          '<g class="dj-hl dj-hl-r"><ellipse cx="122.5" cy="97" rx="13" ry="15" fill="#eeb33b" opacity=".6"/><ellipse cx="122.5" cy="97" rx="13" ry="15" fill="none" stroke="' + ink + '" stroke-width="2" stroke-dasharray="3 2.5"/></g>' +
          '<path d="' + udder + '" fill="#f6e2da"/>' +
          '<path class="dj-sore" d="' + udder + '" fill="url(#' + P + 'red)" opacity=".55"/>' +
          line(udder.replace(/ Z$/, ""), 2.6) + line("M112 70 C111 78 112 84 113 90", 1) +
        '</g>' +
      '</g>' +
      // vědro s mlékem
      '<g class="dj-bucket" style="transform-origin:136px 141px"><g ' + at(BUCKET) + '>' +
        '<path d="' + bucket + '" fill="#e9e5db"/>' +
        '<g clip-path="url(#' + P + 'in)"><g class="dj-milk" style="transform:translateY(26px)">' +
          '<rect x="70" y="120" width="84" height="32" fill="#fffdf7"/>' +
          '<path d="M80 120.5 C96 118.5 128 118.5 144 120.5" fill="none" stroke="' + ink + '" stroke-width="1.2" opacity=".6"/>' +
        '</g></g>' +
        '<path d="M86 146 L138 146 L140 138 L84 138 Z" fill="url(#' + P + 'x)" opacity=".45"/>' +
        line(bucket, 2.6) + line("M82 128 L142 128 M84 138 L140 138", 1.3) + line("M80 120 C96 123 128 123 144 120", 1.4) +
        '<path d="M81 124 C84 141 140 141 143 124" fill="none" stroke="' + ink + '" stroke-width="1.8" filter="url(#' + P + 'w1)"/>' +
      '</g></g>' +
      // vyšplíchnuté mléko, když se vědro zhoupne
      '<g class="dj-spill" fill="#fff" stroke="' + ink + '" stroke-width=".6"><path d="M118 126 C114 120 112 122 113 127 Z"/><path d="M154 126 C158 120 160 122 159 127 Z"/><circle cx="111" cy="121" r="1.3"/><circle cx="161" cy="120" r="1.2"/><circle cx="116" cy="117" r=".9"/></g>' +
      // proud mléka (střídavě z levého a pravého struku) a kapky nad vědrem
      stream("dj-l") + stream("dj-r") +
      '<g class="dj-splash" fill="#fff" stroke="' + ink + '" stroke-width=".5"><circle r="1.1"/><circle r=".9"/><circle r=".8"/></g>' +
      // kočky u vědra, cák mléka pro kočku a její bublina
      DJ_KOCKY.map(function (k) { return djKockaSvg(k, ink, line); }).join("") +
      '<g class="dj-cak"><path fill="none" stroke="' + ink + '" stroke-width="2.4" stroke-linecap="round" opacity=".5"/><path fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></g>' +
      '<g class="dj-k-bubl-poz"><g class="dj-k-bubl"><path d="M0 -12 C0 -20.5 54 -20.5 54 -12 C54 -4.5 40 -4.5 33 -4.5 L28 1.5 L26 -4.5 C12 -4.5 0 -4.5 0 -12 Z" fill="#fff" stroke="' + ink + '" stroke-width="1.1" filter="url(#' + P + 'w1)"/>' +
        '<text x="27" y="-9.6" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="7.4" fill="' + ink + '"></text></g></g>' +
      // zamečení u hlavy
      '<g transform="translate(66 0)"><g class="dj-mee"><path d="M6 30 C6 20 46 20 46 30 C46 39 34 39 30 39 L32 47 L23 39 C14 39 6 38 6 30Z" fill="#fff" stroke="' + ink + '" stroke-width="1.2" filter="url(#' + P + 'w1)"/>' +
        '<text x="26" y="33.5" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="900" font-size="10" fill="' + ink + '">Méé!</text></g></g>' +
      '</svg>';
  }

  // Zamečení: skutečné nahrávky kozy (b.hra.meceni = ["audio/racice/koza-1.mp3", …]).
  // Každé zatáhnutí vybere jinou nahrávku a trochu jinou výšku, ať osm zamečení nezní stejně.
  var djAudio = null, djBuf = {}, djLast = -1, djPrev = null;
  function djCtx() {
    try { djAudio = djAudio || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { djAudio = null; }
    if (djAudio && djAudio.state === "suspended") djAudio.resume();
    return djAudio;
  }
  // Čurek mléka do vědra: krátký šum přes pásmovou propust + cinknutí; čím plnější vědro, tím hlubší.
  // Nahrávka (Freesound, CC0, audio/zvuky/LICENSE.md): dva úryvky se střídají, výška klesá s plnějším vědrem.
  // Syntéza pod tím je záloha, než se nahrávka načte.
  var djNoise = null, DJ_STRIK = ["audio/zvuky/dojeni-1.mp3", "audio/zvuky/dojeni-2.mp3"], djStrikK = 0;
  function djSquirt(full) {
    djStrikK = 1 - djStrikK;
    if (djZvuk(DJ_STRIK[djStrikK], 1.12 - 0.22 * full + Math.random() * 0.06, 0.9)) return;
    var c = djCtx(); if (!c) return;
    if (!djNoise) {
      djNoise = c.createBuffer(1, Math.floor(c.sampleRate * 0.4), c.sampleRate);
      var d = djNoise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var t = c.currentTime, f = 2600 - 1500 * full;
    var src = c.createBufferSource(); src.buffer = djNoise;
    var bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 6;
    bp.frequency.setValueAtTime(f * 1.35, t); bp.frequency.exponentialRampToValueAtTime(f, t + 0.16);
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    src.connect(bp); bp.connect(g); g.connect(c.destination); src.start(t); src.stop(t + 0.3);
    // dopad do mléka
    var o = c.createOscillator(), og = c.createGain(); o.type = "sine";
    o.frequency.setValueAtTime(f * 0.42, t + 0.12); o.frequency.exponentialRampToValueAtTime(f * 0.28, t + 0.22);
    og.gain.setValueAtTime(0.0001, t + 0.12); og.gain.exponentialRampToValueAtTime(0.16, t + 0.135); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    o.connect(og); og.connect(c.destination); o.start(t + 0.12); o.stop(t + 0.3);
  }
  function djSum() {
    var c = djCtx(); if (!c) return null;
    if (!djNoise) {
      djNoise = c.createBuffer(1, Math.floor(c.sampleRate * 0.4), c.sampleRate);
      var d = djNoise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return djNoise;
  }
  // Mňouknutí: pila přes dvě formantové propusti, tón stoupne a zase klesne („mňau“). v = výška (koťátko víc).
  function djMnau(v, kratce) {
    var c = djCtx(); if (!c) return;
    v = v || 1;
    var t = c.currentTime + 0.02, d = kratce ? 0.32 : 0.55;
    var o = c.createOscillator(); o.type = "sawtooth";
    o.frequency.setValueAtTime(380 * v, t);
    o.frequency.exponentialRampToValueAtTime(720 * v, t + d * 0.3);
    o.frequency.exponentialRampToValueAtTime(470 * v, t + d);
    var vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 7; vg.gain.value = 9 * v;
    vib.connect(vg); vg.connect(o.frequency);
    var f1 = c.createBiquadFilter(); f1.type = "bandpass"; f1.Q.value = 3;
    f1.frequency.setValueAtTime(700, t); f1.frequency.linearRampToValueAtTime(1500 * v, t + d * 0.35); f1.frequency.linearRampToValueAtTime(900, t + d);
    var f2 = c.createBiquadFilter(); f2.type = "lowpass"; f2.frequency.value = 3400;
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.05);
    g.gain.setValueAtTime(0.5, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.08);
    o.connect(f1); f1.connect(f2); f2.connect(g); g.connect(c.destination);
    o.start(t); vib.start(t); o.stop(t + d + 0.1); vib.stop(t + d + 0.1);
  }
  // Prsknutí („fuj“): krátký šum s horní propustí a rychlým nástupem.
  function djPrsk() {
    var c = djCtx(), buf = djSum(); if (!c || !buf) return;
    var t = c.currentTime + 0.01, src = c.createBufferSource(); src.buffer = buf;
    var hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2200;
    var pk = c.createBiquadFilter(); pk.type = "peaking"; pk.frequency.value = 5200; pk.gain.value = 8;
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.45, t + 0.015);
    g.gain.setValueAtTime(0.45, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    src.connect(hp); hp.connect(pk); pk.connect(g); g.connect(c.destination); src.start(t); src.stop(t + 0.4);
  }
  function djLoad(files) {
    var c = djCtx(); if (!c) return;
    (files || []).forEach(function (f) {
      if (djBuf[f]) return;
      djBuf[f] = "loading";
      fetch(f).then(function (r) { return r.arrayBuffer(); })
        .then(function (a) { return new Promise(function (ok, ko) { c.decodeAudioData(a, ok, ko); }); })
        .then(function (buf) { djBuf[f] = buf; }, function () { delete djBuf[f]; });
    });
  }
  function djBleat(files) {
    var c = djCtx(); if (!c || !files || !files.length) return;
    var ready = files.filter(function (f) { return djBuf[f] && djBuf[f] !== "loading"; });
    if (!ready.length) return;
    var k = Math.floor(Math.random() * ready.length);
    if (ready.length > 1 && k === djLast) k = (k + 1) % ready.length;
    djLast = k;
    // předchozí zamečení rychle ztlumit, ať se při rychlém klepání nepřekřikují
    if (djPrev) { try { djPrev.gain.setTargetAtTime(0, c.currentTime, 0.04); djPrev.src.stop(c.currentTime + 0.2); } catch (e) {} }
    var s = c.createBufferSource(); s.buffer = djBuf[ready[k]];
    s.playbackRate.value = 0.92 + Math.random() * 0.2;
    var g = c.createGain(); g.gain.value = 0.9;
    s.connect(g); g.connect(c.destination); s.start();
    djPrev = { src: s, gain: g.gain };
  }

  // Přehrát nahraný zvuk (už načtený přes djLoad); false = není, ať volající použije syntetický.
  function djZvuk(f, rate, vol) {
    var c = djCtx(); if (!c || !f || !djBuf[f] || djBuf[f] === "loading") return false;
    var s = c.createBufferSource(); s.buffer = djBuf[f]; s.playbackRate.value = rate || 1;
    var g = c.createGain(); g.gain.value = vol == null ? 0.9 : vol;
    s.connect(g); g.connect(c.destination); s.start();
    return true;
  }

  // onDone se zavolá po posledním podojení (ne při znovuotevření hotového stanoviště)
  function dojeni(b, hotovo, onDone) {
    var h = b.hra, need = h.klepnuti || 8, n = hotovo ? need : 0;
    var box = el("div", { class: "hra" });
    box.appendChild(el("span", { class: "kicker", text: h.kicker || "Úkol" }));
    box.appendChild(el("h3", { text: h.nadpis }));
    box.appendChild(el("p", { text: h.zadani }));
    var stage = el("div", { class: "dj-stage", html: dojeniSvg() });
    // dva velké terče: levá a pravá polovina vemene (struky jsou na prst moc malé)
    var taps = [el("button", { class: "dj-tap dj-tl", "aria-label": "Podojit levý struk" }),
                el("button", { class: "dj-tap dj-tr", "aria-label": "Podojit pravý struk" })];
    taps.forEach(function (t) { stage.appendChild(t); });
    // na konci: klepnutím na kočku jí hráč stříkne mléko (terč je o kus větší než kočka, ať se trefí prst)
    var kTaps = DJ_KOCKY.map(function (k) {
      var pz = djKockaPoz(k), m = 5;
      var b = el("button", { class: "dj-kocka-tap", type: "button", hidden: "", "aria-label": "Dát ochutnat: " + k.popis });
      b.style.left = ((pz.x0 - m - 14) / 172 * 100).toFixed(2) + "%";
      b.style.top = ((pz.y0 - m - 14) / 129 * 100).toFixed(2) + "%";
      b.style.width = ((pz.w + 2 * m) / 172 * 100).toFixed(2) + "%";
      b.style.height = ((pz.h + 2 * m) / 129 * 100).toFixed(2) + "%";
      stage.appendChild(b);
      return b;
    });
    var tip = el("span", { class: "dj-tip", text: "Klepni na žlutý struk" });
    stage.appendChild(tip);
    box.appendChild(stage);
    var dots = el("div", { class: "dj-dots", "aria-hidden": "true" });
    for (var k = 0; k < need; k++) dots.appendChild(el("i"));
    box.appendChild(dots);
    var live = el("p", { class: "dj-count", "aria-live": "polite" });
    box.appendChild(live);
    var fb = el("div", { class: "feedback ok", hidden: "", text: h.hotovo });
    box.appendChild(fb);
    var svg = stage.querySelector("svg"), mee = svg.querySelector(".dj-mee");
    // který struk je na řadě (0 levý, 1 pravý); vybírá se náhodně, takže je potřeba se dívat
    var want = Math.random() < 0.5 ? 0 : 1, lock = false, misses = 0;
    // kočky: přicházejí po 2., 4. a 6. podojení; konec = kočka ochutnala a utekla (pak teprve „hotovo“)
    var kocky = DJ_KOCKY.map(function (k) { return svg.querySelector('.dj-kocka[data-k="' + k.id + '"]'); });
    var KDY = [2, 4, 6], prislo = 0, konec = !!hotovo, finale = false, ochutnano = false, autoT = 0;
    // nahrávky koček (nepovinné): hra.kocky = { mnau: [mp3 pro každou kočku], fuj: mp3 }; bez nich syntéza
    var KZ = h.kocky || {};
    function mnau(i, kratce) { var f = (KZ.mnau || [])[i]; if (!djZvuk(f, (KZ.vyska || [])[i] || 1, 0.8)) djMnau(DJ_KOCKY[i].mnau, kratce); }
    function fuj() { if (!djZvuk(KZ.fuj, 1, 0.9)) djPrsk(); }
    var KOCKA_TEXT = ["Přiběhla kočka. Mléko cítí až na návsi.", "Další kočka. Sedá si a čeká, co kápne.", "A ještě koťátko. U vědra je plno."];

    function scaleAt(m) { return 1.25 - 0.25 * m / need; }
    function paint(msg) {
      var p = n / need;
      svg.querySelector(".dj-milk").style.transform = "translateY(" + (26 - 22 * p).toFixed(1) + "px)";
      svg.querySelector(".dj-udder").style.transform = "scale(" + scaleAt(n).toFixed(3) + ")";
      svg.querySelector(".dj-sore").style.opacity = (0.55 * (1 - p)).toFixed(2);
      svg.querySelector(".dj-pain").style.opacity = n >= need ? 0 : (1 - 0.8 * p).toFixed(2);
      svg.querySelector(".dj-hl-l").classList.toggle("on", n < need && want === 0);
      svg.querySelector(".dj-hl-r").classList.toggle("on", n < need && want === 1);
      taps[0].setAttribute("aria-label", "Podojit levý struk" + (want === 0 ? " (je na řadě)" : ""));
      taps[1].setAttribute("aria-label", "Podojit pravý struk" + (want === 1 ? " (je na řadě)" : ""));
      Array.prototype.forEach.call(dots.children, function (d, k) { d.className = k < n ? "on" : ""; });
      live.textContent = msg ? msg : n >= need ? "" : (n ? "Podojeno " + n + " z " + need + ". Teď " + (want ? "pravý" : "levý") + " struk." : "");
      if (n >= need) { box.classList.add("done"); taps.forEach(function (t) { t.disabled = true; }); if (!finale || konec) tip.hidden = true; fb.hidden = !konec; }
    }
    function squirt(left) {
      var s = svg.querySelector(left ? ".dj-l" : ".dj-r"), t = djUdderTip(scaleAt(n - 1), left), rim = djRimY() + 2;
      var d = "M" + t.x.toFixed(1) + " " + t.y.toFixed(1) + " L" + (t.x + (left ? 0.6 : -0.6)).toFixed(1) + " " + Math.max(rim, t.y + 4).toFixed(1);
      Array.prototype.forEach.call(s.querySelectorAll("path"), function (pa) { pa.setAttribute("d", d); });
      s.classList.remove("go"); void s.getBBox(); s.classList.add("go");
      var sp = svg.querySelector(".dj-splash");
      Array.prototype.forEach.call(sp.children, function (c, k) { c.setAttribute("cx", (t.x - 3 + k * 3).toFixed(1)); c.setAttribute("cy", (rim - 1 - (k % 2) * 2).toFixed(1)); });
      sp.classList.remove("go"); void sp.getBBox(); sp.classList.add("go");
    }
    function bleat() {
      mee.classList.remove("pop"); void mee.getBBox(); mee.classList.add("pop");
      djBleat(h.meceni);
    }
    // koza se ohradí: zavrtí hlavou a kopne zadní nohou, vemeno cukne (scéna se nehýbe)
    function ohradi() {
      ["dj-hlava", "dj-noha", "dj-udder"].forEach(function (c) {
        var g = svg.querySelector("." + c); g.classList.remove("cuk"); void g.getBBox(); g.classList.add("cuk");
      });
      // kočky u vědra sebou trhnou (rezavá sedí hned u kopající nohy, ta vyskočí nejvýš)
      kocky.forEach(function (g, i) {
        if (!g.classList.contains("tu")) return;
        var inn = g.querySelector(".dj-k-in"), cls = i === 0 ? "lek-vic" : "lek";
        inn.classList.remove("lek", "lek-vic"); void inn.getBBox(); inn.classList.add(cls);
      });
    }
    function bublina(i, text) {
      var k = DJ_KOCKY[i], u = djKockaPoz(k).usta, bb = svg.querySelector(".dj-k-bubl");
      // bublina nad hlavou kočky, ocáskem dolů k ní (nesmí vylézt ze scény)
      var x = Math.max(15, Math.min(131, u.x - 27)), y = u.y - 16 * k.s;
      svg.querySelector(".dj-k-bubl-poz").setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ")");
      bb.querySelector("text").textContent = text;
      bb.classList.remove("pop"); void bb.getBBox(); bb.classList.add("pop");
    }
    function prijdeKocka() {
      if (prislo === 0 && n >= KDY[0]) djLoad((KZ.mnau || []).concat(KZ.fuj ? [KZ.fuj] : []));
      while (prislo < KDY.length && n >= KDY[prislo]) {
        var i = prislo++, g = kocky[i];
        g.classList.add("tu");
        (function (i) { setTimeout(function () { if (box.isConnected) { mnau(i, true); bublina(i, "Mňau?"); } }, 700); })(i);
        paint(KOCKA_TEXT[i]);
      }
    }
    // Finále: vědro je plné, kočky čekají. Klepnutím na kočku jí hráč stříkne mléko, kočka ochutná,
    // zkřiví se („Fuj, hořké!“) a všechny utečou. Když hráč neklepne, po 9 s si rezavá lízne z vědra sama.
    function zacniFinale() {
      finale = true;
      kocky.forEach(function (g) { g.classList.add("tu", "chce"); });
      prislo = KDY.length;
      tip.textContent = "Klepni na kočku"; tip.hidden = false;
      kTaps.forEach(function (b) { b.hidden = false; });
      paint("Vědro je plné a kočky čekají. Klepni na kočku a dej jí ochutnat.");
      mnau(1);
      autoT = setTimeout(function () { if (box.isConnected) ochutnej(0, true); }, 9000);
    }
    function ochutnej(i, sama) {
      if (ochutnano) return; ochutnano = true; clearTimeout(autoT);
      kTaps.forEach(function (b) { b.hidden = true; });
      tip.hidden = true;
      var k = DJ_KOCKY[i], g = kocky[i], inn = g.querySelector(".dj-k-in"), u = djKockaPoz(k).usta;
      kocky.forEach(function (x) { x.classList.remove("chce"); });
      if (sama) {
        // rezavá to nevydrží: nakloní se k vědru a lízne si
        g.classList.add("lize");
        paint("Rezavá to nevydržela a lízla si z vědra…");
        setTimeout(function () { g.classList.add("pije"); }, 450);
      } else {
        // cák mléka ze struku přímo do kočičí pusy
        var left = i !== 0, t = djUdderTip(scaleAt(need), left);
        var mx = (t.x + u.x) / 2, my = Math.min(t.y, u.y) - 16 - Math.abs(t.x - u.x) * 0.12;
        var d = "M" + t.x.toFixed(1) + " " + t.y.toFixed(1) + " Q" + mx.toFixed(1) + " " + my.toFixed(1) + " " + u.x.toFixed(1) + " " + (u.y + 0.5).toFixed(1);
        var cak = svg.querySelector(".dj-cak");
        Array.prototype.forEach.call(cak.querySelectorAll("path"), function (pa) {
          pa.setAttribute("d", d);
          var len = pa.getTotalLength ? pa.getTotalLength() : 120;
          pa.style.strokeDasharray = len; pa.style.strokeDashoffset = len;
        });
        cak.classList.remove("go"); void cak.getBBox(); cak.classList.add("go");
        djSquirt(0.35); vibrate(20);
        g.classList.add("pije");
        paint("Cák! Rovnou do pusy.");
      }
      var cas = sama ? 1300 : 700;
      setTimeout(function () {
        if (!box.isConnected) return;
        g.classList.remove("pije", "lize"); g.classList.add("fuj");
        fuj(); vibrate([30, 40, 30]);
        bublina(i, "Fuj, hořké!");
        paint("Fuj! Ani kočky to mléko nechtějí.");
      }, cas);
      setTimeout(function () {
        if (!box.isConnected) return;
        kocky.forEach(function (x, j) { setTimeout(function () { x.classList.add("pryc"); }, j === i ? 0 : 140 + j * 90); });
      }, cas + 1500);
      setTimeout(function () {
        if (!box.isConnected) return;
        konec = true; svg.classList.add("mee");
        paint();
        if (onDone) onDone();
      }, cas + 2400);
    }
    kTaps.forEach(function (b, i) { b.addEventListener("click", function () { djCtx(); ochutnej(i, false); }); });
    function milk(side) {
      if (n >= need || lock) return;
      djLoad((h.meceni || []).concat(DJ_STRIK));
      tip.hidden = true;
      if (side !== want) {
        // vedle: koza ucukne, vědro se zhoupne a kus mléka vyšplíchne
        misses++;
        if (n > 0) n--;
        var bk = svg.querySelector(".dj-bucket"), sp = svg.querySelector(".dj-spill");
        bk.classList.remove("rock"); void bk.getBBox(); bk.classList.add("rock");
        sp.classList.remove("go"); void sp.getBBox(); sp.classList.add("go");
        vibrate([40, 40, 40]);
        ohradi(); bleat();
        lock = true; setTimeout(function () { lock = false; }, 500);
        paint(misses > 1 && n === 0 ? "Vedle! Klepej jen na struk se žlutým kroužkem." : "Vedle! Koza ucukla a kus mléka vyšplíchl.");
        return;
      }
      n++;
      squirt(side === 0); djSquirt(n / need);
      vibrate(n >= need ? [30, 60, 30, 60, 90] : 25);
      if (n >= need) bleat(); // koza zamečí jen při chybě a na konci
      // další struk: většinou ten druhý, ale občas zase stejný
      want = Math.random() < 0.65 ? 1 - side : side;
      lock = true; setTimeout(function () { lock = false; }, 220);
      paint();
      prijdeKocka();
      if (n >= need) setTimeout(function () { if (box.isConnected) zacniFinale(); }, 650);
    }
    taps.forEach(function (t, k) { t.addEventListener("click", function () { milk(k); }); });
    if (hotovo) svg.classList.add("mee");
    else djLoad((h.meceni || []).concat(DJ_STRIK));
    paint();
    return box;
  }

  function task(b, i, rec) {
    var box = el("div", { class: "task" });
    box.appendChild(el("span", { class: "kicker", text: "Úkol v terénu" }));
    // úvod k úkolu patří přímo k otázce, proto je ve stejném rámečku
    if (b.predOtazkou) box.appendChild(el("p", { class: "task-lead", text: b.predOtazkou }));
    box.appendChild(el("h3", { text: b.otazka }));
    box.appendChild(el("div", { class: "tts-row" }, [ttsButton("▶ Přečíst otázku a možnosti", function () { return questionSegs(b); }, false, { gap: 0.7 })]));
    var opts = el("div", { class: "options" });
    var fb = el("div", { class: "feedback", hidden: "" });
    var tools = el("div", { class: "task-tools" });
    var hint = el("div", { class: "hint", hidden: "", text: "Nápověda: " + b.napoveda });
    var next = el("div");
    var solved = !!rec, hintUsed = false, wrong = 0;

    function finish(choice, revealed) {
      solved = true;
      Array.prototype.forEach.call(opts.children, function (o, k) {
        o.disabled = true;
        if (b.answer === null ? k === choice : k === b.answer) o.classList.add("right");
      });
      tools.hidden = true;
      var lb = $("#stop .lyrics-btn"); if (lb) lb.hidden = false;
      fb.hidden = false;
      if (b.answer === null) { fb.className = "feedback info"; fb.textContent = "Zapsáno! Tuhle odpověď zatím ověřujeme v terénu, takže ti ji uznáváme. Zapiš si, co na místě opravdu vidíš."; }
      else if (revealed) { fb.className = "feedback info"; fb.textContent = "Správně je " + LETTERS[b.answer] + ") " + lines(b.moznosti[b.answer]).replace(/\.$/, "") + ". Nevadí, kronika se dopisuje i tak."; }
      else { fb.className = "feedback ok"; fb.textContent = "Přesně tak! Kapitola se zapisuje do kroniky."; }
      if (!rec) markDone(b, { ok: !revealed, choice: choice, revealed: !!revealed, hint: hintUsed, wrong: wrong });
      next.innerHTML = ""; next.appendChild(nextButton(b, i, true));
      vibrate(80);
    }

    b.moznosti.forEach(function (m, k) {
      // možnost jako sloka (pole řádků) se vypíše po řádcích
      var o = el("button", { class: "opt" + (Array.isArray(m) ? " verse" : "") }, [el("span", { class: "letter", text: LETTERS[k] }), el("span", { html: [].concat(m).map(esc).join("<br>") })]);
      o.addEventListener("click", function () {
        if (solved) return;
        if (b.answer === null || k === b.answer) return finish(k, false);
        o.classList.add("wrong"); o.disabled = true; wrong++;
        fb.hidden = false; fb.className = "feedback no"; fb.textContent = "Tohle nesedí. Zkus to znovu, nebo si vezmi nápovědu.";
        vibrate(40);
      });
      opts.appendChild(o);
    });
    tools.appendChild(el("button", { class: "btn btn-small", text: "Nápověda", onclick: function () { hint.hidden = false; hintUsed = true; } }));
    tools.appendChild(el("button", { class: "btn btn-small btn-ghost", text: "Prozradit odpověď", onclick: function () { finish(b.answer === null ? -1 : b.answer, true); } }));
    box.appendChild(opts); box.appendChild(hint); box.appendChild(fb); box.appendChild(tools); box.appendChild(next);

    if (rec) { // znovu otevřené hotové stanoviště
      Array.prototype.forEach.call(opts.children, function (o, k) {
        o.disabled = true;
        if ((b.answer === null ? rec.choice : b.answer) === k) o.classList.add("right");
      });
      tools.hidden = true;
      fb.hidden = false; fb.className = "feedback ok"; fb.textContent = "Tuhle kapitolu už máš v kronice.";
      next.appendChild(nextButton(b, i, true));
    }
    return box;
  }

  // Pěší vzdálenost mezi stanovišti i a j: po kreslené trase (MAPA.trasa[i] vede z bodu i do i+1),
  // jinak vzdušnou čarou.
  function pesky(i, j) {
    var g = j === i + 1 && MAPA && MAPA.trasa && MAPA.trasa[i];
    if (!g) return distance(OBEC.body[i].pozice, OBEC.body[j].pozice);
    var m = 0, la = 0, ln = 0, prev = null;
    for (var k = 0; k < g.length; k += 2) { la += g[k]; ln += g[k + 1]; var pt = [la / 1e5, ln / 1e5]; if (prev) m += distance(prev, pt); prev = pt; }
    return m;
  }
  function asi(m) {
    if (m >= 1000) return "asi " + (Math.round(m / 100) / 10).toString().replace(".", ",") + " km";
    return "asi " + (m < 100 ? Math.max(10, Math.round(m / 10) * 10) : Math.round(m / 50) * 50) + " m";
  }
  function nextButton(b, i, done) {
    // kam se jde: číslo, název a pěší vzdálenost dalšího nesplněného stanoviště
    var dal = current(), j = dal ? OBEC.body.indexOf(dal) : -1;
    var kam = dal && j !== i ? el("small", { text: dal.id + " · " + dal.nazev + " · " + asi(pesky(i, j)) }) : null;
    var nad = done ? (dal ? "Na další stanoviště" : "Závěrečná stránka") : "Pokračovat na další stanoviště";
    return el("button", {
      class: "btn btn-primary btn-block" + (kam ? " btn-kam" : ""),
      "aria-label": kam ? nad + ": " + kam.textContent : nad,
      onclick: function () {
        if (!state.done[b.id]) markDone(b, { ok: true });
        closeSheet("stop");
        if (!current()) openFinale();
        else { toast("Další zastávka: " + current().nazev); if (map) map.panTo(current().pozice); }
      }
    }, [el("span", { text: nad }), kam]);
  }

  function markDone(b, rec) {
    var nova = !state.done[b.id];
    rec.at = Date.now();
    state.done[b.id] = rec;
    var nextIdx = OBEC.body.findIndex(function (x) { return !state.done[x.id]; });
    state.idx = nextIdx === -1 ? OBEC.body.length : nextIdx;
    if (nextIdx === -1) state.finished = true;
    save(); refreshPins(); renderHome();
    if (nova) K.bouchni(b);
    if (nova) stat("stanoviste", { stanoviste: b.id, poradi: doneCount(), napoveda: !!rec.hint, prozrazeno: !!rec.revealed, chyby: rec.wrong || 0, minut: minutesPlayed() });
    if (nova && state.finished) stat("konec", { minut: minutesPlayed(), bezNapovedy: Object.keys(state.done).filter(function (k) { return state.done[k].ok; }).length, stanovist: OBEC.body.length });
  }

  // ---------- anonymní statistiky (js/odesilani.js; bez něj se nic neodesílá) ----------
  var SEND = IN_ARTIFACT ? null : window.PD_SEND || null;
  function stat(nazev, data) { if (SEND) SEND.udalost(OBEC.id, nazev, data); }
  function minutesPlayed() { return state.startedAt ? Math.max(0, Math.round((Date.now() - state.startedAt) / 60000)) : null; }
  function startRun() {
    if (state.startedAt || state.finished || doneCount()) return;
    state.startedAt = Date.now(); save();
    stat("start", {});
  }

  // ---------- kronika ----------
  var ICO_ZNOVU = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>';
  var ICO_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#16130f"/><path d="M7 12l3.5 3.5L17 9" fill="none" stroke="#eeb33b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICO_LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  function openChronicle() {
    var sheet = $("#chronicle"); sheet.innerHTML = ""; sheet.hidden = false; sheet.scrollTop = 0;
    sheet.appendChild(sheetHead("Kronika obce", function () { closeSheet("chronicle"); }));
    var body = el("div", { class: "sheet-body chronicle" });
    var nxt = current();
    body.appendChild(el("h2", { class: "obec-title", text: OBEC.nazev }));
    var pl = el("div", { class: "progress-line", "aria-hidden": "true" });
    OBEC.body.forEach(function (b) { pl.appendChild(el("i", { class: state.done[b.id] ? "on" : nxt && b.id === nxt.id ? "next" : "" })); });
    body.appendChild(pl);
    body.appendChild(el("p", { class: "ch-meta", text: "Dopsáno " + doneCount() + " z " + OBEC.body.length + " kapitol" }));
    body.appendChild(K.razitkaRada());
    var kozy = K.kozyRadek(); if (kozy) body.appendChild(kozy);
    var all = [], ttsSlot = el("div", { class: "tts-row" });
    body.appendChild(ttsSlot);
    var locked = el("div", { class: "ch-locked" });
    OBEC.body.forEach(function (b, i) {
      if (state.done[b.id]) {
        var h = el("h3", {}, [el("span", { text: b.id + " · " + b.nazev })]);
        if (b.razitko) h.appendChild(K.razitko(b, "ch-razitko"));
        else h.insertAdjacentHTML("beforeend", ICO_CHECK);
        var card = el("section", { class: "ch-card done" }, [h]);
        // odměna: kresba stanoviště „vlepená“ do kroniky jako fotka s popiskem
        if (b.ilustrace && b.ilustrace.obrazek) {
          var fotky = el("div", { class: "ch-fotky" });
          var pol = K.kresba(b, false, "ch-foto");
          if (b.ilustrace.popis) pol.appendChild(el("figcaption", { text: b.ilustrace.popis }));
          fotky.appendChild(pol);
          card.appendChild(fotky);
        }
        // dobová listina ze spisu (js/listiny.js)
        if (b.listina && window.PDL) [].concat(b.listina).forEach(function (l) { card.appendChild(window.PDL.nahled(l)); });
        b.text.forEach(function (t) { card.appendChild(el("p", { text: t })); });
        if (b.id !== 4) all = all.concat(b.text);
        body.appendChild(card);
      } else if (nxt && b.id === nxt.id) {
        body.appendChild(el("section", { class: "ch-card next" }, [
          el("div", {}, [el("small", { text: "Na řadě · odkryješ na místě" }), el("h3", { text: b.id + " · " + b.nazev })]),
          el("button", { class: "btn btn-small", text: "Na mapě", onclick: function () {
            closeSheet("chronicle"); if ($("#play").hidden) show("play"); if (map) map.panTo(b.pozice);
          } })
        ]));
      } else {
        var row = el("div", {}, [el("span", { text: b.id + " · " + b.nazev })]);
        row.insertAdjacentHTML("afterbegin", ICO_LOCK);
        locked.appendChild(row);
      }
    });
    if (locked.children.length) body.appendChild(locked);
    if (all.length) ttsSlot.appendChild(ttsButton("▶ Přečíst kroniku nahlas", function () { return all; }));
    else ttsSlot.remove();
    sheet.appendChild(body);
  }

  // formulář „Navrhněte další obec“: na konci okruhu i rovnou z úvodu
  var nvSeq = 0;
  function navrhForm(onSent) {
    var p = "nv" + (++nvSeq) + "-";
    var form = el("form", { class: "form" });
    form.innerHTML = '<label for="'+p+'obec">Obec</label><input id="'+p+'obec" name="obec" required placeholder="např. Horní Dolní">' +
      '<label for="'+p+'drb">Co se tam šušká?</label><textarea id="'+p+'drb" name="drb" placeholder="Historka, kterou znáte z hospody nebo přes plot"></textarea>' +
      '<label class="check" for="'+p+'pomoc"><input id="'+p+'pomoc" name="pomoc" type="checkbox"><span><b>Chci pomoct se sestavením příběhu</b><small>Znáte pamětníky, kroniku nebo místní historky? Rádi vás zapojíme.</small></span></label>' +
      '<label for="'+p+'mail" data-mail-lbl>E-mail (nepovinný)</label><input id="'+p+'mail" name="mail" type="email" placeholder="ozveme se, až okruh vznikne">' +
      '<button class="btn btn-primary" type="submit">Odeslat návrh</button>' +
      '<p class="draft-note">' + (SEND ? "Návrh dorazí k autorům hry. Bez signálu počká v telefonu a odešle se sám, jakmile budete online. E-mail použijeme jen k tomu, abychom se ozvali." : "V ukázce se návrh uloží jen v tomto prohlížeči.") + '</p>';
    // kdo chce pomoct s příběhem, musí nechat kontakt
    var pomoc = form.querySelector("[name=pomoc]"), mail = form.querySelector("[name=mail]");
    pomoc.addEventListener("change", function () {
      mail.required = pomoc.checked;
      form.querySelector("[data-mail-lbl]").textContent = pomoc.checked ? "E-mail (abychom se mohli ozvat)" : "E-mail (nepovinný)";
      mail.placeholder = pomoc.checked ? "napište nám kontakt" : "ozveme se, až okruh vznikne";
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var drb = form.querySelector("[name=drb]").value;
      // server bere jen text, takže zájem o spolupráci jde na začátek zprávy
      if (pomoc.checked) drb = "✋ CHCE POMOCT S PŘÍBĚHEM. " + drb;
      var nv = { obec: form.querySelector("[name=obec]").value, drb: drb, pomoc: pomoc.checked, mail: mail.value, at: Date.now() };
      state.navrhy.push(nv); save(); form.reset(); pomoc.dispatchEvent(new Event("change"));
      if (SEND) { SEND.navrh(OBEC.id, nv); toast(navigator.onLine === false ? "Návrh počká v telefonu a odešle se, až chytíte signál. Díky!" : "Návrh odeslaný. Díky!"); }
      else toast("Návrh uložený. Díky!");
      if (onSent) onSent();
    });
    return form;
  }
  function openNavrh() {
    var sheet = $("#navrh"); sheet.innerHTML = ""; sheet.hidden = false; sheet.scrollTop = 0;
    sheet.appendChild(sheetHead("Navrhněte další obec", function () { closeSheet("navrh"); }));
    var body = el("div", { class: "sheet-body" });
    body.appendChild(el("p", { text: "Víte o obci, kde se drbe? Napište nám, kde to je a co se tam šušká. Ze zajímavých tipů uděláme další okruh. A jestli chcete s příběhem pomoct, budeme moc rádi." }));
    body.appendChild(navrhForm(function () { closeSheet("navrh"); }));
    sheet.appendChild(body);
  }

  // ---------- finále ----------
  function openFinale() {
    var sheet = $("#finale"); sheet.innerHTML = ""; sheet.hidden = false; sheet.scrollTop = 0;
    sheet.appendChild(sheetHead("Konec okruhu", function () { closeSheet("finale"); }));
    var body = el("div", { class: "sheet-body" });
    body.appendChild(el("div", { class: "finale-hero" }, [
      el("h2", { text: "Kronika je dopsaná" }),
      el("p", { text: "Prošli jste celý okruh " + OBEC.nazev + " a splnili všech " + OBEC.body.length + " úkolů. Teď už víte, proč jsou od roku 1960 obě obce jednou." })
    ]));
    body.appendChild(K.pohledniceSekce());
    body.appendChild(el("button", { class: "btn btn-block", text: "Přečíst celou kroniku", onclick: function () { closeSheet("finale"); openChronicle(); } }));

    body.appendChild(el("h3", { text: "Jak se vám okruh líbil?" }));
    var stars = el("div", { class: "stars", role: "group", "aria-label": "Hodnocení" });
    for (var s = 1; s <= 5; s++) (function (n) {
      stars.appendChild(el("button", { class: n <= state.rating ? "on" : "", "aria-label": n + " z 5", text: "★", onclick: function () {
        state.rating = n; save();
        Array.prototype.forEach.call(stars.children, function (c, k) { c.className = k < n ? "on" : ""; });
        if (SEND) SEND.hodnoceni(OBEC.id, n);
        toast("Díky za hodnocení!");
      } }));
    })(s);
    body.appendChild(stars);

    body.appendChild(el("h3", { text: "Navrhněte další obec" }));
    body.appendChild(navrhForm());
    body.appendChild(el("button", { class: "btn btn-ghost", text: "Zpět na úvod", onclick: function () { closeSheet("finale"); show("home"); renderHome(); } }));
    sheet.appendChild(body);
  }

  // ---------- nastavení ----------
  function sw(id, checked, onChange) {
    var w = el("label", { class: "switch" });
    var inp = el("input", { type: "checkbox", id: id }); inp.checked = checked;
    inp.addEventListener("change", function () { onChange(inp.checked); });
    w.appendChild(inp); w.appendChild(el("span")); return w;
  }
  function renderCoords() {
    var pre = $("#coords-out"); if (!pre) return;
    pre.textContent = JSON.stringify(OBEC.body.map(function (b) { return { id: b.id, nazev: b.nazev, pozice: b.pozice }; }), null, 1);
  }
  // ---------- nastavení předčítání ----------
  var SAMPLE = "V obecní kronice Račic dnes nalistujeme paměti z léta roku 1958.";
  function voiceSettings() {
    var sel = el("select", { id: "set-voice", class: "select" });
    sel.addEventListener("change", function () { state.voice = sel.value; save(); stopSpeak(); renderVoiceNote(); });
    var rate = el("input", { type: "range", id: "set-rate", min: "0.7", max: "1.3", step: "0.05", value: String(state.rate) });
    var rateOut = el("span", { class: "rate-out", text: fmtRate(state.rate) });
    rate.addEventListener("input", function () { state.rate = parseFloat(rate.value) || 1; rateOut.textContent = fmtRate(state.rate); save(); });
    var test = el("button", { class: "btn btn-small", "data-label": "▶ Vyzkoušet", text: "▶ Vyzkoušet" });
    test.addEventListener("click", function () {
      var first = OBEC.body[0].text[0];
      speak(recordingsFor([first]) && (state.voice === REC || state.voice === "") ? [first] : [SAMPLE], test);
    });
    var box = el("div", { class: "setting setting-col" }, [
      el("div", {}, [el("strong", { text: "Hlas předčítání" }), el("p", { id: "voice-note" })]),
      el("label", { class: "field" }, [el("span", { text: "Hlas" }), sel]),
      el("label", { class: "field" }, [el("span", {}, ["Rychlost ", rateOut]), rate]),
      el("div", { class: "task-tools" }, [test])
    ]);
    setTimeout(function () { renderVoiceSelect(); }, 0);
    return box;
  }
  function fmtRate(r) { return Math.abs(r - 1) < 0.01 ? "normální" : (r < 1 ? "pomalejší" : "rychlejší") + " (" + r.toFixed(2).replace(".", ",") + "×)"; }
  function renderVoiceSelect() {
    var sel = $("#set-voice"); if (!sel) return;
    sel.innerHTML = "";
    sel.appendChild(el("option", { value: "", text: "Automaticky (nejpřirozenější dostupný)" }));
    if (hasRecordings()) sel.appendChild(el("option", { value: REC, text: "Namluvený vypravěč (stejný na všech telefonech)" }));
    csVoices().slice().sort(function (a, b) { return voiceScore(b) - voiceScore(a); }).forEach(function (v) {
      sel.appendChild(el("option", { value: v.voiceURI, text: v.name.replace(/^Microsoft |^Google /, "") + (v.localService ? "" : " · online") }));
    });
    sel.value = state.voice;
    if (sel.value !== state.voice) sel.value = "";
    renderVoiceNote();
  }
  function renderVoiceNote() {
    var p = $("#voice-note"); if (!p) return;
    var useRec = hasRecordings() && (state.voice === REC || state.voice === "");
    var v = chosenVoice();
    if (useRec) p.textContent = "Příběhy čte namluvený vypravěč, funguje i bez signálu. Kde nahrávka chybí, přečte ji hlas telefonu.";
    else if (!v) p.textContent = "Telefon nemá žádný český hlas. Přidej ho v nastavení telefonu: Android → Převod textu na řeč, iPhone → Zpřístupnění → Předčítaný obsah → Hlasy → Čeština.";
    else p.textContent = "Teď čte: " + v.name + ". " + (/iphone|ipad|mac/i.test(navigator.userAgent) ? "Na iPhonu zní nejlépe vylepšená Zuzana: Nastavení → Zpřístupnění → Předčítaný obsah → Hlasy → Čeština." : "Hlas vybírá telefon, jiné telefony mohou znít jinak.");
  }

  function openSettings() {
    var sheet = $("#settings"); sheet.innerHTML = ""; sheet.hidden = false;
    sheet.appendChild(sheetHead("Nastavení", function () { closeSheet("settings"); }));
    var body = el("div", { class: "sheet-body" });
    if (canSpeak()) body.appendChild(voiceSettings());
    if (canDownload()) {
      var st = state.stazeno ? "Staženo " + new Date(state.stazeno.t).toLocaleDateString("cs-CZ") + ". Kreslená mapa, příběhy, kresby a nahrávky fungují i bez signálu." :
        "Před cestou na Wi-Fi stáhni celý okruh: příběhy, kresby, nahrávky a okolí trasy na skutečné mapě. Kreslená mapa je v telefonu vždycky.";
      var db = el("button", { class: "btn btn-small btn-stahnout", "data-stahnout": "" }, [el("span", { class: "lbl", text: "Stáhnout na cestu" })]);
      db.addEventListener("click", function () { downloadTrip(db); });
      body.appendChild(el("div", { class: "setting setting-col" }, [el("div", {}, [el("strong", { text: "Na cestu bez signálu" }), el("p", { text: st })]), db]));
      setDlButtons();
    }
    body.appendChild(el("div", { class: "setting" }, [
      el("div", {}, [el("strong", { text: "Simulace polohy" }), el("p", { text: IN_ARTIFACT ? "V této ukázce je zapnutá vždy, protože stránka nemá přístup k GPS." : "Pro zkoušení doma. Poloha se nastaví klepnutím do mapy nebo tlačítkem „Krok k cíli“." })]),
      sw("set-sim", state.sim, function (v) {
        if (IN_ARTIFACT && !v) { $("#set-sim").checked = true; toast("V ukázce GPS nejde. Vyzkoušej nainstalovanou verzi."); return; }
        state.sim = v; save(); pos = null; startGeo(); update();
      })
    ]));
    body.appendChild(el("div", { class: "setting" }, [
      el("div", {}, [el("strong", { text: "Režim úprav bodů" }), el("p", { text: "Pro autory trasy. Značky na mapě jdou přetáhnout na správné místo. Souřadnice si pak zkopírujte níže." })]),
      sw("set-edit", state.edit, function (v) { state.edit = v; save(); refreshPins(); if (v) { closeSheet("settings"); show("play"); toast("Přetáhni značky na správná místa"); } })
    ]));
    body.appendChild(el("div", { class: "setting" }, [
      el("div", {}, [el("strong", { text: "Testovací režim" }), el("p", { text: "Pro ladění. Pod mapou přibudou čísla stanovišť a klepnutím na číslo nebo na značku v mapě se stanoviště hned otevře, bez chůze. U každého úkolu je tlačítko Přeskočit úkol." })]),
      sw("set-test", state.test, function (v) { state.test = v; save(); renderTest(); toast(v ? "Testovací režim zapnutý" : "Testovací režim vypnutý"); })
    ]));
    var pre = el("pre", { class: "coords", id: "coords-out" });
    body.appendChild(el("h3", { text: "Souřadnice stanovišť" }));
    body.appendChild(el("p", { class: "draft-note", text: "Body 1–4, 7 a 8 jsou zatím umístěné odhadem. Přesné jsou jen stadion a sochy." }));
    body.appendChild(pre);
    body.appendChild(el("button", { class: "btn btn-small", text: "Zkopírovat souřadnice", onclick: function () {
      var txt = pre.textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast("Zkopírováno"); }, selectPre);
      else selectPre();
      function selectPre() { var r = document.createRange(); r.selectNodeContents(pre); var s = getSelection(); s.removeAllRanges(); s.addRange(r); toast("Označeno, zkopíruj ručně"); }
    } }));
    var confirmBox = el("div", { hidden: "" }, [
      el("p", { text: "Opravdu smazat postup? Kronika se zase zamkne a smažou se i vaše fotky v ní." }),
      el("div", { class: "task-tools" }, [
        el("button", { class: "btn btn-small", text: "Ano, smazat", onclick: resetProgress }),
        el("button", { class: "btn btn-small btn-ghost", text: "Nechat být", onclick: function () { confirmBox.hidden = true; } })
      ])
    ]);
    if (SEND) body.appendChild(el("div", { class: "setting" }, [
      el("div", {}, [el("strong", { text: "Anonymní statistiky" }), el("p", { text: "Pomáhají nám zjistit, kde se hráči zasekávají a kolik jich dojde do konce. Posíláme jen, které stanoviště je hotové, jestli padla nápověda a kolik minut hra trvá. Žádné jméno, poloha ani identifikátor telefonu, žádné cookies." })]),
      sw("set-stats", SEND.statistiky(), function (v) { SEND.statistiky(v); toast(v ? "Statistiky zapnuté, díky!" : "Statistiky vypnuté"); })
    ]));
    body.appendChild(el("h3", { text: "Postup" }));
    body.appendChild(el("button", { class: "btn btn-small", text: "Smazat postup v tomto telefonu", onclick: function () { confirmBox.hidden = false; } }));
    body.appendChild(confirmBox);
    body.appendChild(el("p", { class: "draft-note", text: "Prototyp 0.1 · mapová data © přispěvatelé OpenStreetMap (ODbL), kreslená mapa je z nich odvozená" }));
    sheet.appendChild(body);
    renderCoords();
  }
  function resetProgress() {
    state.idx = 0; state.done = {}; state.finished = false; state.startedAt = 0; lastAuto = -1; K.smazat(); save();
    refreshPins(); renderHome(); closeSheet("settings"); pos = null; if (!$("#play").hidden) startGeo();
    toast(state.edit ? "Postup smazán. Pozor, Režim úprav bodů je pořád zapnutý." : "Postup smazán");
  }

  // ---------- události ----------
  $("#btn-start").addEventListener("click", function () { startRun(); show("play"); if (state.finished) openChronicle(); });
  $("#btn-reset").addEventListener("click", function () { $("#reset-confirm").hidden = false; $("#reset-yes").focus(); });
  $("#reset-yes").addEventListener("click", resetProgress);
  $("#reset-no").addEventListener("click", function () { $("#reset-confirm").hidden = true; });
  $("#edit-bar").addEventListener("click", function () {
    state.edit = false; save(); refreshPins();
    var s = $("#set-edit"); if (s) s.checked = false;
    toast("Režim úprav vypnutý, značky jdou zase otevírat");
  });
  $("#btn-settings-home").addEventListener("click", openSettings);
  $("#btn-navrh-home").addEventListener("click", openNavrh);
  $("#btn-home").addEventListener("click", function () { show("home"); renderHome(); });
  $("#btn-chronicle").addEventListener("click", openChronicle);
  $("#btn-settings").addEventListener("click", openSettings);
  $("#btn-mapfull").addEventListener("click", function () { setMapFull(!state.mapFull); });
  $("#compass").addEventListener("click", function () { if (heading === null) startCompass(true); else toast("Šipka ukazuje podle kompasu telefonu. Drž ho naplocho, daleko od magnetů."); });
  document.querySelectorAll("[data-stahnout]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (state.stazeno && !dl) toast("Trasa už je v telefonu. Stahuji znovu, ať je všechno čerstvé.");
      downloadTrip(b);
    });
  });
  $("#btn-open").addEventListener("click", function () { if (current()) openStop(state.idx); else openFinale(); });
  $("#btn-here").addEventListener("click", function () { if (current()) { lastAuto = state.idx; openStop(state.idx); } });
  $("#sim-step").addEventListener("click", function () {
    var b = current(); if (!b || !pos) return;
    var d = distance(pos.ll, b.pozice), f = Math.min(1, 25 / Math.max(d, 1));
    setSim([pos.ll[0] + (b.pozice[0] - pos.ll[0]) * f, pos.ll[1] + (b.pozice[1] - pos.ll[1]) * f]);
  });
  $("#sim-jump").addEventListener("click", function () {
    var b = current(); if (!b) return;
    setSim([b.pozice[0] + 0.00008, b.pozice[1] + 0.00005]);
  });
  // Pro testy: window.PD.setSim([lat,lng])
  window.PD = { setSim: setSim, state: state, obec: OBEC };

  renderHome();
  refreshPins();
  setDlButtons();
})();
