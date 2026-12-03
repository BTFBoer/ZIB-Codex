import { detailRij } from '../schema/fields.js';
import { fmt } from '../util.js';
import { heeftBedrag } from './financieel.js';

const centen = (bedrag) => Math.round(Number(bedrag) * 100);
const euro = (cent) => fmt.eur(cent / 100, cent % 100 ? 2 : 0);

/** Alleen de eindbalans sluit op de bron aan. Voor W&V tellen de twee perioden samen op. */
export function controleerBoekjaardetails(bron, delen) {
  const punten = [];
  for (const sectie of ['balans', 'vw']) {
    const sleutel = `${sectie}Detail`;
    const perioden = sectie === 'balans' ? [delen[1]] : delen;
    for (const [post, oorspronkelijk] of Object.entries(bron[sleutel] || {})) {
      const bronbedragen = Object.entries(oorspronkelijk || {}).filter(([, v]) => heeftBedrag(v));
      if (!bronbedragen.length) continue;
      const definitie = detailRij(sectie, post);
      const naam = definitie?.label || post;
      const herkomst = new Map(bronbedragen);
      const onderdelen = new Set(herkomst.keys());
      const totaal = new Map();
      for (const j of perioden) {
        const bedragen = Object.entries(j[sleutel]?.[post] || {}).filter(([, v]) => heeftBedrag(v));
        let som = 0;
        for (const [k, v] of bedragen) {
          onderdelen.add(k);
          const cent = centen(v);
          som += cent;
          totaal.set(k, (totaal.get(k) || 0) + cent);
        }
        const hoofdpost = j[sectie]?.[post];
        if (heeftBedrag(hoofdpost) && som !== centen(hoofdpost)) {
          punten.push(`${naam} per ${fmt.datum(j.tot)}: de onderdelen tellen op tot ${euro(som)}, de hoofdpost is ${euro(centen(hoofdpost))}.`);
        }
      }
      for (const k of onderdelen) {
        const label = definitie?.detail?.find(([key]) => key === k)?.[1] || k;
        const verwacht = centen(herkomst.get(k) ?? 0);
        if (herkomst.has(k) && !totaal.has(k)) {
          punten.push(`${naam} · ${label}: neem de bronspecificatie van ${euro(verwacht)} over in de uitgebreide invoer.`);
        } else if (totaal.get(k) !== verwacht) {
          punten.push(`${naam} · ${label}: ingevoerd ${euro(totaal.get(k))}, bron ${euro(verwacht)}.`);
        }
      }
    }
  }
  return punten;
}
