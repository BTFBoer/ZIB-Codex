// Voorbeeld 5 "gebroken boekjaar": boekjaar 1 juli t/m 30 juni. Een holding houdt een Nederlandse visgroothandel, die een
// Belgische BV (100%) en een Deense ApS (80%; 20% bij de lokale bedrijfsleider) heeft. De ApS lijdt verlies en heeft een
// negatief eigen vermogen. Sleutel van een jaar = het jaar waarin het boekjaar eindigt (jaren[2025] = 1-7-2024 t/m
// 30-6-2025). Het boekjaar dat eindigt op 30-6-2026 is definitief en het controlejaar. Kader Lloyds Bank. Alles is fictief.
import { periode, r100 } from './kern.mjs';

const H = 'ond_zm_beheer';
const N = 'ond_zm_trading';
const B = 'ond_zm_belgie';
const D = 'ond_zm_danmark';
const MANAGER = 'L. Mortensen';

/** Boekjaren 1 juli t/m 30 juni; 2022 is het vergelijkende jaar, 2023-2025 de toetsjaren, 2026 het controlejaar. */
const PERIODEN = [2022, 2023, 2024, 2025, 2026].map((y) => periode(y, `${y - 1}-07-01`, `${y}-06-30`));
const BOEKJAAR = (y) => `${y - 1}/${y}`;

function wk(omzet, inkoop, p) {
  return {
    voorraden: r100(((p.inkoopVoorraad ?? inkoop) * p.voorraad) / 365),
    debiteuren: r100((omzet * p.deb) / 365),
    vordOB: p.ob || 0,
    vordOverig: p.vordOverig,
    klCrediteuren: r100((inkoop * p.cred) / 365),
    klLoonheffing: p.lh,
    klOB: p.klOB || 0,
    klOverig: p.overig,
  };
}

// Noordzee Seafood Trading: externe omzet; de leveringen aan België en Denemarken lopen via de stromen binnen de groep.
// inkoop = alle inkoop (ook van de vis die naar de dochters gaat). loon = salaris DGA in het boekjaar (verhoging per 1 juli).
const trading = {
  2022: { omzet: 17800000, naarB: 2900000, naarD: 1100000, inkoop: 18300000, lonen: 1400000, soc: 292000, pens: 106000, huis: 262000, auto: 420000, verk: 182000, kant: 60000, alg: 222000, loon: 108000, inv: { mvaMachines: 150000 }, dividend: 100000, fte: 30 },
  2023: { omzet: 19500000, naarB: 3100000, naarD: 1250000, inkoop: 19970000, lonen: 1460000, soc: 305000, pens: 110000, huis: 270000, auto: 440000, verk: 190000, kant: 62000, alg: 230000, loon: 114000, inv: { mvaMachines: 220000, mvaOverig: 60000 }, dividend: 120000, fte: 31 },
  2024: { omzet: 20100000, naarB: 3300000, naarD: 1350000, inkoop: 20780000, lonen: 1520000, soc: 318000, pens: 115000, huis: 280000, auto: 455000, verk: 200000, kant: 64000, alg: 240000, loon: 120000, inv: { mvaMachines: 180000 }, dividend: 80000, fte: 32 },
  2025: { omzet: 21300000, naarB: 3500000, naarD: 1450000, inkoop: 22030000, lonen: 1590000, soc: 333000, pens: 120000, huis: 290000, auto: 470000, verk: 210000, kant: 66000, alg: 250000, loon: 126000, inv: { mvaMachines: 250000, mvaOverig: 80000 }, dividend: 150000, fte: 32 },
  2026: { omzet: 22200000, naarB: 3700000, naarD: 1500000, inkoop: 22990000, lonen: 1650000, soc: 346000, pens: 125000, huis: 300000, auto: 485000, verk: 220000, kant: 68000, alg: 260000, loon: 132000, inv: { mvaMachines: 200000 }, dividend: 150000, fte: 33 },
};
/** IB-aangifte per kalenderjaar: half het salaris van het boekjaar dat in dat jaar eindigt, half dat van het volgende. */
const LOON_VOLGEND_BOEKJAAR = 138000;
const loonKalender = (y) => (trading[y].loon + (trading[y + 1]?.loon ?? LOON_VOLGEND_BOEKJAAR)) / 2;
const BIJTELLING = 9800;

// België: verkoopkantoor en groothandel in Oostende; koopt het grootste deel bij Noordzee Seafood Trading.
const belgie = {
  2022: { omzet: 4800000, inkoop: 960000, lonen: 420000, soc: 115000, pens: 14000, huis: 88000, auto: 72000, verk: 42000, kant: 18000, alg: 58000, dividend: 0, fte: 9 },
  2023: { omzet: 5150000, inkoop: 1030000, lonen: 440000, soc: 120000, pens: 15000, huis: 90000, auto: 75000, verk: 44000, kant: 19000, alg: 60000, dividend: 80000, fte: 9 },
  2024: { omzet: 5450000, inkoop: 1080000, lonen: 460000, soc: 126000, pens: 15000, huis: 92000, auto: 78000, verk: 46000, kant: 19000, alg: 62000, dividend: 0, fte: 10 },
  2025: { omzet: 5800000, inkoop: 1150000, lonen: 482000, soc: 132000, pens: 16000, huis: 95000, auto: 81000, verk: 48000, kant: 20000, alg: 64000, dividend: 120000, fte: 10 },
  2026: { omzet: 6100000, inkoop: 1200000, lonen: 500000, soc: 137000, pens: 16000, huis: 98000, auto: 84000, verk: 50000, kant: 21000, alg: 66000, dividend: 120000, fte: 10 },
};
// Denemarken: verkoopkantoor in Hirtshals voor de Scandinavische retail; marktintroductie met verliezen tot en met 2025.
const danmark = {
  2022: { omzet: 1560000, inkoop: 100000, lonen: 220000, soc: 16000, huis: 44000, auto: 34000, verk: 48000, kant: 8000, alg: 26000, fte: 4 },
  2023: { omzet: 1740000, inkoop: 110000, lonen: 262000, soc: 19000, huis: 50000, auto: 38000, verk: 58000, kant: 9000, alg: 30000, fte: 5 },
  2024: { omzet: 1900000, inkoop: 120000, lonen: 280000, soc: 20000, huis: 52000, auto: 40000, verk: 60000, kant: 9000, alg: 32000, fte: 5 },
  2025: { omzet: 2080000, inkoop: 130000, lonen: 311000, soc: 21000, huis: 53000, auto: 41000, verk: 52000, kant: 10000, alg: 32000, fte: 5 },
  2026: { omzet: 2240000, inkoop: 135000, lonen: 345000, soc: 22000, huis: 54000, auto: 42000, verk: 66000, kant: 10000, alg: 33000, fte: 5 },
};
const beheer = {
  2022: { alg: 5200, dividend: 30000 },
  2023: { alg: 5400, dividend: 40000 },
  2024: { alg: 5600, dividend: 40000 },
  2025: { alg: 5800, dividend: 50000 },
  2026: { alg: 6000, dividend: 50000 },
};

export function voorbeeldGebrokenBoekjaar() {
  const per = PERIODEN;
  const jaren = (fn) => Object.fromEntries(per.map((p) => [p.sleutel, fn(p.sleutel)]));
  const ondernemingen = [
    {
      id: B, naam: 'Noordzee Seafood Belgium BV', rechtsvorm: 'BV', land: 'BE', belastingplichtig: 'BE', kvk: '00001543', startdatum: '2015-07-01', geconsolideerd: true,
      sbi: '46.38 Groothandel in vis, schaal- en weekdieren', activiteit: 'Groothandel in vis voor de Belgische horeca en retail (Belgische BV, ondernemingsnummer fictief)', medewerkers: 10,
      adres: 'Vismijnstraat 7, 8400 Oostende (België)', perioden: per,
      aandeelhouders: [{ id: N, naam: 'Noordzee Seafood Trading B.V.', pct: 100 }],
      opening: {
        vaste: { mvaOverig: 140000 },
        wk: { voorraden: 210000, debiteuren: 520000, vordOverig: 15000, klCrediteuren: 160000, klLoonheffing: 30000, klOverig: 45000 },
        ic: { [N]: -260000 },
        liquide: 95000,
        ev: { evKapitaal: 18600 },
      },
      afschrijving: { mvaOverig: 0.2 },
      kredietLimiet: 150000,
      jaren: jaren((k) => {
        const x = belgie[k];
        return {
          vw: { omzet: x.omzet, inkoopwaarde: x.inkoop, lonen: x.lonen, socialeLasten: x.soc, pensioenlasten: x.pens, huisvesting: x.huis,
            autokosten: x.auto, verkoopkosten: x.verk, kantoorkosten: x.kant, algemeneKosten: x.alg },
          investeringen: { mvaOverig: { 2023: 45000, 2025: 60000 }[k] || 0 },
          wk: wk(x.omzet, x.inkoop, { inkoopVoorraad: x.inkoop + trading[k].naarB, voorraad: 18, deb: 38, cred: 12, vordOverig: 16000, lh: 32000, overig: 48000 }),
          ic: { [N]: -Math.round(trading[k].naarB * 0.08 / 1000) * 1000 },
          dividend: x.dividend,
          fte: x.fte,
        };
      }),
    },
    {
      id: D, naam: 'Noordzee Seafood Danmark ApS', rechtsvorm: 'BV', land: 'DK', belastingplichtig: 'DK', kvk: '00001544', startdatum: '2019-07-01', geconsolideerd: true,
      sbi: '46.38 Groothandel in vis, schaal- en weekdieren', activiteit: 'Verkoopkantoor voor de Scandinavische retail (Deense ApS, CVR-nummer fictief)', medewerkers: 5,
      adres: 'Havnegade 9, 9850 Hirtshals (Denemarken)', perioden: per,
      aandeelhouders: [{ id: N, naam: 'Noordzee Seafood Trading B.V.', pct: 80 }, { naam: MANAGER, pct: 20, toelichting: 'Lokale bedrijfsleider' }],
      opening: {
        vaste: { mvaOverig: 30000 },
        wk: { voorraden: 60000, debiteuren: 150000, vordOverig: 6000, klCrediteuren: 20000, klLoonheffing: 12000, klOverig: 18000 },
        ic: { [N]: -170000 },
        liquide: 40000,
        ev: { evKapitaal: 5400 },
      },
      afschrijving: { mvaOverig: 0.2 },
      kredietLimiet: 100000,
      jaren: jaren((k) => {
        const x = danmark[k];
        return {
          vw: { omzet: x.omzet, inkoopwaarde: x.inkoop, lonen: x.lonen, socialeLasten: x.soc, huisvesting: x.huis, autokosten: x.auto,
            verkoopkosten: x.verk, kantoorkosten: x.kant, algemeneKosten: x.alg },
          wk: wk(x.omzet, x.inkoop, { inkoopVoorraad: x.inkoop + trading[k].naarD, voorraad: 16, deb: 34, cred: 10, vordOverig: 6000, lh: 13000, overig: 20000 }),
          ic: { [N]: -Math.round(trading[k].naarD * 0.08 / 1000) * 1000 },
          fte: x.fte,
        };
      }),
    },
    {
      id: N, naam: 'Noordzee Seafood Trading B.V.', rechtsvorm: 'BV', kvk: '00001542', startdatum: '2006-07-01', loonAanvrager: true, zibGeconsolideerd: true,
      negatieveDeelneming: 'volledig',
      sbi: '46.38 Groothandel in vis, schaal- en weekdieren', activiteit: 'Import, verwerking en groothandel in verse en diepgevroren vis; maakt een geconsolideerde jaarrekening', medewerkers: 33,
      adres: 'Kotterkade 12, 1970 AB IJmuiden', perioden: per,
      aandeelhouders: [{ id: H, naam: 'Zeeman Beheer B.V.', pct: 100 }],
      opening: {
        vaste: { mvaGebouwen: 2400000, mvaMachines: 900000, mvaOverig: 250000 },
        wk: { voorraden: 1250000, debiteuren: 1450000, vordOB: 60000, vordOverig: 70000, klCrediteuren: 1050000, klLoonheffing: 95000, klOB: 40000, klOverig: 210000 },
        ic: { [B]: 260000, [D]: 170000 },
        krediet: 600000,
        ev: { evKapitaal: 45000 },
      },
      leningen: [{ id: 'len_zm_hyp', naam: 'Hypothecaire lening koelhuis en verwerkingshal', key: 'llLeningen', detail: 'hypothecair', rentePct: 3.8, saldo: 1400000, aflossingPerJaar: 70000 }],
      afschrijving: { mvaGebouwen: 0.03, mvaMachines: 0.125, mvaOverig: 0.2 },
      renteKrediet: 0.055,
      kredietLimiet: 2500000,
      ibKalender: Object.fromEntries([2023, 2024, 2025, 2026].map((y) => [y, { loon: loonKalender(y), bijtelling: BIJTELLING }])),
      jaren: jaren((k) => {
        const x = trading[k];
        return {
          vw: { omzet: x.omzet, inkoopwaarde: x.inkoop, lonen: x.lonen, salarisDGA: x.loon, socialeLasten: x.soc, pensioenlasten: x.pens,
            huisvesting: x.huis, autokosten: x.auto, verkoopkosten: x.verk, kantoorkosten: x.kant, algemeneKosten: x.alg },
          icStromen: [
            { soort: 'goederen', naar: B, bedrag: x.naarB, omschrijving: 'Levering vis aan België' },
            { soort: 'goederen', naar: D, bedrag: x.naarD, omschrijving: 'Levering vis aan Denemarken' },
          ],
          investeringen: x.inv,
          wk: wk(x.omzet, x.inkoop, { voorraad: 22, deb: 28, cred: 19, ob: 65000, vordOverig: 75000, lh: 100000, klOB: 45000, overig: 220000 }),
          dividend: x.dividend,
          bijtelling: BIJTELLING,
          fte: x.fte,
        };
      }),
    },
    {
      id: H, naam: 'Zeeman Beheer B.V.', rechtsvorm: 'BV', kvk: '00001541', startdatum: '2006-07-01',
      sbi: '64.21 Financiële holdings', activiteit: 'Persoonlijke holding van M.A. Zeeman; boekjaar 1 juli t/m 30 juni',
      adres: 'Duinvoetweg 21, 1970 AC IJmuiden', perioden: per,
      aandeelhouders: [{ naam: 'M.A. Zeeman', pct: 100, dga: true }],
      opening: { liquide: 180000, wk: { klOverig: 2500 }, ev: { evKapitaal: 18000 } },
      renteTegoed: 0.01,
      jaren: jaren((k) => ({
        vw: { algemeneKosten: beheer[k].alg },
        wk: { klOverig: 2500 },
        dividend: beheer[k].dividend,
      })),
    },
  ];
  const icLeningen = [
    { id: 'il_zm_dk', naam: 'Lening Noordzee Seafood Trading aan Noordzee Seafood Danmark (achtergesteld)', van: N, naar: D, keyVan: 'fvaGroep', keyNaar: 'llGroep',
      rentePct: 4, opnames: { 2023: 150000, 2024: 100000, 2025: 50000 }, aflossingPerJaar: 0 },
  ];
  return {
    sleutel: 'gebroken-boekjaar', nummer: '0154', kader: 'LLOYDS', label: 'Lloyds Bank', kantoor: 'adv_demo_rijnmond',
    titel: 'boekjaar 1 juli t/m 30 juni; visgroothandel met een Belgische en een Deense dochter (80%, negatief vermogen)',
    aanvrager: { voorletters: 'M.A.', achternaam: 'Zeeman', geslacht: 'M', geboortedatum: '1974-08-21', woonplaats: 'IJmuiden' },
    beleidsinvoer: { LLOYDS: { sector: 'toegestaan' } },
    accountant: { naam: 'Pierkade Accountants', plaats: 'IJmuiden', kvk: '00009541', soort: 'controleverklaring bij de geconsolideerde jaarrekening van Noordzee Seafood Trading B.V.' },
    box3: { 2023: 38000, 2024: 41000, 2025: 47000 },
    ondernemingen, icLeningen,
    consolidaties: [{ moeder: N, leden: [B, D], naam: 'Noordzee Seafood Trading B.V. (geconsolideerd)' }],
    gebeurtenissen: [
      'Alle vennootschappen hebben een boekjaar van 1 juli tot en met 30 juni. In ZIB hoort een boekjaar bij het jaar waarin het eindigt: 2025 is het boekjaar 1 juli 2024 tot en met 30 juni 2025.',
      'Noordzee Seafood Trading B.V. levert vis aan haar Belgische en Deense dochter. Deze leveringen, de rekening-courantposities en de lening aan de Deense dochter vallen in de geconsolideerde jaarrekening weg.',
      'Noordzee Seafood Danmark ApS heeft sinds boekjaar 2022/2023 een negatief eigen vermogen. Noordzee Seafood Trading B.V. heeft een achtergestelde lening verstrekt en een steunverklaring afgegeven; zij neemt het hele negatieve vermogen voor haar rekening (ook het deel van de bedrijfsleider, die niet hoeft bij te storten).',
      'De dividenden worden elk voorjaar uitgekeerd (maart en april), dus in hetzelfde boekjaar én hetzelfde kalenderjaar.',
    ],
    organogram: {
      knopen: [{ id: 'k_mortensen', soort: 'persoon', naam: MANAGER, toelichting: 'Bedrijfsleider van Noordzee Seafood Danmark ApS; 20% van de aandelen' }],
      lijnen: [{ id: 'l1', van: 'k_mortensen', naar: D, pct: 20, soort: 'aandelen' }],
    },
    structuur: 'M.A. Zeeman\n    > 100% Zeeman Beheer B.V.\n        > 100% Noordzee Seafood Trading B.V. (geconsolideerde jaarrekening)\n            > 100% Noordzee Seafood Belgium BV (België, geconsolideerd)\n            > 80% Noordzee Seafood Danmark ApS (Denemarken, geconsolideerd; 20% bij L. Mortensen)\nBoekjaar van alle vennootschappen: 1 juli t/m 30 juni.',
    leerpunten,
  };
}

/** Waar let je op? Met de bedragen die ZIB zelf berekent (zie voorbeelden.mjs). */
function leerpunten({ model, consolidaties, dossier, zib, euro, berekenZIB }) {
  const r = (id, k) => model.ond.get(id).res[k];
  const ib = (y) => dossier.ib[y].perOnd[N];
  const b = zib.beleid || {};
  const reeks = [2023, 2024, 2025].map((y) => b.perJaar?.[y]);
  const volgtIB = reeks.every((x, i) => x === ib(2023 + i).loon - (i === 2 ? ib(2025).bijtelling : 0));
  const dk = r(D, 2025);
  const lening = r(N, 2025).vorderingen.find((x) => x.id === 'il_zm_dk');
  const vz = -(r(N, 2025).deelnemingen.find((x) => x.id === D).eind);
  const cons = consolidaties[0].perioden;
  const elim = cons[2025].eliminaties.filter((x) => x.soort === 'goederen').reduce((s, x) => s + x.bedrag, 0);
  const be = r(B, 2025).fiscaal;
  // Het dividend aan de DGA komt van Zeeman Beheer (de holding), niet van de handelsonderneming.
  const div = [2023, 2024, 2025].map((y) => euro(dossier.ib[y].perOnd[H]?.dividend || 0)).join(', ');
  // Ter vergelijking: hoe ZIB dezelfde structuur onder NHG beoordeelt (buitenlandse vennootschappen).
  const nhg = berekenZIB({ ...dossier, kader: 'NHG', metNhg: true, beleidsinvoer: undefined });
  const buitenlandNok = [B, D].every((id) => nhg.ondernemingen.find((a) => a.id === id)?.checks.some((c) => c.label === 'Buitenland' && c.status === 'niet_akkoord'));
  return [
    `Alle vennootschappen hebben een boekjaar van 1 juli tot en met 30 juni. In ZIB hoort een boekjaar bij het jaar waarin het eindigt, met de echte begin- en einddatum ingevuld: jaar 2025 is het boekjaar ${BOEKJAAR(2025)} (1 juli 2024 tot en met 30 juni 2025). Het boekjaar ${BOEKJAAR(2026)} is al definitief en dient als controlejaar. Vraag de rekenexpert welke periode daarna nog met tussentijdse cijfers moet worden onderbouwd.`,
    `Het DGA-salaris gaat elk jaar per 1 juli omhoog. Daardoor wijkt het loon in de jaarrekening af van het loon in de IB-aangifte: in de jaarrekening ${BOEKJAAR(2025)} staat ${euro(r(N, 2025).vw.salarisDGA)}, in de IB-aangifte 2025 ${euro(ib(2025).loon)} (een half jaar ${euro(trading[2025].loon)} en een half jaar ${euro(trading[2026].loon)} per jaar).${volgtIB ? ` ZIB rekent per kalenderjaar met het loon uit de IB-gegevens: ${reeks.map(euro).join(', ')} (2025 na aftrek van de bijtelling van ${euro(ib(2025).bijtelling)}).` : ''}`,
    `Noordzee Seafood Danmark heeft sinds ${BOEKJAAR(2023)} een negatief eigen vermogen (${euro(dk.ev.eind)} op 30 juni 2025). Noordzee Seafood Trading heeft een achtergestelde lening van ${euro(lening.eind)} verstrekt en een steunverklaring afgegeven. Zij neemt het hele negatieve vermogen voor haar rekening, ook het deel van de bedrijfsleider (20%): in haar eigen balans staat een voorziening van ${euro(vz)} onder de overige voorzieningen. In de geconsolideerde balans is het aandeel derden daarom nul (op 30 juni 2022 nog ${euro(cons[2022].aandeelDerden.eind)}).`,
    `Noordzee Seafood Trading staat in ZIB met de geconsolideerde cijfers (omzet ${BOEKJAAR(2025)} ${euro(cons[2025].totalen.vw.OMZET)}); de Belgische en de Deense dochter staan op "geconsolideerd". De leveringen aan de dochters (${euro(elim)}), de rekening-courantposities en de lening aan Denemarken vallen weg. Bij de buitenlandse dochters staan land en belastingplichtig ingevuld: België rekent 20% vennootschapsbelasting over de eerste € 100.000 en 25% daarboven (${BOEKJAAR(2025)}: ${euro(be.vpb)} over ${euro(be.belastbaar)}), Denemarken 22%. De Deense verliezen zijn in Denemarken verrekenbaar, niet in Nederland.${buitenlandNok ? ' Onder NHG keurt ZIB de buitenlandse vennootschappen af (Buitenland: niet akkoord).' : ''}`,
    `Lloyds accepteert maximaal vier geregistreerde ondernemingen, inclusief dochters. Dit dossier heeft er precies vier. Bij meer dan één onderneming stelt een door Lloyds geaccepteerde rekenexpert het inkomen vast met een inkomensverklaring (IKV). ZIB toont een rekenindicatie: het gemiddelde van de jaarinkomens 2023-2025 (${reeks.map(euro).join(', ')}), maximaal het laatste jaar: ${euro(b.indicatie)}. Het dividend dat Zeeman Beheer aan de DGA uitkeert (${div}), zit niet in deze jaarreeks. Lloyds telt uitgekeerd dividend wel mee als de aanvrager alle aandelen bezit (hier 100% via Zeeman Beheer); dat beoordeelt de rekenexpert in de IKV. De status blijft attentie tot de IKV met bedrag, datum en opsteller is geregistreerd.`,
  ];
}
