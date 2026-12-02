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
        formular: true,
        tiskopis: "Tisk. Moravská tiskařská záv., n. p., Olomouc – 58/1035",
        hlavicka: ["VEŘEJNÁ BEZPEČNOST – tiskopis VB 23a", "ZÁZNAM O DOPRAVNÍ NEHODĚ", "obvodní oddělení Vyškov"],
        cj: "Č. j. VB-317/58",
        datum: "Račice 13. 7. 1958",
        odstavce: [
          { nadpis: "Doba a místo", ruka: "13. 7. 1958, 11.40 hod., Račice, silnice u soch, nezpevněná krajnice" },
          { nadpis: "Vozidlo", ruka: "Moskvič 402, služební, SPZ ##VY 31-07##" },
          { nadpis: "Řidič a spolujezdci", ruka: "##xxxxxxxx xxxxxx, xxxxxxx xxxx##" },
          { nadpis: "Příčina", ruka: "spěch ve službě, nezpevněná krajnice" },
          { nadpis: "Poškozený", ruka: "sv. Florián, socha (pískovec)" },
          { nadpis: "Škoda na vozidle", ruka: "pravý blatník, nárazník, poklice (nenalezena)" },
          { nadpis: "Škoda na majetku", ruka: "pravá noha sochy (odpadla)" },
          { nadpis: "Svědci", ruka: "sv. Vendelín (stojí naproti, nevypovídal)" },
          { nadpis: "Nákres místa nehody", nakres: "<svg viewBox=\"0 0 300 186\" aria-label=\"neumělý nákres nehody: Moskvič ze strany ve smyku do sloupu se sv. Floriánem, Vendelín s ovcí naproti, obří slepice, odbočka ke stadionu\"><path d=\"M5.8 52.7 Q45.0 51.9 81.0 51.5 Q114.0 51.8 149.1 53.5 Q186.8 51.3 221.5 50.3 Q256.8 51.0 292.7 50.8\"/><path d=\"M4.8 88.7 Q37.9 85.8 70.5 85.9 Q105.8 87.0 139.0 90.1 Q164.1 86.3 191.1 85.9\"/><path d=\"M191.0 83.7 Q193.9 94.6 196.1 102.0 Q196.2 121.9 194.7 138.5 Q198.2 157.8 200.1 180.7\"/><path d=\"M295.6 89.7 Q275.5 86.9 257.4 84.5 Q241.8 84.7 229.6 87.9\"/><path d=\"M231.0 86.6 Q228.1 100.8 225.7 112.0 Q228.7 129.8 227.8 150.7 Q226.0 169.2 224.0 184.1\"/><g transform=\"translate(118 72) rotate(24)\"><path d=\"M-21.7 4.1 Q-23.6 1.0 -23.1 -3.6 Q-17.5 -4.5 -12.7 -6.6 Q-9.3 -9.7 -6.2 -13.7 Q2.8 -12.9 11.2 -14.1 Q13.2 -9.5 17.2 -4.8 Q19.8 -4.1 23.4 -5.0 Q24.2 -0.7 23.2 4.8 Q-0.6 4.3 -22.3 5.0\"/><path d=\"M-8.8 4.1 Q-9.5 5.6 -9.3 8.1 Q-10.8 8.3 -12.6 8.4 Q-13.2 8.9 -15.3 8.2 Q-16.1 6.3 -16.6 5.4 Q-15.0 4.3 -14.6 1.6 Q-14.0 1.6 -11.9 0.9 Q-10.0 2.2 -9.3 3.0 Q-9.4 4.1 -8.7 4.2 Q-8.2 5.9 -8.4 8.6\"/><path d=\"M17.5 4.3 Q17.8 5.8 16.5 8.5 Q14.7 8.1 14.0 9.4 Q11.5 7.9 10.5 7.8 Q10.3 5.9 10.5 5.0 Q10.9 4.6 11.9 2.8 Q12.3 2.0 13.8 0.2 Q15.9 1.0 17.2 1.6 Q17.3 3.9 17.2 5.4 Q17.4 6.5 17.4 8.5\"/><path d=\"M-4.1 -15.2 Q-3.1 -10.2 -2.9 -5.8\" style=\"stroke-width:1\"/><path d=\"M3.7 -13.2 Q4.0 -9.3 5.3 -3.4\" style=\"stroke-width:1\"/><path d=\"M2 -14 v-3 h4 v3\" style=\"stroke-width:1\"/><path d=\"M4 -19 l-3 -4 M4 -19 l0 -5 M4 -19 l3 -4\" style=\"stroke-width:1\"/></g><path d=\"M141.8 97.2 Q152.6 96.2 162.8 95.4 Q165.2 103.1 165.2 112.4 Q153.4 111.0 141.0 111.6 Q143.2 101.3 143.0 92.9\"/><path d=\"M156.8 68.8 Q156.6 70.7 155.3 73.5 Q154.6 74.3 153.1 74.3 Q151.1 73.7 150.3 72.6 Q149.2 72.0 149.4 70.1 Q150.3 69.5 150.6 67.4 Q151.4 66.4 153.5 65.9 Q154.6 66.4 155.3 66.6 Q155.8 68.7 157.4 69.5 Q157.3 71.3 156.1 73.8\"/><path d=\"M159.5 63.0 Q158.6 65.4 157.1 68.0 Q154.8 68.8 153.2 70.1 Q151.4 69.1 149.1 67.9 Q148.3 66.0 146.9 63.6 Q147.8 62.1 148.5 59.8 Q150.5 58.8 152.6 57.8 Q155.3 58.9 157.4 59.8 Q158.4 62.0 158.8 64.1 Q158.2 65.7 157.4 68.0\" style=\"stroke-width:1;stroke-dasharray:2 2\"/><path d=\"M152.3 74.3 Q149.4 81.5 146.4 87.9 Q152.7 87.7 159.3 88.5 Q156.7 81.7 152.9 74.0\"/><path d=\"M149.8 88.0 Q149.0 91.7 149.9 95.3\" style=\"stroke-width:1\"/><path d=\"M155.4 87.9 Q155.9 92.6 157.2 96.1\" style=\"stroke-width:1\"/><path d=\"M155.3 88.3 Q157.9 92.0 162.8 97.7\" style=\"stroke-width:1\"/><path d=\"M152.9 94.7 Q155.8 90.8 161.0 88.7\" style=\"stroke-width:1\"/><path d=\"M156.7 77.5 Q160.7 74.9 166.5 71.5 Q166.2 59.7 167.2 47.8\" style=\"stroke-width:1\"/><path d=\"M164.8 50.7 Q171.2 53.7 177.1 56.6 Q172.1 58.3 165.4 59.5\" style=\"stroke-width:1\"/><path d=\"M153.8 20.7 Q153.7 22.6 152.7 24.1 Q151.2 24.7 150.0 26.3 Q148.0 25.9 146.9 24.2 Q147.1 22.1 146.8 21.3 Q147.5 20.3 147.0 20.0 Q149.2 19.1 150.8 18.2 Q151.0 18.8 152.0 20.3 Q152.7 21.1 153.2 22.2 Q153.1 24.1 152.5 25.5\"/><path d=\"M149.4 24.4 Q149.4 31.9 149.2 38.8 Q146.6 43.4 143.6 48.7\" style=\"stroke-width:1\"/><path d=\"M149.8 35.4 Q154.1 40.8 156.0 46.5\" style=\"stroke-width:1\"/><path d=\"M153.6 29.9 Q148.3 31.7 141.2 35.8\" style=\"stroke-width:1\"/><path d=\"M149.2 29.5 Q154.6 29.3 158.1 28.0 Q157.6 39.8 159.2 49.4\" style=\"stroke-width:1\"/><path d=\"M158 28 c0 -4 4 -4 4 0\" style=\"stroke-width:1\"/><path d=\"M122.9 41.3 Q125.3 36.7 127.0 34.7 Q130.2 35.8 135.0 35.7 Q136.4 38.6 137.4 39.6 Q134.8 42.2 134.6 46.3 Q130.5 46.4 126.5 45.1 Q124.2 43.2 123.7 39.7\" style=\"stroke-width:1\"/><path d=\"M129.3 41.5 Q127.5 44.2 126.4 48.9\" style=\"stroke-width:1\"/><path d=\"M133.0 44.1 Q133.8 46.2 132.7 50.6\" style=\"stroke-width:1\"/><path d=\"M39.5 108.2 Q42.7 103.8 45.4 98.8 Q50.6 96.7 57.9 95.6 Q60.2 100.3 65.0 104.8 Q67.4 100.9 70.9 98.4 Q68.5 105.2 67.2 109.7 Q60.3 114.3 55.3 116.8 Q50.1 115.0 42.7 114.8 Q41.8 110.3 39.1 107.5\"/><path d=\"M46.3 99.5 Q44.7 95.9 44.7 91.6 Q47.7 93.9 48.7 95.4\" style=\"stroke-width:1\"/><path d=\"M53.0 111.6 Q52.3 119.6 53.1 125.4\" style=\"stroke-width:1\"/><path d=\"M57.8 112.5 Q57.4 119.0 59.0 124.8\" style=\"stroke-width:1\"/><path d=\"M272.0 118.3 Q269.5 123.3 268.8 126.3 Q265.5 127.6 260.6 129.5 Q257.2 128.5 255.5 126.0 Q254.4 121.1 252.9 117.1 Q253.8 113.8 255.9 111.4 Q258.4 109.3 260.9 109.1 Q263.4 110.2 268.9 111.6 Q269.0 113.7 270.8 118.5 Q268.4 121.8 267.3 124.0\"/><path d=\"M261.7 125.3 Q263.3 136.8 262.9 150.4\"/><path d=\"M26.7 67.9 Q43.0 66.5 59.4 66.9 Q76.9 68.0 93.1 71.1\" style=\"stroke-width:2.2;stroke-dasharray:6 3\"/><path d=\"M167.6 77.9 Q172.8 79.4 179.4 83.2\" style=\"stroke-width:1\"/><path d=\"M176.9 77.4 Q175.1 80.2 171.5 83.8\" style=\"stroke-width:1\"/><text x=\"4\" y=\"44\" style=\"font-size:12px\" transform=\"rotate(-2 4 44)\">Pístovice ←</text><text x=\"238\" y=\"44\" style=\"font-size:12px\" transform=\"rotate(2 238 44)\">→ Račice</text><text x=\"236\" y=\"108\" style=\"font-size:11px\">stadion ↓</text><text x=\"74\" y=\"26\" style=\"font-size:11px\">Vendelín + ovce</text><text x=\"172\" y=\"62\" style=\"font-size:11px\">Florián</text><text x=\"180\" y=\"100\" style=\"font-size:9px\">← pravá noha (pryč)</text><text x=\"48\" y=\"64\" style=\"font-size:10px\" transform=\"rotate(-4 48 64)\">MOSKVIČ</text><text x=\"76\" y=\"98\" style=\"font-size:10px\">slepice (menší)</text><text x=\"250\" y=\"166\" style=\"font-size:10px\">strom</text><text x=\"30\" y=\"82\" style=\"font-size:10px\">smyk</text><text x=\"166\" y=\"90\" style=\"font-size:9px\">kus</text><text x=\"40\" y=\"160\" style=\"font-size:10px\">socha byla 40 cm od silnice!</text></svg>" },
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
