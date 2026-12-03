import assert from 'node:assert/strict';
import test from 'node:test';
import { bereken, dertigProcentToets, uitkomstenPerRekenwijze } from '../public/js/engine/index.js';
import { KADERS } from '../public/js/engine/kaders.js';
import { paneelLoondienst, paneelNul } from '../public/js/views/panelen.js';

// Drie definitieve jaarrekeningen. Fiscaal loon en dividend zijn privéontvangsten,
// de V&W bevat de loonkosten en de zakelijke winst na Vpb. Geen BZI-invoer.
function jaarstukken(kader, rechtsvorm = 'EZ', winst = [80000, 80000, 80000]) {
  const ib = {};
  const jaren = {};
  const bv = rechtsvorm === 'BV';
  for (const [i, y] of [2023, 2024, 2025].entries()) {
    const salaris = bv ? 5000 : 0;
    jaren[y] = {
      status: 'definitief',
      balans: { liquideMiddelen: 120000, evKapitaal: 10000, evWinstreserve: 90000, klCrediteuren: 20000 },
      vw: { omzet: winst[i] + salaris + 20000, overigeKosten: 20000, salarisDGA: salaris },
      div: bv ? { dividenduitkering: 20000 } : {},
    };
    ib[y] = { perOnd: { bron: bv ? { loon: salaris, dividend: 20000, bijtelling: 0 } : { sfw: winst[i], bijtelling: 0 } } };
  }
  return {
    id: 'toets', soort: 'IKV', kader, berekeningsdatum: '2026-03-15',
    instellingen: { laatsteToetsjaar: 2025, box2Route: 'route1' },
    loondienst: { actueelPct: 80, loonJaar: 36000 },
    ondernemingen: [{ id: 'bron', naam: 'Fictieve onderneming', rechtsvorm, startdatum: '2010-01-01', aandeelPct: 100, jaren }],
    ib,
  };
}

test('Zakelijk inkomen naast 80% loondienst volgt het rekenvoorbeeld van ieder kader', () => {
  for (const [id, verwacht] of [['NHG', 10800], ['ASN', 10800], ['KNAB', 12960], ['OPT', 22500], ['ABN', 80000]]) {
    const d = jaarstukken(id);
    const r = bereken(d);
    assert.equal(r.inkomen.berekend, verwacht, id);
    assert.equal(r.inkomen.box1 + r.inkomen.box2, verwacht, id);
    assert.equal(r.vastgesteld, verwacht, id);
    d.loondienst.nhgOnderbouwing = 'Drie jaren duurzame combinatie aangetoond met urenregistratie.';
    // Knab heeft bovendien de limiet van 120% van de NHG-referentie.
    const metOnderbouwing = { NHG: 22500, KNAB: 13500 };
    assert.equal(bereken(d).vastgesteld, metOnderbouwing[id] ?? verwacht, id);
  }
  const d = jaarstukken('NHG');
  d.loondienst.nhgOnderbouwing = '  ';
  assert.equal(bereken(d).vastgesteld, 10800);
  assert.match(paneelLoondienst(d, bereken(d)), /loondienst\.nhgOnderbouwing/);
  d.loondienst.actueelPct = 79.9;
  assert.equal(bereken(d).vastgesteld, 80000);
  assert.doesNotMatch(paneelLoondienst(d, bereken(d)), /loondienst\.nhgOnderbouwing/);
});

test('Knab B.2.1 gebruikt de contracturen bij een afwijkende voltijdweek', () => {
  const ld = { actueelPct: 90, loonJaar: 36000, urenPerWeek: 31.5 };
  assert.equal(dertigProcentToets(ld, KADERS.KNAB), null);
  assert.equal(dertigProcentToets({ ...ld, urenPerWeek: 32 }, KADERS.KNAB).max, 12000);
  assert.equal(dertigProcentToets(ld, KADERS.NHG).max, 10800);
});

test('De loondienstgrens geldt ook wanneer een DGA loon en dividend ontvangt', () => {
  for (const [id, maximum] of [['NHG', 10800], ['ASN', 10800], ['KNAB', 12960]]) {
    const d = jaarstukken(id, 'BV');
    const vrij = bereken({ ...d, loondienst: {} }).inkomen;
    assert.ok(vrij.berekend > maximum, id);
    assert.ok(vrij.box2 || vrij.berekend > 5000, id);
    const r = bereken(d).inkomen;
    assert.equal(r.berekend, maximum, id);
    assert.equal(r.box1 + r.box2, maximum, id);
    assert.ok(r.box1 >= 0 && r.box2 >= 0, id);
    if (id === 'NHG') assert.deepEqual([r.box1, r.box2], [5000, 5800]);
  }
});

test('ASN §4 toetst de franchise per verliesgevende onderneming op de jaarcijfers en vraagt de beoordeling van box 1', () => {
  for (const [verlies, status] of [[719, 'akkoord'], [720, 'attentie'], [5000, 'attentie']]) {
    const d = jaarstukken('ASN', 'EZ', [1000, 1000, -verlies]);
    d.soort = 'NUL';
    for (const y of [2023, 2024, 2025]) {
      d.ondernemingen[0].jaren[y].balans = { liquideMiddelen: 100, klCrediteuren: 100 };
    }
    const r = bereken(d);
    assert.equal(r.nul.maandlastCorrectie, 0);
    const toets = r.nul.perOnderneming[0].checks.find(c => c.key === 'resultaat');
    assert.equal(toets.status, status);
    assert.match(toets.tekst, verlies >= 720 ? /box 1-inkomen/ : /onder de franchise/);
    delete d.ib[2025].perOnd.bron;
    assert.match(bereken(d).nul.perOnderneming[0].checks.find(c => c.key === 'resultaat').tekst, /IB-aangifte/);
  }
});

test('ABN §3.59 en §3.65 corrigeren goodwill in eigen vermogen en balanstotaal per beroepsgroep', () => {
  for (const vorm of ['EZ', 'BV']) {
    for (const [beroep, correctie] of [['overig', 40000], ['fysiotherapeut', 10000], ['medisch_juridisch', 0]]) {
      const d = jaarstukken('ABN', vorm);
      d.ondernemingen[0].beroepsgroep = beroep;
      for (const j of Object.values(d.ondernemingen[0].jaren)) {
        j.balans = { liquideMiddelen: 80000, ivaGoodwillNietEV: 40000, evKapitaal: 60000, klCrediteuren: 60000 };
      }
      const j = bereken(d).ondernemingen[0].jaren[2025];
      assert.deepEqual([j.EVcor, j.TVcor], [60000 - correctie, 120000 - correctie], vorm + ' ' + beroep);
      assert.equal(j.SV, Math.round((60000 - correctie) / (120000 - correctie) * 10000) / 10000);
    }
  }
});

test('Knab 1-3-4 en Optimaal 1-2-3 leveren bij dezelfde drie jaarrekeningen een andere gewogen winst', () => {
  const toets = (id) => bereken({ ...jaarstukken(id, 'EZ', [70000, 80000, 90000]), loondienst: {} }).inkomen;
  assert.equal(toets('NHG').berekend, 80000);
  assert.equal(toets('ASN').berekend, 80000);
  assert.equal(toets('KNAB').berekend, 83750);
  assert.equal(toets('OPT').berekend, 83333);
});

test('Knab §4.2 gebruikt voor een ondernemer onder 36 maanden ook met relevant voorafgaand werk 1-1-1', () => {
  const d = jaarstukken('KNAB', 'EZ', [70000, 80000, 90000]);
  d.loondienst = {};
  d.instellingen.relevantDienstverband = true;
  d.ondernemingen[0].startdatum = '2023-07-01';
  assert.equal(bereken(d).inkomen.berekend, 80000);
  for (const keuze of ['123', '134']) {
    d.instellingen.rekenwijze = keuze;
    const overzicht = uitkomstenPerRekenwijze(d);
    assert.equal(overzicht.toegepast, '111');
    assert.deepEqual(overzicht.aangeboden, ['111']);
    assert.deepEqual(overzicht.rijen.map(r => r.bedrag), [80000, null, null]);
  }
  d.ondernemingen[0].startdatum = '2010-01-01';
  d.instellingen.rekenwijze = '123';
  const historisch = uitkomstenPerRekenwijze(d).rijen.find(r => r.id === '123');
  assert.deepEqual([historisch.historisch, historisch.toegepast, historisch.aangeboden, historisch.bedrag], [true, true, false, 83333]);
  assert.match(historisch.label, /historisch/);
});

test('Knab B.1.1.0 begrenst salaris en overwinst gezamenlijk op 120% van de NHG-referentie', () => {
  const d = jaarstukken('KNAB', 'BV');
  d.instellingen.box2Route = 'route2';
  const r = bereken(d).inkomen;
  assert.equal(r.nhgReferentie, 10800);
  assert.equal(r.berekend, 12960);
  assert.equal(r.box1 + r.box2, 12960);
  assert.ok(r.stappen.some(s => s.includes('inclusief box 2')));
});

test('ABN §3.109 houdt bij een tweede onderneming de maandverplichting buiten het zakelijke jaarinkomen', () => {
  const d = jaarstukken('ABN');
  d.loondienst = {};
  const tweede = jaarstukken('ABN', 'EZ', [-5000, -5000, -5000]);
  const o = { ...tweede.ondernemingen[0], id: 'nevenzaak', naam: 'Fictieve nevenzaak', meenemen: false, nulInkomen: true };
  d.ondernemingen.push(o);
  for (const y of [2023, 2024, 2025]) d.ib[y].perOnd[o.id] = tweede.ib[y].perOnd.bron;
  assert.match(paneelNul(d), /ondernemingen\.1\.nulVerlies\.maandlast/);
  assert.doesNotMatch(paneelNul(d), /ondernemingen\.0\.nulVerlies\.maandlast/);
  o.nulVerlies = { maandlast: 195 };
  assert.deepEqual(bereken(d).inkomen.nietMeegenomen.openVerlieslasten, ['Fictieve nevenzaak']);
  o.nulVerlies.onderbouwing = 'Volgens de aflossingsafspraak resteert € 195 per maand ten laste van privé.';
  const r = bereken(d);
  assert.equal(r.inkomen.nietMeegenomen.maandlastCorrectie, 195);
  assert.deepEqual(r.inkomen.nietMeegenomen.openVerlieslasten, []);
  assert.equal(r.vastgesteld, 80000);
  assert.ok(r.meldingen.some(m => m.tekst.includes('195') && m.tekst.includes('financieringslast')));
  o.nulVerlies = { maandlast: 0, onderbouwing: 'Bankafschrift toont voldoende direct beschikbare zakelijke middelen om het verlies te dragen.' };
  const volledigGedekt = bereken(d).inkomen.nietMeegenomen;
  assert.equal(volledigGedekt.maandlastCorrectie, 0);
  assert.deepEqual(volledigGedekt.openVerlieslasten, []);
});

test('ASN §4 vereist het vastgestelde jaarbedrag en past het toegewezen deel precies eenmaal binnen de IKV toe', () => {
  const d = jaarstukken('ASN');
  d.loondienst = {};
  const tweede = jaarstukken('ASN', 'EZ', [-5000, -5000, -5000]);
  const o = { ...tweede.ondernemingen[0], id: 'nevenzaak', naam: 'Fictieve nevenzaak', meenemen: false, nulInkomen: true };
  d.ondernemingen.push(o);
  for (const y of [2023, 2024, 2025]) d.ib[y].perOnd[o.id] = tweede.ib[y].perOnd.bron;
  assert.equal(bereken(d).vastgesteld, null);
  o.nulVerlies = { box1Correctie: 2500, onderbouwing: 'Fictieve beoordelingsverklaring §4, bron bij de test.' };
  assert.equal(bereken(d).vastgesteld, null);
  o.nulVerlies.box1InIKV = 1500;
  const r = bereken(d);
  assert.deepEqual([r.inkomen.box1, r.inkomen.box2, r.inkomen.berekend, r.vastgesteld], [78500, 0, 78500, 78500]);
  assert.equal(r.inkomen.nietMeegenomen.maandlastCorrectie, 0);
  o.nulVerlies.box1InIKV = 2600;
  assert.equal(bereken(d).vastgesteld, null);
  o.nulVerlies.box1InIKV = 0;
  assert.equal(bereken(d).vastgesteld, 80000);
});

test('De nulverklaring bij een NHG-aanvraag volgt §3.67 van ABN of §4 van ASN zolang de geldverstrekker bekend is', () => {
  for (const id of ['ABN', 'ASN']) {
    const d = jaarstukken(id, 'EZ', [-5000, -5000, -5000]);
    d.soort = 'NUL';
    d.metNhg = true;
    const r = bereken(d);
    assert.equal(r.nul.kader, id);
    assert.equal(r.nul.maandlastCorrectie, 0);
    assert.match(r.nul.perOnderneming[0].checks.find(c => c.key === 'resultaat').tekst, id === 'ABN' ? /3\.109/ : /ASN §4/);
    assert.match(paneelNul(d), id === 'ABN' ? /nulVerlies\.maandlast/ : /nulVerlies\.box1Correctie/);
  }
});
