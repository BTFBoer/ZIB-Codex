import test from 'node:test';
import assert from 'node:assert/strict';
import { bereken, KADERS } from '../public/js/engine/index.js';
import { rekenInvoerStatus } from '../public/js/engine/reken-invoer.js';
import { documentOverzicht } from '../public/js/schema/documenten.js';

function dossier(kader, datum) {
  return {
    kader, soort: 'IKV', berekeningsdatum: datum, instellingen: {}, ib: {},
    ondernemingen: [{ id: 'ez', naam: 'Testbedrijf', rechtsvorm: 'EZ', startdatum: '2017-01-01', jaren: {} }],
  };
}

test('De novembertermijn blijft in januari gelden, inclusief de stukken en de NHG-periodecontrole', () => {
  for (const datum of ['2025-12-31', '2026-01-01', '2026-01-31']) {
    for (const kader of ['NHG', 'KNAB', 'OPT', 'ABN']) {
      const d = dossier(kader, datum);
      const r = bereken(d);
      const periode = r.vereisten.tussentijds;
      assert.deepEqual(periode, { jaar: 2025, kwartaal: 3, tot: '2025-09-30', vanaf: '1 november' }, `${kader} ${datum}`);
      const rijen = documentOverzicht(d, r).rijen;
      assert.ok(rijen.some((rij) => rij.benodigd && rij.label === 'Tussentijdse cijfers 2025 t/m 30-09'));
      const btw = rijen.filter((rij) => rij.benodigd && rij.categorie === 'ob_aangifte');
      assert.deepEqual(btw.map((rij) => [rij.jaar, rij.kwartaal]), kader === 'ABN' ? [] : [[2025, 1], [2025, 2], [2025, 3]]);
      if (kader === 'NHG') {
        const check = r.ondernemingen[0].checks.find((c) => c.key === 'tussentijds');
        assert.equal(check.status, 'attentie');
        assert.match(check.tekst, /2025 t\/m Q3/);
      }
    }
  }
});

test('Q4 verschijnt zonder controlejaar tot de jaarcijferdeadline en ABN B76 vraagt alleen de tussentijdse cijfers', () => {
  for (const [kader, laatsteDag, deadline] of [
    ['NHG', '2026-04-30', '2026-05-01'], ['KNAB', '2026-06-30', '2026-07-01'],
    ['OPT', '2026-06-30', '2026-07-01'], ['ABN', '2026-06-30', '2026-07-01'],
  ]) {
    for (const datum of ['2026-02-01', laatsteDag]) {
      const d = dossier(kader, datum);
      const r = bereken(d);
      assert.equal(r.C, null);
      assert.equal(r.T3, 2024);
      assert.equal(r.vereisten.tussentijds.tot, '2025-12-31');
      assert.equal(r.vereisten.teksten.join(' ').includes('aangiften omzetbelasting'), kader !== 'ABN');
      assert.equal(r.vereisten.omzetbelasting.length, kader === 'ABN' ? 0 : 4);
      const rijen = documentOverzicht(d, r).rijen.filter((rij) => rij.benodigd);
      assert.ok(rijen.some((rij) => rij.label === 'Tussentijdse cijfers 2025 t/m 31-12'));
      assert.deepEqual(rijen.filter((rij) => rij.categorie === 'ob_aangifte').map((rij) => [rij.jaar, rij.kwartaal]),
        kader === 'ABN' ? [] : [[2025, 1], [2025, 2], [2025, 3], [2025, 4]]);
      const invoer = rekenInvoerStatus(d, r).ondernemingen[0].punten;
      assert.ok(invoer.some((punt) => punt.key === 'nettowinst' && punt.jaren.includes(2025)));
    }
    const d = dossier(kader, deadline);
    const r = bereken(d);
    assert.equal(r.T3, 2025);
    assert.equal(r.vereisten.definitief.verplicht, true);
    assert.equal(r.vereisten.tussentijds, null);
    assert.ok(!documentOverzicht(d, r).rijen.some((rij) => ['tussentijds', 'ob_aangifte'].includes(rij.categorie)));
  }
});

test('Profielen zonder eigen jaarcijferdeadline gebruiken hetzelfde standaardtoetsjaar in datumtekst en berekening', () => {
  for (const kader of Object.values(KADERS).filter((k) => k.beleid && !k.beleid.definitiefVanaf)) {
    for (const datum of ['2026-01-01', '2026-03-01']) {
      const r = bereken(dossier(kader.id, datum));
      assert.equal(r.T3, 2025, kader.id);
      assert.equal(r.vereisten.definitief, null);
      assert.equal(r.vereisten.tussentijds, null);
      assert.deepEqual(r.vereisten.omzetbelasting, []);
      assert.match(r.vereisten.teksten.join(' '), /2025.*standaard laatste toetsjaar/);
    }
  }
  const metNhg = bereken({ ...dossier('ING', '2026-03-01'), metNhg: true });
  assert.equal(metNhg.T3, 2024);
  assert.equal(metNhg.vereisten.definitief.vanaf, '01-05-2026');
  assert.equal(metNhg.vereisten.tussentijds.kwartaal, 4);
});

test('De stukken van de gekozen route bepalen of de kwartaaltermijnen gelden', () => {
  for (const kader of ['RABO', 'NIBC', 'ATTENS', 'SYNTRUS']) {
    const r = bereken(dossier(kader, '2026-01-15'));
    assert.equal(r.vereisten.tussentijds, null, kader);
    assert.deepEqual(r.vereisten.omzetbelasting, [], kader);
  }
  const starter = dossier('ING', '2026-01-15');
  starter.beleidsinvoer = { ING: { ondernemersduur: 'starter' } };
  const r = bereken(starter);
  assert.equal(r.beleid.methode, 'nhg');
  assert.equal(r.vereisten.tussentijds.tot, '2025-09-30');
  assert.ok(documentOverzicht(starter, r).rijen.some((rij) => rij.label === 'Aangifte omzetbelasting Q3 2025'));
});

test('Bij een nulverklaring volgen de laatste en lopende boekstukken het kalenderjaar bij de berekeningsdatum', () => {
  for (const datum of ['2026-01-15', '2026-03-15']) {
    const d = { ...dossier('NHG', datum), soort: 'NUL', instellingen: { laatsteToetsjaar: 2023 } };
    const r = bereken(d);
    assert.equal(r.vereisten.tussentijds, null);
    const rijen = documentOverzicht(d, r).rijen;
    for (const categorie of ['jaarrekening', 'ib_aangifte']) {
      assert.deepEqual(rijen.filter((rij) => rij.categorie === categorie).map((rij) => rij.jaar), [2025]);
    }
    assert.ok(rijen.some((rij) => rij.label === 'Tussentijdse cijfers 2026' && rij.benodigd));
    d.notities = { kyc: true };
    const kyc = documentOverzicht(d, bereken(d)).rijen;
    for (const categorie of ['jaarrekening', 'ib_aangifte']) {
      assert.deepEqual(kyc.filter((rij) => rij.categorie === categorie && rij.benodigd).map((rij) => rij.jaar), [2025, 2024, 2023]);
    }
  }
});
