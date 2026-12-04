import test from 'node:test';
import assert from 'node:assert/strict';
import { demoRecords } from '../public/js/data/demo.js';
import { bereken, vergelijkDossierVoorKader } from '../public/js/engine/index.js';

function dossier() {
  const d = vergelijkDossierVoorKader(demoRecords().find(d => d.nummer === 'ZIB-2026-0103'), 'LLOYDS');
  d.beleidsinvoer.LLOYDS.gezamenlijkVolledigBelang = true;
  return d;
}

function periodevragen(d, jaar) {
  return bereken(d).beleid.checks.flatMap(c => c.bronpunten || [])
    .filter(p => p.jaar === jaar && p.key === 'boekjaarperiode');
}

test('Lloyds vraagt bij ongedekt jaarultimo naar de volgende boekjaarkolom bij beide jaarindelingen', () => {
  for (const verschil of [0, 1]) {
    const d = dossier();
    const o = d.ondernemingen[0];
    o.jaren = Object.fromEntries(Object.entries(o.jaren).map(([y, j]) => [Number(y) + verschil, j]));
    const sleutel = 2025 + verschil;
    const oorspronkelijk = o.jaren[sleutel];
    delete o.jaren[sleutel];
    const vragen = periodevragen(d, 2025);
    assert.deepEqual(vragen.map(p => p.bind).sort(), ['tot', 'van', 'vw.omzet'].map(k => `ond:${o.id}.jaren.${sleutel}.${k}`));
    assert.ok(vragen.every(p => p.periode === '01-04-2025 tot en met 31-12-2025'));
    assert.ok(vragen.every(p => !p.van && !p.tot));
    assert.equal(bereken(d).rekenuitkomst.bedrag, null);
    o.jaren[sleutel] = oorspronkelijk;
    assert.deepEqual(periodevragen(d, 2025), []);
  }
});

test('Lloyds markeert het daadwerkelijke gat of de overlap en behoudt de oorspronkelijke kalenderinkomens', () => {
  const d = dossier(), o = d.ondernemingen[0];
  assert.deepEqual(periodevragen(d, 2023), []);
  const bedrag = bereken(d).rekenuitkomst.bedrag;
  assert.ok(Number.isFinite(bedrag));
  o.jaren[2024].van = '2024-05-01';
  const [gat] = periodevragen(d, 2024);
  assert.equal(gat.bind, `ond:${o.id}.jaren.2024.van`);
  assert.equal(gat.periode, '01-04-2024 tot en met 30-04-2024');
  o.jaren[2024].van = '2024-03-20';
  const [overlap] = periodevragen(d, 2024);
  assert.equal(overlap.bind, gat.bind);
  assert.equal(overlap.periode, '20-03-2024 tot en met 31-03-2024');
  o.jaren[2024].van = '2024-04-01';
  assert.equal(bereken(d).rekenuitkomst.bedrag, bedrag);
});

test('Datums zonder jaarcijfers leiden naar de V&W en een voorlopige jaarrekening naar de status', () => {
  const d = dossier(), o = d.ondernemingen[0];
  o.jaren[2025] = { van: '2025-04-01', tot: '2026-03-31', status: 'voorlopig' };
  const vragen = periodevragen(d, 2025);
  assert.deepEqual(vragen.map(p => p.bind).sort(), ['status', 'vw.omzet'].map(k => `ond:${o.id}.jaren.2025.${k}`));
  assert.equal(bereken(d).rekenuitkomst.bedrag, null);
});
