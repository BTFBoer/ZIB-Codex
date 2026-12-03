import assert from 'node:assert/strict';
import test from 'node:test';
import { bereken } from '../public/js/engine/index.js';
import { controleerSplitsing, splitsBoekjaar } from '../public/js/engine/boekjaarsplitsing.js';
import { hoofduitkomst } from '../public/js/views/uitkomst.js';

function gesplitst() {
  const o = { id: 'holding', naam: 'Holding', rechtsvorm: 'BV', startdatum: '2010-01-01', aandeelPct: 100, jaren: { 2025: {
    status: 'definitief', van: '2024-07-01', tot: '2025-12-31',
    balans: { liquideMiddelen: 50_000, fvaDGA: 50_000, evKapitaal: 80_000, klCrediteuren: 20_000 },
    balansDetail: { fvaDGA: { nietHyp: 50_000, hyp: 0 } },
    vw: { omzet: 300_000 }, vwDetail: { omzet: { hoofd: 200_000, managementFee: 100_000 } },
  } } };
  assert.ok(splitsBoekjaar(o, 2025));
  Object.assign(o.jaren[2024], { balans: { liquideMiddelen: 10_000, evKapitaal: 10_000 }, vw: { omzet: 90_000 },
    vwDetail: { omzet: { hoofd: 40_000, managementFee: 50_000 } } });
  Object.assign(o.jaren[2025], { vw: { omzet: 210_000 }, vwDetail: { omzet: { hoofd: 160_000, managementFee: 50_000 } } });
  return { soort: 'IKV', kader: 'NHG', metNhg: true, berekeningsdatum: '2026-09-10',
    instellingen: { laatsteToetsjaar: 2025, controlejaar: false }, ondernemingen: [o],
    ib: Object.fromEntries([2024, 2025].map((jaar) => [jaar, { perOnd: { holding: { loon: 0, dividend: 0 } } }])) };
}

test('De oorspronkelijke specificatie van de eindbalans bewaakt het gecorrigeerde eigen vermogen', () => {
  const d = gesplitst();
  const [o] = d.ondernemingen;
  assert.deepEqual(controleerSplitsing(o, 2025), []);
  assert.equal(bereken(d).ondernemingen[0].jaren[2025].EVcor, 30_000);
  o.jaren[2025].balansDetail.fvaDGA = { nietHyp: 0, hyp: 50_000 };
  const open = bereken(d);
  assert.equal(open.ondernemingen[0].jaren[2025].EVcor, 80_000);
  assert.ok(open.bronpunten.some((p) => p.key === 'splitsing' && p.ondId === o.id));
  assert.equal(hoofduitkomst(open).bedrag, null);
  o.jaren[2025].balansDetail = structuredClone(o.bronboekjaren[2025].balansDetail);
  assert.deepEqual(controleerSplitsing(o, 2025), []);
  assert.equal(bereken(d).ondernemingen[0].jaren[2025].EVcor, 30_000);
  delete o.jaren[2025].balansDetail.fvaDGA.hyp;
  assert.match(controleerSplitsing(o, 2025).join(' '), /bronspecificatie van €\s*0/);
});

test('De W&V sluit per onderdeel over beide perioden én per hoofdpost binnen elke periode', () => {
  const [o] = gesplitst().ondernemingen;
  o.jaren[2025].vwDetail.omzet = { hoofd: 150_000, managementFee: 60_000 };
  assert.equal(controleerSplitsing(o, 2025).length, 2, 'categorieën verschoven bij gelijke periodeomzet');
  o.jaren[2024].vwDetail.omzet = { hoofd: 50_000, managementFee: 40_000 };
  assert.deepEqual(controleerSplitsing(o, 2025), []);
  o.jaren[2024].vwDetail.omzet.hoofd += 100;
  o.jaren[2025].vwDetail.omzet.hoofd -= 100;
  assert.equal(controleerSplitsing(o, 2025).length, 2, 'onderdelen horen ook bij de hoofdpost van hun eigen periode');
});
