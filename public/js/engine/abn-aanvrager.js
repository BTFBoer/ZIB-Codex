import { gemiddelde, rond, rond2 } from '../util.js';
import { bijtellingNaDrempel, heeftBedrag } from './financieel.js';
import { extrapolatiefactor } from './periods.js';

function isDatum(waarde) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(waarde || '')) return false;
  const d = new Date(`${waarde}T00:00:00Z`);
  return Number.isFinite(d.valueOf()) && d.toISOString().slice(0, 10) === waarde;
}

function geld(waarde) {
  return heeftBedrag(waarde) ? Number(waarde) : null;
}

/** Lees het fiscale loon op aanvragerniveau, of een eerder opgeslagen en herleidbare bronverwijzing. */
export function bronDgaGezamenlijk(d, jaar) {
  const ib = d.ib?.[jaar];
  if (ib && Object.hasOwn(ib, 'dgaGezamenlijk')) return ib.dgaGezamenlijk || {};
  const archief = d.broncontrole?.aanvrager?.dgaInkomenGecombineerd?.[jaar];
  return archief?.bronnen?.loon?.locatie && archief?.bronnen?.bijtelling?.locatie ? archief : null;
}

function fiscaleLoonjaren(d, { T, C, datum }, analyses) {
  const jaren = [...T, ...(C ? [C] : [])];
  const ingevoerd = jaren.map((y) => [y, bronDgaGezamenlijk(d, y)]);
  if (!ingevoerd.some(([, b]) => b && (heeftBedrag(b.loon) || heeftBedrag(b.bijtelling)))) return null;
  const werk = analyses.filter((a) => a.soort === 'VPB' && !a.geconsolideerd);
  const blokkades = [];
  let strijdigeToedeling = false;
  const perJaar = {};
  for (const [jaar, bron] of ingevoerd) {
    const loon = geld(bron?.loon);
    const bijtelling = geld(bron?.bijtelling);
    const bronPerOnderneming = werk.map((a) => a.jaren[jaar]).filter((j) => heeftBedrag(j?.ibOnd?.loon) || heeftBedrag(j?.vwRuw?.salarisDGA));
    const verdeeld = bronPerOnderneming.reduce((som, j) => som + (geld(j.ibOnd.loon) ?? geld(j.vwRuw.salarisDGA) ?? 0), 0);
    const bijtellingVerdeeld = bronPerOnderneming.reduce((som, j) => som + Math.abs(geld(j.ibOnd.bijtelling) ?? 0), 0);
    const overlap = bronPerOnderneming.length > 0 && loon !== null;
    const verschillen = [];
    if (overlap && rond2(verdeeld) !== rond2(loon)) verschillen.push('loon');
    if (overlap && (bijtelling === null || rond2(bijtellingVerdeeld) !== rond2(Math.abs(bijtelling)))) verschillen.push('bijtelling');
    const gelijk = overlap && !verschillen.length;
    const inkomen = loon !== null && bijtelling !== null && loon >= Math.abs(bijtelling) ? rond2(loon - Math.abs(bijtelling)) : null;
    if (jaar !== C && overlap && !gelijk) {
      strijdigeToedeling = true;
      blokkades.push(`${jaar}: gezamenlijk DGA-loon of bijtelling wijkt af van de uitsplitsing per onderneming.`);
    }
    const van = bron?.van || `${jaar}-01-01`;
    const tot = bron?.tot || (jaar === C ? '' : `${jaar}-12-31`);
    const periodeBekend = isDatum(van) && isDatum(tot) && van <= tot && (!datum || tot <= datum) && Number(tot.slice(0, 4)) === jaar;
    perJaar[jaar] = { loon, bijtelling: bijtelling === null ? null : Math.abs(bijtelling), inkomen,
      van, tot, periodeBekend, loonPerBvAanwezig: bronPerOnderneming.length > 0, vergelekenMetOndernemingen: gelijk, verschillen,
      geëxtrapoleerd: jaar === C && periodeBekend && inkomen !== null && (!overlap || gelijk) ? rond(inkomen * extrapolatiefactor(van, tot)) : null };
  }
  return { perJaar, blokkades, strijdigeToedeling, werk };
}

/** Onvolledige of onderling onverenigbare velden in het loon op aanvragerniveau. */
export function teControlerenGroepsvelden(j, jaar, datum) {
  const velden = new Set();
  if (j.loon === null) velden.add('loon');
  if (j.bijtelling === null) velden.add('bijtelling');
  if (j.loon !== null && j.bijtelling !== null && j.inkomen === null) {
    velden.add('loon');
    velden.add('bijtelling');
  }
  if (!isDatum(j.van) || Number(j.van.slice(0, 4)) !== jaar) velden.add('van');
  if (!isDatum(j.tot) || Number(j.tot.slice(0, 4)) !== jaar || (datum && j.tot > datum)) velden.add('tot');
  if (isDatum(j.van) && isDatum(j.tot) && j.van > j.tot) {
    velden.add('van');
    velden.add('tot');
  }
  return [...velden];
}

/** Tel persoonlijk aangegeven groepsloon zelfstandig mee in de zakelijke jaarbedragen. */
export function loonUitGroepsaangifte(dossier, ctx, analyses) {
  const bron = fiscaleLoonjaren(dossier, ctx, analyses);
  if (!bron) return null;
  const { T, C, kader } = ctx;
  const perJaar = {};
  const bronpunten = [];
  for (const [y, j] of Object.entries(bron.perJaar)) {
    const jaar = Number(y);
    const actief = bron.werk.filter(a => a.jaren[jaar]?.actief);
    const relevant = actief.filter(a => a.meenemen && (jaar === C || a.jaren[jaar].meegeteld));
    if (!relevant.length) continue;
    if (j.loon === null && j.bijtelling === null && j.loonPerBvAanwezig) continue;
    let reden = '';
    const groepsvelden = new Set();
    const splitsingsvelden = [];
    const begin = relevant.map(a => a.start || `${jaar}-01-01`).sort()[0];
    const eind = relevant.map(a => dossier.ondernemingen.find(o => o.id === a.id)?.einddatum || `${jaar}-12-31`).sort().at(-1);
    const beginTeLaat = j.van > (begin > `${jaar}-01-01` ? begin : `${jaar}-01-01`);
    const eindTeVroeg = jaar !== C && j.tot < (eind < `${jaar}-12-31` ? eind : `${jaar}-12-31`);
    if (!j.periodeBekend || j.inkomen === null || Number(j.van.slice(0, 4)) !== jaar) {
      reden = 'Vul het gezamenlijke bruto DGA-loon, de bijtelling en de bijbehorende kalenderperiode in.';
      teControlerenGroepsvelden(j, jaar, ctx.datum).forEach((v) => groepsvelden.add(v));
      if (j.loon !== null && j.bijtelling !== null && j.inkomen === null) {
        reden = 'Controleer het gezamenlijke bruto DGA-loon en de bijtelling op de jaaropgave. De bijtelling is hoger dan het brutoloon.';
      }
    } else if (beginTeLaat || eindTeVroeg) {
      reden = 'De aangegeven loonperiode dekt de actieve toetsperiode niet. Onderbouw het loon over de hele periode.';
      if (beginTeLaat) groepsvelden.add('van');
      if (eindTeVroeg) groepsvelden.add('tot');
    } else if (j.loonPerBvAanwezig) {
      if (j.vergelekenMetOndernemingen) continue; // Het loon zit al in de ondernemingsinkomens.
      reden = 'Sluit het gezamenlijke DGA-loon en de bijtelling aan op de uitsplitsing per onderneming.';
      j.verschillen.forEach((v) => groepsvelden.add(v));
      splitsingsvelden.push(...j.verschillen);
    } else if (relevant.length !== actief.length || relevant.some(a => Number.isFinite(a.afwijkendInkomen))) {
      reden = 'Splits het gezamenlijke loon uit naar BV om de uitgesloten of afwijkend vastgestelde inkomsten te onderscheiden.';
      splitsingsvelden.push('loon');
      if (j.bijtelling > 0) splitsingsvelden.push('bijtelling');
    }
    if (reden) {
      bronpunten.push({ key: 'groepLoonbron', jaar, label: `DGA-loon uit de gezamenlijke IB-aangifte ${jaar}`, tekst: `${jaar}: ${reden}`,
        paneel: 'ib', bind: `ib.${jaar}.dgaGezamenlijk.loon`, groepsvelden: [...groepsvelden], splitsingsvelden });
      continue;
    }
    const corrigeerAuto = kader.bijtellingDGA === 'alle' || jaar === T.at(-1) || jaar === C;
    const aftrek = corrigeerAuto ? bijtellingNaDrempel(j.bijtelling, j.loon, kader.bijtellingDrempel) : 0;
    // Los opgegeven bijtelling kan al als correctie in het ondernemingsinkomen zitten.
    const alVerrekend = relevant.reduce((som, a) => som + a.jaren[jaar].inkomen.neg
      .filter(x => x.label.startsWith('Bijtelling privégebruik auto')).reduce((t, x) => t + x.bedrag, 0), 0);
    const inkomen = j.loon - aftrek;
    const aanvulling = inkomen + alVerrekend;
    const factor = jaar === C ? extrapolatiefactor(j.van, j.tot) : 1;
    perJaar[jaar] = { loon: j.loon, bijtelling: j.bijtelling, inkomen, aanvulling, extr: rond(aanvulling * factor), van: j.van, tot: j.tot };
  }
  return { perJaar, bronpunten };
}

/** Alleen afgesloten, beschikbare boekjaren dragen bij aan gemiddelde en laatste-jaarplafond. */
export function berekenDgaGezamenlijk(d, ctx, analyses, perHoofd) {
  const bron = fiscaleLoonjaren(d, ctx, analyses);
  if (!bron) return null;
  const { T } = ctx;
  const { perJaar, blokkades, strijdigeToedeling, werk } = bron;
  const hoofden = perHoofd.filter((h) => h.soort === 'VPB');
  const hoofdenMee = hoofden.filter((h) => !h.nul && h.bron !== 'geen');
  if (!hoofdenMee.length || hoofdenMee.length !== hoofden.length) {
    blokkades.push('Het gezamenlijke DGA-loon kan niet betrouwbaar worden toegerekend bij een uitgesloten of ontbrekende BV.');
  }
  if (hoofdenMee.some((h) => h.bron === 'afwijkend')) {
    blokkades.push('Het gezamenlijke DGA-loon kan overlappen met een handmatig inkomensbesluit per BV.');
  }
  if (hoofdenMee.some((h) => !h.voldoet)) {
    blokkades.push('Beoordeel eerst de voorwaarden van de BV’s waarop het gezamenlijke DGA-loon berust.');
  }
  // Een gezamenlijke loonpost heeft een gezamenlijke looptijd. Voor starters is de prognose
  // op hetzelfde niveau vereist, anders kan de laagste van afslag en prognose niet worden vastgesteld.
  const factoren = hoofdenMee.map(h => h.factor);
  const factor = factoren.length && factoren.every(Number.isFinite) ? Math.min(...factoren) : null;
  if (factor === null) blokkades.push('Onderbouw de persoonlijke ondernemersduur voor de toets van het gezamenlijke DGA-loon.');
  const actieveJaren = T.filter((jaar) => werk.some((a) => a.jaren[jaar]?.meegeteld));
  const ontbreekt = actieveJaren.filter((y) => perJaar[y].inkomen === null || !perJaar[y].periodeBekend);
  if (ontbreekt.length) blokkades.push(`Vul het bruto DGA-loon en de bijtelling over ${ontbreekt.join(', ')} in. Vul € 0 in als er geen bijtelling was.`);
  const reeks = actieveJaren.map((y) => perJaar[y].inkomen).filter(Number.isFinite);
  const berekend = reeks.length && reeks.length === actieveJaren.length ? rond2(gemiddelde(reeks)) : null;
  const laatste = perJaar[T.at(-1)]?.inkomen;
  const prognose = geld(d.instellingen?.dgaGezamenlijkePrognose);
  if (factor > 0 && factor < 1 && (prognose === null || d.instellingen?.dgaGezamenlijkePrognoseRAAA !== true)) {
    blokkades.push('Voor de starterstoets is een prognose van het gezamenlijke DGA-loon door een RA of AA nodig.');
  }
  // Zonder prognose bij een starter rekent ZIB met de afslag alleen; de prognose blijft een aandachtspunt.
  const toetsinkomen = berekend === null || laatste === null || factor === null ? null
    : factor === 1 ? Math.min(berekend, laatste)
      : factor === 0 ? 0 : prognose === null ? rond2(berekend * factor) : rond2(Math.min(berekend * factor, prognose));
  // De loonpost telt mee zodra hij te berekenen is. Wat nog moet worden onderbouwd (toedeling, voorwaarden,
  // prognose) staat als aandachtspunt bij Fiattering; het inkomen blijft zichtbaar en herleidbaar.
  const inUitkomst = Number.isFinite(toetsinkomen) && Number.isFinite(berekend);
  return { perJaar, berekend, toetsinkomen, factor, prognose, inUitkomst, blokkades, ontbreekt,
    compleet: !strijdigeToedeling && ontbreekt.length === 0 && !T.some((y) => perJaar[y].inkomen !== null && !perJaar[y].periodeBekend),
    bronJaren: actieveJaren };
}
