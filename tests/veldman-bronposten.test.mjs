import test from 'node:test';
import assert from 'node:assert/strict';
import { praktijkRecords } from '../public/js/data/demo-praktijk.js';
import { totalenJaar } from '../public/js/engine/financieel.js';
import { vergelijkKaders } from '../public/js/engine/index.js';

const dossier = praktijkRecords().find(d => d.nummer === 'ZIB-2026-0131');

// Per bronkolom in oefenschaal: balanstotaal, eigen vermogen, vlottende activa,
// kort vreemd vermogen, omzet, resultaat vóór belasting inclusief bijzondere baten, nettoresultaat.
const bronkolommen = {
  ond_prk_veldman: {
    2021: [558782, 461054, 314188, 97728, 240000, 74214, 63084],
    2022: [1685728, 1526356, 628376, 159372, 462220, 302906, 257924],
    2023: [1934888, 1823380, 884820, 111508, 490000, 308294, 297024],
  },
  ond_prk_verano: {
    2022: [7882936, 4822922, 4000, 1273748, 0, -118566, 1347410],
    2023: [10650042, 7476344, 6400, 1997510, 0, -131956, 2653422],
  },
  ond_prk_verano_retail: {
    2021: [6481358, 3369892, 6106336, 3023854, 1720038, 1918462, 1879196],
    2022: [11387842, 3812494, 10783568, 7534084, 3410440, 517574, 442602],
    2023: [15007552, 5038994, 14352822, 9964526, 5289080, 1607652, 1226500],
  },
  ond_prk_verano_europe: {
    2021: [424664, 101618, 424664, 323046, 489586, 78856, 67030],
    2022: [844804, 361010, 844804, 483794, 1420056, 305166, 259392],
    2023: [2348916, 673154, 2348916, 1675762, 1553296, 385362, 312144],
  },
  ond_prk_verano_online: {
    2022: [8671004, 3705430, 7289700, 3677930, 3737952, -310670, -285992],
    2023: [10090332, 4722344, 8633798, 4126206, 4164280, 839282, 1016914],
  },
};

test('Veldman: vijf bedrijven sluiten in alle dertien beschikbare boekjaren aan op de bron', () => {
  for (const o of dossier.ondernemingen) {
    assert.deepEqual(Object.keys(o.jaren), Object.keys(bronkolommen[o.id]));
    for (const [jaar, invoer] of Object.entries(o.jaren)) {
      const { bal, vw, aggBalans, aggVW } = totalenJaar(invoer);
      assert.equal(aggBalans || aggVW, false);
      assert.equal(invoer.bzi, undefined);
      assert.equal(bal.TA, bal.TP);
      assert.deepEqual([bal.TA, bal.EV, bal.VA, bal.KVV, vw.OMZET, vw.RVB, vw.NW], bronkolommen[o.id][jaar], o.naam + ' ' + jaar);
      if (invoer.balans.evOverig) assert.equal(invoer.balansDetail.evOverig.wettelijk, invoer.balans.evOverig);
    }
  }
  const holding = dossier.ondernemingen.find(o => o.id === 'ond_prk_veldman');
  assert.equal(holding.jaren[2023].vw.overigePersoneelskosten, 170316);
  assert.equal(holding.jaren[2023].vw.salarisDGA, undefined);
  assert.equal(dossier.ib[2023].perOnd[holding.id].loon, 170316);
  for (const ib of Object.values(dossier.ib)) assert.equal(ib.perOnd[holding.id].dividend, undefined);
});

test('Veldman: herberekening past deelnemingsresultaat en balans toe, de routes voor ontvangen dividend blijven open', () => {
  const regels = new Map(vergelijkKaders({ ...dossier, soort: 'ANALYSE' }).map(r => [r.id, r]));
  assert.equal(regels.size, 20);
  assert.deepEqual([...regels.values()].filter(r => r.rekenuitkomst.bedrag === null).map(r => r.id).sort(), ['BIJBOUWE', 'DYNAMIC']);
  for (const [kader, box1, box2, bedrag] of [['ASN', 158455, 122334, 280789], ['OPT', 155009.8, 82263.2, 237273]]) {
    const uit = regels.get(kader).rekenuitkomst;
    assert.deepEqual([uit.box1, uit.box2, uit.bedrag], [box1, box2, bedrag]);
  }
  assert.equal(regels.get('MUNT').status, 'niet_akkoord');
  assert.equal(regels.get('MUNT').rekenuitkomst.bedrag, 161105);
});
