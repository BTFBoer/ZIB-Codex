# InCoyle · Zakelijk inkomen

InCoyle is een webapplicatie voor acceptanten zakelijk inkomen. Je voert per klantdossier de jaarcijfers in, InCoyle berekent het bestendig zakelijk inkomen, toetst de voorwaarden en maakt een herleidbare rapportage met alle rekenstappen. De opzet volgt de rekensoftware voor inkomensverklaringen (ViiZ): volledige balans en W&V, normalisaties, overwinst met dubbele balanstoets, rekenstappen met formules en een uitgebreid rapport. Voor ABN AMRO-dossiers vertaalt InCoyle de uitkomst bovendien naar de invoer van de rekentool van de bank (BZI).

InCoyle kent twintig toetskaders die gelijkwaardig naast elkaar staan, op alfabetische volgorde en zonder voorkeurspositie. Kies bij Klantgegevens een geldverstrekker en klik op Opslaan. De beoordeling toont alleen dat kader; met NHG is dat alleen NHG. Kies Inkomensanalyse als je alle uitkomsten naast elkaar wilt zien:

| Toetskader | Wat InCoyle doet |
|---|---|
| **a.s.r.** | NHG als rekenbasis met een aanvullende beoordeling; de verklaring van de rekenexpert is leidend |
| **ABN AMRO** – Woonbeleid zakelijk inkomen | Berekend inkomen zoals de rekentool van de bank (per hoofdbedrijf, dividend max. nettowinst × belang) plus de toets aan het Woonbeleid: laagste van gemiddelde en laatste jaar, starters 75%/90%, dividendplafond, niet-uitgekeerd dividend met dubbele balanstoets, holdingroute |
| **ASN Bank** (voorheen de Volksbank) – Risk Policy v1.5 | Gemiddelde 3 jaar (verlies telt mee); DGA: loon + winst na Vpb + dividend bij > 50% met dubbele balanstoets (CR ≥ 1, solvabiliteit ≥ 20%), max. loon + winst laatste jaar; starters 75%/90% over werkelijke maanden; max. drie entiteiten |
| **Attens** | NHG en kanaalspecifieke routes; indicatie voor de beschreven enkelvoudige IB-situatie, voorwaarden en aparte 0-inkomenstukken |
| **bijBouwe Basis** | Route, minimale duur, bewijs en uitzonderingen uit de productgids; de vereiste beoordeling of verklaring blijft leidend |
| **bunq Easy Mortgage** | Starters- en bewijsroute met een optionele 1-2-3-indicatie; het certificaat van het gemachtigde instituut bepaalt het inkomen |
| **Dynamic Verhuurhypotheek** | Eigen profiel voor verhuurfinanciering, met een ondernemersindicatie waar de productregels die beschrijven |
| **ING** | IB-gemiddelde met plafond, NHG-basis voor starters, onderbouwde DGA-componenten en een aparte berekening voor de rekening-courant directie |
| **Knab** – acceptatiegids 2026 en concept toetskader 2024.013 | 1-3-4-methode zonder NHG (acceptatiegids; 1-2-3 uit het concept instelbaar), max. 10% boven 1-1-1 en 20% boven NHG; starters 1-1-1 met 80%/90%; beletperiode; dividend per jaar in het totaal; risicosectoren |
| **Lloyds Bank** | NHG-referentie of productindicatie waar beschreven; de aangewezen beoordeling of verklaring blijft leidend |
| **Merius Hypotheken** | NHG-referentie of productindicatie waar beschreven; de aangewezen beoordeling of verklaring blijft leidend |
| **MUNT Hypotheken** | NHG-referentie of productindicatie waar beschreven; de aangewezen beoordeling of verklaring blijft leidend |
| **Nationale-Nederlanden** | Route, minimale duur, bewijs en uitzonderingen uit de productgids; de vereiste beoordeling of verklaring blijft leidend |
| **NHG** – Toetskaders Inkomensverklaring Ondernemer 01.2026 | Gemiddelde 3 jaar, max. laatste jaar; lopend jaar alleen verlagend; vervanging oudste jaar; bandbreedtemodel solvabiliteit; box 2 via route 1, route 2 (overwinst met dubbele balanstoets) of combinatie |
| **NIBC** | NHG-basis, startersafslag zonder NHG en toetsbare 1-2-3- en bijtellingvarianten |
| **Optimaal** – referentiekader van InCoyle | Economisch inkomen (loon + aandeel in de winst na Vpb met zeggenschap, look-through met groepseliminatie, minderheidsdividend met trackrecord), 1-2-3-weging, lopend jaar naar rato, uitkeerbaarheid, afslag voor beweeglijkheid; parameters instelbaar |
| **Rabobank** | Indicatie bij drie volledige IB-jaren; afzonderlijke berekeningen voor resultaat uit overige werkzaamheden en voor loon en dividend van een DGA met maximaal 25% belang |
| **Syntrus Achmea** | NHG en kanaalspecifieke routes; indicatie voor de beschreven enkelvoudige IB-situatie, voorwaarden en aparte 0-inkomenstukken |
| **Tulp Hypotheek** | Starters- en bewijsroute; het certificaat van het gemachtigde instituut bepaalt het inkomen |
| **Venn** | Gewogen jaarinkomen, aftopping, winst- en ratiotoetsen en de DGA-routes voor dividend en overwinst |

Afhankelijk van de route berekent InCoyle een indicatie, gebruikt het de NHG-basis of registreert het een verplichte inkomensverklaring of bankbeoordeling. Zie [docs/GELDVERSTREKKERS.md](docs/GELDVERSTREKKERS.md) voor de bronnen en de grenzen van de berekeningen.

De [beleidscontrole van 3 december 2026](docs/beleid-controle/README.md) vermeldt voor alle twintig kaders welke gids en paragraaf zijn gebruikt, welke grenswaarden zijn nagerekend en waar een rekenexpert of geldverstrekker moet beslissen.

De 0-verklaring (nul-inkomen) beoordeelt verplichtingen, zekerheden, kasstroom en verlies → € 0 met eventuele maandlastcorrectie. De kaders van ABN AMRO, ASN Bank en Knab zijn in eigen woorden vertaald uit (interne) beleidsdocumenten: eigen interpretatie, geen officiële publicatie. Zie [docs/REKENREGELS.md](docs/REKENREGELS.md) en de pagina Toetskaders in de app.

> InCoyle is een rekenhulpmiddel. De beoordeling, motivering en verantwoordelijkheid blijven bij de acceptant. Controleer bij twijfel altijd het actuele beleidskader.

![Nieuwe en lopende aanvragen](docs/img/aanvragen.png)

| Balans (invoer: recent jaar links) | Berekening (overzicht: van oud naar nieuw) |
|---|---|
| ![Balans](docs/img/balans.png) | ![Berekening](docs/img/berekening.png) |

| Rapport met kern, hoofdstukken en inhoudsopgave | Overwinst en dubbele balanstoets |
|---|---|
| ![Rapport](docs/img/rapport.png) | ![Overwinst](docs/img/overwinst.png) |

| Organogram met STAK en medeaandeelhouder | BZI-invoer |
|---|---|
| ![Organogram](docs/img/organogram.png) | ![BZI-invoer](docs/img/bziinvoer.png) |

## Wat zit erin

- **Werkruimte en dossieroverzicht**: open op de aanvragen met een directe filter voor te late en bijna verlopen dossiers en open taken. Elk bestaand dossier opent met de aanbevolen volgende stap, een voortgangsoverzicht en links naar stukken, invoer, berekening en fiattering. De bestaande links naar individuele invoerpagina's blijven werken.
- **Rapport delen en controleren**: bovenaan staan de inkomensuitkomst, de geregistreerde fiatteringsstatus en de belangrijkste aandachtspunten. Open hoofdstukken vanuit de inhoudsopgave. De documentencheck toont per stuk de status in het dossier (ontbreekt, aangeleverd of akkoord met de initialen van de acceptant). Download de gekozen versie als zelfstandig HTML-bestand of druk haar af naar pdf.
- **ABN AMRO vergelijken**: voer per hoofdbedrijf optioneel de uitkomst van de banktool in. InCoyle toont het verschil met de eigen BZI-indicatie zonder het toetsinkomen of de fiattering te wijzigen. De invoertabel is ook als Excel-geschikt CSV-bestand te downloaden.
- **Aanvragenlijst** zoals in de rekensoftware: *Nieuwe en lopende aanvragen* en *Afgeronde aanvragen*, met statussen (documenten uploaden t/m afgerond), paginering, spoed, taken, kopiëren, herbeoordeling en verzamelmail. Onder de kolomkoppen staat een filterrij (tekst of keuze per kolom), erboven snelfilters (te laat, binnen twee dagen, spoed, met open taken, mijn dossiers) en een kolomkiezer. De uiterste datum kleurt rood als die is verstreken en oranje als die binnen twee dagen valt; de kolom *Lopende taak* toont de eerstvolgende open taak. De lijst begint bij het nieuwste dossier.
- **Taken per dossier** (*Alle Taken* en *Mijn Taken*): één regel per dossier met de eerstvolgende taak en de uiterste datum, uitklapbaar naar alle taken; filterrij, sortering en afvinken in de lijst.
- **Snelzoeken** (Ctrl+K): spring naar een dossier (naam, dossiernummer, aanvraagnummer, onderneming of KvK-nummer), een tabblad van het open dossier, een pagina of een actie.
- **Twee weergaven op hetzelfde dossier** (wisselen met BZI / ViiZ in de kop):
  - *ViiZ-weergave* (standaard): tabbladen Klantgegevens, Balans, V&W, Diversen, IB-aangifte, Berekening, BZI-invoer, Rapport, Documenten, Notities en Fiattering. Balans en V&W in quick-scan of uitgebreide modus (posten openklappen, ⇒ waarvan-posten), grootboekimport via het decimale rekeningschema. Een stip voor elk tabblad toont de voortgang (rond = compleet, ruit = aandacht, vierkant = fout, ring = nog leeg); onder elk tabblad staan *Vorige* en *Volgende*.
  - *BZI-weergave*: de stappen van de rekentool van de bank (Algemeen, Bedrijven, per bedrijf de totaalposten per jaar met correcties, Boekhouders, Geldstromen en verplichtingen, Samenvatting) met de notitievelden rechts. In Mijn gegevens kies je of ABN AMRO-dossiers standaard in deze weergave openen.
- **Volgorde van de jaren**: de invoer loopt van nieuw naar oud (het meest recente jaar links: balans, V&W, diversen, IB-aangifte, de stappen per bedrijf en BZI-invoer; omkeerbaar in Mijn gegevens). Overzichten lopen altijd van oud naar nieuw: inkomensvaststelling, kengetallen, rekenstappen, samenvatting, rapport en dossiernotities. Een overzicht dat op een invoerpagina staat (de overwinst bij het hoofdbedrijf in de BZI-weergave) volgt de invoer, zodat één scherm één richting heeft.
- **Invoer met het toetsenbord**: Enter en de pijltjes omhoog en omlaag lopen door een kolom. In de cijferinvoer van de ViiZ-weergave loopt ook Tab per jaar van boven naar beneden en daarna naar het volgende jaar; Shift+Tab gaat terug. Een kolom of blok uit een spreadsheet plak je in één keer; InCoyle toont eerst welke bedragen op welke post terechtkomen.
- **Documenten**: de stukken staan per sectie: *Algemeen / Privé* (aangiften en aanslagen inkomstenbelasting, salarisstroken, UWV-bericht) en per onderneming (jaarrekeningen, tussentijdse cijfers, aangiften omzetbelasting per kwartaal, kredietovereenkomsten). Stukken per jaar staan van nieuw naar oud. Elk stuk heeft een eigen uploadvak: kies bestanden of sleep ze erop (pdf, afbeelding, Excel, Word, csv of tekst, maximaal 15 MB). Alleen de acceptant zet *Benodigd* uit en geeft *Akkoord* of *Niet akkoord*; bij niet akkoord vult de acceptant een toelichting in, gaat het stuk weer open en blijven de eerdere bestanden bewaard onder het plusje bij het stuk. De kolom *Initialen* toont wie het stuk heeft beoordeeld. Onder *Overig* voeg je een eigen document toe; onder het plusje staan de optionele documenten en verklaringen. Welke stukken nodig zijn, volgt het toetskader en de berekeningsdatum. De mail aan de adviseur noemt per sectie wat ontbreekt, met de toelichting bij niet akkoord.
- **Berekening**: een balk die meeloopt springt naar een onderdeel of onderneming; panelen klappen in via de kop (bij drie of meer ondernemingen starten de ondernemingen die akkoord zijn ingeklapt). Bij meer ondernemingen staat er een samenvatting met de drie hoofdtoetsen naast elkaar. De kengetallen tonen het verloop per rij; voorwaarden die aandacht vragen staan bovenaan met een link naar de invoer. Formules in de rekenstappen zijn aan en uit te zetten. Open een onderneming voor de inkomensberekening per jaar: de grondslag, elke correctie, box 1, dividend en overwinst, en daaronder de vaststelling volgens het gekozen toetskader tot precies het bedrag in de uitkomstentabel (bij een inkomensanalyse per toetskader).
- **Algemene rekenkeuzes**: de *berekeningsdatum* bepaalt de toetsjaren, de tussentijdse cijfers en aangiften omzetbelasting die op die datum nodig zijn en de lijst met stukken. Stond het laatste toetsjaar op de standaard van de oude datum, dan schuift het mee. Bij *Startersmethode toepassen* kies je Ja of Nee; bij Ja kies je de periode (12, 24 of 36 maanden, of de hele periode van het ondernemerschap). InCoyle rekent dan [(inkomen over de periode) / aantal maanden × 12] × de factor van de geldverstrekker, met de grenzen van dat kader. Wijkt de keuze af van wat het kader zelf doet, dan staat er een aandachtspunt bij Fiattering.
- **Overwinst met dubbele balanstoets**: de overwinst wordt fictief onttrokken aan eigen vermogen, balanstotaal en vlottende activa; de onderneming moet daarna nog aan de normen voldoen. NHG volgens het toetskader; ABN AMRO per hoofdbedrijf instelbaar (solvabiliteitsnorm, liquiditeitstoets, laatste of alle toetsjaren, tussentijdse balans, cumulatief). Inclusief voorwaarden, balanstest en benodigde balansversterking. Omdat de rekentool van de bank geen niet-uitgekeerd dividend kent, stelt InCoyle een afwijkend inkomen voor en zet de volledige rekenkundige onderbouwing in de conclusie.
- **BZI-invoer**: per bedrijf precies wat je in de rekentool van de bank invult (vinkjes, status, belang, DGA-inkomen, bijtelling, dividend, omzet, nettowinst, management fee, intern dividend aan de aandeelhouder, correcties per type, eigen vermogen, balanstotaal, vlottende activa, kort vreemd vermogen), de uitkomsten ter controle en het advies (berekend of afwijkend inkomen). Te kopiëren als tabel.
- **Cijfers invoeren**: werkblad per onderneming met IB, winst en balans naast elkaar. Je kunt bedragen invoeren of uit Excel plakken met een controlevoorbeeld. De import koppelt bedragen aan de post en het jaar. Lege cellen wissen geen bedragen; nul is een ingevoerd bedrag. Als details al zijn geboekt, toont het werkblad de afgeleide totalen en verwijst het naar de detailinvoer.
- **Berekening en Fiattering**: Berekening toont uitkomsten; open de onderneming voor jaarcijfers en rekenstappen. Fiattering herhaalt de uitkomstentabel en bundelt ontbrekende invoer, financiële signalen en dossiercontroles. Alleen een bevoegde beoordelaar kan daar een gemotiveerd handmatig inkomensbesluit vastleggen als het kader die route ondersteunt. Inkomensanalyse vergelijkt alle kaders; bij een aanvraag toont InCoyle het opgeslagen kader, of NHG wanneer Met NHG is opgeslagen.
- **Opslaan**: alle dossiertabbladen bewaren wijzigingen pas na Opslaan. Bij het verlaten van een gewijzigd tabblad kun je opslaan, wijzigingen verwerpen of blijven. Bij het sluiten of herladen van de browser verschijnt de ingebouwde waarschuwing.
- **Privé broncijfers**: onder Downloads lees je een InCoyle-broncijfersbestand in met je echte dossiers. Het bestand wordt alleen in je eigen browser verwerkt. `npm run build:demo` bouwt daarnaast `dist/incoyle-lokaal.html`, een losse werkruimte met gescheiden opslag. De openbare website bevat uitsluitend fictieve en geanonimiseerde oefendossiers.
- **Structuur en organogram**: hoofdbedrijven, geneste en gedeelde deelnemingen, consolidatie, belang per jaar; overige aandeelhouders, personen en een STAK met certificaathouders (ook een STAK die voor meer vennootschappen certificaten uitgeeft, per vennootschap in een eigen kleur); controle of de belangen optellen tot 100%; grafisch organogram (download als SVG) en tekstorganogram voor de notities, met eerdere situaties als momentopname.
- **Geldstromen**: management fee, intern dividend (naar rato van het belang), DGA-loon, betaalbaar gesteld dividend versus box 2, nog te ontvangen dividend, en overige stromen of posities (ook met partijen buiten de berekening, zoals een fee aan de holding van een medeaandeelhouder of een rekening-courant tussen zustermaatschappijen), telkens volgens beide partijen met het verschil.
- **Verplichtingen**: rekening-courant directie, lening directie (annuïteit), zakelijke kredieten en lease (lopend/afgelost), DGA-loon lopend jaar uit de salarisstrook.
- **Notities** in de opbouw van de rekentool (algemene informatie en organogram, financiële informatie per onderneming, privé, kredietbestemming, conclusie, bijlagen) met formats, concepttekst uit de invoer en de rekenkundige onderbouwing van een afwijkend inkomen.
- **Rapport** in twee weergaven, met genummerde hoofdstukken en een inhoudsopgave die meeloopt. Bovenaan staat de kern: de uitkomst, de belangrijkste gegevens en de aandachtspunten uit de rekenkern (zwaarste eerst). *Kort* bevat daarnaast de inkomensvaststelling met de toelichting op de berekening in drie kolommen (omschrijving, berekening, uitkomst), de ondernemingen met organogram, kengetallen en voorwaarden, verplichtingen, toelichting, conclusie en verantwoording. *Uitgebreid* voegt geldstromen, alle voorwaarden en als bijlagen de rekenstappen, balans en winst- en verliesrekening per onderneming toe. Hoofdstukken klappen in op het scherm; afdrukken en downloaden geven altijd het hele rapport. Het rapport van een *Inkomensanalyse* bevat de uitkomsten per toetskader.
- **Fiattering**: 1e beoordeling (gereed melden), 2e beoordeling met controlevragen en accreditatiecheck (vier ogen), historie en eerdere versies.
- **Opslag**: lokaal in de browser (demo/offline), in de demo op claude.ai gespiegeld naar een map in je Google Drive (versies, samenvoegen per dossier), of centraal in Cloudflare D1 met versiegeschiedenis, conflictdetectie en point-in-time-herstel. Zie [docs/CLOUD.md](docs/CLOUD.md).

## Snel starten (lokaal, zonder afhankelijkheden)

```bash
git clone https://github.com/BTFBoer/ZIB-Codex.git
cd ZIB-Codex
npm run dev          # statische server op http://localhost:5173
```

Of bouw één zelfstandig bestand met `npm run build:demo` en open `dist/incoyle-demo.html` in de browser.

### Oefendossiers

Onder **Aanvragen → Oefendossiers** staan alle voorbeelden. Met de snelfilters boven de lijst kies je een groep:

| Dossiers | Inhoud |
|---|---|
| ZIB-2026-0001 t/m 0103 | Basisvoorbeelden, zoals een holdingstructuur met STAK en overwinst (0005), een Knab-starter (0101) en Renewi (0103) |
| ZIB-2026-0110 t/m 0125 | Dezelfde fictieve cijfers per geldverstrekker, en een vergelijking van alle twintig kaders (0125) |
| ZIB-2026-0130 t/m 0134 (**Praktijkdossiers**) | Geanonimiseerde dossiers uit de praktijk: namen en KvK-nummers zijn verzonnen en alle bedragen zijn herschaald |
| ZIB-2026-0140 t/m 0146 (**Complexe groepen**) | Familiebedrijf in een STAK, piramide met 42% economisch belang, echtpaar met twee holdings, management buy-in, surplus werkkapitaal, groep met buitenlandse werkmaatschappijen en een mengvorm van v.o.f. en BV's |
| ZIB-2026-0150 t/m 0155 (**Complexe groepen**) | Zes fictieve dossiers over inbreng, prioriteitsaandelen, verkoop van een deelneming, fiscale eenheid, gebroken boekjaar en maatschap. Het [oefenpakket](voorbeelden/ZIB-oefendossiers-0150-0155.zip) bevat de jaarstukken en de leeswijzer. |
| ZIB-2026-0156 (**Complexe groepen**) | Inkomensanalyse van een groep van tien Britse vennootschappen met echte jaarcijfers uit Companies House en een fictieve aanvrager: alleen-balansjaarrekeningen met een afgeleid resultaat, geconsolideerde dochters, een overname, slapende vennootschappen en een nieuwe kopholding. De oefening neemt de bedragen uit de Britse jaarrekeningen één op één over als eurobedragen. |
| ZIB-2026-0157 (**Complexe groepen**) | Getijwerk, een fictieve groep met veertien ondernemingen. De casus combineert een rechtsvormwijziging met fiscale voorperiode, een aandelenverkoop en een verlengd eerste boekjaar. |

Open in dossier 0157 **Documenten** voor het bronpakket. Vul bij Weidekroon Licenties B.V. de periodeverdeling in via **V&W → Verdeel boekjaar over twee perioden**. De leeswijzer en administratieve specificatie geven de bron voor de posten in Balans, V&W, Diversen en IB-aangifte. [Jaarstukken en leeswijzer Getijwerk](voorbeelden/ZIB-oefendossier-0157-Getijwerk.zip)

Fictieve oefenverklaringen tellen nergens mee als bewijs.

## Live zetten via GitHub

Deze privérepository bouwt een statische site. De workflow op `main` voert bij elke push de tests uit. Een beheerder kan publicatie via GitHub Pages apart starten.

1. Zet de code op de branch `main`.
2. Ga op GitHub naar **Settings → Pages → Build and deployment** en kies bij **Source** voor **GitHub Actions**. Dit doe je één keer.
3. Kies **Actions → Website publiceren (GitHub Pages) → Run workflow** als je de site wilt publiceren.

De uitvoer van de workflow toont na publicatie het adres van de site.

Wat dit betekent voor gegevens:

- De site is voor iedereen bereikbaar en bevat alleen fictieve en geanonimiseerde oefendossiers. Zoekmachines worden gevraagd de site niet op te nemen.
- Wat je invoert blijft in de browser van de gebruiker. Er is geen server of database.
- Echte dossiers lees je in via **Downloads → Echte dossiers privé inlezen**. Het bestand blijft op je eigen apparaat.

> **Let op:** een openbare repository is voor iedereen leesbaar. Zet er nooit klantgegevens, broncijfers, back-ups of interne beleidsdocumenten in. De rekenregels in deze code zijn in eigen woorden samengevat.

Wil je met meerdere gebruikers centraal werken, dan draait dezelfde code ook op Cloudflare Pages met D1, R2 en Access. De instructie staat in [docs/CLOUD.md](docs/CLOUD.md).

## Projectstructuur

```
public/                  statische app (geen buildstap nodig)
  index.html
  css/app.css            huisstijl, licht/donker thema, printopmaak
  js/main.js             router, rendering, acties
  js/state.js            records, automatisch opslaan, conflicten, migratie
  js/engine/             rekenkern (puur JavaScript, getest in Node)
    index.js             toetsjaren, structuur en organogram, NHG- en ABN-totalen, geldstromen, eindoordeel
    onderneming.js       correcties, ratio's, bandbreedtemodel, overwinst en dubbele balanstoets, box 2
    financieel.js        totalen uit detailposten of totaalposten (BZI)
    nulverklaring.js     beoordeling 0-verklaring, zakelijke kredieten
    kaders.js            parameters per beleidskader
    periods.js           30/360-periodes, extrapolatiefactor, geldigheid
  js/schema/             invoerposten, correctietypen, rekeningschema, documentenlijsten
  js/lijsten.js          hulpfuncties zonder DOM: kolomfilters, uiterste datums, snelzoeken, trendstaafjes, plakken
  js/toelichting.js      kern van het rapport zonder DOM: aandachtspunten en de toelichting op de berekening
  js/views/              schermen: aanvragen, taken, zoeken, dossier (ViiZ), voortgang, bzi, organogram, overwinst,
                         geldstromen, bziinvoer, rapport
functions/api/[[route]].js   REST-API (Cloudflare Pages Functions)
migrations/                  D1-databaseschema
docs/                        cloud, rekenregels, privacy
tests/                       rekenkern (engine, kaders, renewi), opslag (auth, drive) en bediening
scripts/build-demo.mjs       bouwt één zelfstandig demobestand
scripts/build-pages.mjs      stelt de website voor GitHub Pages samen
```

## Tests

```bash
npm test
```

De tests rekenen de voorbeelden uit het NHG-toetskader na (bijlage I bandbreedtemodel, bijlage II voorbeelden 1 t/m 6, de 30%-toets bij loondienst ≥ 80%), uitkomsten uit rapportages van bestaande rekensoftware (vervanging met factor 2,4 → € 18.447, maximaal te onttrekken € 21.086, dubbele balanstoets solvabiliteit € 251.924 en liquiditeit € 75.455) en fictieve casussen voor de BZI-methode, de overwinst bij ABN AMRO (begrenzing door liquiditeit of solvabiliteit na onttrekking, cumulatief, balanstest), het organogram met STAK en medeaandeelhouders en de geldstromen met derden. `tests/bediening.test.mjs` dekt de bediening: kolomfilters, uiterste datums, snelzoeken, de volgorde van de jaren (invoer van nieuw naar oud, overzichten van oud naar nieuw), de voortgang per tabblad, de aandachtspunten en de toelichting in het rapport en het plakken in de invoerroosters. Er zitten geen klantgegevens in de tests of de demo.

## Rekenregels

Een beschrijving per kader, met de gekozen interpretaties, staat in [docs/REKENREGELS.md](docs/REKENREGELS.md). Parameters staan in `public/js/engine/kaders.js`.

## Privacy en beveiliging

Lees [docs/PRIVACY.md](docs/PRIVACY.md) voordat je echte klantgegevens invoert. Kort: geen BSN vastleggen, geen back-ups in Git, EU-opslag, Cloudflare Access ervoor, en alleen gebruiken in een omgeving die je werkgever heeft goedgekeurd.
