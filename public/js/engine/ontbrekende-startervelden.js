import { fmt } from '../util.js';
import { heeftBedrag } from './financieel.js';
import { eindeBoekjaren, parseISO } from './periods.js';

/** Dezelfde persoonlijke inkomensposten voeden het bronblad en de startersberekening. */
export function starterInkomensbronnen(d, o, start) {
  const datum = parseISO(start);
  if (!datum) return [];
  const jaar = datum.y;
  const kalenderjaar = start === `${jaar}-01-01`;
  const velden = [jaar - 2, jaar - 1].map((y) => ({
    stuk: 'Jaaropgave(n) loondienst', post: 'Fiscaal loon vóór start onderneming',
    jaar: y, periode: `01-01-${y} tot en met 31-12-${y}`,
    waarde: d.ib?.[y]?.voorStart, bind: `ib.${y}.voorStart`, onderneming: 'Aanvrager',
  }));
  const tot = eindeBoekjaren(start);
  const boekjaar = o.jaren?.[jaar];
  const jaarwinst = d.ib?.[jaar]?.perOnd?.[o.id]?.sfw;
  const bekendDeel = !kalenderjaar && !o.voortzetting && boekjaar?.status === 'definitief'
    && boekjaar.van === start && boekjaar.tot === `${jaar}-12-31` && heeftBedrag(jaarwinst);
  velden.push({
    stuk: kalenderjaar ? 'IB-aangifte' : 'Resultaatspecificatie met fiscale aansluiting over de eerste twaalf maanden',
    post: 'Eigen aandeel in de fiscale winst over het eerste ondernemersjaar',
    periode: `${fmt.datum(start)} tot en met ${fmt.datum(tot)}`, jaar,
    toelichting: bekendDeel ? `In de IB staat ${fmt.eur(Number(jaarwinst))} vanaf de start t/m 31-12-${jaar}. Onderbouw ook de winst van 01-01-${jaar + 1} t/m ${fmt.datum(tot)} en vul het totaal over twaalf maanden in.` : '',
    waarde: kalenderjaar ? jaarwinst : o.starterResultaten?.[start],
    bind: kalenderjaar ? `ib.${jaar}.perOnd.${o.id}.sfw` : `ond:${o.id}.starterResultaten.${start}`,
  });
  return velden.map((v) => ({ onderneming: o.naam || 'Onderneming', ...v, tab: 'ib', ondId: o.id }));
}

export function ontbrekendeStartervelden(d, r) {
  if (!['BUNQ', 'TULP'].includes(r.kader) || Number.isFinite(r.rekenuitkomst?.bedrag)) return [];
  return (r.beleid?.checks || []).flatMap((c) => c.starterBronnen || []);
}
