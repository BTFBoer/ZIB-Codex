import assert from 'node:assert/strict';
import test from 'node:test';
import { beleidsvoorbeeldVoor, demoRecords } from '../public/js/data/demo.js';
import { bereken } from '../public/js/engine/index.js';
import { BELEID_PER_ID, toetsBeleidsprofiel } from '../public/js/engine/beleid.js';

const kaders = ['ASR', 'BIJBOUWE', 'BUNQ', 'DYNAMIC', 'LLOYDS', 'MERIUS', 'MUNT', 'NN', 'TULP'];

// Varianten op de bestaande oefendossiers Jansen en El Amrani. De jaarrekening
// en de IB-aangifte blijven de enige bron van de financiële invoer.
function bronDossier(kader) {
  const d = beleidsvoorbeeldVoor(kader);
  const [o] = d.ondernemingen;
  // Fiscale aansluiting van de tussentijdse V&W op het IB-invoerblad.
  d.ib[2026] = { perOnd: { [o.id]: { sfw: kader === 'TULP' ? 26800 : 46820, bijtelling: 0 } } };
  for (const [jaar, j] of Object.entries(o.jaren)) {
    assert.ok(Object.keys(j.balans || {}).length, `${kader} ${jaar} balans`);
    assert.ok(Object.keys(j.vw || {}).length, `${kader} ${jaar} winst- en verliesrekening`);
    assert.ok(d.ib[jaar]?.perOnd?.[o.id], `${kader} ${jaar} IB-aangifte`);
    assert.deepEqual(Object.keys(j.bzi || {}), []);
  }
  return d;
}

function verklaring(d, opsteller = 'Raadhuys Tax Legal Accounting', extra = {}) {
  Object.assign(d.beleidsinvoer[d.kader], {
    ikvOpsteller: opsteller, ikvBedrag: 81000, ikvDatum: '2026-08-25',
    opstellerOnafhankelijk: true, dynamicVerklaring: true, muntVerklaring: true, ...extra,
  });
  return bereken(d);
}

// Bij een dossier met NHG kiest de applicatie het NHG-hoofdkader. Toets
// daarnaast de productvoorwaarden voor het te accepteren externe certificaat.
function controleNhgProduct(d) {
  const nhg = bereken({ ...d, metNhg: true });
  assert.equal(nhg.kader, 'NHG');
  return toetsBeleidsprofiel(BELEID_PER_ID[d.kader], d, nhg.ondernemingen,
    { T: nhg.T, datum: d.berekeningsdatum, kader: { nhg: true } }, nhg);
}

test('Alle negen kaders onderscheiden een geldige opsteller en een ongeautoriseerde naam op hetzelfde bronstuk', () => {
  for (const id of kaders) {
    const d = bronDossier(id);
    for (const naam of ['Externe accountant', 'Raadhuys Voorbeeldadvies']) {
      const ongeldig = verklaring(d, naam);
      assert.equal(ongeldig.beleid.bewijs, null, id);
      assert.equal(ongeldig.beleid.bedrag, null, id);
      assert.match(ongeldig.beleid.bewijsOpstellerFout, /Raadhuys/, id);
    }
    const geldig = verklaring(d, 'RDHS | Raadhuys B.V.');
    assert.equal(geldig.bron, 'verklaring', id);
    assert.equal(geldig.beleid.bewijs.bedrag, 81000, id);
    assert.equal(geldig.vastgesteld, 81000, id);
  }
});

test('Opstellers volgen product en garantie, inclusief ViiZ en MUNT', () => {
  for (const id of ['BIJBOUWE', 'BUNQ', 'MERIUS', 'TULP']) {
    const d = bronDossier(id);
    assert.ok(verklaring(d, 'ViiZ').beleid.bewijs, id);
    assert.equal(controleNhgProduct(d).bewijs, null, id);
    verklaring(d, 'Pentrax advies');
    assert.ok(controleNhgProduct(d).bewijs, id);
  }
  const munt = bronDossier('MUNT');
  assert.equal(verklaring(munt, 'Raadhuys', { muntVerklaring: false }).beleid.bewijs, null);
  assert.equal(verklaring(munt, 'Overviewz').beleid.bewijs, null);
  assert.ok(controleNhgProduct(munt).bewijs);
});

test('MUNT toetst meer dan 10% op de balans vóór correctie van immateriële activa', () => {
  const d = bronDossier('MUNT');
  const [o] = d.ondernemingen;
  for (const [eigenVermogen, verwacht] of [[10000, 'geen'], [10001, 'verklaring']]) {
    for (const j of Object.values(o.jaren)) {
      j.balans = { ivaGoodwillNietEV: 5000, liquideMiddelen: 95000, evKapitaal: eigenVermogen, llKrediet: 100000 - eigenVermogen };
    }
    const r = verklaring(d);
    assert.equal(r.bron, verwacht);
  }
});

test('De DGA-route volgt het directe belang op de peildatum, ook als het dossier een ouder basispercentage bevat', () => {
  const bestaand = demoRecords().find((d) => d.id === 'dos_demo_devries');
  for (const id of ['ASR', 'BIJBOUWE', 'BUNQ', 'DYNAMIC', 'LLOYDS', 'MUNT', 'TULP']) {
    const d = structuredClone(bestaand);
    d.kader = id;
    d.berekeningsdatum = '2026-09-15';
    d.beleidsinvoer = { [id]: { sector: 'toegestaan', verhuurDoel: true, balansBeoordeeld: true } };
    const [o] = d.ondernemingen;
    assert.equal(o.aandeelPct, 100);
    for (const [jaar, j] of Object.entries(o.jaren)) {
      assert.ok(j.balans && j.vw && d.ib[jaar]?.perOnd?.[o.id]);
      assert.deepEqual(Object.keys(j.bzi || {}), []);
    }
    o.jaren[2026].aandeelPct = 4.99;
    assert.ok(verklaring(d).beleid.checks.some((c) => c.status === 'niet_akkoord' && /5%/.test(c.tekst)), id);
    o.jaren[2026].aandeelPct = 5;
    assert.ok(!verklaring(d).beleid.checks.some((c) => c.status === 'niet_akkoord' && /5%/.test(c.tekst)), id);
  }
});

test('a.s.r. bewaart het oorspronkelijke bewijs met toepassing van het maximum vanaf exact 80% dienstverband', () => {
  const d = bronDossier('ASR');
  d.loondienst = { meenemen: true, actueelPct: 79.9, loonJaar: 40200 };
  assert.equal(verklaring(d, 'Pentrax', { neveninkomenBestendig: true }).vastgesteld, 81000);
  d.loondienst.actueelPct = 80;
  const begrensd = verklaring(d, 'Pentrax');
  assert.equal(begrensd.beleid.bewijs.bedrag, 81000);
  assert.equal(begrensd.vastgesteld, 12060);
  assert.equal(begrensd.beleid.indicatie, 12060);
  delete d.loondienst.meenemen;
  assert.equal(verklaring(d, 'Pentrax').vastgesteld, 12060);
  assert.equal(verklaring(d, 'Pentrax', { neveninkomenBestendig: false }).beleid.bewijs, null);
  d.loondienst.loonJaar = 0;
  assert.equal(verklaring(d, 'Pentrax', { neveninkomenBestendig: true }).vastgesteld, 0);
  delete d.loondienst.loonJaar;
  assert.equal(verklaring(d, 'Pentrax').beleid.bewijs, null);
});

test('NN en a.s.r. en beide NHG-certificaatroutes weren een verlopen verklaring', () => {
  for (const id of ['ASR', 'NN', 'BUNQ', 'TULP']) {
    const d = bronDossier(id);
    const r = verklaring(d, 'Overviewz', { ikvDatum: '2026-02-01' });
    const oud = ['BUNQ', 'TULP'].includes(id) ? controleNhgProduct(d) : r.beleid;
    assert.equal(oud.bewijs, null, id);
    assert.ok(oud.checks.some((c) => /ouder dan toegestaan/.test(c.tekst)), id);
  }
});

test('Ontvangen bewijs is op exact zes maanden nog toelaatbaar bij een maximale ouderdom, met een aanboddag als peildatum', () => {
  for (const id of ['ASR', 'NN', 'LLOYDS', 'MERIUS', 'MUNT', 'SYNTRUS', 'VENN']) {
    const d = bronDossier(id);
    const opsteller = id === 'SYNTRUS' ? 'Syntrus Achmea' : 'Raadhuys';
    d.datumBindendAanbod = '2026-09-15';
    const opGrens = verklaring(d, opsteller, { ikvDatum: '2026-03-15' });
    assert.equal(opGrens.beleid.bewijs?.geldigTot, '2026-09-15', id);
    assert.equal(opGrens.beleid.bewijs.peildatum, '2026-09-15', id);
    d.datumBindendAanbod = '2026-09-16';
    const verlopen = bereken(d).beleid;
    assert.equal(verlopen.bewijs, null, id);
    assert.equal(verlopen.bewijsDatumFout.veld, 'ikvDatum', id);
  }
  const d = bronDossier('LLOYDS');
  d.datumBindendAanbod = '2026-11-30';
  assert.equal(verklaring(d, 'Raadhuys', { ikvDatum: '2026-05-31', ikvGeldigTot: '2026-12-01' }).beleid.bewijs.geldigTot, '2026-11-30');
  assert.equal(verklaring(d, 'Raadhuys', { ikvDatum: '2026-05-31', ikvGeldigTot: '2026-11-29' }).beleid.bewijsDatumFout.veld, 'ikvGeldigTot');
});

test('Geldigheid vanaf dagtekening telt de afgiftedag mee bij bijBouwe, Dynamic en Rabobank', () => {
  for (const id of ['BIJBOUWE', 'DYNAMIC', 'RABO']) {
    const d = bronDossier(id);
    d.datumBindendAanbod = '2026-09-14';
    assert.equal(verklaring(d, 'Raadhuys', { ikvDatum: '2026-03-15' }).beleid.bewijs?.geldigTot, '2026-09-14', id);
    d.datumBindendAanbod = '2026-09-15';
    assert.equal(bereken(d).beleid.bewijs, null, id);
  }
});

test('NHG C.7.10.1 begrenst de maximale ouderdom van een ontvangen verklaring en respecteert een vroegere einddag op het stuk', () => {
  for (const id of ['BUNQ', 'TULP', 'ATTENS']) {
    const d = bronDossier(id);
    d.datumBindendAanbod = '2026-09-15';
    verklaring(d, 'Pentrax', { ikvDatum: '2026-03-15' });
    assert.equal(controleNhgProduct(d).bewijs?.geldigTot, '2026-09-15', id);
    d.beleidsinvoer[id].ikvGeldigTot = '2026-09-14';
    assert.equal(controleNhgProduct(d).bewijs, null, id);
    delete d.beleidsinvoer[id].ikvGeldigTot;
    d.datumBindendAanbod = '2026-09-16';
    assert.equal(controleNhgProduct(d).bewijs, null, id);
  }
});

test('Merius telt de daadwerkelijke boekjaren die op de afgiftedatum waren afgesloten', () => {
  const d = bronDossier('MERIUS');
  d.berekeningsdatum = '2026-03-15';
  const [o] = d.ondernemingen;
  o.startdatum = '2024-01-01';
  delete o.jaren[2023];
  assert.equal(verklaring(d, 'Overviewz', { ikvDatum: '2025-12-30' }).beleid.bewijs, null);
  const geldig = verklaring(d, 'Overviewz', { ikvDatum: '2026-01-01' });
  assert.equal(geldig.beleid.bewijs.bedrag, 81000);
  // De twee rekenperioden zijn afkomstig uit één jaarrekening van 24 maanden.
  o.bronboekjaren = { 2025: { ...structuredClone(o.jaren[2025]), van: '2024-01-01', tot: '2025-12-31' } };
  const verlengd = verklaring(d, 'Overviewz', { ikvDatum: '2026-01-01' });
  assert.equal(verlengd.beleid.bewijs, null);
  assert.match(verlengd.beleid.bewijsVoorwaardeFout, /twee volledige/);
});

test('bijBouwe en Dynamic toetsen de persoonlijke toetreding, actuele cijfers en onafhankelijkheid van het bewijs', () => {
  for (const id of ['BIJBOUWE', 'DYNAMIC']) {
    const d = bronDossier(id);
    const invoer = d.beleidsinvoer[id];
    Object.assign(invoer, { toetreding: true, toetredingsdatum: '2025-09-16' });
    const teKort = verklaring(d);
    assert.ok(teKort.beleid.checks.some((c) => c.status === 'niet_akkoord' && /twaalf maanden/.test(c.tekst)), id);
    assert.equal(teKort.bron, 'geen', id);
    delete invoer.toetredingsdatum;
    assert.equal(verklaring(d).beleid.bewijs, null, id);
    invoer.toetredingsdatum = '2025-09-15';
    assert.equal(verklaring(d).bron, 'verklaring', id);
    assert.equal(verklaring(d, 'Overviewz', { opstellerOnafhankelijk: false }).beleid.bewijs, null, id);
    if (id === 'DYNAMIC') assert.equal(verklaring(d, 'Overviewz', { dynamicVerklaring: false }).beleid.bewijs, null);
    delete invoer.ikvBedrag;
    invoer.actueelJaarinkomen = 10000;
    assert.equal(bereken(d).beleid.indicatie, null, id);
    const beoordeeld = verklaring(d, 'Overviewz', { ikvBedrag: 9000 });
    assert.equal(beoordeeld.beleid.indicatie, null, id);
    assert.equal(beoordeeld.vastgesteld, 9000, id);
  }
});
