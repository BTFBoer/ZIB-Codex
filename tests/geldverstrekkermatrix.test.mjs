import assert from 'node:assert/strict';
import test from 'node:test';
import { beleidsvoorbeeldVoor, demoRecords } from '../public/js/data/demo.js';
import { bereken, vergelijkDossierVoorKader, vergelijkKaders } from '../public/js/engine/index.js';
import { hoofduitkomst } from '../public/js/views/uitkomst.js';
import { renderAnalyseTabel } from '../public/js/views/rekenwerkruimte.js';
import { KADER_VOLGORDE } from '../public/js/engine/kaders.js';
import { geldExact } from '../public/js/views/uitkomst.js';

test('Alle beschikbare oefendossiers doorlopen iedere route en houden verplicht extern bewijs gescheiden van een referentie', () => {
  const dossiers = demoRecords().filter((d) => d.type === 'dossier');
  assert.ok(dossiers.some((d) => d.ondernemingen?.length >= 10));
  for (const d of dossiers) {
    const kaders = vergelijkKaders(d);
    assert.deepEqual(kaders.map((x) => x.id), KADER_VOLGORDE);
    for (const x of kaders) {
      const casus = `${d.nummer} · ${x.id}`;
      assert.equal(x.fout, undefined, casus);
      if (x.beleid && !x.beleid.bewijs && (x.beleid.methode === 'extern' || x.beleid.indicatieBron === 'nhg-referentie')) {
        assert.equal(x.beleid.bedrag, null, casus);
      }
      for (const bedrag of [x.vastgesteld, x.beleid?.indicatie, x.beleid?.bedrag, x.box1, x.box2]) {
        assert.ok(bedrag == null || Number.isFinite(bedrag), casus);
      }
    }
  }
});

// Onafhankelijke rekenstaat van het bestaande Jansen-oefendossier (2023–2025).
// IB: 90.200 / 103.050 / 95.500. Autobijtelling: 3.100 / 3.200 / 3.300.
// In de V&W van 2024 staat een incidentele bate van 6.000. Diversen 2025
// bevat 4.500 investeringsaftrek. Het halfjaarresultaat in 2026 is 46.820.
// De verwachte kolom wordt nergens met de productie-engine opgebouwd.
const nhg = (87_100 + 93_850 + 96_700) / 3;
const naBijtelling = (87_100 + 93_850 + 92_200) / 3;
const gewogenNhg = (87_100 + 2 * 93_850 + 3 * 96_700) / 6;
const jaarTempo = 2 * 46_820;
const laatsteIb = Math.min((90_200 + 103_050 + 95_500) / 3, 95_500);
const achmea = Math.min((87_100 + 99_850 + 92_200) / 3, 92_200);
const matrix = [
  // [kader, dossierbron, jaarinkomen of indicatie]. 'open' vereist extern bewijs.
  ['ABN', 'berekend', naBijtelling],
  ['ASN', 'berekend', (90_200 + 97_050 + 100_000) / 3],
  ['KNAB', 'berekend', Math.min(jaarTempo, Math.round((90_200 + 3 * 97_050 + 4 * 100_000) / 8))],
  ['NHG', 'berekend', nhg],
  ['OPT', 'berekend', (gewogenNhg + jaarTempo) / 2],
  ['ATTENS', 'indicatie', achmea],
  ['ING', 'indicatie', laatsteIb],
  ['SYNTRUS', 'indicatie', achmea],
  ['VENN', 'open', (87_100 + 2 * 93_850 + 3 * 92_200) / 6],
  ['ASR', 'open', nhg],
  ['BIJBOUWE', 'open', nhg],
  ['BUNQ', 'open', Math.round((90_200 + 2 * 103_050 + 3 * 95_500) / 6)],
  ['DYNAMIC', 'open', laatsteIb],
  ['LLOYDS', 'open', laatsteIb],
  ['MERIUS', 'open', nhg],
  ['MUNT', 'open', nhg],
  ['NN', 'open', laatsteIb],
  ['NIBC', 'open', Math.min(gewogenNhg, 1.2 * nhg)],
  ['RABO', 'open', naBijtelling],
  ['TULP', 'open', nhg],
];

function alleenBronbladen(d) {
  for (const o of d.ondernemingen) {
    for (const [jaar, j] of Object.entries(o.jaren || {})) {
      assert.deepEqual(Object.keys(j.bzi || {}), [], `${o.naam} ${jaar}: invoer uitsluitend uit bronbladen`);
    }
  }
}

test('Twintig kaders: broncijfers van Jansen leveren per IKV en in de inkomensanalyse dezelfde juiste uitkomst én bron', () => {
  const d = beleidsvoorbeeldVoor('ANALYSE');
  alleenBronbladen(d);
  const o = d.ondernemingen[0];
  assert.deepEqual([2023, 2024, 2025].map((y) => d.ib[y].perOnd[o.id].sfw), [90_200, 103_050, 95_500]);
  assert.deepEqual([2023, 2024, 2025].map((y) => d.ib[y].perOnd[o.id].bijtelling), [3_100, 3_200, 3_300]);
  assert.equal(o.jaren[2024].vw.bijzondereBaten, 6_000);
  assert.equal(o.jaren[2025].div.investeringsaftrek, 4_500);
  const analyse = bereken(d);
  assert.equal(analyse.vastgesteld, null);
  assert.equal(hoofduitkomst(analyse).soort, 'analyse');
  const vergelijking = new Map(vergelijkKaders(d).map((rij) => [rij.id, rij]));
  assert.deepEqual([...vergelijking.keys()].sort(), matrix.map(([k]) => k).sort());
  for (const [id, bron, bedrag] of matrix) {
    const ikv = bereken(vergelijkDossierVoorKader(d, id));
    const rij = vergelijking.get(id);
    assert.equal(rij.fout, undefined, id);
    assert.equal(ikv.kader, id);
    assert.equal(ikv.bron, bron, id);
    assert.equal(rij.bron, bron, id);
    assert.equal(hoofduitkomst(ikv).bedrag, bedrag, id);
    assert.equal(hoofduitkomst(ikv).soort, bron === 'berekend' ? 'berekend' : 'indicatie', id);
    assert.equal(rij.beleid ? rij.beleid.indicatie : rij.vastgesteld, bedrag, id);
    if (bron === 'open') {
      assert.equal(rij.beleid.methode, 'extern', id);
      assert.equal(rij.beleid.bedrag, null, id);
      assert.equal(rij.beleid.bewijs, false, id);
    }
  }
});

test('Venn toont het gewogen jaarinkomen doorgestreept bij een uitgesloten sector', () => {
  const d = beleidsvoorbeeldVoor('VENN');
  d.beleidsinvoer.VENN.sector = 'uitgesloten';
  const [rij] = vergelijkKaders(d, ['VENN']);
  assert.equal(rij.status, 'niet_akkoord');
  assert.equal(rij.berekendToetsinkomen, 91_900);
  assert.equal(rij.beleid.bedrag, null);
  assert.ok(renderAnalyseTabel(d, [rij]).includes(`<del>${geldExact(91_900)}</del>`));
});

test('NIBC toont het berekende standaardinkomen bij afgewezen ratio’s met het toepasselijke loonplafond', () => {
  const d = beleidsvoorbeeldVoor('NIBC');
  d.beleidsinvoer.NIBC.nibcMethode = 'standaard';
  for (const j of Object.values(d.ondernemingen[0].jaren)) {
    j.balans = { liquideMiddelen: 1000, evKapitaal: -1000, klCrediteuren: 2000 };
  }
  for (const [loondienst, verwacht] of [[{}, 92_550], [{ meenemen: true, urenPerWeek: 32, loonJaar: 80000 }, 24_000]]) {
    d.loondienst = loondienst;
    const [rij] = vergelijkKaders(d, ['NIBC']);
    assert.equal(rij.status, 'niet_akkoord');
    assert.equal(rij.berekendToetsinkomen, verwacht);
    assert.equal(rij.beleid.bedrag, null);
    assert.ok(renderAnalyseTabel(d, [rij]).includes(`<del>${geldExact(verwacht)}</del>`));
  }
});

test('NHG bijlage II, voorbeelden 1 en 2, via bronbedragen in het bestaande eenmanszaakdossier', () => {
  const d = vergelijkDossierVoorKader(beleidsvoorbeeldVoor('ANALYSE'), 'NHG');
  d.berekeningsdatum = '2026-07-15';
  const o = d.ondernemingen[0];
  for (const [jaar, winst] of [[2023, 43_000], [2024, 45_000], [2025, 50_000]]) {
    o.jaren[jaar] = { status: 'definitief', balans: { liquideMiddelen: 10_000, evKapitaal: 10_000 }, vw: { omzet: winst }, div: {} };
    d.ib[jaar].perOnd[o.id] = { sfw: winst, bijtelling: 0 };
  }
  for (const [halfjaar, inkomen] of [[30_000, 46_000], [20_000, 40_000]]) {
    o.jaren[2026] = { status: 'tussentijds', van: '2026-01-01', tot: '2026-06-30',
      balans: { liquideMiddelen: 10_000, evKapitaal: 10_000 }, vw: { omzet: halfjaar }, div: {} };
    d.ib[2026] = { perOnd: { [o.id]: { sfw: halfjaar, bijtelling: 0 } } };
    alleenBronbladen(d);
    const r = bereken(d);
    assert.equal(r.inkomen.basis, 46_000);
    assert.equal(r.inkomen.controleExtr, 2 * halfjaar);
    assert.equal(hoofduitkomst(r).bedrag, inkomen);
  }
});

test('Nulverklaringen onderscheiden de maandlast bij een ongedekt verlies van het afgegeven inkomen', () => {
  const dossiers = demoRecords();
  const bakker = dossiers.find((d) => d.id === 'dos_demo_bakker');
  const wolters = dossiers.find((d) => d.id === 'dos_demo_praktijk_nul');
  // Referentiegeval uit de nulverklaring: 1.000 omzet − 6.000 kosten,
  // geen dekking in box 3. De correctie is 5.000 / 12, afgerond op 417.
  bakker.ondernemingen[0].jaren[2025].vw = { omzet: 1_000, overigeKosten: 6_000 };
  bakker.ib[2025].box3 = 0;
  for (const [d, aantal, maandlast] of [[bakker, 1, 417], [wolters, 2, 0]]) {
    alleenBronbladen(d);
    for (const [id] of matrix) {
      const r = bereken({ ...vergelijkDossierVoorKader(d, id), soort: 'NUL' });
      assert.equal(r.kader, id);
      assert.equal(r.bron, 'nul', id);
      assert.equal(hoofduitkomst(r).soort, 'nul', id);
      assert.equal(r.vastgesteld, 0, id);
      assert.equal(r.nul.maandlastCorrectie, ['ASN', 'ABN'].includes(id) ? 0 : maandlast, id);
      assert.equal(r.nul.perOnderneming.length, aantal, id);
    }
  }
});

test('Een onverdeeld bronboekjaar houdt de afgifte open en toont de berekende toetsbedragen in de analyse', () => {
  const d = demoRecords().find((dossier) => dossier.id === 'dos_demo_bijzonder_getijwerk');
  alleenBronbladen(d);
  assert.equal(d.ondernemingen.length, 14);
  const lic = d.ondernemingen.find((o) => o.id === 'ond_weide_licenties');
  if (lic.bronboekjaren?.[2025]) {
    lic.jaren[2025] = structuredClone(lic.bronboekjaren[2025]);
    delete lic.jaren[2024];
    delete lic.bronboekjaren[2025];
  }
  assert.equal(lic.jaren[2025].van, '2024-07-01');
  assert.equal(lic.jaren[2025].tot, '2025-12-31');
  const vergelijking = vergelijkKaders({ ...d, soort: 'ANALYSE' });
  assert.equal(vergelijking.length, matrix.length);
  for (const rij of vergelijking) {
    const ikv = bereken(vergelijkDossierVoorKader(d, rij.id));
    assert.ok(ikv.bronpunten.some((p) => p.ondId === lic.id && p.jaar === 2025), rij.id);
    assert.equal(hoofduitkomst(ikv).bedrag, null, rij.id);
    assert.equal(hoofduitkomst(ikv).soort, 'open', rij.id);
    assert.equal(rij.broncontroleOpen, true, rij.id);
    const html = renderAnalyseTabel(d, [rij]);
    if (Number.isFinite(rij.berekendToetsinkomen)) {
      const getal = geldExact(rij.berekendToetsinkomen);
      const bedrag = rij.status === 'niet_akkoord' ? `<del>${getal}</del>` : getal;
      assert.ok(html.includes(`<strong>${bedrag}</strong>`), rij.id);
    } else {
      assert.doesNotMatch(html, /<strong>(?:<del>)?€/, rij.id);
    }
  }
  const bedragVan = (id) => vergelijking.find((x) => x.id === id).berekendToetsinkomen;
  assert.equal(bedragVan('ASR'), 113400 + 45567, 'Eigen indicatie op NHG-grondslag');
  assert.equal(bedragVan('ABN'), 152234, 'Woonbeleid na de toetsing, vóór de beslissing over afgifte');
});
