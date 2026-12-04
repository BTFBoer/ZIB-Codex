import assert from 'node:assert/strict';
import test from 'node:test';
import { concernRecords } from '../public/js/data/demo-concern.js';
import { bereken, vergelijkKaders } from '../public/js/engine/index.js';
import { days360, extrapolatiefactor, parseISO } from '../public/js/engine/periods.js';
import { controleerSplitsing, splitsBoekjaar, splitsgrens } from '../public/js/engine/boekjaarsplitsing.js';
import { hoofduitkomst } from '../public/js/views/uitkomst.js';
import { blokkadeUitkomst } from '../public/js/fiatteringsuitkomst.js';
import { licentieSpecificatie } from '../scripts/voorbeelden/periodesplitsing-getijwerk.mjs';
import { demoRecords } from '../public/js/data/demo.js';
import { totalenJaar } from '../public/js/engine/financieel.js';

test('Expliciete nihilcijfers uit de bron vervangen oudere totalen en een lege post blijft herkenbaar', () => {
  const d = demoRecords().find((x) => x.id === 'dos_demo_vandalen');
  const o = d.ondernemingen.find((x) => x.parentId && x.jaren[2025]?.bzi);
  const j = o.jaren[2025];
  assert.ok(totalenJaar(j).aggVW && totalenJaar(j).aggBalans);
  j.balans = { liquideMiddelen: 0, evKapitaal: 0 };
  const uitOud = totalenJaar(j);
  j.vw = { vpb: 0 };
  assert.deepEqual(totalenJaar(j).vw, uitOud.vw);
  j.vw = { omzet: 0, overigeKosten: 0 };
  j.div = { managementFeeBetaald: 0, dividenduitkering: 0 };
  d.ib[2025].perOnd[o.id] = { loon: 0, dividend: 0 };
  const jaar = bereken(d).ondernemingen.find((a) => a.id === o.id).jaren[2025];
  assert.equal(jaar.winst.NW, 0);
  assert.equal(jaar.bal.TA, 0);
  assert.equal(jaar.aggVW || jaar.aggBalans, false);
  assert.equal(jaar.geldstroom.managementFeeBron, 0);
  assert.equal(jaar.geldstroom.internDividendBron, 0);
  assert.equal(totalenJaar({ balans: { klVPB: 0 } }).heeftBalans, false);
  assert.equal(totalenJaar({ vw: { fte: 0 } }).heeftVW, false);
});

test('Volledige boekjaren tot februari en volledige maanden volgen 30/360, ook in een schrikkeljaar', () => {
  for (const [van, tot] of [['2023-03-01', '2024-02-29'], ['2024-03-01', '2025-02-28'], ['2024-07-01', '2025-06-30'],
    ['2024-01-31', '2025-01-30'], ['2024-02-29', '2025-02-28']]) {
    assert.equal(days360(van, tot), 360);
    assert.equal(extrapolatiefactor(van, tot), 1);
    assert.equal(splitsgrens(van, tot), null);
  }
  assert.equal(days360('2025-01-01', '2025-02-28'), 60);
  assert.equal(days360('2025-02-28', '2025-02-28'), 1);
  assert.equal(parseISO('2025-02-29'), null);
});

test('18-maandsbron sluit post voor post op twee echte V&W’s en afzonderlijke balansdata aan', () => {
  const [d] = concernRecords();
  const o = d.ondernemingen.find((x) => x.id === licentieSpecificatie.onderneming);
  const origineel = structuredClone(o.jaren[2025]);
  const oorspronkelijkIB = structuredClone(d.ib);
  const open = bereken(d);
  assert.ok(open.bronpunten.some((p) => p.key === 'verlengdBoekjaar' && p.ondId === o.id));
  assert.equal(hoofduitkomst(open).bedrag, null);
  assert.ok(blokkadeUitkomst(d));
  const matrix = vergelijkKaders(d);
  assert.equal(matrix.length, 20);
  for (const rij of matrix) {
    assert.ok(!rij.fout, rij.id);
    assert.equal(rij.broncontroleOpen, true, rij.id);
    assert.equal(rij.vastgesteld, null, rij.id);
    const weging = rij.perRekenwijze.rijen.find((m) => m.toegepast);
    if (weging) assert.equal(weging.bedrag, rij.berekendToetsinkomen, rij.id);
  }
  assert.equal(splitsBoekjaar(o, 2025), true);
  assert.equal(splitsBoekjaar(o, 2025), false);
  assert.deepEqual(o.bronboekjaren[2025], origineel);
  assert.ok(controleerSplitsing(o, 2025).length > 0);
  for (const p of licentieSpecificatie.perioden) {
    Object.assign(o.jaren[Number(p.tot.slice(0, 4))], structuredClone(p), { div: { dividenduitkering: 0 } });
  }
  assert.deepEqual(controleerSplitsing(o, 2025), []);
  const r = bereken(d);
  const a = r.ondernemingen.find((x) => x.id === o.id);
  assert.equal(r.bronpunten.filter((p) => p.ondId === o.id).length, 0);
  assert.deepEqual([a.jaren[2024].winst.NW, a.jaren[2025].winst.NW], [10060, 28431]);
  assert.deepEqual([a.jaren[2024].bal.TA, a.jaren[2025].bal.TA], [28120, 58691]);
  assert.deepEqual(d.ib, oorspronkelijkIB);
  const naSplitsing = vergelijkKaders(d);
  for (const rij of naSplitsing) {
    assert.ok(!rij.fout, rij.id);
    assert.equal(rij.broncontroleOpen, false, rij.id);
    if (rij.bron === 'open') assert.equal(rij.vastgesteld, null, rij.id);
    if (rij.beleid?.methode === 'extern' && !rij.beleid.bewijs) assert.equal(rij.beleid.bedrag, null, rij.id);
  }
  assert.equal(naSplitsing.find((x) => x.id === 'ABN').bron, 'berekend');
  assert.equal(naSplitsing.find((x) => x.id === 'VENN').status, 'niet_akkoord');
  // De nettowinst blijft identiek als omzet en kosten beide 100 hoger zijn. De aansluiting vindt beide verschillen.
  o.jaren[2025].vw.omzet += 100;
  o.jaren[2025].vw.uitbesteedWerk += 100;
  assert.equal(controleerSplitsing(o, 2025).length, 2);
  assert.ok(bereken(d).bronpunten.some((p) => p.key === 'splitsing'));
});

test('Resultaten worden per rechtspersoon op overlap gecontroleerd en echte periodebedragen blijven behouden', () => {
  const [d] = concernRecords();
  const o = d.ondernemingen.find((x) => x.id === licentieSpecificatie.onderneming);
  o.jaren[2026].van = '2025-12-01';
  assert.ok(bereken(d).bronpunten.some((p) => p.key === 'dubbelePeriode' && p.ondId === o.id));
  o.jaren[2026].van = '2026-01-01';
  assert.ok(!bereken(d).bronpunten.some((p) => p.key === 'dubbelePeriode'));
  o.jaren[2024] = structuredClone(licentieSpecificatie.perioden[0]);
  assert.equal(splitsBoekjaar(o, 2025), false);
  assert.deepEqual(o.jaren[2024], licentieSpecificatie.perioden[0]);
});

test('De fiscale kwalificatie en cashflowkeuze blijven bij een splitsing herleidbaar op beide deelperioden', () => {
  const [d] = concernRecords();
  const o = d.ondernemingen.find((x) => x.id === licentieSpecificatie.onderneming);
  Object.assign(o.jaren[2025].div, { incidenteleLasten: 120, incidenteleLastenFiscaal: true, cashflowNietToepassen: true });
  assert.ok(splitsBoekjaar(o, 2025));
  for (const [i, p] of licentieSpecificatie.perioden.entries()) {
    const j = o.jaren[2024 + i];
    Object.assign(j, { balans: structuredClone(p.balans), vw: structuredClone(p.vw) });
    j.div.dividenduitkering = 0;
    j.div.incidenteleLasten = [40, 80][i];
  }
  assert.deepEqual(controleerSplitsing(o, 2025), []);
  delete o.jaren[2024].div.incidenteleLastenFiscaal;
  delete o.jaren[2024].div.cashflowNietToepassen;
  assert.equal(controleerSplitsing(o, 2025).length, 2);
});

test('Een aandelenoverdracht in een verlengd jaar blijft aan de juiste deelperiode en dividendbetaling gekoppeld', () => {
  for (const [datum, vroeg] of [['2024-10-01', true], ['2025-07-01', false]]) {
    const [d] = concernRecords();
    const o = d.ondernemingen.find((x) => x.id === licentieSpecificatie.onderneming);
    const j = o.jaren[2025];
    j.aandeelPct = 40;
    j.div.dividenduitkering = 100;
    j.aandelenwijziging = { datum, voorPct: 80, dividendVoor: 60, dividendNa: 40 };
    assert.ok(splitsBoekjaar(o, 2025));
    const gebeurtenis = o.jaren[vroeg ? 2024 : 2025].aandelenwijziging;
    assert.deepEqual(gebeurtenis, { datum, voorPct: 80 });
    assert.deepEqual([o.jaren[2024].aandeelPct, o.jaren[2025].aandeelPct], [vroeg ? 40 : 80, 40]);
    for (const [i, p] of licentieSpecificatie.perioden.entries()) {
      Object.assign(o.jaren[2024 + i], { vw: p.vw, balans: p.balans, div: { dividenduitkering: (vroeg ? [85, 15] : [25, 75])[i] } });
    }
    Object.assign(gebeurtenis, { dividendVoor: vroeg ? 60 : 35, dividendNa: vroeg ? 25 : 40 });
    assert.deepEqual(controleerSplitsing(o, 2025), []);
    gebeurtenis.dividendVoor -= 1;
    gebeurtenis.dividendNa += 1;
    assert.equal(controleerSplitsing(o, 2025).length, 1);
  }
});

test('Voorbeloning is een specificatie van het persoonlijke ROW. Een ontbrekend ROW en een ingevulde nul zijn onderscheidbaar', () => {
  const [d] = concernRecords();
  const id = 'ond_weide_ontwerp_bv';
  assert.equal(d.ib[2024].perOnd[id].voorbeloning, 9000);
  const metSpecificatie = bereken(d);
  delete d.ib[2024].perOnd[id].voorbeloning;
  assert.equal(bereken(d).toetsinkomen, metSpecificatie.toetsinkomen);
  d.ib[2024].perOnd[id].voorbeloning = 9000;
  delete d.ib[2024].row;
  assert.ok(bereken(d).bronpunten.some((p) => p.key === 'voorbeloning'));
  d.ib[2024].row = 0;
  assert.ok(!bereken(d).bronpunten.some((p) => p.key === 'voorbeloning'));
});
