import { parseISO } from './periods.js';

/** Alleen de geldige looptijd van de rechtspersoon begrenst een persoonlijke betaling. */
export function betaalperiode(o, jaar) {
  const begin = `${jaar}-01-01`;
  const einde = `${jaar}-12-31`;
  const oprichting = parseISO(o?.startdatum) ? o.startdatum : o?.startActiviteiten;
  const van = oprichting && oprichting > begin ? oprichting : begin;
  const tot = o?.einddatum && o.einddatum < einde ? o.einddatum : einde;
  return van <= tot ? { van, tot } : null;
}

/** Een huidige moeder kan geen historische betaling hebben ontvangen voordat zij bestond.
 * Een vroegere werkmaatschappij is in die periode een mogelijke betaler. Of er daadwerkelijk
 * privégeld is ontvangen blijkt uitsluitend uit de persoonlijke bron, nooit uit het organogram. */
export function mogelijkePersoonlijkeBetaler(d, o, jaar) {
  const periode = betaalperiode(o, jaar);
  if (!periode) return false;
  if (!o.parentId) return true;
  const gezien = new Set([o.id]);
  let ouderId = o.parentId;
  while (ouderId) {
    const moeder = d.ondernemingen?.find((x) => x.id === ouderId);
    if (!moeder || gezien.has(ouderId) || !parseISO(moeder.startdatum) || moeder.startdatum <= periode.van) return false;
    gezien.add(ouderId);
    ouderId = moeder.parentId;
  }
  return true;
}
