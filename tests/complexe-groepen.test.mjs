import test from 'node:test';
import assert from 'node:assert/strict';
import { bereken, vergelijkKaders } from '../public/js/engine/index.js';
import { kaderOpties } from '../public/js/engine/kaders.js';
import { rekenInvoerStatus } from '../public/js/engine/reken-invoer.js';
import { demoRecords, oefenRecords } from '../public/js/data/demo.js';
import { groepRecords } from '../public/js/data/demo-groepen.js';
import { praktijkRecords } from '../public/js/data/demo-praktijk.js';
import { beleidskeuzeFout, dossierbeleid, geldverstrekkerNaam } from '../public/js/dossierbeleid.js';
import { hoofduitkomst } from '../public/js/views/uitkomst.js';

const groep = (sleutel) => groepRecords().find((d) => d.id === `dos_demo_groep_${sleutel}`);
const onderneming = (r, naam) => r.ondernemingen.find((a) => a.naam === naam);
const metRoute = (d, box2Route, extra = {}) => ({ ...d, soort: 'IKV', kader: 'NHG', metNhg: true, instellingen: { ...d.instellingen, box2Route }, ...extra });

/** Holding met een werkmaatschappij: de werkmaatschappij verdient 100.000 en keert daarvan 40.000 uit aan de holding. */
function tweeLagen({ holdingVw } = {}) {
  const jaren = (bzi, vw) => Object.fromEntries([2023, 2024, 2025].map((y) => [y, { status: 'definitief', bzi: { ev: 900000, bt: 1000000, va: 800000, kvv: 100000, ...bzi }, ...(vw ? { vw } : {}) }]));
  return {
    id: 'dos_twee_lagen', type: 'dossier', soort: 'IKV', kader: 'NHG', metNhg: true, berekeningsdatum: '2026-06-01',
    aanvrager: { voorletters: 'T.', achternaam: 'Test' }, instellingen: { laatsteToetsjaar: 2025, controlejaar: false, box2Route: 'route2' },
    ondernemingen: [
      { id: 'h', naam: 'Holding', rechtsvorm: 'BV', startdatum: '2015-01-01', aandeelPct: 100, jaren: jaren({ omzet: 0, nettowinst: 40000 }, holdingVw) },
      { id: 'w', naam: 'Werkmaatschappij', rechtsvorm: 'BV', startdatum: '2015-01-01', aandeelPct: 100, parentId: 'h', jaren: jaren({ omzet: 900000, nettowinst: 100000, internDividend: 40000 }) },
    ],
    ib: Object.fromEntries([2023, 2024, 2025].map((y) => [y, { perOnd: { h: { loon: 60000 } } }])),
  };
}

test('Overwinst van een deelneming telt mee met het belang door de hele keten', () => {
  const r = bereken(metRoute(groep('buyin'), 'route2'));
  const werk = onderneming(r, 'AeroScan Inspecties B.V.');
  assert.equal(werk.box2.overwinst.aandeel, 0.51);
  assert.equal(werk.box2.route2, Math.round(werk.box2.overwinst.naDbt * 0.51 * 0.75));
});

test('Zonder zeggenschap via de keten telt de overwinst van een deelneming niet mee', () => {
  const r = bereken(metRoute(groep('stak'), 'route2'));
  const bouw = onderneming(r, 'Meulen Bouw B.V.');
  assert.equal(bouw.box2.overwinst.toegestaan, false);
  assert.equal(bouw.box2.route2, 0);
  assert.match(bouw.box2.overwinst.voorwaarden[0].tekst, /40% via de keten/);
});

test('Dividend binnen de groep telt niet dubbel in de overwinst', () => {
  const r = bereken(tweeLagen());
  const [holding, werk] = r.ondernemingen;
  assert.equal(werk.box2.overwinst.basis, 60000);
  assert.equal(holding.box2.overwinst.basis, 40000);
  assert.equal(holding.box2.overwinst.basis + werk.box2.overwinst.basis, 100000);
});

test('Resultaat deelnemingen volgens de vermogensmutatiemethode telt alleen bij de bron', () => {
  const r = bereken(tweeLagen({ holdingVw: { resultaatDeelnemingen: 100000 } }));
  const [holding, werk] = r.ondernemingen;
  assert.equal(holding.box2.overwinst.basis, 40000, 'alleen het ontvangen dividend blijft bij de holding staan');
  assert.equal(holding.box2.overwinst.basis + werk.box2.overwinst.basis, 100000);
});

test('DGA-loon is geen ontbrekende invoer bij een dochter als het loon elders in de groep staat', () => {
  const d = groep('buyin');
  const status = rekenInvoerStatus(d, bereken(d));
  assert.deepEqual(status.ondernemingen.flatMap((o) => o.punten).filter((p) => p.key === 'loon'), []);
});

test('Zonder loon in de hele groep vraagt ZIB het alleen bij het hoofdbedrijf', () => {
  const d = tweeLagen();
  d.ib = {};
  const status = rekenInvoerStatus(d, bereken(d));
  const metLoon = status.ondernemingen.filter((o) => o.punten.some((p) => p.key === 'loon')).map((o) => o.id);
  assert.deepEqual(metLoon, ['h']);
});

test('Alle praktijkdossiers en complexe groepen rekenen door tot een uitkomst', () => {
  const dossiers = [...praktijkRecords(), ...groepRecords()];
  assert.equal(dossiers.length, 12);
  for (const d of dossiers) {
    const r = bereken(d);
    if (r.inkomensanalyse) {
      const kaders = vergelijkKaders(d);
      assert.ok(kaders.length > 10, d.nummer);
      assert.deepEqual(kaders.filter((k) => k.fout).map((k) => k.id), [], d.nummer);
    } else {
      const uitkomst = hoofduitkomst(r);
      assert.ok(uitkomst.tekst, `${d.nummer} toont een uitkomst`);
      assert.notEqual(uitkomst.soort, 'leeg', d.nummer);
    }
  }
});

test('De balansen in de voorbeelddossiers zijn mogelijk', () => {
  for (const d of [...praktijkRecords(), ...groepRecords()]) {
    for (const o of d.ondernemingen) {
      for (const [jaar, { bzi }] of Object.entries(o.jaren || {})) {
        if (!bzi || bzi.bt === undefined) continue;
        assert.ok(bzi.ev + bzi.kvv <= bzi.bt, `${d.nummer} ${o.naam} ${jaar}: eigen vermogen en kort vreemd vermogen passen niet in het balanstotaal`);
        assert.ok(bzi.va <= bzi.bt, `${d.nummer} ${o.naam} ${jaar}: vlottende activa groter dan het balanstotaal`);
      }
    }
  }
});

test('Elk voorbeelddossier heeft een eigen id en dossiernummer', () => {
  const dossiers = demoRecords().filter((r) => r.type === 'dossier');
  assert.equal(new Set(dossiers.map((d) => d.id)).size, dossiers.length);
  assert.equal(new Set(dossiers.map((d) => d.nummer)).size, dossiers.length);
  const oefen = new Set(oefenRecords().map((d) => d.id));
  ['dos_demo_praktijk_groep', 'dos_demo_groep_piramide'].forEach((id) => assert.ok(oefen.has(id), id));
});

test('Geldverstrekkers staan gelijkwaardig naast elkaar', () => {
  const namen = Object.values(kaderOpties());
  assert.ok(namen.length >= 20);
  assert.equal(namen.some((naam) => /^overig/i.test(naam)), false);
  assert.deepEqual(namen, [...namen].sort((a, b) => a.localeCompare(b, 'nl', { sensitivity: 'base' })), 'alfabetisch, zonder voorkeurspositie');
  assert.equal(geldverstrekkerNaam({ kader: 'KNAB' }), 'Knab');
  assert.equal(geldverstrekkerNaam({ kader: 'ABN', label: 'Florius' }), 'Florius');
  assert.equal(geldverstrekkerNaam({ kader: 'NHG', metNhg: true, label: '' }), '');
  assert.equal(dossierbeleid({ soort: 'IKV' }).kader, '', 'zonder keuze staat er geen geldverstrekker vooraf geselecteerd');
  assert.match(beleidskeuzeFout({ soort: 'IKV', kader: '', metNhg: false }), /Kies een geldverstrekker/);
  assert.equal(beleidskeuzeFout({ soort: 'ANALYSE', kader: '', metNhg: false }), '');
});
