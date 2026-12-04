// Startersmethode zoals in de rekensoftware voor inkomensverklaringen: het inkomen over een gekozen periode,
// herleid naar een jaar en vermenigvuldigd met de factor van de geldverstrekker:
//   zakelijk inkomen = [(inkomen over de periode) / aantal maanden ondernemer × 12] × factor.
// Zonder keuze in het dossier rekent elk toetskader zoals het dat zelf voorschrijft.
import { starterFactor } from './kaders.js';
import * as P from './periods.js';
import { cel, g } from './trace.js';
import { num, rond } from '../util.js';

export const STARTERS_PERIODES = ['12', '24', '36', 'alle'];
const LABEL = { 12: '12 maanden', 24: '24 maanden', 36: '36 maanden', alle: 'Hele periode ondernemerschap' };

const pctTekst = (x) => `${Math.round(num(x) * 100)}%`;
const maandTekst = (m) => String(Math.round(num(m) * 100) / 100).replace('.', ',');

/** De keuze in het dossier: 'auto' (niets gekozen), 'ja' of 'nee', met de gekozen periode. Een gekozen periode betekent ja. */
export function startersKeuze(inst = {}) {
  const k = inst?.startersmethode || {};
  const periode = STARTERS_PERIODES.includes(String(k.periode ?? '')) ? String(k.periode) : '';
  const toepassen = k.toepassen === 'ja' || k.toepassen === 'nee' ? k.toepassen : periode ? 'ja' : 'auto';
  return { toepassen, periode };
}

/** Maanden ondernemerschap in boekjaar y: een volledig jaar is 12, het startjaar telt vanaf de startdatum. */
export function maandenInJaar(y, start) {
  const s = P.parseISO(start);
  if (!s || s.y < y) return 12;
  if (s.y > y) return 0;
  return Math.min(12, P.maandenInclusief(start, `${y}-12-31`));
}

/**
 * De perioden waaruit de acceptant kan kiezen. Een periode van 12, 24 of 36 maanden eindigt op 31 december van het
 * laatste toetsjaar; de hele periode loopt vanaf de start en neemt de gerealiseerde cijfers van het lopende jaar mee.
 * @param {object|null} kader toetskader (null bij een inkomensanalyse: dan geen factor)
 * @param {{T:number[], start:string, cj?:{heeft:boolean, maanden:number}}} p
 */
export function startersPeriodes(kader, { T, start, cj = null }) {
  const lopend = cj?.heeft ? num(cj.maanden) : 0;
  return STARTERS_PERIODES.map((id) => {
    const jaren = id === 'alle' ? T.filter((y) => maandenInJaar(y, start) > 0) : T.slice(-(Number(id) / 12));
    const inJaren = jaren.reduce((s, y) => s + maandenInJaar(y, start), 0);
    const maanden = id === 'alle' ? inJaren + lopend : Number(id);
    const nodig = id === 'alle' ? 12 : Number(id);
    const beschikbaar = (id === 'alle' ? maanden : inJaren) >= nodig;
    return {
      id, label: LABEL[id], jaren, maanden: Math.round(maanden * 100) / 100, metLopend: id === 'alle' && lopend > 0,
      factor: kader ? starterFactor(kader, maanden).factor : null, beschikbaar,
      reden: beschikbaar ? '' : `De onderneming bestaat in ${jaren.length ? jaren.join(' en ') : 'de toetsjaren'} korter dan ${nodig} maanden.`,
    };
  });
}

/** De gekozen periode, anders de langste volledige periode die beschikbaar is. */
export function kiesPeriode(opties, gekozen) {
  const ok = opties.filter((o) => o.beschikbaar);
  return ok.find((o) => o.id === gekozen) || ok.filter((o) => o.id !== 'alle').pop() || ok[0] || null;
}

/**
 * Het inkomen volgens de startersmethode over de gekozen periode.
 * @param {object} periode uit startersPeriodes
 * @param {{perJaar:Object<number,number>, start:string, cj?:{cReal:number, maanden:number}, factor?:number}} p
 */
export function berekenStartersmethode(periode, { perJaar, start, cj = null, factor = periode.factor }) {
  const som = periode.jaren.reduce((s, y) => s + num(perJaar[y]), 0) + (periode.metLopend ? num(cj?.cReal) : 0);
  const maanden = periode.jaren.reduce((s, y) => s + maandenInJaar(y, start), 0) + (periode.metLopend ? num(cj?.maanden) : 0);
  const jaarbasis = maanden > 0 ? rond((som / maanden) * 12) : 0;
  const f = Number.isFinite(factor) ? factor : 1;
  const bedrag = rond(jaarbasis * f);
  return {
    handmatig: true, periode: periode.id, periodeLabel: periode.label, jaren: periode.jaren, metLopend: periode.metLopend,
    maandinkomen: maanden > 0 ? som / maanden : null, som: rond(som), maanden: Math.round(maanden * 100) / 100, jaarbasis, factor: f, bedrag,
    formule: `(${g(som)} / ${maandTekst(maanden)} × 12) × ${pctTekst(f)} = ${g(bedrag)}`,
  };
}

/** Rekenstappen van de startersmethode in een sectie van de rekenstappen. */
export function traceStartersmethode(s, kolom, uitkomst) {
  const jaren = `${uitkomst.jaren.join(', ')}${uitkomst.metLopend ? ' en het lopende jaar' : ''}`;
  const zakelijk = uitkomst.bedragZakelijk ?? uitkomst.bedrag;
  s.rij('Periode ondernemerschap in de berekening', { [kolom]: cel(maandTekst(uitkomst.maanden) + ' maanden', jaren, 'tekst') });
  s.rij('Gemiddeld ondernemersinkomen per maand', { [kolom]: cel(uitkomst.maandinkomen, `${g(uitkomst.som)} / ${maandTekst(uitkomst.maanden)} =`) });
  s.rij(`Startersmethode: inkomen uit de onderneming over ${uitkomst.periodeLabel.toLowerCase()} (${jaren}), herleid naar een jaar`,
    { [kolom]: cel(uitkomst.jaarbasis, `${g(uitkomst.som)} / ${maandTekst(uitkomst.maanden)} × 12 =`) });
  s.rij(`× factor ${pctTekst(uitkomst.factor)}`, { [kolom]: cel(zakelijk, `${g(uitkomst.jaarbasis)} × ${pctTekst(uitkomst.factor)} =`) });
  if (uitkomst.overigErbij) {
    s.rij(`+ looninkomen naast de onderneming en resultaat uit overige werkzaamheden ${kolom}`,
      { [kolom]: cel(uitkomst.bedrag, `${g(zakelijk)} + ${g(uitkomst.overigErbij)} =`) });
  }
}

/**
 * Melding als de keuze van de acceptant afwijkt van wat het toetskader automatisch doet.
 * @param {{toepassen:string}} keuze
 * @param {boolean} automatisch past het kader hier zelf een startersroute toe?
 * @param {string} naam korte naam van het kader
 */
export function startersAfwijking(keuze, automatisch, naam) {
  if (keuze.toepassen === 'auto' || (keuze.toepassen === 'ja') === automatisch) return null;
  return { niveau: 'attentie', tekst: keuze.toepassen === 'ja'
    ? `De startersmethode is op keuze van de acceptant toegepast; ${naam} doet dat hier niet automatisch. Motiveer de keuze en de gekozen periode.`
    : `De startersmethode is op keuze van de acceptant niet toegepast, terwijl ${naam} de onderneming als starter ziet. Motiveer waarom het inkomen over de volledige toetsjaren bestendig is.` };
}

/** Tekst voor de stappen en de melding bij een handmatige keuze. */
export function startersStap(uitkomst) {
  return `Startersmethode op keuze van de acceptant: ${uitkomst.periodeLabel.toLowerCase()} (${uitkomst.jaren.join(', ')}${uitkomst.metLopend ? ' en het lopende jaar' : ''}): ${uitkomst.formule}.`;
}

/**
 * De startersmethode voor een totaalberekening als de acceptant 'ja' heeft gekozen, anders null.
 * Alleen het inkomen uit de onderneming wordt over de ondernemersmaanden herleid. Geef met `overig` de persoonlijke
 * inkomsten die in perJaar (en in het controlejaar) zitten: die gaan eruit, en `overig.erbij` (looninkomen naast de
 * onderneming en resultaat uit overige werkzaamheden van het laatste toetsjaar) komt na de factor weer bij het bedrag.
 * Loon vóór de start en eenmalige uitkeringen tellen zo niet mee.
 * @param {object} kader
 * @param {object} inst dossierinstellingen
 * @param {{T:number[], start:string, perJaar:Object<number,number>, cj?:object, factor?:number,
 *   overig?:{perJaar:Object<number,number>, cj?:number, erbij?:number}}} p
 */
export function handmatigeStartersmethode(kader, inst, { T, start, perJaar, cj = null, factor, overig = null }) {
  const keuze = startersKeuze(inst);
  if (keuze.toepassen !== 'ja') return null;
  const periode = kiesPeriode(startersPeriodes(kader, { T, start, cj }), keuze.periode);
  if (!periode) return null;
  const zakelijk = overig ? Object.fromEntries(Object.entries(perJaar).map(([y, v]) => [y, num(v) - num(overig.perJaar?.[y])])) : perJaar;
  const cjZakelijk = overig && cj ? { ...cj, cReal: num(cj.cReal) - num(overig.cj) } : cj;
  const uit = berekenStartersmethode(periode, { perJaar: zakelijk, start, cj: cjZakelijk, factor: factor ?? periode.factor });
  const erbij = rond(num(overig?.erbij));
  if (!erbij) return uit;
  const bedrag = rond(uit.bedrag + erbij);
  return { ...uit, bedragZakelijk: uit.bedrag, overigErbij: erbij, bedrag,
    formule: `${uit.formule.replace(/ = [^=]+$/, '')} + ${g(erbij)} = ${g(bedrag)}` };
}

/** Persoonlijke inkomsten voor de startersmethode: wat eruit gaat per jaar en wat er na de factor bij komt. */
export function overigVoorStarters(pers, T, { cjPers = 0 } = {}) {
  const T3 = T[T.length - 1];
  return {
    perJaar: Object.fromEntries(T.map((y) => [y, num(pers[y]?.totaal)])),
    cj: num(cjPers),
    erbij: num(pers[T3]?.naast) + num(pers[T3]?.row),
  };
}
