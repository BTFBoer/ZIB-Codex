import { fmt } from '../util.js';
import { bronDgaGezamenlijk, teControlerenGroepsvelden } from './abn-aanvrager.js';
import { heeftBedrag } from './financieel.js';
import { ontbrekendeStartervelden } from './ontbrekende-startervelden.js';
import { betaalperiode, mogelijkePersoonlijkeBetaler } from './persoonlijke-betaler.js';
import { redenOpenInkomen } from './reken-invoer.js';

const ibPosten = {
  loon: ['Persoonlijke belastingaangifte of loonjaaropgave met aansluiting op het kalenderjaar', 'Persoonlijk bruto DGA-loon (box 1)'],
  sfw: ['IB-aangifte met winstaangifte', 'Eigen aandeel in het saldo fiscale winst (box 1)'],
  jaarinkomensbron: ['IB-aangifte met winstaangifte of definitieve jaarrekening', 'Saldo fiscale winst of resultaat uit de jaarrekening (box 1)'],
  dividend: ['Persoonlijke belastingaangifte met privédividend of dividendnota op naam van de aanvrager', 'Bruto dividend dat de aanvrager in privé heeft ontvangen (box 2)'],
};

function veld(d, p, stuk, post, toelichting = '') {
  const o = d.ondernemingen?.find((x) => x.id === p.ondId);
  const persoonlijk = o && /\.(loon|dividend)$/.test(p.bind);
  const periode = persoonlijk && betaalperiode(o, p.jaar);
  if (persoonlijk && o.parentId && mogelijkePersoonlijkeBetaler(d, o, p.jaar)) {
    toelichting = 'Controleer in de persoonlijke aangifte of loonopgave of deze vennootschap toen aan de aanvrager betaalde. De huidige moeder bestond aan het begin van deze periode nog niet. ' + toelichting;
  }
  return { stuk, post, jaar: p.jaar, periode: periode ? `${fmt.datum(periode.van)} tot en met ${fmt.datum(periode.tot)}` : `01-01-${p.jaar} tot en met 31-12-${p.jaar}`,
    onderneming: o?.naam || 'Aanvrager', ondId: p.ondId || '', tab: p.paneel, bind: p.bind, toelichting };
}

function loonbetalers(d, r, jaar) {
  return (r.ondernemingen || []).filter((a) => a.soort === 'VPB' && a.jaren[jaar]?.betaalperiode !== null
    && (!a.geconsolideerd || mogelijkePersoonlijkeBetaler(d, d.ondernemingen.find((o) => o.id === a.id), jaar))
    && a.meenemen !== false && a.jaren[jaar]?.actief && a.jaren[jaar]?.meegeteld !== false)
    .map((a) => veld(d, { jaar, ondId: a.id, paneel: 'ib', bind: `ib.${jaar}.perOnd.${a.id}.loon` }, ...ibPosten.loon));
}

function groepsloonvelden(d, r, p) {
  const jaar = p.jaar;
  const kandidaten = loonbetalers(d, r, jaar);
  const bron = bronDgaGezamenlijk(d, jaar);
  const metGroepsinvoer = bron && (heeftBedrag(bron.loon) || heeftBedrag(bron.bijtelling) || bron.van || bron.tot);
  // Eén bewezen loonbetaler volstaat voor deze jaarbron. Bij uitgesloten
  // vennootschappen kan een onverdeeld groepsbedrag niet worden toegerekend.
  if (!metGroepsinvoer && kandidaten.length) {
    const [eerste, ...overige] = kandidaten;
    return [{ ...eerste, alternatieven: overige, toelichting: kandidaten.length === 1
      ? 'Neem het fiscale loon van de aanvrager bij deze vennootschap over.'
      : 'Kies de vennootschap die volgens de jaaropgave loon heeft betaald. Splits het loon bij meerdere werkgevers per betaler uit.' }];
  }
  const groepsveld = (key, post) => veld(d, { ...p, bind: `ib.${jaar}.dgaGezamenlijk.${key}` },
    'Persoonlijke belastingaangifte of gezamenlijke loonopgave met aansluiting op het kalenderjaar', post, p.tekst);
  const labels = {
    loon: 'Gezamenlijk bruto DGA-loon (box 1)', bijtelling: 'Bijtelling privégebruik auto in het gezamenlijke loon',
    van: 'Begindatum aangegeven loonperiode controleren', tot: 'Einddatum aangegeven loonperiode controleren',
  };
  const abnJaar = r.inkomen?.dgaGezamenlijk?.perJaar?.[jaar];
  const splitsing = p.splitsingsvelden || abnJaar?.verschillen || [];
  const groep = p.groepsvelden || (abnJaar ? [...teControlerenGroepsvelden(abnJaar, jaar, r.datum), ...splitsing] : ['loon', 'bijtelling']);
  const velden = [...new Set(groep)].map((k) => groepsveld(k, labels[k]));
  for (const k of splitsing) {
    const [eerste, ...overige] = kandidaten.map((v) => ({ ...v, bind: `ib.${jaar}.perOnd.${v.ondId}.${k}` }));
    if (eerste) velden.push({ ...eerste, post: k === 'loon' ? 'Toedeling van het DGA-loon per werkgever controleren'
      : 'Toedeling van de bijtelling privégebruik auto per werkgever controleren', toelichting: p.tekst, alternatieven: overige });
  }
  return velden;
}

/** Alleen bronnen voor het open rekenbedrag. Een beoordeling of verklaring na berekening is een afzonderlijke stap. */
export function ontbrekendeBronvelden(d, r) {
  if (!r || Number.isFinite(r.rekenuitkomst?.bedrag) || redenOpenInkomen(d, r)?.titel !== 'Invoer aanvullen') return [];
  const velden = [...ontbrekendeStartervelden(d, r)];
  const punten = [...(r.beleid?.bronpunten || []), ...(r.beleid?.checks || []).flatMap((c) => c.bronpunten || []),
    ...(r.ontbrekendeInkomensbronnen || []), ...(r.bronpunten || []).filter((p) => p.key === 'groepLoonbron' && r.T?.includes(p.jaar))];
  const specifiekeLoonjaren = new Set(punten.filter((p) => p.key === 'loon').map((p) => p.jaar));
  for (const p of punten) {
    if (p.key === 'groepLoonbron') {
      if (!specifiekeLoonjaren.has(p.jaar)) velden.push(...groepsloonvelden(d, r, p));
    } else if (ibPosten[p.key]) {
      const uitleg = p.key === 'jaarinkomensbron' ? 'Open het saldo fiscale winst in de IB-aangifte. Een volledig ingevulde winst-en-verliesrekening over hetzelfde jaar onderbouwt deze jaarbron ook.'
        : p.key === 'dividend' ? 'Neem uitsluitend het bedrag op dat in dit kalenderjaar aan de aanvrager is uitgekeerd. Leg € 0 vast als de bron een nuluitkering bevestigt.'
        : p.key === 'loon' && r.kader === 'ING' ? 'Vul de jaaropgaven per werkgever in. ING accepteert ook een afzonderlijk onderbouwd bestendig jaarbedrag voor het arbeidsinkomen.' : '';
      velden.push(veld(d, p, ...ibPosten[p.key], uitleg));
    } else if (p.key === 'boekjaarperiode') {
      const periode = p.van && p.tot ? `${fmt.datum(p.van)} tot en met ${fmt.datum(p.tot)}`
        : p.van ? `Vanaf ${fmt.datum(p.van)}, einddatum ontbreekt` : p.tot ? `Tot en met ${fmt.datum(p.tot)}, begindatum ontbreekt`
        : 'Begin- en einddatum onbekend';
      const jaarcijfers = p.bind.endsWith('.vw.omzet');
      const uitleg = jaarcijfers
        ? 'Neem de cijfers over uit de jaarrekening die deze periode bestrijkt. Open de omzet op de W&V of de liquide middelen op de balans om het bronblad in te vullen.'
        : p.toelichting || 'Neem de werkelijke boekjaargrenzen en status over uit de jaarrekening.';
      const v = veld(d, p, 'Definitieve jaarrekening met boekjaarperiode',
        jaarcijfers ? 'Jaarcijfers uit de W&V of balans' : p.label, uitleg);
      if (jaarcijfers) v.invoerkeuzes = [
        { label: 'W&V · omzet', tab: 'vw', ondId: v.ondId, bind: v.bind },
        { label: 'Balans · liquide middelen', tab: 'balans', ondId: v.ondId, bind: v.bind.replace(/\.vw\.omzet$/, '.balans.liquideMiddelen') },
      ];
      velden.push({ ...v, periode: p.periode ? `Dekking van ${p.periode}` : `${periode} (toetsjaar ${p.jaar})` });
    }
  }
  const uniek = new Map();
  for (const v of velden) {
    if (v.bind && !uniek.has(v.bind + '|' + v.periode)) uniek.set(v.bind + '|' + v.periode, v);
  }
  return [...uniek.values()].sort((a, b) => a.jaar - b.jaar || a.onderneming.localeCompare(b.onderneming, 'nl'));
}
