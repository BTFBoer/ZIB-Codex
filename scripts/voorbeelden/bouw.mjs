// Bouwt de bijzondere groepsvoorbeelden opnieuw op uit het rekenmodel:
//   1. public/js/data/demo-bijzonder.js  (de ZIB-dossiers, export function bijzondereRecords())
//   2. model.json                         (alle cijfers die de PDF-stap nodig heeft)
//
// Gebruik: node scripts/voorbeelden/bouw.mjs [--model <pad naar model.json>]
// Standaard komt model.json in de map voorbeeldjaarrekeningen naast de repository.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BALANS_RIJEN, VW_RIJEN } from '../../public/js/schema/fields.js';
import { rekenAlles } from './voorbeelden.mjs';
import { houdersVan } from './kern.mjs';

const hier = dirname(fileURLToPath(import.meta.url));
const repo = resolve(hier, '..', '..');

function argument(naam, standaard) {
  const i = process.argv.indexOf(naam);
  return i > 0 && process.argv[i + 1] ? resolve(process.argv[i + 1]) : standaard;
}

const sleutel = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k));

/** Eén regel JavaScript: { naam: "x", bedrag: 1 }. */
function inline(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
  if (Array.isArray(v)) return `[${v.map(inline).join(', ')}]`;
  const delen = Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => `${sleutel(k)}: ${inline(x)}`);
  return delen.length ? `{ ${delen.join(', ')} }` : '{}';
}

/** Compacte opmaak: korte objecten en lijsten op één regel, lange uitgevouwen. */
export function opmaak(waarde, inspring = '') {
  const kort = inline(waarde);
  if (kort.length + inspring.length <= 118 || waarde === null || typeof waarde !== 'object') return kort;
  const dieper = `${inspring}  `;
  if (Array.isArray(waarde)) return `[\n${waarde.map((x) => dieper + opmaak(x, dieper)).join(',\n')}\n${inspring}]`;
  const regels = Object.entries(waarde).filter(([, v]) => v !== undefined).map(([k, v]) => `${dieper}${sleutel(k)}: ${opmaak(v, dieper)}`);
  return `{\n${regels.join(',\n')}\n${inspring}}`;
}

/** Alles wat de PDF-stap per onderneming en per periode nodig heeft (geen interne modeltoestand). */
function exportOnderneming(model, def) {
  const c = model.ond.get(def.id);
  const perioden = c.perioden.map((p) => {
    const r = c.res[p.sleutel];
    return {
      sleutel: p.sleutel, van: p.van, tot: p.tot, maanden: p.maanden, status: p.status,
      aandeelhouders: houdersVan(c, p.sleutel).map((h) => ({ id: h.id || null, naam: h.naam, pct: h.pct, ...(h.dga ? { dga: true } : {}), ...(h.zeggenschap ? { zeggenschap: true } : {}), ...(h.toelichting ? { toelichting: h.toelichting } : {}) })),
      beginBalans: r.beginBalans.balans, beginBalansDetail: r.beginBalans.detail,
      balans: r.balans, balansDetail: r.balansDetail, vw: r.vw, vwDetail: r.vwDetailVol, totalen: r.totalen,
      eigenVermogen: r.ev, vasteActiva: r.mva, leningen: r.leningen, vorderingen: r.vorderingen, deelnemingen: r.deelnemingen,
      belasting: r.fiscaal, rekeningCourant: r.icVerloop, rekeningCourantDGA: r.rcDGA, geldstromen: r.geld, kasstroom: r.kasstroom,
      voorzieningen: { begin: r.open.vz, eind: r.slot.vz },
    };
  });
  return {
    id: def.id, naam: def.naam, rechtsvorm: def.rechtsvorm, kvk: def.kvk, sbi: def.sbi, activiteit: def.activiteit, adres: def.adres || '',
    startdatum: def.startdatum, ...(def.startActiviteiten ? { startActiviteiten: def.startActiviteiten } : {}), land: def.land || 'NL',
    medewerkers: def.medewerkers || 0, ...(def.inbreng ? { inbreng: def.inbreng } : {}), ...(def.geconsolideerd ? { geconsolideerd: true } : {}),
    ...(def.zibGeconsolideerd ? { zibGeconsolideerd: true } : {}), ...(def.toelichting ? { toelichting: def.toelichting } : {}),
    accountant: def.accountant || null, perioden,
  };
}

function exportVoorbeeld({ v, model, consolidaties, dossier }) {
  return {
    sleutel: v.sleutel, nummer: dossier.nummer, dossierId: dossier.id, kader: v.kader, label: v.label || '', titel: v.titel,
    aanvrager: v.aanvrager, accountant: v.accountant, structuur: v.structuur, gebeurtenissen: v.gebeurtenissen || [], leerpunten: v.leerpunten || [],
    ...(v.jaarstukkenVanaf ? { jaarstukkenVanaf: v.jaarstukkenVanaf } : {}),
    ...(v.specificaties ? { specificaties: v.specificaties } : {}),
    organogram: v.organogram || null,
    ondernemingen: v.ondernemingen.map((def) => exportOnderneming(model, def)),
    leningenGroep: model.icLeningen,
    stromen: model.stromen,
    consolidaties: consolidaties.map((x) => ({
      moeder: x.moeder, naam: x.naam, leden: x.leden,
      perioden: Object.values(x.perioden).map((p) => ({
        sleutel: p.per.sleutel, van: p.per.van, tot: p.per.tot, maanden: p.per.maanden, status: p.per.status,
        beginBalans: p.beginBalans.balans, beginBalansDetail: p.beginBalans.detail, balans: p.balans, balansDetail: p.balansDetail,
        vw: p.vw, vwDetail: p.vwDetail, totalen: p.totalen, aandeelDerden: p.aandeelDerden, eigenVermogen: p.ev, kasstroom: p.kasstroom,
        eliminaties: p.eliminaties, controle: p.controle,
      })),
    })),
  };
}

/** Dezelfde JSON-waarden als in model.json, ook voor optionele velden en afgeronde nullen. */
export function exportModel(alles) {
  const model = {
    omschrijving: 'Rekenmodel van de fictieve voorbeeldjaarrekeningen (bijzondere groepsvoorbeelden InCoyle). Bedragen in hele euro\'s.',
    gegenereerdDoor: 'scripts/voorbeelden/bouw.mjs',
    berekeningsdatum: alles[0].dossier.berekeningsdatum,
    schema: {
      balans: BALANS_RIJEN.map(({ t, k, label, ind, detail }) => ({ t: t || 'veld', k, label, ind: ind || 0, ...(detail ? { detail } : {}) })),
      vw: VW_RIJEN.map(({ t, k, label, detail }) => ({ t: t || 'veld', k, label, ...(detail ? { detail } : {}) })),
    },
    voorbeelden: alles.map(exportVoorbeeld),
    meldingen: alles.flatMap((x) => x.model.meldingen),
  };
  return JSON.parse(JSON.stringify(model));
}

export function bouw({ modelPad, concern = false } = {}) {
  const alles = rekenAlles({ concern });
  const dossiers = alles.map((x) => x.dossier);
  const uit = exportModel(alles);
  const js = `// Fictieve bijzondere groepsvoorbeelden (ZIB-2026-0150 en verder) met volledige jaarcijfers per onderneming.
// GEGENEREERD door scripts/voorbeelden/bouw.mjs uit het rekenmodel in scripts/voorbeelden/. Niet met de hand wijzigen:
// pas het model aan en draai "node scripts/voorbeelden/bouw.mjs". Namen, adressen, KvK-nummers en bedragen zijn verzonnen.

const DOSSIERS = ${opmaak(dossiers)};

export function ${concern ? 'concernRecords' : 'bijzondereRecords'}() {
  return JSON.parse(JSON.stringify(DOSSIERS));
}
`;
  const jsPad = resolve(repo, 'public', 'js', 'data', concern ? 'demo-concern.js' : 'demo-bijzonder.js');
  writeFileSync(jsPad, js);
  const pad = modelPad || resolve(repo, '..', concern ? 'jaarstukken-concern' : 'voorbeeldjaarrekeningen', 'model.json');
  mkdirSync(dirname(pad), { recursive: true });
  writeFileSync(pad, `${JSON.stringify(uit, null, 1)}\n`);
  return { jsPad, modelPad: pad, aantal: dossiers.length, meldingen: uit.meldingen };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = bouw({ modelPad: argument('--model'), concern: process.argv.includes('--concern') });
  console.log(`${r.aantal} dossiers geschreven naar ${r.jsPad}`);
  console.log(`Model geschreven naar ${r.modelPad}`);
  if (r.meldingen.length) console.log(`Meldingen uit het model:\n- ${r.meldingen.join('\n- ')}`);
}
