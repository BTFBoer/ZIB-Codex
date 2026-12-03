import { balansTotalen, heeftBalans, heeftBedrag, heeftResultaatinvoer } from './financieel.js';
import { controleerBoekjaardetails } from './boekjaardetails.js';
import { addDaysISO, addMonthsISO, eindeBoekjaren, parseISO } from './periods.js';
import { clone, num } from '../util.js';

// Deze specificaties beschrijven bedragen over een periode. Balanscorrecties beschrijven een peildatum.
const stromen = new Set(['incidenteleBaten', 'incidenteleLasten', 'willekeurigeAfschrijving', 'investeringsaftrek',
  'beperktAftrekbaar', 'vervallenHuurlasten', 'aflossingenLVV', 'correctieDeelneming', 'overigePositief', 'overigeNegatief',
  'dividenduitkering', 'managementFeeBetaald']);

export function splitsgrens(van, tot) {
  if (!parseISO(van) || !parseISO(tot) || tot <= eindeBoekjaren(van) || tot > eindeBoekjaren(van, 2)) return null;
  const tweedeVan = addMonthsISO(addDaysISO(tot, 1), -12);
  if (van >= tweedeVan || tweedeVan > tot) return null;
  return { eersteVan: van, eersteTot: addDaysISO(tweedeVan, -1), tweedeVan, tweedeTot: tot };
}

export function kanBoekjaarSplitsen(ond, jaar) {
  const j = ond.jaren?.[jaar];
  if (!j || !splitsgrens(j.van, j.tot) || Number(j.tot.slice(0, 4)) !== jaar || !heeftResultaatinvoer({ vw: j.vw })) return false;
  const vorig = ond.jaren[jaar - 1] || {};
  const overdracht = j.aandelenwijziging;
  if (overdracht && Object.values(overdracht).some((v) => v !== null && v !== undefined && v !== '')
    && (!parseISO(overdracht.datum) || overdracht.datum < j.van || overdracht.datum > j.tot || !heeftBedrag(overdracht.voorPct) || !heeftBedrag(j.aandeelPct))) return false;
  const zelfstandig = (x) => x && Object.keys(x).length > 0;
  return !ond.bronboekjaren?.[jaar] && !Object.keys(vorig).some((k) => !['aandeelPct', 'meetellen', 'status'].includes(k) && (typeof vorig[k] === 'object' ? zelfstandig(vorig[k]) : vorig[k] != null))
    && ![j.bzi, j.geldstromen, j.winstCorrecties, j.vermogensCorrecties].some(zelfstandig);
}

/** Bewaar het gehele bronboekjaar voordat de twee echte verslagperioden worden ingevoerd. */
export function splitsBoekjaar(ond, jaar) {
  if (!kanBoekjaarSplitsen(ond, jaar)) return false;
  const j = ond.jaren[jaar];
  const grens = splitsgrens(j.van, j.tot);
  ond.bronboekjaren ??= {};
  ond.bronboekjaren[jaar] = clone(j);
  const periodeVlaggen = Object.fromEntries(['incidenteleLastenFiscaal', 'cashflowNietToepassen']
    .filter((k) => typeof j.div?.[k] === 'boolean').map((k) => [k, j.div[k]]));
  const jaarKeuzes = Object.fromEntries(['meetellen', 'aandeelPct'].filter((k) => j[k] != null).map((k) => [k, j[k]]));
  ond.jaren[jaar - 1] = { status: j.status, ...jaarKeuzes, ...ond.jaren[jaar - 1], van: grens.eersteVan, tot: grens.eersteTot, balans: {}, vw: {}, div: periodeVlaggen };
  ond.jaren[jaar] = { ...j, van: grens.tweedeVan, vw: {}, vwDetail: {},
    div: Object.fromEntries(Object.entries(j.div || {}).filter(([k]) => !stromen.has(k))) };
  if (j.aandelenwijziging?.datum) {
    const v = j.aandelenwijziging;
    const vroeg = v.datum < grens.tweedeVan;
    delete ond.jaren[jaar].aandelenwijziging;
    ond.jaren[jaar - 1].aandeelPct = vroeg ? j.aandeelPct : v.voorPct;
    ond.jaren[vroeg ? jaar - 1 : jaar].aandelenwijziging = { datum: v.datum, voorPct: v.voorPct };
  }
  return true;
}

/** Aansluiting op elke geldpost verhindert dat een verschoven kostenpost toevallig dezelfde nettowinst geeft. */
export function controleerSplitsing(ond, jaar) {
  const bron = ond.bronboekjaren?.[jaar];
  if (!bron) return [];
  const grens = splitsgrens(bron.van, bron.tot);
  if (!grens) return ['Controleer de datums van het oorspronkelijke boekjaar.'];
  const delen = [ond.jaren?.[jaar - 1] || {}, ond.jaren?.[jaar] || {}];
  const punten = [];
  if (delen[0].van !== grens.eersteVan || delen[0].tot !== grens.eersteTot || delen[1].van !== grens.tweedeVan || delen[1].tot !== grens.tweedeTot)
    punten.push('De twee resultaatperioden moeten aansluiten op de oorspronkelijke begin- en einddatum en de gekozen splitsdatum.');
  const overdracht = bron.aandelenwijziging;
  if (overdracht?.datum) {
    const vroeg = overdracht.datum < grens.tweedeVan;
    const deel = delen[vroeg ? 0 : 1];
    const wijziging = deel.aandelenwijziging;
    if (wijziging?.datum !== overdracht.datum || !heeftBedrag(wijziging?.voorPct) || num(wijziging.voorPct) !== num(overdracht.voorPct)
      || !delen.every((j, i) => heeftBedrag(j.aandeelPct) && num(j.aandeelPct) === num(i === 0 && !vroeg ? overdracht.voorPct : bron.aandeelPct))) {
      punten.push('De overdrachtsdatum en aandelenbelangen moeten aansluiten op het oorspronkelijke boekjaar.');
    }
    if (heeftBedrag(overdracht.dividendVoor) && heeftBedrag(overdracht.dividendNa)) {
      const uiterste = overdracht.datum === deel.van;
      const voor = uiterste ? 0 : wijziging?.dividendVoor;
      const na = uiterste ? deel.div?.dividenduitkering : wijziging?.dividendNa;
      const vast = delen[vroeg ? 1 : 0].div?.dividenduitkering;
      if (![voor, na, vast].every(heeftBedrag) || Math.abs(num(voor) + (vroeg ? 0 : num(vast)) - num(overdracht.dividendVoor)) > 0.01
        || Math.abs(num(na) + (vroeg ? num(vast) : 0) - num(overdracht.dividendNa)) > 0.01) {
        punten.push('Specificeer het dividend van beide deelperioden. Het totaal vóór en na de aandelenoverdracht moet per tijdvak op het oorspronkelijke boekjaar aansluiten.');
      }
    }
  }
  for (const [i, jd] of delen.entries()) {
    const y = jaar - 1 + i;
    if (!heeftResultaatinvoer({ vw: jd.vw })) punten.push(`Vul de werkelijke V&W over de deelperiode van ${y} in.`);
    if (!heeftBalans(jd.balans) || Math.abs(balansTotalen(jd.balans).VERSCHIL) > 0.01) punten.push(`Vul een sluitende balans in per ${jd.tot || y}.`);
    if (num(jd.div?.incidenteleLasten ?? jd.vw?.bijzondereLasten) && !!jd.div?.incidenteleLastenFiscaal !== !!bron.div?.incidenteleLastenFiscaal)
      punten.push(`Controleer voor ${y} de fiscale kwalificatie van de incidentele lasten tegenover het bronboekjaar.`);
    if (!!jd.div?.cashflowNietToepassen !== !!bron.div?.cashflowNietToepassen)
      punten.push(`Controleer voor ${y} de keuze voor de cashflowcorrectie tegenover het bronboekjaar.`);
  }
  for (const sectie of ['vw', 'div', 'balans']) {
    const keys = new Set([bron, ...delen].flatMap((j) => Object.keys(j[sectie] || {})));
    for (const key of keys) {
      if (sectie === 'vw' && ['fte', 'prognose'].includes(key) || sectie === 'div' && !stromen.has(key)) continue;
      const waarde = (j) => num(j[sectie]?.[key]);
      const totaal = sectie === 'balans' ? waarde(delen[1]) : waarde(delen[0]) + waarde(delen[1]);
      if (sectie === 'div' && heeftBedrag(bron.div?.[key]) && delen.some((j) => !heeftBedrag(j.div?.[key])))
        punten.push(`div.${key}: specificeer het bedrag voor beide deelperioden, ook bij nul.`);
      else if (Math.abs(totaal - waarde(bron)) > 0.011) punten.push(`${sectie}.${key}: ingevoerd ${totaal}, bron ${waarde(bron)}.`);
    }
  }
  return punten.concat(controleerBoekjaardetails(bron, delen));
}
