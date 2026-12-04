import test from 'node:test';
import assert from 'node:assert/strict';
import { bereken, vergelijkDossierVoorKader } from '../public/js/engine/index.js';
import { beleidsvoorbeeldVoor } from '../public/js/data/demo.js';
import { renderDossier, renderAnalyseKaderKeuzes, TABS } from '../public/js/views/dossier.js';
import { aandelenverloop } from '../public/js/views/panelen.js';
import { renderRekenkeuzes } from '../public/js/views/rekenkeuzes.js';

test('De handmatige box 3-verdeling blijft bereikbaar na een andere keuze en een toekomstige IB-stand is geblokkeerd', () => {
  const d = vergelijkDossierVoorKader(beleidsvoorbeeldVoor('ANALYSE'), 'NHG');
  d.berekeningsdatum = '2026-09-01';
  d.ondernemingen[0].jaren[2025].div.box3Ingezet = 2000;
  d.ib[2025].box3 = 8000;
  d.ib[2026] = { ...d.ib[2026], box3: 15000 };
  for (const [instelling, selectie] of [[undefined, 'bestaand'], [false, 'false'], [true, 'true']]) {
    d.instellingen.box3Inzetten = instelling;
    const html = renderRekenkeuzes(d, bereken(d), true);
    const veld = html.match(/<select[^>]+data-reken-box3[^>]*>(.*?)<\/select>/s)[1];
    assert.match(veld, /value="bestaand"/);
    assert.ok(veld.includes(`value="${selectie}" selected`));
    assert.match(html, /max="8000"[^>]+data-bind="instellingen.box3Maximum.2025"/);
    assert.match(html, /max="0"[^>]+data-bind="instellingen.box3Maximum.2026"[^>]+ disabled/);
    assert.match(html, /Peildatum nog niet bereikt/);
  }
});

test('De dochter kan het herleidbare verlies en een nihilresultaat vastleggen zonder een eigen overdrachtsdatum', () => {
  const o = { id: 'dochter', naam: 'Dochter', parentId: 'holding', rechtsvorm: 'BV', jaren: { 2025: {
    aandelenwijziging: { winstVoor: -22_500, winstNa: 0, winstBron: 'Halfjaarrekening p. 6 & 7' },
  } } };
  for (const [kader, bzi] of [['OPT', false], ['ABN', true]]) {
    const paneel = aandelenverloop({ kader, ondernemingen: [o] }, o, [2025], { bzi });
    assert.ok(paneel.includes('<details class="paneel aandeelverloop" open>'));
    for (const [k, waarde] of [['winstVoor', '-22.500'], ['winstNa', '0'], ['winstBron', 'Halfjaarrekening p. 6 &amp; 7'], ['datum', ''], ['voorPct', '']]) {
      const input = paneel.match(new RegExp(`<input[^>]*data-bind="ond:dochter\\.jaren\\.2025\\.aandelenwijziging\\.${k}"[^>]*>`))[0];
      assert.ok(input.includes(`value="${waarde}"`), k);
      assert.ok(input.includes('aria-label='), k);
    }
    assert.ok(paneel.includes(bzi ? 'gekozen groepsbron' : 'exclusief deelnemingsresultaat'));
  }
});

test('Berekening en Fiattering delen de uitkomstentabel, en de controles staan bij Fiattering', () => {
  const d = beleidsvoorbeeldVoor('VENN');
  const r = bereken(d);
  const start = renderDossier(d, 'berekening', '', r);
  assert.match(start, /Algemene rekenkeuzes[\s\S]*data-actie="dossier-berekenen"/);
  assert.doesNotMatch(start, /data-uitkomstentabel/);
  const berekening = renderDossier(d, 'berekening', '', r, { berekend: true });
  const fiat = renderDossier(d, 'fiat', '', r);
  assert.ok(berekening.includes('data-uitkomstentabel'));
  assert.match(berekening, /Algemene rekenkeuzes[\s\S]*>Inkomen<\/h2>[\s\S]*Ratio’s en voorwaarden/);
  assert.ok(fiat.includes(berekening.match(/<table[^>]+data-uitkomstentabel\b[^>]*>[\s\S]*?<\/table>/)[0]));
  assert.doesNotMatch(berekening, /id="fiat-controles"|id="reken-invoer"|Overige aandachtspunten/);
  assert.match(fiat, /id="fiat-controles"/);
  assert.match(fiat, /id="reken-invoer"/);
  assert.doesNotMatch(renderDossier(d, 'notities', '', r), /Maatschappijspecifieke controles/);
  const a = d.ondernemingen[0];
  assert.ok(berekening.includes(`#/dossier/${d.id}/berekening/${a.id}`));
  assert.match(renderDossier(d, 'berekening', a.id, r), /Alle uitkomsten.*Inkomen, ratio’s en voorwaarden.*Rekenstappen/s);
});

test('Elke dossiertab heeft een opslagactie in ViiZ en BZI', () => {
  const dossier = beleidsvoorbeeldVoor('VENN');
  for (const [tab] of TABS) assert.match(renderDossier(dossier, tab, '', bereken(dossier)), /data-actie="dossier-opslaan"/, tab);
  const d = { ...dossier, kader: 'ABN', weergave: 'bzi' };
  for (const tab of ['algemeen', 'bedrijven', 'bedrijf', 'verplichtingen', 'samenvatting', 'berekening', 'fiat']) {
    assert.match(renderDossier(d, tab, '', bereken(d)), /data-actie="dossier-opslaan"/, tab);
  }
});

test('Fiattering toont open onderbouwing bij de onderneming zonder bronbeoordeling te registreren', () => {
  const d = beleidsvoorbeeldVoor('VENN');
  const id = d.ondernemingen[0].id;
  d.notities = { openOnderbouwingDossier: 'Nog nodig op dossierniveau', openOnderbouwingPerOnderneming: { [id]: 'Originele stukken ontbreken' } };
  const r = bereken(d);
  const html = renderDossier(d, 'fiat', '', r);
  assert.ok(html.includes(`data-bind="notities.openOnderbouwingPerOnderneming.${id}"`));
  assert.match(html, /Nog nodig op dossierniveau/);
  assert.match(html, /Originele stukken ontbreken/);
  assert.doesNotMatch(renderDossier(d, 'berekening', '', r, { berekend: true }), /Originele stukken ontbreken/);
  assert.equal(d.notities.bronverschilOnderbouwing, undefined);
});

test('Rekenkeuzes bij Inkomensanalyse gelden uitsluitend voor het betreffende kader', () => {
  const d = beleidsvoorbeeldVoor('VENN');
  d.soort = 'ANALYSE';
  d.instellingen = { controlejaar: true, abnDividend: { uitgekeerd: true }, analyseKaders: { ABN: { abnVaststelling: 'verticaal', abnDividend: { uitgekeerd: false } } } };
  assert.match(renderAnalyseKaderKeuzes(d, 'ABN'), /data-bind="instellingen\.analyseKaders\.ABN\.abnVaststelling"/);
  assert.equal(vergelijkDossierVoorKader(d, 'ABN').instellingen.abnVaststelling, 'verticaal');
  assert.equal(vergelijkDossierVoorKader(d, 'ABN').instellingen.abnDividend.uitgekeerd, false);
  assert.equal(vergelijkDossierVoorKader(d, 'NHG').instellingen.abnDividend.uitgekeerd, true);
  assert.equal(vergelijkDossierVoorKader({ ...d, soort: 'IKV' }, 'ABN').instellingen.abnVaststelling, undefined);
});

test('De bedrijfskeuze behoudt de broncontext en houdt persoonlijke IB-cijfers bereikbaar', () => {
  const d = beleidsvoorbeeldVoor('VENN');
  d.ondernemingen = Array.from({ length: 12 }, (_, i) => ({
    ...structuredClone(d.ondernemingen[0]), id: `onderneming-${i + 1}`, naam: `Bedrijf ${i + 1}`,
  }));
  const r = bereken(d);
  const gekozen = d.ondernemingen[9];
  for (const tab of ['invoer', 'balans', 'vw', 'diversen', 'klant', 'ib']) {
    const pagina = renderDossier(d, tab, gekozen.id, r);
    assert.ok(pagina.includes(`value="#/dossier/${d.id}/${tab}/${gekozen.id}" selected>Bedrijf 10</option>`), tab);
    assert.ok(pagina.includes(`href="#/dossier/${d.id}/ib/${gekozen.id}"`), tab);
    assert.ok(pagina.includes('10 van 12'), tab);
  }
  const ib = renderDossier(d, 'ib', gekozen.id, r);
  assert.ok(ib.includes(`.perOnd.${gekozen.id}.`));
  assert.ok(!ib.includes(`.perOnd.${d.ondernemingen[0].id}.`));
  assert.ok(ib.includes(`data-bind="ib.${r.T[0]}.row"`));
  const alle = renderDossier(d, 'ib', '', r);
  for (const o of d.ondernemingen) assert.ok(alle.includes(`.perOnd.${o.id}.`));
});

test('Een afwijkende definitieve boekjaarperiode kan rechtstreeks in balans en V&W worden gewijzigd', () => {
  const d = beleidsvoorbeeldVoor('VENN');
  const o = d.ondernemingen[0];
  const jaar = bereken(d).T[2];
  Object.assign(o.jaren[jaar], { status: 'definitief', van: `${jaar - 1}-11-01`, tot: `${jaar}-12-31` });
  const r = bereken(d);
  for (const tab of ['balans', 'vw']) {
    const html = renderDossier(d, tab, o.id, r);
    assert.ok(html.includes(`<details class="jaarperiode" open>`));
    assert.ok(html.includes(`aria-label="Boekjaarperiode ${jaar}"`));
    assert.ok(html.includes(`value="${jaar - 1}-11-01" data-bind="ond:${o.id}.jaren.${jaar}.van"`));
    assert.ok(html.includes(`aria-label="Status cijfers ${jaar}"`));
  }
});
