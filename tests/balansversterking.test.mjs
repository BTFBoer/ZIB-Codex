import assert from 'node:assert/strict';
import test from 'node:test';
import { paneelNul } from '../public/js/views/panelen.js';
import { renderInkomenTabel } from '../public/js/views/rekenuitkomst.js';
import { demoRecords } from '../public/js/data/demo.js';
import { bereken, vergelijkDossierVoorKader } from '../public/js/engine/index.js';

const jaren = [2023, 2024, 2025];
const perJaar = (fn) => Object.fromEntries(jaren.map((y) => [y, fn(y)]));

// Hergebruik de twee bestaande ondernemingen van De Wit. Iedere balans sluit
// en de winst en het directieloon komen uit de jaarstukken en de IB-aangifte.
function deWit() {
  const d = demoRecords().find((x) => x.id === 'dos_demo_dewit');
  d.kader = 'NHG';
  d.metNhg = true;
  d.berekeningsdatum = '2026-09-15';
  d.instellingen = { controlejaar: false, laatsteToetsjaar: 2025 };
  d.ondernemingen.forEach((o) => {
    o.jaren = perJaar(() => ({
      status: 'definitief', balans: { liquideMiddelen: 10000, mvaMachines: 90000, evKapitaal: 60000, klCrediteuren: 40000 },
      vw: { omzet: 96000, salarisDGA: 40000, overigeKosten: 26000, vpb: 6000 },
      div: { aflossingenLVV: 0 },
    }));
  });
  d.ib = perJaar(() => ({ box3: 40000, perOnd: Object.fromEntries(d.ondernemingen.map(({ id }) => [id, { loon: 40000, dividend: 0, bijtelling: 0 }])) }));
  return d;
}

function corr(r, i, jaar, sleutel) {
  return r.ondernemingen[i].jaren[jaar].corr.items.find((x) => x.key === sleutel)?.av ?? 0;
}

test('Box 3 komt uit één IB-saldo per jaar en houdt zich aan het dossiermaximum, ook na een gewijzigde aangifte', () => {
  const d = deWit();
  d.instellingen.box3Inzetten = true;
  d.instellingen.box3Maximum = { 2023: 0, 2024: 25000.01, 2025: 50000 };
  d.ib[2025].box3 = 18000;
  const r = bereken(d);
  for (const [jaar, maximum] of [[2023, 0], [2024, 25000.01], [2025, 18000]]) {
    const b = r.box3Inzet.perJaar[jaar];
    assert.equal(b.maximum, maximum);
    assert.equal(b.ingezet, maximum);
    assert.equal(Math.round(b.restant * 100), d.ib[jaar].box3 * 100 - Math.round(maximum * 100));
    assert.equal(Math.round((corr(r, 0, jaar, 'box3') + corr(r, 1, jaar, 'box3')) * 100), Math.round(maximum * 100));
    assert.deepEqual(b.ondernemingen.map((x) => x.gevraagd), [30000, 30000]);
    assert.ok(Math.abs(corr(r, 0, jaar, 'box3') - corr(r, 1, jaar, 'box3')) <= 0.011);
  }
  assert.equal(d.ondernemingen[0].jaren[2024].div.box3Ingezet, undefined);
  assert.equal(r.ondernemingen[0].jaren[2025].VAcor, 19000);
  assert.ok(r.documenten.some((x) => x.categorie === 'box3'));
  delete d.ib[2025].box3;
  assert.equal(bereken(d).box3Inzet.perJaar[2025].ingezet, 0);
});

test('Vastgelegde verdeling en historische correcties putten uit dezelfde pot en kunnen worden uitgezet', () => {
  const d = deWit();
  const [h, w] = d.ondernemingen;
  h.jaren[2025].div.box3Ingezet = 25000;
  w.jaren[2025].vermogensCorrecties = [{ type: 'box3', bedrag: 15000 }];
  w.jaren[2025].div.box3Ingezet = 99999;
  d.ib[2025].box3 = 20000;
  const oud = bereken(d);
  assert.equal(corr(oud, 0, 2025, 'box3'), 12500);
  assert.equal(corr(oud, 1, 2025, 'box3'), 7500);
  d.instellingen.box3Inzetten = false;
  assert.equal(corr(bereken(d), 0, 2025, 'box3'), 0);
  assert.equal(corr(bereken(d), 1, 2025, 'box3'), 0);
  d.instellingen.box3Inzetten = true;
  delete w.jaren[2025].vermogensCorrecties;
  w.jaren[2025].div.box3Ingezet = 0;
  assert.equal(corr(bereken(d), 0, 2025, 'box3'), 20000);
  assert.equal(corr(bereken(d), 1, 2025, 'box3'), 0);
  const abn = bereken(vergelijkDossierVoorKader(d, 'ABN'));
  assert.equal(abn.box3Inzet.toepasbaar, false);
  assert.equal(corr(abn, 0, 2025, 'box3'), 0);
});

test('Dividendbevoegdheid stuurt de standaard bij een bestaande meerderheid, met behoud van de expliciete keuze', () => {
  const d = deWit();
  const [h, w] = d.ondernemingen;
  w.aandeelPct = 80;
  for (const y of jaren) w.jaren[y].balans = { liquideMiddelen: 200000, mvaMachines: 200000, evKapitaal: 300000, llLeningen: 50000, klCrediteuren: 50000 };
  d.instellingen.box3Inzetten = true;
  assert.equal(bereken(d).surplusWerkkapitaal.aan, false);
  w.zeggenschap = true;
  const r = bereken(d);
  assert.equal(r.surplusWerkkapitaal.automatisch, true);
  assert.equal(r.surplusWerkkapitaal.aan, true);
  assert.deepEqual(r.surplusWerkkapitaal.overdrachten.find((x) => x.jaar === 2025),
    { jaar: 2025, van: w.id, naar: h.id, ontvangen: 30000, ingezet: 37500, factor: 0.8 });
  assert.equal(r.box3Inzet.perJaar[2025].ingezet, 0);
  d.instellingen.surplusWerkkapitaal = false;
  assert.equal(bereken(d).surplusWerkkapitaal.aan, false);
  assert.equal(bereken(d).surplusWerkkapitaal.automatisch, true);
  assert.equal(bereken(d).box3Inzet.perJaar[2025].ingezet, 30000);
  delete d.instellingen.surplusWerkkapitaal;
  h.startdatum = '2025-01-01';
  assert.equal(bereken(d).surplusWerkkapitaal.automatisch, false);
  h.startdatum = '2015-01-01';
  w.aandeelPct = 49;
  assert.equal(bereken(d).surplusWerkkapitaal.aan, false);
  const asn = bereken(vergelijkDossierVoorKader(d, 'ASN'));
  assert.equal(asn.surplusWerkkapitaal.toepasbaar, false);
  assert.equal(asn.box3Inzet.toepasbaar, true);
  const overzicht = bereken({ ...d, soort: 'ANALYSE' });
  assert.equal(overzicht.box3Inzet.perJaar[2025].beschikbaar, 40000);
  assert.equal(overzicht.box3Inzet.perJaar[2025].ingezet, null);
});

test('De nulverklaring reserveert het vrije privévermogen één keer voor de samen beoordeelde ondernemingen', () => {
  const d = deWit();
  d.soort = 'NUL';
  d.ib[2025].box3 = 6000;
  d.instellingen.box3Inzetten = true;
  d.instellingen.box3Maximum = { 2025: 2000 };
  // Beide BV’s hebben een verlies van 4.500 en nihil eigen vermogen. De
  // box 3-versterking reserveert 1.000 per BV. Er blijft 4.000 in privé.
  for (const o of d.ondernemingen) {
    o.jaren[2025].balans = { mvaMachines: 10000, klCrediteuren: 10000, evKapitaal: 0 };
    o.jaren[2025].vw = { omzet: 1000, overigeKosten: 5500 };
    d.ib[2025].perOnd[o.id].loon = 0;
  }
  const r = bereken(d);
  assert.equal(r.box3Inzet.perJaar[2025].ingezet, 2000);
  assert.equal(r.nul.maandlastCorrectie, 250);
  assert.equal(r.nul.perOnderneming.reduce((s, o) => s + o.box3VoorRisico, 0), 4000);
  d.instellingen.box3Maximum[2025] = 6000;
  assert.equal(bereken(d).nul.maandlastCorrectie, 250);
  d.instellingen.box3Inzetten = false;
  const zonder = bereken(d);
  assert.equal(zonder.nul.maandlastCorrectie, 250);
  assert.equal(zonder.nul.perOnderneming.reduce((s, o) => s + o.box3VoorRisico, 0), 6000);
});

test('De nulverklaring bij ASN en ABN met NHG beoordeelt het ingezette bedrag tegen de eigen bankregels', () => {
  const d = deWit();
  d.soort = 'NUL';
  d.kader = 'ASN';
  d.instellingen.box3Inzetten = true;
  d.instellingen.box3Maximum = { 2025: 800 };
  // Beide BV's vragen 5.000 uit dezelfde IB-aangifte. De ASN-risicotoets
  // beoordeelt de twee feitelijke bedragen van 400 en vraagt bewijs.
  for (const o of d.ondernemingen) o.jaren[2025].div.box3Ingezet = 5000;
  const asn = bereken(d);
  assert.equal(asn.kader, 'NHG');
  assert.equal(asn.box3Inzet.perJaar[2025].ingezet, 800);
  assert.equal(corr(asn, 0, 2025, 'box3'), 400);
  assert.match(asn.nul.perOnderneming[0].checks.find((c) => c.key === 'kort').tekst, /29\.600/);
  assert.ok(asn.documenten.some((x) => x.categorie === 'box3'));
  d.kader = 'ABN';
  d.ondernemingen[0].jaren[2025].vermogensCorrecties = [{ type: 'box3', bedrag: 15000 }];
  const abn = bereken(d);
  assert.equal(abn.box3Inzet.toepasbaar, false);
  assert.equal(corr(abn, 0, 2025, 'box3'), 0);
  assert.match(abn.nul.perOnderneming[0].checks.find((c) => c.key === 'kort').tekst, /30\.000/);
});

test('Een toekomstig IB-saldo dekt op de berekeningsdatum geen balans of zakelijke risico’s', () => {
  const d = deWit();
  d.soort = 'NUL';
  d.berekeningsdatum = '2025-12-30';
  d.instellingen.box3Inzetten = true;
  for (const o of d.ondernemingen) {
    o.jaren[2025].balans = { liquideMiddelen: 10000, klCrediteuren: 15000, evKapitaal: -5000 };
  }
  for (const kader of ['NHG', 'ABN']) {
    d.kader = kader;
    const r = bereken(d);
    assert.equal(r.box3Inzet.perJaar[2025]?.ingezet ?? 0, 0);
    assert.ok(r.nul.perOnderneming.every((o) => o.box3VoorRisico === 0 && o.checks.find((c) => c.key === 'lang').status === 'niet_akkoord'));
  }
  d.berekeningsdatum = '2025-12-31';
  const r = bereken(d);
  assert.deepEqual(r.nul.perOnderneming.map((o) => o.box3VoorRisico), [5000, 5000]);
});

test('Alleen een werkelijk gebruikte NHG-grondslag toont de inzet van box 3 bij een beleidsprofiel', () => {
  const d = deWit();
  d.ondernemingen = [d.ondernemingen[0]];
  d.instellingen.box3Inzetten = true;
  const eigen = bereken(vergelijkDossierVoorKader(d, 'LLOYDS'));
  assert.equal(eigen.beleid.indicatie, 40000);
  assert.equal(eigen.box3Inzet.toepasbaar, false);
  const nhg = bereken(vergelijkDossierVoorKader(d, 'ASR'));
  assert.equal(nhg.box3Inzet.grondslag, 'NHG');
  assert.equal(nhg.box3Inzet.perJaar[2025].ingezet, 30000);
});

function verliesDossier() {
  const d = deWit();
  d.soort = 'NUL';
  d.instellingen.box3Inzetten = false;
  d.ib[2025].box3 = 10000;
  d.ondernemingen.forEach((o, i) => {
    o.jaren[2025].balans = { liquideMiddelen: 10000, klCrediteuren: 10000, evKapitaal: 0 };
    o.jaren[2025].vw = { omzet: 1000, overigeKosten: i === 0 ? 8000 : 10000 };
    d.ib[2025].perOnd[o.id].loon = 0;
  });
  return d;
}

test('Twee verliezen van 7.000 en 9.000 delen hetzelfde IB-saldo, ook bij omkering', () => {
  const d = verliesDossier();
  const ids = d.ondernemingen.map((o) => o.id);
  for (const _ of [1, 2]) {
    const { nul } = bereken(d);
    assert.deepEqual(ids.map((id) => nul.perOnderneming.find((o) => o.id === id).box3VoorRisico), [4375, 5625]);
    assert.deepEqual(ids.map((id) => nul.perOnderneming.find((o) => o.id === id).ongedektVerlies), [2625, 3375]);
    assert.equal(nul.ongedektVerliesJaar, 6000);
    assert.equal(nul.maandlastCorrectie, 500);
    assert.equal(nul.risicoOpen, true);
    assert.match(paneelNul(d), /data-bind="ondernemingen\.0\.nulVerlies\.box3VoorRisico"/);
    assert.match(paneelNul(d), /data-bind="ondernemingen\.1\.nulVerlies\.bronBox3"/);
    assert.match(nul.conclusie, /onder voorbehoud.*voorlopige maandlastcorrectie is € 500/);
    d.ondernemingen.reverse();
  }
  const [a, b] = d.ondernemingen;
  a.nulVerlies = { box3VoorRisico: 7000, bronBox3: 'Bankafschrift en reserveringsbesluit A' };
  b.nulVerlies = { box3VoorRisico: 3000, bronBox3: 'Bankafschrift en reserveringsbesluit B' };
  const vast = bereken(d).nul;
  assert.equal(vast.risicoOpen, false);
  assert.deepEqual(vast.perOnderneming.map((o) => o.ongedektVerlies), [0, 6000]);
  assert.equal(vast.maandlastCorrectie, 500);
  b.nulVerlies.box3VoorRisico = 5000;
  assert.equal(bereken(d).nul.risicoOpen, true, 'Meer reserveren dan het IB-saldo houdt de toedeling open');
  b.nulVerlies.box3VoorRisico = 3000;
  delete b.nulVerlies.bronBox3;
  assert.equal(bereken(d).nul.risicoOpen, true, 'Een bedrag alleen onderbouwt geen reservering');
});

test('Zakelijke en private deelbedragen verlagen uitsluitend het resterende jaarverlies', () => {
  const d = verliesDossier();
  d.ondernemingen = [d.ondernemingen[0]];
  d.ib[2025].box3 = 2500;
  d.ondernemingen[0].jaren[2025].balans = { liquideMiddelen: 10000, klCrediteuren: 8500, evKapitaal: 1500 };
  const nul = bereken(d).nul;
  assert.equal(nul.perOnderneming[0].box3VoorRisico, 2500);
  assert.equal(nul.ongedektVerliesJaar, 3000);
  assert.equal(nul.maandlastCorrectie, 250);
  assert.equal(nul.risicoOpen, false);
  d.ib[2025].box3 = 5499;
  assert.equal(bereken(d).nul.ongedektVerliesJaar, 1, 'De jaarlijkse grondslag houdt het hele euroverlies bij, ook als de maandlast afgerond nihil is');
});

test('De gemengde IKV houdt een onbesliste verliesdekking open en verrekent het exacte jaarbedrag', () => {
  const d = verliesDossier();
  const inkomen = deWit().ondernemingen[0];
  inkomen.id = 'getoetste_bv';
  inkomen.naam = 'Getoetste BV';
  d.ondernemingen.forEach((o) => { o.meenemen = false; });
  d.ondernemingen.push(inkomen);
  for (const y of jaren) d.ib[y].perOnd[inkomen.id] = { loon: 40000, dividend: 0 };
  d.soort = 'IKV';
  d.ib[2025].box3 = 9999;
  const r = bereken(d);
  assert.ok(r.bronpunten.some((p) => p.key === 'nulRisicodekking'));
  assert.equal(r.vastgesteld, null);
  assert.equal(r.inkomen.verrekening, 6001);
  assert.match(renderInkomenTabel(d, r), /Ongedekt verlies niet-meegenomen ondernemingen<\/th><td class="num">[^<]*6\.001/);
  assert.equal(r.inkomen.nietMeegenomen.maandlastCorrectie, 500);
});
