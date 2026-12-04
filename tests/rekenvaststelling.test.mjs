import test from 'node:test';
import assert from 'node:assert/strict';
import { beleidsvoorbeeldVoor, demoRecords } from '../public/js/data/demo.js';
import { bereken, vergelijkDossierVoorKader, KADER_VOLGORDE } from '../public/js/engine/index.js';
import { rekenGrondslag } from '../public/js/engine/reken-grondslag.js';
import { renderRekenAnalyseDetail } from '../public/js/views/rekenanalyse.js';
import { renderDossierVaststelling } from '../public/js/views/rekenvaststelling.js';
import { renderRekenUitkomst } from '../public/js/views/rekenuitkomst.js';
import { geldExact } from '../public/js/views/uitkomst.js';

const dossier = (nr) => demoRecords().find(d => d.nummer === nr);
const perKader = (basis, kader) => vergelijkDossierVoorKader({ ...basis, soort: 'ANALYSE' }, kader);

test('De afleiding en eindcontrole sluiten bij alle 20 kaders aan op het toetsinkomen, ook bij 14 ondernemingen', () => {
  for (const nr of ['ZIB-2026-0132', 'ZIB-2026-0134', 'ZIB-2026-0130', 'ZIB-2026-0157']) {
    const bron = dossier(nr);
    assert.ok(bron);
    for (const k of KADER_VOLGORDE) {
      const d = perKader(bron, k);
      const r = bereken(d);
      const h = renderDossierVaststelling(d, r);
      assert.equal((h.match(/class="tabel reken-tabel reken-dossierstappen"/g) || []).length, 2, k);
      const einde = h.match(/<tr class="reken-stap-eind">([\s\S]*?)<\/tr>/)[1];
      const { bedrag, box1, box2 } = r.rekenuitkomst;
      if (Number.isFinite(bedrag)) {
        const tekst = r.status === 'niet_akkoord' ? `<del>${geldExact(bedrag)}</del>` : geldExact(bedrag);
        assert.ok(einde.endsWith(`<td class="num">${tekst}</td>`), `${nr} ${k}`);
        assert.ok(einde.includes(`${geldExact(box1)} + ${geldExact(box2)}`), k);
        assert.doesNotMatch(h, /Grondslag voor dit toetskader/, k);
      } else {
        assert.match(einde, /<td class="num">Open<\/td>/, k);
        assert.doesNotMatch(einde, /€/, k);
      }
    }
  }
});

test('Knab leidt het toetsinkomen van Getijwerk af met de eigen weging, controlejaar en het NHG-plafond', () => {
  const d = perKader(demoRecords().find(d => d.id === 'dos_demo_bijzonder_getijwerk'), 'KNAB');
  const r = bereken(d);
  assert.ok(d.ondernemingen.length >= 10);
  const h = renderRekenUitkomst(d, r);
  assert.doesNotMatch(h, /reken-inkomen-scroll|Inkomenstabel doorbladeren/);
  const grondslag = h.split('id="reken-grondslag-titel"')[1].split('id="reken-controles-titel"')[0];
  const controles = h.split('id="reken-controles-titel"')[1];
  assert.match(grondslag, /Gewogen inkomen 1-3-4.*€ 186\.150/s);
  assert.match(controles, /Gewoon gemiddelde \(1-1-1\) \+ 10%.*€ 213\.180/s);
  assert.match(controles, /Inkomen na toets lopend jaar.*€ 168\.233/s);
  assert.match(controles, /Maximaal 20% boven het NHG-inkomen.*€ 190\.760/s);
  assert.match(controles, /€ 122\.666 \+ € 45\.567.*€ 168\.233/s);
});

test('Een gekozen startersperiode toont de gebruikte maanden, het maandbedrag, de jaarbasis en de factor', () => {
  const d = perKader(demoRecords().find(d => d.id === 'dos_demo_elamrani'), 'KNAB');
  d.instellingen.startersmethode = { toepassen: 'ja', periode: '12' };
  const h = renderDossierVaststelling(d, bereken(d));
  assert.match(h, /Periode ondernemerschap in de berekening.*12 maanden.*Gemiddeld ondernemersinkomen per maand.*€ 3\.983,33/s);
  assert.match(h, /herleid naar een jaar.*€ 47\.800.*× factor 80%.*€ 38\.240/s);
  assert.doesNotMatch(h, /Maximaal 20% boven het NHG-inkomen/);
});

test('Een afzonderlijke inkomensverklaring blijft zichtbaar bij een open berekening, ook binnen de analyse', () => {
  const d = beleidsvoorbeeldVoor('BUNQ');
  d.ib = {};
  Object.assign(d.beleidsinvoer.BUNQ, { ikvBedrag: 180000, ikvOpsteller: 'Raadhuys', ikvDatum: '2026-09-10' });
  const r = bereken(d);
  assert.equal(r.rekenuitkomst.bedrag, null);
  assert.equal(r.beleid.bewijs.bedrag, 180000);
  const ander = perKader(d, 'ASN');
  const ha = renderRekenAnalyseDetail(d, rekenGrondslag(d, r), '', d, r);
  const hb = renderRekenAnalyseDetail(d, rekenGrondslag(ander));
  const titelIds = [...(ha + hb).matchAll(/id="(analyse-[^"]+-(?:grondslag|controles)-titel)"/g)].map(x => x[1]);
  assert.equal(new Set(titelIds).size, 4);
  for (const html of [renderDossierVaststelling(d, r), ha]) {
    assert.match(html, /reken-stap-eind.*?<td class="num">Open<\/td>.*?Bedrag op de inkomensverklaring.*?Raadhuys.*?€ 180\.000/s);
  }
});

test('ABN onderscheidt de startersafslag in Woonbeleid, de afgifte per bedrijf en een persoonlijke afwijking', () => {
  const d = perKader(dossier('ZIB-2026-0004'), 'ABN');
  const uitkomst = () => renderDossierVaststelling(d, bereken(d));
  assert.match(uitkomst(), /€ 25\.988[\s\S]*Grondslag voor afgifte[\s\S]*Rekentool: € 34\.650 \+ € 0 vóór startersafslag[\s\S]*Vastgesteld inkomen[\s\S]*€ 34\.650/);
  d.ondernemingen[0].afwijkend = { actief: true, bedrag: 29000, motivatie: 'Besluit per onderneming' };
  assert.match(uitkomst(), /Grondslag voor afgifte[\s\S]*Besluit per onderneming[\s\S]*Afwijkend vastgesteld inkomen[\s\S]*€ 29\.000/);
  d.afwijkend = { actief: true, bedrag: 27000, motivatie: 'Besluit op aanvragerniveau' };
  assert.match(uitkomst(), /Afwijkend vastgesteld inkomen[\s\S]*Besluit op aanvragerniveau[\s\S]*€ 27\.000/);
});
