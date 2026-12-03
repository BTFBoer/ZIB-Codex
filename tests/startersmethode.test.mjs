import test from 'node:test';
import assert from 'node:assert/strict';
import { bereken, volgToetsjaarDatum } from '../public/js/engine/index.js';
import { KADERS, KADER_VOLGORDE } from '../public/js/engine/kaders.js';
import { berekenStartersmethode, kiesPeriode, startersKeuze, startersPeriodes } from '../public/js/engine/startersmethode.js';
import { vennVersie } from '../public/js/engine/policy-venn-ing.js';
import { vereistenOp } from '../public/js/engine/vereisten.js';
import { demoRecords } from '../public/js/data/demo.js';
import { renderRekenkeuzes } from '../public/js/views/rekenkeuzes.js';

const demo = (id) => {
  const d = demoRecords().find((r) => r.id === id);
  assert.ok(d?.berekeningsdatum, `${id} heeft een vaste berekeningsdatum`);
  return d;
};
const met = (d, kader, startersmethode) => ({ ...d, kader, metNhg: kader === 'NHG', soort: 'IKV',
  instellingen: { ...d.instellingen, ...(startersmethode ? { startersmethode } : {}) } });

test('Zonder keuze rekent elk toetskader zoals het zelf voorschrijft; een gekozen periode betekent Ja', () => {
  assert.deepEqual(startersKeuze({}), { toepassen: 'auto', periode: '' });
  assert.deepEqual(startersKeuze({ startersmethode: { periode: '24' } }), { toepassen: 'ja', periode: '24' });
  assert.deepEqual(startersKeuze({ startersmethode: { toepassen: 'nee', periode: '24' } }), { toepassen: 'nee', periode: '24' });
  const d = demo('dos_demo_elamrani');
  assert.equal(bereken(met(d, 'ASN')).toetsinkomen, 32033);
  assert.equal(bereken(met(d, 'ABN')).toetsinkomen, 25988);
});

test('Perioden: alleen beschikbaar als de onderneming lang genoeg bestaat, met de factor van de geldverstrekker', () => {
  const opties = startersPeriodes(KADERS.ASN, { T: [2023, 2024, 2025], start: '2024-04-01', cj: { heeft: true, maanden: 6 } });
  const per = Object.fromEntries(opties.map((o) => [o.id, o]));
  assert.equal(per[12].beschikbaar, true);
  assert.equal(per[12].factor, 0.75);
  assert.equal(per[24].beschikbaar, false);
  assert.match(per[24].reden, /korter dan 24 maanden/);
  assert.equal(per.alle.maanden, 27);
  assert.equal(per.alle.factor, 0.9);
  assert.equal(kiesPeriode(opties, '24').id, '12', 'een niet beschikbare keuze valt terug op de langste beschikbare periode');
  assert.equal(startersPeriodes(KADERS.NHG, { T: [2023, 2024, 2025], start: '2014-03-01' })[2].factor, 1);
});

test('De startersmethode rekent [(inkomen over de periode) / maanden × 12] × factor', () => {
  const [, periode] = startersPeriodes(KADERS.KNAB, { T: [2023, 2024, 2025], start: '2014-03-01' });
  const uit = berekenStartersmethode(periode, { perJaar: { 2023: 90000, 2024: 100000, 2025: 110000 }, start: '2014-03-01' });
  assert.equal(uit.som, 210000);
  assert.equal(uit.maanden, 24);
  assert.equal(uit.jaarbasis, 105000);
  assert.equal(uit.bedrag, 94500);
  assert.equal(uit.formule, '(210.000 / 24 × 12) × 90% = 94.500');
});

test('Ja met een gekozen periode: het inkomen volgt de periode en de afwijking komt bij Fiattering', () => {
  const d = demo('dos_demo_jansen');
  const asn = bereken(met(d, 'ASN', { toepassen: 'ja', periode: '24' }));
  assert.equal(asn.toetsinkomen, 88673);
  assert.equal(asn.inkomen.starter.handmatig, true);
  assert.equal(asn.inkomen.starter.formule, '(197.050 / 24 × 12) × 90% = 88.673');
  assert.ok(asn.meldingen.some((m) => m.niveau === 'attentie' && /startersmethode is op keuze van de acceptant toegepast/.test(m.tekst)));
  assert.equal(bereken(met(d, 'KNAB', { toepassen: 'ja', periode: '12' })).toetsinkomen, 80000);
  assert.equal(bereken(met(d, 'ABN', { toepassen: 'ja', periode: '12' })).toetsinkomen, 69150);
});

test('Nee: de gewone driejaarsroute, ook voor een starter', () => {
  const d = demo('dos_demo_elamrani');
  const abn = bereken(met(d, 'ABN', { toepassen: 'nee' }));
  assert.equal(abn.toetsinkomen, 34650);
  assert.equal(abn.inkomen.perHoofdbedrijf[0].categorie, 'Startersmethode niet toegepast (keuze acceptant)');
  assert.ok(abn.meldingen.some((m) => /niet toegepast/.test(m.tekst)));
  assert.equal(bereken(met(d, 'ASN', { toepassen: 'nee' })).toetsinkomen, 23100);
});

test('NHG kent geen eigen startersroute; op keuze rekent ZIB met 100% en maximaal het laatste volledige jaar', () => {
  const d = demo('dos_demo_elamrani');
  const r = bereken(met(d, 'NHG', { toepassen: 'ja', periode: '12' }));
  assert.equal(r.toetsinkomen, 47800);
  assert.equal(r.rekenkeuzes.startersmethode.automatisch, false);
  assert.ok(r.meldingen.some((m) => m.niveau === 'attentie' && /startersmethode/.test(m.tekst)));
});

test('Alle 20 geldverstrekkers rekenen met elke keuze zonder fouten', () => {
  const d = demo('dos_demo_elamrani');
  for (const kader of KADER_VOLGORDE) {
    for (const keuze of [undefined, { toepassen: 'nee' }, { toepassen: 'ja', periode: '12' }, { toepassen: 'ja', periode: 'alle' }]) {
      const r = bereken(met(d, kader, keuze));
      assert.ok(Number.isFinite(r.toetsinkomen), `${kader} ${JSON.stringify(keuze)}`);
      assert.ok(Array.isArray(r.rekenkeuzes.startersmethode.opties));
    }
  }
});

test('Algemene rekenkeuzes tonen de berekeningsdatum, de keuze en de periode met grijze opties', () => {
  const d = met(demo('dos_demo_elamrani'), 'ASN');
  const r = bereken(d);
  const html = renderRekenkeuzes(d, r, true);
  assert.match(html, /Berekeningsdatum/);
  assert.match(html, /data-bind="berekeningsdatum"/);
  assert.match(html, /Startersmethode toepassen/);
  assert.match(html, /Periode startersmethode/);
  assert.match(html, /<option value="24" disabled title="De onderneming bestaat/);
  assert.match(html, /12 maanden \(2025\) · 75%/);
  const nee = met(demo('dos_demo_jansen'), 'ASN', { toepassen: 'nee' });
  assert.equal(/Periode startersmethode/.test(renderRekenkeuzes(nee, bereken(nee), true)), false);
});

test('Een nieuwe berekeningsdatum schuift een standaard toetsjaar mee en laat een eigen keuze staan', () => {
  const d = { ...demo('dos_demo_jansen'), kader: 'NHG', metNhg: true, berekeningsdatum: '2026-03-15', instellingen: { laatsteToetsjaar: 2024 } };
  d.berekeningsdatum = '2026-06-15';
  assert.equal(volgToetsjaarDatum(d, '2026-03-15'), true);
  assert.equal(d.instellingen.laatsteToetsjaar, 2025);
  const eigen = { ...d, berekeningsdatum: '2026-06-15', instellingen: { laatsteToetsjaar: 2023 } };
  assert.equal(volgToetsjaarDatum(eigen, '2026-03-15'), false);
  assert.equal(eigen.instellingen.laatsteToetsjaar, 2023);
});

test('De berekeningsdatum bepaalt de vereiste tussentijdse cijfers en de Venn-versie', () => {
  assert.equal(vereistenOp(KADERS.NHG, '2026-06-01', { T3: 2025 }).tussentijds, null);
  assert.deepEqual(vereistenOp(KADERS.NHG, '2026-11-20', { T3: 2025 }).tussentijds, { jaar: 2026, kwartaal: 3, tot: '2026-09-30', vanaf: '1 november' });
  assert.equal(vereistenOp(KADERS.NHG, '2026-11-20', { T3: 2025 }).omzetbelasting.length, 3);
  assert.equal(vennVersie({}, '2026-03-01'), '2025-10');
  assert.equal(vennVersie({}, '2026-05-01'), '2026-04');
  assert.equal(vennVersie({}, '2026-09-01'), '2026-07');
  assert.equal(vennVersie({ bronVersie: '2025-10' }, '2026-09-01'), '2025-10');
});

test('Loon vóór de start telt niet mee in de startersmethode; loon naast de onderneming komt er na de factor bij', () => {
  const d = demo('dos_demo_elamrani');
  const nhg = bereken(met(d, 'NHG', { toepassen: 'ja', periode: 'alle' }));
  assert.equal(nhg.toetsinkomen, 42711, 'zonder de 11.200 loon voor de start in de teller');
  assert.equal(nhg.inkomen.starter.formule, '(96.100 / 27 × 12) × 100% = 42.711');
  const relevant = { ...d.instellingen, relevantDienstverband: true, startersmethode: { toepassen: 'ja', periode: 'alle' } };
  assert.equal(bereken({ ...met(d, 'ASN'), instellingen: relevant }).toetsinkomen, 38440);
  assert.equal(bereken({ ...met(d, 'KNAB'), instellingen: relevant }).toetsinkomen, 38440);
  assert.equal(bereken({ ...met(d, 'OPT'), instellingen: relevant }).toetsinkomen, 42711);
  const naast = structuredClone(met(d, 'NHG', { toepassen: 'ja', periode: 'alle' }));
  naast.loondienst = { ...(naast.loondienst || {}), meenemen: true };
  naast.ib = { ...naast.ib, 2025: { ...(naast.ib?.[2025] || {}), naast: 6000 } };
  const r = bereken(naast);
  assert.equal(r.inkomen.starter.formule, '(96.100 / 27 × 12) × 100% + 6.000 = 48.711');
  assert.equal(r.toetsinkomen, 48711);
});
