import assert from 'node:assert/strict';
import test from 'node:test';
import { bereken, vergelijkDossierVoorKader, vergelijkKaders } from '../public/js/engine/index.js';
import { rekenGrondslag } from '../public/js/engine/reken-grondslag.js';
import { renderInkomenTabel } from '../public/js/views/rekenuitkomst.js';
import { demoRecords } from '../public/js/data/demo.js';
import { concernRecords } from '../public/js/data/demo-concern.js';
import { splitsBoekjaar } from '../public/js/engine/boekjaarsplitsing.js';
import { licentieSpecificatie } from '../scripts/voorbeelden/periodesplitsing-getijwerk.mjs';

function aanvraag(ondernemingen, datum = '2026-03-30') {
  const ib = {};
  const d = { id: 'toets', soort: 'IKV', kader: 'NHG', berekeningsdatum: datum,
    instellingen: { laatsteToetsjaar: 2025, startersmethode: { toepassen: 'ja', periode: '12' } },
    ondernemingen: ondernemingen.map(o => ({ rechtsvorm: 'BV', aandeelPct: 100, naam: o.id, ...o, jaren: {} })), ib };
  for (const y of [2023, 2024, 2025]) {
    const perOnd = {};
    for (const o of d.ondernemingen) {
      if (Number(o.startdatum.slice(0, 4)) > y) continue;
      const bv = o.rechtsvorm === 'BV';
      o.jaren[y] = { status: 'definitief', balans: { liquideMiddelen: 90000, evKapitaal: 80000, klCrediteuren: 10000 },
        vw: { omzet: 120000, salarisDGA: bv ? 45000 : 0, overigeKosten: 40000, vpb: bv ? 7000 : 0 },
        div: { dividenduitkering: 0 } };
      perOnd[o.id] = bv ? { loon: 45000, dividend: 0, bijtelling: 0 } : { sfw: 80000, bijtelling: 0 };
    }
    ib[y] = { perOnd };
  }
  return d;
}
const keuze = d => bereken(d).rekenkeuzes.startersmethode;

test('36 kalendermaanden verstrijken op de dag van de derde verjaardag, ook aan het einde van een maand', () => {
  const d = aanvraag([{ id: 'zaak', rechtsvorm: 'EZ', startdatum: '2023-03-31' }]);
  assert.equal(keuze(d).beschikbaar, true);
  assert.equal(keuze(d).toepassen, 'ja');
  d.berekeningsdatum = '2026-03-31';
  assert.deepEqual([keuze(d).beschikbaar, keuze(d).maanden, keuze(d).opties], [false, 36, []]);
  assert.equal(d.instellingen.startersmethode.toepassen, 'ja');
  assert.equal(bereken(d).inkomen.starter, null);
});

test('Een holding boven een oude werkmaatschappij bewijst persoonlijke historie met eigen stukken', () => {
  const d = aanvraag([{ id: 'holding', startdatum: '2025-01-01' }, { id: 'tussen', parentId: 'holding', startdatum: '2025-01-01' },
    { id: 'werk', parentId: 'tussen', startdatum: '2008-05-01' }]);
  // Recente IB-aangiften laten de startdatum van de eerdere persoonlijke activiteit nog open.
  assert.deepEqual([keuze(d).beschikbaar, keuze(d).start], [false, '']);
  d.ondernemershistorie = { sinds: '2017-05-03', onderbouwing: 'Aandeelhoudersregister en loonopgaven bevestigen de directe DGA-periode en de aansluitende inbreng in de holding.' };
  assert.deepEqual([keuze(d).beschikbaar, keuze(d).start], [false, '2017-05-03']);
  delete d.ondernemershistorie;
  for (const y of [2020, 2021, 2022]) d.ib[y] = { perOnd: { werk: { loon: 40000 } } };
  assert.equal(keuze(d).beschikbaar, false);
  assert.equal(keuze(d).start, '2020-12-31');
  assert.match(keuze(d).reden, /IB-aangiften/);
});

test('Bij aankoop van een bestaande BV telt de economische overname of persoonlijk vastgelegde verwervingsdatum', () => {
  const d = aanvraag([{ id: 'aankoop', startdatum: '2005-01-01', voortzetting: { soort: 'overname', datum: '2024-06-30' } }]);
  assert.deepEqual([keuze(d).beschikbaar, keuze(d).start], [false, '']);
  const onbekend = bereken(d);
  assert.deepEqual([onbekend.toetsinkomen, onbekend.berekendToetsinkomen, onbekend.vastgesteld], [null, null, null]);
  assert.equal(vergelijkKaders(d, ['NIBC'])[0].beleid.indicatie, null);
  Object.assign(d.ondernemingen[0].voortzetting, { onderbouwd: true, toelichting: 'Akte van overdracht; aanvrager had vóór 30 juni 2024 geen aandelen.' });
  assert.deepEqual([keuze(d).beschikbaar, keuze(d).start], [true, '2024-06-30']);
  delete d.ondernemingen[0].voortzetting;
  Object.assign(d.ondernemingen[0].jaren[2024], { aandeelPct: 100, aandelenwijziging: { datum: '2024-06-30', voorPct: 0 } });
  assert.deepEqual([keuze(d).beschikbaar, keuze(d).start], [true, '2024-06-30']);
});

test('Een latere tweede onderneming herstart de ondernemersduur van de aanvrager niet', () => {
  const d = aanvraag([{ id: 'gevestigd', rechtsvorm: 'EZ', startdatum: '2014-08-01' }, { id: 'uitbreiding', startdatum: '2025-01-01' }]);
  for (const id of ['ABN', 'ASN', 'NHG', 'KNAB', 'OPT']) {
    const r = bereken(vergelijkDossierVoorKader(d, id));
    assert.deepEqual([r.rekenkeuzes.startersmethode.start, r.rekenkeuzes.startersmethode.beschikbaar], ['2014-08-01', false], id);
    assert.ok(!r.inkomen.starter?.handmatig, id);
  }
});

test('Getijwerk met veertien ondernemingen behoudt bij NIBC de volledige NHG-referentie van € 158.967', () => {
  const [d] = concernRecords();
  const o = d.ondernemingen.find(x => x.id === licentieSpecificatie.onderneming);
  splitsBoekjaar(o, 2025);
  for (const p of licentieSpecificatie.perioden) Object.assign(o.jaren[Number(p.tot.slice(0, 4))], structuredClone(p), { div: { dividenduitkering: 0 } });
  const nhg = bereken(vergelijkDossierVoorKader(d, 'NHG'));
  const nibc = bereken(vergelijkDossierVoorKader(d, 'NIBC'));
  assert.equal(d.ondernemingen.length, 14);
  assert.equal(nhg.toetsinkomen, 158967);
  assert.equal(nibc.beleid.indicatie, 158967);
  assert.equal(nibc.rekenkeuzes.startersmethode.start, '2008-01-01');
  assert.equal(nibc.bron, 'open');
});

test('Jansen met ontbrekende start houdt zijn jaarinkomens en een open toetsbedrag bij ASN, Knab en Optimaal', () => {
  const d = demoRecords().find(x => x.id === 'dos_demo_jansen');
  const o = d.ondernemingen[0];
  o.startdatum = '';
  o.startActiviteiten = '';
  for (const id of ['ASN', 'KNAB', 'OPT']) {
    const bank = vergelijkDossierVoorKader(d, id);
    const r = bereken(bank);
    const punt = r.bronpunten.find(p => p.key === 'persoonlijkeOndernemersduur');
    assert.deepEqual([punt.paneel, punt.bind], ['berekening', 'ondernemershistorie.sinds']);
    assert.equal(r.ondernemingen[0].checks.find(c => c.key === 'duur').status, 'attentie');
    assert.ok(Object.values(r.inkomen.perJaar).every(x => x > 0));
    assert.deepEqual([r.bron, r.berekend, r.vastgesteld, r.berekendToetsinkomen, r.toetsinkomen, r.inkomen.starter], ['open', null, null, null, null, null]);
    assert.equal(rekenGrondslag(bank, r).uitkomst.berekendToetsinkomen, null);
    assert.match(renderInkomenTabel(bank, r), /Ondernemersduur onderbouwen/);
    assert.doesNotMatch(JSON.stringify(r.inkomen.stappen), /[Kk]orter dan 12/);
    const [rij] = vergelijkKaders(d, [id]);
    assert.deepEqual([rij.duurOntbreekt, rij.berekendToetsinkomen], [true, null]);
  }
  d.ondernemershistorie = { sinds: '2017-01-01', onderbouwing: 'Aansluitende eerste IB-aangifte en inschrijving.' };
  const asn = bereken(vergelijkDossierVoorKader(d, 'ASN'));
  assert.ok(asn.berekendToetsinkomen > 0);
  assert.equal(asn.inkomen.starter, null);
});

test('ABN toetst een aangekochte bestaande BV op de persoonlijke bezitsduur tot het einde van het toetsjaar', () => {
  const d = demoRecords().find(x => x.id === 'dos_demo_dewit');
  const h = d.ondernemingen[0];
  d.berekeningsdatum = '2026-03-30';
  d.instellingen = { laatsteToetsjaar: 2025, controlejaar: false };
  d.kader = 'ABN';
  d.metNhg = false;
  h.jaren[2023].aandeelPct = 0;
  Object.assign(h.jaren[2024], { aandeelPct: 100, aandelenwijziging: { datum: '2024-06-30', voorPct: 0 } });
  const r = bereken(d);
  const hoofd = r.inkomen.perHoofdbedrijf[0];
  assert.equal(r.rekenkeuzes.startersmethode.start, '2024-06-30');
  assert.equal(Math.floor(hoofd.maanden), 18);
  assert.deepEqual([hoofd.factor, hoofd.toets], [0.75, Math.round(hoofd.bziInkomen * 0.75)]);
  d.instellingen.startersmethode = { toepassen: 'ja', periode: 'alle' };
  const hand = bereken(d);
  assert.equal(hand.inkomen.perHoofdbedrijf[0].starter.periodeMaanden, hand.rekenkeuzes.startersmethode.opties.find(p => p.id === 'alle').maanden);
  d.ondernemershistorie = { sinds: '2014-08-01', onderbouwing: 'Aansluitend ondernemersverleden uit eigen eenmanszaak tot de overname.' };
  const ervaren = bereken(d);
  assert.equal(ervaren.inkomen.perHoofdbedrijf[0].factor, 1);
  assert.equal(ervaren.inkomen.perHoofdbedrijf[0].categorie, 'Reguliere methode');
});
