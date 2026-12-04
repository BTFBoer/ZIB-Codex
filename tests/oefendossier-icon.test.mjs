import test from 'node:test';
import assert from 'node:assert/strict';
import { iconRecords } from '../public/js/data/demo-icon.js';
import { demoRecords } from '../public/js/data/demo.js';
import { bereken, vergelijkKaders } from '../public/js/engine/index.js';
import { balansTotalen, totalenJaar } from '../public/js/engine/financieel.js';
import { KADER_VOLGORDE } from '../public/js/engine/kaders.js';
import { renderAnalyseTabel } from '../public/js/views/rekenwerkruimte.js';

const dossier = () => structuredClone(iconRecords()[0]);

test('Oefendossier I. Con staat bij de oefendossiers met een uniek id en nummer', () => {
  const alle = demoRecords();
  const d = alle.find((r) => r.id === 'dos_demo_icon');
  assert.ok(d, 'dossier aanwezig');
  assert.equal(d.nummer, 'ZIB-2026-0156');
  assert.equal(d.soort, 'ANALYSE');
  assert.equal(d.groepsvoorbeeld, true);
  assert.equal(alle.filter((r) => r.nummer === d.nummer).length, 1);
  assert.equal(new Set(alle.map((r) => r.id)).size, alle.length);
  assert.equal(d.ondernemingen.length, 10);
});

test('Alle balansen sluiten en de bedragen komen één op één uit de jaarrekeningen', () => {
  for (const o of dossier().ondernemingen) {
    for (const [jaar, j] of Object.entries(o.jaren)) {
      assert.equal(balansTotalen(j.balans).VERSCHIL, 0, `${o.naam} ${jaar}`);
      const t = totalenJaar(j);
      if (j.bzi) assert.equal(t.vw.NW, j.bzi.nettowinst, `${o.naam} ${jaar}: nettowinst als totaalpost`);
    }
  }
  const per = Object.fromEntries(dossier().ondernemingen.map((o) => [o.id, o]));
  const protec = per.ond_protec_holdings.jaren[2025];
  const icon = per.ond_icon_emea.jaren[2024];
  assert.equal(totalenJaar(protec).vw.NW, 5513959);
  assert.equal(protec.div.dividenduitkering, 350000);
  assert.equal(icon.balans.klGroep, 6304962);
  assert.equal(icon.balans.evWinstreserve, 853188);
  assert.equal(icon.bzi.nettowinst, 284328);
  assert.equal(icon.winstCorrecties[0].bedrag, 164340);
  assert.equal(per.ond_icon_emea.jaren[2025], undefined);
});

test('Geconsolideerde dochters en slapende vennootschappen tellen niet apart mee', () => {
  const d = dossier();
  const per = Object.fromEntries(d.ondernemingen.map((o) => [o.id, o]));
  assert.equal(per.ond_idf.geconsolideerd, true);
  assert.equal(per.ond_protec.geconsolideerd, true);
  assert.equal(per.ond_ramboard.meenemen, false);
  assert.equal(per.ond_fendwrap.meenemen, false);
  assert.equal(per.ond_protec_holdings.parentId, 'ond_protec_groep');
  assert.equal(per.ond_protec.parentId, 'ond_protec_holdings');
});

test('De inkomensanalyse rekent voor alle twintig geldverstrekkers en de notities verklaren de uitkomst', () => {
  const d = dossier();
  const r = bereken(d);
  assert.equal(r.soort, 'ANALYSE');
  assert.deepEqual(r.T, [2023, 2024, 2025]);
  const v = vergelijkKaders(d);
  assert.equal(v.length, KADER_VOLGORDE.length);
  for (const x of v) assert.ok(Number.isFinite(x.toetsinkomen ?? 0), x.kort);
  const tekst = d.notities.algemeen;
  assert.match(tekst, /^Oefendossier:/);
  assert.match(tekst, /Companies House/);
  assert.match(tekst, /één op één over als eurobedragen/);
  assert.match(tekst, /€ 37,8 mln/);
  assert.match(d.notities.financieelOnderneming.ond_protec_holdings, /2025 € 5.513.959/);
  assert.match(tekst, /Waar let je op\?/);
  if (v.every((x) => !x.toetsinkomen)) assert.match(tekst, /alle twintig geldverstrekkers uit op € 0/);
});

test('De oefenaanvraag bevat uitsluitend voorbeeldgegevens en vaste demo-identificaties', () => {
  const d = dossier();
  assert.deepEqual(d.aanvrager, {
    voorletters: 'I.', tussenvoegsel: '', achternaam: 'Con', geslacht: 'M',
    geboorteplaats: 'Voorbeeldstad', straat: 'Voorbeeldstraat', huisnummer: '1', postcode: '1000 AA', woonplaats: 'Amsterdam',
  });
  assert.equal(d.behandelaar, 'A. de Groot');
  assert.deepEqual(d.documentregels.map((regel) => regel.id), ['regel_demo_icon_jaarrekening_2022']);
});

test('De inkomensanalyse onderscheidt een berekende nul van ontbrekend persoonlijk inkomen bij buitenlandse vennootschappen', () => {
  const html = renderAnalyseTabel(dossier());
  assert.doesNotMatch(html, /Vul de jaarcijfers in|Geen cijfers/);
  assert.doesNotMatch(html, /Bewijsstuk nodig/);
  assert.match(html, /<strong>Invoer aanvullen<\/strong>/);
  assert.doesNotMatch(html, /<del>€.0<\/del>/, 'Geen persoonlijk inkomen ingevuld bij de buitenlandse vennootschappen');
  assert.doesNotMatch(html, /<strong>Nog te bepalen<\/strong>/);
  assert.doesNotMatch(html, /<strong>€.0<\/strong><small>Indicatie · inkomensverklaring vereist/);
  const nul = renderAnalyseTabel(dossier(), [{ id: 'TEST', kort: 'Brongetal', status: 'akkoord', rekenuitkomst: { bedrag: 0, box1: 0, box2: 0 }, beleid: { bewijs: true, bedrag: 12345 } }]);
  assert.match(nul, /<strong>€.0<\/strong><small>Indicatie volgens toetskader/);
  const leeg = { id: 'x', type: 'dossier', soort: 'ANALYSE', kader: 'NHG', ondernemingen: [{ id: 'o1', naam: 'Leeg', rechtsvorm: 'BV', jaren: {} }], instellingen: {}, ib: {} };
  const legeRegel = vergelijkKaders(leeg).find((x) => x.id === 'NHG');
  assert.equal(legeRegel.rekenuitkomst.bedrag, null);
  assert.match(renderAnalyseTabel(leeg, [legeRegel]), /Fiscaal DGA-loon · [\d, ]+/);
});
