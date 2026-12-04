import assert from 'node:assert/strict';
import test from 'node:test';
import { beleidsvoorbeeldVoor, demoRecords } from '../public/js/data/demo.js';
import { bereken, vergelijkDossierVoorKader, vergelijkKaders } from '../public/js/engine/index.js';
import { rekenGrondslag } from '../public/js/engine/reken-grondslag.js';
import { begrensBoxen } from '../public/js/engine/toetsinkomen.js';

const dossiers = demoRecords().filter(d => d.type === 'dossier');
const getijwerk = dossiers.find(d => d.id.endsWith('getijwerk'));
const jaren = [2023, 2024, 2025];

test('Het werkelijke aangifteloon van Brinkhof telt één keer op groepsniveau in de zakelijke jaarinkomens', () => {
  const bron = dossiers.find(d => d.nummer === 'ZIB-2026-0130');
  const gevallen = [
    ['NHG', 164096, 0], ['ASN', 159629, 6166], ['KNAB', 168821.75, 4442.25], ['OPT', 0, 0],
  ];
  for (const [kader, box1, box2] of gevallen) {
    const r = bereken(vergelijkDossierVoorKader(bron, kader));
    assert.deepEqual(jaren.map(y => r.inkomen.groepsloon.perJaar[y].loon), [149040, 168540, 174708], kader);
    assert.equal(r.inkomen.groepsloon.perJaar[2026].aanvulling, 106920);
    assert.equal(r.rekenuitkomst.box1, box1, kader);
    assert.equal(r.rekenuitkomst.box2, box2, kader);
    assert.equal(r.rekenuitkomst.bedrag, box1 + box2, kader);
  }
});

test('De periode en toedeling van het groepsloon bepalen of een uitsplitsing per BV nodig is', () => {
  const d = structuredClone(vergelijkDossierVoorKader(dossiers.find(x => x.nummer === 'ZIB-2026-0130'), 'NHG'));
  const loon = d.ib[2023].dgaGezamenlijk;
  const bedrijf = d.ondernemingen[0];
  const persoonlijk = d.ib[2023].perOnd[bedrijf.id];
  persoonlijk.loon = loon.loon;
  persoonlijk.bijtelling = loon.bijtelling;
  assert.equal(bereken(d).rekenuitkomst.box1, 164096);
  assert.equal(bereken(d).inkomen.groepsloon.perJaar[2023], undefined);
  persoonlijk.loon -= 1000;
  assert.equal(bereken(d).rekenuitkomst.bedrag, null);
  assert.ok(bereken(d).bronpunten.some(p => p.jaar === 2023 && /uitsplitsing/.test(p.tekst)));
  delete persoonlijk.loon;
  loon.tot = '2023-06-30';
  assert.equal(bereken(d).rekenuitkomst.bedrag, null);
  loon.tot = '2023-12-31';
  bedrijf.jaren[2023].meetellen = false;
  assert.equal(bereken(d).rekenuitkomst.bedrag, null);
  assert.ok(bereken(d).bronpunten.some(p => p.jaar === 2023 && /uitgesloten/.test(p.tekst)));
});

test('De bijtelling op gezamenlijk salaris volgt het kader en een expliciet nuljaar telt mee in het gemiddelde', () => {
  const d = structuredClone(dossiers.find(x => x.nummer === 'ZIB-2026-0130'));
  Object.assign(d.ib[2023].dgaGezamenlijk, { loon: 0, bijtelling: 0 });
  Object.assign(d.ib[2024].dgaGezamenlijk, { loon: 120000, bijtelling: 24000 });
  Object.assign(d.ib[2025].dgaGezamenlijk, { loon: 120000, bijtelling: 24000 });
  const nhg = bereken(vergelijkDossierVoorKader(d, 'NHG'));
  assert.deepEqual(jaren.map(y => nhg.inkomen.groepsloon.perJaar[y].inkomen), [0, 120000, 96000]);
  assert.equal(nhg.rekenuitkomst.box1, 72000);
  const asn = bereken(vergelijkDossierVoorKader(d, 'ASN'));
  assert.deepEqual(jaren.map(y => asn.inkomen.groepsloon.perJaar[y].inkomen), [0, 120000, 114000]);
  delete d.ib[2023].dgaGezamenlijk.loon;
  assert.equal(bereken(vergelijkDossierVoorKader(d, 'NHG')).rekenuitkomst.bedrag, null);
});

test('Eén bekende winst maakt de ontbrekende twee aangiftejaren en het DGA-loon niet tot nul', () => {
  const d = dossiers.find(x => x.nummer === 'ZIB-2026-0134');
  for (const kader of ['ABN', 'ASN', 'KNAB', 'NHG', 'OPT']) {
    const r = bereken(vergelijkDossierVoorKader(d, kader));
    assert.equal(r.rekenuitkomst.bedrag, null, kader);
    assert.deepEqual(r.ontbrekendeInkomensbronnen.filter(p => p.key === 'jaarinkomensbron').map(p => p.jaar), [2021, 2022], kader);
    assert.deepEqual(r.ontbrekendeInkomensbronnen.filter(p => p.key === 'groepLoonbron').map(p => p.jaar), [2021, 2022, 2023], kader);
  }
});

test('Eindbedragen uit berekening, vergelijking en rekengrondslag sluiten voor alle toetskaders en oefendossiers tot op de cent aan', () => {
  assert.equal(getijwerk.ondernemingen.length, 14);
  for (const d of dossiers) {
    const rijen = vergelijkKaders(d);
    assert.equal(rijen.length, 20);
    for (const rij of rijen) {
      const casus = `${d.nummer} · ${rij.id}`;
      assert.equal(rij.fout, undefined, casus);
      const ikv = vergelijkDossierVoorKader(d, rij.id);
      const r = bereken(ikv);
      const detail = rekenGrondslag(ikv, r).uitkomst;
      const { bedrag, box1, box2 } = r.rekenuitkomst;
      assert.deepEqual(rij.rekenuitkomst, r.rekenuitkomst, casus);
      assert.deepEqual(detail.rekenuitkomst, r.rekenuitkomst, casus);
      assert.deepEqual([rij.berekendToetsinkomen, rij.box1, rij.box2], [bedrag, box1, box2], casus);
      if (bedrag === null) {
        assert.deepEqual([box1, box2], [null, null], casus);
      } else {
        assert.ok([box1, box2].every(Number.isFinite), casus);
        assert.equal(Math.round(box1 * 100) + Math.round(box2 * 100), Math.round(bedrag * 100), casus);
      }
    }
  }
});

// Gebruik de bestaande holding. De balans sluit ieder jaar. Het dividend in de IB-aangifte
// sluit aan op Diversen. De V&W bevat het loon, de omzet en de kosten.
function holding(kader) {
  const d = structuredClone(vergelijkDossierVoorKader(getijwerk, kader));
  d.ondernemingen = d.ondernemingen.filter(o => o.id === 'ond_weide_beheer');
  const [o] = d.ondernemingen;
  o.startdatum = '2010-01-01';
  d.loondienst = {};
  d.instellingen.controlejaar = false;
  d.ib = {};
  for (const [i, y] of jaren.entries()) {
    const dividend = 1000 * (i + 1);
    o.jaren[y] = { status: 'definitief', balans: { liquideMiddelen: 120000, evKapitaal: 10000, evWinstreserve: 90000, klCrediteuren: 20000 },
      vw: { omzet: 140000, salarisDGA: 50000, overigeKosten: 10000 }, div: { dividenduitkering: dividend } };
    d.ib[y] = { perOnd: { [o.id]: { loon: 50000, dividend, bijtelling: 0 } } };
  }
  return d;
}

test('Uitgevinkte historische bedrijfsjaren leveren geen box 1 of box 2, persoonlijk ROW telt afzonderlijk', () => {
  for (const kader of ['NHG', 'ASN', 'KNAB', 'OPT']) {
    const d = holding(kader);
    const [o] = d.ondernemingen;
    for (const jaar of jaren) {
      o.jaren[jaar].meetellen = false;
      d.ib[jaar].row = 10000;
    }
    const r = bereken(d);
    const bedragen = Object.values(r.inkomen.perOnderneming[0].jaren);
    assert.deepEqual(bedragen, [0, 0, 0], kader);
    assert.deepEqual([r.rekenuitkomst.box1, r.rekenuitkomst.box2, r.rekenuitkomst.bedrag], [10000, 0, 10000], kader);
  }
});

test('Knab plaatst dividend in box 2 volgens de bindende 1-3-4-weging, het laatste jaar en het gezamenlijke plafond', () => {
  const d = holding('KNAB');
  const [o] = d.ondernemingen;
  const delen = () => {
    const { box1, box2, bedrag } = bereken(d).rekenuitkomst;
    return [box1, box2, bedrag];
  };
  assert.deepEqual(delen(), [50000, (1000 + 3 * 2000 + 4 * 3000) / 8, 52375]);
  d.ib[2025].perOnd[o.id].dividend = 500;
  o.jaren[2025].div.dividenduitkering = 500;
  assert.deepEqual(delen(), [50000, 500, 50500]);
  d.loondienst = { actueelPct: 80, urenPerWeek: 32, loonJaar: 40000 };
  const grens = 1.2 * (0.30 * 40000);
  assert.deepEqual(delen(), [14257.43, 142.57, grens]);
  assert.match(bereken(d).rekenuitkomst.verdeling, /naar verhouding/);
});

test('NHG geeft dezelfde bronvraag bij een ontbrekend loonjaar in de directe route als in de vergelijking', () => {
  const d = holding('NHG');
  const [o] = d.ondernemingen;
  delete o.jaren[2024].vw.salarisDGA;
  delete d.ib[2024].perOnd[o.id].loon;
  const [rij] = vergelijkKaders(d, ['NHG']);
  assert.equal(bereken(d).rekenuitkomst.bedrag, null);
  assert.equal(rij.berekendToetsinkomen, null);
  assert.match(rij.ontbrekendeRekeninvoer, /loon.*2024/i);
  d.ib[2024].perOnd[o.id].loon = 0;
  assert.ok(bereken(d).rekenuitkomst.bedrag > 0);
});

for (const [omschrijving, dividenden, verwacht] of [
  ['wisselend dividend', [30000, 45000, 60000], [50625, 9375]],
  ['dividend dat zelf boven het plafond ligt', [70000, 70000, 70000], [60000, 0]],
]) {
  test(`Knab begrenst bij ${omschrijving} de combinatie van meegewogen dividend en overwinst per BV`, () => {
    const d = holding('KNAB');
    const [o] = d.ondernemingen;
    for (const [i, jaar] of jaren.entries()) {
      d.ib[jaar].perOnd[o.id].dividend = dividenden[i];
      o.jaren[jaar].div.dividenduitkering = dividenden[i];
    }
    d.instellingen.box2Route = 'combinatie';
    const r = bereken(d);
    const [p] = r.inkomen.perOnderneming;
    assert.equal(r.ondernemingen[0].box2.capCombinatie, 60000);
    assert.deepEqual([p.dividendToets, p.box2], verwacht);
    assert.deepEqual([r.rekenuitkomst.box1, r.rekenuitkomst.box2, r.rekenuitkomst.bedrag], [50000, 60000, 110000]);
    d.instellingen.box2Route = 'route1';
    const { box1, box2 } = bereken(d).rekenuitkomst;
    assert.deepEqual([box1, box2], [50000, p.dividendGewogen]);
  });
}

test('Optimaal houdt de dubbele balanstoets bij de onderneming en het volledige toetsbare DGA-loon in box 1', () => {
  const d = holding('OPT');
  const [o] = d.ondernemingen;
  for (const [i, y] of jaren.entries()) {
    // De BV heeft voldoende werkkapitaal. Het eigen vermogen bestaat geheel uit gestort kapitaal.
    // De uitkeerbare ruimte bestaat uit het al uitgekeerde gemiddelde dividend van € 2.000.
    o.jaren[y].balans = { liquideMiddelen: 450000, evKapitaal: 400000, klCrediteuren: 50000 };
    o.jaren[y].vw.vpb = 0;
    o.jaren[y].vw.omzet = 50000 + 10000 + [30000, 40000, 50000][i];
  }
  const r = bereken(d);
  const [bv] = r.inkomen.optimaal.uitkeerbaar;
  assert.deepEqual([bv.gewogen, bv.capaciteit, bv.over], [43333.33, 2000, 41333.33]);
  assert.deepEqual([r.rekenuitkomst.box1, r.rekenuitkomst.box2, r.rekenuitkomst.bedrag], [50000, 2000, 52000]);
});

test('Optimaal begrenst het meegewogen dividend van ieder minderheidsbelang vóór de afslag op dossierniveau', () => {
  const d = holding('OPT');
  const [beheer] = d.ondernemingen;
  const deelneming = structuredClone(getijwerk.ondernemingen.find(o => o.id === 'ond_weide_planning'));
  d.ondernemingen.push(deelneming);
  const dividenden = [48700, 51300, 22360];
  for (const [i, jaar] of jaren.entries()) {
    const loon = 120000 - dividenden[i];
    beheer.jaren[jaar].vw = { omzet: loon + 10000, salarisDGA: loon, overigeKosten: 10000, resultaatDeelnemingen: dividenden[i] };
    beheer.jaren[jaar].div = { dividenduitkering: 0 };
    d.ib[jaar].perOnd[beheer.id] = { loon, bijtelling: 0, dividend: 0 };
  }
  const r = bereken(d);
  const p = r.inkomen.perOnderneming.find(o => o.id === deelneming.id);
  assert.deepEqual(Object.values(p.dividendPerJaar), dividenden);
  assert.equal(p.box2, 22360);
  const gewogenDividend = (48700 + 2 * 51300 + 3 * 22360) / 6;
  assert.equal(r.inkomen.optimaal.naC, 120000);
  assert.equal(r.inkomen.optimaal.reductie.toFixed(2), (gewogenDividend - 22360).toFixed(2));
  assert.equal(r.rekenuitkomst.bedrag, Math.round(120000 - gewogenDividend + 22360));
  assert.equal(r.rekenuitkomst.box2, 22360);
});

test('Afronding van het totaal behoudt een afzonderlijk berekend dividend inclusief centen', () => {
  assert.deepEqual(begrensBoxen(184067, 136016 + 2 / 3, 48050), { box1: 136017, box2: 48050, verdeling: null });
  assert.deepEqual(begrensBoxen(1500.13, 1000, 500.125), { box1: 1000, box2: 500.13, verdeling: null });
  assert.deepEqual(begrensBoxen(null, 0, 0), { box1: null, box2: null, verdeling: null });
});

test('ABN houdt een onderbouwd verlies zichtbaar op de juiste box vóór het oordeel over afgifte', () => {
  const d = vergelijkDossierVoorKader(beleidsvoorbeeldVoor('ANALYSE'), 'ABN');
  const [o] = d.ondernemingen;
  for (const y of jaren) {
    d.ib[y].perOnd[o.id].sfw = -30000;
    o.jaren[y].vw = { omzet: 300000, overigeKosten: 330000 };
  }
  const r = bereken(d);
  assert.deepEqual([r.rekenuitkomst.box1, r.rekenuitkomst.box2, r.rekenuitkomst.bedrag], [-33300, 0, -33300]);
  assert.equal(r.vastgesteld, 0);
});

test('ABN verticaal verrekent negatief resultaat uit overige werkzaamheden met het box 2-inkomen', () => {
  const d = structuredClone(vergelijkDossierVoorKader(getijwerk, 'ABN'));
  d.ondernemingen = d.ondernemingen.filter(o => o.id === 'ond_weide_beheer');
  const [o] = d.ondernemingen;
  d.abnGroep = { minderheidsdividendInWinst: false, nettowinstExclusiefDeelnemingen: true,
    overwinstMeenemen: true, uitkeringsruimteMaximeren: true };
  d.instellingen.abnVaststelling = 'verticaal';
  for (const [i, y] of jaren.entries()) {
    const loon = 73000 + 1000 * i;
    const dividend = [39900, 42000, 45800][i];
    d.ib[y].perOnd = { [o.id]: { loon, dividend } };
    d.ib[y].dgaGezamenlijk = { loon, bijtelling: 0 };
    d.ib[y].row = -90000;
    o.jaren[y].geldstromen = { dividendPriveBruto: dividend, totaalOntvangenDividend: 0 };
  }
  const [rij] = vergelijkKaders(d, ['ABN']);
  assert.deepEqual([rij.box1, rij.box2, rij.berekendToetsinkomen], [-16000, 1014696, 998696]);
});
