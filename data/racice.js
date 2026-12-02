/*
 * Obsah okruhu Račice-Pístovice.
 * Zdroj: pribeh_racice.txt (sdílená složka projektu).
 *
 * Souřadnice (WGS84, [lat, lng]):
 *  - body 2, 3, 7, 8: definiční body budov z RÚIAN podle čísla popisného (přes regiony.kurzy.cz),
 *  - body 5, 6: souřadnice z podkladů (pribeh_racice.txt),
 *  - body 1 (hospoda) a 4 (kříž): z trasy na mapy.com, kterou připravil Vojta
 *    (ta potvrzuje i body 2, 3, 5–8 s odchylkou do 5 m).
 * Dolaďte je v aplikaci: Nastavení → Režim úprav bodů → přetáhněte značky → Zkopírovat souřadnice.
 *
 * Úkolem na každém stanovišti je minihra (hra: { typ, … }, viz js/hry.js). Otázky s možnostmi už hra nemá,
 * ale kód je pořád umí (otazka, moznosti, answer, napoveda), kdyby se k nim někdy vracelo.
 * foto (nepovinné): fotka místa nahoře na stanovišti, např. foto: { src: "img/racice/1.jpg", autor: "Vojta" }.
 *   Používejte vlastní fotky nebo fotky s volnou licencí (ne snímky ze Street View, ty podmínky Googlu nedovolují ukládat).
 */
window.PD_OBCE = window.PD_OBCE || [];
window.PD_OBCE.push({
  id: "racice-pistovice",
  nazev: "Račice-Pístovice",
  okres: "Vyškov",
  zapletka: "Proč se v roce 1960 sloučily Račice a Pístovice? Úředně kvůli „efektivitě správy“. Ve skutečnosti za tím stojí zapomenuté příběhy z roku 1958, po kterých obě obce prostě neměly na vybranou…",
  delka: "2,5 km",
  cas: "cca 90 minut",
  narocnost: "rodinná",
  stred: [49.2793, 16.8758],
  radius: 35, // metrů – kdy se stanoviště odemkne
  body: [
    {
      id: 1,
      nazev: "Hospoda U Pastorku",
      ilustrace: { obrazek: "img/racice/1-hospoda.svg", popis: "Hostinec, za plotem se pase koza hostinského",
        // malé kresby jednoho předmětu mezi odstavci (maly: true), vyrábí python3 tools/predely-kresby.py
        mezi: [
          { po: 1, src: "img/racice/1-predel-kopriva.svg", popis: "Kopřiva", maly: true },
          { po: 2, src: "img/racice/1-predel-kase.svg", popis: "Talíř kaše s uzenou krkovicí", maly: true },
          { po: 3, src: "img/racice/1-predel-esus.svg", popis: "Ešus s krkovicí a okurkovým salátem", maly: true }
        ] },
      adresa: "Račice 37",
      pozice: [49.276466, 16.872248], // z Vojtovy trasy na mapy.com
      priblizne: false,
      text: [
        "Otevíráme obecní kroniku Račic na létě roku 1958. Právě tady začínají události, které o dva roky později vedly ke sloučení Račic a Pístovic.",
        "Všechno začalo docela nevinně. Svítilo slunce a ve vsi byl klid. Jen koza hostinského se u plotu za hostincem přejedla kopřiv. Nateklo jí vemeno a mléko v něm zhořklo.",
        "Vinou hospodářské neobratnosti to hořké mléko přesto skončilo v bramborové kaši. A ta se ten den podávala k oblíbené uzené krkovici. Oběd byl rázem nepoživatelný. Někteří hosté si stěžovali hned. Jiní neodolali vůni uzeného a ozvali se až po výplachu žaludku.",
        "Na místo dorazil okresní hygienik. Mával protokolem a hrozil všem okolo. Nakonec si jako polehčující okolnost nechal do ešusu nabrat čtyři poctivé plátky krkovice a pořádnou dávku okurkového salátu. Kaši si nevzal."
      ],
      // minihra místo otázky (js/app.js → dojeni)
      hra: {
        typ: "dojeni",
        klepnuti: 8,
        // skutečné zamečení: „Single Goat Bleating 2x“ od Kinoton, Freesound, CC0 (viz audio/racice/LICENSE.md)
        meceni: ["audio/racice/koza-1.mp3", "audio/racice/koza-2.mp3"],
        // kočky u vědra: nahrávky z Pixabay (viz audio/racice/LICENSE.md), vyska = rychlost přehrání pro každou kočku
        kocky: {
          mnau: ["audio/racice/kocka-mnau.mp3", "audio/racice/kocka-mnau.mp3", "audio/racice/kocka-kote.mp3"],
          vyska: [1, 0.86, 1],
          fuj: "audio/racice/kocka-fuj.mp3"
        },
        nadpis: "Pomoz koze od bolesti",
        zadani: "Koze po kopřivách nateklo vemeno a bolí ji. Podoj ji do vědra: klepej vždycky na ten struk, který svítí žlutě. Když se spleteš, koza ucukne a kus mléka vyšplíchne. Až bude vědro plné, dej ochutnat kočkám, které se k němu seběhnou.",
        hotovo: "Koze se ulevilo a vědro je plné. Jenže mléko je hořké… a teď už víš, kam se to vědro nakonec dostalo."
      },
    },
    {
      id: 2,
      nazev: "Hasičská zbrojnice",
      ilustrace: { obrazek: "img/racice/2-pivovod.svg", popis: "Pivovod: hadice ze sudu v hostinci přes necky s ledem až k hasičovi s půllitrem", mezi: [{ po: 0, src: "img/racice/2-predel-prilba.svg", popis: "Hasičská přilba", maly: true }, { po: 1, src: "img/racice/2-predel-pullitr.svg", popis: "Půllitr vychlazené desítky", maly: true }] },
      adresa: "Račice 296",
      pozice: [49.277029, 16.871080], // RÚIAN, čp. 296 (sídlo SDH Račice)
      priblizne: false,
      text: [
        "Kvůli hygienickým patáliím se nedoporučovalo, aby hasiči měli odpolední schůzi v hostinci. Přesunuli se tedy do nedaleké hasičárny. Aby neměli žízeň, propojili výčep se zbrojnicí hasičskou hadicí a cestou pivo chladili v neckách s ledem.",
        "Mělo to ohromný úspěch. Náčelník pivovod vyhlásil za vzorný příklad socialistické spolupráce a o přípojku se brzy hlásili sousedé z celé obce. Hostinský nestačil narážet sudy."
      ],
      // minihra (js/hry.js → haseni), syčení hadice: audio/racice/hadice.mp3
      hra: {
        typ: "haseni",
        nadpis: "Voda, nebo pivo?",
        zadani: "Při třetím půllitru se rozhořel spor, jestli dobře vychlazená desítka uhasí oheň stejně spolehlivě jako žízeň. Chlapi se vsadili a jako pokusný objekt posloužila, jak jinak, sama hasičárna. Nejdřív ji uhas vodou z cisterny, pak ji chlapi zapálí znovu a hasí se pivem z hadice. Rozhodne čas. Neuhašený plamen přeskočí na vedlejší okno a piva v sudu moc není.",
        hotovo: "Hasičárna je ohořelá a sud prázdný. Náčelník do zápisu ze schůze napsal: Pokus proveden úspěšně. Pivo hasí. Škoda ho.",
        zvuk: "audio/racice/hadice.mp3"
      }
    },
    {
      id: 3,
      nazev: "Mateřská škola",
      // predtim: bílá školka s kaší a červeným nápisem NA KAŠI ZÁLEŽÍ, na stanovišti vždy jako první obrázek
      ilustrace: { obrazek: "img/racice/3-skolka.svg", predtim: "img/racice/3-skolka-bila.svg", popis: "Žlutá školka s nápisem NAŠÍ MLÁDEŽI", mezi: [{ po: 1, src: "img/racice/3-predel-budik.svg", popis: "Budík, na syna se zapomnělo", maly: true }, { po: 3, src: "img/racice/3-predel-stetec.svg", popis: "Štětec s červenou barvou", maly: true }, { po: 5, src: "img/racice/3-predel-barva.svg", popis: "Plechovka žluté barvy", maly: true }] },
      adresa: "Račice 170",
      pozice: [49.279924, 16.873720], // RÚIAN, čp. 170 (sídlo MŠ Račice-Pístovice)
      priblizne: false,
      text: [
        "Náčelník měl s pivovodem tolik práce, že úplně zapomněl vyzvednout syna ze školky.",
        "Chlapec zrovna prožíval období vzdoru. Čekal sám a nudil se. A tak ze vzdoru kopl do kýble s hořkou bramborovou kaší z hostince. Stála tam od oběda, protože ji žádné dítě nechtělo ani ochutnat.",
        "Kaše se rozprskla po zdech, oknech i dveřích. Bílá školka byla během chvíle celá flekatá.",
        "Večer se zpráva o flekaté školce rozkřikla po celé obci. Teprve teď vyšlo najevo, co děti ve školce dostávají k obědu: hořkou kaši z hostince, kterému ten den hygienik zavřel kuchyni.",
        "Starostliví rodiče se postavili za stravování svých ratolestí. Na protest se nezúčastnili povinného sběru hluchavek. Ti odvážnější dokonce v noci namalovali na štít školky velký červený nápis: Na kaši záleží!",
        "Jak je dnes vidět, nápis bylo časem nutné upravit. Žlutá barva po bramborové kaši už ale na školce zůstala."
      ],
      // minihra (js/hry.js → zabav): návrat do toho odpoledne; hráč zabavuje kluka pexesem,
      // ale nakonec stejně kopne do kýble a v noci přibude nápis (krátká animace bez hraní)
      hra: {
        typ: "zabav",
        kroky: [{
          typ: "pexeso",
          nadpis: "Zabav kluka: pexeso",
          zadani: "Vraťme se k tomu odpoledni. Kluk sedí v šatně pod věšáky a nudí se. Každé dítě tu má svou značku, aby si nepopletlo kabátek. Zahraj si s ním pexeso a najdi všech šest dvojic. Čas běží od první otočené kartičky.",
          hotovo: "Všech šest dvojic! Tvůj čas: {cas}. Jenže kluka už pexeso nebaví."
        }, {
          typ: "kopanec",
          kicker: "Konec odpoledne",
          nadpis: "Kluka to přestalo bavit",
          zadani: "Táta pořád nejde a období vzdoru je silnější než pexeso.",
          hotovo: "Plesk! A v noci přibyl na štítě velký červený nápis."
        }]
      }
    },
    {
      id: 4,
      nazev: "Památný kříž",
      ilustrace: { obrazek: "img/racice/4-kriz.svg", predtim: "img/racice/4-kriz-zhasnuta.svg", popis: "Památný kříž se čtyřmi svíčkami", mezi: [] },
      adresa: "Račice 312",
      pozice: [49.282868, 16.877889], // z Vojtovy trasy na mapy.com
      priblizne: false,
      typ: "modlitba",
      text: [
        "Po tolika patáliích za jediný den je čas se na chvíli zastavit. Zapal u kříže svíčky a pak si v klidu poslechni modlitbu."
      ],
      // nejdřív svíčka (škrtnutí sirky: audio/racice/sirka.mp3), pak se odemkne modlitba
      hra: {
        typ: "svicka",
        pred: true,
        nadpis: "Zapal svíčky",
        zadani: "Zapal všechny čtyři svíčky. Když fouká, schovej sirku do skleničky.",
        hotovo: "Všechny čtyři svíčky hoří a spotřeboval jsi {sirky}. Teď si v klidu pusť modlitbu.",
        zvuk: "audio/racice/sirka.mp3"
      },
      // sloky modlitby (každá sloka = pole řádků); mezi slokami je při předčítání pauza
      modlitba: [
        ["Pane,", "stojíme na místě, kde se člověk zastaví,", "když neví, kudy dál."],
        ["Nehledáme viníka,", "vždyť každému z nás se někdy", "něco nepovede."],
        ["Prosíme tě o klid v myšlenkách", "a o rozvahu v činech,", "aby drobné chyby nezanechaly velké stopy."],
        ["Ať si pamatujeme,", "že věci mají své místo,", "čas svůj řád", "a odpovědnost svou váhu."]
      ],
      // zvony a tiché varhany pod modlitbou (vygenerované přes tools/zvony.mjs), hlas nastoupí po úvodním vyzvánění
      podklad: { src: "audio/racice/zvony-modlitba.mp3", uvod: 5 },
      // závěr modlitby (dřív skrytý jako odpověď na otázku), v přepisu je teď celý
      modlitbaKonec: [
        ["Ať nikdo nehasí, co nezapálil,", "nevaří, co sám neochutnal,", "a nestěžuje si jinde než u výčepu."],
        ["Amen."]
      ]
    },
    {
      id: 5,
      nazev: "Fotbalový stadion",
      ilustrace: { obrazek: "img/racice/5-stadion.svg", predtim: "img/racice/5-stadion-hraje.svg", popis: "Hřiště s brankou, rozhlasovnou a sloupem s ampliony", mezi: [{ po: 0, src: "img/racice/5-predel-mic.svg", popis: "Kožený fotbalový míč", maly: true }, { po: 1, src: "img/racice/5-amplion.svg", popis: "Amplion zasažený kamenem", maly: true }, { po: 2, src: "img/racice/5-predel-civka.svg", popis: "Cívka magnetofonového pásku", maly: true }] },
      adresa: "49°16'42.041\"N, 16°52'49.512\"E",
      pozice: [49.278345, 16.880420],
      priblizne: false,
      text: [
        "Hořký oběd, ohořelá hasičárna a žlutá školka s podivným nápisem. Zprávy o chaosu v obci se rychle donesly až na okresní výbor Komunistické strany Československa. Ten chtěl zabránit dalším škodám, a tak hned druhý den zakázal všechny společenské i sportovní akce. Zákaz se bohužel týkal i plánovaného fotbalového turnaje.",
        "Správce stadionu už měl hřiště posekané a čáry namalované vápnem. Rozhodnutí výboru proto nesl těžce. Na protest pustil do místního rozhlasu klubovou hymnu a nechal ji hrát dokola celé dopoledne. Sousedé pro to pochopení neměli. Hymna jim brzy lezla na nervy. Na správce i na rozezvučené ampliony házeli kameny.",
        "Nakonec přijeli příslušníci Státní bezpečnosti a vyřešili to po svém. Vtrhli do rozhlasovny na stadionu a magnetofonový pásek s hymnou zničili."
      ],
      hymna: {
        src: "audio/racice/hymna-kdo-je-tady-doma.mp3",
        nazev: "Kdo je tady doma?",
        popis: "Tohle zní z amplionů celé dopoledne. Vydržíš aspoň jednou celou?",
        text: [
          ["RA-ČI-CE! (tlesk, tlesk, tlesk)", "RA-ČI-CE! (tlesk, tlesk, tlesk)"],
          ["Kdo je tady doma? – RA-ČI-CE!", "Kdo to dneska vyhraje? – RA-ČI-CE!", "Kdo dá další gól? – RA-ČI-CE!", "A kdo platí rundu? – RA-ČI-CE!"],
          ["Hej, hej, hej – RA-ČI-CE!", "Hej, hej, hej – RA-ČI-CE!", "Ole, ole, ole, ole – RA-ČI-CE!"],
          ["Ještě jednou! – RA-ČI-CE!", "Ještě jednou! – RA-ČI-CE!", "RA-ČI-CE!"]
        ]
      },
      // minihra (js/hry.js → amplion): kamenem umlčet tři ampliony, z nich hraje hymna
      hra: {
        typ: "amplion",
        nadpis: "Umlč ampliony",
        zadani: "Hymna hraje už celé dopoledne a nikdo to nevydrží. Táhni prstem nahoru směrem k amplionu a pusť: čím delší tah, tím dál kámen doletí. Trefuj trychtýře.",
        hotovo: "Ticho! Všechny tři ampliony jsou zmlklé a pomačkané. Sousedé za plotem tleskají. Hymnu si můžeš pustit znovu nahoře, jestli to vydržíš.",
        zvuk: "audio/racice/hymna-kdo-je-tady-doma.mp3"
      }
    },
    {
      id: 6,
      nazev: "Sochy sv. Floriána a Vendelína",
      ilustrace: { obrazek: "img/racice/6-florian.svg", predtim: "img/racice/6-florian-pred.svg", popis: "Socha sv. Floriána v gumácích na pilíři v zídce u silnice", mezi: [{ po: 2, src: "img/racice/6-predel-holinka.svg", popis: "Gumák", maly: true }, { po: 0, src: "img/racice/6-predel-moskvic.svg", popis: "Moskvič 402 hlídky s majákem", maly: true }] },
      adresa: "49°16'32.743\"N, 16°52'35.467\"E",
      pozice: [49.275762, 16.876519],
      priblizne: false,
      text: [
        "Právě tudy projížděla hlídka Státní bezpečnosti, když spěchala na stadion. Ve svém Moskviči 402 to pořádně hnali a slepice sotva stačily uskakovat. Na nezpevněné krajnici ale dostali smyk a narazili do zdejší sochy svatého Floriána.",
        "Hlídka vyvázla s drobnými oděrkami a bez zastavení pokračovala dál. Svatý Florián, patron všech hasičů, dopadl mnohem hůř. Přední blatník mu roztříštil pravou nohu na několik kusů. Svatý Vendelín přes cestu se na to jen mlčky díval.",
        "Opravy se naštěstí ochotně ujala amatérská keramička z Pístovic. Byla přesvědčená, že co zvládne Myslbek, to ona se svou vlastní sádrovou směsí taky. Nezvládla. Vzteky soše urazila i druhou nohu.",
        "Spásný nápad dostala až doma, když zakopla o manželovy gumáky v předsíni. Odlila je ze sádry a beznohého Floriána do nich obula. Florián je tak jediným svatým v gumácích široko daleko."
      ],
      hra: {
        typ: "moskvic",
        nadpis: "Ujeď s Moskvičem",
        zadani: "Hlídka spěchá na stadion a Moskvič pořád zrychluje. Ťukáním vlevo a vpravo měň pruh a vyhýbej se výmolům, slepicím a všemu, co se na silnici válí.",
        hotovo: "Hlídka objela {minuto} a {naraz} to drclo. Zatáčku u soch ale nevybral nikdo.",
        // posádka mluví nahlas (namluví tools/namluvit.mjs dvěma hlasy podle „Velitel:“ / „Řidič:“)
        hlasky: {
          start: ["Velitel: Jedeme, jedeme! Na stadion, a pěkně fofrem!"],
          jizda: [
            ["Velitel: Dupni na to, sakra! Stadion čeká!", "Řidič: Vždyť už to víc nejede, soudruhu!"],
            ["Řidič: Soudruhu, kudy na ten stadion?!", "Velitel: Pořád rovně, ty trubko! A šlápni na to!"],
            ["Velitel: Slyšíš to? Oni tam tu hymnu pořád hrajou!", "Řidič: Ježišmarjá, to je ostuda!"],
            ["Řidič: Tady je to samá díra!", "Velitel: Tak je objížděj, krucinál!"],
            ["Velitel: Pusť pořádně tu houkačku!", "Řidič: Houká, co může, soudruhu!"]
          ],
          vymol: ["Velitel: Au! Kdo tu nechal ten výmol?!", "Řidič: Jau, moje záda!", "Velitel: Tohle do hlášení nepiš!"],
          kolac: ["Velitel: Fuj! To smrdí až sem!", "Velitel: To umyješ ty, soudruhu!", "Řidič: Krucinál, zase družstvo!"],
          slepice: ["Řidič: Pozor, slepice! Ježiš, slepice!", "Velitel: Peří! Mám peří i v nose!", "Řidič: Tak ta bude k obědu!"],
          povoz: ["Velitel: Seno! Mám seno i v čepici!", "Řidič: Kočí, uhni, sakra!", "Velitel: Koně patří do muzea!"],
          kolo: ["Velitel: Ať jde pěšky, kluk jeden!", "Řidič: To nemá zvonek, nebo co?!", "Velitel: Cyklista! Nepřítel silnice!"],
          konec: ["Velitel: Nic jsme neviděli! Jedeme dál!"]
        }
      }
    },
    {
      id: 7,
      nazev: "Sokolovna",
      ilustrace: { obrazek: "img/racice/7-sokolovna.svg", popis: "Sokolovna", mezi: [{ po: 1, src: "img/racice/7-predel-kruhy.svg", popis: "Gymnastické kruhy", maly: true }, { po: 2, src: "img/racice/7-stany.svg", popis: "Stany na loukách za vsí" }] },
      adresa: "Račice 44",
      pozice: [49.275736, 16.874337], // RÚIAN, čp. 44
      priblizne: false,
      text: [
        "Keramička u cesty pracovala na Floriánových nohách tak dlouho, že si toho všimlo celé okolí. Po kraji se rozneslo, že obec staví sochu k padesátým narozeninám slavného rodáka. Byla to ale jen fáma.",
        "V Račicích se totiž narodil olympijský vítěz Alois Hudec a cvičil právě tady v sokolovně. Fáma o nové soše se donesla i k němu a moc ho potěšila. Stejně se chystal na Moravu pro okurky, a tak se rozhodl zastavit se i v rodné obci.",
        "Říkalo se o něm, že má ramena jako Bivoj. Ten podle pověsti chytil divokého kance za uši a na zádech ho odnesl na Vyšehrad. To je ale jiný příběh. Slavného olympionika chtěl vidět každý. Mladí muži i ženy se sjížděli z širokého okolí a několik dní s nadějí stanovali na loukách za vsí."
      ],
      hra: {
        typ: "kruhy",
        nadpis: "Zacvič sestavu na kruzích",
        zadani: "Alois Hudec vyhrál olympiádu na kruzích. Pomoz mu zacvičit celou sestavu. V rohu obrázku kmitá ručička: klepni kamkoli do obrázku ve chvíli, kdy je v zeleném poli (obrázek se zeleně orámuje), a Hudec předvede další prvek. Zelené pole se pokaždé posune.",
        hotovo: "Celá sestava a čistý seskok. Stejně jako v Berlíně v roce 1936: zlatá medaile pro Aloise Hudce. A louky za vsí se plní stany."
      }
    },
    {
      id: 8,
      nazev: "Obecní úřad",
      ilustrace: { obrazek: "img/racice/8-urad.svg", popis: "Místní národní výbor", mezi: [{ po: 1, src: "img/racice/8-predel-razitko.svg", popis: "Úřední razítko Schváleno", maly: true }, { po: 2, src: "img/racice/8-predel-dudlik.svg", popis: "Dva dudlíky", maly: true }, { po: 0, src: "img/racice/8-kocarky.svg", popis: "Tři kočárky" }] },
      adresa: "Račice 72",
      pozice: [49.275929, 16.872666], // RÚIAN, čp. 72 (oficiální adresa OÚ)
      priblizne: false,
      text: [
        "Ostudu s chybějící sochou se na místním národním výboru pokusili odvrátit aspoň příslibem pamětní desky na sokolovně. Mnohem větší starost ale úřadu brzy udělalo něco jiného. Stanování na loukách za vsí mělo nečekané následky. Kromě pampelišek tu totiž hojně bujela i láska. Hodně lásky. A kde bují hodně lásky, tam se za devět měsíců rodí hodně dětí.",
        "Rozpočtová komise ve svém odborném stanovisku konstatovala, že očekávaný přírůstek obyvatelstva přesahuje únosnou kapacitu jedné obce. Zejména v oblasti školských a kojeneckých potřeb.",
        "A když na něco nestačí obec jedna, musejí být dvě. Okresní národní výbor tak neprodleně odsouhlasil návrh na sloučení obcí Račice a Pístovice za účelem společného a hospodárného zajištění péče o nastupující generaci. Od roku 1960 jsou obě obce jednou.",
        "A ty teď už víš proč. Protože koza!"
      ],
      hra: {
        typ: "vynos",
        nadpis: "Projdi úřední kolečko",
        zadani: "Jedny jesle na tolik dětí nestačí, obce se musí spojit. Zatluč hraniční kameny nové společné obce: vedle kamene kmitá síla úderu, klepni do obrázku, když je v zeleném. Pak výnos o sloučení orazítkuj a podepiš.",
        hotovo: "Úředně potvrzeno a podepsáno. Od roku 1960 jsou Račice a Pístovice jedna obec."
      },
      konec: true
    }
  ]
});
