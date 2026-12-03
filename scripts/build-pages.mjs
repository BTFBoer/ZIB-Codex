// Stelt de website voor GitHub Pages samen: node scripts/build-pages.mjs [doelmap]
// De site is statisch. Dossiers blijven in de browser van de gebruiker; er is geen server of database.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const doel = path.resolve(root, process.argv[2] || '_site');

// GitHub Pages kent geen _headers-bestand: het beveiligingsbeleid staat daarom in de pagina zelf.
const BELEID = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "font-src 'self'",
  "img-src 'self' data: blob:", "connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'",
].join('; ');
const KOP = `<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="${BELEID}">\n  <meta name="referrer" content="no-referrer">`;

await rm(doel, { recursive: true, force: true });
await mkdir(doel, { recursive: true });
await cp(path.join(root, 'public'), doel, { recursive: true });
await rm(path.join(doel, '_headers'), { force: true });
// Geen Jekyll-verwerking: de app is kant-en-klaar.
await writeFile(path.join(doel, '.nojekyll'), '');

const bron = await readFile(path.join(doel, 'index.html'), 'utf8');
if (!bron.includes('<meta charset="utf-8">')) throw new Error('index.html: <meta charset="utf-8"> niet gevonden.');
const pagina = bron.replace('<meta charset="utf-8">', KOP);
await writeFile(path.join(doel, 'index.html'), pagina);
await writeFile(path.join(doel, '404.html'), pagina);
console.log(`Website samengesteld in ${path.relative(root, doel) || doel}`);
