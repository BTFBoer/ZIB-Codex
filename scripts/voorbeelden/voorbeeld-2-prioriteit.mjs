// Voorbeeld 2 "prioriteit": de holding van de aanvraagster heeft 30% van de gewone aandelen en alle prioriteitsaandelen
// van een kaasgroep (zeggenschap). Twee andere familieholdings hebben elk 35%. De groep heeft een productie- en een
// handelsbedrijf en maakt een geconsolideerde jaarrekening. Kader ABN AMRO. Alles is fictief.
import { STANDAARD_PERIODEN, r100 } from './kern.mjs';

const H = 'ond_rv_holding';
const G = 'ond_rv_groep';
const M = 'ond_rv_makerij';
const K = 'ond_rv_handel';
const BROER = 'K. Rietveld Holding B.V.';
const ZUS = 'J. Rietveld Beheer B.V.';

function wk(omzet, inkoop, maanden, p) {
  const jo = (omzet * 12) / maanden;
  const ji = (inkoop * 12) / maanden;
  return {
    voorraden: r100((ji * p.voorraad) / 365),
    debiteuren: r100((jo * p.deb) / 365),
    vordOB: p.ob,
    vordOverig: p.vordOverig,
    klCrediteuren: r100((ji * p.cred) / 365),
    klLoonheffing: p.lh,
    klOverig: p.overig,
  };
}

/** Kosten die per jaar in dezelfde verhouding meebewegen; per jaar expliciet ingevuld voor de leesbaarheid. */
const makerij = {
  2022: { ext: 10000000, ic: 4200000, inkoop: 9000000, lonen: 1780000, soc: 370000, pens: 150000, huis: 460000, auto: 110000, verk: 210000, kant: 50000, alg: 230000, fee: 560000 },
  2023: { ext: 11000000, ic: 4600000, inkoop: 9850000, lonen: 1880000, soc: 395000, pens: 160000, huis: 520000, auto: 115000, verk: 225000, kant: 52000, alg: 240000, fee: 580000 },
  2024: { ext: 10600000, ic: 4400000, inkoop: 9300000, lonen: 1960000, soc: 410000, pens: 168000, huis: 480000, auto: 118000, verk: 230000, kant: 54000, alg: 250000, fee: 590000 },
  2025: { ext: 11500000, ic: 4700000, inkoop: 10050000, lonen: 2050000, soc: 430000, pens: 176000, huis: 470000, auto: 122000, verk: 240000, kant: 56000, alg: 262000, fee: 610000 },
  2026: { ext: 8900000, ic: 3600000, inkoop: 7800000, lonen: 1590000, soc: 335000, pens: 137000, huis: 350000, auto: 94000, verk: 185000, kant: 43000, alg: 200000, fee: 470000 },
};
const handel = {
  2022: { omzet: 21500000, inkoop: 13750000, uitb: 480000, lonen: 920000, soc: 190000, pens: 70000, huis: 380000, auto: 90000, verk: 260000, kant: 40000, alg: 150000, fee: 340000 },
  2023: { omzet: 23400000, inkoop: 15050000, uitb: 520000, lonen: 980000, soc: 205000, pens: 74000, huis: 395000, auto: 95000, verk: 280000, kant: 42000, alg: 158000, fee: 350000 },
  2024: { omzet: 22600000, inkoop: 14600000, uitb: 505000, lonen: 1010000, soc: 212000, pens: 77000, huis: 405000, auto: 97000, verk: 275000, kant: 43000, alg: 162000, fee: 355000 },
  2025: { omzet: 24800000, inkoop: 16050000, uitb: 545000, lonen: 1060000, soc: 223000, pens: 81000, huis: 415000, auto: 101000, verk: 295000, kant: 45000, alg: 168000, fee: 365000 },
  2026: { omzet: 19200000, inkoop: 12450000, uitb: 420000, lonen: 830000, soc: 175000, pens: 63000, huis: 318000, auto: 78000, verk: 228000, kant: 35000, alg: 130000, fee: 280000 },
};
const groep = {
  2022: { lonen: 230000, soc: 41000, pens: 18000, feeH: 240000, feeBroer: 180000, alg: 60000, huis: 30000, dividend: 400000 },
  2023: { lonen: 240000, soc: 43000, pens: 19000, feeH: 250000, feeBroer: 185000, alg: 62000, huis: 31000, dividend: 450000 },
  2024: { lonen: 250000, soc: 45000, pens: 20000, feeH: 260000, feeBroer: 190000, alg: 64000, huis: 32000, dividend: 450000 },
  2025: { lonen: 262000, soc: 47000, pens: 21000, feeH: 270000, feeBroer: 195000, alg: 66000, huis: 33000, dividend: 500000 },
  2026: { lonen: 203000, soc: 37000, pens: 16000, feeH: 207000, feeBroer: 150000, alg: 50000, huis: 25000, dividend: 500000 },
};
// Dividenden worden vastgesteld in de aandeelhoudersvergadering van juni (over het vorige boekjaar); de tussentijdse
// cijfers 2026 (januari t/m september) bevatten dus al de uitkeringen van 2026.
const holding = {
  2022: { loon: 132000, soc: 4400, pens: 12000, auto: 16000, alg: 7000, dividend: 60000 },
  2023: { loon: 138000, soc: 4600, pens: 12000, auto: 16500, alg: 7200, dividend: 80000, bijtelling: 9400 },
  2024: { loon: 144000, soc: 4800, pens: 12500, auto: 17000, alg: 7400, dividend: 80000, bijtelling: 9600, effecten: 200000 },
  2025: { loon: 150000, soc: 5000, pens: 13000, auto: 17500, alg: 7600, dividend: 100000, bijtelling: 9800, coupon: 5000 },
  2026: { loon: 117000, soc: 3900, pens: 9750, auto: 13500, alg: 5800, dividend: 100000, bijtelling: 7350, coupon: 3750 },
};
const sdiv = { 2022: { [M]: 300000, [K]: 150000 }, 2023: { [M]: 350000, [K]: 200000 }, 2024: { [M]: 300000, [K]: 150000 }, 2025: { [M]: 400000, [K]: 200000 }, 2026: { [M]: 400000, [K]: 200000 } };
const icHandel = { 2022: 410000, 2023: 450000, 2024: 430000, 2025: 470000, 2026: 480000 };

export function voorbeeldPrioriteit() {
  const per = STANDAARD_PERIODEN;
  const jaren = (fn) => Object.fromEntries(per.map((p) => [p.sleutel, fn(p.sleutel, p.maanden)]));
  const ondernemingen = [
    {
      id: M, naam: 'Rietveld Kaasmakerij B.V.', rechtsvorm: 'BV', kvk: '00001513', startdatum: '1987-04-01',
      sbi: '10.51 Zuivelfabrieken', activiteit: 'Productie van Goudse en boerenkaas', medewerkers: 41, geconsolideerd: true,
      adres: 'Weteringdijk 4, 3440 AA Woerden', perioden: per,
      aandeelhouders: [{ id: G, naam: 'Rietveld Kaasgroep B.V.', pct: 100 }],
      opening: {
        vaste: { mvaGebouwen: 4600000, mvaMachines: 2900000, mvaOverig: 300000 },
        wk: { voorraden: 1450000, debiteuren: 1050000, vordOB: 120000, vordOverig: 80000, klCrediteuren: 1240000, klLoonheffing: 110000, klOverig: 250000 },
        ic: { [K]: 380000 },
        liquide: 450000,
        ev: { evKapitaal: 45000, evAgio: 0 },
      },
      leningen: [
        { id: 'len_rv_hyp', naam: 'Hypothecaire lening productielocatie', key: 'llLeningen', detail: 'hypothecair', rentePct: 3.9, saldo: 3200000, aflossingPerJaar: 200000 },
        { id: 'len_rv_mach', naam: 'Investeringskrediet kaasmakerijlijn', key: 'llKrediet', rentePct: 4.6, saldo: 1100000, aflossingPerJaar: 220000 },
      ],
      afschrijving: { mvaGebouwen: 0.04, mvaMachines: 0.12, mvaOverig: 0.2 },
      kredietLimiet: 750000,
      jaren: jaren((k, mnd) => {
        const x = makerij[k];
        return {
          vw: { omzet: x.ext, inkoopwaarde: x.inkoop, lonen: x.lonen, socialeLasten: x.soc, pensioenlasten: x.pens, huisvesting: x.huis,
            autokosten: x.auto, verkoopkosten: x.verk, kantoorkosten: x.kant, algemeneKosten: x.alg },
          icStromen: [{ soort: 'goederen', naar: K, bedrag: x.ic }],
          investeringen: { 2022: { mvaMachines: 450000 }, 2023: { mvaMachines: 380000 }, 2024: { mvaGebouwen: 600000, mvaMachines: 250000 }, 2025: { mvaMachines: 520000, mvaOverig: 90000 }, 2026: { mvaMachines: 300000 } }[k],
          wk: wk(x.ext + x.ic, x.inkoop, mnd, { voorraad: 60, deb: 32, cred: 50, ob: 120000, vordOverig: 85000, lh: 115000, overig: 260000 }),
          ic: { [K]: icHandel[k] },
          dividend: sdiv[k][M] || 0,
          fte: 41,
        };
      }),
    },
    {
      id: K, naam: 'Rietveld Kaashandel B.V.', rechtsvorm: 'BV', kvk: '00001514', startdatum: '2001-01-01',
      sbi: '46.33 Groothandel in zuivelproducten, eieren en spijsoliën en -vetten', activiteit: 'Rijping, verpakking en export van kaas', medewerkers: 18, geconsolideerd: true,
      adres: 'Rijnkade 112, 3440 AB Woerden', perioden: per,
      aandeelhouders: [{ id: G, naam: 'Rietveld Kaasgroep B.V.', pct: 100 }],
      opening: {
        vaste: { mvaOverig: 350000 },
        wk: { voorraden: 4200000, debiteuren: 2900000, vordOB: 200000, vordOverig: 60000, klCrediteuren: 1600000, klLoonheffing: 60000, klOverig: 180000 },
        ic: { [M]: -380000 },
        krediet: 3100000,
        ev: { evKapitaal: 18000, evAgio: 0 },
      },
      afschrijving: { mvaOverig: 0.2 },
      renteKrediet: 0.045,
      kredietLimiet: 4500000,
      jaren: jaren((k, mnd) => {
        const x = handel[k];
        return {
          vw: { omzet: x.omzet, inkoopwaarde: x.inkoop, uitbesteedWerk: x.uitb, lonen: x.lonen, socialeLasten: x.soc, pensioenlasten: x.pens,
            huisvesting: x.huis, autokosten: x.auto, verkoopkosten: x.verk, kantoorkosten: x.kant, algemeneKosten: x.alg },
          investeringen: { mvaOverig: { 2022: 60000, 2023: 85000, 2024: 70000, 2025: 95000, 2026: 40000 }[k] },
          wk: wk(x.omzet, x.inkoop + makerij[k].ic, mnd, { voorraad: 95, deb: 48, cred: 30, ob: 210000, vordOverig: 65000, lh: 65000, overig: 190000 }),
          dividend: sdiv[k][K] || 0,
          fte: 18,
        };
      }),
    },
    {
      id: G, naam: 'Rietveld Kaasgroep B.V.', rechtsvorm: 'BV', kvk: '00001512', startdatum: '1998-07-01', zeggenschap: true, zibGeconsolideerd: true,
      sbi: '64.21 Financiële holdings', activiteit: 'Groepsmaatschappij (management, financiën en kwaliteit); maakt een geconsolideerde jaarrekening', medewerkers: 3,
      adres: 'Weteringdijk 4, 3440 AA Woerden', perioden: per,
      aandeelhouders: [
        { id: H, naam: 'E.M. Rietveld Holding B.V.', pct: 30, zeggenschap: true, toelichting: '30% van de gewone aandelen en alle prioriteitsaandelen' },
        { naam: BROER, pct: 35 },
        { naam: ZUS, pct: 35 },
      ],
      opening: { liquide: 150000, wk: { klOverig: 20000 }, ev: { evKapitaal: 100000, evAgio: 400000 } },
      renteTegoed: 0.01,
      jaren: jaren((k) => {
        const x = groep[k];
        return {
          // Management fee aan de holding van de broer (medebestuurder); de fee aan de holding van de aanvraagster komt uit icStromen.
          vw: { lonen: x.lonen, salarisDGA: x.feeBroer, socialeLasten: x.soc, pensioenlasten: x.pens, algemeneKosten: x.alg, huisvesting: x.huis },
          icStromen: [
            { soort: 'fee', naar: M, bedrag: makerij[k].fee, kostenpost: 'overigeKosten', omschrijving: 'Managementvergoeding groep' },
            { soort: 'fee', naar: K, bedrag: handel[k].fee, kostenpost: 'overigeKosten', omschrijving: 'Managementvergoeding groep' },
          ],
          dividend: x.dividend,
          fte: 3,
        };
      }),
    },
    {
      id: H, naam: 'E.M. Rietveld Holding B.V.', rechtsvorm: 'BV', kvk: '00001511', startdatum: '2009-03-01', loonAanvrager: true,
      sbi: '64.21 Financiële holdings', activiteit: 'Persoonlijke holding; bestuurder van Rietveld Kaasgroep B.V.',
      adres: 'Molenvliet 33, 3440 AC Woerden', perioden: per,
      aandeelhouders: [{ naam: 'E.M. Rietveld', pct: 100, dga: true }],
      opening: { liquide: 210000, wk: { klOverig: 3000 }, ev: { evKapitaal: 18000, evAgio: 0 } },
      renteTegoed: 0.01,
      jaren: jaren((k) => {
        const x = holding[k];
        return {
          vw: { salarisDGA: x.loon, socialeLasten: x.soc, pensioenlasten: x.pens, autokosten: x.auto, algemeneKosten: x.alg },
          ...(x.coupon ? { vwDetail: { financieleBaten: { overig: x.coupon } } } : {}),
          icStromen: [{ soort: 'fee', naar: G, bedrag: groep[k].feeH }],
          ...(x.effecten ? { effecten: { aankoop: x.effecten } } : {}),
          dividend: x.dividend,
          ...(x.bijtelling ? { bijtelling: x.bijtelling } : {}),
        };
      }),
    },
  ];
  return {
    sleutel: 'prioriteit', nummer: '0151', kader: 'ABN', label: 'ABN AMRO', kantoor: 'adv_demo_westland',
    titel: '30% van de gewone aandelen en alle prioriteitsaandelen in een kaasgroep',
    aanvrager: { voorletters: 'E.M.', achternaam: 'Rietveld', geslacht: 'V', geboortedatum: '1979-09-02', woonplaats: 'Woerden' },
    extra: { afdeling: 'IMV' },
    instellingen: { abnDividend: { uitgekeerd: true, nietUitgekeerd: false, kasstroomBevestigd: false } },
    accountant: { naam: 'Weidegang Accountants', plaats: 'Woerden', kvk: '00009511', soort: 'controleverklaring (groep) en samenstellingsverklaring (holding)' },
    box3: { 2023: 85000, 2024: 120000, 2025: 165000 },
    ondernemingen,
    consolidaties: [{ moeder: G, leden: [M, K], naam: 'Rietveld Kaasgroep B.V. (geconsolideerd)' }],
    gebeurtenissen: [
      'Het geplaatst kapitaal van Rietveld Kaasgroep B.V. bestaat uit gewone aandelen en prioriteitsaandelen. De prioriteitsaandelen geven het recht om de bestuurders voor te dragen en om de winstbestemming vast te stellen; ze delen niet mee in de winst boven 5% van het nominale bedrag.',
      'E.M. Rietveld Holding B.V. houdt 30% van de gewone aandelen en alle prioriteitsaandelen; K. Rietveld Holding B.V. en J. Rietveld Beheer B.V. houden elk 35% van de gewone aandelen.',
      'Rietveld Kaasmakerij B.V. levert een deel van haar productie tegen marktprijzen aan Rietveld Kaashandel B.V.; deze leveringen vallen in de geconsolideerde jaarrekening weg.',
    ],
    organogram: {
      knopen: [
        { id: 'k_broer', soort: 'bv', naam: BROER, toelichting: 'Holding van de broer (productiedirecteur); 35% van de gewone aandelen; factureert een management fee aan de groep' },
        { id: 'k_zus', soort: 'bv', naam: ZUS, toelichting: 'Holding van de zus (niet actief in het bedrijf); 35% van de gewone aandelen' },
      ],
      lijnen: [
        { id: 'l1', van: 'k_broer', naar: G, pct: 35, soort: 'aandelen' },
        { id: 'l2', van: 'k_zus', naar: G, pct: 35, soort: 'aandelen' },
      ],
    },
    structuur: 'E.M. Rietveld\n    > 100% E.M. Rietveld Holding B.V.\n        > 30% Rietveld Kaasgroep B.V. (gewone aandelen) en alle prioriteitsaandelen (zeggenschap)\n            > 100% Rietveld Kaasmakerij B.V. (geconsolideerd)\n            > 100% Rietveld Kaashandel B.V. (geconsolideerd)\n    35% K. Rietveld Holding B.V. en 35% J. Rietveld Beheer B.V. (gewone aandelen)',
    leerpunten,
  };
}

/** Waar let je op? Met de bedragen die ZIB zelf berekent (zie voorbeelden.mjs). */
function leerpunten({ model, consolidaties, zib, euro }) {
  const a = (id) => zib.ondernemingen.find((x) => x.id === id);
  const g = a(G);
  const cons = consolidaties[0].perioden[2025];
  const elimGoederen = cons.eliminaties.filter((x) => x.soort === 'goederen').reduce((s, x) => s + x.bedrag, 0);
  const elimFees = cons.eliminaties.filter((x) => x.soort === 'fee').reduce((s, x) => s + x.bedrag, 0);
  const r = (id, k) => model.ond.get(id).res[k];
  const feeH = r(H, 2025).geld.feeOntvangen[G];
  const loon = holding[2025].loon;
  const divG = r(G, 2025).fr.dividendGedeclareerd;
  const divH = r(H, 2025).geld.dividendOntvangen[G];
  const p = zib.inkomen.perOnderneming.find((x) => x.id === H);
  const ontvangen = [2023, 2024, 2025].map((k) => euro(r(H, k).geld.dividendOntvangen[G] || 0)).join(', ');
  const uitgekeerd = [2023, 2024, 2025].map((k) => euro(r(H, k).fr.dividendGedeclareerd)).join(', ');
  const krediet = r(K, 2025).balans.klKrediet || 0;
  const solv = Math.round((cons.totalen.balans.EV / cons.totalen.balans.TA) * 100);
  return [
    `E.M. Rietveld Holding heeft 30% van de gewone aandelen, maar ook alle prioriteitsaandelen. Die geven het recht om de bestuurders voor te dragen en de winstbestemming vast te stellen. Daarom staat bij Rietveld Kaasgroep "zeggenschap" aan: InCoyle behandelt de groep als beheerst (${g.zeggenschap ? 'zeggenschap via de keten' : 'geen zeggenschap'}), met een economisch belang van ${Math.round((g.belangEconomisch ?? 0.3) * 100)}%. Leg de statuten met de rechten van de prioriteitsaandelen in het dossier.`,
    `Rietveld Kaasgroep staat in InCoyle met de geconsolideerde cijfers: omzet 2025 ${euro(cons.totalen.vw.OMZET)}. De leveringen van de kaasmakerij aan de kaashandel (${euro(elimGoederen)}) en de management fees binnen de groep (${euro(elimFees)}) vallen weg. De kaasmakerij en de kaashandel staan op "geconsolideerd" en tellen niet nog een keer mee. Het geconsolideerde eigen vermogen is gelijk aan dat van de groep zelf: ${euro(cons.totalen.balans.EV)} eind 2025.`,
    `Volg de geldstromen: de holding factureert de groep een management fee (${euro(feeH)} in 2025) en betaalt daaruit het loon van de DGA (${euro(loon)}). De groep keert elk jaar dividend uit; 30% gaat naar de holding (${euro(divH)} van ${euro(divG)} in 2025). Ook de holding van de broer factureert een management fee; die staat bij de groep onder salaris / management fee DGA.`,
    `ABN AMRO rekent met de BZI van de holding: gemiddeld DGA-inkomen ${euro(p.bziInkomen)} (loon min bijtelling) plus gemiddeld uitgekeerd dividend ${euro(p.bziDividend)} = ${euro(p.berekend)}. Het dividend aan de DGA (${uitgekeerd}) is gedekt door het dividend dat de holding van de groep ontvangt (${ontvangen}).`,
    `De kaashandel financiert de voorraad rijpende kaas met een rekening-courantkrediet van ${euro(krediet)} (eind 2025). Beoordeel de solvabiliteit en liquiditeit op de geconsolideerde balans (solvabiliteit ${solv}%), niet alleen op de balans van de holding.`,
  ];
}
