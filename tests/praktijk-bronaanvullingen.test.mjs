import assert from 'node:assert/strict';
import test from 'node:test';
import { praktijkRecords } from '../public/js/data/demo-praktijk.js';
import { renewiRecords } from '../public/js/data/demo-renewi.js';
import { migreerLokaleOefenbronnen } from '../public/js/data/demo.js';
import { balansTotalen, vwTotalen } from '../public/js/engine/financieel.js';
import { bereken, vergelijkDossierVoorKader, vergelijkKaders } from '../public/js/engine/index.js';
import { ontbrekendeBronvelden } from '../public/js/engine/ontbrekende-bronvelden.js';
import { renderBronspecificaties } from '../public/js/views/broncontrole.js';

// Oorspronkelijke jaartotalen in de geanonimiseerde oefenschaal.
const historie = [
  [2021, 44416, 45814, 45814, 1398, 0, 80446, 71276],
  [2022, 66458, 66458, 23330, 0, 0, 136456, 90174],
  [2023, 50220, 60450, 20972, 10230, 5000, 157132, 114058],
  [2024, 77792, 82272, 46652, 4480, 5000, 73408, 56410],
];

test('Terpstra: de broninvoer sluit elk verslagjaar aan op de bestaande oefentotalen', () => {
  const d = praktijkRecords().find(d => d.nummer === 'ZIB-2026-0132');
  for (const [jaar, ev, bt, va, kvv, voorraad, omzet, resultaat] of historie) {
    const j = d.ondernemingen[0].jaren[jaar];
    const b = balansTotalen(j.balans);
    const w = vwTotalen(j.vw);
    assert.deepEqual([b.EV, b.TA, b.TP, b.VA, b.KVV, b.VOORRADEN, w.OMZET, w.NW], [ev, bt, bt, va, kvv, voorraad, omzet, resultaat], String(jaar));
    assert.equal(j.bzi, undefined);
  }
  assert.equal(d.ondernemingen[0].jaren[2024].tot, '2024-05-31');
  assert.equal(d.ondernemingen[0].medewerkers, 0);
  assert.equal(d.ondernemingen[0].jaren[2024].vw.prognose, 124642);
  assert.equal(d.ib[2021].voorStart, 36350);
  assert.deepEqual([2021, 2022, 2023].map(jaar => d.ib[jaar].box3), [67434, 63652, 115490]);
  assert.equal(d.ib[2024], undefined);
});

function eerdereVersie(standaard, metLoon = false) {
  const d = structuredClone(standaard);
  d.broncontrole.controlepunten.pop();
  if (d.nummer === 'ZIB-2026-0132') {
    d.broncontrole.controlepunten[0] = d.broncontrole.controlepunten[0].replaceAll('InCoyle', 'ZIB');
    delete d.ondernemingen[0].medewerkers;
    for (const [jaar, ev, bt, va, kvv, voorraad, omzet, nettowinst] of historie) {
      const j = d.ondernemingen[0].jaren[jaar];
      delete j.balans;
      delete j.vw;
      j.bzi = { ev, bt, va, kvv, voorraad, omzet, nettowinst };
      if (d.ib[jaar]) delete d.ib[jaar].box3;
    }
    delete d.ib[2021].voorStart;
  } else {
    delete d.broncontrole.specificaties;
    if (d.nummer === 'ZIB-2026-0134') delete d.ondernemingen[1].jaren[2023].tot;
    if (d.nummer === 'ZIB-2026-0133') {
      d.ib[2024].row = 296;
      delete d.ondernemingen[0].jaren[2024];
      delete d.ib[2023].perOnd;
      if (metLoon) {
        d.broncontrole.controlepunten[d.broncontrole.controlepunten.length - 1] = 'Het uitgebreide nulrapport p. 23 specificeert het loon naast de onderneming en het resultaat uit overige werkzaamheden per kalenderjaar.';
      } else {
        d.broncontrole.controlepunten.pop();
        delete d.ib[2023].naast;
      }
    }
  }
  return { ...d, version: 1, updated_at: d.gewijzigd };
}

test('Renewi: het in de oefenaanvraag vastgelegde 100%-belang neemt werkelijk ontvangen privédividend mee bij Lloyds', async () => {
  const standaard = renewiRecords().find(d => d.nummer === 'ZIB-2026-0103');
  const oud = { ...structuredClone(standaard), version: 1, updated_at: standaard.gewijzigd };
  oud.notities.algemeen = oud.notities.algemeen.replaceAll('InCoyle', 'ZIB');
  delete oud.beleidsinvoer;
  const eigen = structuredClone(oud);
  eigen.beleidsinvoer = { LLOYDS: { gezamenlijkVolledigBelang: false } };
  await migreerLokaleOefenbronnen(oud);
  await migreerLokaleOefenbronnen(eigen);
  assert.deepEqual(oud.beleidsinvoer, standaard.beleidsinvoer);
  assert.equal(eigen.beleidsinvoer.LLOYDS.gezamenlijkVolledigBelang, false);
  for (const [d, dividend] of [[standaard, 4566667], [oud, 4566667], [eigen, 0]]) {
    const r = bereken(vergelijkDossierVoorKader(d, 'LLOYDS'));
    assert.deepEqual([r.rekenuitkomst.box1, r.rekenuitkomst.box2, r.rekenuitkomst.bedrag], [396000, dividend, 396000 + dividend]);
    assert.equal(r.vastgesteld, null);
    assert.equal(r.beleid.bedrag, null);
    assert.notEqual(r.status, 'akkoord');
  }
});

test('Alle oorspronkelijke versies van Terpstra, Wolters en Praktijkplein ontvangen de bronaanvulling eenmalig', async () => {
  const dossiers = praktijkRecords();
  for (const [nummer, metLoon] of [['0132'], ['0133'], ['0133', true], ['0134']]) {
    const standaard = dossiers.find(d => d.nummer.endsWith(nummer));
    const origineel = eerdereVersie(standaard, metLoon);
    const aangepast = structuredClone(origineel);
    aangepast.notities.conclusie = 'Eigen analyse';
    const verwacht = structuredClone(aangepast);
    await migreerLokaleOefenbronnen(origineel);
    await migreerLokaleOefenbronnen(origineel);
    assert.deepEqual(origineel, { ...standaard, version: 1, updated_at: standaard.gewijzigd });
    await migreerLokaleOefenbronnen(aangepast);
    assert.deepEqual(aangepast, verwacht);
  }
});

test('Wolters: de specificatie verklaart ROW per periode en genereert geen tweede jaarresultaat', () => {
  const d = praktijkRecords().find(x => x.nummer === 'ZIB-2026-0133');
  const [styling, vof] = d.ondernemingen;
  assert.deepEqual(d.ib[2023].perOnd[styling.id], { uitsluitendRow: true });
  assert.deepEqual([d.ib[2023].naast, d.ib[2023].row, d.ib[2024].row], [64902, 440 - 3054, undefined]);
  assert.deepEqual(styling.jaren, { 2024: { status: 'tussentijds', van: '2024-01-01', tot: '2024-05-31' } });
  assert.deepEqual(vof.jaren, {});
  assert.match(renderBronspecificaties(d, 'ib'), /1 januari t\/m 31 mei 2024/);
  assert.match(renderBronspecificaties(d, 'vw', vof.id), /Eerste kwartaal 2024/);
  assert.match(renderBronspecificaties(d, 'ib', vof.id), /1 januari t\/m 31 mei 2024/);
});

test('Wolters: de opgave tot mei blijft een bronfragment wanneer 2024 een volledig Rabobank-toetsjaar wordt', () => {
  const d = praktijkRecords().find(x => x.nummer === 'ZIB-2026-0133');
  const nul = bereken(d);
  assert.equal(nul.vastgesteld, 0);
  assert.equal(nul.nul.ongedektVerliesJaar, 0);
  const regel = d.broncontrole.specificaties.find(s => s.tab === 'ib').posten.find(p => p.soort === 'tussentijdsRow');
  assert.deepEqual([regel.bedrag, regel.van, regel.tot], [296, '2024-01-01', '2024-05-31']);
  const later = { ...d, soort: 'IKV', kader: 'RABO', berekeningsdatum: '2025-09-01', ondernemingen: [],
    instellingen: { ...d.instellingen, laatsteToetsjaar: 2024 }, beleidsinvoer: { RABO: { raboRoute: 'row' } } };
  later.ib[2022] = { row: 4200 };
  const open = bereken(later);
  assert.deepEqual(open.T, [2022, 2023, 2024]);
  assert.equal(open.rekenuitkomst.bedrag, null);
  later.ib[2024].row = 3650;
  const compleet = bereken(later);
  assert.deepEqual(compleet.beleid.perJaar, { 2022: 4200, 2023: -2614, 2024: 3650 });
  assert.equal(compleet.rekenuitkomst.bedrag, Math.round((4200 - 2614 + 3650) / 3));
});

test('Wolters: migreer de eerder geleverde bronkolom zonder een bewerkte aangifte aan te passen', async () => {
  const standaard = praktijkRecords().find(x => x.nummer === 'ZIB-2026-0133');
  const vorig = { ...structuredClone(standaard), version: 1, updated_at: standaard.gewijzigd };
  vorig.ib[2024].row = 296;
  const regel = vorig.broncontrole.specificaties.find(s => s.tab === 'ib').posten.at(-1);
  delete regel.soort;
  delete regel.van;
  delete regel.tot;
  const bijgesteld = structuredClone(vorig);
  bijgesteld.ib[2024].row = 3650;
  const verwacht = structuredClone(bijgesteld);
  await migreerLokaleOefenbronnen(vorig);
  await migreerLokaleOefenbronnen(vorig);
  assert.deepEqual(vorig, { ...standaard, version: 1, updated_at: standaard.gewijzigd });
  await migreerLokaleOefenbronnen(bijgesteld);
  assert.deepEqual(bijgesteld, verwacht);
});

test('Praktijkplein: de gespecificeerde schulden ondersteunen alleen de betreffende balansposten', () => {
  const d = praktijkRecords().find(x => x.nummer === 'ZIB-2026-0134');
  const [bv, ez] = d.ondernemingen;
  const passiva = id => d.broncontrole.specificaties.find(s => s.tab === 'balans' && s.ondId === id).posten;
  assert.deepEqual(passiva(ez.id).map(p => p.bedrag), [32074, 36232, 43846, 51454]);
  const bvBedrag = jaar => passiva(bv.id).filter(p => p.periode.endsWith(jaar)).reduce((t, p) => t + p.bedrag, 0);
  assert.equal(bvBedrag('2022'), 20064);
  assert.deepEqual(passiva(bv.id).find(p => p.periode.endsWith('2022') && p.post === 'Loonbelasting'),
    { post: 'Loonbelasting', periode: '31 december 2022', bedrag: 0 });
  assert.equal(bvBedrag('2023'), 160254);
  assert.match(renderBronspecificaties(d, 'balans', ez.id), /Schuld omzetbelasting/);
  assert.doesNotMatch(renderBronspecificaties(d, 'balans', ez.id), /Vennootschapsbelasting/);
  assert.deepEqual(d.ondernemingen.map(o => o.jaren), [{}, { 2023: { tot: '2023-12-31' } }]);
  const uitkomsten = vergelijkKaders({ ...d, soort: 'ANALYSE' });
  assert.equal(uitkomsten.length, 20);
  assert.ok(uitkomsten.every(u => u.rekenuitkomst.bedrag === null));
});

test('Kuiper: de bronbalansdatum sluit alleen het einddatumveld bij Lloyds', () => {
  const d = praktijkRecords().find(x => x.nummer === 'ZIB-2026-0134');
  const ikv = vergelijkDossierVoorKader(d, 'LLOYDS');
  const r = bereken(ikv);
  const velden = ontbrekendeBronvelden(ikv, r).map(v => v.bind);
  const [bv, ez] = d.ondernemingen;
  const jaar = `ond:${ez.id}.jaren.2023.`;
  assert.match(renderBronspecificaties(d, 'balans', ez.id), /p\. 7 vermeldt 31 december 2023 als balansdatum/);
  assert.ok(!velden.includes(jaar + 'tot'));
  assert.ok(velden.includes(jaar + 'van'));
  assert.ok(velden.includes(jaar + 'vw.omzet'));
  assert.ok(velden.includes(`ib.2022.perOnd.${bv.id}.loon`));
  assert.equal(r.rekenuitkomst.bedrag, null);
});
