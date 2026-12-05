// Hulpmiddel bij het afstellen van een voorbeeld: kerncijfers per onderneming en periode plus de uitkomst in ZIB.
//   node scripts/voorbeelden/toon.mjs <sleutel> [--zib]
import { VOORBEELDEN, rekenVoorbeeld } from './voorbeelden.mjs';
import { hoofduitkomst } from '../../public/js/views/uitkomst.js';
import { vergelijkKaders } from '../../public/js/engine/index.js';

const sleutel = process.argv[2];
const maak = VOORBEELDEN.find((m) => m().sleutel === sleutel);
if (!maak) { console.log(`Onbekend voorbeeld. Kies uit: ${VOORBEELDEN.map((m) => m().sleutel).join(', ')}`); process.exit(1); }
const { model, consolidaties, zib, dossier } = rekenVoorbeeld(maak);
const e = (x) => (x === undefined || x === null ? '-' : Math.round(x).toLocaleString('nl-NL'));
for (const c of model.ond.values()) {
  console.log(`\n${c.naam}`);
  for (const p of c.perioden) {
    const r = c.res[p.sleutel];
    const t = r.totalen;
    const f = r.fiscaal;
    console.log(`  ${p.sleutel} omzet ${e(t.vw.OMZET)} RVB ${e(t.vw.RVB)} vpb ${e(r.vw.vpb)} NW ${e(t.vw.NW)} | EV ${e(t.balans.EV)} TA ${e(t.balans.TA)} solv ${Math.round((t.balans.EV / t.balans.TA) * 100)}% | liquide ${e(r.balans.liquideMiddelen)} krediet ${e(r.balans.klKrediet)} | VA/KVV ${(t.balans.VA / t.balans.KVV).toFixed(2)}${f.belastbaar !== undefined ? ` | belastbaar ${e(f.belastbaar)}` : ''}`);
  }
}
for (const cons of consolidaties) {
  console.log(`\n${cons.naam}`);
  for (const p of Object.values(cons.perioden)) {
    const t = p.totalen;
    console.log(`  ${p.per.sleutel} omzet ${e(t.vw.OMZET)} RVB ${e(t.vw.RVB)} vpb ${e(p.vw.vpb)} NW ${e(t.vw.NW)} | EV ${e(t.balans.EV)} TA ${e(t.balans.TA)} solv ${Math.round((t.balans.EV / t.balans.TA) * 100)}% | VA/KVV ${(t.balans.VA / t.balans.KVV).toFixed(2)} | derden ${e(p.aandeelDerden.eind)}`);
  }
}
if (model.meldingen.length) console.log(`\nMeldingen: ${model.meldingen.join('; ')}`);
const u = hoofduitkomst(zib, { berekend: true });
console.log(`\nInCoyle ${dossier.kader}: ${u.tekst} (${u.label}); status ${zib.status}; perJaar ${JSON.stringify(zib.inkomen?.perJaar)}; box1 ${zib.rekenuitkomst?.box1} box2 ${zib.rekenuitkomst?.box2}`);
for (const m of zib.meldingen || []) console.log(`  [${m.niveau}] ${m.tekst}`);
for (const a of zib.ondernemingen || []) for (const c of a.checks || []) if (c.status !== 'akkoord') console.log(`  ${a.naam}: [${c.status}] ${c.label}: ${c.tekst}`);
if (process.argv.includes('--zib')) {
  for (const s of zib.beleid?.stappen || []) console.log(`  stap ${s.label}: ${s.formule} = ${s.waarde}`);
  for (const k of vergelijkKaders(dossier)) console.log(`  ${k.id}: ${k.fout || `${e(k.beleid ? k.beleid.indicatie ?? k.beleid.bedrag : k.toetsinkomen)} (${k.status})`}`);
}
