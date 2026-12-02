/*
 * Osobní kronika okruhu Račice-Pístovice: razítka, schovaná koza, pohlednice.
 * Doplňuje body z data/racice.js podle id (zvlášť, ať se texty a hry dají upravovat nezávisle).
 *
 * razitko:   kresba razítka, které se „bouchne“ do kroniky po dokončení stanoviště
 *            (vyrábí je tools/kronika-kresby.mjs).
 * koza:      kde se v hlavní kresbě stanoviště schovává strakatá koza („Kde je koza?“).
 *            Souřadnice jsou v jednotkách kresby (viewBox 0 0 200 150).
 *            x, y, s: kam a jak velkou kozu (img/racice/koza-schovana.svg, také 200 × 150) vložit;
 *            otoc: zrcadlově (hlavou doprava); orez: [x0, y0, x1, y1] výřez, mimo který je koza „za“ něčím;
 *            jenKlik: [x0, y0, x1, y1] koza už v kresbě je, jen se na ni klepe (bez vkládání).
 *            hlaska: co koza řekne, když ji hráč najde. Nesmí prozradit odpověď na úkol!
 */
(function () {
  var OBEC = (window.PD_OBCE || []).filter(function (o) { return o.id === "racice-pistovice"; })[0];
  if (!OBEC) return;
  var K = {
    1: {
      // dobová listina do kroniky (js/listiny.js); vymyšlená, bez jmen
      listina: {
        nazev: "Protokol okresního hygienika",
        typ: "protokol",
        hlavicka: ["OKRESNÍ HYGIENICKÁ STANICE VE VYŠKOVĚ", "PROTOKOL O MIMOŘÁDNÉ KONTROLE", "provozovny společného stravování"],
        cj: "Č. j. Hyg-1958/0711-K",
        datum: "Račice, 11. července 1958",
        odstavce: [
          { nadpis: "Provozovna", text: "hostinec, Račice č. 37" },
          { nadpis: "Podnět", text: "hromadná nevolnost strávníků po obědě (uzená krkovice, bramborová kaše, okurkový salát)." },
          { nadpis: "Zjištěno", body: [
            "Kaše má hořkou chuť. Původ: kozí mléko z vlastního chovu hostinského.",
            "Koza dle výpovědi „~~sežrala~~ spásla kopřivy u plotu“. Výslech kozy proveden, bez výsledku.",
            "Krkovice bez závad."
          ] },
          { nadpis: "Opatření", text: "kuchyně uzavřena do odvolání. Schůze a slavnosti v sále se nedoporučují." },
          { nadpis: "Zajištěné vzorky", text: "krkovice 4 plátky, salát okurkový 1 porce (ešus). _Vzorky se nevracejí._" }
        ],
        podpisy: ["Hostinský", "Okresní hygienik"],
        razitko: ["OKRESNÍ", "HYGIENICKÁ", "STANICE", "VYŠKOV"],
        skvrny: [[58, 62, 34, 17], [10, 40, 13, 8]],
        kopyto: true
      },
      koza: { jenKlik: [20, 55, 166, 142], hlaska: "Tak to jsem já, koza hostinského. Za všechno můžou kopřivy, ne já! Na dalších zastávkách se ti schovám do kresby. Najdeš mě?" }
    },
    2: {
      listina: [{
        nazev: "Žádost o přípojku k pivovodu",
        typ: "zadost",
        hlavicka: ["MÍSTNÍ NÁRODNÍ VÝBOR V RAČICÍCH", "ŽÁDOST O ZŘÍZENÍ PŘÍPOJKY", "k obecnímu pivovodu (tiskopis MNV č. 3/58)"],
        cj: "Č. j. MNV-pivovod 23/1958",
        datum: "Došlo: 14. července 1958",
        odstavce: [
          { nadpis: "Žadatel", ruka: "domácnost Račice č. 95" },
          { nadpis: "Žádám o zřízení", ruka: "přípojky pro 1 domácnost, kohout v kuchyni" },
          { nadpis: "Odůvodnění", ruka: "Tchán je u nás na návštěvě, prý do odvolání. Do hostince to má blízko, ale vrací se pozdě." },
          { nadpis: "Předpokládaný odběr", ruka: "~~5~~ 3 půllitry denně" },
          { nadpis: "Žadatel se zavazuje", text: "odpracovat 10 brigádnických hodin při pokládce hadice a dodávat vlastní led." },
          { nadpis: "Vyřízení", ruka: "Zařazeno do 2. etapy. Odběr nad 3 půllitry denně podléhá schválení MNV.", uredni: true }
        ],
        podpisy: ["Žadatel", "Za MNV"],
        razitko: ["MÍSTNÍ", "NÁRODNÍ VÝBOR", "RAČICE"],
        obdelnik: "ZAŘAZENO DO 2. ETAPY",
        krouzky: [[64, 4, 30], [70, 12, 22]]
      }, {
        nazev: "Zápis ze schůze hasičů",
        typ: "zapis",
        hlavicka: ["SBOR DOBROVOLNÝCH HASIČŮ V RAČICÍCH", "ZÁPIS ZE SCHŮZE", "konané v hasičské zbrojnici (náhradou za sál hostince, viz hygiena)"],
        cj: "Schůze č. 7/1958",
        datum: "Račice, 12. července 1958",
        odstavce: [
          { nadpis: "Přítomni", text: "14 členů, 1 sud desítky" },
          { nadpis: "1. Zahájení", text: "Náčelník přivítal přítomné a ocenil zprovoznění pivovodu jako vzorný příklad socialistické spolupráce." },
          { nadpis: "2. Technika", text: "Tlak v hadici vyhovuje, chlazení v neckách vyhovuje, led dochází." },
          { nadpis: "3. Různé", text: "Vznesen dotaz, zda vychlazená desítka hasí stejně spolehlivě jako žízeň. Názory se rozešly, ~~uzavřena sázka~~ navržen praktický pokus." },
          { nadpis: "4. Pokus", text: "Zbrojnice zapálena dvakrát. Poprvé hašeno vodou z cisterny, podruhé pivem. Časy změřeny stopkami. Stopky se při druhém kole ztratily." },
          { nadpis: "Usnesení", text: "Pokus proveden úspěšně. Pivo hasí. Škoda ho." },
          { nadpis: "Ukládá se", text: "uspořádat sbírku na opravu zbrojnice. Vybráno 42 Kčs a půl sudu." }
        ],
        podpisy: ["Zapsal", "Náčelník"],
        razitko: ["SBOR", "DOBROVOLNÝCH HASIČŮ", "RAČICE"],
        krouzky: [[6, 58, 26]],
        ohorely: true
      }],
      koza: { x: 9, y: 82, s: 0.3, orez: [0, 70, 46, 105.5], hlaska: "Pst! Za sudem je chládek a sem tam něco ukápne. Hasit pivem? Já bych radši vodu." }
    },
    3: {
      // strojopisný dopis MNV skladu (adresat, vec, tabulka v js/listiny.js); ráno po noci s nápisem
      listina: {
        nazev: "Objednávka fasádní barvy",
        typ: "dopis",
        hlavicka: ["MÍSTNÍ NÁRODNÍ VÝBOR", "V RAČICÍCH", "okres Vyškov"],
        adresat: ["Stavebniny, národní podnik", "sklad Vyškov"],
        cj: "Č. j. 41/1958, vyřizuje tajemník",
        datum: "Račice 12. 7. 1958",
        vec: "Objednávka materiálu, naléhavé",
        odstavce: [
          { text: "Objednáváme u Vás k okamžitému odběru tento materiál:" },
          { tabulka: [
            ["Č.", "Název", "Množství"],
            ["1", "Barva fasádní vápenná, odstín ~~bílý~~ žlutý, _co nejpodobnější bramborové kaši (vzorek přiložen)_", "40 kg"],
            ["2", "Barva olejová červená (na nápis)", "1 pl."],
            ["3", "Štětec malířský", "2 ks"],
            ["4", "Hadry čisticí", "dle potřeby"]
          ] },
          { text: "Materiál je určen k přetření budovy mateřské školy č. 170 po mimořádné události. Žádáme o dodání ihned, nejpozději do příchodu dětí." },
          { text: "Čest práci!" },
          { nadpis: "Vyřízeno", ruka: "Vzorek kaše sklad nepřijal. Odstín vybrán od oka.", uredni: true }
        ],
        podpisy: ["Předseda MNV", "Převzal malíř"],
        razitko: ["MÍSTNÍ", "NÁRODNÍ VÝBOR", "RAČICE"],
        obdelnik: "VYDÁNO ZE SKLADU",
        barva: [[84, 2, 9], [76, 11, 4], [90, 46, 5]]
      },
      koza: { x: 99.1, y: 50.6, s: 0.36, orez: [107.6, 54.6, 128.2, 83.6], hlaska: "Z okna školky je nejlepší výhled na tu flekatou spoušť. Já jsem jen dodala mléko, kaši jsem nekopla!" }
    },
    4: {
      // kniha ponechaná u kříže, listuje se v ní (js/listiny.js → typ "kniha"); vymyšlené místní písmo
      listina: {
        nazev: "Desatera račická",
        typ: "kniha",
        pozn: "Desatera jsou vymyšlená. Koza ne.",
        desky: ["DESATERA", "RAČICKÁ"],
        stranky: [
          { titul: ["DESATERA RAČICKÁ", "aneb co se do Kralic nevešlo", "pro dům, plot i obec", "vydání kolikáté, nikdo neví"],
            ruka: "Kdo si půjčí, ať vrátí. Kdo nevrátí, ať aspoň zapálí svíčku." },
          { zahlavi: "DESATERO PRVNÍ", kapitola: "V rodině", strana: "3",
            verse: [
              { c: "1", text: "Nevezmeš poslední knedlík, dokud se třikrát nezeptáš." },
              { c: "2", text: "Nebudeš před ženou chváliti kuchyni jiných." },
              { c: "3", text: "V neděli přijdeš k obědu včas a neodejdeš před koláčem." },
              { c: "4", text: "Nepůjdeš spát rozhněván, leda by vám to trvalo do rána." },
              { c: "5", text: "Nebudeš lháti, kolik stály boty." },
              { c: "6", text: "Nebudeš se ptáti tety, proč ještě nemá muže." },
              { c: "7", text: "Kdo vaří, ten nemyje nádobí. Kdo nevaří, ten nekritizuje." },
              { c: "8", text: "Půjčíš-li si od otce nářadí, vrátíš je tam, kde leželo, a ne tam, kde mělo ležet." },
              { c: "9", text: "Neodmítneš druhý talíř, neboť babička by se urazila." },
              { c: "10", text: "O dědictví se nebudeš příti, dokud strýc sedí u stolu." }
            ] },
          { zahlavi: "DESATERO DRUHÉ", kapitola: "Přes plot", strana: "9",
            verse: [
              { c: "1", text: "Nebudeš raditi přes plot, jak se kopou brambory." },
              { c: "2", text: "Půjčíš-li si žebřík, vrátíš ho dřív, než si pro něj soused přijde." },
              { c: "3", text: "Jablko, jež spadne přes plot, patří tomu, kdo je dřív zvedne." },
              { c: "4", text: "Nebudeš páliti listí, když soused věší prádlo." },
              { c: "5", text: "V sobotu ráno nebudeš řezati dříví." },
              { c: "6", text: "Nebudeš koukati přes plot, leda bys pozdravil." },
              { c: "7", text: "Nebudeš sázeti ořech tam, kde ti nebude stínit." },
              { c: "8", text: "Upečeš-li, pošleš přes plot ochutnat. Talíř se vrátí plný." },
              { c: "9", text: "Když sousedovi vyroste větší dýně, nebudeš ji měřiti." },
              { c: "10", text: "Nehádej se se sousedem, se kterým budeš ještě třicet let sdílet plot." }
            ] },
          { zahlavi: "DESATERO TŘETÍ", kapitola: "V obci", strana: "15",
            verse: [
              { c: "1", text: "Pozdravíš každého na návsi, i toho, s nímž se nemluví." },
              { c: "2", text: "Na schůzi nebudeš mluviti déle než starosta." },
              { c: "3", text: "Nebudeš chtíti věděti všecko první. Stačí druhý." },
              { c: "4", text: "Co uslyšíš v krámě, nezůstane v krámě." },
              { c: "5", text: "Na brigádu přijdeš, byť bys jen radil." },
              { c: "6", text: "Na pouti nebudeš počítati, kolik kdo snědl koláčů." },
              { c: "7", text: "Kdo přijde do obce, bude dvacet let „ten nový“." },
              { c: "8", text: "Nebudeš se smáti, kdo jak jezdí na kole, neboť i ty jsi spadl." },
              { c: "9", text: "Kdo se ve volbách nezúčastní, nebude si u výčepu stěžovati." },
              { c: "10", text: "Nikomu neřekneš, kde rostou houby. Ani ve zpovědi." }
            ] }
        ]
      },
      koza: { x: 40.7, y: 103.6, s: 0.16, hlaska: "Tady na kopečku je klid. U kříže se nemečí, tak jen šeptám: dobře ti to jde." }
    },
    5: {
      // plakát turnaje stržený z plotu u hřiště, přes něj razítko ZRUŠENO (js/listiny.js → typ "plakat")
      listina: {
        nazev: "Plakát fotbalového turnaje",
        typ: "plakat",
        pozn: "Plakát je vymyšlený.",
        horni: "Tělovýchovná jednota Račice pořádá",
        titul: ["Fotbalový", "turnaj"],
        podtitul: "o putovní pohár MNV",
        kdy: ["v neděli", "13. července 1958", "od 9 hodin ráno"],
        kde: "na hřišti TJ Račice",
        zapasy: [["Račice – Bukovinka", "9.00"], ["Drnovice – Ruprechtov", "10.10"], ["O 3. místo", "11.20"], ["Finále", "12.30"]],
        drobne: ["Hrací doba 2 × 30 min., mezi zápasy 10 min. přestávka.", "Hřiště čerstvě posečeno, nalajnováno rovně.",
          "Občerstvení zajištěno: selátko na ohni, klobásky z Rousínova, pivo, limo.", "Pro děti doprovodný program: tatra písku.",
          "Vstupné 2 Kčs, ženy a děti zdarma."],
        tiskem: "Tiskem Grafia, n. p., Vyškov · povoleno ONV Vyškov č. j. 112/58",
        razitko: ["OKRESNÍ", "NÁRODNÍ VÝBOR", "VYŠKOV"],
        zruseno: "ZRUŠENO"
      },
      koza: { x: 118, y: 98.1, s: 0.14, hlaska: "Tady se neschovávám, tady chytám! Turnaj sice zakázali, ale trénovat se snad smí." }
    },
    6: {
      // pomačkaný záznam VB o nehodě Moskviče; jména začerněná (js/listiny.js → ##začerněno##, nakres)
      listina: {
        nazev: "Záznam o dopravní nehodě",
        typ: "zaznam",
        pomackany: true,
        hlavicka: ["VEŘEJNÁ BEZPEČNOST", "ZÁZNAM O DOPRAVNÍ NEHODĚ", "obvodní oddělení Vyškov"],
        cj: "Č. j. VB-317/58",
        datum: "Račice 13. 7. 1958",
        odstavce: [
          { nadpis: "Doba a místo", ruka: "13. 7. 1958, 11.40 hod., Račice, silnice u soch, nezpevněná krajnice" },
          { nadpis: "Vozidlo", ruka: "Moskvič 402, služební, SPZ ##VY 31-07##" },
          { nadpis: "Řidič a spolujezdci", ruka: "##xxxxxxxx xxxxxx, xxxxxxx xxxx##" },
          { nadpis: "Příčina", ruka: "spěch ve službě, nezpevněná krajnice" },
          { nadpis: "Poškozený", ruka: "sv. Florián, socha (pískovec)" },
          { nadpis: "Škoda na vozidle", ruka: "levý blatník, nárazník, poklice (nenalezena)" },
          { nadpis: "Škoda na majetku", ruka: "pravá noha sochy (odpadla)" },
          { nadpis: "Svědci", ruka: "sv. Vendelín (stojí naproti, nevypovídal)" },
          { nadpis: "Nákres", nakres: "<svg viewBox=\"0 0 300 186\" aria-label=\"nákres nehody: silnice z Račic do Pístovic, odbočka ke stadionu, smyk Moskviče do sloupu se sv. Floriánem, sv. Vendelín naproti\"><path d=\"M4 72 C40 70 64 70 72 70 C80 64 84 40 88 6\"/><path d=\"M108 6 C106 40 108 64 118 70 C170 70 240 68 296 70\"/><path d=\"M4 108 C90 106 210 106 296 108\"/><path d=\"M4 115 C90 113 150 113 150 113 M184 113 C230 113 260 114 296 115\" style=\"stroke-width:1.3;stroke-dasharray:0.1 5\"/><path d=\"M104 128 H150 M184 128 H262\"/><path d=\"M100 122 h8 v12 h-8 Z M266 122 h8 v12 h-8 Z\" style=\"stroke-width:1\"/><path d=\"M104 122 c-3 -4 0 -8 0 -8 c0 0 3 4 0 8 M270 122 c-3 -4 0 -8 0 -8 c0 0 3 4 0 8\" style=\"stroke-width:1\"/><path d=\"M152 112 h30 v22 h-30 Z\"/><path d=\"M167 117 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0\" style=\"stroke-width:1\"/><path d=\"M152 40 h24 v20 h-24 Z M158 40 v-6 h12 v6\"/><path d=\"M258 86 C246 86 222 86 206 92 C194 98 186 104 182 110\" style=\"stroke-width:1.1;stroke-dasharray:5 4\"/><path d=\"M290 79 h-26 c-3 0 -4 2 -4 5 v4 c0 3 1 5 4 5 h26 c3 0 4 -2 4 -5 v-4 c0 -3 -1 -5 -4 -5 Z\" style=\"stroke-width:1.2;stroke-dasharray:3 3\"/><g transform=\"translate(193 101) rotate(-32)\"><path d=\"M-14 -7 h26 c3 0 4 2 4 5 v4 c0 3 -1 5 -4 5 h-26 c-3 0 -4 -2 -4 -5 v-4 c0 -3 1 -5 4 -5 Z M-10 -7 v14 M6 -7 v14\"/></g><path d=\"M244 82 C230 82 218 84 206 88 M244 92 C232 92 222 94 212 98\" style=\"stroke-width:2.2;stroke-dasharray:7 2 2 2\"/><path d=\"M176 112 l4 -6 l1 7 l6 -2 l-4 5 l6 3 l-7 1\" style=\"stroke-width:1\"/><path d=\"M140 120 l4 4 m0 -4 l-4 4 M132 112 l4 4 m0 -4 l-4 4 M146 104 l3 3 m0 -3 l-3 3\" style=\"stroke-width:1\"/><path d=\"M126 150 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0\" style=\"stroke-width:1;stroke-dasharray:2 2\"/><path d=\"M190 108 v4 M190 108 l-2 -3 M190 112 l-2 3\" style=\"stroke-width:1\"/><path d=\"M290 100 H262 M268 96 l-6 4 l6 4\" style=\"stroke-width:1\"/><path d=\"M286 30 V8 M282 14 l4 -6 l4 6\" style=\"stroke-width:1\"/><text x=\"4\" y=\"64\" style=\"font-size:13px\">← Pístovice</text><text x=\"240\" y=\"64\" style=\"font-size:13px\">Račice →</text><text x=\"116\" y=\"22\" style=\"font-size:13px\">ke stadionu ↑</text><text x=\"180\" y=\"36\" style=\"font-size:12px\">sv. Vendelín</text><text x=\"150\" y=\"148\" style=\"font-size:12px\">sv. Florián</text><text x=\"206\" y=\"80\" style=\"font-size:12px\">smyk 11 m</text><text x=\"84\" y=\"104\" style=\"font-size:11px\">úlomky nohy</text><text x=\"194\" y=\"121\" style=\"font-size:11px\">0,4 m!</text><text x=\"120\" y=\"170\" style=\"font-size:11px\">poklice? (nenalezena)</text><text x=\"4\" y=\"128\" style=\"font-size:11px\">krajnice</text><text x=\"4\" y=\"140\" style=\"font-size:11px\">nezpevněná</text><text x=\"281\" y=\"40\" style=\"font-size:12px\">S</text><text x=\"212\" y=\"180\" style=\"font-size:11px\">1 : 300 (odhad)</text></svg>" },
          { nadpis: "Závěr", text: "Socha stála příliš blízko silnice. Věc se odkládá." }
        ],
        podpisy: ["Zapsal", "Velitel oddělení"],
        razitko: ["VEŘEJNÁ", "BEZPEČNOST", "VYŠKOV"],
        skvrny: [[62, 36, 16, 7]]
      },
      koza: { x: 25.5, y: 92.5, s: 0.3, orez: [30, 95, 48.4, 134], hlaska: "Za podstavcem jsem v bezpečí. Na téhle silnici jezdí Moskviči jako splašení." }
    },
    7: {
      koza: { x: 134.7, y: 96.2, s: 0.3, orez: [141.2, 99.4, 165.2, 127.4], hlaska: "Dveře sokolovny byly otevřené, tak se dívám, jestli tu olympionik zrovna necvičí. Zatím nikde, ale já počkám." }
    },
    8: {
      koza: { x: 119, y: 107.2, s: 0.3, otoc: true, orez: [158.4, 100, 175, 141], hlaska: "Na úřad kozy nesmí, tak koukám zpoza rohu. Razítko by se mi ale taky hodilo." }
    }
  };
  OBEC.body.forEach(function (b) {
    var k = K[b.id]; if (!k) return;
    b.razitko = "img/racice/razitko-" + b.id + ".svg";
    if (k.koza) b.koza = k.koza;
    if (k.listina) b.listina = k.listina;
  });
  OBEC.pohlednice = {
    pozdrav: "Pozdrav z Račic-Pístovic",
    podtitul: "Kronika obce, dopsaná vlastní rukou",
    adresa: "ficavv.github.io/pravdivedrby"
  };
})();
