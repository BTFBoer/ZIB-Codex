// Maakt de PDF-documenten bij de bijzondere groepsvoorbeelden uit model.json:
//   - per onderneming per jaar een enkelvoudige jaarrekening (2023-2025 en de korte boekjaren van voorbeeld 1);
//   - per onderneming de tussentijdse cijfers 2026 (voorbeeld 5: de definitieve jaarrekening 2025/2026);
//   - voor de voorbeelden met een consolidatie ook de geconsolideerde jaarrekening per jaar;
//   - "Overzicht voorbeelddossiers.pdf".
// Gebruik: node scripts/voorbeelden/pdf.mjs [--voorbeeld <sleutel>] [--filter <tekst>] [--html] [--gelijktijdig 4]
//          [--model <pad naar model.json>] [--uit <map>] [--geen-overzicht] [--alleen-overzicht]
// De HTML-tussenbestanden komen in de map pdf-werk naast de uitvoermap.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { maakPdf, verwerk, pdfPaginas } from './pdf-basis.mjs';
import { bouwContext, enkelvoudigHtml, titelVan, periodeVan, persoonNaam } from './pdf-jaarrekening.mjs';
import { tekstenVoor } from './pdf-teksten.mjs';
import { bouwConsContext, geconsolideerdHtml, titelCons } from './pdf-geconsolideerd.mjs';
import { maakOverzicht } from './pdf-overzicht.mjs';
import { periodespecificatieHtml } from './pdf-periodespecificatie.mjs';

const hier = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(hier, '..', '..');
const arg = (naam, std) => { const i = process.argv.indexOf(naam); return i > 0 ? process.argv[i + 1] : std; };
const vlag = (naam) => process.argv.includes(naam);

export const MODEL = path.resolve(arg('--model', path.join(repo, '..', 'voorbeeldjaarrekeningen', 'model.json')));
export const UIT = path.resolve(arg('--uit', path.dirname(MODEL)));
const WERK = path.join(path.dirname(UIT), 'pdf-werk');

export function mapNaam(v) {
  const a = v.aanvrager;
  const achternaam = [a.tussenvoegsel, a.achternaam].filter(Boolean).join(' ');
  return `${v.nummer} ${achternaam.charAt(0).toUpperCase()}${achternaam.slice(1)}`;
}
export const bestandsNaam = (naam, titel) => `${naam} - ${titel}`.replace(/\//g, '-').replace(/[<>:"\\|?*]/g, '') + '.pdf';

/** Alle documenten per voorbeeld, in een vaste volgorde: { v, soort, o|cons, y, titel, map, bestand }. */
export function documentenLijst(m) {
  const lijst = [];
  for (const v of m.voorbeelden) {
    const map = mapNaam(v);
    // Ondernemingen van boven naar beneden: holding eerst.
    const volgorde = [...v.ondernemingen].sort((a, b) => diepte(v, a) - diepte(v, b));
    for (const o of volgorde) {
      for (const p of o.perioden) {
        const y = p.sleutel;
        if (y < (v.jaarstukkenVanaf ?? 2023)) continue;
        const soort = p.status === 'tussentijds' ? 'tussentijds' : 'enkelvoudig';
        const titel = soort === 'tussentijds' ? `Tussentijdse cijfers ${p.tot.slice(0, 4)}` : `Jaarrekening ${jaar(p)} (enkelvoudig)`;
        lijst.push({ v, soort, o, y, titel, map, bestand: bestandsNaam(o.naam, titel) });
      }
    }
    for (const specificatie of v.specificaties || []) {
      const o = v.ondernemingen.find((o) => o.id === specificatie.onderneming);
      const { titel, jaar: y } = specificatie;
      lijst.push({ v, soort: 'periodespecificatie', o, y, titel, map, bestand: bestandsNaam(o.naam, titel), specificatie });
    }
    for (const c of v.consolidaties || []) {
      const moeder = v.ondernemingen.find((o) => o.id === c.moeder);
      for (const p of c.perioden) {
        if (p.sleutel < (v.jaarstukkenVanaf ?? 2023) || p.status === 'tussentijds') continue;
        const titel = `Jaarrekening ${jaar(p)} (geconsolideerd)`;
        lijst.push({ v, soort: 'geconsolideerd', cons: c, o: moeder, y: p.sleutel, titel, map, bestand: bestandsNaam(moeder.naam, titel) });
      }
    }
  }
  return lijst;
}
function jaar(p) { const a = p.van.slice(0, 4); const b = p.tot.slice(0, 4); return a === b ? b : `${a}/${b}`; }
function diepte(v, o) {
  let d = 0;
  let cur = o;
  const gezien = new Set();
  while (cur && !gezien.has(cur.id)) {
    gezien.add(cur.id);
    const p = cur.perioden[cur.perioden.length - 1];
    const moeder = (p.aandeelhouders || []).find((h) => h.id && v.ondernemingen.some((x) => x.id === h.id));
    if (!moeder) break;
    d += 1;
    cur = v.ondernemingen.find((x) => x.id === moeder.id);
  }
  return cur?.rechtsvorm === 'EZ' ? d + 10 : d;
}

export function htmlVoor(m, doc, toc) {
  if (doc.soort === 'periodespecificatie') return periodespecificatieHtml(doc);
  const teksten = tekstenVoor(doc.v.sleutel);
  if (doc.soort === 'geconsolideerd') {
    const cctx = bouwConsContext({ m, v: doc.v, c: doc.cons, y: doc.y, teksten });
    if (titelCons(cctx) !== doc.titel) throw new Error(`Titel wijkt af: ${titelCons(cctx)} <> ${doc.titel}`);
    return geconsolideerdHtml(cctx, toc);
  }
  const ctx = bouwContext({ m, v: doc.v, o: doc.o, y: doc.y, soort: doc.soort, teksten });
  if (titelVan(ctx) !== doc.titel) throw new Error(`Titel wijkt af: ${titelVan(ctx)} <> ${doc.titel}`);
  return enkelvoudigHtml(ctx, toc);
}

async function hoofd() {
  const m = JSON.parse(fs.readFileSync(MODEL, 'utf8'));
  const alleDocumenten = documentenLijst(m);
  let docs = alleDocumenten;
  const vb = arg('--voorbeeld');
  if (vb) docs = docs.filter((d) => d.v.sleutel === vb);
  const filter = arg('--filter');
  if (filter) docs = docs.filter((d) => `${d.map}/${d.bestand}`.toLowerCase().includes(filter.toLowerCase()));
  const gelijktijdig = Number(arg('--gelijktijdig', 4));
  if (!Number.isInteger(gelijktijdig) || gelijktijdig < 1) throw new Error('--gelijktijdig moet een positief geheel getal zijn.');
  const metOverzicht = !vlag('--geen-overzicht') && (vlag('--alleen-overzicht') || (!vb && !filter));
  const overzichtHtml = metOverzicht ? maakOverzicht(m, alleDocumenten) : null;
  fs.mkdirSync(WERK, { recursive: true });
  if (!vlag('--alleen-overzicht')) {
    console.log(`${docs.length} documenten maken in ${UIT}`);
    const start = Date.now();
    const res = await verwerk(docs, gelijktijdig, async (doc, slot) => {
      const naam = doc.bestand.replace(/\.pdf$/, '').replace(/[^A-Za-z0-9]+/g, '_');
      const uit = path.join(UIT, doc.map, doc.bestand);
      if (vlag('--html')) {
        fs.mkdirSync(path.join(WERK, 'html'), { recursive: true });
        fs.writeFileSync(path.join(WERK, 'html', `${naam}.html`), htmlVoor(m, doc, new Map()));
        return { doc, paginas: 0 };
      }
      const r = await maakPdf({ bouw: (toc) => htmlVoor(m, doc, toc), uit, werkmap: path.join(WERK, 'html'), profiel: path.join(WERK, `profiel-${slot}`), naam });
      console.log(`  ${doc.map}/${doc.bestand}: ${r.paginas} pagina's`);
      return { doc, paginas: r.paginas };
    });
    const tot = res.reduce((t, r) => t + r.paginas, 0);
    console.log(`Klaar: ${res.length} documenten, ${tot} pagina's, ${Math.round((Date.now() - start) / 1000)} s`);
  }
  if (overzichtHtml) {
    const naam = 'Overzicht voorbeelddossiers';
    const werkmap = path.join(WERK, 'html');
    fs.mkdirSync(werkmap, { recursive: true });
    if (vlag('--html')) {
      fs.writeFileSync(path.join(werkmap, naam + '.html'), overzichtHtml(new Map()));
    } else {
      const uit = path.join(UIT, naam + '.pdf');
      const { paginas } = await maakPdf({ bouw: overzichtHtml, uit, werkmap, profiel: path.join(WERK, 'profiel-overzicht'), naam });
      console.log(`${uit}: ${paginas} pagina's`);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  hoofd().catch((e) => { console.error(e); process.exit(1); });
}
export { pdfPaginas, persoonNaam, periodeVan };
