// Wat op de berekeningsdatum aan cijfers en stukken vereist is. De tijdlijn volgt de toetskaders:
// 1 februari t/m Q4 vorig jaar, definitieve cijfers vanaf de datum van het kader, 1 augustus t/m Q2 en 1 november t/m Q3.
import { KADERS } from './kaders.js';
import { nhgKwartaaltermijn, opOfNa, parseISO } from './periods.js';

const datumNL = (iso) => String(iso).split('-').reverse().join('-');
const dagMaand = ({ d, m }) => `${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}`;

/** De ingestelde datum waarop het vorige boekjaar het standaard laatste toetsjaar wordt. */
export function toetsjaargrens(kader) {
  const jaarkader = kader?.beleid && kader.nhg ? KADERS.NHG : kader;
  return jaarkader?.definitiefVerplichtVanaf || KADERS.NHG.definitiefVerplichtVanaf;
}

/**
 * Tussentijdse cijfers die op de datum minimaal nodig zijn.
 * @returns {{jaar:number, kwartaal:number, tot:string, vanaf:string}|null}
 */
export function tussentijdseEis(kader, datum, beleid) {
  if (kader?.beleid) {
    // Alleen een route die de NHG-kwartaalstukken overneemt volgt deze documenttermijnen.
    const nhgStukken = beleid?.methode === 'nhg' && beleid.documenten?.some((stuk) => stuk.categorie === 'ob_aangifte' && stuk.verplicht !== false);
    return nhgStukken ? nhgKwartaaltermijn(datum) : null;
  }
  return kader?.tussentijdsVerplichtVanaf ? nhgKwartaaltermijn(datum, toetsjaargrens(kader)) : null;
}

/**
 * De eisen die op de berekeningsdatum gelden voor het gekozen kader.
 * @param {object} kader toetskader
 * @param {string} datum berekeningsdatum (ISO)
 * @param {{T3?:number, beleid?:object, kwartaalstukken?:boolean}} opties laatste toetsjaar en toepasselijke documentroute
 */
export function vereistenOp(kader, datum, { T3, beleid, kwartaalstukken = true } = {}) {
  const p = parseISO(datum);
  if (!p || !kader) return { datum, definitief: null, tussentijds: null, omzetbelasting: [], teksten: [] };
  const def = toetsjaargrens(kader);
  const definitiefVerplicht = opOfNa(datum, def.m, def.d);
  const tussentijds = kwartaalstukken ? tussentijdseEis(kader, datum, beleid) : null;
  const omzetbelasting = tussentijds && kader.familie !== 'ABN'
    ? Array.from({ length: tussentijds.kwartaal }, (_, i) => ({ jaar: tussentijds.jaar, kwartaal: i + 1 })) : [];
  const btwTekst = omzetbelasting.length ? ` en de aangiften omzetbelasting Q1 t/m Q${tussentijds.kwartaal} ${tussentijds.jaar}` : '';
  // Enkele profielen hebben alleen een standaardtoetsjaar, zonder eigen ingangsdatum voor definitieve cijfers.
  const heeftBeleidsdatum = !kader.beleid || kader.nhg || !!kader.beleid.definitiefVanaf;
  const datumtekst = definitiefVerplicht
    ? `De definitieve cijfers over ${p.y - 1} zijn verplicht (sinds ${dagMaand(def)}-${p.y}).`
    : `De definitieve cijfers over ${p.y - 1} zijn verplicht vanaf ${dagMaand(def)}-${p.y}.`;
  const teksten = [
    heeftBeleidsdatum ? datumtekst : `Het laatst afgesloten kalenderjaar (${p.y - 1}) is het standaard laatste toetsjaar.`,
    ...(T3 ? [`Laatste toetsjaar: ${T3}.`] : []),
    ...(tussentijds ? [`Tussentijdse cijfers tot en met ${datumNL(tussentijds.tot)}${btwTekst} zijn nodig.`] : []),
  ];
  const definitief = heeftBeleidsdatum ? { jaar: p.y - 1, verplicht: definitiefVerplicht, vanaf: `${dagMaand(def)}-${p.y}` } : null;
  return { datum, definitief, tussentijds, omzetbelasting, teksten };
}
