// Fictieve complexe DGA-groepen om mee te oefenen. Namen, KvK-nummers en bedragen zijn verzonnen; overeenkomsten met
// bestaande personen of ondernemingen berusten op toeval. Elk voorbeeld laat een ander soort structuur of belang zien
// en gebruikt een ander toetskader.

const nu = '2026-11-16T09:00:00.000Z';
const T = [2023, 2024, 2025];

const HOLDING = '64.21 Financiële holdings';
const BOUWTIMMEREN = '43.32 Bouwtimmeren';
const SBI = {
  ond_mln_beheer: HOLDING, ond_mln_groep: HOLDING, ond_mln_bouw: '41.20 Algemene burgerlijke en utiliteitsbouw',
  ond_mln_vastgoed: '68.20 Verhuur van eigen of geleasd onroerend goed', ond_mln_prefab: '23.61 Vervaardiging van producten van beton voor de bouw',
  ond_yil_beheer: HOLDING, ond_yil_delta: HOLDING, ond_yil_infra: '42.11 Wegenbouw', ond_yil_materieel: '77.32 Verhuur van machines en werktuigen voor de bouw',
  ond_yil_kustlijn: '42.91 Waterbouw', ond_yil_innovatie: '26.51 Vervaardiging van meet- en regelapparatuur',
  ond_haan_jh: HOLDING, ond_haan_zorg: HOLDING, ond_haan_thuis: '88.10 Maatschappelijke dienstverlening (thuiszorg)', ond_haan_kraam: '86.92 Paramedische praktijken (kraamzorg)',
  ond_aero_rb: HOLDING, ond_aero_holding: HOLDING, ond_aero_inspecties: '71.20 Technische keuring en controle',
  ond_verh_holding: HOLDING, ond_verh_transport: '49.41 Goederenvervoer over de weg', ond_verh_opslag: '52.10 Opslag',
  ond_claes_holding: HOLDING, ond_claes_nl: BOUWTIMMEREN, ond_claes_be: BOUWTIMMEREN, ond_claes_de: BOUWTIMMEREN,
  ond_hend_vof: '56.21 Eventcatering', ond_hend_holding: HOLDING, ond_hend_bakkerij: '10.71 Vervaardiging van brood en vers banketbakkerswerk',
  ond_hend_koffie: '56.30 Cafés', ond_hend_truck: '56.10 Restaurants',
};

/** Totaalposten van één boekjaar. */
const rij = (omzet, nettowinst, ev, bt, va, kvv, extra = {}) => ({ omzet, nettowinst, ev, bt, va, kvv, ...extra });

/** Drie definitieve boekjaren, optioneel het eerste halfjaar van 2026, met per jaar aanvullende gegevens. */
function cijfers(drie, lopend, perJaar = {}) {
  const uit = {};
  T.forEach((y, i) => { if (drie[i]) uit[y] = { status: 'definitief', bzi: drie[i], ...(perJaar[y] || {}) }; });
  if (lopend) uit[2026] = { status: 'tussentijds', van: '2026-01-01', tot: '2026-06-30', bzi: lopend, ...(perJaar[2026] || {}) };
  return uit;
}

const bv = (id, naam, kvk, activiteit, startdatum, aandeelPct, parentId, jaren, extra = {}) => ({
  id, naam, rechtsvorm: 'BV', kvk: `0000${kvk}`, activiteit, startdatum, aandeelPct, direct: !parentId, ...(parentId ? { parentId } : {}),
  land: 'NL', belastingplichtig: 'NL', actief: true, meenemen: true, beroepsgroep: 'overig', jaren, ...extra,
});

/** IB-aangifte per jaar voor één onderneming: [loon, bijtelling, dividend]. */
const ibReeks = (ondId, reeks, box3 = []) => Object.fromEntries(T.map((y, i) => [y, {
  perOnd: { [ondId]: { loon: reeks[i][0], bijtelling: reeks[i][1], dividend: reeks[i][2] } }, ...(box3[i] ? { box3: box3[i] } : {}),
}]));

function dossier(v) {
  return {
    id: `dos_demo_groep_${v.sleutel}`, type: 'dossier', nummer: `ZIB-2026-${v.nummer}`, soort: v.soort || 'IKV', kader: v.kader,
    ...(v.metNhg ? { metNhg: true } : {}), demo: true, groepsvoorbeeld: true, status: 'beoordeling_1', statusDatum: nu, niveau: 'Top',
    behandelaar: 'A. de Groot', advieskantoorId: v.kantoor || 'adv_demo_vandijk', aangemaakt: nu, gewijzigd: nu,
    berekeningsdatum: v.datum, datumAanvraag: v.datum, label: v.label, leningnummer: `DEMO-${v.nummer}`, via: 'Adviseur',
    aanvrager: v.aanvrager, instellingen: { laatsteToetsjaar: 2025, controlejaar: true, initieelAantalOndernemingen: v.ondernemingen.length, box2Route: 'route1', ...v.instellingen },
    loondienst: { meenemen: false, voorStartMeenemen: true }, ondernemingen: v.ondernemingen.map((o) => ({ ...o, sbi: SBI[o.id] })), ib: v.ib,
    ...(v.organogram ? { organogram: v.organogram } : {}), ...(v.beleidsinvoer ? { beleidsinvoer: v.beleidsinvoer } : {}),
    ...(v.extra || {}), weergave: 'viiz',
    notities: { algemeen: `Fictief voorbeeld: ${v.titel}.\n\nStructuur\n${v.structuur}\n\nWaar let je op?\n${v.leerpunten.map((x) => `- ${x}`).join('\n')}`,
      controles: { google: 'Ja', kvk: 'Ja', boekhouder: 'Ja', aflos: 'Ja', ubo: 'Ja', big: 'N.v.t.', lrk: 'N.v.t.' } },
    historie: [{ at: nu, door: 'A. de Groot', actie: 'Oefendossier aangemaakt' }],
  };
}

// 1. Familiebedrijf in een STAK: 40% economisch belang, geen zeggenschap, drie werkmaatschappijen en een joint venture.
function familieStak() {
  const H = 'ond_mln_beheer'; const G = 'ond_mln_groep'; const B = 'ond_mln_bouw'; const V = 'ond_mln_vastgoed'; const P = 'ond_mln_prefab';
  return dossier({
    sleutel: 'stak', nummer: '0140', soort: 'ANALYSE', kader: 'NHG', label: '', datum: '2026-10-15',
    titel: 'familiebedrijf in een STAK met 40% economisch belang',
    aanvrager: { voorletters: 'G.', tussenvoegsel: 'van der', achternaam: 'Meulen', geslacht: 'M', geboortedatum: '1975-02-14', woonplaats: 'Tiel' },
    ondernemingen: [
      bv(H, 'GvdM Beheer B.V.', '0701', 'Persoonlijke holding', '2012-03-01', 100, null, cijfers([
        rij(96000, 124000, 410000, 470000, 190000, 30000), rij(100000, 146000, 486000, 552000, 240000, 32000), rij(104000, 168000, 574000, 646000, 305000, 35000),
      ], rij(53000, 34000, 590000, 664000, 318000, 36000), {
        2023: { geldstromen: { ontvangenFee: { [G]: 96000 }, ontvangenDividend: { [G]: 120000 }, dividendDGA: 60000 } },
        2024: { geldstromen: { ontvangenFee: { [G]: 100000 }, ontvangenDividend: { [G]: 140000 }, dividendDGA: 70000 } },
        2025: { geldstromen: { ontvangenFee: { [G]: 104000 }, ontvangenDividend: { [G]: 160000 }, dividendDGA: 80000 } },
      })),
      bv(G, 'Meulen Groep B.V.', '0702', 'Tussenholding (aandelen in een STAK)', '1998-01-01', 40, H, cijfers([
        rij(420000, 360000, 1900000, 2600000, 700000, 300000, { managementFee: 96000, internDividend: 300000 }),
        rij(446000, 420000, 1970000, 2700000, 760000, 310000, { managementFee: 100000, internDividend: 350000 }),
        rij(472000, 480000, 2050000, 2800000, 800000, 330000, { managementFee: 104000, internDividend: 400000 }),
      ], rij(240000, 96000, 2146000, 2860000, 830000, 335000, { managementFee: 53000 }), {
        2023: { geldstromen: { ontvangenFee: { [B]: 300000, [V]: 40000, [P]: 80000 }, ontvangenDividend: { [B]: 280000, [V]: 60000, [P]: 30000 } } },
        2024: { geldstromen: { ontvangenFee: { [B]: 320000, [V]: 42000, [P]: 84000 }, ontvangenDividend: { [B]: 320000, [V]: 70000, [P]: 36000 } } },
        2025: { geldstromen: { ontvangenFee: { [B]: 340000, [V]: 44000, [P]: 88000 }, ontvangenDividend: { [B]: 360000, [V]: 80000, [P]: 42000 } } },
      })),
      bv(B, 'Meulen Bouw B.V.', '0703', 'Aannemer utiliteitsbouw', '1998-01-01', 100, G, cijfers([
        rij(8200000, 420000, 1400000, 3900000, 2900000, 2100000, { managementFee: 300000, internDividend: 280000 }),
        rij(8900000, 480000, 1560000, 4200000, 3150000, 2250000, { managementFee: 320000, internDividend: 320000 }),
        rij(9600000, 530000, 1730000, 4500000, 3400000, 2400000, { managementFee: 340000, internDividend: 360000 }),
      ], rij(4900000, 250000, 1980000, 4650000, 3520000, 2450000, { managementFee: 172000 }))),
      bv(V, 'Meulen Vastgoed B.V.', '0704', 'Verhuur bedrijfspanden aan de groep', '2003-06-01', 100, G, cijfers([
        rij(360000, 110000, 900000, 2600000, 120000, 90000, { managementFee: 40000, internDividend: 60000 }),
        rij(372000, 120000, 950000, 2550000, 130000, 90000, { managementFee: 42000, internDividend: 70000 }),
        rij(384000, 128000, 998000, 2500000, 140000, 95000, { managementFee: 44000, internDividend: 80000 }),
      ], rij(196000, 66000, 1064000, 2470000, 150000, 96000, { managementFee: 22000 }))),
      bv(P, 'Meulen Prefab B.V.', '0705', 'Prefab betonelementen (joint venture)', '2015-09-01', 60, G, cijfers([
        rij(2400000, 85000, 380000, 980000, 640000, 430000, { managementFee: 80000, internDividend: 50000 }),
        rij(2600000, 95000, 415000, 1040000, 690000, 450000, { managementFee: 84000, internDividend: 60000 }),
        rij(2800000, 110000, 455000, 1100000, 730000, 470000, { managementFee: 88000, internDividend: 70000 }),
      ], rij(1450000, 58000, 513000, 1130000, 760000, 480000, { managementFee: 45000 }))),
    ],
    ib: { ...ibReeks(H, [[78000, 4200, 60000], [81000, 4300, 70000], [84000, 4400, 80000]], [65000, 72000, 81000]), 2026: { perOnd: { [H]: { loon: 43200, bijtelling: 2250 } } } },
    organogram: {
      knopen: [
        { id: 'k_stak', soort: 'stak', naam: 'Stichting Administratiekantoor Meulen', toelichting: 'Houdt de aandelen van Meulen Groep; bestuur: drie familieleden, besluiten bij meerderheid' },
        { id: 'k_broer', soort: 'persoon', naam: 'H. van der Meulen', toelichting: 'Broer, certificaathouder' },
        { id: 'k_zus', soort: 'persoon', naam: 'A. van der Meulen', toelichting: 'Zus, certificaathouder' },
        { id: 'k_partner', soort: 'bv', naam: 'Betonpartners Holding B.V.', toelichting: 'Partner in de joint venture' },
      ],
      lijnen: [
        { id: 'l1', van: 'k_broer', naar: G, pct: 35, soort: 'certificaten' },
        { id: 'l2', van: 'k_zus', naar: G, pct: 25, soort: 'certificaten' },
        { id: 'l3', van: 'k_stak', naar: G, pct: 100, soort: 'aandelen' },
        { id: 'l4', van: 'k_partner', naar: P, pct: 40, soort: 'aandelen' },
      ],
    },
    structuur: 'G. van der Meulen\n    > 100% GvdM Beheer B.V.\n        > 40% Meulen Groep B.V. (certificaten; aandelen in een STAK)\n            > 100% Meulen Bouw B.V.\n            > 100% Meulen Vastgoed B.V.\n            > 60% Meulen Prefab B.V. (40% bij Betonpartners Holding B.V.)',
    leerpunten: [
      'De aanvrager heeft 40% economisch belang maar geen zeggenschap: de STAK besluit bij meerderheid. Overwinst uit de groep is daarom niet zelfstandig onttrekbaar.',
      'Vergelijk bij de inkomensanalyse hoe de geldverstrekkers omgaan met het ontvangen dividend uit een minderheidsbelang.',
      'Volg de geldstromen: het dividend uit de werkmaatschappijen gaat via Meulen Groep voor 40% naar de holding en pas daarna (deels) naar privé.',
    ],
  });
}

// 2. Piramide: meerderheid per laag, maar economisch minder dan de helft in de grootste werkmaatschappij.
function piramide() {
  const H = 'ond_yil_beheer'; const D = 'ond_yil_delta'; const I = 'ond_yil_infra'; const M = 'ond_yil_materieel'; const K = 'ond_yil_kustlijn'; const N = 'ond_yil_innovatie';
  return dossier({
    sleutel: 'piramide', nummer: '0141', kader: 'ABN', label: 'ABN AMRO', datum: '2026-10-20', kantoor: 'adv_demo_westland',
    titel: 'piramide met 70% × 60% = 42% economisch belang',
    aanvrager: { voorletters: 'M.', achternaam: 'Yilmaz', geslacht: 'M', geboortedatum: '1978-08-30', woonplaats: 'Vlaardingen' },
    extra: { afdeling: 'IMV' },
    ondernemingen: [
      bv(H, 'Yilmaz Beheer B.V.', '0711', 'Persoonlijke holding', '2011-05-01', 100, null, cijfers([
        rij(120000, 182000, 760000, 840000, 310000, 40000), rij(126000, 214000, 884000, 970000, 380000, 42000), rij(132000, 236000, 1020000, 1110000, 455000, 44000),
      ], rij(68000, 58000, 1048000, 1140000, 470000, 46000), {
        2023: { geldstromen: { ontvangenFee: { [D]: 120000 }, ontvangenDividend: { [D]: 126000, [K]: 58800 }, dividendDGA: 90000 } },
        2024: { geldstromen: { ontvangenFee: { [D]: 126000 }, ontvangenDividend: { [D]: 147000, [K]: 68600 }, dividendDGA: 90000 } },
        2025: { geldstromen: { ontvangenFee: { [D]: 132000 }, ontvangenDividend: { [D]: 168000, [K]: 73500 }, dividendDGA: 100000 } },
      })),
      bv(D, 'Delta Bouwgroep Holding B.V.', '0712', 'Tussenholding', '2014-01-01', 70, H, cijfers([
        rij(380000, 240000, 980000, 1500000, 420000, 210000, { managementFee: 120000, internDividend: 180000 }),
        rij(405000, 275000, 1045000, 1580000, 460000, 220000, { managementFee: 126000, internDividend: 210000 }),
        rij(430000, 310000, 1115000, 1660000, 500000, 230000, { managementFee: 132000, internDividend: 240000 }),
      ], rij(220000, 88000, 1203000, 1710000, 525000, 235000, { managementFee: 68000 }), {
        2023: { geldstromen: { ontvangenFee: { [I]: 260000, [M]: 120000 }, ontvangenDividend: { [I]: 90000, [M]: 90000 } } },
        2024: { geldstromen: { ontvangenFee: { [I]: 280000, [M]: 125000 }, ontvangenDividend: { [I]: 108000, [M]: 100000 } } },
        2025: { geldstromen: { ontvangenFee: { [I]: 300000, [M]: 130000 }, ontvangenDividend: { [I]: 126000, [M]: 110000 } } },
      })),
      bv(I, 'Delta Infra B.V.', '0713', 'Grond-, weg- en waterbouw', '2014-01-01', 60, D, cijfers([
        rij(12400000, 610000, 2100000, 6200000, 4300000, 3000000, { managementFee: 260000, internDividend: 150000 }),
        rij(13300000, 690000, 2610000, 6700000, 4700000, 3200000, { managementFee: 280000, internDividend: 180000 }),
        rij(14100000, 740000, 3140000, 7200000, 5100000, 3400000, { managementFee: 300000, internDividend: 210000 }),
      ], rij(7200000, 350000, 3490000, 7450000, 5300000, 3480000, { managementFee: 150000 }))),
      bv(M, 'Delta Materieel B.V.', '0714', 'Verhuur groot materieel aan de groep', '2016-03-01', 100, D, cijfers([
        rij(1900000, 165000, 840000, 2400000, 520000, 410000, { managementFee: 120000, internDividend: 90000 }),
        rij(2050000, 182000, 922000, 2500000, 570000, 430000, { managementFee: 125000, internDividend: 100000 }),
        rij(2200000, 196000, 1008000, 2600000, 610000, 445000, { managementFee: 130000, internDividend: 110000 }),
      ], rij(1130000, 98000, 1106000, 2650000, 640000, 450000, { managementFee: 65000 }))),
      bv(K, 'Kustlijn Bagger B.V.', '0715', 'Baggerwerken (joint venture, 51% bij een derde)', '2017-07-01', 49, H, cijfers([
        rij(5200000, 260000, 900000, 2300000, 1500000, 1000000, { internDividend: 120000 }),
        rij(5600000, 300000, 1060000, 2500000, 1650000, 1080000, { internDividend: 140000 }),
        rij(5900000, 310000, 1220000, 2650000, 1780000, 1130000, { internDividend: 150000 }),
      ], rij(3000000, 150000, 1370000, 2750000, 1860000, 1160000))),
      bv(N, 'Yilmaz Innovatie B.V.', '0716', 'Ontwikkeling sensoren voor dijkbewaking', '2025-03-01', 100, H, {
        2025: { status: 'definitief', van: '2025-03-01', tot: '2025-12-31', bzi: rij(40000, -68000, 32000, 120000, 70000, 88000) },
        2026: { status: 'tussentijds', van: '2026-01-01', tot: '2026-06-30', bzi: rij(55000, -21000, 11000, 130000, 62000, 119000) },
      }),
    ],
    ib: { ...ibReeks(H, [[92000, 5200, 90000], [95000, 5300, 90000], [98000, 5400, 100000]], [120000, 140000, 165000]), 2026: { perOnd: { [H]: { loon: 50400, bijtelling: 2800 } } } },
    organogram: {
      knopen: [
        { id: 'k_mede', soort: 'bv', naam: 'Van Ast Holding B.V.', toelichting: 'Medeaandeelhouder Delta Bouwgroep Holding' },
        { id: 'k_infra', soort: 'bv', naam: 'Rijnmond Infra Participaties B.V.', toelichting: 'Medeaandeelhouder Delta Infra' },
        { id: 'k_bagger', soort: 'bv', naam: 'Noordzee Dredging Holding B.V.', toelichting: 'Meerderheidsaandeelhouder Kustlijn Bagger' },
      ],
      lijnen: [
        { id: 'l1', van: 'k_mede', naar: D, pct: 30, soort: 'aandelen' },
        { id: 'l2', van: 'k_infra', naar: I, pct: 40, soort: 'aandelen' },
        { id: 'l3', van: 'k_bagger', naar: K, pct: 51, soort: 'aandelen' },
      ],
    },
    structuur: 'M. Yilmaz\n    > 100% Yilmaz Beheer B.V.\n        > 70% Delta Bouwgroep Holding B.V.\n            > 60% Delta Infra B.V. (indirect 42%)\n            > 100% Delta Materieel B.V. (indirect 70%)\n        > 49% Kustlijn Bagger B.V.\n        > 100% Yilmaz Innovatie B.V. (gestart in 2025, verlieslatend)',
    leerpunten: [
      'Per laag is er een meerderheid, maar economisch houdt de aanvrager 42% van Delta Infra: reken het belang door de hele keten.',
      'Kustlijn Bagger is een minderheidsbelang: alleen werkelijk ontvangen dividend kan meetellen.',
      'Yilmaz Innovatie bestaat korter dan twee boekjaren, maakt verlies en haalt de liquiditeitsnorm niet. Daardoor staat het dossier op niet akkoord: het berekende inkomen blijft zichtbaar en bij Fiattering motiveer je of je afwijkt.',
      'Open onderaan de onderneming in Berekening de keuzes om een rekenwaarde aan te passen of een inkomensbesluit vast te leggen.',
    ],
  });
}

// 3. Echtpaar met twee holdings: samen 100%, ieder afzonderlijk 50%.
function echtpaar() {
  const H = 'ond_haan_jh'; const Z = 'ond_haan_zorg'; const T1 = 'ond_haan_thuis'; const K = 'ond_haan_kraam';
  return dossier({
    sleutel: 'echtpaar', nummer: '0142', kader: 'VENN', label: 'Venn', datum: '2026-10-05', kantoor: 'adv_demo_rijnmond',
    titel: 'echtpaar met twee holdings: samen 100%, ieder 50%',
    aanvrager: { voorletters: 'J.', tussenvoegsel: 'de', achternaam: 'Haan', geslacht: 'V', geboortedatum: '1982-11-23', woonplaats: 'Culemborg' },
    beleidsinvoer: { VENN: { sector: 'toegestaan', bronVersie: '2026-07', faillissement: 'nee', verhuurInOnderneming: 'nee' } },
    ondernemingen: [
      bv(H, 'JH Beheer B.V.', '0721', 'Persoonlijke holding', '2015-04-01', 100, null, cijfers([
        rij(72000, 98000, 300000, 330000, 150000, 15000), rij(75000, 111000, 366000, 398000, 195000, 16000), rij(78000, 124000, 440000, 474000, 250000, 17000),
      ], rij(40000, 28000, 454000, 490000, 262000, 18000), {
        2023: { geldstromen: { ontvangenFee: { [Z]: 72000 }, ontvangenDividend: { [Z]: 80000 }, dividendDGA: 45000 } },
        2024: { geldstromen: { ontvangenFee: { [Z]: 75000 }, ontvangenDividend: { [Z]: 90000 }, dividendDGA: 45000 } },
        2025: { geldstromen: { ontvangenFee: { [Z]: 78000 }, ontvangenDividend: { [Z]: 100000 }, dividendDGA: 50000 } },
      })),
      bv(Z, 'De Haan Zorggroep B.V.', '0722', 'Moedermaatschappij zorgorganisatie', '2015-04-01', 50, H, cijfers([
        rij(260000, 175000, 620000, 900000, 340000, 140000, { managementFee: 72000, internDividend: 160000 }),
        rij(275000, 195000, 635000, 930000, 360000, 150000, { managementFee: 75000, internDividend: 180000 }),
        rij(290000, 215000, 650000, 960000, 385000, 155000, { managementFee: 78000, internDividend: 200000 }),
      ], rij(150000, 62000, 712000, 990000, 410000, 160000, { managementFee: 40000 }), {
        2023: { geldstromen: { ontvangenFee: { [T1]: 180000, [K]: 80000 }, ontvangenDividend: { [T1]: 130000, [K]: 40000 } } },
        2024: { geldstromen: { ontvangenFee: { [T1]: 190000, [K]: 85000 }, ontvangenDividend: { [T1]: 145000, [K]: 45000 } } },
        2025: { geldstromen: { ontvangenFee: { [T1]: 200000, [K]: 90000 }, ontvangenDividend: { [T1]: 160000, [K]: 50000 } } },
      }), { zeggenschap: true }),
      bv(T1, 'Thuiszorg Rivierenland B.V.', '0723', 'Thuiszorg', '2015-04-01', 100, Z, cijfers([
        rij(3100000, 165000, 520000, 1150000, 880000, 560000, { managementFee: 180000, internDividend: 130000 }),
        rij(3350000, 185000, 575000, 1240000, 950000, 600000, { managementFee: 190000, internDividend: 145000 }),
        rij(3600000, 205000, 620000, 1320000, 1020000, 640000, { managementFee: 200000, internDividend: 160000 }),
      ], rij(1850000, 98000, 718000, 1380000, 1070000, 655000, { managementFee: 100000 }))),
      bv(K, 'Kraamzorg Rivierenland B.V.', '0724', 'Kraamzorg', '2019-02-01', 100, Z, cijfers([
        rij(1200000, 58000, 190000, 480000, 340000, 245000, { managementFee: 80000, internDividend: 40000 }),
        rij(1280000, 64000, 209000, 510000, 365000, 255000, { managementFee: 85000, internDividend: 45000 }),
        rij(1360000, 71000, 230000, 545000, 395000, 270000, { managementFee: 90000, internDividend: 50000 }),
      ], rij(700000, 36000, 266000, 565000, 415000, 275000, { managementFee: 46000 }))),
    ],
    ib: { ...ibReeks(H, [[70000, 3600, 45000], [72000, 3700, 45000], [75000, 3800, 50000]], [38000, 44000, 52000]), 2026: { perOnd: { [H]: { loon: 39000, bijtelling: 1950 } } } },
    organogram: {
      knopen: [{ id: 'k_eb', soort: 'bv', naam: 'EB Beheer B.V.', toelichting: 'Persoonlijke holding van de echtgenoot; ook 50% van De Haan Zorggroep' }],
      lijnen: [{ id: 'l1', van: 'k_eb', naar: Z, pct: 50, soort: 'aandelen' }],
    },
    structuur: 'J. de Haan\n    > 100% JH Beheer B.V.\n        > 50% De Haan Zorggroep B.V. (50% bij EB Beheer B.V. van de echtgenoot)\n            > 100% Thuiszorg Rivierenland B.V.\n            > 100% Kraamzorg Rivierenland B.V.',
    leerpunten: [
      'Ieder heeft 50%: alleen samen is er een meerderheid. De statuten regelen de zeggenschap; leg de onderbouwing daarvan vast.',
      'Als beiden in de aanvraag zitten, tel het inkomen van beide holdings mee. Hier vraagt alleen de aanvraagster aan.',
      'Venn accepteert maximaal één holding en één werkmaatschappij. Deze groep is groter: InCoyle toont een indicatie en zet de reden bij Fiattering. Kies bij Klantgegevens de soort Inkomensanalyse om te zien welke geldverstrekkers de structuur wel accepteren.',
    ],
  });
}

// 4. Management buy-in: het belang groeit in drie jaar van 15% naar 51%.
function buyIn() {
  const H = 'ond_aero_rb'; const A = 'ond_aero_holding'; const W = 'ond_aero_inspecties';
  return dossier({
    sleutel: 'buyin', nummer: '0143', kader: 'NHG', metNhg: true, label: '', datum: '2026-09-30', kantoor: 'adv_demo_westland',
    titel: 'management buy-in waarbij het belang groeit van 15% naar 51%',
    aanvrager: { voorletters: 'R.', achternaam: 'Bouwman', geslacht: 'M', geboortedatum: '1987-05-09', woonplaats: 'Eindhoven' },
    instellingen: { box2Route: 'combinatie' },
    ondernemingen: [
      bv(H, 'RB Participaties B.V.', '0731', 'Persoonlijke holding', '2021-09-01', 100, null, cijfers([
        rij(84000, 19000, 95000, 180000, 60000, 25000), rij(90000, 36000, 131000, 300000, 85000, 28000), rij(96000, 74000, 190000, 520000, 110000, 30000),
      ], rij(50000, 27000, 217000, 540000, 124000, 31000), {
        2023: { geldstromen: { ontvangenFee: { [A]: 84000 }, ontvangenDividend: { [A]: 15000 } } },
        2024: { geldstromen: { ontvangenFee: { [A]: 90000 }, ontvangenDividend: { [A]: 36000 } } },
        2025: { geldstromen: { ontvangenFee: { [A]: 96000 }, ontvangenDividend: { [A]: 76500 }, dividendDGA: 15000 } },
      })),
      bv(A, 'AeroScan Holding B.V.', '0732', 'Moedermaatschappij', '2017-01-01', 51, H, cijfers([
        rij(180000, 112000, 640000, 860000, 320000, 120000, { managementFee: 84000, internDividend: 100000 }),
        rij(195000, 135000, 655000, 900000, 345000, 130000, { managementFee: 90000, internDividend: 120000 }),
        rij(210000, 158000, 663000, 930000, 370000, 135000, { managementFee: 96000, internDividend: 150000 }),
      ], rij(110000, 48000, 711000, 955000, 390000, 138000, { managementFee: 50000 }), {
        2023: { aandeelPct: 15, geldstromen: { ontvangenFee: { [W]: 180000 }, ontvangenDividend: { [W]: 100000 } } },
        2024: { aandeelPct: 30, geldstromen: { ontvangenFee: { [W]: 195000 }, ontvangenDividend: { [W]: 120000 } } },
        2025: { aandeelPct: 51, geldstromen: { ontvangenFee: { [W]: 210000 }, ontvangenDividend: { [W]: 150000 } } },
        2026: { aandeelPct: 51 },
      })),
      bv(W, 'AeroScan Inspecties B.V.', '0733', 'Inspecties met drones', '2017-01-01', 100, A, cijfers([
        rij(2300000, 215000, 610000, 1250000, 930000, 480000, { managementFee: 180000, internDividend: 100000 }),
        rij(2650000, 262000, 752000, 1420000, 1060000, 520000, { managementFee: 195000, internDividend: 120000 }),
        rij(3000000, 305000, 907000, 1600000, 1210000, 560000, { managementFee: 210000, internDividend: 150000 }),
      ], rij(1600000, 150000, 1057000, 1700000, 1300000, 575000, { managementFee: 110000 }))),
    ],
    ib: { ...ibReeks(H, [[68000, 3400, 0], [74000, 3500, 0], [80000, 3600, 15000]], [12000, 15000, 21000]), 2026: { perOnd: { [H]: { loon: 42000, bijtelling: 1850 } } } },
    organogram: {
      knopen: [{ id: 'k_oprichter', soort: 'persoon', naam: 'F. Wouters', toelichting: 'Oprichter; bouwt zijn belang af van 85% naar 49%' }],
      lijnen: [{ id: 'l1', van: 'k_oprichter', naar: A, pct: 49, soort: 'aandelen' }],
      situaties: [
        { id: 's1', titel: 'Situatie 2023', tekst: 'R. Bouwman\n    > 100% RB Participaties B.V.\n        > 15% AeroScan Holding B.V.\n            > 100% AeroScan Inspecties B.V.' },
        { id: 's2', titel: 'Situatie 2024', tekst: 'R. Bouwman\n    > 100% RB Participaties B.V.\n        > 30% AeroScan Holding B.V.\n            > 100% AeroScan Inspecties B.V.' },
      ],
    },
    structuur: 'R. Bouwman\n    > 100% RB Participaties B.V.\n        > 51% AeroScan Holding B.V. (2023: 15%, 2024: 30%, 2025: 51%)\n            > 100% AeroScan Inspecties B.V.',
    leerpunten: [
      'Het belang groeit van 15% naar 51%. De overwinst rekent InCoyle met het belang in het laatste toetsjaar, door de hele keten: 100% × 51% × 100% = 51% in AeroScan Inspecties.',
      'Intern dividend telt niet dubbel: wat AeroScan Inspecties aan de holding uitkeert, is daar geen overwinst meer en telt alleen nog bij de ontvangende vennootschap.',
      'De meerderheid bestaat pas sinds 2025. Dividend en overwinst combineren mag alleen met een onderbouwing van de rekenexpert: leg vast waarom dit past bij de verdiencapaciteit.',
      'De aankoop van de aandelen is gefinancierd in de holding: kijk naar de solvabiliteit en de aflossingen.',
    ],
  });
}

// 5. Holding met een liquiditeitstekort en een rijke dochter: inzet van surplus werkkapitaal.
function surplus() {
  const H = 'ond_verh_holding'; const T1 = 'ond_verh_transport'; const O = 'ond_verh_opslag';
  return dossier({
    sleutel: 'surplus', nummer: '0144', kader: 'KNAB', label: 'Knab', datum: '2026-10-12', kantoor: 'adv_demo_rijnmond',
    titel: 'holding met een tekort en een dochter met surplus werkkapitaal',
    aanvrager: { voorletters: 'P.', achternaam: 'Verhoef', geslacht: 'M', geboortedatum: '1973-03-27', woonplaats: 'Waalwijk' },
    instellingen: { surplusWerkkapitaal: true },
    ondernemingen: [
      bv(H, 'Verhoef Holding B.V.', '0741', 'Holding en eigenaar logistiek pand', '2009-01-01', 100, null, cijfers([
        rij(180000, 92000, 420000, 1250000, 45000, 130000), rij(186000, 104000, 474000, 1220000, 48000, 125000), rij(192000, 118000, 532000, 1190000, 52000, 120000),
      ], rij(98000, 44000, 546000, 1175000, 55000, 118000), {
        2023: { geldstromen: { ontvangenFee: { [T1]: 110000 }, ontvangenDividend: { [T1]: 48000 }, dividendDGA: 50000 } },
        2024: { geldstromen: { ontvangenFee: { [T1]: 112000 }, ontvangenDividend: { [T1]: 56000 }, dividendDGA: 50000 } },
        2025: { geldstromen: { ontvangenFee: { [T1]: 114000 }, ontvangenDividend: { [T1]: 64000 }, dividendDGA: 60000 } },
      })),
      bv(T1, 'Verhoef Transport B.V.', '0742', 'Wegtransport', '2001-06-01', 80, H, cijfers([
        rij(6800000, 310000, 980000, 1900000, 1350000, 620000, { managementFee: 110000, internDividend: 60000 }),
        rij(7200000, 345000, 1255000, 2150000, 1590000, 640000, { managementFee: 112000, internDividend: 70000 }),
        rij(7500000, 372000, 1547000, 2420000, 1850000, 660000, { managementFee: 114000, internDividend: 80000 }),
      ], rij(3900000, 185000, 1732000, 2560000, 1970000, 670000, { managementFee: 58000 }), {
        2023: { geldstromen: { ontvangenFee: { [O]: 36000 } } }, 2024: { geldstromen: { ontvangenFee: { [O]: 37000 } } }, 2025: { geldstromen: { ontvangenFee: { [O]: 38000 } } },
      })),
      bv(O, 'Verhoef Opslag B.V.', '0743', 'Opslag en fulfilment', '2018-04-01', 100, T1, cijfers([
        rij(1400000, 42000, 150000, 520000, 210000, 245000, { managementFee: 36000 }),
        rij(1550000, 51000, 201000, 560000, 235000, 260000, { managementFee: 37000 }),
        rij(1700000, 60000, 261000, 600000, 262000, 280000, { managementFee: 38000 }),
      ], rij(900000, 32000, 293000, 620000, 280000, 290000, { managementFee: 19000 }))),
    ],
    ib: { ...ibReeks(H, [[88000, 4800, 50000], [90000, 4900, 50000], [93000, 5000, 60000]], [55000, 61000, 70000]), 2026: { perOnd: { [H]: { loon: 48000, bijtelling: 2500 } } } },
    organogram: {
      knopen: [{ id: 'k_mt', soort: 'bv', naam: 'Stichting Participatie Management Verhoef', toelichting: 'Twee managers houden samen 20% van Verhoef Transport' }],
      lijnen: [{ id: 'l1', van: 'k_mt', naar: T1, pct: 20, soort: 'certificaten' }],
    },
    structuur: 'P. Verhoef\n    > 100% Verhoef Holding B.V.\n        > 80% Verhoef Transport B.V.\n            > 100% Verhoef Opslag B.V.',
    leerpunten: [
      'De holding heeft te weinig werkkapitaal door de financiering van het pand; Verhoef Opslag zit net onder de norm.',
      'Bij Algemene rekenkeuzes staat "Surplus werkkapitaal uit meerderheidsbelangen inzetten" aan. Zet de keuze uit en bereken opnieuw om het verschil te zien.',
      'Van dochter naar moeder telt het surplus voor 80% (het belang); van moeder naar dochter voor 100%. De gevende vennootschap blijft zelf aan de normen voldoen.',
    ],
  });
}

// 6. Over de grens: werkmaatschappijen in Nederland, België en Duitsland.
function grensoverschrijdend() {
  const H = 'ond_claes_holding'; const N = 'ond_claes_nl'; const B = 'ond_claes_be'; const D = 'ond_claes_de';
  return dossier({
    sleutel: 'grens', nummer: '0145', kader: 'OPT', label: 'Optimaal', datum: '2026-10-08', kantoor: 'adv_demo_vandijk',
    titel: 'groep met werkmaatschappijen in Nederland, België en Duitsland',
    aanvrager: { voorletters: 'T.', achternaam: 'Claessen', geslacht: 'V', geboortedatum: '1980-01-17', woonplaats: 'Maastricht' },
    ondernemingen: [
      bv(H, 'Claessen Holding B.V.', '0751', 'Persoonlijke holding', '2010-02-01', 100, null, cijfers([
        rij(150000, 138000, 690000, 760000, 320000, 35000), rij(156000, 152000, 772000, 846000, 385000, 36000), rij(162000, 171000, 873000, 950000, 460000, 38000),
      ], rij(84000, 49000, 892000, 972000, 476000, 40000), {
        2023: { geldstromen: { ontvangenFee: { [N]: 90000, [B]: 36000, [D]: 24000 }, ontvangenDividend: { [N]: 70000, [B]: 30000, [D]: 15000 }, dividendDGA: 70000 } },
        2024: { geldstromen: { ontvangenFee: { [N]: 93000, [B]: 37500, [D]: 25500 }, ontvangenDividend: { [N]: 75000, [B]: 35000, [D]: 18750 }, dividendDGA: 70000 } },
        2025: { geldstromen: { ontvangenFee: { [N]: 96000, [B]: 39000, [D]: 27000 }, ontvangenDividend: { [N]: 80000, [B]: 40000, [D]: 22500 }, dividendDGA: 70000 } },
      })),
      bv(N, 'Claessen Interieurbouw B.V.', '0752', 'Interieurbouw', '2010-02-01', 100, H, cijfers([
        rij(3900000, 185000, 760000, 1500000, 1080000, 620000, { managementFee: 90000, internDividend: 70000 }),
        rij(4100000, 198000, 888000, 1620000, 1170000, 650000, { managementFee: 93000, internDividend: 75000 }),
        rij(4300000, 212000, 1020000, 1750000, 1270000, 680000, { managementFee: 96000, internDividend: 80000 }),
      ], rij(2250000, 108000, 1128000, 1880000, 1330000, 695000, { managementFee: 48000 }))),
      bv(B, 'Claessen Interieur België BV', '0753', 'Interieurbouw in Vlaanderen', '2016-09-01', 100, H, cijfers([
        rij(1600000, 72000, 240000, 610000, 430000, 300000, { managementFee: 36000, internDividend: 30000 }),
        rij(1750000, 84000, 289000, 670000, 480000, 325000, { managementFee: 37500, internDividend: 35000 }),
        rij(1900000, 96000, 345000, 730000, 535000, 345000, { managementFee: 39000, internDividend: 40000 }),
      ], rij(1000000, 49000, 394000, 760000, 565000, 355000, { managementFee: 20000 })), { land: 'BE', belastingplichtig: 'BE' }),
      bv(D, 'Claessen Innenausbau GmbH', '0754', 'Interieurbouw in Noordrijn-Westfalen', '2020-03-01', 75, H, cijfers([
        rij(980000, 38000, 130000, 390000, 270000, 215000, { managementFee: 24000, internDividend: 20000 }),
        rij(1120000, 46000, 151000, 430000, 305000, 235000, { managementFee: 25500, internDividend: 25000 }),
        rij(1260000, 55000, 176000, 470000, 340000, 250000, { managementFee: 27000, internDividend: 30000 }),
      ], rij(680000, 29000, 205000, 490000, 360000, 255000, { managementFee: 14000 })), { land: 'DE', belastingplichtig: 'DE' }),
    ],
    ib: { ...ibReeks(H, [[82000, 4300, 70000], [85000, 4400, 70000], [88000, 4500, 70000]], [96000, 104000, 118000]), 2026: { perOnd: { [H]: { loon: 45500, bijtelling: 2300 } } } },
    organogram: {
      knopen: [{ id: 'k_de', soort: 'persoon', naam: 'K. Hoffmann', toelichting: 'Bedrijfsleider en aandeelhouder van de Duitse GmbH' }],
      lijnen: [{ id: 'l1', van: 'k_de', naar: D, pct: 25, soort: 'aandelen' }],
    },
    structuur: 'T. Claessen\n    > 100% Claessen Holding B.V.\n        > 100% Claessen Interieurbouw B.V. (Nederland)\n        > 100% Claessen Interieur België BV (België)\n        > 75% Claessen Innenausbau GmbH (Duitsland)',
    leerpunten: [
      'Veel geldverstrekkers nemen geen inkomen uit buitenlandse ondernemingen mee. Vergelijk dit via een inkomensanalyse: kies bij Klantgegevens de soort Inkomensanalyse.',
      'Optimaal telt België, Duitsland en Luxemburg mee, maar vraagt om extra aandacht voor de jaarstukken en de belastingaangifte in dat land.',
      'De management fees uit het buitenland lopen via de holding: controleer of ze aansluiten op de cijfers van beide kanten.',
    ],
  });
}

// 7. IB en DGA door elkaar: v.o.f., holding met drie BV's en een verliesmaker met 0-inkomen.
function mengvorm() {
  const F = 'ond_hend_vof'; const H = 'ond_hend_holding'; const B = 'ond_hend_bakkerij'; const K = 'ond_hend_koffie'; const R = 'ond_hend_truck';
  return dossier({
    sleutel: 'mengvorm', nummer: '0146', kader: 'ASN', label: 'ASN Bank', datum: '2026-10-22', kantoor: 'adv_demo_westland',
    titel: 'v.o.f. naast een holding met drie BV’s, waarvan één verliesmaker',
    aanvrager: { voorletters: 'C.', achternaam: 'Hendriks', geslacht: 'M', geboortedatum: '1976-07-05', woonplaats: 'Deventer' },
    extra: { bestaandeRelatie: true, relatienummer: 'DEMO-88012' },
    ondernemingen: [
      { id: F, naam: 'Hendriks & Zn Catering', rechtsvorm: 'VOF', kvk: '00000761', activiteit: 'Catering (50%, samen met zijn vader)', startdatum: '2008-04-01', aandeelPct: 50,
        land: 'NL', belastingplichtig: 'NL', actief: true, meenemen: true, beroepsgroep: 'overig', direct: true,
        jaren: cijfers([rij(310000, 58000, 42000, 96000, 60000, 38000), rij(330000, 62000, 46000, 102000, 64000, 40000), rij(345000, 66000, 49000, 108000, 69000, 42000)], rij(180000, 33000, 52000, 112000, 72000, 43000)) },
      bv(H, 'Hendriks Holding B.V.', '0762', 'Persoonlijke holding', '2013-01-01', 100, null, cijfers([
        rij(60000, 66000, 380000, 420000, 180000, 22000), rij(63000, 78000, 428000, 472000, 215000, 23000), rij(66000, 84000, 482000, 530000, 255000, 24000),
      ], rij(34000, 19000, 501000, 548000, 268000, 25000), {
        2023: { geldstromen: { ontvangenFee: { [B]: 40000, [K]: 20000 }, ontvangenDividend: { [B]: 40000, [K]: 15000 }, dividendDGA: 30000 } },
        2024: { geldstromen: { ontvangenFee: { [B]: 42000, [K]: 21000 }, ontvangenDividend: { [B]: 45000, [K]: 20000 }, dividendDGA: 30000 } },
        2025: { geldstromen: { ontvangenFee: { [B]: 44000, [K]: 22000 }, ontvangenDividend: { [B]: 50000, [K]: 20000 }, dividendDGA: 30000 } },
      })),
      bv(B, 'Bakkerij De Korenaar B.V.', '0763', 'Ambachtelijke bakkerij', '2013-01-01', 100, H, cijfers([
        rij(1450000, 88000, 340000, 720000, 300000, 210000, { managementFee: 40000, internDividend: 40000 }),
        rij(1540000, 96000, 391000, 760000, 330000, 220000, { managementFee: 42000, internDividend: 45000 }),
        rij(1630000, 104000, 445000, 800000, 365000, 230000, { managementFee: 44000, internDividend: 50000 }),
      ], rij(830000, 52000, 497000, 825000, 390000, 235000, { managementFee: 22000 }))),
      bv(K, 'Koffiebar Mout B.V.', '0764', 'Koffiebars (drie vestigingen)', '2019-05-01', 100, H, cijfers([
        rij(780000, 36000, 120000, 340000, 130000, 110000, { managementFee: 20000, internDividend: 15000 }),
        rij(860000, 44000, 144000, 365000, 150000, 115000, { managementFee: 21000, internDividend: 20000 }),
        rij(930000, 52000, 176000, 390000, 175000, 120000, { managementFee: 22000, internDividend: 20000 }),
      ], rij(490000, 28000, 204000, 405000, 190000, 123000, { managementFee: 11000 }))),
      bv(R, 'Foodtruck Rijs B.V.', '0765', 'Foodtrucks op evenementen', '2023-03-01', 100, H, {
        2023: { status: 'definitief', van: '2023-03-01', tot: '2023-12-31', bzi: rij(120000, -31000, 19000, 140000, 35000, 71000) },
        2024: { status: 'definitief', bzi: rij(165000, -24000, -5000, 135000, 30000, 90000) },
        2025: { status: 'definitief', bzi: rij(190000, -12000, -17000, 125000, 28000, 102000) },
        2026: { status: 'tussentijds', van: '2026-01-01', tot: '2026-06-30', bzi: rij(110000, 4000, -13000, 122000, 32000, 98000) },
      }, { nulInkomen: true, inkomensbesluit: { soort: 'nul', motivatie: 'Verlieslatende onderneming zonder bestendig inkomen; alleen risicobeoordeling. Borgstelling van de holding is meegewogen.' } }),
    ],
    ib: {
      2023: { perOnd: { [F]: { sfw: 29000 }, [H]: { loon: 46000, bijtelling: 2900, dividend: 30000 } }, box3: 41000 },
      2024: { perOnd: { [F]: { sfw: 31000 }, [H]: { loon: 48000, bijtelling: 3000, dividend: 30000 } }, box3: 44000 },
      2025: { perOnd: { [F]: { sfw: 33000 }, [H]: { loon: 50000, bijtelling: 3100, dividend: 30000 } }, box3: 49000 },
      2026: { perOnd: { [H]: { loon: 26000, bijtelling: 1600 } } },
    },
    organogram: {
      knopen: [{ id: 'k_vader', soort: 'persoon', naam: 'B. Hendriks', toelichting: 'Vader, vennoot in de v.o.f.' }],
      lijnen: [{ id: 'l1', van: 'k_vader', naar: F, pct: 50, soort: 'aandelen' }],
    },
    structuur: 'C. Hendriks\n    > 50% Hendriks & Zn Catering (v.o.f.)\n    > 100% Hendriks Holding B.V.\n        > 100% Bakkerij De Korenaar B.V.\n        > 100% Koffiebar Mout B.V.\n        > 100% Foodtruck Rijs B.V. (0-inkomen)',
    leerpunten: [
      'Inkomen uit onderneming (v.o.f.) en inkomen als DGA lopen door elkaar. Elke vorm heeft eigen regels.',
      'ASN Bank kijkt naar maximaal drie entiteiten. Dit dossier heeft er meer: als bestaande relatie is dat een aandachtspunt, anders een afwijzing.',
      'Foodtruck Rijs maakt verlies en heeft een negatief eigen vermogen. De onderneming staat op 0-inkomen, maar vormt een risico: daarom geeft InCoyle onder ASN Bank geen inkomen af en blijft het berekende bedrag zichtbaar. Onderzoek of een kapitaalstorting vanuit de holding dat risico wegneemt.',
      'Bij de v.o.f. is de aanvrager hoofdelijk aansprakelijk voor alle schulden.',
    ],
  });
}

export function groepRecords() {
  return [familieStak(), piramide(), echtpaar(), buyIn(), surplus(), grensoverschrijdend(), mengvorm()];
}
