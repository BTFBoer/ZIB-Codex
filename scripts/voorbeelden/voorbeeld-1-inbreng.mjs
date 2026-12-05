// Voorbeeld 1 "inbreng": eenmanszaak (installatiebedrijf sinds 1 maart 2015) per 1 juli 2024 geruisloos ingebracht in een
// nieuwe werk-B.V. onder een nieuwe persoonlijke holding. Kader NHG (met NHG). Alles is fictief.
import { kalenderjaar, periode, r100 } from './kern.mjs';

const EZ = 'ond_kuip_ez';
const BV = 'ond_kuip_bv';
const H = 'ond_kuip_beheer';

/** Werkkapitaal op balansdatum uit omzet en inkoop van de periode (dagen herleid naar een heel jaar). */
function wk(omzet, inkoop, maanden, p) {
  const jo = (omzet * 12) / maanden;
  const ji = (inkoop * 12) / maanden;
  return {
    voorraden: r100((ji * p.voorraad) / 365),
    onderhandenWerk: r100((jo * p.ohw) / 365),
    debiteuren: r100((jo * p.deb) / 365),
    vordOverig: p.vordOverig,
    klCrediteuren: r100((ji * p.cred) / 365),
    klOB: r100((jo - ji) * 0.05),
    klLoonheffing: p.lh,
    klOverig: p.overig,
  };
}

const P = { voorraad: 45, ohw: 8, deb: 32, cred: 40 };

export function voorbeeldInbreng() {
  const jaar = (y) => kalenderjaar(y);
  const ondernemingen = [
    {
      id: EZ, naam: 'Kuipers Klimaattechniek', rechtsvorm: 'EZ', kvk: '00001501', startdatum: '2015-03-01',
      sbi: '43.22 Loodgieters- en fitterswerk; installatie van sanitair en verwarming', activiteit: 'Warmtepompen, ventilatie en cv-installaties',
      medewerkers: 4, adres: 'Ambachtsweg 7, 7200 AA Zutphen', actief: false,
      zibExtra: { einddatum: '2024-06-30' },
      perioden: [jaar(2022), jaar(2023), periode(2024, '2024-01-01', '2024-06-30')],
      opening: {
        vaste: { mvaMachines: 18000, mvaOverig: 62000 },
        wk: { voorraden: 27000, onderhandenWerk: 12000, debiteuren: 52000, vordOverig: 3500, klCrediteuren: 24000, klOB: 19000, klLoonheffing: 7200, klOverig: 8500 },
        vz: { vzGarantie: 9000 },
        liquide: 46200,
      },
      leningen: [{ id: 'len_kuip_bank', naam: 'Investeringskrediet huisbank (bedrijfswagens)', key: 'llKrediet', rentePct: 4.2, saldo: 60000, aflossingPerJaar: 15000 }],
      afschrijving: { mvaMachines: 0.2, mvaOverig: 0.2 },
      voorzieningLast: { vzGarantie: 'overigeKosten' },
      jaren: {
        2022: {
          vw: { omzet: 640000, inkoopwaarde: 236000, uitbesteedWerk: 26000, lonen: 134000, socialeLasten: 29000, pensioenlasten: 7500,
            huisvesting: 15600, autokosten: 23500, verkoopkosten: 4200, kantoorkosten: 4800, algemeneKosten: 12400 },
          investeringen: { mvaMachines: 6000, mvaOverig: 38000 },
          wk: wk(640000, 236000, 12, { ...P, vordOverig: 3800, lh: 7600, overig: 9200 }),
          voorzieningen: { vzGarantie: 10500 },
          prive: { opnamen: 88000 },
          bijtelling: 5200, beperktAftrekbaar: 1500, investeringsaftrek: 12320,
        },
        2023: {
          vw: { omzet: 745000, inkoopwaarde: 272000, uitbesteedWerk: 31000, lonen: 158000, socialeLasten: 34000, pensioenlasten: 8900,
            huisvesting: 16200, autokosten: 27800, verkoopkosten: 5100, kantoorkosten: 5200, algemeneKosten: 13600 },
          investeringen: { mvaMachines: 9000, mvaOverig: 42000 },
          wk: wk(745000, 272000, 12, { ...P, vordOverig: 4100, lh: 9400, overig: 10100 }),
          voorzieningen: { vzGarantie: 12000 },
          prive: { opnamen: 96000 },
          bijtelling: 5400, beperktAftrekbaar: 1600, investeringsaftrek: 14280,
        },
        2024: {
          vw: { omzet: 398000, inkoopwaarde: 147000, uitbesteedWerk: 15000, lonen: 86000, socialeLasten: 18500, pensioenlasten: 4900,
            huisvesting: 8400, autokosten: 14600, verkoopkosten: 2600, kantoorkosten: 2800, algemeneKosten: 11400 },
          wk: wk(398000, 147000, 6, { ...P, vordOverig: 4300, lh: 9800, overig: 10400 }),
          voorzieningen: { vzGarantie: 13000 },
          prive: { opnamen: 52000 },
          bijtelling: 2800, beperktAftrekbaar: 800, investeringsaftrek: 0,
        },
      },
    },
    {
      id: BV, naam: 'Kuipers Klimaattechniek B.V.', rechtsvorm: 'BV', kvk: '00001502', startdatum: '2024-07-01', startActiviteiten: '2015-03-01',
      sbi: '43.22 Loodgieters- en fitterswerk; installatie van sanitair en verwarming', activiteit: 'Warmtepompen, ventilatie en cv-installaties (voortzetting van de eenmanszaak)',
      medewerkers: 5, adres: 'Ambachtsweg 7, 7200 AA Zutphen', loonAanvrager: true,
      perioden: [periode(2024, '2024-07-01', '2024-12-31'), jaar(2025), periode(2026, '2026-01-01', '2026-09-30', 'tussentijds')],
      inbreng: { soort: 'onderneming', van: EZ, kapitaal: 100, datum: '2024-07-01' },
      zibExtra: { voortzetting: { soort: 'rechtsvormwijziging', voorgangerId: EZ, datum: '2024-07-01', onderbouwd: true,
        toelichting: 'De slotbalans van de eenmanszaak per 30 juni sluit aan op de inbrengbalans van de werkmaatschappij per 1 juli 2024.' } },
      aandeelhouders: [{ id: H, naam: 'Kuipers Beheer B.V.', pct: 100 }],
      leningen: [{ id: 'len_kuip_bank', naam: 'Investeringskrediet huisbank (bedrijfswagens, overgenomen bij de inbreng)', key: 'llKrediet', rentePct: 4.2, aflossingPerJaar: 15000 }],
      afschrijving: { mvaMachines: 0.2, mvaOverig: 0.2 },
      voorzieningLast: { vzGarantie: 'overigeKosten' },
      kredietLimiet: 75000,
      jaren: {
        2024: {
          vw: { omzet: 432000, inkoopwaarde: 160000, uitbesteedWerk: 17000, lonen: 92000, salarisDGA: 36000, socialeLasten: 22000, pensioenlasten: 5300,
            huisvesting: 8700, autokosten: 15200, verkoopkosten: 2900, kantoorkosten: 3000, algemeneKosten: 7600 },
          wk: wk(432000, 160000, 6, { ...P, vordOverig: 4600, lh: 14800, overig: 11200 }),
          voorzieningen: { vzGarantie: 13500 },
          ic: { [H]: 2600 },
          bijtelling: 4000,
        },
        2025: {
          vw: { omzet: 905000, inkoopwaarde: 338000, uitbesteedWerk: 34000, lonen: 196000, salarisDGA: 78000, socialeLasten: 47000, pensioenlasten: 11600,
            huisvesting: 18000, autokosten: 31500, verkoopkosten: 6200, kantoorkosten: 6100, algemeneKosten: 14800 },
          investeringen: { mvaMachines: 12000, mvaOverig: 48000 },
          wk: wk(905000, 338000, 12, { ...P, vordOverig: 5200, lh: 16900, overig: 12400 }),
          voorzieningen: { vzGarantie: 15500 },
          dividend: 40000,
          bijtelling: 8100,
        },
        2026: {
          vw: { omzet: 712000, inkoopwaarde: 265000, uitbesteedWerk: 26000, lonen: 156000, salarisDGA: 63000, socialeLasten: 37500, pensioenlasten: 9200,
            huisvesting: 13800, autokosten: 24200, verkoopkosten: 4700, kantoorkosten: 4700, algemeneKosten: 11400 },
          investeringen: { mvaMachines: 4000 },
          wk: wk(712000, 265000, 9, { ...P, vordOverig: 5600, lh: 17400, overig: 13900 }),
          voorzieningen: { vzGarantie: 16500 },
          dividend: 50000, // over 2025, vastgesteld in de aandeelhoudersvergadering van juni 2026
          bijtelling: 6075,
        },
      },
    },
    {
      id: H, naam: 'Kuipers Beheer B.V.', rechtsvorm: 'BV', kvk: '00001503', startdatum: '2024-07-01',
      sbi: '64.21 Financiële holdings', activiteit: 'Persoonlijke holding', adres: 'Lindelaan 19, 7200 AB Zutphen',
      perioden: [periode(2024, '2024-07-01', '2024-12-31'), jaar(2025), periode(2026, '2026-01-01', '2026-09-30', 'tussentijds')],
      inbreng: { soort: 'aandelen', van: BV, kapitaal: 100, datum: '2024-07-01' },
      aandeelhouders: [{ naam: 'S. Kuipers', pct: 100, dga: true }],
      renteTegoed: 0.015,
      jaren: {
        2024: { vw: { algemeneKosten: 2600 } },
        2025: { vw: { algemeneKosten: 2900 } },
        2026: { vw: { algemeneKosten: 2100 } },
      },
    },
  ];

  return {
    sleutel: 'inbreng', nummer: '0150', kader: 'NHG', metNhg: true, label: '', kantoor: 'adv_demo_vandijk',
    titel: 'eenmanszaak ingebracht in een nieuwe B.V. onder een holding (1 juli 2024)',
    aanvrager: { voorletters: 'S.', achternaam: 'Kuipers', geslacht: 'M', geboortedatum: '1986-04-17', woonplaats: 'Zutphen' },
    accountant: { naam: 'Berkelland Accountants', plaats: 'Zutphen', kvk: '00009501', soort: 'samenstellingsverklaring' },
    box3: { 2023: 28000, 2024: 31000, 2025: 35000 },
    ondernemingen,
    gebeurtenissen: [
      'Per 1 juli 2024 is de eenmanszaak Kuipers Klimaattechniek geruisloos ingebracht in Kuipers Klimaattechniek B.V. (art. 3.65 Wet IB 2001) tegen uitreiking van aandelen; alle activa en passiva zijn tegen boekwaarde overgegaan.',
      'Direct aansluitend zijn de aandelen Kuipers Klimaattechniek B.V. via een aandelenfusie ingebracht in Kuipers Beheer B.V.',
      'Vanaf 1 juli 2024 ontvangt de DGA loon van Kuipers Klimaattechniek B.V.',
    ],
    organogram: {
      knopen: [],
      lijnen: [],
      situaties: [{ id: 's1', titel: 'Situatie tot en met 30 juni 2024', tekst: 'S. Kuipers\n    > Kuipers Klimaattechniek (eenmanszaak, sinds 1 maart 2015)' }],
    },
    structuur: 'S. Kuipers\n    > 100% Kuipers Beheer B.V. (opgericht 2024)\n        > 100% Kuipers Klimaattechniek B.V. (sinds 1 juli 2024; activiteiten sinds 2015)\n    > Kuipers Klimaattechniek (eenmanszaak tot en met 30 juni 2024)',
    leerpunten,
  };
}

/** Waar let je op? Met de bedragen die ZIB zelf berekent (zie voorbeelden.mjs). */
function leerpunten({ model, dossier, zib, euro, berekenZIB }) {
  const ink = zib.inkomen;
  const a = (id) => zib.ondernemingen.find((x) => x.id === id);
  const ez24 = a(EZ).jaren[2024].inkomen.totaal;
  const bv24 = a(BV).jaren[2024].inkomen.totaal;
  const bv25 = a(BV).jaren[2025].inkomen;
  const bijt25 = bv25.neg.find((x) => /bijtelling/i.test(x.label))?.bedrag || 0;
  const route2 = berekenZIB({ ...dossier, instellingen: { ...dossier.instellingen, box2Route: 'route2' } });
  const holdingKort = (a(H).box2?.redenen || []).some((x) => /36 maanden/.test(x));
  const ev = model.ond.get(BV).res[2024].ev;
  const laatsteLager = ink.basis === ink.perJaar[2025] && ink.perJaar[2025] < ink.gemiddelde;
  return [
    'Per 1 juli 2024 is de eenmanszaak geruisloos ingebracht in Kuipers Klimaattechniek B.V. Bij de B.V. staat de start van de activiteiten op 1 maart 2015: InCoyle telt de jaren van de eenmanszaak mee voor de ondernemersduur en ziet de B.V. niet als starter.',
    `2024 bestaat uit twee halve jaren: de eenmanszaak tot en met 30 juni (${euro(ez24)} na correcties) en het loon uit de B.V. vanaf 1 juli (${euro(bv24)}). InCoyle meldt bij alle drie de ondernemingen dat boekjaar 2024 korter is dan 12 maanden. Dat klopt: samen vormen de twee helften een volledig jaar van ${euro(ink.perJaar[2024])}.`,
    'Over 2025 heeft de eenmanszaak geen cijfers meer. InCoyle meldt dat, maar hier is dat juist: vanaf de inbreng komt het inkomen uit de B.V. De eenmanszaak staat daarom op niet actief.',
    `Het inkomen per jaar is ${euro(ink.perJaar[2023])} (2023), ${euro(ink.perJaar[2024])} (2024) en ${euro(ink.perJaar[2025])} (2025: loon ${euro(bv25.basis)} min bijtelling ${euro(bijt25)}).${laatsteLager ? ` Het laatste jaar is lager dan het gemiddelde (${euro(ink.gemiddelde)}), dus rekent NHG met ${euro(ink.basis)}.` : ` NHG rekent met ${euro(ink.basis)}.`} Het controlejaar 2026 (negen maanden, herleid naar een jaar ${euro(ink.controleExtr)}) bevestigt dat niveau.`,
    `De winst van de B.V. telt bij route 1 niet mee: er gaat geen dividend naar privé (het dividend van de B.V. blijft in Kuipers Beheer). Kies je bij de rekenkeuzes route 2 (overwinst), dan telt InCoyle ${euro(route2.inkomen.box2)} overwinst mee en wordt het toetsinkomen ${euro(route2.toetsinkomen)}.${holdingKort ? ' Kuipers Beheer krijgt geen overwinst: korter dan 36 maanden actief.' : ''}`,
    `Controleer de inbrengbalans in de jaarrekening 2024 van de B.V.: het ondernemingsvermogen van de eenmanszaak per 30 juni 2024 (${euro(ev.inbreng)}) is gestort als aandelenkapitaal (${euro(ev.posten.begin.evKapitaal)}) en agio (${euro(ev.posten.begin.evAgio)}). Kuipers Beheer waardeert de B.V. tegen nettovermogenswaarde.`,
  ];
}
