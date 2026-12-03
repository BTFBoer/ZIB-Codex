// Tests voor de bijzondere groepsvoorbeelden ZIB-2026-0150 t/m 0155: het rekenmodel in scripts/voorbeelden/ en de
// dossiers die daaruit zijn gegenereerd in public/js/data/demo-bijzonder.js.
// Na een wijziging in het model opnieuw opbouwen met: node scripts/voorbeelden/bouw.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bereken, vergelijkKaders, vergelijkDossierVoorKader, KADER_VOLGORDE } from '../public/js/engine/index.js';
import { balansTotalen, vwTotalen } from '../public/js/engine/financieel.js';
import { hoofduitkomst } from '../public/js/views/uitkomst.js';
import { demoRecords, oefenRecords } from '../public/js/data/demo.js';
import { bijzondereRecords } from '../public/js/data/demo-bijzonder.js';
import { rekenAlles, euro } from '../scripts/voorbeelden/voorbeelden.mjs';
import { nvwWaarde, VASTE_KLASSEN } from '../scripts/voorbeelden/kern.mjs';
import { maakOverzicht } from '../scripts/voorbeelden/pdf-overzicht.mjs';
import { exportModel } from '../scripts/voorbeelden/bouw.mjs';

const json = (x) => JSON.parse(JSON.stringify(x));
const som = (lijst) => lijst.reduce((a, b) => a + (b || 0), 0);
const alles = rekenAlles();
const dossiers = bijzondereRecords();
const dossier = (sleutel) => dossiers.find((d) => d.id === `dos_demo_bijzonder_${sleutel}`);
const onderneming = (d, id) => d.ondernemingen.find((o) => o.id === id);
const liquide = (b) => (b.liquideMiddelen || 0) - (b.klKrediet || 0);

/** Elke periode van elke onderneming in het rekenmodel, met de periode ervoor. */
function perioden() {
  const uit = [];
  for (const x of alles) {
    for (const c of x.model.ond.values()) {
      let vorige = null;
      for (const p of c.perioden) {
        const r = c.res[p.sleutel];
        uit.push({ x, c, p, k: p.sleutel, r, vorige, t: `${x.v.sleutel} ${c.id} ${p.sleutel}` });
        vorige = r;
      }
    }
  }
  return uit;
}
const PERIODEN = perioden();

test('De leeswijzer koppelt de zes oefendossiers aan hun eigen uitkomst, kadervergelijking en jaarstukken', () => {
  const model = exportModel(alles);
  const { voorbeelden } = model;
  const documenten = voorbeelden.map((v) => ({ v, map: v.nummer, bestand: v.sleutel + '.pdf' }));
  const html = maakOverzicht(model, documenten)(null);
  const hoofdstukken = html.split(/@@S\d+@@/).slice(1);
  assert.equal(hoofdstukken.length, voorbeelden.length);
  for (const [i, hoofdstuk] of hoofdstukken.entries()) {
    assert.ok(hoofdstuk.includes(hoofduitkomst(alles[i].zib).tekst));
    assert.ok(hoofdstuk.includes(documenten[i].bestand));
    assert.equal((hoofdstuk.match(/<h1>Vergelijking per toetskader<\/h1>[\s\S]*?<\/table>/)?.[0].match(/<tr class=/g) || []).length, KADER_VOLGORDE.length);
  }
  assert.throws(() => maakOverzicht({ ...model, berekeningsdatum: '2025-01-01' }, documenten), /Bouw model.json opnieuw/);
  assert.throws(() => maakOverzicht({ ...model, schema: { ...model.schema, balans: [] } }, documenten), /Bouw model.json opnieuw/);
});

test('De gecombineerde generator weigert gewijzigde jaarcijfers voordat hij documenten schrijft', (t) => {
  const map = mkdtempSync(path.join(tmpdir(), 'zib-pdf-model-'));
  t.after(() => rmSync(map, { recursive: true, force: true }));
  const modelPad = path.join(map, 'model.json');
  const model = exportModel(alles);
  const script = fileURLToPath(new URL('../scripts/voorbeelden/pdf.mjs', import.meta.url));
  const voerUit = (...vlaggen) => spawnSync(process.execPath, [script, '--model', modelPad, '--uit', path.join(map, 'uit'), '--html', ...vlaggen], { encoding: 'utf8' });
  const werkmap = path.join(map, 'pdf-werk');
  const balans = model.voorbeelden[0].ondernemingen[0].perioden[1].balans;
  assert.ok(Number.isFinite(balans.liquideMiddelen));
  balans.liquideMiddelen += 1;
  writeFileSync(modelPad, JSON.stringify(model));
  for (const vlaggen of [[], ['--alleen-overzicht']]) {
    const r = voerUit(...vlaggen);
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stderr, /Bouw model.json opnieuw/);
    assert.equal(existsSync(werkmap), false);
  }
  const zonder = voerUit('--geen-overzicht', '--voorbeeld', 'verkoop');
  assert.equal(zonder.status, 0, zonder.stderr);
  const overzichtPad = path.join(werkmap, 'html', 'Overzicht voorbeelddossiers.html');
  assert.equal(existsSync(overzichtPad), false);
  balans.liquideMiddelen -= 1;
  writeFileSync(modelPad, JSON.stringify(model));
  const alleen = voerUit('--alleen-overzicht');
  assert.equal(alleen.status, 0, alleen.stderr);
  assert.ok(existsSync(overzichtPad));
});

test('Bijzondere voorbeelden: demo-bijzonder.js komt ongewijzigd uit het rekenmodel (opnieuw opbouwen: node scripts/voorbeelden/bouw.mjs)', () => {
  assert.deepEqual(dossiers, json(alles.map((x) => x.dossier)));
});

test('Bijzondere voorbeelden: zes dossiers ZIB-2026-0150 t/m 0155 met de afgesproken gegevens', () => {
  assert.deepEqual(dossiers.map((d) => [d.id, d.nummer, d.kader]), [
    ['dos_demo_bijzonder_inbreng', 'ZIB-2026-0150', 'NHG'],
    ['dos_demo_bijzonder_prioriteit', 'ZIB-2026-0151', 'ABN'],
    ['dos_demo_bijzonder_verkoop', 'ZIB-2026-0152', 'ING'],
    ['dos_demo_bijzonder_fiscale-eenheid', 'ZIB-2026-0153', 'NN'],
    ['dos_demo_bijzonder_gebroken-boekjaar', 'ZIB-2026-0154', 'LLOYDS'],
    ['dos_demo_bijzonder_maatschap', 'ZIB-2026-0155', 'ASR'],
  ]);
  assert.equal(dossier('inbreng').metNhg, true);
  assert.equal(dossier('prioriteit').label, 'ABN AMRO');
  const kantoren = new Set(demoRecords().filter((r) => r.type === 'advieskantoor').map((r) => r.id));
  const oefen = new Set(oefenRecords().map((d) => d.id));
  for (const d of dossiers) {
    const t = d.nummer;
    assert.ok(oefen.has(d.id), `${t} staat bij de oefendossiers`);
    assert.equal(d.berekeningsdatum, '2026-11-16', t);
    assert.equal(d.demo, true, t);
    assert.equal(d.groepsvoorbeeld, true, t);
    assert.equal(d.status, 'beoordeling_1', t);
    assert.equal(d.behandelaar, 'A. de Groot', t);
    assert.ok(kantoren.has(d.advieskantoorId), `${t}: bestaand advieskantoor`);
    assert.equal(d.instellingen.laatsteToetsjaar, 2025, t);
    assert.match(d.notities.algemeen, /^Fictief voorbeeld:[\s\S]*\n\nStructuur\n[\s\S]+\n\nWaar let je op\?\n- /, t);
    // Toetsjaren 2023-2025, vergelijkend jaar 2022 en het controlejaar 2026 (tussentijds, of definitief bij een gebroken boekjaar).
    const jaren = [...new Set(d.ondernemingen.flatMap((o) => Object.keys(o.jaren)))].sort();
    assert.deepEqual(jaren, ['2022', '2023', '2024', '2025', '2026'], t);
    for (const o of d.ondernemingen) {
      assert.match(o.kvk, /^0000\d{4}$/, `${t} ${o.naam}: fictief KvK-nummer`);
      for (const [jaar, j] of Object.entries(o.jaren)) {
        assert.equal(j.status, jaar === '2026' && d.kader !== 'LLOYDS' ? 'tussentijds' : 'definitief', `${t} ${o.naam} ${jaar}`);
      }
      if (o.jaren[2026] && d.kader !== 'LLOYDS') assert.deepEqual([o.jaren[2026].van, o.jaren[2026].tot], ['2026-01-01', '2026-09-30'], `${t} ${o.naam}`);
    }
  }
});

test('Bijzondere voorbeelden: elke balans sluit (model, consolidaties en ZIB-dossiers, VERSCHIL 0)', () => {
  for (const { r, t } of PERIODEN) {
    assert.equal(balansTotalen(r.balans).VERSCHIL, 0, `${t}: eindbalans`);
    assert.equal(balansTotalen(r.beginBalans.balans).VERSCHIL, 0, `${t}: beginbalans`);
  }
  for (const x of alles) {
    for (const cons of x.consolidaties) {
      for (const [k, p] of Object.entries(cons.perioden)) {
        assert.equal(balansTotalen(p.balans).VERSCHIL, 0, `${x.v.sleutel} geconsolideerd ${cons.moeder} ${k}`);
        assert.equal(balansTotalen(p.beginBalans.balans).VERSCHIL, 0, `${x.v.sleutel} geconsolideerd ${cons.moeder} ${k}: beginbalans`);
      }
    }
  }
  for (const d of dossiers) {
    for (const o of d.ondernemingen) {
      for (const [jaar, j] of Object.entries(o.jaren)) {
        assert.equal(balansTotalen(j.balans).VERSCHIL, 0, `${d.nummer} ${o.naam} ${jaar}`);
        for (const [post, delen] of Object.entries(j.balansDetail || {})) assert.equal(som(Object.values(delen)), j.balans[post], `${d.nummer} ${o.naam} ${jaar}: onderverdeling ${post}`);
        for (const [post, delen] of Object.entries(j.vwDetail || {})) assert.equal(som(Object.values(delen)), j.vw[post], `${d.nummer} ${o.naam} ${jaar}: onderverdeling ${post}`);
      }
    }
  }
});

test('Bijzondere voorbeelden: eigen vermogen rolt door (begin + resultaat - dividend + kapitaalmutaties = eind)', () => {
  for (const { r, vorige, t } of PERIODEN) {
    const e = r.ev;
    assert.equal(e.begin + e.inbreng + e.resultaat - e.dividend + e.storting - e.priveOpnamen + e.priveStortingen, e.eind, `${t}: verloop`);
    assert.equal(e.eind, balansTotalen(r.balans).EV, `${t}: eindvermogen <> balans`);
    // Bij een inbreng (voorbeeld 1) is de beginbalans de balans direct na de inbreng.
    assert.equal(e.begin + e.inbreng, balansTotalen(r.beginBalans.balans).EV, `${t}: beginvermogen <> beginbalans`);
    assert.equal(e.resultaat, vwTotalen(r.vw).NW, `${t}: resultaat <> V&W`);
    if (vorige) assert.equal(e.begin, vorige.ev.eind, `${t}: beginvermogen <> eindvermogen vorige periode`);
  }
  // De ZIB-dossiers tonen hetzelfde eigen vermogen en resultaat als het model (geconsolideerde cijfers: zie de consolidatietest).
  for (const x of alles) {
    const d = x.dossier;
    for (const o of d.ondernemingen) {
      if (x.consolidaties.some((cons) => cons.moeder === o.id)) continue;
      const c = x.model.ond.get(o.id);
      for (const [jaar, j] of Object.entries(o.jaren)) {
        assert.equal(balansTotalen(j.balans).EV, c.res[jaar].ev.eind, `${d.nummer} ${o.naam} ${jaar}: eigen vermogen in ZIB`);
        assert.equal(vwTotalen(j.vw).NW, c.res[jaar].ev.resultaat, `${d.nummer} ${o.naam} ${jaar}: resultaat in ZIB`);
      }
    }
  }
});

test('Bijzondere voorbeelden: vaste activa, leningen en deelnemingen rollen door', () => {
  for (const { x, r, k, vorige, t } of PERIODEN) {
    for (const kl of VASTE_KLASSEN) {
      const m = r.mva[kl];
      if (!m) { assert.equal(r.balans[kl] || 0, 0, `${t}: ${kl} zonder verloop`); continue; }
      assert.equal(m.begin + m.investeringen - m.desinvesteringen - m.afschrijvingen, m.eind, `${t}: verloop ${kl}`);
      assert.equal(m.eind, r.balans[kl] || 0, `${t}: ${kl} <> balans`);
      if (vorige && !r.ev.inbreng) assert.equal(m.begin, vorige.mva[kl]?.eind || 0, `${t}: ${kl} begin <> eind vorige periode`);
    }
    for (const l of r.leningen) assert.equal(l.begin + l.opname - l.aflossing, l.eind, `${t}: verloop lening ${l.id}`);
    const extern = r.leningen.filter((l) => !l.intern);
    assert.equal(som(extern.map((l) => l.kortlopend)), r.balans.klAflossing || 0, `${t}: aflossingsverplichting <> klAflossing`);
    const balansLeningen = som(['llLeningen', 'llKrediet', 'llDGA', 'llAchtergesteld'].map((post) => r.balans[post])) + (r.balans.klAflossing || 0);
    assert.equal(som(extern.map((l) => l.eind)) + som(r.leningen.filter((l) => l.intern && l.key === 'llDGA').map((l) => l.eind)), balansLeningen, `${t}: leningen <> balans`);
    for (const dn of r.deelnemingen.filter((y) => y.waardering === 'nvw')) {
      const sub = x.model.ond.get(dn.id).res[k];
      assert.equal(dn.eind, nvwWaarde(dn.pctNu, sub.ev.eind, dn.negatief), `${t}: deelneming ${dn.id} tegen nettovermogenswaarde`);
      assert.equal(dn.begin - dn.verkocht + dn.resultaat - dn.dividend + dn.storting, dn.eind, `${t}: verloop deelneming ${dn.id}`);
    }
    assert.equal(som(r.deelnemingen.map((dn) => Math.max(0, dn.eind))), r.balans.fvaDeelnemingen || 0, `${t}: deelnemingen <> balans`);
  }
});

test('Bijzondere voorbeelden: het kasstroomoverzicht sluit op de mutatie liquide middelen', () => {
  const controleer = (ks, open, slot, t) => {
    for (const sectie of ['operationeel', 'investering', 'financiering']) {
      assert.equal(som(ks[sectie].regels.map((x) => x.bedrag)), ks[sectie].totaal, `${t}: kasstroom ${sectie} telt op`);
    }
    assert.equal(ks.beginLiquide, liquide(open), `${t}: beginstand liquide middelen`);
    assert.equal(ks.eindLiquide, liquide(slot), `${t}: eindstand liquide middelen`);
    assert.equal(ks.operationeel.totaal + ks.investering.totaal + ks.financiering.totaal, ks.eindLiquide - ks.beginLiquide, `${t}: mutatie liquide middelen`);
    assert.equal(ks.verschil, 0, `${t}: verschil`);
  };
  for (const { r, vorige, t } of PERIODEN) {
    controleer(r.kasstroom, r.beginBalans.balans, r.balans, t);
    if (vorige && !r.ev.inbreng) assert.equal(r.kasstroom.beginLiquide, vorige.kasstroom.eindLiquide, `${t}: beginstand <> eindstand vorige periode`);
  }
  for (const x of alles) {
    for (const cons of x.consolidaties) {
      for (const [k, p] of Object.entries(cons.perioden)) controleer(p.kasstroom, p.beginBalans.balans, p.balans, `${x.v.sleutel} geconsolideerd ${cons.moeder} ${k}`);
    }
  }
});

test('Bijzondere voorbeelden: posities en stromen binnen de groep zijn aan beide kanten gelijk', () => {
  for (const { x, c, k, r, t } of PERIODEN) {
    const ander = (id) => x.model.ond.get(id)?.res[k];
    for (const [id, rc] of Object.entries(r.icVerloop)) {
      assert.ok(ander(id), `${t}: rekening-courant met ${id} heeft een tegenpartij`);
      // Vordering bij de een is schuld bij de ander: samen nul (+ 0 maakt van -0 een gewone 0).
      assert.equal(rc.eind + (ander(id).icVerloop[c.id]?.eind || 0) + 0, 0, `${t}: rekening-courant met ${id}`);
      assert.equal(rc.mutaties + (ander(id).icVerloop[c.id]?.mutaties || 0) + 0, 0, `${t}: mutaties rekening-courant met ${id}`);
    }
    for (const [id, b] of Object.entries(r.geld.feeOntvangen)) assert.equal(b, ander(id).geld.feeBetaald[c.id], `${t}: management fee van ${id}`);
    for (const [id, b] of Object.entries(r.geld.huurOntvangen)) assert.equal(b, ander(id).geld.huurBetaald[c.id], `${t}: huur van ${id}`);
    for (const [id, b] of Object.entries(r.geld.dividendOntvangen)) assert.equal(b, ander(id).geld.dividendBetaaldIntern[c.id], `${t}: dividend van ${id}`);
    // Uitgekeerd dividend is volledig verdeeld over de aandeelhouders.
    const uitgekeerd = som(Object.values(r.geld.dividendBetaaldIntern)) + som(r.geld.dividendExtern.map((y) => y.bedrag));
    assert.equal(uitgekeerd, r.fr.dividendGedeclareerd, `${t}: dividend volledig verdeeld`);
  }
  for (const x of alles) {
    for (const l of x.model.icLeningen) {
      for (const k of Object.keys(x.model.ond.get(l.van).res)) {
        const a = x.model.ond.get(l.van).res[k]?.vorderingen.find((y) => y.id === l.id);
        const b = x.model.ond.get(l.naar).res[k]?.leningen.find((y) => y.id === l.id);
        if (a || b) assert.equal(a?.eind, b?.eind, `${x.v.sleutel} ${k}: lening ${l.id}`);
      }
    }
  }
  // In ZIB: de betaler geeft de fee en het dividend op, de ontvanger hetzelfde bedrag; ZIB meldt geen verschil.
  for (const d of dossiers) {
    for (const o of d.ondernemingen) {
      for (const [jaar, j] of Object.entries(o.jaren)) {
        if (!j.bzi || !o.parentId) continue;
        for (const ouder of [{ id: o.parentId, pct: j.aandeelPct ?? o.aandeelPct }, ...(o.extraParents || [])]) {
          const oj = onderneming(d, ouder.id)?.jaren[jaar];
          if (!oj) continue;
          if (ouder.id === o.parentId && j.bzi.managementFee) assert.equal(oj.geldstromen?.ontvangenFee?.[o.id], j.bzi.managementFee, `${d.nummer} ${jaar}: fee ${o.naam}`);
          if (j.bzi.internDividend) assert.equal(oj.geldstromen?.ontvangenDividend?.[o.id], Math.round((j.bzi.internDividend * ouder.pct) / 100), `${d.nummer} ${jaar}: dividend ${o.naam}`);
        }
      }
    }
    for (const gs of bereken(d).inkomen?.geldstromen || []) {
      for (const [jaar, y] of Object.entries(gs.perJaar || {})) assert.ok(!y.verschil, `${d.nummer} ${jaar}: geldstroom ${gs.soort} ${gs.vanNaam} sluit aan`);
    }
  }
});

test('Bijzondere voorbeelden: geconsolideerd eigen vermogen en resultaat zijn gelijk aan die van de holding (voorbeeld 2, 4 en 5)', () => {
  assert.deepEqual(alles.filter((x) => x.consolidaties.length).map((x) => [x.v.sleutel, x.consolidaties.map((c) => c.moeder)]), [
    ['prioriteit', ['ond_rv_groep']],
    ['fiscale-eenheid', ['ond_wb_holding']],
    ['gebroken-boekjaar', ['ond_zm_trading']],
  ]);
  for (const x of alles) {
    for (const cons of x.consolidaties) {
      const moeder = x.model.ond.get(cons.moeder);
      const rec = onderneming(x.dossier, cons.moeder);
      for (const [k, p] of Object.entries(cons.perioden)) {
        const t = `${x.v.sleutel} geconsolideerd ${cons.moeder} ${k}`;
        const eigen = moeder.res[k];
        assert.equal(balansTotalen(p.balans).EV, balansTotalen(eigen.balans).EV, `${t}: eigen vermogen`);
        assert.equal(vwTotalen(p.vw).NW, vwTotalen(eigen.vw).NW, `${t}: resultaat`);
        assert.ok(p.aandeelDerden.eind >= 0 && p.aandeelDerden.begin >= 0, `${t}: aandeel derden niet negatief`);
        for (const [naam, verschil] of Object.entries(p.controle)) assert.equal(verschil, 0, `${t}: ${naam}`);
        // In ZIB staat de holding met de geconsolideerde cijfers; het eigen vermogen is dat van de holding.
        assert.deepEqual(rec.jaren[k].balans, p.balans, `${t}: geconsolideerde balans in ZIB`);
        assert.equal(balansTotalen(rec.jaren[k].balans).EV, eigen.ev.eind, `${t}: eigen vermogen in ZIB`);
      }
      for (const id of cons.leden) assert.equal(onderneming(x.dossier, id).geconsolideerd, true, `${x.v.sleutel} ${id}: geconsolideerd`);
    }
  }
  // Voorbeeld 5: het aandeel derden in de Deense dochter (20%) is nul zodra haar vermogen negatief is.
  const vb5 = alles.find((x) => x.v.sleutel === 'gebroken-boekjaar');
  for (const [k, p] of Object.entries(vb5.consolidaties[0].perioden)) {
    if (vb5.model.ond.get('ond_zm_danmark').res[k].ev.eind < 0) assert.equal(p.aandeelDerden.eind, 0, `gebroken-boekjaar ${k}: aandeel derden`);
  }
});

test('Bijzondere voorbeelden: ids en nummers in demoRecords() zijn uniek', () => {
  const records = demoRecords();
  const dubbel = (lijst) => lijst.filter((x, i) => lijst.indexOf(x) !== i);
  assert.deepEqual(dubbel(records.map((r) => r.id)), [], 'dubbele ids');
  const ds = records.filter((r) => r.type === 'dossier');
  assert.deepEqual(dubbel(ds.map((d) => d.nummer)), [], 'dubbele dossiernummers');
  assert.deepEqual(dubbel(ds.map((d) => d.leningnummer).filter(Boolean)), [], 'dubbele leningnummers');
  for (const d of dossiers) assert.equal(records.filter((r) => r.id === d.id).length, 1, `${d.nummer} staat één keer in demoRecords()`);
  // Binnen de bijzondere voorbeelden: ondernemingen, KvK-nummers en organogramknopen zijn uniek.
  assert.deepEqual(dubbel(dossiers.flatMap((d) => d.ondernemingen.map((o) => o.id))), [], 'dubbele onderneming-ids');
  assert.deepEqual(dubbel(dossiers.flatMap((d) => d.ondernemingen.map((o) => o.kvk))), [], 'dubbele KvK-nummers');
  for (const d of dossiers) {
    const knopen = (d.organogram?.knopen || []).map((k) => k.id);
    assert.deepEqual(dubbel([...knopen, ...d.ondernemingen.map((o) => o.id)]), [], `${d.nummer}: dubbele knopen`);
    for (const l of d.organogram?.lijnen || []) {
      for (const eind of [l.van, l.naar]) assert.ok(knopen.includes(eind) || onderneming(d, eind), `${d.nummer}: lijn ${l.id} naar onbekende knoop ${eind}`);
    }
  }
});

test('Bijzondere voorbeelden: elk dossier rekent zonder fout voor alle 20 geldverstrekkers (bereken en vergelijkKaders)', () => {
  assert.equal(KADER_VOLGORDE.length, 20);
  for (const d of dossiers) {
    for (const id of KADER_VOLGORDE) {
      let r;
      assert.doesNotThrow(() => { r = bereken(vergelijkDossierVoorKader(d, id)); }, `${d.nummer} ${id}`);
      assert.equal(typeof r.status, 'string', `${d.nummer} ${id}: status`);
      assert.notEqual(hoofduitkomst(r).soort, 'leeg', `${d.nummer} ${id}: uitkomst`);
    }
    const kaders = vergelijkKaders(d);
    assert.deepEqual(kaders.map((k) => k.id), KADER_VOLGORDE, d.nummer);
    for (const k of kaders) assert.equal(k.fout, undefined, `${d.nummer} ${k.id}: ${k.fout}`);
  }
});

test('Bijzondere voorbeelden: de uitkomst bij de gekozen geldverstrekker past bij het verhaal en staat in "Waar let je op?"', () => {
  const verwacht = {
    inbreng: { status: 'attentie', soort: 'berekend' },
    prioriteit: { status: 'akkoord', soort: 'berekend' },
    verkoop: { status: 'attentie', soort: 'indicatie', label: 'Indicatie volgens beleid' },
    'fiscale-eenheid': { status: 'attentie', soort: 'indicatie', label: 'NHG-referentie · toetsinkomen nog open' },
    'gebroken-boekjaar': { status: 'attentie', soort: 'open', label: 'Inkomensverklaring of bankbeoordeling nodig' },
    maatschap: { status: 'attentie', soort: 'indicatie', label: 'Indicatie · inkomensverklaring vereist' },
  };
  for (const d of dossiers) {
    const sleutel = d.id.replace('dos_demo_bijzonder_', '');
    const r = bereken(d);
    const u = hoofduitkomst(r);
    assert.equal(r.status, verwacht[sleutel].status, `${d.nummer}: status`);
    assert.equal(u.soort, verwacht[sleutel].soort, `${d.nummer}: soort uitkomst`);
    if (verwacht[sleutel].label) assert.equal(u.label, verwacht[sleutel].label, `${d.nummer}: label`);
    const leerpunten = d.notities.algemeen.split('Waar let je op?')[1];
    if (sleutel === 'gebroken-boekjaar') {
      assert.equal(u.bedrag, null);
      assert.match(leerpunten, /ontbreekt die verklaring/);
      continue;
    }
    assert.ok(u.bedrag > 0, `${d.nummer}: berekend bedrag`);
    assert.ok(leerpunten.includes(euro(u.bedrag)), `${d.nummer}: "Waar let je op?" noemt de uitkomst ${euro(u.bedrag)}`);
  }
});

test('Bijzondere voorbeelden: elke structuur volgt het verhaal', () => {
  // 1. Inbreng: eenmanszaak tot 30 juni 2024, daarna werk-B.V. onder een nieuwe holding; activiteiten sinds 2015.
  const vb1 = dossier('inbreng');
  const ez = vb1.ondernemingen.find((o) => o.rechtsvorm === 'EZ');
  assert.equal(ez.actief, false);
  assert.deepEqual(Object.keys(ez.jaren), ['2022', '2023', '2024']);
  assert.equal(ez.jaren[2024].tot, '2024-06-30');
  const werkBV = vb1.ondernemingen.find((o) => o.startActiviteiten);
  assert.equal(werkBV.startdatum, '2024-07-01');
  assert.match(werkBV.startActiviteiten, /^2015-/);
  assert.equal(werkBV.jaren[2024].van, '2024-07-01');
  assert.ok(vb1.ib[2025].perOnd[werkBV.id].loon > 0, 'DGA-loon uit de werk-B.V.');
  // 2. Prioriteitsaandelen: 30% van de gewone aandelen met zeggenschap; twee familieholdings van elk 35%.
  const vb2 = dossier('prioriteit');
  const kaasgroep = onderneming(vb2, 'ond_rv_groep');
  assert.equal(kaasgroep.aandeelPct, 30);
  assert.equal(kaasgroep.zeggenschap, true);
  assert.deepEqual(vb2.organogram.lijnen.filter((l) => l.naar === 'ond_rv_groep').map((l) => l.pct), [35, 35]);
  assert.equal(vb2.ib[2025].perOnd.ond_rv_holding.loon > 0, true, 'de holding betaalt het DGA-loon');
  // 3. Verkoop: belang 100, 100, 40 en daarna een management fee van de werkmaatschappij aan de holding.
  const helioz = onderneming(dossier('verkoop'), 'ond_lvr_helioz');
  assert.deepEqual([2023, 2024, 2025, 2026].map((y) => helioz.jaren[y].aandeelPct), [100, 100, 40, 40]);
  assert.ok(helioz.jaren[2025].bzi.managementFee > 0);
  assert.equal(helioz.jaren[2025].div.dividenduitkering, 0, 'bankconvenant: geen dividend');
  // 4. Fiscale eenheid: drie 100%-dochters, geconsolideerd onder de holding; de vpb staat bij de leden.
  const vb4 = dossier('fiscale-eenheid');
  const dochters = vb4.ondernemingen.filter((o) => o.parentId === 'ond_wb_holding');
  assert.equal(dochters.length, 3);
  for (const o of dochters) assert.ok(o.aandeelPct === 100 && o.geconsolideerd, o.naam);
  // 5. Gebroken boekjaar: 1 juli t/m 30 juni, buitenlandse dochters met land en belastingplichtig.
  const vb5 = dossier('gebroken-boekjaar');
  for (const o of vb5.ondernemingen) assert.deepEqual([o.jaren[2025].van, o.jaren[2025].tot], ['2024-07-01', '2025-06-30'], o.naam);
  assert.deepEqual(vb5.ondernemingen.filter((o) => o.land !== 'NL').map((o) => [o.land, o.belastingplichtig, o.aandeelPct]), [['BE', 'BE', 100], ['DK', 'DK', 80]]);
  assert.ok(balansTotalen(onderneming(vb5, 'ond_zm_danmark').jaren[2025].balans).EV < 0, 'Deense dochter met negatief vermogen');
  // 6. Maatschap: medisch specialist, coöperatie als externe knoop, ODV, hypothecaire lening en rekening-courant DGA.
  const vb6 = dossier('maatschap');
  const praktijk = onderneming(vb6, 'ond_hs_praktijk');
  assert.equal(praktijk.beroepsgroep, 'medisch_juridisch');
  assert.ok(vb6.organogram.lijnen.some((l) => l.van === 'ond_hs_praktijk' && Math.abs(l.pct - 100 / 6) < 0.01));
  const b = praktijk.jaren[2025].balans;
  assert.ok(b.vzODV > 0 && b.fvaDGA > 0 && b.vordDGAKort > 17500, 'ODV, lening en rekening-courant DGA');
  assert.ok(praktijk.jaren[2025].balansDetail?.fvaDGA?.hyp > 0, 'lening aan de DGA is hypothecair');
});
