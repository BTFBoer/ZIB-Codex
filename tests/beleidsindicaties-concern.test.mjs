import assert from 'node:assert/strict';
import test from 'node:test';
import { demoRecords, beleidsvoorbeeldVoor } from '../public/js/data/demo.js';
import { bereken, vergelijkDossierVoorKader } from '../public/js/engine/index.js';

const concern = demoRecords().find((d) => d.id === 'dos_demo_bijzonder_getijwerk');
const dossierVoor = (kader) => vergelijkDossierVoorKader(structuredClone(concern), kader);
const bedragen = (r) => [r.rekenuitkomst.box1, r.rekenuitkomst.box2, r.rekenuitkomst.bedrag];

test('De drie afgesloten IB-kalenderjaren bevatten alle winst vanaf de start in mei', () => {
  const d = demoRecords().find((o) => o.nummer === 'ZIB-2026-0132');
  for (const [kader, bedrag] of Object.entries({ ATTENS: 91836, DYNAMIC: 91836, LLOYDS: 91836, NN: 91836, VENN: 98966 })) {
    const ikv = vergelijkDossierVoorKader(d, kader);
    assert.deepEqual(bedragen(bereken(ikv)), [bedrag, 0, bedrag], kader);
    const gat = structuredClone(ikv);
    gat.ondernemingen[0].jaren[2021].van = '2021-06-01';
    assert.equal(bereken(gat).rekenuitkomst.bedrag, null, kader);
  }
  const rabo = bereken(vergelijkDossierVoorKader(d, 'RABO'));
  assert.equal(rabo.rekenuitkomst.indicatieBron, 'nhg-referentie');
  assert.equal(rabo.rekenuitkomst.bedrag, bereken(vergelijkDossierVoorKader(d, 'NHG')).rekenuitkomst.bedrag);
  const nibc = bereken(vergelijkDossierVoorKader(d, 'NIBC'));
  assert.deepEqual(bedragen(nibc), [103953, 0, 103953]);
  assert.ok(!nibc.beleid.stappen.some((s) => s.label.includes('afslag voor kort-zelfstandigen')));
});

test('Lloyds gebruikt werkelijk kalenderloon wanneer de drie verantwoorde BV-boekjaren op 31 maart sluiten', () => {
  const d = vergelijkDossierVoorKader(demoRecords().find((o) => o.nummer === 'ZIB-2026-0103'), 'LLOYDS');
  d.beleidsinvoer = { ...d.beleidsinvoer, LLOYDS: { ...d.beleidsinvoer?.LLOYDS, gezamenlijkVolledigBelang: true } };
  assert.deepEqual(bedragen(bereken(d)), [396000, 4566667, 4962667]);
  const buitenlands = bereken(d);
  assert.match(buitenlands.rekenuitkomst.toelichting, /buitenlandse inkomen.*box 3/);
  assert.ok(buitenlands.beleid.checks.some((c) => c.tekst.includes('vooraf aan Lloyds')));
  d.beleidsinvoer.LLOYDS = { ...d.beleidsinvoer.LLOYDS, ikvBedrag: 120000, ikvOpsteller: 'Raadhuys', ikvDatum: '2026-10-19' };
  const onduidelijk = bereken(d);
  assert.equal(onduidelijk.beleid.bedrag, null);
  assert.ok(onduidelijk.beleid.stappen.some((s) => s.label.includes('buiten de bewijsroute') && s.waarde === 120000));
  const buitenValuta = structuredClone(d);
  buitenValuta.beleidsinvoer.LLOYDS.lloydsUitbetaling = 'andere_valuta';
  const afgewezen = bereken(buitenValuta);
  assert.equal(afgewezen.status, 'niet_akkoord');
  assert.equal(afgewezen.beleid.bedrag, null);
  assert.deepEqual(bedragen(afgewezen), [396000, 4566667, 4962667]);
  assert.ok(afgewezen.beleid.checks.some((c) => c.routeBeperking && c.tekst.includes('uitbetalingswijze')));
  d.beleidsinvoer.LLOYDS.lloydsUitbetaling = 'eur_rekening';
  assert.equal(bereken(d).beleid.bedrag, 120000, 'voorleggen aan de bank is optioneel');
  d.beleidsinvoer.LLOYDS.gezamenlijkVolledigBelang = false;
  assert.deepEqual(bedragen(bereken(d)), [396000, 0, 396000]);
  const bv = d.ondernemingen[0];
  bv.jaren[2024].van = '2024-05-01';
  assert.equal(bereken(d).rekenuitkomst.bedrag, null, 'tussen de twee jaarrekeningen ontbreekt april 2024');
  bv.jaren[2024].van = '2024-04-01';
  delete d.ib[2024].perOnd[bv.id].loon;
  assert.equal(bereken(d).rekenuitkomst.bedrag, null, 'een groepsjaarrekening vervangt de privéaangifte niet');
});

test('Bij Brinkhof blijft het onderbouwde groepsloon één persoonlijk bedrag en dividend een afzonderlijke post', () => {
  const d = demoRecords().find((o) => o.nummer === 'ZIB-2026-0130');
  for (const [kader, verwacht] of Object.entries({
    DYNAMIC: [164096, 120000, 284096], LLOYDS: [164096, 0, 164096], BIJBOUWE: [164096, 0, 164096],
  })) {
    const ikv = vergelijkDossierVoorKader(d, kader);
    const r = bereken(ikv);
    assert.deepEqual(bedragen(r), verwacht, kader);
    assert.equal(r.beleid.stappen.filter((s) => s.label.startsWith('Gezamenlijk DGA-loon')).length, 3, kader);
    const strijdig = structuredClone(ikv);
    strijdig.ib[2023].perOnd.ond_prk_brinkhof.loon = 190000;
    assert.equal(bereken(strijdig).rekenuitkomst.bedrag, null, kader);
  }
});

test('De starter met een deeljaar krijgt de perioden voor loon en eerste ondernemersjaar te zien', () => {
  const d = demoRecords().find((o) => o.nummer === 'ZIB-2026-0004');
  for (const kader of ['BUNQ', 'TULP']) {
    const r = bereken(vergelijkDossierVoorKader(d, kader));
    assert.equal(r.rekenuitkomst.bedrag, null);
    assert.match(r.beleid.checks.find((c) => c.rekeninvoer)?.tekst, /01-04-2024 tot en met 31-03-2025.*2022 en 2023/);
  }
  const lloyds = bereken(vergelijkDossierVoorKader(d, 'LLOYDS'));
  assert.equal(lloyds.rekenuitkomst.bedrag, 26833);
  assert.equal(lloyds.rekenuitkomst.indicatieBron, 'nhg-referentie');
  const teKort = bereken(vergelijkDossierVoorKader(d, 'VENN'));
  assert.equal(teKort.rekenuitkomst.bedrag, null);
  assert.ok(teKort.beleid.checks.some((c) => c.routeBeperking && c.tekst.includes('36 maanden')));
});

test('De weging van het concern gebruikt de zakelijke jaarbedragen en het persoonlijk ontvangen dividend', () => {
  const d = dossierVoor('BUNQ');
  d.instellingen.rekenwijze = '123';
  const r = bereken(d);
  // Dividenden in de IB van Beheer en Ontwerp BV samen: 39.900 / 42.000 / 54.800.
  // Zakelijk box 1 (inclusief voorbeloning): 174.700 / 150.600 / 113.400.
  assert.deepEqual(r.beleid.perJaar, { 2023: 214600, 2024: 192600, 2025: 168200 });
  assert.deepEqual(bedragen(r), [136017, 48050, 184067]);
  assert.equal(r.rekenuitkomst.indicatieBron, 'zib-jaargrondslag');
  assert.equal(r.beleid.bedrag, null);
  const dochter = d.ondernemingen.find((o) => o.id === 'ond_weide_montage');
  dochter.jaren[2025].div.dividenduitkering = 160000;
  assert.deepEqual(bedragen(bereken(d)), bedragen(r), 'een intern dividend aan de holding is geen privéontvangst');
  d.ib[2025].perOnd.ond_weide_beheer.dividend -= 10000;
  assert.deepEqual(bedragen(bereken(d)), [136017, 43050, 179067]);
  const dyn = bereken(dossierVoor('DYNAMIC'));
  assert.deepEqual(bedragen(dyn), [113400, 54800, 168200], 'het laatste kalenderjaar begrenst beide broncomponenten');
  assert.equal(dyn.beleid.bewijs, null);
});

test('Lloyds rekent met betaald loon en alleen bij bevestigd volledig bezit met dividend', () => {
  const d = dossierVoor('LLOYDS');
  const r = bereken(d);
  assert.deepEqual(bedragen(r), [119400, 0, 119400]);
  assert.equal(r.status, 'niet_akkoord', 'veertien bedrijven overschrijden het maximum van vier');
  d.beleidsinvoer = { LLOYDS: { gezamenlijkVolledigBelang: true } };
  assert.deepEqual(bedragen(bereken(d)), [119400, 54800, 174200]);
});

test('Een externe concernroute toont een expliciete referentie en behoudt werkelijke bronhiaten', () => {
  const d = dossierVoor('RABO');
  const r = bereken(d);
  assert.deepEqual(bedragen(r), [113400, 45567, 158967]);
  assert.equal(r.rekenuitkomst.indicatieBron, 'nhg-referentie');
  assert.equal(r.beleid.bewijs, null);
  const ing = beleidsvoorbeeldVoor('ING');
  delete ing.ib[2024].perOnd[ing.ondernemingen[0].id].sfw;
  assert.deepEqual(bedragen(bereken(ing)), [null, null, null]);
  for (const o of d.ondernemingen) o.jaren = {};
  d.ib = {};
  assert.deepEqual(bedragen(bereken(d)), [null, null, null]);
});

test('Ontbrekend persoonlijk loon of dividend bij één van twee BV’s is geen gerapporteerde nul', () => {
  for (const id of ['LLOYDS', 'DYNAMIC', 'BIJBOUWE', 'BUNQ']) {
    const d = dossierVoor(id);
    d.ondernemingen = d.ondernemingen.filter((o) => ['ond_weide_beheer', 'ond_weide_ontwerp_bv'].includes(o.id));
    d.instellingen = { ...d.instellingen, rekenwijze: id === 'BUNQ' ? '123' : '111' };
    d.beleidsinvoer = { [id]: { gezamenlijkVolledigBelang: true, actueelJaarinkomen: 200000 } };
    const r = bereken(d);
    assert.ok(Number.isFinite(r.berekendToetsinkomen), id);
    if (id === 'LLOYDS') assert.equal(r.berekendToetsinkomen, 144367);
    for (const [veld, label] of [['dividend', 'persoonlijk ontvangen dividend'], ['loon', 'persoonlijk DGA-loon']]) {
      const incompleet = structuredClone(d);
      const ib = incompleet.ib[2025].perOnd.ond_weide_beheer;
      delete ib[veld];
      const open = bereken(incompleet);
      assert.deepEqual(bedragen(open), [null, null, null], `${id} ${veld}`);
      assert.ok(open.beleid.checks.some((c) => c.rekeninvoer && c.tekst.includes('2025') && c.tekst.includes('Getijwerk Beheer') && c.tekst.includes(label)), id);
      ib[veld] = 0;
      assert.ok(Number.isFinite(bereken(incompleet).berekendToetsinkomen), `${id} expliciet nul`);
    }
  }
});

test('Lloyds gebruikt de kalenderjaar-IB bij aansluitende boekjaren en houdt een voorlopige of overlappende periode open', () => {
  const d = dossierVoor('LLOYDS');
  d.ondernemingen = d.ondernemingen.filter((o) => ['ond_weide_beheer', 'ond_weide_ontwerp_bv'].includes(o.id));
  const beheer = d.ondernemingen[0];
  d.beleidsinvoer = { LLOYDS: { gezamenlijkVolledigBelang: true } };
  beheer.jaren[2025].status = 'voorlopig';
  assert.equal(bereken(d).berekendToetsinkomen, null);
  beheer.jaren[2025].status = 'definitief';
  beheer.jaren[2025].van = '2024-07-01';
  assert.equal(bereken(d).berekendToetsinkomen, null, 'de oorspronkelijk kalenderjaarcijfers 2024 overlappen met het gewijzigde boekjaar');
  beheer.jaren[2024].tot = '2024-06-30';
  const r = bereken(d);
  assert.equal(r.berekendToetsinkomen, 144367);
  assert.ok(r.beleid.checks.some((c) => c.tekst.includes('IB-aangifte over het kalenderjaar')));
});

test('Een buiten beschouwing gelaten toetsjaar telt voor geen van beide boxen mee', () => {
  for (const [id, verwacht] of Object.entries({ LLOYDS: [23500, 0, 23500], DYNAMIC: [23500, 9000, 32500],
    BIJBOUWE: [23500, 3000, 26500], BUNQ: [47800, 4500, 52300] })) {
    const d = dossierVoor(id);
    d.instellingen = { ...d.instellingen, rekenwijze: id === 'BUNQ' ? '123' : '111' };
    const beheer = d.ondernemingen.find((o) => o.id === 'ond_weide_beheer');
    beheer.jaren[2024].meetellen = false;
    const r = bereken(d);
    assert.deepEqual(bedragen(r), [null, null, null], id);
    assert.ok(r.beleid.checks.some((c) => c.tekst.includes('toetsjaar 2024') && c.tekst.includes(beheer.naam)), id);
    for (const y of [2023, 2025]) beheer.jaren[y].meetellen = false;
    assert.deepEqual(bedragen(bereken(d)), verwacht, id);
  }
});

test('Het dienstverband naast de onderneming levert bij a.s.r. en NIBC geen zakelijk inkomen op', () => {
  for (const id of ['ASR', 'NIBC']) {
    const d = beleidsvoorbeeldVoor(id);
    d.loondienst = { meenemen: true, urenPerWeek: 32, actueelPct: 80, loonJaar: 50000 };
    d.instellingen = { ...d.instellingen, controlejaar: false, rekenwijze: '111' };
    const o = d.ondernemingen[0];
    for (const y of [2023, 2024, 2025]) {
      o.jaren[y] = { status: 'definitief', balans: { liquideMiddelen: 10000, evKapitaal: 10000 }, vw: { omzet: 20000, overigeKosten: 20000 }, div: {} };
      d.ib[y] = { naast: 50000, perOnd: { [o.id]: { sfw: 0, bijtelling: 0 } } };
    }
    assert.deepEqual(bedragen(bereken(d)), [0, 0, 0], id);
    for (const y of [2023, 2024, 2025]) {
      o.jaren[y].vw.omzet = 60000;
      d.ib[y].perOnd[o.id].sfw = 40000;
    }
    assert.deepEqual(bedragen(bereken(d)), [15000, 0, 15000], id);
  }
});

test('Lloyds geeft geen nulbedrag voor toetsjaren vóór de start zonder broninvoer', () => {
  const d = dossierVoor('LLOYDS');
  d.ondernemingen = d.ondernemingen.filter((o) => ['ond_weide_beheer', 'ond_weide_ontwerp_bv'].includes(o.id));
  for (const o of d.ondernemingen) {
    o.startdatum = '2026-01-01';
    o.startActiviteiten = '2026-01-01';
    delete o.voortzetting;
    o.jaren = {};
  }
  d.ib = {};
  assert.deepEqual(bedragen(bereken(d)), [null, null, null]);
});

test('Rabobank onderscheidt de korte ondernemershistorie van een ontbrekende jaarrekening', () => {
  for (const [nummer, indicatie] of [['ZIB-2026-0004', 26833], ['ZIB-2026-0124', 42600]]) {
    const d = vergelijkDossierVoorKader(structuredClone(demoRecords().find((x) => x.nummer === nummer)), 'RABO');
    let r = bereken(d);
    assert.deepEqual(bedragen(r), [indicatie, 0, indicatie]);
    assert.equal(r.rekenuitkomst.indicatieBron, 'nhg-referentie');
    const o = d.ondernemingen[0];
    if (nummer.endsWith('0124')) {
      o.medewerkers = 0;
      r = bereken(d);
      assert.deepEqual(bedragen(r), [47800, 0, 47800]);
      assert.equal(r.rekenuitkomst.indicatieBron, 'kader');
    } else {
      o.startdatum = '2024-01-01';
      o.jaren[2024].van = '2024-01-01';
      o.medewerkers = 0;
      d.ib[2024].perOnd[o.id].sfw = 65000;
      r = bereken(d);
      assert.equal(r.rekenuitkomst.indicatieBron, 'kader');
      assert.deepEqual(bedragen(r), [47800, 0, 47800], 'twee volle boekjaren met het recente jaar als plafond');
    }
    delete o.jaren[2025].vw;
    delete o.jaren[2025].bzi;
    r = bereken(d);
    assert.deepEqual(bedragen(r), [null, null, null]);
    assert.ok(r.beleid.checks.some((c) => c.rekeninvoer && c.tekst.includes(o.naam) && c.tekst.includes('2025')));
  }
  const gevestigd = beleidsvoorbeeldVoor('RABO');
  const o = gevestigd.ondernemingen[0];
  delete o.jaren[2024];
  const r = bereken(gevestigd);
  assert.deepEqual(bedragen(r), [null, null, null]);
  assert.ok(r.beleid.checks.some((c) => c.rekeninvoer && c.tekst.includes('2024') && c.tekst.includes(o.naam)));
});

test('Lloyds houdt een verlies in box 1 zichtbaar naast positief dividend in box 2', () => {
  const d = dossierVoor('LLOYDS');
  d.ondernemingen = d.ondernemingen.filter((o) => ['ond_weide_beheer', 'ond_weide_ontwerp_ez'].includes(o.id));
  const [bv, ez] = d.ondernemingen;
  ez.actief = true;
  delete ez.einddatum;
  d.beleidsinvoer = { LLOYDS: { gezamenlijkVolledigBelang: true } };
  for (const jaar of [2023, 2024, 2025]) {
    ez.jaren[jaar] = { status: 'definitief', balans: { liquideMiddelen: 10000, evKapitaal: 10000 }, vw: { omzet: 20000, overigeKosten: 40000 } };
    d.ib[jaar] = { perOnd: { [ez.id]: { sfw: -20000 }, [bv.id]: { loon: 1000, dividend: 40000 } } };
  }
  const r = bereken(d);
  assert.deepEqual(bedragen(r), [-19000, 40000, 21000]);
  assert.equal(r.beleid.box2Posten[0].bedrag, 40000);
});
