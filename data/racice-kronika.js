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
        nazev: "Písmo račické",
        typ: "kniha",
        pozn: "Písmo je vymyšlené. Koza ne.",
        desky: ["PÍSMO", "RAČICKÉ"],
        stranky: [
          { titul: ["DESATERA RAČICKÁ", "aneb co se do Kralic nevešlo", "pro dům, plot, obec, hospodu i cestu", "vydání kolikáté, nikdo neví"],
            ruka: "Kdo si půjčí, ať vrátí. Kdo nevrátí, ať aspoň zapálí svíčku." },
          { zahlavi: "DESATERO PRVNÍ", kapitola: "V rodině", strana: "3",
            verse: [
              { c: "1", text: "Cti otce svého i matku svou, i když ti radí, jak držet vidličku." },
              { c: "2", text: "Nevezmeš poslední knedlík, dokud se třikrát nezeptáš." },
              { c: "3", text: "Nebudeš před ženou chváliti kuchyni tchyně." },
              { c: "4", text: "V neděli přijdeš k obědu včas a neodejdeš před koláčem." },
              { c: "5", text: "Nezabiješ, ani když bratr dojedl tvůj řízek." },
              { c: "6", text: "Nepůjdeš spát rozhněván, leda by vám to trvalo do rána." },
              { c: "7", text: "Nebudeš lháti, kolik stály boty." },
              { c: "8", text: "Nesáhneš na babiččino koření, neboť ona ví, kde co stálo." },
              { c: "9", text: "Nepožádáš pokoje bratra svého, ani okna jeho do zahrady." },
              { c: "10", text: "Co bylo na svatbě, zůstane na svatbě." }
            ],
            poznamka: "6 platí i obráceně" },
          { zahlavi: "DESATERO DRUHÉ", kapitola: "Přes plot", strana: "9",
            verse: [
              { c: "1", text: "Nebudeš raditi přes plot, jak se kopou brambory." },
              { c: "2", text: "Půjčíš-li si žebřík, vrátíš ho dřív, než si pro něj soused přijde." },
              { c: "3", text: "Nespočítáš sousedovi slepice, ani on tobě." },
              { c: "4", text: "Jablko, jež spadne přes plot, patří tomu, kdo je dřív zvedne." },
              { c: "5", text: "Nebudeš páliti listí, když soused věší prádlo." },
              { c: "6", text: "V sobotu ráno nebudeš řezati dříví." },
              { c: "7", text: "Nepostavíš kůlnu ani o píď blíž, než bylo domluveno." },
              { c: "8", text: "Nebudeš koukati přes plot, leda bys pozdravil." },
              { c: "9", text: "Když soused staví, doneseš mu pivo, ne radu." },
              { c: "10", text: "Plot opravíte spolu, jinak se spolu budete souditi." }
            ],
            poznamka: "4 sporné" },
          { zahlavi: "DESATERO TŘETÍ", kapitola: "V obci", strana: "15",
            verse: [
              { c: "1", text: "Pozdravíš každého na návsi, i toho, s nímž se nemluví." },
              { c: "2", text: "Na schůzi nebudeš mluviti déle než starosta." },
              { c: "3", text: "Nebudeš chtíti věděti všecko první. Stačí druhý." },
              { c: "4", text: "Co uslyšíš v krámě, nedoneseš dál než k pumpě." },
              { c: "5", text: "Nebudeš pomlouvati, leč bys měl pravdu. Ani tehdy." },
              { c: "6", text: "Na brigádu přijdeš, byť bys jen radil." },
              { c: "7", text: "Na pouti nebudeš počítati, kolik kdo snědl koláčů." },
              { c: "8", text: "Nepřesuneš mez ani o brázdu." },
              { c: "9", text: "Kdo vyhraje v tombole kohouta, ten ho nevrací." },
              { c: "10", text: "Na pohřbu nebudeš hodnotiti řečníka." }
            ],
            poznamka: "5 nejtěžší" },
          { zahlavi: "DESATERO ČTVRTÉ", kapitola: "V hospodě", strana: "21",
            verse: [
              { c: "1", text: "Nepřisedneš k mariáši, leda bys byl pozván." },
              { c: "2", text: "Nebudeš raditi hráči do karet." },
              { c: "3", text: "Na čárky na tácku nebudeš sahati." },
              { c: "4", text: "Nebudeš zpívati dřív než po třetím." },
              { c: "5", text: "Hostinskému neřekneš, že jinde točí lépe." },
              { c: "6", text: "Pomni, že poslední pivo nikdy není poslední." },
              { c: "7", text: "O politice se příti nebudeš; o fotbale vždycky." },
              { c: "8", text: "Co se řekne u stolu, platí jen do rána." },
              { c: "9", text: "Kdo v mariáši vyhrál, ten platí." },
              { c: "10", text: "Domů trefíš sám, anebo tě dovedou." }
            ],
            poznamka: "8 platí i pro sliby" },
          { zahlavi: "DESATERO PÁTÉ", kapitola: "Na cestě do města", strana: "27",
            verse: [
              { c: "1", text: "Do města pojedeš ve svátečním, byť by byla středa." },
              { c: "2", text: "Nebudeš se ptáti na cestu. Zeptá se žena." },
              { c: "3", text: "Nebudeš tvrditi, že u nás je to lepší. Je, ale neříká se to." },
              { c: "4", text: "Pozdravíš i neznámého. On se bude diviti, ty ne." },
              { c: "5", text: "Z města přivezeš perník, jinak tam nejezdi." },
              { c: "6", text: "Nekoupíš nic, co doma uděláš sám." },
              { c: "7", text: "Vrátíš se posledním vlakem, aby bylo o čem mluviti." },
              { c: "8", text: "Nebudeš obdivovati domy vyšší nežli kostel." },
              { c: "9", text: "Na mapu se nebudeš dívati veřejně." },
              { c: "10", text: "Doma řekneš, že ve městě je hlučno a draho, i kdyby nebylo." }
            ],
            poznamka: "11. Vrátíš se." }
        ]
      },
      koza: { x: 40.7, y: 103.6, s: 0.16, hlaska: "Tady na kopečku je klid. U kříže se nemečí, tak jen šeptám: dobře ti to jde." }
    },
    5: {
      koza: { jenKlik: [92, 70, 170, 142], hlaska: "Tady se neschovávám, tady chytám! Turnaj sice zakázali, ale trénovat se snad smí." }
    },
    6: {
      koza: { x: 60, y: 111.2, s: 0.3, orez: [52, 112, 81, 141], hlaska: "Za podstavcem jsem v bezpečí. Na téhle silnici jezdí Moskviči jako splašení." }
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
