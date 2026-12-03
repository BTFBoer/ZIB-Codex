// Basis voor de PDF-generator: opmaak van bedragen en datums, HTML-hulpjes en het printen met Edge (headless).
// Edge print de HTML naar PDF. De paginanummers in de inhoudsopgave komen uit een eerste proefdruk:
// pdftotext leest per pagina de onzichtbare merktekens (@@S<n>@@) uit, daarna volgt de definitieve druk.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const standaardEdge = process.platform === 'win32' ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  : process.platform === 'darwin' ? '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge' : 'microsoft-edge';
export const EDGE = process.env.ZIB_PDF_BROWSER || standaardEdge;
const gitPdfToText = 'C:/Program Files/Git/ucrt64/bin/pdftotext.exe';
export const PDFTOTEXT = process.env.ZIB_PDFTOTEXT || (fs.existsSync(gitPdfToText) ? gitPdfToText : 'pdftotext');

// ---------- bedragen ----------
// Hele euro's, punt als scheidingsteken voor duizendtallen, minteken voor negatieve bedragen, '-' voor nul.
export function eur(n, { nul = '-' } = {}) {
  if (n === undefined || n === null || Number.isNaN(n)) return '';
  const r = Math.round(n);
  if (r === 0) return nul;
  const s = Math.abs(r).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return r < 0 ? `-${s}` : s;
}
// Bedrag in lopende tekst: "€ 1.234" of "€ -1.234".
export const euro = (n) => `€ ${eur(n, { nul: '0' })}`;
export const pct = (n) => `${String(Math.round(n * 100) / 100).replace('.', ',')}%`;
export const som = (obj, keys) => keys.reduce((t, k) => t + (Number(obj?.[k]) || 0), 0);

// ---------- datums ----------
export const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
export function datum(iso) {
  const [j, m, d] = iso.split('-').map(Number);
  return `${d} ${MAANDEN[m - 1]} ${j}`;
}
export function datumKort(iso) {
  const [j, m, d] = iso.split('-').map(Number);
  return `${d}-${m}-${j}`;
}
export function plusMaanden(iso, n, dag) {
  const [j, m] = iso.split('-').map(Number);
  const t = (m - 1) + n;
  const jj = j + Math.floor(t / 12);
  const mm = (t % 12) + 1;
  return `${jj}-${String(mm).padStart(2, '0')}-${String(dag).padStart(2, '0')}`;
}

// ---------- html ----------
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const alinea = (t) => `<p>${esc(t)}</p>`;
export const alineas = (lijst) => lijst.filter(Boolean).map(alinea).join('\n');

// ---------- printen ----------
function wacht(proc) {
  return new Promise((resolve, reject) => {
    let err = '';
    proc.once('error', reject);
    proc.stderr?.on('data', (d) => { err += d; });
    proc.on('close', (code) => resolve({ code, err }));
  });
}

export async function printPdf(htmlPad, pdfPad, profielMap) {
  fs.mkdirSync(profielMap, { recursive: true });
  if (fs.existsSync(pdfPad)) fs.rmSync(pdfPad);
  const args = [
    '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--no-first-run', '--disable-extensions',
    '--disable-sync', '--no-default-browser-check', `--user-data-dir=${profielMap}`,
    `--print-to-pdf=${pdfPad}`, pathToFileURL(htmlPad).href,
  ];
  for (let poging = 1; poging <= 3; poging++) {
    const { code, err } = await wacht(spawn(EDGE, args, { stdio: ['ignore', 'ignore', 'pipe'] }));
    if (fs.existsSync(pdfPad) && fs.statSync(pdfPad).size > 1000) return;
    if (poging === 3) throw new Error(`Edge maakte geen PDF van ${htmlPad} (code ${code}): ${err.slice(0, 400)}`);
  }
}

// Tekst per pagina (pdftotext scheidt pagina's met een form feed).
export function pdfPaginas(pdfPad) {
  const r = spawnSync(PDFTOTEXT, ['-enc', 'UTF-8', pdfPad, '-'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`pdftotext faalde voor ${pdfPad}: ${r.stderr}`);
  const delen = r.stdout.split('\f');
  if (delen.length && delen[delen.length - 1].trim() === '') delen.pop();
  return delen;
}

// Maakt een PDF in twee drukgangen. bouw(toc) geeft de HTML: toc === null betekent proefdruk met merktekens,
// anders is toc een Map van sectienummer naar paginanummer.
export async function maakPdf({ bouw, uit, werkmap, profiel, naam }) {
  fs.mkdirSync(werkmap, { recursive: true });
  fs.mkdirSync(path.dirname(uit), { recursive: true });
  const proefHtml = path.join(werkmap, `${naam}.proef.html`);
  const proefPdf = path.join(werkmap, `${naam}.proef.pdf`);
  fs.writeFileSync(proefHtml, bouw(null));
  await printPdf(proefHtml, proefPdf, profiel);
  const paginas = pdfPaginas(proefPdf);
  const toc = new Map();
  paginas.forEach((tekst, i) => {
    for (const m of tekst.matchAll(/@@S(\d+)@@/g)) if (!toc.has(Number(m[1]))) toc.set(Number(m[1]), i + 1);
  });
  const html = bouw(toc);
  const defHtml = path.join(werkmap, `${naam}.html`);
  fs.writeFileSync(defHtml, html);
  await printPdf(defHtml, uit, profiel);
  const def = pdfPaginas(uit);
  if (def.length !== paginas.length) throw new Error(`${naam}: aantal pagina's wijkt af tussen proefdruk (${paginas.length}) en definitieve druk (${def.length})`);
  fs.rmSync(proefPdf);
  return { paginas: def.length, toc, tekst: def };
}

// Eenvoudige wachtrij met een vast aantal gelijktijdige Edge-processen (elk met een eigen profielmap).
export async function verwerk(taken, gelijktijdig, werk) {
  const resultaten = new Array(taken.length);
  let volgende = 0;
  async function slot(nr) {
    while (volgende < taken.length) {
      const i = volgende++;
      resultaten[i] = await werk(taken[i], nr);
    }
  }
  await Promise.all(Array.from({ length: Math.min(gelijktijdig, taken.length) }, (_, nr) => slot(nr)));
  return resultaten;
}
