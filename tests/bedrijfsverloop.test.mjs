import test from 'node:test';
import assert from 'node:assert/strict';
import { belangen, bereken, vergelijkKaders } from '../public/js/engine/index.js';
import { rekenInvoerStatus } from '../public/js/engine/reken-invoer.js';
import { maakBziCsv } from '../public/js/views/bziinvoer.js';
import { conceptFinancieel } from '../public/js/views/rapport.js';
import { balansTotalen } from '../public/js/engine/financieel.js';

const T = [2023, 2024, 2025];
const boekjaar = (winst, extra = {}) => ({ status: 'definitief',
  balans: { mvaMachines: 100000, debiteuren: 100000, liquideMiddelen: 800000, evKapitaal: 1000, evWinstreserve: 799000,
    llLeningen: 150000, klCrediteuren: 50000 },
  vw: { omzet: winst + 150000, inkoopwaarde: 100000, lonen: 40000, afschrijvingMVA: 10000, vpb: 0 },
  div: { aflossingenLVV: 0 }, ...extra });
const bv = (id, extra = {}) => ({ id, naam: id, rechtsvorm: 'BV', startdatum: '2015-01-01', aandeelPct: 100,
  jaren: Object.fromEntries(T.map((y) => [y, boekjaar(100000)])), ...extra });
const dossier = (kader, ondernemingen) => ({ kader, soort: 'IKV', berekeningsdatum: '2026-06-01', ondernemingen,
  instellingen: { laatsteToetsjaar: 2025, controlejaar: false, box2Route: 'route2' },
  ib: Object.fromEntries(T.map((y) => [y, { perOnd: Object.fromEntries(ondernemingen.filter((o) => o.jaren[y]).map((o) =>
    [o.id, o.rechtsvorm === 'EZ' ? { sfw: 0, bijtelling: 0 } : { loon: 0, bijtelling: 0, dividend: 0 }])) }])) });

test('De zeggenschapsketen omvat ook 15 vennootschappen in omgekeerde invoervolgorde', () => {
  const keten = Array.from({ length: 15 }, (_, i) => bv('bv' + i, { parentId: i ? 'bv' + (i - 1) : null })).reverse();
  const d = dossier('NHG', keten);
  for (const o of keten) {
    for (const y of T) {
      assert.equal(Object.hasOwn(o.jaren[y], 'bzi'), false);
      assert.equal(balansTotalen(o.jaren[y].balans).VERSCHIL, 0);
      assert.ok(o.jaren[y].vw && o.jaren[y].div && d.ib[y].perOnd[o.id]);
    }
  }
  const onderaan = belangen(d).get('bv14');
  assert.equal(onderaan.keten, true);
  assert.equal(onderaan.belangJaar(2025), 1);
  const r = bereken(d);
  assert.equal(r.ondernemingen.find((a) => a.id === 'bv14').box2.route2, 75000);
  const kaders = vergelijkKaders(d);
  assert.equal(kaders.length, 20);
  assert.deepEqual(kaders.filter((x) => x.fout), []);
  assert.equal(kaders.find((x) => x.id === 'ASN').status, 'niet_akkoord');
});

test('Gesplitste eigendom telt alle paden op en respecteert het tijdvak van een medeaandeelhouder', () => {
  const dochter = bv('werk', { parentId: 'h1', aandeelPct: 10, extraParents: [{ id: 'h2', pct: 60, vanaf: 2024, tot: 2024 }] });
  const d = dossier('ABN', [bv('h1'), bv('h2'), dochter]);
  const b = belangen(d).get('werk');
  assert.deepEqual(T.map((y) => Math.round(b.belangJaar(y) * 100)), [10, 70, 10]);
  assert.deepEqual(T.map(b.ketenJaar), [false, true, false]);
  d.instellingen.laatsteToetsjaar = 2024;
  const toets = bereken(d).ondernemingen.find((x) => x.id === 'werk').checks.find((c) => c.key === 'belang');
  assert.equal(toets.status, 'akkoord');
  assert.match(toets.tekst, /70,00%/);
});

test('Bij aankoop van extra aandelen boekt Optimaal alleen de winst uit jaren met zeggenschap', () => {
  const o = bv('werk');
  T.forEach((y, i) => { o.jaren[y].aandeelPct = [25, 75, 60][i]; });
  const d = dossier('OPT', [o]);
  const b2 = bereken(d).ondernemingen[0].box2;
  assert.deepEqual(T.map((y) => b2.P[y]), [0, 75000, 60000]); // 25% zonder uitkering, daarna 75% en 60% van 100.000
});

test('Historische privédividenden worden teruggerekend met het belang van hun eigen jaar', () => {
  const o = bv('werk');
  const d = dossier('NHG', [o]);
  T.forEach((y, i) => {
    o.jaren[y].aandeelPct = [50, 75, 100][i];
    d.ib[y] = { perOnd: { werk: { loon: 60000, dividend: [5000, 7500, 10000][i] } } };
  });
  const ow = bereken(d).ondernemingen[0].box2.overwinst;
  assert.deepEqual(T.map((y) => ow.uitkering[y]), [10000, 10000, 10000]);
  assert.equal(ow.basis, 90000);
});

test('Geconsolideerde dochters leveren geen tweede overwinst bovenop de geconsolideerde moeder', () => {
  const d = dossier('NHG', [bv('moeder'), bv('dochter', { parentId: 'moeder', geconsolideerd: true })]);
  const r = bereken(d);
  assert.equal(r.ondernemingen[1].box2, null);
  assert.equal(r.inkomen.box2, 75000); // 100.000 geconsolideerde winst met de NHG-afslag van 25%.
});

function overgang(kader = 'NHG') {
  const oud = { id: 'oud', naam: 'Oude vorm', rechtsvorm: 'EZ', startdatum: '2015-01-01', einddatum: '2024-06-30',
    jaren: { 2023: boekjaar(60000), 2024: boekjaar(30000, { van: '2024-01-01', tot: '2024-06-30' }) } };
  const nieuw = bv('nieuw', { startdatum: '2024-09-01', voortzetting: { soort: 'rechtsvormwijziging', voorgangerId: 'oud',
    datum: '2024-07-01', onderbouwd: true, toelichting: 'Inbrengakte en splitsbalans sluiten aan op de IB-aangifte.' },
    jaren: { 2024: boekjaar(15000, { van: '2024-07-01', tot: '2024-12-31' }), 2025: boekjaar(30000) } });
  const d = dossier(kader, [oud, nieuw]);
  d.instellingen.box2Route = 'geen';
  d.ib = { 2023: { perOnd: { oud: { sfw: 60000 } } }, 2024: { perOnd: { oud: { sfw: 30000 }, nieuw: { loon: 33000 } } },
    2025: { perOnd: { nieuw: { loon: 66000 } } } };
  return d;
}

test('De eigen EZ en opvolgende BV vormen bij een onderbouwde rechtsvormwijziging één persoonlijke inkomensreeks', () => {
  for (const kader of ['NHG', 'ABN']) {
    const d = overgang(kader);
    const oud = structuredClone(d);
    const r = bereken(d);
    const opvolger = r.ondernemingen.find((a) => a.id === 'nieuw');
    assert.equal(opvolger.start, '2015-01-01');
    assert.equal(opvolger.startCijfers, '2024-07-01');
    assert.deepEqual(r.inkomen.perJaar, { 2023: 60000, 2024: 63000, 2025: 66000 });
    assert.equal(r.vastgesteld, 63000); // (60.000 + 30.000 + 33.000 + 66.000) / 3.
    assert.deepEqual(r.bedrijfsverloop, []);
    assert.deepEqual(d, oud);
  }
});

test('Een overname laat inkomsten en ondernemersduur van de vorige eigenaar buiten de persoonlijke inkomensreeks', () => {
  const d = overgang();
  d.ondernemingen[1].voortzetting.soort = 'overname';
  d.ondernemingen[1].jaren[2023] = boekjaar(180000);
  d.ib[2023].perOnd.nieuw = { loon: 99000 };
  const r = bereken(d);
  assert.equal(r.ondernemingen[1].start, '2024-07-01');
  assert.deepEqual(r.inkomen.perJaar, { 2023: 0, 2024: 33000, 2025: 66000 });
  assert.equal(r.inkomen.basis, 33000);
  assert.equal(d.ib[2023].perOnd.nieuw.loon, 99000);
});

test('Een jaarbedrag over beide zijden van de overdracht blijft open tot de eigen deelcijfers beschikbaar zijn', () => {
  const d = overgang();
  d.ondernemingen[1].jaren[2024] = boekjaar(90000);
  const r = bereken(d);
  assert.equal(r.bron, 'open');
  assert.equal(r.vastgesteld, null);
  assert.equal(r.inkomen.perJaar[2024], 30000);
  assert.match(r.bedrijfsverloop[0].tekst, /2024.*deelperiode/);
  assert.ok(rekenInvoerStatus(d, r).dossier.some((x) => x.key === 'bedrijfsverloop' && x.blokkeert));
  const kaders = vergelijkKaders(d);
  assert.equal(kaders.length, 20);
  assert.ok(kaders.every((x) => !x.fout && x.invoerBlokkeert && x.bron === 'open'));
});

test('Dividend vóór en na verkoop van 75% naar 25% volgt het uitkeringsmoment of de geboekte ontvangst', () => {
  const moeder = bv('moeder');
  const kind = bv('dochter', { parentId: 'moeder', aandeelPct: 25 });
  const j = kind.jaren[2024];
  j.aandeelPct = 25;
  j.div = { dividenduitkering: 100000 };
  j.aandelenwijziging = { datum: '2024-07-01', voorPct: 75 };
  const d = dossier('NHG', [moeder, kind]);
  const stroom = (r) => r.inkomen.geldstromen.find((g) => g.van === 'dochter' && g.soort === 'dividend').perJaar[2024];
  const zonder = bereken(d);
  assert.equal(zonder.bron, 'open');
  assert.equal(zonder.vastgesteld, null);
  assert.equal(stroom(zonder).betaald, null);
  assert.equal(stroom(zonder).verschil, null);
  assert.match(conceptFinancieel(d, zonder, kind.id), /2024: verdeling open/);
  assert.doesNotMatch(maakBziCsv(d, zonder), /"Intern dividend [^\r\n]*25000/);
  moeder.jaren[2024].geldstromen = { ontvangenDividend: { dochter: 39000 } };
  const geboekt = bereken(d);
  assert.equal(geboekt.bronpunten.length, 0);
  assert.equal(stroom(geboekt).betaald, null);
  assert.equal(stroom(geboekt).ontvangen, 39000);
  assert.match(maakBziCsv(d, geboekt), /"Intern dividend [^\r\n]*;39000;/);
  assert.match(conceptFinancieel(d, geboekt, kind.id), /39\.000 ontvangen volgens moeder/);
  Object.assign(j.aandelenwijziging, { dividendVoor: 30000, dividendNa: 70000 });
  const gesplitst = bereken(d);
  assert.equal(stroom(gesplitst).betaald, 40000); // 30.000 × 75% + 70.000 × 25%.
  assert.equal(stroom(gesplitst).verschil, 1000); // 40.000 berekend tegenover 39.000 geboekt.
  delete moeder.jaren[2024].geldstromen;
  assert.match(maakBziCsv(d, bereken(d)), /"Intern dividend [^\r\n]*;40000;/);
  j.aandelenwijziging.dividendNa = 69000;
  assert.match(bereken(d).bronpunten[0].tekst, /som moet aansluiten/);
});

test('Na zelfstandige staking telt de oude onderneming niet mee als toekomstig inkomen', () => {
  const d = overgang();
  delete d.ondernemingen[1].voortzetting;
  d.ondernemingen[1].startdatum = '2015-01-01';
  const r = bereken(d);
  assert.equal(r.ondernemingen[0].meenemen, false);
  assert.equal(r.inkomen.perJaar[2023], 0);
  assert.equal(r.inkomen.perJaar[2025], 66000);
});

test('De ABN-holdingroute neemt alleen de uitkering in de periode met een minderheidsbelang op', () => {
  const moeder = bv('moeder', { holdingroute: true });
  const kind = bv('kind', { parentId: 'moeder', aandeelPct: 25 });
  const d = dossier('ABN', [moeder, kind]);
  T.forEach((y) => { kind.jaren[y].div = { dividenduitkering: 100000 }; });
  kind.jaren[2024].aandeelPct = 25;
  kind.jaren[2024].aandelenwijziging = { datum: '2024-07-01', voorPct: 75, dividendVoor: 30000, dividendNa: 70000 };
  moeder.jaren[2024].geldstromen = { ontvangenDividend: { kind: 40000 } };
  const r = bereken(d);
  assert.deepEqual(r.ondernemingen[0].box2.holding.perJaar, { 2023: 25000, 2024: 17500, 2025: 25000 });
  assert.equal(r.ondernemingen[0].box2.holding.bedrag, 22500);
  assert.equal(r.bronpunten.length, 0);
  moeder.jaren[2024].geldstromen.ontvangenDividend.kind = 39000;
  const verschil = bereken(d);
  assert.equal(verschil.bron, 'open');
  assert.match(verschil.bronpunten[0].tekst, /minderheidsdividend/);
});

test('Geconsolideerd salaris wordt eenmaal meegenomen en een geboekt persoonlijk loon krijgt voorrang', () => {
  const m = bv('moeder');
  const k = bv('kind', { parentId: 'moeder', geconsolideerd: true });
  const d = dossier('NHG', [m, k]);
  for (const y of T) {
    // Het eerste deel van deze test behandelt expliciet de terugval bij ontbrekende IB-loongegevens.
    delete d.ib[y].perOnd.moeder.loon;
    delete d.ib[y].perOnd.kind.loon;
    m.jaren[y].vw.salarisDGA = 70000;
    m.jaren[y].vw.omzet += 70000;
    k.jaren[y].vw.salarisDGA = 55000;
    k.jaren[y].vw.omzet += 55000;
  }
  assert.deepEqual(bereken(d).inkomen.perJaar, { 2023: 70000, 2024: 70000, 2025: 70000 });
  d.ib[2025] = { perOnd: { kind: { loon: 54500 } } };
  assert.equal(bereken(d).inkomen.perJaar[2025], 54500);
});

test('Optimaal gebruikt onderbouwde resultaatdelen, met de werkelijke winstverdeling en zeggenschap per fase', () => {
  const o = bv('werk', { aandeelPct: 80 });
  const d = dossier('OPT', [o]);
  const j = o.jaren[2024];
  j.aandeelPct = 80;
  j.div = { dividenduitkering: 0 };
  j.aandelenwijziging = { datum: '2024-07-01', voorPct: 60, winstVoor: -20000, winstNa: 120000 };
  const open = bereken(d);
  assert.equal(open.bron, 'open');
  assert.match(open.bronpunten[0].tekst, /bronverwijzing/);
  j.aandelenwijziging.winstBron = 'Ondertekende halfjaarcijfers, p. 6 en 9';
  const r = bereken(d);
  assert.deepEqual(r.bronpunten, []);
  assert.equal(r.ondernemingen[0].box2.P[2024], 84000); // -20.000 × 60% + 120.000 × 80%.
  j.aandelenwijziging.voorPct = 40;
  assert.equal(bereken(d).ondernemingen[0].box2.P[2024], 96000); // geen dividend over de minderheidsperiode.
  j.aandelenwijziging.winstNa = 119990;
  assert.match(bereken(d).bronpunten[0].tekst, /sluiten niet aan.*100000/);
});

test('ABN-horizontaal verdeelt de eigen en de indirecte jaarwinst op de datum van dezelfde overdracht', () => {
  const moeder = bv('moeder', { aandeelPct: 80 });
  const kind = bv('kind', { parentId: 'moeder', aandeelPct: 50 });
  const d = dossier('ABN', [moeder, kind]);
  d.abnGroep = { overwinstMeenemen: true, uitkeringsruimteMaximeren: false };
  for (const y of T) {
    d.ib[y].dgaGezamenlijk = { loon: 60000, bijtelling: 0 };
    d.ib[y].perOnd.moeder.loon = 60000;
    moeder.jaren[y].vw.salarisDGA = 60000;
    moeder.jaren[y].vw.omzet += 60000;
  }
  moeder.jaren[2024].aandeelPct = 80;
  moeder.jaren[2024].div = { dividenduitkering: 0 };
  moeder.jaren[2024].aandelenwijziging = { datum: '2024-07-01', voorPct: 60, winstVoor: -20000,
    winstNa: 120000, winstBron: 'Halfjaarrekening en grootboek moeder p. 12' };
  const zonderKind = bereken(d);
  assert.equal(zonderKind.vastgesteld, null);
  assert.match(zonderKind.bronpunten[0].tekst, /kind.*2024-07-01/);
  kind.jaren[2024].aandelenwijziging = { winstVoor: 70000, winstNa: 30000, winstBron: 'Specificatie halfjaarresultaten dochter p. 3' };
  const r = bereken(d);
  assert.deepEqual(r.bronpunten, []);
  assert.deepEqual(r.inkomen.abnBronVergelijking.open, []);
  assert.equal(r.inkomen.abnBronVergelijking.perJaar[2024].winst, 117000); // 84.000 + 70.000 × 30% + 30.000 × 40%.
  assert.equal(r.vastgesteld, 179000); // 60.000 loon + (120.000 + 117.000 + 120.000) / 3.
  assert.match(conceptFinancieel(d, r, kind.id), /Specificatie halfjaarresultaten dochter p\. 3/);
  kind.jaren[2024].aandeelPct = 50;
  Object.assign(kind.jaren[2024].aandelenwijziging, { datum: '2024-10-01', voorPct: 20 });
  kind.jaren[2024].div.dividenduitkering = 0;
  const meerdere = bereken(d);
  assert.equal(meerdere.vastgesteld, null);
  assert.ok(meerdere.bronpunten.some((p) => p.ondId === 'kind' && /Meerdere overdrachtsdatums/.test(p.tekst)));
});
