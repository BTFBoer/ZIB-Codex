import { heeftBedrag } from './financieel.js';
import { eindeBoekjaren, parseISO } from './periods.js';
import { controleerSplitsing } from './boekjaarsplitsing.js';

/** Beoordeel de cijfers per rechtspersoon. Verschillende vennootschappen mogen gelijktijdige boekjaren hebben. */
export function controleerBronperioden(analyses, uitgesloten, ib, ondernemingen) {
  const punten = [];
  const perId = new Map(ondernemingen.map((o) => [o.id, o]));
  for (const a of analyses) {
    if (uitgesloten.has(a.id) || a.geconsolideerd) continue;
    const resultaatperioden = [];
    const ond = perId.get(a.id);
    for (const key of Object.keys(ond?.bronboekjaren || {})) {
      const jaar = Number(key);
      if (!a.jaren[jaar] && !a.jaren[jaar - 1]) continue;
      const verschillen = controleerSplitsing(ond, jaar);
      if (verschillen.length) punten.push({ ondId: a.id, jaar, key: 'splitsing', label: 'Aansluiting verlengd boekjaar',
        paneel: 'vw', bind: `ond:${a.id}.jaren.${jaar}.vw.omzet`,
        tekst: `${a.naam}: controleer de periodeverdeling van het bronboekjaar. ${verschillen[0]}` });
    }
    for (const j of Object.values(a.jaren)) {
      const punt = (key, label, tekst, paneel = 'vw', bind = `ond:${a.id}.jaren.${j.y}.van`) =>
        punten.push({ ondId: a.id, jaar: j.y, key, label, paneel, bind, tekst: `${a.naam} · ${j.y}: ${tekst}` });
      if (j.heeftResultaatinvoer && (!parseISO(j.van) || !parseISO(j.tot) || j.tot < j.van)) {
        punt('boekjaarDatum', 'Begin- en einddatum boekjaar', 'Controleer de datums van de ingevoerde winst- en verliesrekening.');
        continue;
      }
      if (!j.actief) continue;
      if (heeftBedrag(j.ibOnd?.voorbeloning) && Number(j.ibOnd.voorbeloning) !== 0 && !heeftBedrag(ib?.[j.y]?.row)) {
        punt('voorbeloning', 'Persoonlijk resultaat uit overige werkzaamheden',
          'Vul het netto kalenderjaarbedrag inclusief de gespecificeerde voorbeloning in op de IB-aangifte.', 'ib', `ib.${j.y}.row`);
      }
      if (!j.heeftResultaatinvoer) continue;
      if (j.tot > eindeBoekjaren(j.van)) {
        punt('verlengdBoekjaar', 'Verlengd boekjaar',
          `De V&W van ${j.van} t/m ${j.tot} omvat meer dan twaalf maanden. Splits de werkelijke opbrengsten en kosten per toetsperiode met de administratie als bron. Gebruik de balans per bijbehorende einddatum en de IB-aangifte per kalenderjaar.`);
      }
      resultaatperioden.push(j);
    }
    resultaatperioden.sort((a, b) => a.van.localeCompare(b.van));
    let vorige;
    for (const j of resultaatperioden) {
      if (vorige && j.van <= vorige.tot) {
        punten.push({ ondId: a.id, jaar: j.y, key: 'dubbelePeriode', label: 'Overlappende resultaatperioden', paneel: 'vw',
          bind: `ond:${a.id}.jaren.${j.y}.van`,
          tekst: `${a.naam}: de V&W van ${vorige.y} en ${j.y} overlappen. Verdeel de resultaten over aansluitende perioden en neem elke transactie eenmaal op.` });
      }
      if (!vorige || vorige.tot < j.tot) vorige = j;
    }
  }
  return punten;
}
