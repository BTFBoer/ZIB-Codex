import { fmt } from '../util.js';

/** Bedrag met centen alleen als het bedrag die heeft (bijv. de ABN AMRO-groepsberekening). */
export const geldExact = (v) => Number.isFinite(v) ? fmt.eur(v, Number.isInteger(v) ? 0 : 2) : '';

/** Herkomst van het berekende bedrag op de rekenschermen en in de inkomensanalyse. */
export function rekenbedragLabel(r) {
  const u = r.rekenuitkomst;
  if (u?.indicatieBron === 'nhg-referentie') return 'Indicatie op NHG-rekenbasis';
  if (u?.indicatieBron === 'zib-jaargrondslag') return 'InCoyle-indicatie · zakelijke jaarinkomens';
  if (u?.boxBron?.startsWith('Groepsmodel')) return `ABN AMRO · ${u.boxBron}`;
  if (r.broncontroleOpen || (r.bron === 'open' && r.bronpunten?.length)) return 'Voorlopig · broncontrole open';
  return r.beleid ? 'Indicatie volgens toetskader' : 'Berekend toetsinkomen';
}

/**
 * De uitkomst van het gekozen toetskader met herkomst en de reden van een open beoordeling.
 * @returns {{ bedrag: number|null, tekst: string, label: string, soort: string }}
 */
export function hoofduitkomst(r, { invoerOpen = false, berekend = false } = {}) {
  if (!r || r.inkomensanalyse) return { bedrag: null, tekst: '', label: '', soort: 'analyse' };
  if (r.soort === 'NUL') return { bedrag: 0, tekst: '€ 0', label: '0-verklaring', soort: 'nul' };
  if (berekend && Number.isFinite(r.rekenuitkomst?.bedrag)) {
    const bedrag = r.rekenuitkomst.bedrag;
    return { bedrag, tekst: geldExact(bedrag), label: rekenbedragLabel(r), soort: 'indicatie' };
  }
  const leeg = { bedrag: null, tekst: 'Geen cijfers', label: 'Vul de jaarcijfers in om te berekenen', soort: 'leeg' };
  if (r.bron === 'open' && (r.bronpunten?.length || r.bedrijfsverloop?.length)) {
    return { bedrag: null, tekst: 'Nog te bepalen', label: 'Onderbouw de brongegevens per toetsperiode', soort: 'open' };
  }
  if (r.beleid) {
    if (r.bron === 'geen' && r.status === 'niet_akkoord') return { bedrag: null, tekst: 'Buiten het kader', label: 'Voorwaarden niet akkoord', soort: 'geen' };
    if (r.beleid.bewijs && Number.isFinite(r.beleid.bedrag)) {
      return { bedrag: r.beleid.bedrag, tekst: geldExact(r.beleid.bedrag),
        label: r.status === 'niet_akkoord' ? 'Bewijsstuk · voorwaarden niet akkoord' : 'Op basis van bewijsstuk', soort: 'bewijs' };
    }
    const indicatie = r.rekenuitkomst?.bedrag;
    if (!Number.isFinite(indicatie)) {
      if (r.status === 'niet_akkoord') return { bedrag: null, tekst: 'Buiten het kader', label: 'Voorwaarden niet akkoord', soort: 'geen' };
      if (r.ondernemingen?.some((o) => Object.values(o.jaren || {}).some((j) => j.heeftBalans || j.heeftResultaatinvoer))) {
        return { bedrag: null, tekst: 'Nog te bepalen', label: 'Onderbouw de ontbrekende rekengegevens', soort: 'open' };
      }
      return leeg;
    }
    return { bedrag: indicatie, tekst: geldExact(indicatie), label: rekenbedragLabel(r), soort: 'indicatie' };
  }
  if (r.bron === 'afwijkend') return { bedrag: r.vastgesteld, tekst: geldExact(r.vastgesteld), label: 'Afwijkend inkomen', soort: 'afwijkend' };
  if (r.bron === 'geen') {
    return { bedrag: 0, tekst: 'Geen inkomen',
      label: Number.isFinite(r.toetsinkomen) ? `Berekend ${geldExact(r.toetsinkomen)} · voorwaarden niet akkoord` : 'Voorwaarden niet akkoord', soort: 'geen' };
  }
  const bedrag = Number.isFinite(r.vastgesteld) ? r.vastgesteld : r.toetsinkomen;
  if (!Number.isFinite(bedrag)) return leeg;
  const model = r.inkomen?.abnVaststelling;
  if (model && Number.isFinite(model.bedrag) && bedrag === model.bedrag) {
    return { bedrag, tekst: geldExact(bedrag), label: `ABN AMRO · ${model.methode === 'verticaal' ? 'verticaal' : 'horizontaal'} vastgesteld`, soort: 'abn-model' };
  }
  const label = invoerOpen ? 'Indicatie · invoer aanvullen' : r.status === 'niet_akkoord' ? 'Berekend · voorwaarden niet akkoord' : 'Berekend toetsinkomen';
  return { bedrag, tekst: geldExact(bedrag), label, soort: invoerOpen ? 'indicatie' : 'berekend' };
}
