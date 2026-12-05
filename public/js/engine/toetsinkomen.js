import { rond2 } from '../util.js';
import { abnToetsboxen } from './abn-bronvergelijking.js';

/**
 * Reken een gezamenlijk plafond of een afslag door in de herleidbare bijdragen.
 * De kaderberekening past eerst elke specifiek aan een box toegewezen correctie toe.
 * Verdeel in centen en ken het afrondingsverschil aan de tweede box toe.
 */
export function begrensBoxen(bedrag, box1, box2) {
  const onbekend = { box1: null, box2: null, verdeling: null };
  if (![bedrag, box1, box2].every(Number.isFinite)) return onbekend;
  const totaal = Math.round(rond2(bedrag) * 100);
  const som = box1 + box2;
  // Het ABN-Woonbeleid laat een verlies in het berekende ondernemersinkomen staan,
  // ook als daarnaast positief dividend is ontvangen. Bewaar die onderlinge verrekening.
  if ((box1 < 0 || box2 < 0) && Math.round(som * 100) === totaal) {
    const tweede = Math.round(box2 * 100);
    return { box1: (totaal - tweede) / 100, box2: tweede / 100, verdeling: null };
  }
  if (bedrag < 0 || box1 < 0 || box2 < 0) return onbekend;
  if (som === 0) return totaal ? onbekend : { box1: 0, box2: 0, verdeling: null };
  // Bij gewone afronding blijft het afzonderlijk berekende dividend/winstdeel intact.
  // Als uitsluitend box 2 nog fracties van een cent bevat, sluit de afronding daar aan.
  if (bedrag === Math.round(som) || totaal === Math.round(som * 100)) {
    const onafgerond2 = Math.abs(box2 - rond2(box2)) > 1e-8 && Math.abs(box1 - rond2(box1)) <= 1e-8;
    const tweede = onafgerond2 ? totaal - Math.round(box1 * 100) : Math.round(box2 * 100);
    const toebedeeld = Math.max(0, Math.min(totaal, tweede));
    return { box1: (totaal - toebedeeld) / 100, box2: toebedeeld / 100, verdeling: null };
  }
  const eerste = Math.min(totaal, Math.round(totaal * (box1 / som)));
  const gewijzigd = Math.abs(bedrag - som) >= 0.011 && box1 > 0 && box2 > 0;
  return { box1: eerste / 100, box2: (totaal - eerste) / 100,
    verdeling: gewijzigd ? 'Het dossierbedrag is naar verhouding van de gewogen boxbedragen verdeeld.' : null };
}

/** Rekenresultaat voor de vergelijking, de berekening en het rapport. */
export function toetsinkomenNaBegrenzing(kader, bedrag, inkomen, beleid, soort) {
  const uit = { bedrag: null, box1: null, box2: null, indicatieBron: null, boxBron: null, verdeling: null, toelichting: null };
  if (!Number.isFinite(bedrag) || soort === 'ANALYSE') return uit;
  if (soort === 'NUL') return { ...uit, bedrag: 0, box1: 0, box2: 0, indicatieBron: 'kader' };
  const indicatieBron = beleid?.rekenBron || beleid?.indicatieBron || 'kader';
  const bron = beleid || (kader.familie === 'ABN' ? abnToetsboxen(inkomen) : inkomen);
  const beleidsBron = { 'nhg-referentie': 'NHG-referentie', 'zib-jaargrondslag': 'InCoyle-jaargrondslag', kader: 'Berekende indicatie' };
  const boxBron = bron?.boxBron || (beleid ? beleidsBron[indicatieBron] : null);
  const boxen = begrensBoxen(bedrag, bron?.box1, bron?.box2);
  return { bedrag: rond2(bedrag), ...boxen, indicatieBron, boxBron, verdeling: bron?.verdeling || boxen.verdeling, toelichting: beleid?.rekenToelichting || null };
}
