import assert from 'node:assert/strict';
import test from 'node:test';
import { beleidsvoorbeeldVoor } from '../public/js/data/demo.js';
import { bereken, vergelijkDossierVoorKader } from '../public/js/engine/index.js';
import { beleidInvoer } from '../public/js/views/beleid.js';
import { days360 } from '../public/js/engine/periods.js';
import { vennVersie } from '../public/js/engine/policy-venn-ing.js';
import { BELEID_PER_ID } from '../public/js/engine/beleid.js';

const jaren = [2023, 2024, 2025];
function dossierVoor(kader) {
  const d = vergelijkDossierVoorKader(beleidsvoorbeeldVoor('ANALYSE'), kader);
  d.datumBindendAanbod = d.datumAanvraag = d.berekeningsdatum = '2026-11-25';
  d.aanvrager.geboortedatum = '1982-05-04';
  const o = d.ondernemingen[0];
  for (const jaar of jaren) {
    const j = o.jaren[jaar];
    assert.ok(Object.keys(j.balans).length && Object.keys(j.vw).length);
    assert.ok(Object.keys(j.bzi || {}).length === 0);
    assert.ok(d.ib[jaar].perOnd[o.id]);
  }
  assert.equal(o.jaren[2025].div.investeringsaftrek, 4500);
  return d;
}

test('Zes beleidsroutes beoordelen de opsteller op basis van het aanvraagkanaal en de bank', () => {
  const routes = [
    ['VENN', {}, ['ViiZ', 'Overviewz'], ['Pentrax', 'Rekenexpert']],
    ['ING', {}, ['ING Bank N.V.', 'Pentrax advies'], ['ViiZ', 'Onbekend']],
    ['RABO', { raboKanaal: 'direct' }, ['Coöperatieve Rabobank U.A.'], ['Pentrax', 'Rabobank Adviesbureau']],
    ['RABO', { raboKanaal: 'intermediair' }, ['Zakelijk Inkomen B.V.', 'Pentrax'], ['ViiZ']],
    ['NIBC', {}, ['ViiZ', 'Pentrax'], ['NIBC', 'Onbekend']],
    ['ATTENS', {}, ['Attens Hypotheken'], ['Raadhuys', 'Pentrax']],
    ['SYNTRUS', { kanaal: 'direct', raadhuys: false }, ['Syntrus Achmea Hypotheken'], ['Raadhuys']],
    ['SYNTRUS', { kanaal: 'direct', raadhuys: true }, ['Raadhuys Tax Legal Accounting'], ['Syntrus Achmea']],
    ['SYNTRUS', { kanaal: 'volmacht' }, ['Raadhuys'], ['Overviewz', 'Syntrus Achmea']],
  ];
  for (const [kader, velden, toegelaten, afgewezen] of routes) {
    const d = dossierVoor(kader);
    const invoer = d.beleidsinvoer[kader];
    Object.assign(invoer, velden, { ikvBedrag: 78210, ikvDatum: '2026-11-10' });
    for (const naam of toegelaten) {
      invoer.ikvOpsteller = naam;
      const r = bereken(d);
      assert.equal(r.beleid.bewijs?.bedrag, 78210, kader + ' ' + naam);
      assert.equal(r.bron, 'verklaring');
    }
    for (const naam of afgewezen) {
      invoer.ikvOpsteller = naam;
      const r = bereken(d);
      assert.equal(r.beleid.bewijs, null, kader + ' ' + naam);
      assert.notEqual(r.bron, 'verklaring');
      assert.ok(r.beleid.bewijsOpstellerFout);
    }
  }
});

test('Venn toont het handmatig nagerekende jaargemiddelde alleen als indicatie tot er een geldige IKV is', () => {
  const r = bereken(dossierVoor('VENN'));
  assert.equal(r.beleid.indicatie, (87100 + 2 * 93850 + 3 * 92200) / 6);
  assert.equal(r.beleid.bedrag, null);
  assert.equal(r.bron, 'open');
});

test('ING telt persoonlijk loon van een geconsolideerde werkmaatschappij eenmaal in het DGA-inkomen', () => {
  const d = dossierVoor('ING');
  const holding = d.ondernemingen[0];
  Object.assign(holding, { rechtsvorm: 'BV', aandeelPct: 100, zeggenschap: true });
  const werk = structuredClone(holding);
  Object.assign(werk, { id: 'werkgever_in_concern', naam: 'Werkmaatschappij', parentId: holding.id, geconsolideerd: true });
  d.ondernemingen.push(werk);
  for (const [i, jaar] of jaren.entries()) {
    const loon = [54000, 64000, 68000][i];
    holding.jaren[jaar].vw = { omzet: 15000, algemeneKosten: 10000, salarisDGA: 0, vpb: 950 };
    holding.jaren[jaar].div = { dividenduitkering: 0 };
    werk.jaren[jaar].vw = { omzet: 175000, algemeneKosten: 40000, salarisDGA: loon, vpb: 7500 };
    werk.jaren[jaar].div = { dividenduitkering: 0 };
    d.ib[jaar].perOnd = { [holding.id]: { loon: 0, bijtelling: 0, dividend: 0 }, [werk.id]: { loon, bijtelling: 0, dividend: 0 } };
  }
  const r = bereken(d);
  assert.equal(r.beleid.indicatie, (54000 + 64000 + 68000) / 3);
  assert.deepEqual(r.beleid.perJaar, { 2023: 54000, 2024: 64000, 2025: 68000 });
  assert.match(r.beleid.versie, /2026-4/);
  assert.match(r.beleid.bronUrl, /oktober/);
});

test('Attens en Syntrus toetsen de beschikbaarheid van de laatste jaarstukken bij terugschuiven', () => {
  for (const kader of ['ATTENS', 'SYNTRUS']) {
    const d = dossierVoor(kader);
    const o = d.ondernemingen[0];
    d.datumAanvraag = d.berekeningsdatum = '2027-04-15';
    d.ib[2026] = { perOnd: { [o.id]: { sfw: 100000, bijtelling: 0 } } };
    o.jaren[2026].status = 'tussentijds';
    const analyses = bereken(d).ondernemingen;
    const args = { dossier: d, analyses, ctx: { T: jaren, datum: d.datumAanvraag }, invoer: d.beleidsinvoer[kader] };
    const reken = () => BELEID_PER_ID[kader].bereken(args);
    assert.equal(reken().bedrag, 92200);
    Object.assign(o.jaren[2026], structuredClone(o.jaren[2025]), { van: '2026-01-01', tot: '2026-12-31', status: 'definitief' });
    assert.equal(reken().bedrag, null);
    assert.equal(reken().geenReferentie, true);
    args.invoer.vgiOntbreektLaatsteJaar = true;
    assert.equal(reken().bedrag, 92200);
    d.datumAanvraag = '2027-05-01';
    assert.equal(reken().bedrag, null);
  }
});

test('NIBC begrenst de verklaring op 30% werkelijk salaris bij 32 uur en laat na AOW geen inkomen toe', () => {
  const d = dossierVoor('NIBC');
  const p = d.beleidsinvoer.NIBC;
  Object.assign(p, { nibcMethode: 'standaard', ikvBedrag: 78210, ikvDatum: '2026-11-10', ikvOpsteller: 'Pentrax' });
  d.loondienst = { meenemen: true, urenPerWeek: 32, actueelPct: 80, loonJaar: 62500 };
  let r = bereken(d);
  assert.equal(r.beleid.bedrag, 18750);
  assert.equal(r.beleid.bewijs.bedrag, 78210);
  d.loondienst.urenPerWeek = 31.9;
  assert.equal(bereken(d).beleid.bedrag, 78210);
  d.loondienst.urenPerWeek = 32;
  delete d.loondienst.loonJaar;
  assert.equal(bereken(d).beleid.bewijs, null);
  d.loondienst = { meenemen: false };
  d.aanvrager.geboortedatum = '1959-11-26';
  p.nibcAanboddatum = '2026-11-25';
  assert.equal(bereken(d).beleid.bedrag, 78210);
  d.datumBindendAanbod = '2026-11-26';
  r = bereken(d);
  assert.equal(r.beleid.bewijs, null);
  assert.equal(r.beleid.indicatie, null);
});

test('Een externe NIBC-IKV doorbreekt de absolute grens bij 1-2-3 of de voorwaarden van de ratioafwijking niet', () => {
  const d = dossierVoor('NIBC');
  const p = d.beleidsinvoer.NIBC;
  Object.assign(p, { nibcMethode: 'gewogen', ikvBedrag: 160000, ikvDatum: '2026-11-10', ikvOpsteller: 'Raadhuys' });
  const verwacht = 1.2 * (87100 + 93850 + 96700) / 3;
  const r = bereken(d);
  assert.equal(r.beleid.bewijs.bedrag, 160000);
  assert.equal(r.beleid.bedrag, verwacht);
  Object.assign(p, { nibcMethode: 'ratios', nibcHypotheekbedrag: 1500000 });
  assert.equal(bereken(d).beleid.bewijs, null);
  p.nibcHypotheekdeskAkkoord = true;
  assert.equal(bereken(d).beleid.bedrag, verwacht);
  p.nibcHypotheekbedrag = 2000000;
  assert.equal(bereken(d).beleid.bewijs, null);
});

test('Rabobank telt dividend bij 25% belang mee tot aan de AOW-datum', () => {
  const d = dossierVoor('RABO');
  const o = d.ondernemingen[0];
  Object.assign(o, { rechtsvorm: 'BV', aandeelPct: 25, zeggenschap: false });
  for (const [i, jaar] of jaren.entries()) {
    o.jaren[jaar].div = { dividenduitkering: 4 * [6000, 10000, 8000][i] };
    d.ib[jaar].perOnd[o.id] = { loon: 52000, dividend: [6000, 10000, 8000][i], bijtelling: 0 };
  }
  Object.assign(d.beleidsinvoer.RABO, { raboRoute: 'minderheid', raboBelangSamen: 25, raboWerkgeversverklaring: 52000,
    raboDividend: true, raboZelfdeWerkgever: true });
  d.aanvrager.geboortedatum = '1959-11-26';
  assert.equal(bereken(d).beleid.bedrag, 58000);
  d.datumBindendAanbod = '2026-11-26';
  assert.equal(bereken(d).beleid.bedrag, 52000);
  assert.match(beleidInvoer(d, bereken(d)), /data-bind="datumBindendAanbod"/);
});

test('De gidsdatum en een onvolledig gebroken boekjaar volgen de werkelijke kalendergrens', () => {
  for (const [dag, verwacht] of [['2026-04-12', '2025-10'], ['2026-04-13', '2026-04'], ['2026-07-12', '2026-04'], ['2026-07-13', '2026-07']]) {
    assert.equal(vennVersie({}, dag), verwacht);
  }
  const d = dossierVoor('NIBC');
  const o = d.ondernemingen[0];
  Object.assign(o.jaren[2024], { van: '2023-03-31', tot: '2024-03-29' });
  assert.equal(days360(o.jaren[2024].van, o.jaren[2024].tot), 360);
  const a = bereken(d).ondernemingen[0];
  a.jaren[2024].van = o.jaren[2024].van;
  a.jaren[2024].tot = o.jaren[2024].tot;
  const args = { dossier: d, analyses: [a], ctx: { T: jaren, datum: d.berekeningsdatum }, invoer: { nibcMethode: 'gewogen' },
    nhg: { T: jaren, toetsinkomen: 90000, ondernemingen: [a] } };
  const n = BELEID_PER_ID.NIBC.bereken(args);
  assert.equal(n.bedrag, null);
  assert.match(n.bewijsVoorwaardeFout, /drie volledige jaarrekeningen/);
  assert.equal(BELEID_PER_ID.RABO.bereken({ ...args, invoer: {} }).bedrag, null);
});

test('Attens en Syntrus tellen de vóór de aanvraag opgeheven dochter niet als derde werkmaatschappij', () => {
  for (const kader of ['ATTENS', 'SYNTRUS']) {
    const d = dossierVoor(kader);
    const holding = d.ondernemingen[0];
    Object.assign(holding, { rechtsvorm: 'BV', aandeelPct: 100 });
    for (const jaar of jaren) d.ib[jaar].perOnd[holding.id] = { loon: 60000, dividend: 0, bijtelling: 0 };
    for (let nummer = 1; nummer <= 3; nummer++) {
      const dochter = structuredClone(holding);
      Object.assign(dochter, { id: 'dochter-' + nummer, parentId: holding.id });
      for (const jaar of jaren) d.ib[jaar].perOnd[dochter.id] = { loon: 0, dividend: 0, bijtelling: 0 };
      d.ondernemingen.push(dochter);
    }
    const berekening = () => bereken(d).beleid.checks.some((c) => c.status === 'niet_akkoord' && c.tekst.includes('meer dan twee werkmaatschappijen'));
    assert.equal(berekening(), true);
    d.ondernemingen.at(-1).einddatum = '2026-01-31';
    assert.equal(berekening(), false);
  }
});

test('NIBC heeft één offertedatum voor bewijs en 36-maandsgrens, ook bij bestaande dossiers', () => {
  const d = dossierVoor('NIBC');
  const p = d.beleidsinvoer.NIBC;
  d.ondernemingen[0].startdatum = '2023-11-26';
  Object.assign(p, { nibcMethode: 'standaard', nibcAanboddatum: '2026-11-24', ikvBedrag: 80000, ikvDatum: '2026-11-12', ikvOpsteller: 'Pentrax' });
  d.datumBindendAanbod = '2026-11-26';
  let r = bereken(d);
  assert.equal(r.beleid.bedrag, 80000);
  assert.equal(r.beleid.bewijs.peildatum, '2026-11-26');
  const html = beleidInvoer(d, r);
  assert.equal(html.match(/data-bind="datumBindendAanbod"/g)?.length, 1);
  assert.doesNotMatch(html, /data-bind="beleidsinvoer.NIBC.nibcAanboddatum"/);
  delete d.datumBindendAanbod;
  r = bereken(d);
  assert.equal(r.beleid.bedrag, 72000);
  assert.equal(r.beleid.bewijs.peildatum, '2026-11-24');
  assert.equal(r.beleid.bewijs.peildatumBron, 'Bindend aanbod');
  assert.match(beleidInvoer(d, r), /value="2026-11-24"/);
  d.datumBindendAanbod = '';
  r = bereken(d);
  assert.equal(r.beleid.bewijs.peildatum, d.berekeningsdatum);
  assert.equal(r.beleid.bewijs.peildatumBron, 'Berekeningsdatum');
});
