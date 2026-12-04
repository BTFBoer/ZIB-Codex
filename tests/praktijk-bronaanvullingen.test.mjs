import assert from 'node:assert/strict';
import test from 'node:test';
import { praktijkRecords } from '../public/js/data/demo-praktijk.js';
import { renewiRecords } from '../public/js/data/demo-renewi.js';
import { migreerLokaleOefenbronnen } from '../public/js/data/demo.js';
import { balansTotalen, vwTotalen } from '../public/js/engine/financieel.js';
import { bereken, vergelijkDossierVoorKader } from '../public/js/engine/index.js';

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

function eerdereVersie(standaard) {
  const d = structuredClone(standaard);
  d.broncontrole.controlepunten.pop();
  if (d.nummer === 'ZIB-2026-0132') {
    delete d.ondernemingen[0].medewerkers;
    for (const [jaar, ev, bt, va, kvv, voorraad, omzet, nettowinst] of historie) {
      const j = d.ondernemingen[0].jaren[jaar];
      delete j.balans;
      delete j.vw;
      j.bzi = { ev, bt, va, kvv, voorraad, omzet, nettowinst };
      if (d.ib[jaar]) delete d.ib[jaar].box3;
    }
    delete d.ib[2021].voorStart;
  } else delete d.ib[2023].naast;
  return { ...d, version: 1, updated_at: d.gewijzigd };
}

test('Renewi: het in de oefenaanvraag vastgelegde 100%-belang neemt werkelijk ontvangen privédividend mee bij Lloyds', async () => {
  const standaard = renewiRecords().find(d => d.nummer === 'ZIB-2026-0103');
  const oud = { ...structuredClone(standaard), version: 1, updated_at: standaard.gewijzigd };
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

test('De oorspronkelijke lokale Terpstra- en Wolters-dossiers ontvangen de bronaanvulling eenmalig', async () => {
  for (const standaard of praktijkRecords().filter(d => ['ZIB-2026-0132', 'ZIB-2026-0133'].includes(d.nummer))) {
    const origineel = eerdereVersie(standaard);
    const aangepast = structuredClone(origineel);
    aangepast.notities.conclusie = 'Eigen analyse';
    const verwacht = structuredClone(aangepast);
    await migreerLokaleOefenbronnen(origineel);
    await migreerLokaleOefenbronnen(origineel);
    assert.deepEqual(origineel, { ...standaard, version: 1, updated_at: standaard.gewijzigd });
    await migreerLokaleOefenbronnen(aangepast);
    assert.deepEqual(aangepast, verwacht);
  }
  const nul = praktijkRecords().find(d => d.nummer === 'ZIB-2026-0133');
  assert.equal(nul.ib[2023].naast, 64902);
  assert.deepEqual(nul.ondernemingen.map(o => o.jaren), [{}, {}]);
});
