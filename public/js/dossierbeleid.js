import { dossierMetNhg, kaderVoor, KADERS, SOORTEN } from './engine/kaders.js';
import { wisInkomensWijzigingen } from './engine/beoordelingsrechten.js';

/** Labels (merken) van ABN AMRO; elke andere geldverstrekker heet zoals zijn toetskader. */
export const ABN_LABELS = ['ABN AMRO', 'Florius', 'Moneyou'];

/**
 * Naam van de geldverstrekker van een dossier. Alle geldverstrekkers zijn gelijkwaardig: de naam komt uit het
 * gekozen toetskader; er is geen verzamelnaam 'Overig' en geen standaard-geldverstrekker. Leeg bij een aanvraag
 * met alleen NHG waarbij (nog) geen geldverstrekker is gekozen.
 */
export function geldverstrekkerNaam(d) {
  if (!d) return '';
  if (d.kader === 'ABN') return ABN_LABELS.includes(d.label) ? d.label : KADERS.ABN.kort;
  if (d.kader && d.kader !== 'NHG' && KADERS[d.kader]) return KADERS[d.kader].kort;
  // Oudere dossiers bewaarden bij NHG de geldverstrekker alleen als label.
  const viaLabel = Object.values(KADERS).find((k) => k.id !== 'NHG' && k.kort === d.label);
  return viaLabel ? viaLabel.kort : ABN_LABELS.includes(d.label) ? d.label : '';
}

export function dossierbeleid(d) {
  const labelKader = ABN_LABELS.includes(d.label) ? 'ABN' : Object.values(KADERS).find((k) => k.id !== 'NHG' && k.kort === d.label)?.id;
  return {
    soort: SOORTEN[d.soort] ? d.soort : 'IKV',
    // Geen standaard-geldverstrekker: zonder keuze blijft het veld leeg (alleen mogelijk met NHG of een inkomensanalyse).
    kader: d.kader !== 'NHG' && Object.hasOwn(KADERS, d.kader) ? d.kader : labelKader || '',
    metNhg: dossierMetNhg(d),
  };
}

/** Is de keuze volledig? Zonder NHG en buiten de inkomensanalyse is een geldverstrekker nodig. */
export function beleidskeuzeFout(keuze) {
  if (keuze.soort === 'ANALYSE' || keuze.metNhg === true) return '';
  return Object.hasOwn(KADERS, keuze.kader) && keuze.kader !== 'NHG' ? '' : 'Kies een geldverstrekker, of vink Met NHG aan.';
}

/** Past uitsluitend de expliciet opgeslagen keuze toe. Een ouder fiat hoort bij het oude kader. */
export function bewaarDossierbeleid(d, keuze) {
  const oud = dossierbeleid(d);
  const soort = Object.hasOwn(SOORTEN, keuze.soort) ? keuze.soort : oud.soort;
  const gekozen = Object.hasOwn(KADERS, keuze.kader) && keuze.kader !== 'NHG' ? keuze.kader : keuze.kader === '' ? '' : oud.kader;
  const metNhg = keuze.metNhg === true || keuze.kader === 'NHG';
  if (beleidskeuzeFout({ soort, kader: gekozen, metNhg })) return false;
  if (oud.soort === soort && oud.kader === gekozen && oud.metNhg === metNhg) return false;

  // Zonder gekozen geldverstrekker (alleen NHG of een inkomensanalyse) is NHG het kader van het dossier.
  Object.assign(d, { soort, kader: gekozen || 'NHG', metNhg: metNhg || !gekozen });
  if (oud.kader !== gekozen) d.label = gekozen ? KADERS[gekozen].kort : '';
  if (soort === 'ANALYSE' || !['ABN', 'NHG'].includes(kaderVoor(d).id)) d.weergave = 'viiz';
  delete d.fiat;
  delete d.fiatteur;
  delete d.teruggezet;
  wisInkomensWijzigingen(d);
  if (['beoordeling_2', 'afgerond'].includes(d.status)) d.status = 'beoordeling_1';
  return true;
}
