// Snelle controle van het rekenmodel en de gegenereerde dossiers.
//   node scripts/voorbeelden/controle.mjs            controles + korte samenvatting per dossier
//   node scripts/voorbeelden/controle.mjs --detail   ook de uitkomst van ZIB per onderneming (status, punten, meldingen)
//
// Controleert per onderneming en periode: balans sluit (begin en eind), eigen vermogen rolt door, kasstroomoverzicht sluit
// op de mutatie liquide middelen, vaste activa en leningen rollen door, deelnemingen staan tegen nettovermogenswaarde,
// rekening-courant en stromen binnen de groep zijn gespiegeld, consolidaties sluiten (EV en resultaat gelijk aan de
// moeder). Daarna per dossier: ZIB-balansen sluiten, bereken() rekent voor de gekozen geldverstrekker een uitkomst en de
// geldstromen in ZIB sluiten aan (betaald = ontvangen).
import { balansTotalen, vwTotalen } from '../../public/js/engine/financieel.js';
import { BALANS_RIJEN, VW_RIJEN } from '../../public/js/schema/fields.js';
import { bereken, vergelijkKaders } from '../../public/js/engine/index.js';
import { hoofduitkomst } from '../../public/js/views/uitkomst.js';
import { rekenAlles } from './voorbeelden.mjs';
import { houdersVan, maakModel, bereken as rekenModel, vpbTarief, nvwWaarde, periode, STANDAARD_PERIODEN, VASTE_KLASSEN } from './kern.mjs';
import { consolideer } from './consolidatie.mjs';

const detail = process.argv.includes('--detail');
const fouten = [];
const fout = (tekst) => fouten.push(tekst);
const gelijk = (a, b, tekst) => { if (Math.abs((a || 0) - (b || 0)) > 0) fout(`${tekst}: ${a} <> ${b}`); };
const som = (lijst) => lijst.reduce((x, y) => x + (y || 0), 0);
const BALANS_KEYS = new Set(BALANS_RIJEN.filter((r) => r.k && r.t !== 'som').map((r) => r.k));
const VW_KEYS = new Set(VW_RIJEN.filter((r) => r.k && r.t !== 'som').map((r) => r.k));
const euro = (x) => (Number.isFinite(x) ? `€ ${Math.round(x).toLocaleString('nl-NL')}` : String(x));

function controleerSleutels(obj, keys, tekst) {
  for (const [k, v] of Object.entries(obj || {})) {
    if (!keys.has(k)) fout(`${tekst}: onbekende post ${k}`);
    if (k !== 'fte' && !Number.isInteger(v)) fout(`${tekst}: ${k} is geen heel bedrag (${v})`);
  }
}

function controleerModel({ v, model, consolidaties }) {
  for (const c of model.ond.values()) {
    let vorige = null;
    for (const p of c.perioden) {
      const k = p.sleutel;
      const r = c.res[k];
      const t = `${v.sleutel} ${c.id} ${k}`;
      if (!r) { fout(`${t}: niet doorgerekend`); continue; }
      controleerSleutels(r.balans, BALANS_KEYS, `${t} balans`);
      controleerSleutels(r.vw, VW_KEYS, `${t} V&W`);
      gelijk(balansTotalen(r.balans).VERSCHIL, 0, `${t}: balans sluit niet`);
      gelijk(balansTotalen(r.beginBalans.balans).VERSCHIL, 0, `${t}: beginbalans sluit niet`);
      // Eigen vermogen
      const e = r.ev;
      gelijk(e.begin + e.inbreng + e.resultaat - e.dividend + e.storting - e.priveOpnamen + e.priveStortingen, e.eind, `${t}: verloop eigen vermogen`);
      gelijk(e.eind, r.totalen.balans.EV, `${t}: eigen vermogen eind <> balans`);
      gelijk(e.resultaat, vwTotalen(r.vw).NW, `${t}: resultaat <> V&W`);
      if (vorige) gelijk(e.begin, vorige.ev.eind, `${t}: beginvermogen <> eindvermogen vorige periode`);
      // Kasstroom
      const ks = r.kasstroom;
      gelijk(ks.verschil, 0, `${t}: kasstroomoverzicht sluit niet`);
      gelijk(ks.eindLiquide, (r.balans.liquideMiddelen || 0) - (r.balans.klKrediet || 0), `${t}: eindstand liquide middelen <> balans`);
      gelijk(ks.beginLiquide, (r.beginBalans.balans.liquideMiddelen || 0) - (r.beginBalans.balans.klKrediet || 0), `${t}: beginstand liquide middelen <> beginbalans`);
      for (const sectie of ['operationeel', 'investering', 'financiering']) gelijk(som(ks[sectie].regels.map((x) => x.bedrag)), ks[sectie].totaal, `${t}: kasstroom ${sectie} telt niet op`);
      if (vorige && !e.inbreng) gelijk(ks.beginLiquide, vorige.kasstroom.eindLiquide, `${t}: beginstand liquide middelen <> eindstand vorige periode`);
      // Vaste activa
      for (const kl of VASTE_KLASSEN) {
        const m = r.mva[kl];
        const eind = r.balans[kl] || 0;
        if (!m) { gelijk(eind, 0, `${t}: ${kl} zonder verloop`); continue; }
        gelijk(m.begin + m.investeringen - m.desinvesteringen - m.afschrijvingen, m.eind, `${t}: verloop ${kl}`);
        gelijk(m.eind, eind, `${t}: ${kl} eind <> balans`);
        if (vorige && !e.inbreng) gelijk(m.begin, vorige.mva[kl]?.eind || 0, `${t}: ${kl} begin <> eind vorige periode`);
      }
      // Leningen: verloop en balans (lang deel + aflossingsverplichting)
      for (const l of r.leningen) gelijk(l.begin + l.opname - l.aflossing, l.eind, `${t}: verloop lening ${l.id}`);
      const extern = r.leningen.filter((l) => !l.intern);
      const balansLeningen = som(['llLeningen', 'llKrediet', 'llDGA', 'llAchtergesteld'].map((x) => r.balans[x])) + (r.balans.klAflossing || 0);
      gelijk(som(extern.map((l) => l.eind)) + som(r.leningen.filter((l) => l.intern && l.key === 'llDGA').map((l) => l.eind)), balansLeningen, `${t}: leningen <> balans`);
      gelijk(som(extern.map((l) => l.kortlopend)), r.balans.klAflossing || 0, `${t}: aflossingsverplichting <> klAflossing`);
      // Deelnemingen tegen nettovermogenswaarde
      for (const dn of r.deelnemingen) {
        if (dn.waardering !== 'nvw') continue;
        const sub = model.ond.get(dn.id);
        const verwacht = nvwWaarde(dn.pctNu, sub.res[k].ev.eind, dn.negatief);
        gelijk(dn.eind, verwacht, `${t}: deelneming ${dn.id} niet tegen nettovermogenswaarde`);
        gelijk(dn.begin - dn.verkocht + dn.resultaat - dn.dividend + dn.storting, dn.eind, `${t}: verloop deelneming ${dn.id}`);
      }
      gelijk(som(r.deelnemingen.map((dn) => Math.max(0, dn.eind))), r.balans.fvaDeelnemingen || 0, `${t}: deelnemingen <> balans`);
      // Belasting
      const f = r.fiscaal;
      if (f.proef) fout(`${t}: resultaat uit de proefronde van de fiscale eenheid`);
      if (f.soort === 'VPB') gelijk(f.vpb, r.vw.vpb || 0, `${t}: vpb <> V&W`);
      if (f.eenheid && f.eenheid.moeder === c.id) {
        const e = f.eenheid;
        gelijk(som(e.leden.map((id) => model.ond.get(id).res[k].fiscaal.vpb)), e.vpb, `${t}: vpb fiscale eenheid niet volledig verdeeld`);
        gelijk(vpbTarief(c.land || 'NL', e.belastbaar, p), e.vpb, `${t}: vpb fiscale eenheid <> tarief`);
        gelijk(som(Object.values(e.basis)) - e.verrekend + e.nieuwVerlies, e.belastbaar, `${t}: belastbaar bedrag fiscale eenheid`);
      }
      vorige = r;
    }
  }
  // Spiegeling binnen de groep
  for (const c of model.ond.values()) {
    for (const p of c.perioden) {
      const k = p.sleutel;
      const r = c.res[k];
      for (const [ander, x] of Object.entries(r.icVerloop)) {
        const o = model.ond.get(ander)?.res[k];
        if (!o) { fout(`${v.sleutel} ${c.id} ${k}: rekening-courant met ${ander} zonder tegenpartij`); continue; }
        gelijk(x.eind, -(o.icVerloop[c.id]?.eind || 0), `${v.sleutel} ${k}: rekening-courant ${c.id}/${ander} niet gespiegeld`);
        gelijk(x.mutaties, -(o.icVerloop[c.id]?.mutaties || 0), `${v.sleutel} ${k}: mutaties rekening-courant ${c.id}/${ander} niet gespiegeld`);
      }
      for (const [ander, b] of Object.entries(r.geld.feeOntvangen)) gelijk(b, model.ond.get(ander).res[k].geld.feeBetaald[c.id], `${v.sleutel} ${k}: fee ${ander} -> ${c.id}`);
      for (const [ander, b] of Object.entries(r.geld.dividendOntvangen)) gelijk(b, model.ond.get(ander).res[k].geld.dividendBetaaldIntern[c.id], `${v.sleutel} ${k}: dividend ${ander} -> ${c.id}`);
      for (const [ander, b] of Object.entries(r.geld.huurOntvangen)) gelijk(b, model.ond.get(ander).res[k].geld.huurBetaald[c.id], `${v.sleutel} ${k}: huur ${ander} -> ${c.id}`);
      // Dividend naar rato van de aandelen
      if (r.fr.dividendGedeclareerd) {
        const betaald = som(Object.values(r.geld.dividendBetaaldIntern)) + som(r.geld.dividendExtern.map((x) => x.bedrag));
        gelijk(betaald, r.fr.dividendGedeclareerd, `${v.sleutel} ${c.id} ${k}: dividend niet volledig verdeeld`);
        for (const h of houdersVan(c, k)) {
          const deel = h.id && model.ond.has(h.id) ? r.geld.dividendBetaaldIntern[h.id] : som(r.geld.dividendExtern.filter((x) => x.naar === (h.id || h.naam)).map((x) => x.bedrag));
          if (Math.abs(deel - (r.fr.dividendGedeclareerd * h.pct) / 100) > 1) fout(`${v.sleutel} ${c.id} ${k}: dividend aan ${h.naam} niet naar rato`);
        }
      }
    }
  }
  for (const l of model.icLeningen) {
    for (const [k] of Object.entries(model.ond.get(l.van).res)) {
      const a = model.ond.get(l.van).res[k]?.vorderingen.find((x) => x.id === l.id);
      const b = model.ond.get(l.naar).res[k]?.leningen.find((x) => x.id === l.id);
      if (a || b) gelijk(a?.eind, b?.eind, `${v.sleutel} ${k}: lening ${l.id} niet gespiegeld`);
    }
  }
  // Consolidaties
  for (const cons of consolidaties) {
    for (const [k, p] of Object.entries(cons.perioden)) {
      const t = `${v.sleutel} consolidatie ${cons.moeder} ${k}`;
      for (const [naam, x] of Object.entries(p.controle)) gelijk(x, 0, `${t}: ${naam}`);
      gelijk(balansTotalen(p.beginBalans.balans).VERSCHIL, 0, `${t}: beginbalans sluit niet`);
      controleerSleutels(p.balans, BALANS_KEYS, `${t} balans`);
      controleerSleutels(p.vw, VW_KEYS, `${t} V&W`);
    }
  }
}

function controleerDossier({ v, model, consolidaties, dossier }) {
  const t = dossier.nummer;
  for (const o of dossier.ondernemingen) {
    for (const [y, j] of Object.entries(o.jaren)) {
      gelijk(balansTotalen(j.balans).VERSCHIL, 0, `${t} ${o.naam} ${y}: InCoyle-balans sluit niet`);
      const bron = o.jaren[y];
      if (bron.bzi && (bron.bzi.omzet !== undefined || bron.bzi.ev !== undefined)) fout(`${t} ${o.naam} ${y}: totaalposten naast detailcijfers`);
    }
    // Geldstromen: wat de betaler opgeeft, staat ook bij de ontvanger.
    for (const [y, j] of Object.entries(o.jaren)) {
      if (!j.bzi || !o.parentId) continue;
      const ouders = [{ id: o.parentId, pct: j.aandeelPct ?? o.aandeelPct }, ...(o.extraParents || [])];
      for (const ouder of ouders) {
        const oj = dossier.ondernemingen.find((x) => x.id === ouder.id)?.jaren[y];
        if (!oj) continue;
        if (ouder.id === o.parentId && j.bzi.managementFee) gelijk(oj.geldstromen?.ontvangenFee?.[o.id], j.bzi.managementFee, `${t} ${y}: fee ${o.naam} niet gespiegeld`);
        if (j.bzi.internDividend) gelijk(oj.geldstromen?.ontvangenDividend?.[o.id], Math.round((j.bzi.internDividend * ouder.pct) / 100), `${t} ${y}: dividend ${o.naam} niet gespiegeld`);
      }
    }
  }
  let r;
  try {
    r = bereken(dossier);
  } catch (e) {
    fout(`${t}: bereken() faalt: ${e.stack}`);
    return null;
  }
  const u = hoofduitkomst(r, { berekend: true });
  if (!u.tekst || u.soort === 'leeg') fout(`${t}: geen uitkomst (${u.label})`);
  for (const gs of r.inkomen?.geldstromen || []) {
    for (const [y, x] of Object.entries(gs.perJaar || {})) {
      if (x.verschil) fout(`${t} ${y}: geldstroom ${gs.soort} ${gs.vanNaam} -> ${gs.naarNaam} sluit niet aan (betaald ${x.betaald}, ontvangen ${x.ontvangen})`);
    }
  }
  let kaders = [];
  try {
    kaders = vergelijkKaders(dossier);
    for (const k of kaders.filter((x) => x.fout)) fout(`${t}: vergelijkKaders ${k.id}: ${k.fout}`);
  } catch (e) {
    fout(`${t}: vergelijkKaders() faalt: ${e.message}`);
  }
  return { r, u, kaders };
}

/**
 * Zelftest van het raamwerk voor een fiscale eenheid (nodig voor voorbeeld 4): holding met een winstgevende en een
 * verlieslatende dochter, huur en rekening-courant binnen de groep, en een geconsolideerde jaarrekening.
 */
function zelftestFiscaleEenheid() {
  const per = STANDAARD_PERIODEN;
  const jaren = (fn) => Object.fromEntries(per.map((p) => [p.sleutel, fn(p.sleutel, p.maanden)]));
  const ondernemingen = [
    { id: 'A', naam: 'Test Vastgoed B.V.', rechtsvorm: 'BV', perioden: per, aandeelhouders: [{ id: 'H', naam: 'Test Holding B.V.', pct: 100 }],
      opening: { vaste: { mvaGebouwen: 900000 }, liquide: 40000, ev: { evKapitaal: 18000 } }, afschrijving: { mvaGebouwen: 0.03 },
      leningen: [{ id: 'l_a', naam: 'Hypotheek', key: 'llLeningen', detail: 'hypothecair', rentePct: 4, saldo: 500000, aflossingPerJaar: 25000 }],
      jaren: jaren((k, m) => ({ icStromen: [{ soort: 'huur', naar: 'B', bedrag: Math.round((96000 * m) / 12) }], vw: { algemeneKosten: 6000 } })) },
    { id: 'B', naam: 'Test Transport B.V.', rechtsvorm: 'BV', perioden: per, aandeelhouders: [{ id: 'H', naam: 'Test Holding B.V.', pct: 100 }],
      opening: { vaste: { mvaOverig: 300000 }, wk: { debiteuren: 150000, klCrediteuren: 90000 }, liquide: 20000, ev: { evKapitaal: 18000 } }, afschrijving: { mvaOverig: 0.2 },
      kredietLimiet: 250000,
      jaren: jaren((k, m) => ({ vw: { omzet: Math.round((k === 2024 ? 2150000 : 2300000) * m / 12), inkoopwaarde: Math.round(900000 * m / 12), lonen: Math.round(820000 * m / 12), autokosten: Math.round(210000 * m / 12) },
        investeringen: { mvaOverig: 60000 }, wk: { debiteuren: 160000, klCrediteuren: 95000 }, ...(k === 2025 ? { ic: { H: -25000 } } : {}) })) },
    { id: 'H', naam: 'Test Holding B.V.', rechtsvorm: 'BV', perioden: per, aandeelhouders: [{ naam: 'T. Test', pct: 100, dga: true }],
      opening: { liquide: 100000, ev: { evKapitaal: 18000 } },
      jaren: jaren((k, m) => ({ vw: { algemeneKosten: Math.round(9000 * m / 12) }, icStromen: [{ soort: 'fee', naar: 'B', bedrag: Math.round(120000 * m / 12) }], dividend: k === 2025 ? 40000 : 0 })) },
  ];
  const model = rekenModel(maakModel({ sleutel: 'zelftest-fe', ondernemingen, fiscaleEenheden: [{ id: 'fe_test', moeder: 'H', leden: ['A', 'B'] }] }));
  const consolidaties = [consolideer(model, { moeder: 'H', leden: ['A', 'B'] })];
  controleerModel({ v: { sleutel: 'zelftest-fe' }, model, consolidaties });
  // Het verlies van de transportdochter in 2024 wordt direct verrekend: de dochter krijgt een negatieve vpb.
  const b24 = model.ond.get('B').res[2024].fiscaal;
  if (!(b24.belastbaar < 0 && b24.vpb < 0)) fout(`zelftest-fe 2024: verlieslatend lid zonder belastingvoordeel (${b24.belastbaar}, ${b24.vpb})`);
  if (model.ond.get('A').res[2024].slot.vpbSchuld !== 0) fout('zelftest-fe: lid van de fiscale eenheid heeft een eigen vpb-schuld');
  return model;
}

/**
 * Zelftest voor gebroken boekjaren, een buitenlandse 80%-dochter met verlies en negatief vermogen, een lening binnen de
 * groep en een minderheidsbelang in de consolidatie (nodig voor voorbeeld 5).
 */
function zelftestMinderheid() {
  const per = [2022, 2023, 2024, 2025, 2026].map((y) => periode(y, `${y - 1}-07-01`, `${y}-06-30`));
  const jaren = (fn) => Object.fromEntries(per.map((p) => [p.sleutel, fn(p.sleutel)]));
  const verlies = { 2022: 40000, 2023: 70000, 2024: 50000, 2025: 20000, 2026: -10000 };
  const ondernemingen = [
    { id: 'D', naam: 'Test ApS', rechtsvorm: 'BV', land: 'DK', perioden: per,
      aandeelhouders: [{ id: 'N', naam: 'Test Handel B.V.', pct: 80 }, { naam: 'Lokale bedrijfsleider', pct: 20 }],
      opening: { wk: { voorraden: 120000, debiteuren: 90000, klCrediteuren: 80000 }, liquide: 30000, ev: { evKapitaal: 20000 } },
      kredietLimiet: 50000,
      jaren: jaren((k) => ({ vw: { omzet: 900000, inkoopwaarde: 700000, lonen: 180000 + verlies[k], algemeneKosten: 20000 }, wk: { voorraden: 120000, debiteuren: 90000, klCrediteuren: 80000 } })) },
    { id: 'N', naam: 'Test Handel B.V.', rechtsvorm: 'BV', perioden: per, negatieveDeelneming: 'volledig',
      aandeelhouders: [{ naam: 'T. Test', pct: 100, dga: true }],
      opening: { wk: { voorraden: 600000, debiteuren: 400000, klCrediteuren: 350000 }, liquide: 150000, ev: { evKapitaal: 18000 } },
      jaren: jaren(() => ({ vw: { omzet: 4000000, inkoopwaarde: 3100000, lonen: 520000, algemeneKosten: 90000 }, dividend: 100000 })) },
  ];
  const icLeningen = [{ id: 'il_nd', naam: 'Lening aan Test ApS', van: 'N', naar: 'D', keyVan: 'fvaGroep', keyNaar: 'llGroep', rentePct: 3, opnames: { 2023: 100000, 2024: 60000 }, aflossingPerJaar: 0 }];
  const model = rekenModel(maakModel({ sleutel: 'zelftest-minderheid', ondernemingen, icLeningen }));
  const consolidaties = [consolideer(model, { moeder: 'N', leden: ['D'] })];
  controleerModel({ v: { sleutel: 'zelftest-minderheid' }, model, consolidaties });
  const derden = Object.values(consolidaties[0].perioden).map((p) => p.aandeelDerden.eind);
  if (derden.some((x) => x < 0)) fout(`zelftest-minderheid: negatief aandeel derden (${derden.join(', ')})`);
  if (!(derden[0] > 0 && derden[derden.length - 1] === 0)) fout(`zelftest-minderheid: aandeel derden verloopt niet van positief naar nul (${derden.join(', ')})`);
  return { model, consolidaties };
}

const feModel = zelftestFiscaleEenheid();
const minderheid = zelftestMinderheid();
if (process.argv.includes('--zelftest')) {
  console.log('Zelftest fiscale eenheid (belastbaar / vpb per vennootschap):');
  for (const k of [2022, 2023, 2024, 2025, 2026]) {
    const e = feModel.ond.get('H').res[k].fiscaal.eenheid;
    const delen = e.leden.map((id) => `${id} ${euro(e.basis[id])} / ${euro(feModel.ond.get(id).res[k].fiscaal.vpb)}`).join('; ');
    console.log(`  ${k}: ${delen}; eenheid ${euro(e.belastbaar)} / ${euro(e.vpb)}`);
  }
  console.log('Zelftest minderheidsbelang (gebroken boekjaar; EV dochter / waardering bij moeder / aandeel derden):');
  for (const [k, p] of Object.entries(minderheid.consolidaties[0].perioden)) {
    const dn = minderheid.model.ond.get('N').res[k].deelnemingen.find((x) => x.id === 'D');
    console.log(`  ${k} (${p.per.van} t/m ${p.per.tot}): ${euro(minderheid.model.ond.get('D').res[k].ev.eind)} / ${euro(dn.eind)} / ${euro(p.aandeelDerden.eind)}`);
  }
}

const alles = rekenAlles();
for (const x of alles) {
  controleerModel(x);
  const res = controleerDossier(x);
  const { v, dossier } = x;
  console.log(`\n${dossier.nummer} ${v.sleutel} (${v.kader}${v.metNhg ? ', met NHG' : ''}): ${dossier.ondernemingen.length} ondernemingen`);
  if (!res) continue;
  const { r, u, kaders } = res;
  console.log(`  Uitkomst ${v.kader}: ${u.tekst} (${u.label}); status ${r.status}; toetsinkomen ${euro(r.toetsinkomen)}`);
  if (detail) {
    for (const m of r.meldingen || []) console.log(`  melding [${m.niveau}] ${m.tekst}`);
    for (const a of r.ondernemingen || []) {
      console.log(`  - ${a.naam}: status ${a.status}${a.meenemen === false ? ' (telt niet mee)' : ''}${a.geconsolideerd ? ' (geconsolideerd)' : ''}`);
      for (const c of a.checks || []) if (c.status !== 'akkoord') console.log(`      [${c.status}] ${c.label}: ${c.tekst}`);
    }
    console.log(`  Andere geldverstrekkers: ${kaders.map((k) => `${k.id} ${Number.isFinite(k.toetsinkomen) ? euro(k.toetsinkomen) : k.fout || '-'}${k.status ? ` (${k.status})` : ''}`).join('; ')}`);
  }
}
const meldingen = alles.flatMap((x) => x.model.meldingen);
if (meldingen.length) console.log(`\nMeldingen uit het model (geen fout):\n- ${meldingen.join('\n- ')}`);
if (fouten.length) {
  console.error(`\n${fouten.length} fout(en):\n- ${fouten.slice(0, 80).join('\n- ')}`);
  process.exit(1);
}
console.log(`\nAlle controles geslaagd (${alles.length} voorbeelden).`);
