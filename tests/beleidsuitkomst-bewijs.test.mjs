import assert from 'node:assert/strict';
import test from 'node:test';
import { beleidsvoorbeeldVoor } from '../public/js/data/demo.js';
import { bereken, vergelijkKaders } from '../public/js/engine/index.js';
import { nhgInkomenBeschikbaar } from '../public/js/engine/financieel.js';
import { hoofduitkomst } from '../public/js/views/uitkomst.js';
import { analyseBedragVoorDossier } from '../public/js/views/rekenwerkruimte.js';
import { renderRapport, dossierNotitiesTekst } from '../public/js/views/rapport.js';

test('Bronbedrag met centen en gedrukte laatste geldigheidsdag volgen het bindend aanbod', () => {
  const d = beleidsvoorbeeldVoor('RABO');
  const o = d.ondernemingen[0];
  for (const jaar of [2023, 2024, 2025]) {
    const j = o.jaren[jaar];
    assert.ok(Object.keys(j.balans).length && Object.keys(j.vw).length);
    assert.ok(d.ib[jaar].perOnd[o.id]);
    assert.deepEqual(Object.keys(j.bzi || {}), []);
  }
  assert.equal(o.jaren[2025].div.investeringsaftrek, 4500);
  d.berekeningsdatum = '2026-11-25';
  d.datumBindendAanbod = '2026-11-30';
  Object.assign(d.beleidsinvoer.RABO, { raboKanaal: 'direct', ikvBedrag: 81000.47,
    ikvOpsteller: 'Rabobank', ikvDatum: '2026-10-19', ikvGeldigTot: '2026-11-30' });
  const r = bereken(d);
  assert.equal(r.geldigTot, '2026-11-30');
  assert.equal(r.vastgesteld, 81000.47);
  assert.match(hoofduitkomst(r).tekst, /81\.000,47/);
  const [regel] = vergelijkKaders(d, ['RABO']);
  assert.equal(analyseBedragVoorDossier(d, regel), '€ 91.050 · Indicatie volgens toetskader');
  assert.equal(regel.beleid.bedrag, 81000.47);
  d.datumBindendAanbod = '2026-12-01';
  const verlopen = bereken(d);
  assert.equal(verlopen.beleid.bewijs, null);
  assert.equal(verlopen.beleid.bedrag, null);
  assert.match(verlopen.beleid.bewijsDatumFout.tekst, /bindend aanbod/);
  d.datumBindendAanbod = '2026-10-18';
  assert.equal(bereken(d).beleid.bewijsDatumFout.veld, 'datumBindendAanbod');
  delete d.datumBindendAanbod;
  assert.equal(bereken(d).beleid.bewijs.peildatum, d.berekeningsdatum);
});

test('Geen NHG-referentie als alle perioden buiten het inkomen vallen, ook bij een nultotaal', () => {
  const j = { actief: true, meegeteld: false, heeftResultaatinvoer: true };
  const n = { T: [2025], toetsinkomen: 0, ondernemingen: [{ soort: 'IB', jaren: { 2025: j } }] };
  assert.equal(nhgInkomenBeschikbaar(n), false);
  j.meegeteld = true;
  assert.equal(nhgInkomenBeschikbaar(n), true);
  n.T = [];
  assert.equal(nhgInkomenBeschikbaar(n), false);
});

test('De rapportconclusie en notities volgen de afwijzing voor een uitgesloten Attens-sector', () => {
  const d = beleidsvoorbeeldVoor('ATTENS');
  d.beleidsinvoer.ATTENS.sector = 'uitgesloten';
  const r = bereken(d);
  assert.equal(r.bron, 'geen');
  const rapport = renderRapport(d, r, 'volledig');
  const notities = dossierNotitiesTekst(d, r);
  assert.match(notities, /Buiten het kader\. Voorwaarden niet akkoord/);
  assert.match(rapport, /Buiten het kader\. Voorwaarden niet akkoord/);
});
