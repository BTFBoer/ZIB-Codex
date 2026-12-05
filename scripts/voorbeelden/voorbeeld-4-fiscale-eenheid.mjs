// Voorbeeld 4 "fiscale eenheid": holding met drie 100%-dochters (vastgoed, transport, uitzendbureau) in een fiscale
// eenheid voor de vennootschapsbelasting. De vpb wordt via rekening-courant met de holding verrekend; de vastgoeddochter
// verhuurt het depot aan de transportdochter. De holding staat in ZIB met geconsolideerde cijfers, de dochters staan op
// "geconsolideerd". Kader Nationale-Nederlanden. Alles is fictief.
import { STANDAARD_PERIODEN, r100 } from './kern.mjs';

const H = 'ond_wb_holding';
const V = 'ond_wb_vastgoed';
const T = 'ond_wb_transport';
const F = 'ond_wb_flex';
const FE = 'fe_westerbeek';

/** Werkkapitaal op balansdatum uit omzet en inkoop van de periode (dagen herleid naar een heel jaar). */
function wk(omzet, inkoop, maanden, p) {
  const jo = (omzet * 12) / maanden;
  const ji = (inkoop * 12) / maanden;
  return {
    debiteuren: r100((jo * p.deb) / 365),
    vordOverig: p.vordOverig,
    klCrediteuren: r100((ji * p.cred) / 365),
    klLoonheffing: p.lh,
    klOB: p.klOB,
    klOverig: p.overig,
  };
}

// Transport: externe omzet en kosten; inhuur van chauffeurs bij Westerbeek Flex, huur van het depot en de management fee
// lopen via de stromen binnen de groep.
const transport = {
  2022: { omzet: 7800000, uitb: 780000, inhuur: 520000, lonen: 2260000, soc: 470000, pens: 215000, auto: 1980000, huis: 36000, huur: 175000, verk: 48000, kant: 58000, alg: 150000, fee: 220000, inv: { mvaOverig: 520000 }, opname: 400000, dividend: 150000, rc: -60000, fte: 46 },
  2023: { omzet: 8350000, uitb: 840000, inhuur: 560000, lonen: 2380000, soc: 500000, pens: 228000, auto: 2120000, huis: 38000, huur: 182000, verk: 52000, kant: 61000, alg: 158000, fee: 230000, inv: { mvaOverig: 560000, mvaMachines: 40000 }, opname: 450000, dividend: 200000, rc: -80000, fte: 48 },
  2024: { omzet: 8120000, uitb: 790000, inhuur: 600000, lonen: 2450000, soc: 515000, pens: 236000, auto: 2090000, huis: 40000, huur: 189000, verk: 54000, kant: 63000, alg: 165000, fee: 235000, inv: { mvaOverig: 430000 }, opname: 350000, dividend: 0, rc: -120000, fte: 49 },
  2025: { omzet: 8700000, uitb: 860000, inhuur: 620000, lonen: 2560000, soc: 540000, pens: 246000, auto: 2180000, huis: 41000, huur: 195000, verk: 57000, kant: 66000, alg: 172000, fee: 245000, inv: { mvaOverig: 620000, mvaMachines: 60000 }, opname: 500000, dividend: 150000, rc: -90000, fte: 50 },
  2026: { omzet: 6720000, uitb: 650000, inhuur: 480000, lonen: 1980000, soc: 418000, pens: 190000, auto: 1650000, huis: 32000, huur: 150000, verk: 44000, kant: 51000, alg: 132000, fee: 187500, inv: { mvaOverig: 380000 }, opname: 300000, dividend: 200000, rc: -140000, fte: 51 },
};
// Uitzendbureau: externe omzet plus de inhuur door Westerbeek Transport (zie transport.inhuur). 2024: verlies door minder
// vraag en een afgeboekte debiteur. gRekening: saldo op de G-rekening (ketenaansprakelijkheid), niet vrij beschikbaar.
const flex = {
  2022: { omzet: 2080000, lonen: 1880000, soc: 345000, pens: 42000, huis: 24000, auto: 19000, verk: 46000, kant: 22000, alg: 72000, fee: 60000, dividend: 60000, gRekening: 75000, fte: 6 },
  2023: { omzet: 2330000, lonen: 2080000, soc: 382000, pens: 46000, huis: 25000, auto: 20000, verk: 50000, kant: 23000, alg: 78000, fee: 60000, dividend: 80000, gRekening: 82000, fte: 6 },
  2024: { omzet: 1720000, lonen: 1730000, soc: 318000, pens: 39000, huis: 26000, auto: 20000, verk: 55000, kant: 24000, alg: 128000, fee: 60000, dividend: 0, gRekening: 64000, fte: 6 },
  2025: { omzet: 2010000, lonen: 1890000, soc: 347000, pens: 42000, huis: 26000, auto: 21000, verk: 52000, kant: 24000, alg: 80000, fee: 60000, dividend: 0, gRekening: 78000, fte: 6 },
  2026: { omzet: 1610000, lonen: 1500000, soc: 276000, pens: 33000, huis: 20000, auto: 16000, verk: 40000, kant: 18000, alg: 60000, fee: 45000, dividend: 40000, gRekening: 85000, fte: 6 },
};
// Vastgoed: verhuurt het depot (terrein, loods, werkplaats en kantoor) aan Westerbeek Transport.
const vastgoed = {
  2022: { alg: 21000, onderhoud: 14000, afs: 33750, dividend: 30000 },
  2023: { alg: 22000, onderhoud: 16000, afs: 33750, dividend: 30000 },
  2024: { alg: 23000, onderhoud: 12000, afs: 33750, dividend: 0, inv: { mvaMachines: 165000 } },
  2025: { alg: 24000, onderhoud: 18000, afs: 33750, dividend: 20000 },
  2026: { alg: 18500, onderhoud: 11000, afs: 25300, dividend: 20000 },
};
// Holding: loon en auto van de DGA; management fees van transport en uitzendbureau; hoofd van de fiscale eenheid.
const holding = {
  2022: { loon: 120000, soc: 4800, pens: 14000, auto: 17000, alg: 26000, dividend: 40000 },
  2023: { loon: 126000, soc: 4800, pens: 14000, auto: 17000, alg: 26000, dividend: 50000, bijtelling: 8900 },
  2024: { loon: 132000, soc: 4800, pens: 14500, auto: 17500, alg: 27000, dividend: 60000, bijtelling: 9100 },
  2025: { loon: 138000, soc: 5000, pens: 15000, auto: 18000, alg: 28000, dividend: 60000, bijtelling: 9300 },
  2026: { loon: 108000, soc: 3750, pens: 11250, auto: 13500, alg: 21000, dividend: 70000, bijtelling: 7050 },
};

export function voorbeeldFiscaleEenheid() {
  const per = STANDAARD_PERIODEN;
  const jaren = (fn) => Object.fromEntries(per.map((p) => [p.sleutel, fn(p.sleutel, p.maanden)]));
  const ondernemingen = [
    {
      id: V, naam: 'Westerbeek Vastgoed B.V.', rechtsvorm: 'BV', kvk: '00001532', startdatum: '2004-01-01', geconsolideerd: true,
      sbi: '68.20 Verhuur van eigen of geleasd onroerend goed', activiteit: 'Eigenaar van het depot aan de Transportweg; verhuurt het aan Westerbeek Transport B.V.',
      adres: 'Transportweg 12, 7600 AA Almelo', perioden: per,
      aandeelhouders: [{ id: H, naam: 'Westerbeek Holding B.V.', pct: 100 }],
      opening: { vaste: { mvaGebouwen: 1950000 }, liquide: 120000, wk: { klOverig: 9000 }, ev: { evKapitaal: 18000 } },
      leningen: [{ id: 'len_wb_hyp', naam: 'Hypothecaire lening depot Transportweg', key: 'llLeningen', detail: 'hypothecair', rentePct: 3.4, saldo: 1180000, aflossingPerJaar: 60000 }],
      afschrijving: { mvaMachines: 0.1 },
      jaren: jaren((k) => {
        const x = vastgoed[k];
        return {
          vw: { algemeneKosten: x.alg },
          vwDetail: { huisvesting: { onderhoud: x.onderhoud } },
          icStromen: [{ soort: 'huur', naar: T, bedrag: transport[k].huur, omschrijving: 'Huur depot' }],
          ...(x.inv ? { investeringen: x.inv } : {}),
          afschrijving: { mvaGebouwen: x.afs },
          wk: { klOverig: 9000 },
          dividend: x.dividend,
        };
      }),
    },
    {
      id: T, naam: 'Westerbeek Transport B.V.', rechtsvorm: 'BV', kvk: '00001533', startdatum: '2004-01-01', geconsolideerd: true,
      sbi: '49.41 Goederenvervoer over de weg', activiteit: 'Nationaal en internationaal wegtransport van gekoeld en verpakt stukgoed', medewerkers: 50,
      adres: 'Transportweg 12, 7600 AA Almelo', perioden: per,
      aandeelhouders: [{ id: H, naam: 'Westerbeek Holding B.V.', pct: 100 }],
      opening: {
        vaste: { mvaMachines: 180000, mvaOverig: 2650000 },
        wk: { debiteuren: 940000, vordOverig: 85000, klCrediteuren: 260000, klLoonheffing: 205000, klOB: 95000, klOverig: 270000 },
        liquide: 280000,
        ev: { evKapitaal: 18000 },
      },
      leningen: [{ id: 'len_wb_trucks', naam: 'Financiering trucks en trailers (huisbank)', key: 'llKrediet', rentePct: 5.1, saldo: 1650000, aflossingPerJaar: 420000,
        opnames: Object.fromEntries(per.map((p) => [p.sleutel, transport[p.sleutel].opname])) }],
      afschrijving: { mvaMachines: 0.1, mvaOverig: 0.16 },
      kredietLimiet: 500000,
      jaren: jaren((k, mnd) => {
        const x = transport[k];
        return {
          vw: { omzet: x.omzet, uitbesteedWerk: x.uitb, lonen: x.lonen, socialeLasten: x.soc, pensioenlasten: x.pens, autokosten: x.auto,
            huisvesting: x.huis, verkoopkosten: x.verk, kantoorkosten: x.kant, algemeneKosten: x.alg },
          investeringen: x.inv,
          wk: wk(x.omzet, x.uitb + x.auto, mnd, { deb: 44, cred: 34, vordOverig: 88000, lh: Math.round(x.lonen / 12 / 100) * 100 + 15000, klOB: 98000, overig: 280000 }),
          ic: { [H]: x.rc },
          dividend: x.dividend,
          fte: x.fte,
        };
      }),
    },
    {
      id: F, naam: 'Westerbeek Flex B.V.', rechtsvorm: 'BV', kvk: '00001534', startdatum: '2014-09-01', geconsolideerd: true,
      sbi: '78.20 Uitzendbureaus', activiteit: 'Uitzenden van chauffeurs en logistiek personeel; levert ook chauffeurs aan Westerbeek Transport B.V.', medewerkers: 6,
      adres: 'Transportweg 14, 7600 AA Almelo', perioden: per,
      aandeelhouders: [{ id: H, naam: 'Westerbeek Holding B.V.', pct: 100 }],
      opening: {
        vaste: { mvaOverig: 25000 },
        wk: { debiteuren: 360000, vordOverig: 20000, klCrediteuren: 30000, klLoonheffing: 140000, klOB: 85000, klOverig: 120000 },
        liquide: 180000, gRekening: 70000,
        ev: { evKapitaal: 18000 },
      },
      afschrijving: { mvaOverig: 0.2 },
      kredietLimiet: 150000,
      jaren: jaren((k, mnd) => {
        const x = flex[k];
        return {
          vw: { omzet: x.omzet, lonen: x.lonen, socialeLasten: x.soc, pensioenlasten: x.pens, huisvesting: x.huis, autokosten: x.auto,
            verkoopkosten: x.verk, kantoorkosten: x.kant, algemeneKosten: x.alg },
          icStromen: [{ soort: 'goederen', naar: T, bedrag: transport[k].inhuur, kostenpost: 'uitbesteedWerk', omschrijving: 'Inhuur chauffeurs' }],
          investeringen: { mvaOverig: { 2023: 12000, 2025: 15000 }[k] || 0 },
          wk: wk(x.omzet, 0, mnd, { deb: 52, cred: 0, vordOverig: 22000, lh: Math.round(x.lonen / 12 / 100) * 100, klOB: 90000, overig: 130000 }),
          gRekening: x.gRekening,
          dividend: x.dividend,
          fte: x.fte,
        };
      }),
    },
    {
      id: H, naam: 'Westerbeek Holding B.V.', rechtsvorm: 'BV', kvk: '00001531', startdatum: '2004-01-01', loonAanvrager: true, zibGeconsolideerd: true,
      sbi: '64.21 Financiële holdings', activiteit: 'Houdstermaatschappij en directie van de groep; moedermaatschappij van de fiscale eenheid; maakt een geconsolideerde jaarrekening',
      adres: 'Transportweg 12, 7600 AA Almelo', perioden: per,
      aandeelhouders: [{ naam: 'H.J. Westerbeek', pct: 100, dga: true }],
      opening: { liquide: 420000, wk: { klOverig: 12000 }, ev: { evKapitaal: 45000 } },
      renteTegoed: 0.01,
      jaren: jaren((k) => {
        const x = holding[k];
        return {
          vw: { salarisDGA: x.loon, socialeLasten: x.soc, pensioenlasten: x.pens, autokosten: x.auto, algemeneKosten: x.alg },
          icStromen: [
            { soort: 'fee', naar: T, bedrag: transport[k].fee, omschrijving: 'Management fee' },
            { soort: 'fee', naar: F, bedrag: flex[k].fee, omschrijving: 'Management fee' },
          ],
          wk: { klOverig: 12000 },
          dividend: x.dividend,
          ...(x.bijtelling ? { bijtelling: x.bijtelling } : {}),
        };
      }),
    },
  ];
  const icLeningen = [
    { id: 'il_wb_zon', naam: 'Lening Westerbeek Holding aan Westerbeek Vastgoed (zonnepanelen en laadpalen)', van: H, naar: V, keyVan: 'fvaGroep', keyNaar: 'llGroep',
      rentePct: 4, opnames: { 2024: 150000 }, aflossingPerJaar: 15000, aflossingen: { 2024: 0 } },
  ];
  return {
    sleutel: 'fiscale-eenheid', nummer: '0153', kader: 'NN', label: 'Nationale-Nederlanden', kantoor: 'adv_demo_vandijk',
    titel: 'holding met drie dochters (vastgoed, transport en uitzendbureau) in een fiscale eenheid',
    aanvrager: { voorletters: 'H.J.', achternaam: 'Westerbeek', geslacht: 'M', geboortedatum: '1971-03-14', woonplaats: 'Almelo' },
    accountant: { naam: 'Kanaalzicht Accountants', plaats: 'Almelo', kvk: '00009531', soort: 'controleverklaring bij de geconsolideerde jaarrekening van de holding' },
    box3: { 2023: 42000, 2024: 48000, 2025: 55000 },
    ondernemingen, icLeningen,
    fiscaleEenheden: [{ id: FE, moeder: H, leden: [V, T, F] }],
    consolidaties: [{ moeder: H, leden: [V, T, F], naam: 'Westerbeek Holding B.V. (geconsolideerd)' }],
    gebeurtenissen: [
      'Westerbeek Holding B.V. vormt met haar drie dochters een fiscale eenheid voor de vennootschapsbelasting. De holding doet één aangifte en betaalt de vennootschapsbelasting van de hele groep. Elke dochter betaalt haar aandeel via de rekening-courant met de holding.',
      'Westerbeek Vastgoed B.V. verhuurt het depot aan de Transportweg aan Westerbeek Transport B.V. Westerbeek Flex B.V. levert chauffeurs aan Westerbeek Transport B.V. Beide stromen vallen in de geconsolideerde jaarrekening weg.',
      'In 2024 heeft Westerbeek Vastgoed B.V. zonnepanelen en laadpalen op het depot geplaatst, gefinancierd met een lening van de holding (€ 150.000, 4%).',
    ],
    structuur: 'H.J. Westerbeek\n    > 100% Westerbeek Holding B.V. (moedermaatschappij fiscale eenheid; geconsolideerde jaarrekening)\n        > 100% Westerbeek Vastgoed B.V. (geconsolideerd)\n        > 100% Westerbeek Transport B.V. (geconsolideerd)\n        > 100% Westerbeek Flex B.V. (geconsolideerd)',
    leerpunten,
  };
}

/** Waar let je op? Met de bedragen die ZIB zelf berekent (zie voorbeelden.mjs). */
function leerpunten({ model, consolidaties, zib, euro }) {
  const r = (id, k) => model.ond.get(id).res[k];
  const e25 = r(H, 2025).fiscaal.eenheid;
  const naam = (id) => model.ond.get(id).naam.replace(' B.V.', '');
  const delen = e25.leden.filter((id) => id !== H).map((id) => `${naam(id)} ${euro(r(id, 2025).fiscaal.vpb)}`).join(', ');
  const flex24 = r(F, 2024);
  const cons = consolidaties[0].perioden[2025];
  const elim = (soort) => cons.eliminaties.filter((x) => x.soort === soort).reduce((s, x) => s + x.bedrag, 0);
  const evCons = cons.totalen.balans.EV;
  const evHolding = r(H, 2025).totalen.balans.EV;
  const solv = Math.round((evCons / cons.totalen.balans.TA) * 100);
  const g25 = r(F, 2025).balans.liquideNietVrij || 0;
  const b = zib.beleid || {};
  const reeks = [2023, 2024, 2025].map((k) => b.perJaar?.[k]);
  const alleenLoon = reeks.every((x, i) => x === holding[2023 + i].loon - (i === 2 ? holding[2025].bijtelling : 0));
  const div = [2023, 2024, 2025].map((k) => euro(holding[k].dividend)).join(', ');
  return [
    `Westerbeek Holding vormt met haar drie dochters een fiscale eenheid voor de vennootschapsbelasting. De holding doet één aangifte over het totaal: belastbaar bedrag 2025 ${euro(e25.belastbaar)}, vpb ${euro(e25.vpb)} (19% tot € 200.000 en 25,8% daarboven). De holding verdeelt die vpb naar rato van het belastbare bedrag (${delen}, holding zelf ${euro(r(H, 2025).fiscaal.vpb)}) en verrekent het via de rekening-courant. Alleen de holding heeft een schuld aan de Belastingdienst (${euro(r(H, 2025).balans.klVPB || 0)} eind 2025). Elke dochter is wel hoofdelijk aansprakelijk voor de vpb van de hele fiscale eenheid.`,
    `Westerbeek Flex leed in 2024 een verlies van ${euro(-flex24.totalen.vw.RVB)} vóór belasting. Binnen de fiscale eenheid is dat verlies meteen verrekend met de winst van de andere vennootschappen: Flex kreeg een negatieve vpb van ${euro(-flex24.fiscaal.vpb)} (een belastingvoordeel via de rekening-courant). Het nettoverlies is daardoor ${euro(-flex24.totalen.vw.NW)}. Kijk bij een fiscale eenheid dus naar de vpb per vennootschap, niet alleen naar het resultaat vóór belasting.`,
    `De holding staat in InCoyle met de geconsolideerde cijfers: omzet 2025 ${euro(cons.totalen.vw.OMZET)}, eigen vermogen ${euro(evCons)} (solvabiliteit ${solv}%). Dat eigen vermogen is gelijk aan dat van de holding zelf (${euro(evHolding)}), omdat de holding haar dochters tegen nettovermogenswaarde waardeert. De huur van het depot (${euro(elim('huur'))}), de inhuur van chauffeurs (${euro(elim('goederen'))}), de management fees (${euro(elim('fee'))}) en de rente op de lening aan Vastgoed (${euro(elim('rente'))}) vallen weg. De drie dochters staan op "geconsolideerd" en tellen niet nog een keer mee.`,
    `Westerbeek Flex is een uitzendbureau met een G-rekening: ${euro(g25)} van de liquide middelen (eind 2025) is niet vrij beschikbaar. Dat bedrag staat in de balans onder "waarvan niet ter vrije beschikking". Tel het niet mee als vrije liquiditeit.`,
    `Nationale-Nederlanden rekent zelf alleen voor één IB-onderneming. Voor deze DGA-structuur stelt een rekenexpert het inkomen vast met een inkomensverklaring (IKV). Ter vergelijking toont InCoyle het NHG-referentiebedrag op basis van de jaarinkomens 2023-2025 (${reeks.map(euro).join(', ')}), met het plafond van het laatste jaar. De NHG-referentie bedraagt ${euro(b.indicatie)}.${alleenLoon ? ` Die jaarinkomens zijn het loon van de DGA uit de holding (2025 na aftrek van de bijtelling van ${euro(holding[2025].bijtelling)}); het dividend aan de DGA (${div}) zit er niet in.` : ''} De status blijft attentie tot de IKV met bedrag, datum en opsteller is geregistreerd.`,
  ];
}
