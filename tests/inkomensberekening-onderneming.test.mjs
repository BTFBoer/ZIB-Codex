import test from 'node:test';
import assert from 'node:assert/strict';
import { bereken } from '../public/js/engine/index.js';
import { KADER_VOLGORDE } from '../public/js/engine/kaders.js';
import { beleidsvoorbeeldVoor, demoRecords } from '../public/js/data/demo.js';
import { groepRecords } from '../public/js/data/demo-groepen.js';
import { praktijkRecords } from '../public/js/data/demo-praktijk.js';
import { bedrijfsinkomen, inkomensPosten } from '../public/js/views/rekenuitkomst.js';
import { renderInkomensberekeningOnderneming } from '../public/js/views/rekeninkomen.js';
import { fmt } from '../public/js/util.js';

const groep = (sleutel) => groepRecords().find((d) => d.id === `dos_demo_groep_${sleutel}`);
const voorKader = (d, kader) => ({ ...d, kader, metNhg: kader === 'NHG', soort: 'IKV' });
const schoon = (html) => {
  assert.equal(/undefined|NaN|\[object Object\]/.test(html), false, html.match(/.{0,80}(undefined|NaN|\[object Object\]).{0,40}/)?.[0]);
};
const eindbedrag = (html) => {
  const rij = html.match(/<tr class="reken-stap-totaal">([\s\S]*?)<\/tr>/g)?.at(-1) || '';
  return rij.match(/<td class="num">([^<]*)<\/td>\s*<\/tr>$/)?.[1] ?? '';
};

test('De inkomensberekening staat op de ondernemingspagina voor alle 20 geldverstrekkers', () => {
  const dossiers = [beleidsvoorbeeldVoor('VENN'), groep('buyin'), groep('piramide'), groep('mengvorm')];
  for (const basis of dossiers) {
    for (const kader of KADER_VOLGORDE) {
      const d = voorKader(basis, kader);
      const r = bereken(d);
      for (const a of r.ondernemingen) {
        const html = renderInkomensberekeningOnderneming(d, r, a);
        assert.match(html, /Inkomensberekening /, `${basis.nummer} ${kader} ${a.naam}`);
        assert.match(html, /Inkomen per jaar/);
        assert.match(html, /reken-vaststelling/);
        schoon(html);
      }
    }
  }
});

test('Het eindbedrag per onderneming is gelijk aan de kolom Jaarinkomen bij de uitkomsten', () => {
  for (const basis of [groep('buyin'), groep('mengvorm'), groep('surplus')]) {
    for (const kader of ['NHG', 'ASN', 'KNAB', 'OPT']) {
      const d = voorKader(basis, kader);
      const r = bereken(d);
      for (const a of r.ondernemingen) {
        const p = (r.inkomen?.perOnderneming || []).find((x) => x.id === a.id);
        if (!p) continue;
        const verwacht = bedrijfsinkomen(r, a, p, inkomensPosten(d, r, a, p));
        if (!Number.isFinite(verwacht)) continue;
        assert.equal(eindbedrag(renderInkomensberekeningOnderneming(d, r, a)), fmt.eur(verwacht), `${basis.nummer} ${kader} ${a.naam}`);
      }
    }
  }
});

test('Een dochter met alleen box 2 inkomen toont de overwinst door de keten', () => {
  const d = { ...voorKader(groep('buyin'), 'NHG'), instellingen: { ...groep('buyin').instellingen, box2Route: 'route2' } };
  const r = bereken(d);
  const a = r.ondernemingen.find((x) => x.naam === 'AeroScan Inspecties B.V.');
  const html = renderInkomensberekeningOnderneming(d, r, a);
  assert.match(html, /Route 2: overwinst × belang × \(1 − afslag\)/);
  assert.match(html, /Belang van de aanvrager door de keten/);
  assert.equal(eindbedrag(html), fmt.eur(a.box2.totaal));
});

test('ABN AMRO toont de rekentool en de toets aan het Woonbeleid; een deelneming verwijst naar het hoofdbedrijf', () => {
  const d = voorKader(groep('piramide'), 'ABN');
  const r = bereken(d);
  const hoofd = r.ondernemingen.find((x) => !x.isDeelneming);
  assert.match(renderInkomensberekeningOnderneming(d, r, hoofd), /Berekend inkomen \(rekentool van de bank\)/);
  const deelneming = r.ondernemingen.find((x) => x.isDeelneming);
  assert.match(renderInkomensberekeningOnderneming(d, r, deelneming), /telt mee in het toetskader van/);
});

test('Bij ABN eindigt een deelneming met hetzelfde jaarinkomen als het hoofdbedrijf', () => {
  for (const [id, verwacht] of [['dos_demo_vandalen', 226100], ['dos_demo_praktijk_groep', 0]]) {
    const d = voorKader(demoRecords().find((record) => record.id === id), 'ABN');
    const r = bereken(d);
    const hoofd = r.inkomen.perHoofdbedrijf.find((x) => x.groep.length > 1);
    assert.notEqual(hoofd.bijdrage, verwacht);
    for (const a of r.ondernemingen.filter((x) => x.id === hoofd.id || hoofd.groep.includes(x.id))) {
      assert.equal(eindbedrag(renderInkomensberekeningOnderneming(d, r, a)), fmt.eur(verwacht), a.naam);
    }
  }
});

test('Een geldverstrekker met beleidsprofiel toont de stappen voor het dossier als geheel', () => {
  const d = voorKader(groep('buyin'), 'VENN');
  const r = bereken(d);
  const html = renderInkomensberekeningOnderneming(d, r, r.ondernemingen[1]);
  assert.match(html, /stelt het inkomen vast voor het dossier als geheel/);
  assert.match(html, /Uitkomst voor het dossier/);
});

test('Bij een inkomensanalyse staat per toetskader de berekening van deze onderneming', () => {
  const d = groep('stak');
  const r = bereken(d);
  const html = renderInkomensberekeningOnderneming(d, r, r.ondernemingen[0]);
  assert.match(html, /Inkomensberekening per toetskader/);
  assert.equal((html.match(/data-analysekader=/g) || []).length, KADER_VOLGORDE.length);
  schoon(html);
});

test('Bij een 0-verklaring staat het inkomen op € 0 met de conclusie', () => {
  const d = praktijkRecords().find((x) => x.soort === 'NUL');
  const r = bereken(d);
  const html = renderInkomensberekeningOnderneming(d, r, r.ondernemingen[0]);
  assert.match(html, /0-verklaring/);
  schoon(html);
});
