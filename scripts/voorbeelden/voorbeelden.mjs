// Overzicht van de bijzondere groepsvoorbeelden (ZIB-2026-0150 t/m 0155). Voeg nieuwe voorbeelden hier toe.
//
// Volgorde per voorbeeld: invoer -> rekenmodel (kern.mjs) -> consolidaties -> ZIB-dossier -> bereken() van ZIB ->
// leerpunten ("Waar let je op?") met de bedragen die ZIB zelf berekent -> definitief dossier. Zo kloppen de teksten
// altijd met de uitkomst in ZIB, ook als er later een bedrag in het model verandert.
import { bereken as berekenZIB } from '../../public/js/engine/index.js';
import { maakModel, bereken } from './kern.mjs';
import { consolideer } from './consolidatie.mjs';
import { maakDossier } from './dossier.mjs';
import { voorbeeldInbreng } from './voorbeeld-1-inbreng.mjs';
import { voorbeeldPrioriteit } from './voorbeeld-2-prioriteit.mjs';
import { voorbeeldVerkoop } from './voorbeeld-3-verkoop.mjs';
import { voorbeeldFiscaleEenheid } from './voorbeeld-4-fiscale-eenheid.mjs';
import { voorbeeldGebrokenBoekjaar } from './voorbeeld-5-gebroken-boekjaar.mjs';
import { voorbeeldMaatschap } from './voorbeeld-6-maatschap.mjs';
import { voorbeeldGetijwerk } from './voorbeeld-7-getijwerk.mjs';

export const VOORBEELDEN = [voorbeeldInbreng, voorbeeldPrioriteit, voorbeeldVerkoop, voorbeeldFiscaleEenheid, voorbeeldGebrokenBoekjaar, voorbeeldMaatschap];

/** Bedrag in de schrijfwijze van de notities: € 1.234.567 (negatief: -€ 1.234). */
export function euro(x) {
  const n = Math.round(x);
  const tekst = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 ? '-' : ''}€ ${tekst}`;
}

/** Rekent één voorbeeld door: { v (invoer), model, consolidaties, dossier, zib }. */
export function rekenVoorbeeld(maak) {
  const v = maak();
  const model = bereken(maakModel({ sleutel: v.sleutel, ondernemingen: v.ondernemingen, icLeningen: v.icLeningen, fiscaleEenheden: v.fiscaleEenheden }));
  const consolidaties = (v.consolidaties || []).map((cfg) => consolideer(model, cfg));
  let dossier = maakDossier(v, model, consolidaties);
  const zib = berekenZIB(dossier);
  if (typeof v.leerpunten === 'function') {
    v.leerpunten = v.leerpunten({ model, consolidaties, dossier, zib, euro, berekenZIB });
    dossier = maakDossier(v, model, consolidaties);
  }
  return { v, model, consolidaties, dossier, zib };
}

/** Rekent alle voorbeelden door. */
export function rekenAlles({ concern = false } = {}) {
  return (concern ? [voorbeeldGetijwerk] : VOORBEELDEN).map(rekenVoorbeeld);
}
