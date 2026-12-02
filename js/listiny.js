/* Dobové listiny v kronice: vymyšlené „úřední papíry“ z roku 1958, které se odemknou s kapitolou.
 * Listina je v datech obce jako text (data/<obec>-kronika.js → body[].listina), tady se jen vykreslí
 * HTML a CSS (css/app.css → .listina). Podpisy jsou schválně nečitelné klikyháky, žádná jména.
 *
 * listina: {
 *   nazev:     krátký název do kroniky („Protokol okresního hygienika“),
 *   hlavicka:  [úřad, NADPIS, podnadpis],
 *   cj, datum: řádek s číslem jednacím a místem a datem,
 *   odstavce:  [{ nadpis, text } | { nadpis, body: [..] }]; v textu ~~přeškrtnuto~~ a _kurzíva_,
 *   podpisy:   popisky pod podpisy (podpis sám je klikyhák),
 *   razitko:   řádky kulatého razítka,
 *   skvrny:    [[x %, y %, šířka %, výška %], …] mastné skvrny,
 *   kopyto:    true = otisk kozího kopyta v rohu,
 *   obdelnik:  text hranatého razítka (vyřizovací razítko úřadu),
 *   krouzky:   [[x %, y %, průměr %], …] mokré kroužky od půllitru,
 *   ohorely:   true = ohořelý pravý horní roh,
 *   barva:     [[x %, y %, průměr %], …] kapky žluté fasádní barvy (stékají dolů),
 *   adresat:   [řádky] adresát dopisu (vlevo pod hlavičkou),
 *   vec:       řádek „Věc:“ úředního dopisu,
 *   pomackany: true = papír pomačkaný a zase narovnaný (přehyby)
 * V textu ##takhle## = začerněno fixou (text je pod černým pruhem, nečitelný).
 * l.formular: předtištěný tiskopis, pole (ruka) a nákres jsou očíslované kolonky v rámečcích; l.tiskopis: tiráž tiskárny dole.
 * Odstavec { nadpis, nakres: "<svg …>" } vloží nákres kreslený propiskou (SVG z dat obce, ne od uživatele).
 * Odstavec může mít místo text/body i ruka: text vyplněný rukou do tiskopisu (inkoust, ~~škrt~~ funguje taky),
 * a uredni: true = poznámka úředníka (fialová tužka). Odstavec { tabulka: [[záhlaví…], [buňky…], …] } vykreslí
 * strojopisnou tabulku položek; buňka může mít ~~škrt~~ i _kurzívu_.
 * }
 *
 * Kniha, ve které se listuje (typ: "kniha"):
 * { typ: "kniha", nazev, pozn: věta pod knihou, desky: [řádky na deskách], stranky: [
 *     { titul: [řádky titulního listu], ruka: věnování perem },
 *     { zahlavi, strana, kapitola, verse: [{ c: číslo verše, text, podtrh: část textu podtržená tužkou }],
 *       poznamka: tužkou na okraji, ohorely: true = ohořelý roh, vlozka: "hluchavka" (usušená kytka mezi stránkami) } ] }
 */
(function () {
  "use strict";

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function md(s) { return esc(s).replace(/~~(.+?)~~/g, "<s>$1</s>").replace(/_(.+?)_/g, "<i>$1</i>").replace(/##(.+?)##/g, '<span class="ls-cerne" aria-label="začerněno">$1</span>'); }

  // nečitelné podpisy (klikyháky tužkou), střídají se
  var PODPIS = [
    "M4 30 C10 6 16 6 14 24 C13 34 22 10 28 12 C34 14 26 30 34 26 C42 22 44 8 50 14 C56 20 50 30 60 22 C66 17 72 18 80 16 M20 34 C40 30 60 31 86 28",
    "M6 26 C8 10 20 4 22 18 C24 30 12 34 18 22 C24 10 34 8 36 20 C38 30 44 14 52 18 C58 21 56 28 64 22 C70 17 76 8 78 20 C79 28 86 24 92 20 M30 33 C50 29 70 30 90 27"
  ];
  var KOPYTO = '<svg class="ls-kopyto" viewBox="0 0 26 24" aria-hidden="true"><path d="M4 22 C2 12 6 3 11 3 C13 3 13 8 12 22Z M15 22 C14 8 14 3 16 3 C21 3 25 12 22 22Z"/></svg>';

  // usušená hluchavka vložená mezi stránky
  var HLUCHAVKA = '<svg class="kn-vlozka" viewBox="0 0 60 120" aria-label="usušená kytka"><g fill="none" stroke="#6f6a3e" stroke-width="1.6" stroke-linecap="round">' +
    '<path d="M31 118 C30 90 29 60 30 22"/><path d="M30 92 C20 88 12 92 8 100 C18 102 26 98 30 92Z M30 92 C40 86 48 90 52 98 C42 101 34 98 30 92Z" fill="#a7a46a" fill-opacity=".55"/>' +
    '<path d="M30 62 C21 58 14 62 11 69 C20 71 27 68 30 62Z M30 62 C39 57 46 61 49 68 C40 70 33 67 30 62Z" fill="#a7a46a" fill-opacity=".55"/></g>' +
    '<g fill="#e9e2cf" stroke="#9c8f72" stroke-width="1"><path d="M30 24 C25 14 26 6 31 4 C35 6 36 14 30 24Z"/><path d="M30 40 C22 36 19 28 22 24 C27 25 30 32 30 40Z"/>' +
    '<path d="M30 40 C38 36 41 28 38 24 C33 25 30 32 30 40Z"/><path d="M30 54 C23 51 20 45 22 41 C27 42 30 47 30 54Z"/><path d="M30 54 C37 51 40 45 38 41 C33 42 30 47 30 54Z"/></g></svg>';

  function stranka(st) {
    var html = "";
    if (st.titul) {
      html += '<div class="kn-titul">' + st.titul.map(function (t, k) { return k ? "<span" + (k > 2 ? ' class="kn-tiraz"' : "") + ">" + esc(t) + "</span>" : "<b>" + esc(t) + "</b>"; }).join("") + "</div>";
      if (st.ruka) html += '<p class="kn-venovani">' + md(st.ruka) + "</p>";
      return html;
    }
    html += '<div class="kn-zahlavi"><span>' + esc(st.zahlavi || "") + "</span><span>" + esc(st.strana || "") + "</span></div>";
    if (st.kapitola) html += '<h4 class="kn-kap">' + esc(st.kapitola) + "</h4>";
    (st.verse || []).forEach(function (v) {
      var t = esc(v.text);
      if (v.podtrh) t = t.replace(esc(v.podtrh), '<u class="kn-podtrh">' + esc(v.podtrh) + "</u>");
      html += '<p class="kn-vers"><sup>' + esc(v.c) + "</sup>" + t + "</p>";
    });
    if (st.poznamka) html += '<p class="kn-pozn">' + md(st.poznamka) + "</p>";
    if (st.vlozka === "hluchavka") html += HLUCHAVKA;
    if (st.ohorely) html += '<i class="kn-ohorely" aria-hidden="true"></i>';
    return html;
  }

  // kniha: stránky na sobě, otočené se překlopí doleva (rotateY); listuje se šipkami, švihem i klávesami
  function desky(l) {
    return '<div class="kn-ram">' + (l.desky || []).map(function (t) { return "<b>" + esc(t) + "</b>"; }).join("") + '<i class="kn-kriz"></i></div>';
  }
  function kniha(l, jenDesky) {
    var d = document.createElement("article");
    if (jenDesky) { d.className = "listina-kniha kn-jen-desky"; d.innerHTML = '<div class="kn-blok"><section class="kn-list kn-desky">' + desky(l) + "</section></div>"; return d; }
    d.className = "listina-kniha";
    d.setAttribute("aria-label", l.nazev || "Kniha");
    var listy = [{ desky: l.desky || [] }].concat(l.stranky || []);
    var blok = document.createElement("div"); blok.className = "kn-blok";
    var el = listy.map(function (st, k) {
      var x = document.createElement("section");
      x.className = "kn-list" + (st.desky ? " kn-desky" : "") + (st.verse && st.verse.length > 6 ? " kn-husto" : "");
      x.style.zIndex = listy.length - k;
      x.innerHTML = st.desky ? desky(l) : stranka(st);
      blok.appendChild(x); return x;
    });
    d.appendChild(blok);
    var nav = document.createElement("div"); nav.className = "kn-nav";
    nav.innerHTML = '<button type="button" class="btn btn-small kn-zpet" aria-label="Předchozí stránka">‹</button><span class="kn-pocet" aria-live="polite"></span><button type="button" class="btn btn-small btn-primary kn-dal" aria-label="Další stránka">›</button>';
    d.appendChild(nav);
    var i = 0, zpet = nav.querySelector(".kn-zpet"), dal = nav.querySelector(".kn-dal"), pocet = nav.querySelector(".kn-pocet");
    function ukaz() {
      el.forEach(function (x, k) { x.classList.toggle("kn-otocen", k < i); x.setAttribute("aria-hidden", k === i ? "false" : "true"); });
      zpet.disabled = i === 0; dal.disabled = i === el.length - 1;
      pocet.textContent = i === 0 ? "Otevři knihu" : i + " / " + (el.length - 1);
      d.classList.toggle("kn-otevrena", i > 0);
    }
    function jdi(n) { n = Math.max(0, Math.min(el.length - 1, n)); if (n !== i) { i = n; ukaz(); } }
    zpet.addEventListener("click", function () { jdi(i - 1); });
    dal.addEventListener("click", function () { jdi(i + 1); });
    blok.addEventListener("click", function (e) { var r = blok.getBoundingClientRect(); jdi(e.clientX - r.left < r.width * 0.3 ? i - 1 : i + 1); });
    var x0 = null;
    blok.addEventListener("pointerdown", function (e) { x0 = e.clientX; });
    blok.addEventListener("pointerup", function (e) {
      if (x0 === null) return; var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { e.preventDefault(); blok.dataset.svih = "1"; jdi(dx < 0 ? i + 1 : i - 1); setTimeout(function () { delete blok.dataset.svih; }, 0); }
    });
    blok.addEventListener("click", function (e) { if (blok.dataset.svih) e.stopImmediatePropagation(); }, true);
    d.pdKlavesy = function (e) { if (e.key === "ArrowRight") jdi(i + 1); else if (e.key === "ArrowLeft") jdi(i - 1); };
    ukaz();
    return d;
  }

  // plakát (typ: "plakat"): tištěný plakát akce s paprsky za míčem, přes něj razítko ZRUŠENO
  // { horni, titul: [řádky], podtitul, kdy, kde, zapasy: [[dvojice, čas]…], drobne: [..], tiskem, zruseno, razitko }
  var MIC = '<svg class="pk-mic" viewBox="-60 -60 120 120" aria-hidden="true">' +
    (function () { var r = ""; for (var i = 0; i < 18; i++) { var a = i * 20 * Math.PI / 180, b2 = (i * 20 + 10) * Math.PI / 180;
      r += '<path d="M0 0 L' + (Math.cos(a) * 90).toFixed(1) + " " + (Math.sin(a) * 90).toFixed(1) + " L" + (Math.cos(b2) * 90).toFixed(1) + " " + (Math.sin(b2) * 90).toFixed(1) + 'Z" fill="#c2341e"/>'; } return r; })() +
    '<circle r="27" fill="#f2e8d0"/><circle r="23" fill="#9a5a2c" stroke="#231f1b" stroke-width="2.4"/>' +
    '<path d="M-23 -2 C-12 4 12 4 23 -4 M-4 -23 C-10 -8 -9 10 -2 23 M8 -21 C3 -8 5 8 12 20 M-18 -14 C-8 -10 4 -12 16 -16 M-19 12 C-8 16 6 15 18 11" fill="none" stroke="#231f1b" stroke-width="1.6"/>' +
    '<path d="M-3 -14 V-2 M-6 -12 H0 M-6 -8 H0 M-6 -4 H0" stroke="#f2e8d0" stroke-width="1.3"/>' +
    '<ellipse cx="-9" cy="-10" rx="6" ry="3.4" fill="#fff" opacity=".22" transform="rotate(-30 -9 -10)"/></svg>';
  function plakat(l) {
    var d = document.createElement("article");
    d.className = "listina ls-plakat";
    d.setAttribute("aria-label", l.nazev || "Plakát");
    var h = '<i class="pk-paska pk-p1"></i><i class="pk-paska pk-p2"></i>';
    if (l.horni) h += '<p class="pk-horni">' + esc(l.horni) + "</p>";
    h += MIC;
    h += '<h3 class="pk-titul">' + (l.titul || []).map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</h3>";
    if (l.podtitul) h += '<p class="pk-pod">' + esc(l.podtitul) + "</p>";
    if (l.kdy) h += '<div class="pk-pas">' + [].concat(l.kdy).map(function (t, k) { return k === 1 ? "<b>" + esc(t) + "</b>" : "<span>" + esc(t) + "</span>"; }).join("") + "</div>";
    if (l.kde) h += '<p class="pk-kde">' + esc(l.kde) + "</p>";
    if (l.zapasy) h += '<table class="pk-zapasy">' + l.zapasy.map(function (z) { return "<tr><td>" + esc(z[0]) + "</td><td>" + esc(z[1]) + "</td></tr>"; }).join("") + "</table>";
    if (l.drobne) h += '<ul class="pk-drobne">' + l.drobne.map(function (t) { return "<li>" + md(t) + "</li>"; }).join("") + "</ul>";
    if (l.tiskem) h += '<p class="pk-tiskem">' + esc(l.tiskem) + "</p>";
    if (l.razitko) h += '<div class="ls-razitko pk-raz" aria-hidden="true">' + l.razitko.map(esc).join("<br>") + "</div>";
    if (l.zruseno) h += '<div class="pk-zruseno" role="img" aria-label="Razítko: ' + esc(l.zruseno) + '"><span>' + esc(l.zruseno) + "</span></div>";
    d.innerHTML = h;
    return d;
  }

  function vykresli(l, nahled) {
    if (l.typ === "kniha") return kniha(l, nahled);
    if (l.typ === "plakat") return plakat(l);
    var h = l.hlavicka || [];
    var html = '<div class="ls-hl">' + esc(h[0] || "") + (h[1] ? "<b>" + esc(h[1]) + "</b>" : "") + esc(h[2] || "") + "</div>";
    if (l.cj || l.datum) html += '<div class="ls-cj"><span>' + esc(l.cj || "") + "</span><span>" + esc(l.datum || "") + "</span></div>";
    if (l.adresat) html += '<div class="ls-adresat">' + l.adresat.map(esc).join("<br>") + "</div>";
    if (l.vec) html += '<p class="ls-vec">Věc: <b>' + md(l.vec) + "</b></p>";
    var cislo = 0; // l.formular: předtištěný tiskopis s očíslovanými kolonkami
    (l.odstavce || []).forEach(function (o) {
      if (o.tabulka) {
        html += '<table class="ls-tab">' + o.tabulka.map(function (r, k) {
          var t = k ? "td" : "th";
          return "<tr>" + r.map(function (c) { return "<" + t + ">" + md(c) + "</" + t + ">"; }).join("") + "</tr>";
        }).join("") + "</table>";
        return;
      }
      var kolonka = l.formular && o.nadpis && (o.nakres || o.ruka != null);
      var nad = o.nadpis ? "<u>" + (kolonka ? ++cislo + ". " : "") + esc(o.nadpis) + ":</u> " : "";
      if (o.nakres) { html += '<div class="ls-nakres"><p>' + nad + "</p>" + o.nakres + "</div>"; return; }
      if (o.ruka != null) html += '<p class="ls-pole' + (o.uredni ? " ls-uredni" : "") + '">' + nad + '<span class="ls-ruka">' + md(o.ruka) + "</span></p>";
      else if (o.body) html += "<p>" + nad + "</p><ol>" + o.body.map(function (t) { return "<li>" + md(t) + "</li>"; }).join("") + "</ol>";
      else html += "<p>" + nad + md(o.text || "") + "</p>";
    });
    if (l.tiskopis) html += '<p class="ls-tisk">' + esc(l.tiskopis) + "</p>";
    if (l.podpisy && l.podpisy.length) {
      html += '<div class="ls-podpisy">' + l.podpisy.map(function (p, k) {
        return '<span>' + esc(p) + ':<svg viewBox="0 0 96 40" aria-label="nečitelný podpis"><path d="' + PODPIS[k % PODPIS.length] + '"/></svg></span>';
      }).join("") + "</div>";
    }
    (l.skvrny || []).forEach(function (s) {
      html += '<i class="ls-skvrna" style="left:' + s[0] + "%;top:" + s[1] + "%;width:" + s[2] + "%;height:" + s[3] + '%"></i>';
    });
    if (l.razitko) html += '<div class="ls-razitko" aria-hidden="true">' + l.razitko.map(esc).join("<br>") + "</div>";
    (l.krouzky || []).forEach(function (k) {
      html += '<i class="ls-krouzek" style="left:' + k[0] + "%;top:" + k[1] + "%;width:" + k[2] + '%"></i>';
    });
    if (l.obdelnik) html += '<div class="ls-obdelnik" aria-hidden="true">' + esc(l.obdelnik) + "</div>";
    (l.barva || []).forEach(function (k) {
      html += '<i class="ls-barva" style="left:' + k[0] + "%;top:" + k[1] + "%;width:" + k[2] + '%"></i>';
    });
    if (l.ohorely) html += '<i class="ls-ohorely" aria-hidden="true"></i>';
    if (l.kopyto) html += KOPYTO;
    var d = document.createElement("article");
    d.className = "listina ls-" + (l.typ || "protokol") + (l.pomackany ? " ls-pomackany" : "") + (l.formular ? " ls-formular" : "");
    d.setAttribute("aria-label", l.nazev || "Dobová listina");
    d.innerHTML = html;
    return d;
  }

  function otevrit(l) {
    var old = document.querySelector(".listina-okno"); if (old) old.remove();
    var okno = document.createElement("div");
    okno.className = "listina-okno"; okno.setAttribute("role", "dialog"); okno.setAttribute("aria-modal", "true");
    okno.setAttribute("aria-label", l.nazev || "Dobová listina");
    var list = vykresli(l);
    var zavrit = document.createElement("button");
    zavrit.className = "btn btn-primary"; zavrit.type = "button"; zavrit.textContent = l.typ === "kniha" ? "Zavřít knihu" : l.typ === "plakat" ? "Zavřít plakát" : "Zavřít listinu";
    var pozn = document.createElement("p");
    pozn.className = "listina-pozn"; pozn.textContent = l.pozn || "Listina je vymyšlená. Koza ne.";
    okno.appendChild(list); okno.appendChild(pozn); okno.appendChild(zavrit);
    function zavri() { okno.remove(); document.removeEventListener("keydown", esc2); }
    function esc2(e) { if (e.key === "Escape") zavri(); else if (list.pdKlavesy) list.pdKlavesy(e); }
    zavrit.addEventListener("click", zavri);
    okno.addEventListener("click", function (e) { if (e.target === okno) zavri(); });
    document.addEventListener("keydown", esc2);
    document.body.appendChild(okno);
    zavrit.focus({ preventScroll: true });
  }

  // náhled do kroniky: horní část listiny jako vlepený papír, klepnutím se otevře celá
  function nahled(l) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "listina-nahled";
    b.setAttribute("aria-label", "Otevřít listinu: " + (l.nazev || "dobová listina"));
    var okno = document.createElement("span"); okno.className = "ln-okno";
    okno.appendChild(vykresli(l, true));
    var pop = document.createElement("span"); pop.className = "ln-popis";
    pop.innerHTML = "<b>" + esc(l.nazev || "Dobová listina") + "</b>" + (l.typ === "kniha" ? "Klepni a listuj" : l.typ === "plakat" ? "Strženo z plotu, klepni a prohlédni" : "Ze spisu, klepni a přečti");
    b.appendChild(okno); b.appendChild(pop);
    b.addEventListener("click", function () { otevrit(l); });
    return b;
  }

  window.PDL = { vykresli: vykresli, otevrit: otevrit, nahled: nahled };
})();
