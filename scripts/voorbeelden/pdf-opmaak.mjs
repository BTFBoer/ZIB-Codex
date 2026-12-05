// Opmaak van de documenten: stijlblad, omslag, inhoudsopgave en de financiële staten (4-kolommenopmaak).
import { eur, esc, datum, datumKort } from './pdf-basis.mjs';
import { monogram, woordmerk } from '../../public/js/views/merk.js';

export const VOETTEKST = 'Fictief oefendocument voor InCoyle · geen bestaande onderneming';
const cssTekst = (s) => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"');

export function stijlblad({ kopLinks, kopRechts }) {
  return `
@page { size: A4; margin: 24mm 18mm 21mm 24mm;
  @top-left { content: "${cssTekst(kopLinks)}"; font: 7.5pt Arial, sans-serif; color: #555; vertical-align: bottom; padding-bottom: 5mm; }
  @top-right { content: "${cssTekst(kopRechts)}"; font: 7.5pt Arial, sans-serif; color: #555; vertical-align: bottom; padding-bottom: 5mm; }
  @bottom-left { content: "${cssTekst(VOETTEKST)}"; font: 7.5pt Arial, sans-serif; color: #555; vertical-align: top; padding-top: 5mm; }
  @bottom-right { content: "Pagina " counter(page) " van " counter(pages); font: 7.5pt Arial, sans-serif; color: #555; vertical-align: top; padding-top: 5mm; }
}
@page :first { @top-left { content: none; } @top-right { content: none; } }
* { box-sizing: border-box; }
html { font-family: Arial, Helvetica, sans-serif; font-size: 9.2pt; color: #161616; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; }
p { margin: 0 0 2.4mm; line-height: 1.42; }
ul { margin: 0 0 2.4mm; padding-left: 5mm; line-height: 1.42; }
li { margin-bottom: 1mm; }
h1 { font-size: 13pt; font-weight: bold; margin: 0 0 5mm; padding-bottom: 1.6mm; border-bottom: 0.7pt solid #161616; position: relative; break-after: avoid; }
h2 { font-size: 10.4pt; font-weight: bold; margin: 6mm 0 2.2mm; position: relative; break-after: avoid; }
h3 { font-size: 9.2pt; font-weight: bold; margin: 4mm 0 1.6mm; break-after: avoid; }
h1 + h2 { margin-top: 0; }
section:not(.nieuw) > h1 { margin-top: 9mm; }
section.omslag + section > h1, .deel + h1 { margin-top: 0; }
.mk { position: absolute; left: 0; top: 0; font-size: 4pt; color: #fff; }
.nieuw { break-before: page; }
.houd { break-inside: avoid; }
.klein { font-size: 8pt; color: #444; }
.grijs { color: #555; }
.deel { font-size: 8pt; text-transform: uppercase; letter-spacing: 0.08em; color: #555; margin: 0 0 1.5mm; }

/* omslag */
.omslag { height: 247mm; display: flex; flex-direction: column; }
.omslag .adres { margin-top: 18mm; font-size: 10.5pt; line-height: 1.5; }
.omslag .adres .naam { font-size: 15pt; font-weight: bold; margin-bottom: 1.5mm; }
.omslag .titelblok { margin-top: 62mm; border-top: 1.5pt solid #C2995C; padding-top: 6mm; }
.omslag .titel { color: #0D2B23; font-size: 21pt; font-weight: bold; margin-bottom: 4mm; }
.omslag .rapport-merk { display: flex; align-items: center; gap: 2mm; color: #0D2B23; }
.omslag .incoyle-monogram { width: 7mm; height: 9mm; }
.omslag .incoyle-woordmerk { width: 23mm; height: 8mm; }
.omslag .periode { font-size: 11pt; margin-bottom: 1.5mm; }
.omslag .eenheid { font-size: 10pt; color: #444; }
.omslag .onder { margin-top: auto; font-size: 8.3pt; color: #333; border: 0.6pt solid #888; padding: 3.5mm 4mm; line-height: 1.45; }
.omslag .gegevens { margin-top: 10mm; font-size: 9pt; color: #333; }
.omslag .gegevens td { padding: 0.6mm 6mm 0.6mm 0; }

/* inhoudsopgave */
table.toc { width: 100%; border-collapse: collapse; margin-top: 2mm; }
table.toc td { padding: 1.5mm 0; vertical-align: bottom; }
table.toc td.nr { width: 9mm; }
table.toc td.pg { width: 14mm; text-align: right; }
table.toc tr.deelkop td { padding-top: 5mm; font-weight: bold; text-transform: uppercase; font-size: 8.3pt; letter-spacing: 0.06em; color: #444; }
table.toc td.titel span { background: #fff; padding-right: 1.5mm; }
table.toc td.titel { background-image: radial-gradient(circle, #999 0.45px, transparent 0.6px); background-size: 4px 4px; background-repeat: repeat-x; background-position: 0 calc(100% - 3px); }

/* financiële staten */
table.staat { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
table.staat col.gat { width: 5mm; }
table.staat col.bi { width: 23mm; }
table.staat col.bo { width: 25mm; }
table.staat th { font-weight: bold; text-align: right; padding: 0 0 1.2mm; font-size: 8.6pt; vertical-align: bottom; }
table.staat th.lab { text-align: left; }
table.staat thead tr:last-child th { border-bottom: 0.6pt solid #161616; }
table.staat thead tr.sub th { font-weight: normal; color: #555; font-size: 7.8pt; border-bottom: 0; padding-top: 0; }
table.staat td { padding: 0.95mm 0; vertical-align: bottom; line-height: 1.25; }
table.staat td.b { text-align: right; white-space: nowrap; }
table.staat tr.kop td { font-weight: bold; text-transform: uppercase; font-size: 8.2pt; letter-spacing: 0.06em; padding-top: 4.5mm; color: #333; }
table.staat tr.kop:first-child td { padding-top: 2mm; }
table.staat tr.blok td { font-weight: bold; padding-top: 2.6mm; }
table.staat tr.item td.lab { padding-left: 3mm; }
/* Lijnen onder een bedrag tekenen we met ::after, zodat de bedragen in een rij op dezelfde hoogte blijven staan. */
table.staat td.onder, table.staat tr.eind td.o, table.staat tr.sub td.o { position: relative; }
table.staat td.onder::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; border-bottom: 0.5pt solid #161616; }
/* Ook de lijn boven een (sub)totaal is een pseudo-element: een echte rand verschuift de bedragen in de rij erboven. */
table.staat tr.sub td.o::before { content: ''; position: absolute; left: 0; right: 0; top: 0; border-top: 0.5pt solid #161616; }
table.staat tr.sub td { font-weight: bold; padding-top: 1.4mm; }
table.staat tr.eind td { font-weight: bold; padding-top: 2.4mm; }
table.staat tr.eind td { padding-bottom: calc(0.95mm + 2.4pt); }
table.staat tr.eind td.o::before { content: ''; position: absolute; left: 0; right: 0; top: 0; border-top: 0.6pt solid #161616; }
table.staat tr.eind td.o::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; border-bottom: 2.2pt double #161616; }
table.staat tr.leeg td { height: 3mm; padding: 0; }
table.staat tr.waarvan td { font-style: italic; color: #444; font-size: 8.4pt; }
table.staat tr.waarvan td.lab { padding-left: 6mm; }
table.staat tr.groep1 td { font-weight: bold; padding-top: 2.6mm; }
table.staat tr.enkel td { padding-top: 1.4mm; }
table.staat tr.som td.lab { padding-left: 3mm; }
table.staat tr.kop + tr.groep1 td, table.staat tr.kop + tr.blok td { padding-top: 1.2mm; }
.voetnoot { font-size: 8pt; color: #444; margin-top: 3mm; }
.kader p:last-child { margin-bottom: 0; }
h2.vervolg { margin-top: 0; }
table.tab td.pc, table.tab th.pc { text-align: right; white-space: nowrap; }
table.tab.vol { width: 100%; }
.twee { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; }

/* toelichtingstabellen */
table.tab { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; margin: 1mm 0 3.5mm; break-inside: avoid; }
table.tab th { font-weight: bold; text-align: right; font-size: 8.3pt; padding: 0 0 1.1mm 2mm; border-bottom: 0.6pt solid #161616; vertical-align: bottom; }
table.tab th.lab { text-align: left; padding-left: 0; }
table.tab td { padding: 0.85mm 0 0.85mm 2mm; vertical-align: bottom; line-height: 1.25; }
table.tab td.lab { padding-left: 0; }
table.tab td.b { text-align: right; white-space: nowrap; }
table.tab td.t { text-align: right; }
table.tab td.tl, table.tab th.tl { text-align: left; }
table.tab tr.sub td { border-top: 0.5pt solid #161616; font-weight: bold; }
table.tab tr.eind td { border-top: 0.6pt solid #161616; border-bottom: 2.2pt double #161616; font-weight: bold; }
table.tab tr.kop td { font-weight: bold; padding-top: 2.4mm; }
table.tab tr.det td.lab { padding-left: 4mm; color: #333; }
table.tab tr.det td { font-size: 8.5pt; color: #333; }
table.tab.smal { width: 72%; }
table.tab.boven td { vertical-align: top; }
table.tab.bestandslijst { break-inside: auto; }
table.tab.bestandslijst tr { break-inside: avoid; }
table.tab.half { width: 60%; }

/* structuur */
.boom { margin: 1mm 0 3mm; line-height: 1.5; }
.boom div { position: relative; }
.boom .tak { color: #777; }
.kader { border: 0.6pt solid #999; padding: 3mm 4mm; margin: 2mm 0 4mm; }
.handtekening { margin-top: 8mm; }
.handtekening td { padding: 1mm 10mm 1mm 0; vertical-align: top; }
.lijn { display: inline-block; width: 60mm; border-bottom: 0.5pt solid #999; height: 9mm; }
dl.gegevens { display: grid; grid-template-columns: 46mm 1fr; gap: 1.1mm 3mm; margin: 0 0 3mm; }
dl.gegevens dt { color: #444; }
dl.gegevens dd { margin: 0; }
`;
}

export function document({ titel, kopLinks, kopRechts, body }) {
  // Een zin die eindigt op een naam als "Holding B.V." krijgt geen tweede punt.
  const tekst = body.replace(/([A-Za-z])\.\.(?=[\s<]|$)/g, '$1.');
  return `<!doctype html>
<html lang="nl"><head><meta charset="utf-8"><title>${esc(titel)}</title>
<style>${stijlblad({ kopLinks, kopRechts })}</style></head>
<body>
${tekst}
</body></html>`;
}

// Sectiekop met merkteken voor de proefdruk.
export function kop(niveau, nr, tekst, toc) {
  const mk = toc === null && nr !== undefined ? `<span class="mk">@@S${nr}@@</span>` : '';
  return `<h${niveau}>${mk}${esc(tekst)}</h${niveau}>`;
}

export function omslag({ naam, merk = false, adresRegels, titel, periode, eenheid = "bedragen in euro's", gegevens = [], onder }) {
  const afzender = merk ? `<div class="rapport-merk" role="img" aria-label="InCoyle">${monogram()}${woordmerk()}</div>` : esc(naam);
  return `<section class="omslag">
  <div class="adres"><div class="naam">${afzender}</div>${adresRegels.map((r) => `<div>${esc(r)}</div>`).join('')}</div>
  <div class="titelblok"><div class="titel">${esc(titel)}</div><div class="periode">${esc(periode)}</div><div class="eenheid">${esc(eenheid)}</div>
  ${gegevens.length ? `<table class="gegevens">${gegevens.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table>` : ''}</div>
  <div class="onder">${onder}</div>
</section>`;
}

// items: [{ deel: 'Rapport' } | { nr, titel }]
export function inhoudsopgave(items, toc) {
  let teller = 0;
  const rijen = items.map((it) => {
    if (it.deel) return `<tr class="deelkop"><td colspan="3">${esc(it.deel)}</td></tr>`;
    teller += 1;
    const pg = toc ? (toc.get(it.nr) ?? '') : '00';
    return `<tr><td class="nr">${teller}</td><td class="titel"><span>${esc(it.titel)}</span></td><td class="pg">${pg}</td></tr>`;
  }).join('\n');
  return `<section class="nieuw"><h1>Inhoudsopgave</h1><table class="toc">${rijen}</table></section>`;
}

// ---------- financiële staat ----------
// koppen: ['31 december 2025', '31 december 2024'] (1 of 2 kolommen); subkoppen optioneel.
// rijen: { t: 'kop'|'blok'|'item'|'enkel'|'sub'|'eind'|'leeg'|'waarvan', label, w: [huidig, vorig], totaal: [..], onder: bool }
export function staat(koppen, rijen, { subkoppen } = {}) {
  const n = koppen.length;
  const cols = ['<col>'];
  for (let i = 0; i < n; i++) { if (i > 0) cols.push('<col class="gat">'); cols.push('<col class="bi">', '<col class="bo">'); }
  const kopCellen = koppen.map((k, i) => `${i > 0 ? '<th></th>' : ''}<th colspan="2">${k}</th>`).join('');
  const subCellen = subkoppen ? `<tr class="sub"><th class="lab"></th>${subkoppen.map((k, i) => `${i > 0 ? '<th></th>' : ''}<th colspan="2">${esc(k)}</th>`).join('')}</tr>` : '';
  const body = rijen.map((r) => {
    if (r.t === 'leeg') return `<tr class="leeg"><td colspan="${1 + 3 * n - 1}"></td></tr>`;
    if (r.t === 'kop' || r.t === 'blok') return `<tr class="${r.t}"><td class="lab" colspan="${1 + 3 * n - 1}">${esc(r.label)}</td></tr>`;
    const cellen = [];
    for (let i = 0; i < n; i++) {
      if (i > 0) cellen.push('<td></td>');
      const w = r.w?.[i];
      const tot = r.totaal?.[i];
      if (r.t === 'item' || r.t === 'waarvan') {
        const leeg = w === undefined || w === null;
        cellen.push(`<td class="b i${r.onder ? ' onder' : ''}">${leeg ? '' : eur(w)}</td>`);
        cellen.push(`<td class="b o">${tot === undefined || tot === null ? '' : eur(tot)}</td>`);
      } else {
        cellen.push('<td class="b i"></td>');
        cellen.push(`<td class="b o">${w === undefined || w === null ? '' : eur(w)}</td>`);
      }
    }
    return `<tr class="${r.t}"><td class="lab">${esc(r.label)}</td>${cellen.join('')}</tr>`;
  }).join('\n');
  return `<table class="staat"><colgroup>${cols.join('')}</colgroup>
<thead><tr><th class="lab"></th>${kopCellen}</tr>${subCellen}</thead>
<tbody>${body}</tbody></table>`;
}

// ---------- toelichtingstabel ----------
// kolommen: [{ kop, bedrag?: true, breedte?: '30mm', tekst?: true }]
// rijen: { c: [...], s?: 'sub'|'eind'|'kop'|'det' }
export function tabel(kolommen, rijen, { klasse = '' } = {}) {
  const cols = kolommen.map((k) => `<col${k.breedte ? ` style="width:${k.breedte}"` : ''}>`).join('');
  const th = kolommen.map((k, i) => `<th class="${i === 0 ? 'lab' : (k.links ? 'tl' : '')}">${k.kop ?? ''}</th>`).join('');
  const tr = rijen.map((r) => {
    if (r.s === 'kop') return `<tr class="kop"><td class="lab" colspan="${kolommen.length}">${esc(r.c[0])}</td></tr>`;
    const td = kolommen.map((k, i) => {
      const v = r.c[i];
      if (i === 0) return `<td class="lab">${esc(v)}</td>`;
      if (k.bedrag) return `<td class="b">${typeof v === 'number' ? eur(v) : esc(v ?? '')}</td>`;
      return `<td class="${k.links ? 'tl' : 't'}">${esc(v ?? '')}</td>`;
    }).join('');
    return `<tr class="${r.s || ''}">${td}</tr>`;
  }).join('\n');
  return `<table class="tab ${klasse}"><colgroup>${cols}</colgroup><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table>`;
}

// Groepsstructuur als ingesprongen lijst (tekst met '>' en inspringing per 4 spaties).
export function boom(tekst) {
  const regels = String(tekst || '').split('\n').filter((r) => r.trim());
  return `<div class="boom">${regels.map((r) => {
    const insp = r.match(/^\s*/)[0].length;
    const niveau = Math.round(insp / 4);
    const inhoud = r.trim().replace(/^>\s*/, '');
    const tak = r.trim().startsWith('>') ? '<span class="tak">└ </span>' : '';
    return `<div style="padding-left:${niveau * 6}mm">${tak}${esc(inhoud)}</div>`;
  }).join('')}</div>`;
}

export const kolomkop = {
  balans: (iso, opening) => (opening ? `${datum(iso)}<br><span style="font-weight:normal">(${opening})</span>` : datum(iso)),
  periode: (p) => {
    const vol = p.van.slice(5) === '01-01' && p.tot.slice(5) === '12-31';
    if (vol) return p.tot.slice(0, 4);
    if (p.maanden === 12) return `${p.van.slice(0, 4)}/${p.tot.slice(0, 4)}`;
    return `${datumKort(p.van)} t/m<br>${datumKort(p.tot)}`;
  },
};
