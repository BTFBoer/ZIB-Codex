import assert from 'node:assert/strict';
import test from 'node:test';
import { concernRecords } from '../public/js/data/demo-concern.js';
import { groepRecords } from '../public/js/data/demo-groepen.js';
import { bereken, vergelijkKaders, vergelijkDossierVoorKader } from '../public/js/engine/index.js';
import { renderInkomenTabel } from '../public/js/views/rekenuitkomst.js';
import { rekenGrondslag } from '../public/js/engine/reken-grondslag.js';
import { renderAnalyseTabel } from '../public/js/views/rekenwerkruimte.js';
import { fmt } from '../public/js/util.js';

const getijwerk = (kader) => vergelijkDossierVoorKader(concernRecords().find((d) => d.id.endsWith('getijwerk')), kader);
const beheer = 'ond_weide_beheer';
const componenten = (html, id) => [...html.matchAll(/<tr class="reken-box2-post" data-box2-onderneming="([^"]+)">([\s\S]*?)<\/tr>/g)]
  .filter((m) => m[1] === id).map((m) => ({ label: m[2].match(/scope="row">([^<]+)/)[1], cellen: [...m[2].matchAll(/<td[^>]* class="num">([^<]+)<\/td>/g)].map((c) => c[1]) }));
const bedragen = (...waarden) => waarden.map((v) => fmt.eur(v));
const regel = (html, tekst) => html.split('<tr').find((rij) => rij.includes(tekst)) || '';

test('Getijwerk ASN splitst de holding en sluit na het dossierplafond aan op het toetsinkomen', () => {
  const d = getijwerk('ASN');
  const r = bereken(d);
  const html = renderInkomenTabel(d, r);
  const [div, winst] = componenten(html, beheer);
  assert.equal(div.label, 'Box 2 · dividend');
  assert.deepEqual(div.cellen.slice(0, 3), bedragen(39900, 42000, 45800));
  assert.equal(div.cellen.at(-1), fmt.eur(42567));
  assert.deepEqual(winst.cellen.slice(0, 3), bedragen(1014812, 1088297, 1014696));
  assert.equal(winst.cellen.at(-1), fmt.eur(1039268));
  assert.match(regel(html, 'Getijwerk Beheer B.V.'), /1\.171\.002.*Waarvan box 2 € 1\.081\.835/s);
  assert.equal(componenten(html, 'ond_weide_montage').length, 0);
  assert.equal(componenten(html, 'ond_weide_systemen').length, 0);
  assert.ok(regel(html, 'Box 1 inkomen · na dossiertoets').includes(fmt.eur(148233)));
  assert.ok(regel(html, 'Box 2 inkomen · na dossiertoets').includes(fmt.eur(1088911)));
  assert.ok(regel(html, 'Toetsinkomen totaal').includes(fmt.eur(1237144)));
  d.loondienst = { meenemen: true, actueelPct: 80, loonJaar: 200000 };
  const begrensd = renderInkomenTabel(d, bereken(d));
  assert.deepEqual(componenten(begrensd, beheer), componenten(html, beheer));
  assert.ok(regel(begrensd, 'Box 2 inkomen · na dossiertoets').includes(fmt.eur(0)));
  assert.ok(regel(begrensd, 'Toetsinkomen totaal').includes(fmt.eur(63000)));
});

test('Een dividendwijziging in de IB-aangifte werkt door in de box 2-uitsplitsing', () => {
  const d = getijwerk('ASN');
  d.ib[2025].perOnd[beheer].dividend = 4505;
  const html = renderInkomenTabel(d, bereken(d));
  const [div, winst] = componenten(html, beheer);
  assert.deepEqual(div.cellen.slice(0, 3), bedragen(39900, 42000, 4505));
  assert.equal(div.cellen.at(-1), fmt.eur(28802));
  assert.equal(winst.cellen.at(-1), fmt.eur(1039268));
  assert.ok(regel(html, 'Getijwerk Beheer B.V.').includes('Waarvan box 2 ' + fmt.eur(1068070)));
});

test('NHG toont de gekozen route en de afzonderlijke begrenzing bij combinatie', () => {
  const basis = groepRecords().find((d) => d.id.endsWith('buyin'));
  const d = vergelijkDossierVoorKader(basis, 'NHG');
  const id = 'ond_aero_rb';
  for (const [route, verwacht] of [['route1', ['Box 2 · dividend']], ['route2', ['Box 2 · overwinst']], ['combinatie', ['Box 2 · dividend', 'Box 2 · overwinst', 'Begrenzing box 2']]]) {
    d.instellingen.box2Route = route;
    const r = bereken(d);
    const delen = componenten(renderInkomenTabel(d, r), id);
    assert.deepEqual(delen.map((x) => x.label), verwacht, route);
    if (route === 'combinatie') {
      assert.deepEqual(delen.map((x) => x.cellen.at(-1)), bedragen(5000, 28500, -1250));
      assert.equal(r.inkomen.perOnderneming.find((o) => o.id === id).box2, 32250);
    }
  }
});

test('Knab weegt dividend binnen de jaarbasis en Optimaal rekent het dividend bij het minderheidsbelang', () => {
  let d = getijwerk('KNAB');
  let html = renderInkomenTabel(d, bereken(d));
  const [div] = componenten(html, beheer);
  assert.deepEqual(div.cellen.slice(0, 3), bedragen(39900, 42000, 45800));
  const gewogenDividend = 45567 * ((39900 + 42000 + 45800) / 3) / ((39900 + 42000 + 45800) / 3 + 3000);
  assert.equal(div.cellen.at(-1), fmt.eur(gewogenDividend, 2));
  const hoofd = regel(html, 'Getijwerk Beheer B.V.');
  assert.ok(hoofd.includes(`Dividend ${fmt.eur(gewogenDividend, 2)}`));
  assert.ok(regel(html, 'Box 1 inkomen · na dossiertoets').includes(fmt.eur(122666)));
  assert.ok(regel(html, 'Box 2 inkomen · na dossiertoets').includes(fmt.eur(45567)));
  d = getijwerk('OPT');
  html = renderInkomenTabel(d, bereken(d));
  const [m] = componenten(html, 'ond_weide_planning');
  assert.equal(m.label, 'Box 2 · dividend minderheidsbelang');
  assert.deepEqual(m.cellen.slice(0, 3), bedragen(48700, 51300, 22360));
  assert.equal(m.cellen.at(-1), fmt.eur(22360));
  const [w] = componenten(html, 'ond_weide_montage');
  assert.deepEqual(w.cellen.slice(0, 3), bedragen(111131, 121691, 135490));
  assert.equal(w.cellen.at(-1), fmt.eur(126830.5, 2));
  assert.doesNotMatch(html, /<th scope="row">Dividend minderheidsbelangen</);
});

test('ABN splitst het Woonbeleid uit op dezelfde basis als de hoofdregel', () => {
  const d = getijwerk('ABN');
  const r = bereken(d);
  const html = renderInkomenTabel(d, r);
  assert.ok(regel(html, 'Box 1 inkomen · na dossiertoets').includes(fmt.eur(106667)));
  assert.ok(regel(html, 'Box 2 inkomen · na dossiertoets').includes(fmt.eur(45567)));
  assert.ok(regel(html, 'Toetsinkomen totaal').includes(fmt.eur(152234)));
  assert.notEqual(r.inkomen.box1, 106667);
});

function beheerDossier(kader) {
  const d = getijwerk(kader);
  d.ondernemingen = d.ondernemingen.filter((o) => o.id === beheer);
  return d;
}

test('Venn, Lloyds en ING onderscheiden berekende box 2 en de geregistreerde inkomensverklaring', () => {
  for (const [kader, indicatie, box2] of [['VENN', 813538, 728322], ['LLOYDS', 131733, 42567], ['ING', 98055, 8888]]) {
    const d = beheerDossier(kader);
    d.beleidsinvoer = { [kader]: { gezamenlijkVolledigBelang: true, overwinst: true, faillissement: 'nee',
      sector: 'toegestaan', verhuurInOnderneming: 'nee', balansBeoordeeld: true, bestendigheidBevestigd: true,
      uitkeerbareWinst: 8888, onderbouwing: 'Onttrekking uit blijvend beschikbare winst',
      ikvDatum: '2026-10-10', ikvBedrag: 120000, ikvOpsteller: 'Raadhuys' } };
    const r = bereken(d);
    const html = renderInkomenTabel(d, r);
    assert.equal(r.beleid.bedrag, 120000, kader);
    assert.equal(r.beleid.indicatie, indicatie, kader);
    assert.ok(regel(html, 'Box 2 inkomen · berekende indicatie').includes(fmt.eur(box2)), kader);
    assert.ok(regel(html, 'Toetsinkomen totaal').includes(fmt.eur(indicatie)), kader);
    assert.ok(regel(html, 'Bedrag op de inkomensverklaring').includes(fmt.eur(120000)), kader);
    const posten = componenten(html, beheer);
    if (kader === 'ING') assert.equal(posten[0].cellen.at(-1), fmt.eur(8888));
    else {
      assert.deepEqual(posten[0].cellen.slice(0, 3), bedragen(39900, 42000, 45800));
      assert.equal(posten[0].cellen.at(-1), fmt.eur(42567));
    }
    if (kader === 'VENN') assert.equal(posten[1].cellen.at(-1), fmt.eur(685755));
  }
});

test('Vergelijkingsrij en rekendetail tonen dezelfde boxen als de gekozen methode, inclusief overig box 1', () => {
  const asn = getijwerk('ASN');
  const [asnu] = vergelijkKaders(asn, ['ASN']);
  let html = renderAnalyseTabel(asn, [asnu]);
  assert.ok(html.includes('data-kop="Box 1">' + fmt.eur(148233)));
  assert.ok(html.includes('data-kop="Box 2">' + fmt.eur(1088911)));
  const d = beheerDossier('ABN');
  const [a] = d.ondernemingen;
  d.abnGroep = { minderheidsdividendInWinst: false, nettowinstExclusiefDeelnemingen: true, overwinstMeenemen: true, uitkeringsruimteMaximeren: true };
  for (const [i, y] of [2023, 2024, 2025].entries()) {
    const loon = 73000 + 1000 * i;
    const dividend = [39900, 42000, 45800][i];
    d.ib[y].perOnd = { [beheer]: { loon, dividend } };
    d.ib[y].dgaGezamenlijk = { loon, bijtelling: 0 };
    d.ib[y].row = 2222;
    a.jaren[y].geldstromen = { dividendPriveBruto: dividend, totaalOntvangenDividend: 0 };
  }
  for (const [methode, box2] of [['horizontaal', 1011462.67], ['verticaal', 1014696]]) {
    d.instellingen.abnVaststelling = methode;
    const [u] = vergelijkKaders(d, ['ABN']);
    const detail = rekenGrondslag(d).uitkomst;
    assert.equal(u.boxBron, 'Groepsmodel · ' + methode);
    assert.deepEqual([u.box1, u.box2], [76222, box2]);
    assert.deepEqual([detail.box1, detail.box2, detail.boxBron], [u.box1, u.box2, u.boxBron]);
    assert.ok(Math.abs(u.berekendToetsinkomen - u.box1 - u.box2) < 0.001);
    html = renderAnalyseTabel(d, [u]);
    assert.ok(html.includes('data-kop="Box 1">' + fmt.eur(76222) + '<small>Groepsmodel · ' + methode));
    assert.ok(regel(renderInkomenTabel(d, bereken(d)), 'Box 2 inkomen · na dossiertoets').includes(fmt.eur(box2, Number.isInteger(box2) ? 0 : 2)));
  }
});
