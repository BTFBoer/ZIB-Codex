import test from 'node:test';
import assert from 'node:assert/strict';
import { iconRecords } from '../public/js/data/demo-icon.js';
import { demoRecords } from '../public/js/data/demo.js';
import { bereken, vergelijkDossierVoorKader, vergelijkKaders } from '../public/js/engine/index.js';
import { balansTotalen, totalenJaar } from '../public/js/engine/financieel.js';
import { KADER_VOLGORDE } from '../public/js/engine/kaders.js';
import { renderAnalyseTabel } from '../public/js/views/rekenwerkruimte.js';
import { documentOverzicht } from '../public/js/schema/documenten.js';
import { renderDossierDocumenten } from '../public/js/views/dossierdocumenten.js';
import { renderDocumenten } from '../public/js/views/paginas.js';
import { state } from '../public/js/state.js';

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
  assert.equal(icon.vw.bijzondereLasten, 164341);
});

test('De enkelvoudige verlies- en winstrekening van EMEA sluit voor beide jaren aan op het depot van 1 december', () => {
  const d = dossier();
  const emea = d.ondernemingen.find(o => o.id === 'ond_icon_emea');
  for (const [y, cijfers] of [
    [2024, [11011943, 3126907, 643631, 0, 479290, 284328]],
    [2025, [12155557, 3400373, 1327659, 1776, 1329435, 1001657]],
  ]) {
    const j = emea.jaren[y];
    const w = totalenJaar(j).vw;
    assert.deepEqual([w.OMZET, w.BRUTO, w.BEDRIJFSRESULTAAT, w.FIN, w.RVB, w.NW], cijfers);
    assert.equal(j.bzi, undefined, 'Herleid alle winstbedragen uit de W&V');
    assert.equal(j.vw.fte, undefined, 'De bron noemt een aantal personen');
  }
  const balans = balansTotalen(emea.jaren[2025].balans);
  assert.deepEqual([balans.TA, balans.VA, balans.KVV, balans.EV], [10052110, 6609248, 7797265, 2254845]);
  assert.equal(emea.jaren[2025].div.dividenduitkering, 0);
  assert.equal(emea.medewerkers, 24);
  assert.equal(d.datumAanvraag, '2026-11-27');
  assert.equal(d.berekeningsdatum, '2026-12-04');
  assert.match(d.historie.find(x => x.at.startsWith('2026-11-27')).actie, /peildatum 27 november/);
  assert.match(d.historie.find(x => x.at.startsWith('2026-12-04')).actie, /depot op 1 december/);
  for (const kader of KADER_VOLGORDE) {
    const r = bereken(vergelijkDossierVoorKader(d, kader));
    const winst = r.ondernemingen.find(o => o.id === emea.id).jaren[2024].winst;
    const terugtelling = ['NHG', 'ASN'].includes(kader) ? [] : [164341];
    assert.deepEqual(winst.pos.filter(x => x.type === 'incidenteleLast').map(x => x.bedrag), terugtelling, kader);
    assert.equal(winst.NWcor, 284328 + (terugtelling[0] || 0), kader);
  }
});

test('De jaarrekening 2025 is als depotstuk gekoppeld en opent in beide documentenoverzichten', () => {
  const [d, bron] = iconRecords();
  const r = bereken(d);
  const upload = { ...bron, id: 'doc_upload', naam: 'Bijlage.pdf', companiesHouse: undefined };
  const stukken = [bron, upload];
  const regel = documentOverzicht(d, r, stukken).rijen.find(x => x.sleutel === bron.regel);
  assert.deepEqual(regel.huidige.map(x => x.id).sort(), stukken.map(x => x.id).sort());
  assert.equal(regel.status, 'te_beoordelen');
  const records = state.records;
  state.records = new Map([d, ...stukken].map(x => [x.id, x]));
  try {
    for (const html of [renderDossierDocumenten(d, r, stukken), renderDocumenten()]) {
      assert.match(html, /href="https:\/\/find-and-update\.company-information\.service\.gov\.uk\/company\/SC441508\/filing-history\/MzU1ODgwMDI2NGFkaXF6a2N4\/document\?format=pdf&amp;download=0" target="_blank" rel="noopener noreferrer"/);
      assert.match(html, /data-actie="doc-download" data-id="doc_upload"/);
      assert.doesNotMatch(html, /data-actie="doc-download" data-id="doc_demo_icon_emea_2025"/);
    }
  } finally {
    state.records = records;
  }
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
  assert.match(tekst, /persoonlijke loonopgaven en IB-aangiften ontbreken/);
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
