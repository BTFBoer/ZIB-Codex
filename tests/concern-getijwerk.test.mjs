import test from 'node:test';
import assert from 'node:assert/strict';
import { concernRecords } from '../public/js/data/demo-concern.js';
import { demoRecords } from '../public/js/data/demo.js';
import { bereken, vergelijkKaders } from '../public/js/engine/index.js';
import { balansTotalen, vwTotalen, totalenJaar } from '../public/js/engine/financieel.js';
import { splitsBoekjaar, controleerSplitsing } from '../public/js/engine/boekjaarsplitsing.js';
import { maakBziCsv } from '../public/js/views/bziinvoer.js';
import { exportModel } from '../scripts/voorbeelden/bouw.mjs';
import { documentenLijst, htmlVoor } from '../scripts/voorbeelden/pdf.mjs';
import { maakOverzicht } from '../scripts/voorbeelden/pdf-overzicht.mjs';
import { rekenAlles } from '../scripts/voorbeelden/voorbeelden.mjs';

const [bron] = rekenAlles({ concern: true });
const model = exportModel([bron]);
const [d] = concernRecords();
const r = bereken(d);
const stukken = documentenLijst(model);
const bedrijf = (suffix) => d.ondernemingen.find((o) => o.id === 'ond_weide_' + suffix);

test('De privéaangifte voor Licenties volgt kalenderjaren tijdens het verlengde eerste boekjaar', () => {
  const bv = bedrijf('licenties');
  assert.equal(bv.jaren[2024], undefined);
  for (const [jaar, dividend] of [[2024, 0], [2025, 0], [2026, 6000]]) {
    assert.deepEqual(d.ib[jaar].perOnd[bv.id], { loon: 0, dividend });
  }
});

test('Het concern bevat alle afzonderlijke bedrijf-jaarperioden en leidt de totalen uit de detailposten af', () => {
  assert.deepEqual(d, JSON.parse(JSON.stringify(bron.dossier)));
  assert.equal(demoRecords().filter((o) => o.id === d.id || o.nummer === d.nummer).length, 1);
  assert.equal(d.ondernemingen.length, 14);
  assert.deepEqual(bron.model.meldingen, []);
  assert.equal(vergelijkKaders(d).filter((k) => !k.fout).length, 20);
  let aantal = 0;
  for (const o of d.ondernemingen) {
    for (const [k, jaar] of Object.entries(o.jaren)) {
      const origineel = bron.model.ond.get(o.id).res[k];
      const afgeleid = totalenJaar(jaar);
      assert.equal(jaar.bzi, undefined, o.naam);
      assert.equal(jaar.geldstromen, undefined, o.naam);
      assert.deepEqual(afgeleid.bal, origineel.totalen.balans);
      assert.deepEqual(afgeleid.vw, origineel.totalen.vw);
      assert.equal(afgeleid.bal.VERSCHIL, 0);
      assert.equal(origineel.kasstroom.verschil, 0);
      assert.equal(origineel.kasstroom.beginLiquide + origineel.kasstroom.mutatie, origineel.kasstroom.eindLiquide);
      assert.deepEqual([afgeleid.aggBalans, afgeleid.aggVW], [false, false]);
      assert.equal(stukken.filter((s) => s.o.id === o.id && s.y === Number(k) && ['tussentijds', 'enkelvoudig'].includes(s.soort)).length, 1);
      aantal++;
    }
  }
  assert.equal(aantal, 63);
  assert.equal(stukken.filter((s) => s.soort === 'geconsolideerd').length, 4);
  for (const p of Object.values(bron.consolidaties[0].perioden)) {
    assert.ok(Object.values(p.controle).every((verschil) => verschil === 0));
    assert.equal(p.kasstroom.verschil, 0);
  }
  const overzicht = maakOverzicht(model, stukken)(new Map());
  for (const s of stukken) assert.ok(overzicht.includes(s.bestand), s.bestand);
});

test('Ontwerp sluit fiscaal aan op de voorganger en Licenties heeft één eerste verslagperiode van achttien maanden', () => {
  const ez = bedrijf('ontwerp_ez');
  const bv = bedrijf('ontwerp_bv');
  assert.equal(ez.jaren[2024].tot, ez.einddatum);
  assert.equal(bv.jaren[2024].van, bv.voortzetting.datum);
  assert.equal(bv.voortzetting.voorgangerId, ez.id);
  assert.equal(bv.startdatum, '2024-10-01');
  assert.equal(bv.jaren[2024].vw.overigeKosten, d.ib[2024].row);
  assert.equal(d.ib[2024].perOnd[bv.id].voorbeloning, 9000);
  assert.equal(d.ib[2024].perOnd[bv.id].loon, 5400);
  assert.equal(d.ib[2024].row, 9000);
  const laatste = bron.model.ond.get(ez.id).res[2024];
  const eerste = bron.model.ond.get(bv.id).res[2024];
  assert.equal(eerste.ev.inbreng, laatste.ev.eind);
  assert.equal(eerste.beginBalans.balans.liquideMiddelen, laatste.balans.liquideMiddelen);
  const lic = bedrijf('licenties');
  assert.deepEqual(Object.keys(lic.jaren), ['2025', '2026']);
  assert.deepEqual([lic.jaren[2025].van, lic.jaren[2025].tot, lic.jaren[2025].vw.omzet], ['2024-07-01', '2025-12-31', 111600]);
  const lang = stukken.find((s) => s.o.id === lic.id && s.y === 2025);
  assert.match(htmlVoor(model, lang, new Map()), /langer dan twaalf maanden/);
  const overzicht2024 = stukken.find((s) => s.o.id === bedrijf('beheer').id && s.y === 2024);
  assert.ok(htmlVoor(model, overzicht2024, new Map()).includes(lic.naam));
});

test('De administratieve specificatie sluit per grootboekpost aan op het verlengde jaarstuk', () => {
  const [bijlage, ...andere] = stukken.filter((s) => s.soort === 'periodespecificatie');
  assert.equal(andere.length, 0);
  const geheel = bedrijf('licenties').jaren[2025];
  const [eerste, tweede] = bijlage.specificatie.perioden;
  assert.deepEqual([eerste.van, eerste.tot, tweede.van, tweede.tot], [geheel.van, '2024-12-31', '2025-01-01', geheel.tot]);
  for (const [k, v] of Object.entries(geheel.vw)) {
    if (k === 'fte' || k === 'prognose') continue;
    assert.equal((eerste.vw[k] || 0) + (tweede.vw[k] || 0), v, k);
  }
  for (const [k, v] of Object.entries(geheel.balans)) assert.equal(tweede.balans[k] || 0, v, k);
  const html = htmlVoor(model, bijlage, new Map());
  for (const [p, resultaat, totaal] of [[eerste, 10060, 28120], [tweede, 28431, 58691]]) {
    assert.equal(vwTotalen(p.vw).NW, resultaat);
    assert.deepEqual([balansTotalen(p.balans).TA, balansTotalen(p.balans).TP], [totaal, totaal]);
    for (const bedrag of [...Object.values(p.balans), ...Object.values(p.vw), resultaat, totaal])
      assert.ok(html.includes(bedrag.toLocaleString('nl-NL')), bedrag);
  }
  assert.equal(tweede.balans.evWinstreserve - eerste.balans.evWinstreserve, vwTotalen(tweede.vw).NW);
  const kopie = structuredClone(bedrijf('licenties'));
  assert.equal(splitsBoekjaar(kopie, 2025), true);
  assert.ok(controleerSplitsing(kopie, 2025).length > 0);
  for (const deel of [eerste, tweede]) Object.assign(kopie.jaren[deel.tot.slice(0, 4)], deel);
  assert.deepEqual(controleerSplitsing(kopie, 2025), []);
  assert.deepEqual(kopie.bronboekjaren[2025], geheel);
});

test('De BZI-uitvoer van het concern gebruikt primaire jaarcijfers en het aandeel op het tijdstip van de uitkering', () => {
  const o = bedrijf('planning');
  const jaren = r.ondernemingen.find((x) => x.id === o.id).jaren;
  assert.deepEqual([jaren[2024].aandeel, jaren[2025].aandeel], [1, 0.4]);
  const csv = maakBziCsv(d, r);
  const regels = csv.trim().split(/\r?\n/);
  const jarenKolom = regels[0].split(';').slice(3).map((s) => Number(s.match(/\d{4}/)[0]));
  const waarden = (bedrijf, label) => {
    const regel = regels.find((s) => s.startsWith('"' + bedrijf.naam + ' (') && s.split(';')[2].startsWith('"' + label));
    assert.ok(regel, label);
    return Object.fromEntries(regel.split(';').slice(3).map((waarde, i) => [jarenKolom[i], Number(waarde)]));
  };
  const cu = waarden(o, 'Omzet');
  const dividend = waarden(o, 'Intern dividend');
  for (const jaar of [2024, 2025]) {
    assert.equal(cu[jaar], o.jaren[jaar].vw.omzet);
    assert.equal(dividend[jaar], Math.round(o.jaren[jaar].div.dividenduitkering * jaren[jaar].aandeel));
  }
  const montage = bedrijf('montage');
  assert.equal(waarden(montage, 'Management fee')[2025], montage.jaren[2025].div.managementFeeBetaald);
});
