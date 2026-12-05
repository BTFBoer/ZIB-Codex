// Voorbeeld 3 "verkoop": de holding had 100% van een installatiebedrijf voor zonnepanelen en verkocht per 1 januari 2025
// 60% aan een investeringsfonds. Eenmalige verkoopwinst in 2025 (deelnemingsvrijstelling), earn-out in 2026, een
// bankconvenant blokkeert dividend van de werkmaatschappij tot 2027. Na de verkoop factureert de holding een management
// fee en betaalt zij het DGA-loon. Kader ING. Alles is fictief.
import { STANDAARD_PERIODEN, r100 } from './kern.mjs';

const H = 'ond_lvr_holding';
const W = 'ond_lvr_helioz';
const FONDS = 'Zonnekracht Participaties II B.V.';

function wk(omzet, inkoop, maanden, p) {
  const jo = (omzet * 12) / maanden;
  const ji = (inkoop * 12) / maanden;
  return {
    voorraden: r100((ji * p.voorraad) / 365),
    onderhandenWerk: r100((jo * p.ohw) / 365),
    debiteuren: r100((jo * p.deb) / 365),
    vordOB: p.ob,
    vordOverig: p.vordOverig,
    klCrediteuren: r100((ji * p.cred) / 365),
    klLoonheffing: p.lh,
    klOB: p.klOB,
    klOverig: p.overig,
  };
}

const helioz = {
  2022: { omzet: 7800000, inkoop: 4130000, uitb: 520000, lonen: 1280000, loon: 96000, soc: 290000, pens: 70000, huis: 140000, auto: 260000, verk: 180000, kant: 45000, alg: 120000, inv: { mvaOverig: 160000 }, garantie: 200000, dividend: 350000, bijtelling: 0 },
  2023: { omzet: 9400000, inkoop: 5000000, uitb: 610000, lonen: 1460000, loon: 98000, soc: 330000, pens: 80000, huis: 150000, auto: 300000, verk: 210000, kant: 50000, alg: 135000, inv: { mvaOverig: 220000 }, garantie: 240000, dividend: 450000, bijtelling: 7800 },
  2024: { omzet: 8100000, inkoop: 4300000, uitb: 430000, lonen: 1490000, loon: 100000, soc: 335000, pens: 82000, huis: 155000, auto: 295000, verk: 240000, kant: 52000, alg: 168000, inv: { mvaOverig: 90000 }, garantie: 250000, dividend: 900000, bijtelling: 8000 },
  2025: { omzet: 8900000, inkoop: 4650000, uitb: 470000, lonen: 1620000, loon: 0, soc: 360000, pens: 90000, huis: 165000, auto: 310000, verk: 260000, kant: 58000, alg: 210000, inv: { mvaMachines: 450000, mvaOverig: 250000 }, garantie: 270000, dividend: 0, fee: 150000 },
  2026: { omzet: 6900000, inkoop: 3600000, uitb: 360000, lonen: 1250000, loon: 0, soc: 280000, pens: 70000, huis: 126000, auto: 236000, verk: 198000, kant: 44000, alg: 150000, inv: { mvaOverig: 120000 }, garantie: 280000, dividend: 0, fee: 112500 },
};
const holding = {
  2022: { loon: 0, soc: 0, auto: 0, alg: 4500, dividend: 50000 },
  2023: { loon: 0, soc: 0, auto: 0, alg: 4600, dividend: 50000 },
  2024: { loon: 0, soc: 0, auto: 0, alg: 4800, dividend: 60000 },
  2025: { loon: 110000, soc: 4600, auto: 14000, alg: 12500, dividend: 250000, bijtelling: 8200, effecten: 1500000, coupon: 45000 },
  2026: { loon: 82500, soc: 3500, auto: 10500, alg: 9400, dividend: 0, bijtelling: 6150, coupon: 33750 },
};

/** Arbeidsinkomen DGA 2023-2025: tot en met 2024 loon van Helioz, vanaf 2025 loon van de holding. */
export const LOON_REEKS = [helioz[2023].loon, helioz[2024].loon, holding[2025].loon];
/** ING: laagste van het driejaarsgemiddelde en het laatste jaar (onderbouwd jaarbedrag bij de ING-invoer). */
export const ING_ARBEIDSINKOMEN = Math.round(Math.min(LOON_REEKS.reduce((a, b) => a + b, 0) / 3, LOON_REEKS[2]));

export function voorbeeldVerkoop() {
  const per = STANDAARD_PERIODEN;
  const jaren = (fn) => Object.fromEntries(per.map((p) => [p.sleutel, fn(p.sleutel, p.maanden)]));
  const ondernemingen = [
    {
      id: W, naam: 'Helioz Zonne-energie B.V.', rechtsvorm: 'BV', kvk: '00001522', startdatum: '2012-05-01', loonAanvrager: true,
      sbi: '43.21 Elektrotechnische bouwinstallatie', activiteit: 'Ontwerp en installatie van zonnepanelen en thuisbatterijen voor bedrijven en particulieren',
      medewerkers: 28, adres: 'Industrieweg 41, 4800 AA Breda', perioden: per,
      aandeelhouders: {
        2022: [{ id: H, naam: 'LvR Holding B.V.', pct: 100 }],
        2023: [{ id: H, naam: 'LvR Holding B.V.', pct: 100 }],
        2024: [{ id: H, naam: 'LvR Holding B.V.', pct: 100 }],
        standaard: [{ id: H, naam: 'LvR Holding B.V.', pct: 40 }, { naam: FONDS, pct: 60 }],
      },
      opening: {
        vaste: { mvaMachines: 60000, mvaOverig: 420000 },
        wk: { voorraden: 1150000, onderhandenWerk: 350000, debiteuren: 950000, vordOB: 50000, vordOverig: 40000, klCrediteuren: 820000, klLoonheffing: 90000, klOB: 120000, klOverig: 210000 },
        vz: { vzGarantie: 180000 },
        liquide: 620000,
        ev: { evKapitaal: 18000, evAgio: 0 },
      },
      leningen: [{ id: 'len_hz_bank', naam: 'Groeifinanciering huisbank (met convenant: geen dividend tot en met 2026)', key: 'llKrediet', rentePct: 5.2, opnames: { 2025: 600000 }, aflossingPerJaar: 120000, aflossingen: { 2025: 0 } }],
      afschrijving: { mvaMachines: 0.2, mvaOverig: 0.2 },
      voorzieningLast: { vzGarantie: 'overigeKosten' },
      kredietLimiet: 400000,
      jaren: jaren((k, mnd) => {
        const x = helioz[k];
        return {
          vw: { omzet: x.omzet, inkoopwaarde: x.inkoop, uitbesteedWerk: x.uitb, lonen: x.lonen, ...(x.loon ? { salarisDGA: x.loon } : {}), socialeLasten: x.soc,
            pensioenlasten: x.pens, huisvesting: x.huis, autokosten: x.auto, verkoopkosten: x.verk, kantoorkosten: x.kant, algemeneKosten: x.alg },
          investeringen: x.inv,
          wk: wk(x.omzet, x.inkoop, mnd, { voorraad: 70, ohw: 14, deb: 40, cred: 45, ob: 40000, vordOverig: 45000, lh: 105000, klOB: 130000, overig: 230000 }),
          voorzieningen: { vzGarantie: x.garantie },
          dividend: x.dividend,
          ...(x.bijtelling ? { bijtelling: x.bijtelling } : {}),
          fte: { 2022: 26, 2023: 29, 2024: 28, 2025: 30, 2026: 30 }[k],
        };
      }),
    },
    {
      id: H, naam: 'LvR Holding B.V.', rechtsvorm: 'BV', kvk: '00001521', startdatum: '2012-05-01', loonAanvrager: true,
      sbi: '64.21 Financiële holdings', activiteit: 'Persoonlijke holding; vanaf 2025 managementdiensten aan Helioz Zonne-energie B.V. en vermogensbeheer',
      adres: 'Baronielaan 88, 4800 AB Breda', perioden: per,
      aandeelhouders: [{ naam: 'L. van Rijswijk', pct: 100, dga: true }],
      opening: { liquide: 340000, wk: { klOverig: 2000 }, ev: { evKapitaal: 18000, evAgio: 0 } },
      renteTegoed: 0.015,
      jaren: jaren((k) => {
        const x = holding[k];
        return {
          vw: { ...(x.loon ? { salarisDGA: x.loon, socialeLasten: x.soc, autokosten: x.auto } : {}), algemeneKosten: x.alg },
          ...(x.coupon ? { vwDetail: { financieleBaten: { overig: x.coupon } } } : {}),
          ...(helioz[k].fee ? { icStromen: [{ soort: 'fee', naar: W, bedrag: helioz[k].fee }] } : {}),
          ...(x.effecten ? { effecten: { aankoop: x.effecten } } : {}),
          ...(k === 2025 ? { verkoopDeelnemingen: [{ id: W, pct: 60, opbrengst: 3600000, kosten: 110000, datum: '2025-01-01', koper: FONDS }] } : {}),
          ...(k === 2026 ? { verkoopDeelnemingen: [{ id: W, pct: 0, opbrengst: 400000, kosten: 0, datum: '2026-05-15', koper: FONDS, omschrijving: 'earn-out' }] } : {}),
          dividend: x.dividend,
          ...(x.bijtelling ? { bijtelling: x.bijtelling } : {}),
        };
      }),
    },
  ];
  return {
    sleutel: 'verkoop', nummer: '0152', kader: 'ING', label: 'ING', kantoor: 'adv_demo_rijnmond',
    titel: 'holding verkocht 60% van de werkmaatschappij aan een investeringsfonds (1 januari 2025)',
    aanvrager: { voorletters: 'L.', tussenvoegsel: 'van', achternaam: 'Rijswijk', geslacht: 'M', geboortedatum: '1981-12-05', woonplaats: 'Breda' },
    beleidsinvoer: { ING: { ondernemersduur: 'drie', arbeidsinkomenDga: ING_ARBEIDSINKOMEN } },
    accountant: { naam: 'Singelpark Accountants', plaats: 'Breda', kvk: '00009521', soort: 'controleverklaring (werkmaatschappij) en samenstellingsverklaring (holding)' },
    box3: { 2023: 64000, 2024: 71000, 2025: 268000 },
    ondernemingen,
    gebeurtenissen: [
      'Per 1 januari 2025 heeft LvR Holding B.V. 60% van de aandelen Helioz Zonne-energie B.V. verkocht aan Zonnekracht Participaties II B.V. (fictief investeringsfonds) voor € 3.600.000; de transactiekosten waren € 110.000. De verkoopwinst valt onder de deelnemingsvrijstelling.',
      'In de koopovereenkomst is een earn-out van maximaal € 600.000 afgesproken, afhankelijk van de EBITDA over 2025. In mei 2026 is € 400.000 vastgesteld en ontvangen.',
      'Helioz Zonne-energie B.V. heeft in 2025 een groeifinanciering van € 600.000 aangetrokken. Het convenant staat geen dividenduitkering toe tot en met boekjaar 2026.',
      'Tot en met 2024 betaalde Helioz Zonne-energie B.V. het loon van de DGA. Vanaf 2025 is de DGA in dienst van LvR Holding B.V., die een management fee factureert aan Helioz Zonne-energie B.V.',
    ],
    organogram: {
      knopen: [{ id: 'k_fonds', soort: 'bv', naam: FONDS, toelichting: 'Investeringsfonds (fictief); kocht per 1 januari 2025 60% van de aandelen' }],
      lijnen: [{ id: 'l1', van: 'k_fonds', naar: W, pct: 60, soort: 'aandelen' }],
      situaties: [{ id: 's1', titel: 'Situatie tot en met 31 december 2024', tekst: 'L. van Rijswijk\n    > 100% LvR Holding B.V.\n        > 100% Helioz Zonne-energie B.V.' }],
    },
    structuur: 'L. van Rijswijk\n    > 100% LvR Holding B.V.\n        > 40% Helioz Zonne-energie B.V. (tot en met 2024: 100%; 60% bij Zonnekracht Participaties II B.V.)',
    leerpunten,
  };
}

/** Waar let je op? Met de bedragen die ZIB zelf berekent (zie voorbeelden.mjs). */
function leerpunten({ model, zib, euro }) {
  const r = (id, k) => model.ond.get(id).res[k];
  const verkoop = r(H, 2025).deelnemingen.find((x) => x.id === W);
  const earnOut = r(H, 2026).deelnemingen.find((x) => x.id === W);
  const invoer = model.ond.get(H).jaren[2025].verkoopDeelnemingen[0];
  const fee = r(H, 2025).geld.feeOntvangen[W];
  const f = r(H, 2025).fiscaal;
  const lening = r(W, 2025).leningen.find((l) => l.id === 'len_hz_bank');
  const divDGA = [2022, 2023, 2024].map((k) => euro(r(H, k).fr.dividendGedeclareerd)).join(', ');
  const ing = zib.beleid?.bedrag;
  return [
    'Tot en met 2024 had LvR Holding 100% van Helioz. Per 1 januari 2025 is 60% verkocht aan Zonnekracht Participaties II. In InCoyle staat het belang per jaar: 100% (2023), 100% (2024) en 40% (2025). Met 40% heeft de holding geen meerderheid meer in Helioz.',
    `De verkoopwinst van ${euro(verkoop.verkoopResultaat)} (opbrengst ${euro(invoer.opbrengst)} min kosten ${euro(invoer.kosten)} min boekwaarde ${euro(verkoop.verkocht)}) staat in 2025 bij de holding onder de bijzondere baten. Door de deelnemingsvrijstelling betaalt de holding daarover geen vennootschapsbelasting (vpb 2025: ${euro(f.vpb)}). De earn-out van ${euro(earnOut.verkoopResultaat)} in 2026 is ook eenmalig. Beide tellen niet mee als bestendig inkomen.`,
    `Het loon van de DGA kwam tot en met 2024 uit Helioz (${euro(LOON_REEKS[0])} en ${euro(LOON_REEKS[1])}) en komt vanaf 2025 uit de holding (${euro(LOON_REEKS[2])}). De holding factureert Helioz daarvoor een management fee (${euro(fee)} in 2025). Omdat het loon van werkgever wisselt, staat het onderbouwde arbeidsinkomen bij de ING-invoer: ${euro(ING_ARBEIDSINKOMEN)} (gemiddelde van de drie jaren, lager dan het laatste jaar). InCoyle vraagt toch om onderbouwing, omdat de holding in 2023 en 2024 geen loon betaalde: gebruik de IB-aangiften.`,
    `Helioz heeft in 2025 een groeifinanciering van ${euro(lening.opname)} aangetrokken. Het convenant van de bank staat geen dividend toe tot en met boekjaar 2026. Het resultaat van Helioz blijft dus in de vennootschap. ING telt alleen het arbeidsinkomen: ${Number.isFinite(ing) ? euro(ing) : 'zie de berekening'}.`,
    `Let op eenmalige uitkeringen: vóór de verkoop keerde Helioz in 2024 ${euro(r(W, 2024).fr.dividendGedeclareerd)} dividend uit aan de holding, en in 2025 keerde de holding ${euro(r(H, 2025).fr.dividendGedeclareerd)} uit aan de DGA uit de verkoopopbrengst. In de jaren daarvoor was het dividend aan de DGA ${divDGA}.`,
  ];
}
