import { isIngevuld, num, rond } from '../util.js';
import { solvNorm } from './kaders.js';

export const kaderMetSurplus = (kader) => ['NHG', 'KNAB', 'OPT'].includes(kader.id);

/**
 * Inzet van surplus netto werkkapitaal uit meerderheidsbelangen (NHG-toelichting "Groepsverhoudingen" en Knab
 * C.8.1.2). Per jaar vult het werkkapitaal boven de normen van een vennootschap waarin de aanvrager een
 * meerderheidsbelang met zeggenschap heeft, het tekort aan liquiditeit of solvabiliteit van een andere vennootschap
 * in dezelfde groep aan.
 * - Van moeder naar (klein)dochter telt 100%.
 * - Van dochter naar haar (indirecte) aandeelhouder, of via de gezamenlijke aandeelhouder naar een zustervennootschap,
 *   telt het belang van die aandeelhouder in de gevende vennootschap.
 * - De gevende vennootschap blijft na de inzet aan de normen voor liquiditeit en solvabiliteit voldoen.
 * Handmatig vastgelegde bedragen (Diversen) gaan voor: die vennootschap-jaren doen niet automatisch mee.
 */
export function verdeelSurplusWerkkapitaal(dossier, r, st, bel, nietMeeIds = new Set()) {
  const kader = r.kaderCfg;
  const toepasbaar = kaderMetSurplus(kader) && dossier.soort !== 'NUL';
  const leeg = { aan: false, automatisch: false, toepasbaar, toegepast: false, overdrachten: [], meldingen: [] };
  if (!toepasbaar) return { ...leeg, reden: 'Dit kader of dossiertype gebruikt geen automatische surplusoverdracht.' };
  const crNorm = kader.liquiditeitMin ?? 1;
  const svNorm = solvNorm(kader, 'VPB') ?? 0.25;
  const jaren = [...r.T, ...(r.C ? [r.C] : [])];
  const onds = new Map((dossier.ondernemingen || []).map((o) => [o.id, o]));
  const analyses = new Map((r.ondernemingen || []).map((a) => [a.id, a]));
  const nietStarter = r.persoonlijkeDuur?.maanden >= 36;
  const automatisch = (a) => nietStarter && onds.get(a.id)?.zeggenschap === true;
  const keuze = dossier.instellingen?.surplusWerkkapitaal;
  const standaard = [...analyses.values()].some((a) => a.soort === 'VPB' && !nietMeeIds.has(a.id) && !a.geconsolideerd
    && automatisch(a) && st.links.some((l) => l.ouder === a.id || l.kind === a.id)
    && jaren.some((jaar) => bel.get(a.id)?.belangJaar(jaar) > 0.5 && bel.get(a.id)?.ketenJaar(jaar)));
  const aan = keuze ?? standaard;
  if (!aan) return { ...leeg, automatisch: standaard, reden: keuze === false ? 'Surplusinzet is uitgezet.' : 'Geen bestaande groep met een vastgelegde zelfstandige dividendbevoegdheid in een meerderheidsbelang.' };
  const ouders = new Map();
  for (const l of st.links) {
    if (!ouders.has(l.kind)) ouders.set(l.kind, []);
    ouders.get(l.kind).push(l);
  }
  // Belang van a in b via alle afzonderlijke aandeelhouderspaden van dat jaar.
  const ketenBelang = (a, b, y, pad = new Set()) => {
    if (a === b) return 1;
    let totaal = null;
    for (const l of ouders.get(b) || []) {
      if (pad.has(l.ouder)) continue;
      const k = ketenBelang(a, l.ouder, y, new Set([...pad, b]));
      if (k !== null) totaal = (totaal ?? 0) + k * l.pctJaar(y);
    }
    return totaal === null ? null : Math.min(1, totaal);
  };
  const voorouders = (id, y, pad = new Set()) => (ouders.get(id) || []).flatMap((l) =>
    pad.has(l.ouder) || l.pctJaar(y) <= 0 ? [] : [l.ouder, ...voorouders(l.ouder, y, new Set([...pad, id]))]);
  const factorVoor = (gever, ontvanger, y) => {
    if (ketenBelang(gever, ontvanger, y) > 0) return 1;
    let beste = null;
    for (const h of [ontvanger, ...voorouders(ontvanger, y)]) {
      const k = ketenBelang(h, gever, y);
      if (k !== null && k > 0) beste = Math.max(beste ?? 0, k);
    }
    return beste;
  };
  const handmatig = (id, y) => {
    const div = onds.get(id)?.jaren?.[y]?.div || {};
    return isIngevuld(div.surplusOntvangen) || isIngevuld(div.surplusIngezet);
  };
  const overdrachten = [];
  for (const y of jaren) {
    const kandidaten = [...analyses.values()].filter((a) => a.soort === 'VPB' && !nietMeeIds.has(a.id) && a.meenemen !== false && !a.geconsolideerd
      && a.jaren[y]?.actief !== false && a.jaren[y]?.heeftBalans && onds.get(a.id)?.actief !== false && !handmatig(a.id, y));
    const ruimte = new Map();
    const tekort = new Map();
    for (const a of kandidaten) {
      const j = a.jaren[y];
      const VA = num(j.VAcor);
      const KVV = num(j.KVVcor);
      const EV = num(j.EVcor);
      const TV = num(j.TVcor);
      const belang = bel.get(a.id);
      const meerderheid = belang?.ketenJaar(y) && belang.belangJaar(y) > 0.5;
      // Ruimte: wat de vennootschap kan missen zonder zelf onder de normen te zakken.
      const liqRuimte = VA - crNorm * KVV;
      const solvRuimte = (EV - svNorm * TV) / (1 - svNorm);
      const moederBevoegd = kader.id !== 'KNAB' || onds.get(a.id)?.zeggenschap === true
        || (ouders.get(a.id) || []).some((l) => l.pctJaar(y) > 0.5 && onds.get(l.ouder)?.zeggenschap === true);
      const bevoegd = (keuze === true || automatisch(a)) && moederBevoegd;
      if (meerderheid && bevoegd && liqRuimte > 0 && solvRuimte > 0) ruimte.set(a.id, Math.floor(Math.min(liqRuimte, solvRuimte) * 100 + 1e-8));
      // Tekort: wat nodig is om aan de normen voor liquiditeit en solvabiliteit te voldoen.
      const liqTekort = crNorm * KVV - VA;
      const solvTekort = TV > 0 ? (svNorm * TV - EV) / (1 - svNorm) : 0;
      const nodig = Math.max(0, liqTekort, solvTekort);
      if (nodig > 0) tekort.set(a.id, Math.ceil(nodig * 100 - 1e-8));
    }
    const ontvangers = [...tekort.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    for (const [ontvanger, nodig] of ontvangers) {
      let rest = nodig;
      const gevers = [...ruimte.entries()].filter(([id, x]) => id !== ontvanger && x > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      for (const [gever, beschikbaar] of gevers) {
        if (rest <= 0.5) break;
        const factor = factorVoor(gever, ontvanger, y);
        if (!factor) continue;
        const ontvangen = Math.min(rest, Math.floor(beschikbaar * factor + 1e-8));
        if (!ontvangen) continue;
        const ingezet = Math.min(beschikbaar, Math.ceil(ontvangen / factor - 1e-8));
        overdrachten.push({ jaar: y, van: gever, naar: ontvanger, ontvangen: ontvangen / 100, ingezet: ingezet / 100, factor });
        ruimte.set(gever, beschikbaar - ingezet);
        rest -= ontvangen;
      }
    }
  }
  const naam = (id) => analyses.get(id)?.naam || onds.get(id)?.naam || id;
  const meldingen = overdrachten.map((x) => ({ niveau: 'info',
    tekst: `${x.jaar}: surplus werkkapitaal van ${naam(x.van)} ingezet bij ${naam(x.naar)}: € ${rond(x.ontvangen).toLocaleString('nl-NL')}${x.factor < 1 ? ` (${Math.round(x.factor * 1000) / 10}% belang; ingezet € ${rond(x.ingezet).toLocaleString('nl-NL')})` : ''}.` }));
  return { aan: true, automatisch: standaard, toepasbaar, toegepast: overdrachten.length > 0, overdrachten, meldingen,
    ...(overdrachten.length ? {} : { reden: 'Geen meerderheidsbelang met surplus werkkapitaal en geen tekort bij een andere groepsmaatschappij.' }) };
}
