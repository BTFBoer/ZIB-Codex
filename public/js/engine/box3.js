import { fmt, isIngevuld, num, rond2 } from '../util.js';
import { solvNorm } from './kaders.js';

const centen = (bedrag) => Math.round(Math.max(0, num(bedrag)) * 100);

export function box3Verzoek(j = {}) {
  const hand = (j.vermogensCorrecties || []).filter((x) => x.type === 'box3' && num(x.bedrag) !== 0);
  if (hand.length) return hand.reduce((som, x) => som + Math.abs(num(x.bedrag)), 0);
  return isIngevuld(j.div?.box3Ingezet) ? Math.max(0, num(j.div.box3Ingezet)) : null;
}

// Begin met de balans vóór privé-inzet, ook bij dossiers met oudere correctieregels.
// De ingevoerde verdeling blijft beschikbaar om bij het jaarbudget te toetsen.
export function bronZonderInzet(ond, surplusUitsluiten) {
  let jaren;
  for (const [jaar, j] of Object.entries(ond.jaren || {})) {
    const box3 = box3Verzoek(j) !== null || j.vermogensCorrecties?.some((x) => x.type === 'box3');
    const surplus = surplusUitsluiten && (isIngevuld(j.div?.surplusOntvangen) || isIngevuld(j.div?.surplusIngezet));
    if (!box3 && !surplus) continue;
    jaren ||= { ...ond.jaren };
    const div = { ...j.div };
    delete div.box3Ingezet;
    if (surplus) {
      delete div.surplusOntvangen;
      delete div.surplusIngezet;
    }
    jaren[jaar] = { ...j, div, ...(box3 && j.vermogensCorrecties ? { vermogensCorrecties: j.vermogensCorrecties.filter((x) => x.type !== 'box3') } : {}) };
  }
  return jaren ? { ...ond, jaren } : ond;
}

export function verdeelNaarRato(rijen, budget) {
  const gevraagd = rijen.reduce((som, rij) => som + centen(rij.gevraagd), 0);
  if (!gevraagd || !budget) return 0;
  const teVerdelen = Math.min(gevraagd, budget);
  const delen = rijen.map((rij) => {
    const exact = teVerdelen * (centen(rij.gevraagd) / gevraagd);
    const basis = Math.floor(exact);
    return { rij, basis, fractie: exact - basis };
  });
  let rest = teVerdelen - delen.reduce((som, deel) => som + deel.basis, 0);
  delen.sort((a, b) => b.fractie - a.fractie || a.rij.id.localeCompare(b.rij.id));
  for (const deel of delen) {
    deel.rij.ingezet = (deel.basis + (rest > 0 ? 1 : 0)) / 100;
    rest--;
  }
  return teVerdelen;
}

export function verdeelBox3(dossier, analyses, ctx, nietMeeIds, overdrachten) {
  const onds = new Map((dossier.ondernemingen || []).map((o) => [o.id, o]));
  const keuze = dossier.instellingen?.box3Inzetten;
  const perJaar = {};
  const meldingen = [];
  const toepasbaar = ctx.kader.correctieModel === 'NHG';
  const uit = { aan: keuze === true, toepasbaar, perJaar, meldingen };
  if (!toepasbaar) return uit;
  for (const jaar of [...ctx.T, ...(ctx.C ? [ctx.C] : [])]) {
    const bron = dossier.ib?.[jaar]?.box3;
    const peildatum = `${jaar}-12-31`;
    const beschikbaar = centen(bron);
    const keuzeMaximum = dossier.instellingen?.box3Maximum?.[jaar];
    const begrensdBudget = keuze === true && isIngevuld(keuzeMaximum) ? Math.min(beschikbaar, centen(keuzeMaximum)) : beschikbaar;
    const budget = peildatum > ctx.datum ? 0 : begrensdBudget;
    const rijen = [];
    for (const a of analyses) {
      const o = onds.get(a.id);
      const j = a.jaren[jaar];
      if (a.geconsolideerd || !j?.heeftBalans || j.actief === false || o.actief === false || o.jaren?.[jaar]?.meetellen === false || (ctx.soort !== 'NUL' && nietMeeIds.has(a.id))) continue;
      const verzoek = box3Verzoek(o.jaren?.[jaar] || {});
      const handmatig = verzoek !== null;
      if (keuze === false || (!handmatig && keuze !== true)) continue;
      if (verzoek > 0) uit.aan = true;
      const verschuiving = overdrachten.filter((x) => x.jaar === jaar).reduce((som, x) => som
        + (x.naar === a.id ? x.ontvangen : 0) - (x.van === a.id ? x.ingezet : 0), 0);
      const sv = solvNorm(ctx.kader, a.soort);
      const liquiditeit = (ctx.kader.liquiditeitMin ?? 1) * j.KVVcor - j.VAcor;
      const solvabiliteit = (sv * j.TVcor - j.EVcor) / (1 - sv);
      const nodig = Math.ceil(Math.max(0, liquiditeit - verschuiving, solvabiliteit - verschuiving) * 100 - 1e-8) / 100;
      const gevraagd = handmatig ? verzoek : nodig;
      if (gevraagd || handmatig) rijen.push({ id: a.id, naam: a.naam, automatisch: !handmatig, gevraagd, ingezet: 0 });
    }
    const handmatig = verdeelNaarRato(rijen.filter((x) => !x.automatisch), budget);
    const automatisch = verdeelNaarRato(rijen.filter((x) => x.automatisch), budget - handmatig);
    const gebruikt = handmatig + automatisch;
    const reden = peildatum > ctx.datum && beschikbaar > 0 ? 'Het IB-saldo per 31 december ligt na de berekeningsdatum.' : '';
    perJaar[jaar] = { beschikbaar: beschikbaar / 100, maximum: budget / 100, bronIngevuld: isIngevuld(bron), peildatum, reden,
      ingezet: gebruikt / 100, restant: peildatum > ctx.datum ? 0 : (beschikbaar - gebruikt) / 100, ondernemingen: rijen };
    if (gebruikt || rijen.some((x) => x.gevraagd > 0)) {
      const begrensd = rijen.some((x) => centen(x.ingezet) < centen(x.gevraagd));
      meldingen.push({ niveau: begrensd ? 'attentie' : 'info',
        tekst: `${jaar}: van het vrije box 3-vermogen volgens de IB-aangifte (${fmt.eur(beschikbaar / 100)}) is ${fmt.eur(gebruikt / 100)} ingezet. ${rijen.map((x) => `${x.naam}: ${fmt.eur(x.ingezet)}`).join(', ')}.${reden ? ' ' + reden : begrensd ? ` Het jaarmaximum is ${fmt.eur(budget / 100)}.` : ''}` });
    }
  }
  return uit;
}

export function ondernemingMetInzet(o, overdrachten, box3) {
  let jaren;
  for (const [jaar, j] of Object.entries(o.jaren || {})) {
    const stromen = overdrachten.filter((x) => x.jaar === Number(jaar));
    const ontvangen = stromen.filter((x) => x.naar === o.id).reduce((som, x) => som + x.ontvangen, 0);
    const gegeven = stromen.filter((x) => x.van === o.id).reduce((som, x) => som + x.ingezet, 0);
    const privaat = box3.perJaar[jaar]?.ondernemingen.find((x) => x.id === o.id)?.ingezet;
    if (!ontvangen && !gegeven && !privaat) continue;
    const div = { ...j.div };
    if (ontvangen) div.surplusOntvangen = rond2(num(div.surplusOntvangen) + ontvangen);
    if (gegeven) div.surplusIngezet = rond2(num(div.surplusIngezet) + gegeven);
    if (privaat) div.box3Ingezet = privaat;
    jaren ||= { ...o.jaren };
    jaren[jaar] = { ...j, div };
  }
  return jaren ? { ...o, jaren } : o;
}
