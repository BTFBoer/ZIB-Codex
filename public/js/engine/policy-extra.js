import { beleidsstap as stap, beleidscontrole } from './trace.js';
import { fmt, gemiddelde, isIngevuld, num, rond, rond2 } from '../util.js';
import { balansOntbreekt, heeftAggBalans, heeftBalans, heeftBedrag, heeftResultaatinvoer, nhgInkomenBeschikbaar } from './financieel.js';
import { metOpstellers, metViiz, nhgOpstellers, opstellersPerRoute } from './policy-opstellers.js';
import { addDaysISO, addMonthsISO, parseISO } from './periods.js';
import { ondernemersduur } from './ondernemersduur.js';
import { starterInkomensbronnen } from './ontbrekende-startervelden.js';
import { mogelijkePersoonlijkeBetaler } from './persoonlijke-betaler.js';

const bedragIngevuld = (waarde) => isIngevuld(waarde) && Number.isFinite(Number(waarde));
const resultaat = (bedrag = null, stappen = [], checks = []) => ({ bedrag, stappen, checks });
const open = (tekst) => ({ status: 'attentie', tekst });
const rekeninvoer = (tekst) => ({ status: 'attentie', tekst, rekeninvoer: true });
const afwijzing = (tekst) => ({ status: 'niet_akkoord', tekst });
const routeBeperking = (tekst) => ({ ...afwijzing(tekst), routeBeperking: true });
const info = (tekst) => ({ status: 'info', tekst });
const veld = (key, label, type = 'bool', extra = {}) => ({ key, label, type, ...extra });
const stuk = (categorie, naam, wanneer, extra = {}) => ({ categorie, naam, wanneer, ...extra });
const onderneming = (o) => o.actief !== false && o.meenemen !== false && !o.nulInkomen;
const ingeschrevenSinds = (o) => o.startdatum || o.startActiviteiten;
const isVpb = (o) => ['BV', 'NV'].includes(o.rechtsvorm);
const heeftMinimaleDuur = (start, datum, maanden) => parseISO(start) && datum >= addMonthsISO(start, maanden);
const kvk = stuk('kvk', 'Recent uittreksel KvK', 'Per onderneming');
const ikv = (wanneer) => stuk('ikv', 'Inkomensverklaring Ondernemer', wanneer);
const beoordeling = (wanneer) => stuk('beoordelingsverklaring', 'Beoordelingsverklaring onderneming', wanneer);
const definitief = (jaar, jd) => (!jd?.status || jd.status === 'definitief')
  && (!jd?.van || jd.van === `${jaar}-01-01`)
  && (!jd?.tot || jd.tot === `${jaar}-12-31`);

// De duur van het ondernemerschap van de aanvrager hoeft niet gelijk te zijn
// aan de leeftijd van een dochter of de inschrijfdatum na een rechtsvormwijziging.
function persoonlijkeDuur(ondernemingen, ctx, maanden) {
  const persoon = ondernemersduur(ctx.dossierMetHistorie || ctx.dossier || { ondernemingen }, ctx.datum);
  if (!persoon.start) return [open(persoon.reden)];
  if (heeftMinimaleDuur(persoon.start, ctx.datum, maanden)) return [];
  return [routeBeperking(`De aanvrager moet minimaal ${maanden} maanden zelfstandig ondernemer zijn.`)];
}

function directBelang(o, datum) {
  const jaar = o.jaren?.[datum?.slice(0, 4)];
  const wijziging = jaar?.aandelenwijziging;
  return wijziging?.datum && wijziging.datum > datum ? wijziging.voorPct : jaar?.aandeelPct ?? o.aandeelPct;
}

function dgaRoute(ondernemingen, datum) {
  const hoofd = ondernemingen.filter((o) => !o.parentId);
  // Bij gemengde inkomstenbronnen beoordeelt de specialist de afzonderlijke onderdelen.
  if (hoofd.length !== 1 || !isVpb(hoofd[0])) return [];
  const belang = directBelang(hoofd[0], datum);
  if (!bedragIngevuld(belang)) return [open('Leg het actuele aandelenbelang vast voor de DGA-route.')];
  return num(belang) < 5
    ? [afwijzing(`${hoofd[0].naam}: het aandelenbelang is lager dan 5%. Beoordeel dit inkomen volgens de loondienstroute.`)] : [];
}

function sectorToets(invoer) {
  if (invoer.sector === 'uitgesloten') return [afwijzing('De ingevoerde bedrijfsactiviteit valt onder een sectoruitsluiting van dit kader.')];
  if (invoer.sector !== 'toegestaan') return [open('Beoordeel de bedrijfsactiviteiten aan de hand van de sectorspecifieke regels van de geldverstrekker.')];
  return [];
}

const sectorVeld = veld('sector', 'Uitkomst branchecontrole', 'keuze', {
  opties: { toegestaan: 'Toegestaan na controle', uitgesloten: 'Uitgesloten volgens de gids', voorleggen: 'Voorleggen' },
});
const bijtellingVeld = veld('bijtellingGecontroleerd', 'Autobijtelling gecontroleerd voor de toetsjaren', 'bool', {
  hint: 'Vul eventuele bijtelling per jaar bij IB-aangifte in. Bevestig hier ook als die niet van toepassing is.',
});

function driejaarsResultaat(jaren, reeks, stappen, checks, gewichten = [1, 1, 1], aftop = true) {
  const noemer = gewichten.reduce((som, x) => som + x, 0);
  const gem = reeks.reduce((som, bedrag, i) => som + bedrag * gewichten[i], 0) / noemer;
  const formule = `(${reeks.map((bedrag, i) => `${fmt.getal(bedrag)}${gewichten[i] > 1 ? ` × ${gewichten[i]}` : ''}`).join(' + ')}) ÷ ${noemer}`;
  stappen.push(stap(aftop ? 'Gemiddelde toetsjaren' : 'Gewogen indicatie 1-2-3', formule, rond(gem)));
  const bedrag = aftop ? Math.min(gem, reeks[2]) : gem;
  if (aftop) stappen.push(beleidscontrole('Indicatie na begrenzing op laatste jaar', `Laagste van ${fmt.getal(gem, 2)} en ${fmt.getal(reeks[2], 2)}`, rond(bedrag)));
  if (bedrag <= 0) checks.push(open('De rekenstappen geven geen positief indicatief inkomen. Beoordeel de onderliggende cijfers.'));
  return { ...resultaat(Math.max(0, rond(bedrag)), stappen, checks), perJaar: Object.fromEntries(jaren.map((jaar, i) => [jaar, reeks[i]])) };
}

function fiscaleJaarreeks(dossier, ctx, o, metBijtelling = false) {
  return ctx.T.map((jaar) => {
    const gegevens = dossier.ib?.[jaar]?.perOnd?.[o.id] || {};
    if (o.startdatum > `${jaar}-12-31` || (o.einddatum && o.einddatum < `${jaar}-01-01`)) return null;
    const jd = o.jaren?.[jaar];
    // Vanaf de oprichtingsdag tot 31 december omvat de aangifte alle fiscale winst
    // van dat kalenderjaar, ook wanneer de onderneming in de loop van het jaar startte.
    const volledigStartjaar = o.startdatum?.slice(0, 4) === String(jaar) && !o.voortzetting
      && jd?.van === o.startdatum && jd.tot === `${jaar}-12-31` && jd.status === 'definitief';
    if (jd?.meetellen === false || (!definitief(jaar, jd) && !volledigStartjaar) || !bedragIngevuld(gegevens.sfw)) return null;
    const winst = num(gegevens.sfw);
    const bijtelling = metBijtelling ? Math.abs(num(gegevens.bijtelling)) : 0;
    return { jaar, bedrag: winst - bijtelling, formule: bijtelling ? `${fmt.getal(winst)} − ${fmt.getal(bijtelling)} autobijtelling` : 'Saldo fiscale winst volgens IB-aangifte' };
  });
}

function nhgIndicatie(nhg, stappen) {
  if (!nhg?.inkomen || !nhgInkomenBeschikbaar(nhg)) return null;
  stappen.push(stap('Indicatief inkomen volgens NHG', 'NHG-rekenkern, vóór formele beoordeling', nhg.toetsinkomen));
  return nhg.toetsinkomen;
}

// Het loon kan door een dochter worden betaald. Alleen de rechtstreekse
// aandeelhouder ontvangt dividend in privé. Een afzonderlijke bron in de IB
// kan ook een rechtstreeks ontvangen betaling vanuit een dochter specificeren.
function persoonlijkeBetaler(dossier, a, jaren, jaar, veldnaam) {
  const o = dossier.ondernemingen.find((x) => x.id === a.id);
  return a.jaren[jaar]?.betaalperiode !== null && (mogelijkePersoonlijkeBetaler(dossier, o, jaar)
    || jaren.some((y) => a.jaren[y]?.betaalperiode !== null && !mogelijkePersoonlijkeBetaler(dossier, o, y)
      && num(dossier.ib?.[y]?.perOnd?.[a.id]?.[veldnaam]) > 0));
}

function afgeslotenKalenderbron(o, jaar, checks) {
  const januari = `${jaar}-01-01`, december = `${jaar}-12-31`;
  const begin = o.startdatum > januari ? o.startdatum : januari;
  const einde = o.einddatum && o.einddatum < december ? o.einddatum : december;
  if (begin > einde) return true;
  const perioden = [];
  for (const [y, jd] of Object.entries(o.jaren || {})) {
    const cijfers = heeftResultaatinvoer(jd) || heeftBalans(jd.balans) || heeftAggBalans(jd.bzi);
    if (!jd.van && !jd.tot && !cijfers) continue;
    // Het bronblad gebruikt de kalendergrens als alleen de afwijkende grens
    // bij de jaarcijfers is ingevoerd. De originele datums blijven bewaard.
    const van = jd.van || `${y}-01-01`, tot = jd.tot || `${y}-12-31`;
    perioden.push({ boekjaar: Number(y), jd, van, tot, cijfers });
  }
  perioden.sort((a, b) => a.van.localeCompare(b.van));
  const relevant = perioden.filter(p => p.van <= einde && p.tot >= begin);
  const bronpunten = [];
  function vraag(boekjaar, veld, label, van, tot, toelichting = '') {
    const jd = o.jaren?.[boekjaar] || {};
    const periode = `${fmt.datum(van)} tot en met ${fmt.datum(tot)}`;
    bronpunten.push({ key: 'boekjaarperiode', jaar, boekjaar, van: jd.van, tot: jd.tot, periode,
      ondId: o.id, label, paneel: 'vw', bind: `ond:${o.id}.jaren.${boekjaar}.${veld}`, toelichting });
  }
  function ontbreekt(van, tot, links, rechts) {
    // De kolomsleutel kan het startjaar óf het eindjaar van het boekjaar zijn.
    // Leid de ontbrekende kolom af uit de volgorde, zonder een bestaande
    // jaarrekening langer te maken om het gat op te vullen.
    const boekjaar = links ? links.boekjaar + 1 : rechts ? rechts.boekjaar - 1 : jaar;
    const jd = o.jaren?.[boekjaar] || {};
    const uitleg = 'Zoek de jaarrekening die dit deel van het kalenderjaar bestrijkt en neem de boekjaargrenzen uit dat stuk over.';
    if (!jd.van || rechts?.boekjaar === boekjaar) vraag(boekjaar, 'van', 'Begindatum aansluitend boekjaar', van, tot, uitleg);
    if (!jd.tot) vraag(boekjaar, 'tot', 'Einddatum aansluitend boekjaar', van, tot, uitleg);
    if (jd.status && jd.status !== 'definitief') vraag(boekjaar, 'status', 'Status definitieve jaarcijfers', van, tot);
    if (!heeftResultaatinvoer(jd) && !heeftBalans(jd.balans) && !heeftAggBalans(jd.bzi)) {
      vraag(boekjaar, 'vw.omzet', 'Netto-omzet uit de winst-en-verliesrekening', van, tot, 'Neem de jaarcijfers over uit de definitieve jaarrekening.');
    }
  }
  let volgend = begin;
  let vorige = null;
  for (const p of relevant) {
    const van = p.van > begin ? p.van : begin;
    const tot = p.tot < einde ? p.tot : einde;
    // De gids gebruikt persoonlijk kalenderinkomen. Een kortere eerste
    // beschikbare jaarrekening is op zichzelf geen aanvullende afwijzingsgrond.
    const vorigeBron = vorige || perioden.findLast(x => x.tot < van);
    if (van > volgend && vorigeBron) ontbreekt(volgend, addDaysISO(van, -1), vorigeBron, p);
    if (vorige && van < volgend) {
      vraag(p.boekjaar, 'van', 'Overlappende boekjaarperiode controleren', van, tot < volgend ? tot : addDaysISO(volgend, -1),
        'Vergelijk de begin- en einddatum van beide jaarrekeningen en controleer de overlap.');
    }
    if (!p.cijfers && !p.jd.van) vraag(p.boekjaar, 'van', 'Begindatum definitief boekjaar', van, tot);
    if (!p.cijfers && !p.jd.tot) vraag(p.boekjaar, 'tot', 'Einddatum definitief boekjaar', van, tot);
    if (p.jd.status && p.jd.status !== 'definitief') vraag(p.boekjaar, 'status', 'Status definitieve jaarcijfers', van, tot);
    if (!p.cijfers) vraag(p.boekjaar, 'vw.omzet', 'Netto-omzet uit de winst-en-verliesrekening', van, tot,
      'Neem de jaarcijfers over uit de definitieve jaarrekening.');
    if (tot >= volgend) {
      volgend = addDaysISO(tot, 1);
      vorige = p;
    }
  }
  if (volgend <= einde) {
    const daarna = perioden.find(p => p.van > einde);
    const ervoor = vorige || perioden.findLast(p => p.tot < begin);
    // Een ver verwijderd stuk geeft geen betrouwbare kolomsleutel voor dit jaar.
    const links = ervoor && addMonthsISO(ervoor.tot, 12) >= begin ? ervoor : null;
    const rechts = daarna && addMonthsISO(daarna.van, -12) <= einde ? daarna : null;
    ontbreekt(volgend, einde, links, rechts);
  }
  if (bronpunten.length) {
    const tekst = `${o.naam}: de onderbouwing van kalenderjaar ${jaar} is onvolledig. Controleer de opgegeven perioden en bronposten.`;
    checks.push({ ...rekeninvoer(tekst), bronpunten });
    return false;
  }
  if (relevant.some(p => !definitief(jaar, p))) checks.push(info(`${o.naam}: afwijkend boekjaar in ${jaar}. InCoyle gebruikt het persoonlijke loon en dividend uit de IB-aangifte over het kalenderjaar.`));
  return true;
}

// De gids geeft de weging en het jaarplafond, maar de rekenexpert beoordeelt de
// bestendigheid van een concern. Gebruik uitsluitend zakelijke jaarinkomsten
// en daadwerkelijk aan de aanvrager betaald dividend uit de IB-invoer.
function zakelijkeJaarindicatie(dossier, nhg, stappen, checks, { gewogen = false, aftop = true, lloyds = false, dividend = true } = {}) {
  const jaren = nhg?.T;
  const loonproblemen = nhg?.inkomen?.groepsloon?.bronpunten?.filter((p) => jaren?.includes(p.jaar)) || [];
  if (loonproblemen.length) checks.push({ ...rekeninvoer(loonproblemen[0].tekst), bronpunten: loonproblemen });
  if (!jaren || !jaren.every((y) => Number.isFinite(nhg.inkomen?.perJaar?.[y]))) {
    return resultaat(null, stappen, [...checks, rekeninvoer('De onderliggende bedrijfs- en IB-invoer levert geen complete reeks van drie zakelijke jaarinkomens op.')]);
  }
  const alle = (nhg.ondernemingen || []).filter((a) => a.meenemen !== false);
  const meegenomen = alle.filter((a) => jaren.some((y) => a.jaren[y]?.actief && a.jaren[y].meegeteld !== false));
  for (const a of meegenomen) {
    const ontbrekend = jaren.filter((jaar) => a.jaren[jaar]?.actief && a.jaren[jaar]?.meegeteld === false);
    if (ontbrekend.length) return resultaat(null, stappen, [...checks,
      rekeninvoer(`${a.naam}: toetsjaar ${ontbrekend.join(', ')} is buiten de berekening gezet. Deze driejaarsroute vraagt alle toepasselijke kalenderjaren van de meegenomen onderneming.`)]);
  }
  const bedrijven = meegenomen.filter((a) => a.soort === 'VPB');
  const perBedrijf = new Map();
  const verdeling = [];
  for (const jaar of jaren) {
    const loonbetalers = bedrijven.filter((a) => persoonlijkeBetaler(dossier, a, jaren, jaar, 'loon'));
    const uitkerendeBvs = dividend ? bedrijven.filter((a) => persoonlijkeBetaler(dossier, a, jaren, jaar, 'dividend')) : [];
    const p = nhg.inkomen.persoonlijk?.[jaar] || {};
    const groepsloon = nhg.inkomen.groepsloon?.perJaar?.[jaar]?.loon;
    let box1 = nhg.inkomen.perJaar[jaar] - num(p.uitk) - num(p.naast) - num(p.voorStart);
    const buiten = alle.filter((a) => a.jaren[jaar]?.actief && a.jaren[jaar]?.meegeteld === false);
    if (!meegenomen.some((a) => a.jaren[jaar]?.actief && ((a.soort === 'IB' && !a.geconsolideerd) || loonbetalers.includes(a) || uitkerendeBvs.includes(a)))) {
      return resultaat(null, stappen, [...checks, rekeninvoer(`Voor ${jaar} ontbreekt een actieve, meegetelde bron van persoonlijk ondernemingsinkomen voor de driejaarsroute. Een kalenderjaar zonder broninvoer blijft open.`)]);
    }
    // De rekenkern verwijdert al de uitgesloten bedrijfsbijdragen. Persoonlijk
    // ROW kan daarnaast voorbeloning van precies die onderneming bevatten.
    const buitenRow = buiten.reduce((som, a) => som + num(dossier.ib?.[jaar]?.perOnd?.[a.id]?.voorbeloning), 0);
    box1 -= Math.min(Math.max(0, num(p.row)), buitenRow);
    let box2 = 0;
    let persoonlijkBox1 = Number.isFinite(groepsloon) ? groepsloon : 0;
    let volledig = !loonproblemen.some((p) => p.jaar === jaar);
    for (const a of meegenomen.filter((a) => a.jaren[jaar]?.actief)) {
      const ib = dossier.ib?.[jaar]?.perOnd?.[a.id] || {};
      const nodig = [];
      if (a.soort === 'IB' && !a.geconsolideerd) nodig.push(['sfw', 'saldo fiscale winst']);
      if (loonbetalers.includes(a) && !Number.isFinite(groepsloon) && !loonproblemen.some((p) => p.jaar === jaar)) nodig.push(['loon', 'persoonlijk DGA-loon']);
      if (uitkerendeBvs.includes(a)) nodig.push(['dividend', 'persoonlijk ontvangen dividend']);
      if (lloyds && (nodig.length || (Number.isFinite(groepsloon) && loonbetalers.includes(a)))
        && !afgeslotenKalenderbron(dossier.ondernemingen.find((o) => o.id === a.id), jaar, checks)) volledig = false;
      for (const [veldnaam, label] of nodig) {
        if (!bedragIngevuld(ib[veldnaam]) || (veldnaam === 'dividend' && num(ib.dividend) < 0)) {
          const tekst = `Vul bij IB-aangifte ${jaar} voor ${a.naam} het ${label} in. Vul € 0 in bij een aangetoonde nul.`;
          checks.push({ ...rekeninvoer(tekst), bronpunten: [{ key: veldnaam, jaar, ondId: a.id, paneel: 'ib',
            bind: `ib.${jaar}.perOnd.${a.id}.${veldnaam}`, tekst }] });
          volledig = false;
        } else if (veldnaam === 'dividend') {
          box2 += num(ib.dividend);
          if (!perBedrijf.has(a.id)) perBedrijf.set(a.id, {});
          perBedrijf.get(a.id)[jaar] = num(ib.dividend);
        } else persoonlijkBox1 += num(ib[veldnaam]);
      }
    }
    if (!volledig) continue;
    if (lloyds) box1 = persoonlijkBox1;
    if (Number.isFinite(groepsloon)) stappen.push(stap(`Gezamenlijk DGA-loon ${jaar}`, 'Persoonlijk loon volgens de kalenderjaar-IB, eenmaal over de meegenomen vennootschappen', groepsloon));
    stappen.push(stap(`Zakelijke jaargrondslag ${jaar}`, `${fmt.eur(box1)} zakelijk box 1 + ${fmt.eur(box2)} persoonlijk dividend`, box1 + box2));
    verdeling.push({ box1, box2 });
  }
  if (verdeling.length !== jaren.length) return { ...resultaat(null, stappen, checks), geenReferentie: true };
  if (!lloyds && (!nhgInkomenBeschikbaar(nhg) || ('berekendToetsinkomen' in nhg && !Number.isFinite(nhg.berekendToetsinkomen)))) {
    return resultaat(null, stappen, [...checks, rekeninvoer('De onderliggende bedrijfs- en IB-invoer ondersteunt nog geen volledig zakelijk inkomen over de toetsperiode.')]);
  }
  const reeks = verdeling.map((x) => x.box1 + x.box2);
  const gewichten = gewogen ? [1, 2, 3] : [1, 1, 1];
  const noemer = gewogen ? 6 : 3;
  const gem = reeks.reduce((s, v, i) => s + v * gewichten[i], 0) / noemer;
  const uit = driejaarsResultaat(jaren, reeks, stappen, checks, gewichten, aftop);
  const laatsteBepalend = aftop && reeks[2] < gem;
  const dividendDeel = laatsteBepalend ? verdeling[2].box2 : verdeling.reduce((s, v, i) => s + gewichten[i] * v.box2, 0) / noemer;
  const box2 = Math.max(0, rond2(dividendDeel));
  const box2Posten = [];
  let somDividend = 0;
  let toegekend = 0;
  for (const [id, perJaar] of perBedrijf) {
    const aandeel = laatsteBepalend ? num(perJaar[jaren[2]]) : jaren.reduce((som, y, i) => som + num(perJaar[y]) * gewichten[i], 0) / noemer;
    if (!aandeel) continue;
    somDividend += aandeel;
    const cumulatief = rond2(somDividend * box2 / dividendDeel);
    box2Posten.push({ id, label: 'Dividend', perJaar, bedrag: rond2(cumulatief - toegekend) });
    toegekend = cumulatief;
  }
  return { ...uit, box1: rond2(uit.bedrag - box2), box2, box2Posten, rekenBron: 'zib-jaargrondslag',
    rekenToelichting: 'Zakelijk box 1 uit de jaargrondslagen. Persoonlijke looninkomsten buiten de onderneming en uitkeringen zijn uitgesloten.'
      + (dividend ? ' Box 2 omvat uitsluitend het aan de aanvrager uitgekeerde dividend volgens de IB-aangifte.' : ' Dividend blijft buiten deze berekening.') };
}

function inkomensbesluitNietNodig(ctx, { naam, volmacht = false } = {}) {
  const checks = [open(`Beoordeel het ondernemingsrisico afzonderlijk volgens de procedure van ${naam}.`)];
  if (volmacht) checks.push(info('Gebruik de voorgeschreven beoordelingsverklaring voor het volmachtkanaal.'));
  return resultaat(0, [stap('Zakelijk inkomen niet benodigd', ctx.T.length
    ? `Risico beoordelen op het laatst beschikbare jaar (toetsjaar ${ctx.T.at(-1)})` : 'Afzonderlijke risicobeoordeling', 0)], checks);
}

const syntrusKanaal = veld('kanaal', 'Kanaal Syntrus Achmea', 'keuze', {
  opties: { direct: 'Rechtstreekse aanstelling', volmacht: 'Via volmacht zonder rechtstreekse aanstelling' },
});
const directeAanvraag = (invoer) => invoer.kanaal === 'direct';

function achmeaStukken({ dossier, ctx, invoer }, syntrus) {
  const volmacht = syntrus && invoer.kanaal === 'volmacht';
  const laatsteStukken = [
    stuk('jaarrekening', 'Balans en winst- en verliesrekening laatste beschikbare jaar', 'Risicobeoordeling'),
    stuk('ib_aangifte', 'IB-aangifte laatste beschikbare jaar', 'Risicobeoordeling'),
  ];
  if (dossier.soort === 'NUL') {
    return [kvk, ...(volmacht ? [beoordeling(invoer.nhg ? 'NHG-geselecteerde rekenexpert, maximaal zes maanden oud op offertedatum'
      : 'Raadhuys, maximaal zes maanden oud op offertedatum')] : laatsteStukken)];
  }
  if (invoer.nhg) {
    return [kvk, ikv(syntrus ? 'NHG-geselecteerde rekenexpert, maximaal zes maanden oud op offertedatum' : 'NHG-geselecteerde rekenexpert, geldig op offertedatum')];
  }
  if (volmacht || (syntrus && invoer.raadhuys === true)) return [kvk, ikv('Raadhuys, maximaal zes maanden oud op offertedatum')];
  const jaren = ctx.T.join(', ');
  const aanvraag = parseISO(dossier.datumAanvraag || ctx.datum);
  return [kvk,
    stuk('jaarrekening', 'Jaarrekeningen (balans en W&V)', jaren, { aantal: 3 }),
    stuk('ib_aangifte', 'IB-aangiften', jaren, { aantal: 3 }),
    stuk('vgi', 'Verklaringen geregistreerd inkomen', jaren, { aantal: 3 }),
    stuk('uwv', 'UWV-verzekeringsbericht', 'Maximaal drie maanden oud'),
    stuk(syntrus ? 'tussentijds' : 'prognose', syntrus ? 'Tussentijdse cijfers lopend jaar' : 'Accountantsverklaring over resultaat lopend of komend jaar',
      'Vanaf augustus verplicht, eerder op verzoek', { verplicht: aanvraag?.m >= 8 }),
    ...(dossier.ondernemingen || []).some((o) => o.rechtsvorm === 'BV')
      ? [stuk('loonstrook', 'Recente salarisstrook DGA', 'Op offertedatum maximaal drie maanden oud')] : [],
  ];
}

function berekenAchmea({ dossier, analyses, ctx, nhg, invoer }, syntrus) {
  const naam = syntrus ? 'Syntrus Achmea' : 'Attens';
  const datum = dossier.datumAanvraag || ctx.datum;
  const structuur = (dossier.ondernemingen || []).filter((o) => !o.einddatum || o.einddatum >= datum);
  const onds = structuur.filter(onderneming);
  const volmacht = syntrus && invoer.kanaal === 'volmacht';
  if (dossier.soort === 'NUL') return { ...inkomensbesluitNietNodig(ctx, { naam, volmacht }), extern: false };
  const checks = [...persoonlijkeDuur(onds, { ...ctx, datum }, invoer.nhg ? 12 : 36), ...sectorToets(invoer)];
  const stappen = [];
  const toegestaneVormen = new Set(['EZ', 'VOF', 'MTS', 'CV', 'BV']);
  for (const o of onds) {
    if (o.land && o.land !== 'NL') checks.push(afwijzing(`${o.naam}: de onderneming moet in Nederland gevestigd en actief zijn.`));
    if (!toegestaneVormen.has(o.rechtsvorm)) checks.push(afwijzing(`${o.naam}: rechtsvorm buiten de standaardroute.`));
    if (!o.parentId && o.rechtsvorm === 'BV' && bedragIngevuld(o.aandeelPct) && num(o.aandeelPct) < 5) {
      checks.push(afwijzing(`${o.naam}: voor de DGA-route is minimaal 5% aandelenbelang vereist.`));
    }
    if (!invoer.nhg && structuur.filter((kind) => kind.parentId === o.id
      || (kind.extraParents || []).some((link) => link?.id === o.id)).length > 2) {
      checks.push(afwijzing(`${o.naam}: een holding met meer dan twee werkmaatschappijen valt buiten deze niet-NHG-route.`));
    }
  }
  if (invoer.nhg) return { ...resultaat(nhgIndicatie(nhg, stappen), stappen, checks), balansgrondslag: 'NHG' };
  if (syntrus && !directeAanvraag(invoer) && !volmacht) {
    checks.push(open('Kies het aanvraagkanaal voor de juiste beoordelingsroute.'));
    return { ...resultaat(null, stappen, checks), vergelijkOpNhg: true };
  }
  if (volmacht || (syntrus && invoer.raadhuys === true)) {
    checks.push(info(volmacht ? 'Voor dit kanaal gebruikt Syntrus Achmea een IKV van Raadhuys.'
      : 'Leg de Raadhuys-IKV vast en geef het gebruik ervan aan in de HDN-aanvraag.'));
    return { ...resultaat(null, stappen, checks), vergelijkOpNhg: true };
  }
  if (onds.length !== 1 || !toegestaneVormen.has(onds[0].rechtsvorm) || isVpb(onds[0])) {
    checks.push(open(`${naam} beoordeelt deze structuur. De gepubliceerde formule is toepasbaar op één IB-onderneming.`));
    return { ...resultaat(null, stappen, checks), vergelijkOpNhg: true };
  }
  const [o] = onds;
  if (invoer.gelijkeActiviteiten !== true) checks.push(open('Bevestig dat het bedrijf in alle toetsjaren dezelfde bedrijfsactiviteiten uitvoerde.'));
  if (invoer.bijtellingGecontroleerd !== true) checks.push(open('Controleer de fiscale autobijtelling over de toetsjaren.'));
  if (invoer.balansBeoordeeld !== true) checks.push(open('Beoordeel liquiditeit, solvabiliteit en eigen vermogen. De gids laat een individuele beoordeling toe.'));
  const laatste = analyses.find((a) => a.id === o.id)?.jaren?.[ctx.T.at(-1)];
  if (!laatste?.heeftBalans) checks.push(open('Voeg de laatste jaarbalans toe voor de beoordeling van liquiditeit, solvabiliteit en eigen vermogen.'));
  else if (laatste.bal.EV < 0) checks.push(open('Het eigen vermogen van het laatste jaar is negatief. Vraag om individuele beoordeling.'));
  const aanvraag = parseISO(dossier.datumAanvraag || ctx.datum);
  if (aanvraag && ctx.T.at(-1) !== aanvraag.y - 1 && !(aanvraag.m <= 4 && ctx.T.at(-1) === aanvraag.y - 2)) {
    checks.push(open('Controleer de kalenderjaren. Januari tot en met april mag je één jaar terugschuiven als de meest recente stukken ontbreken.'));
    return { ...resultaat(null, stappen, checks), extern: false, geenReferentie: true };
  }
  if (aanvraag && ctx.T.at(-1) === aanvraag.y - 2) {
    const vorig = aanvraag.y - 1;
    const recent = o.jaren?.[vorig];
    if (definitief(vorig, recent) && heeftResultaatinvoer(recent) && balansOntbreekt(recent).length === 0
      && bedragIngevuld(dossier.ib?.[vorig]?.perOnd?.[o.id]?.sfw) && invoer.vgiOntbreektLaatsteJaar !== true) {
      checks.push(open(`De definitieve balans, W&V en fiscale winst over ${vorig} zijn beschikbaar. Neem dit kalenderjaar op of onderbouw welke voorgeschreven stukken nog ontbreken.`));
      return { ...resultaat(null, stappen, checks), geenReferentie: true };
    }
  }
  const jaarreeks = fiscaleJaarreeks(dossier, ctx, o, true);
  if (jaarreeks.some((rij) => !rij)) {
    checks.push(open('Vul het saldo fiscale winst in voor drie volledige kalenderjaren. Een ontbrekend jaar telt niet als nul.'));
    return { ...resultaat(null, stappen, checks), extern: false, geenReferentie: true };
  }
  jaarreeks.forEach((rij) => stappen.push(stap(`Gecorrigeerde fiscale winst ${rij.jaar}`, rij.formule, rij.bedrag)));
  const uit = driejaarsResultaat(ctx.T, jaarreeks.map((rij) => rij.bedrag), stappen, checks);
  return { ...uit, berekendToetsinkomen: uit.bedrag, bedrag: invoer.gelijkeActiviteiten === true ? uit.bedrag : null, extern: false };
}

const achmeaVelden = [
  veld('vgiOntbreektLaatsteJaar', 'Verklaring geregistreerd inkomen ontbreekt nog over het laatste kalenderjaar', 'bool', { hint: 'Voor aanvragen van januari tot en met april met één jaar teruggeschoven toetsjaren.' }),
  veld('gelijkeActiviteiten', 'Bedrijfsactiviteiten bleven gelijk in alle toetsjaren'),
  bijtellingVeld, sectorVeld,
  veld('balansBeoordeeld', 'Voldoende liquiditeit, solvabiliteit en eigen vermogen beoordeeld'),
];
const achmeaRegels = [
  'Minimaal 12 maanden ondernemerschap met NHG of 36 maanden zonder NHG. De onderneming is actief en gevestigd in Nederland.',
  'Voor één IB-onderneming met gelijke bedrijfsactiviteiten geldt het gemiddelde van de fiscale winst over drie kalenderjaren, begrensd op het laatste jaar en gecorrigeerd voor autobijtelling.',
  'Toets de sector op de gids. Horeca en autohandel hebben aanvullende eisen aan looptijd, vestiging en bedrijfsvoering. Zonder NHG geldt maximaal twee werkmaatschappijen per holding.',
];

function berekenLloyds(args) {
  const { dossier, ctx, invoer } = args;
  const uit = berekenLloydsInkomen(args);
  if (dossier.soort === 'NUL') return uit;
  const onds = (dossier.ondernemingen || []).filter(onderneming);
  const buitenlandseBetalers = onds.filter((o) => o.land && o.land !== 'NL' && (onds.length === 1 || ctx.T.some((jaar) => {
    const ib = dossier.ib?.[jaar]?.perOnd?.[o.id] || {};
    return num(ib.loon) !== 0 || num(ib.sfw) !== 0 || (invoer.gezamenlijkVolledigBelang && num(ib.dividend) > 0);
  })));
  const betaling = invoer.lloydsUitbetaling;
  if (betaling && betaling !== 'eur_rekening') {
    uit.bewijsVoorwaardeFout = 'Lloyds verlangt uitbetaling in euro op een EU/EER-IBAN van de aanvrager. De vastgelegde uitbetalingswijze voldoet hier niet aan.';
    uit.checks.push(routeBeperking(uit.bewijsVoorwaardeFout));
  }
  if (buitenlandseBetalers.length) {
    const namen = buitenlandseBetalers.map((o) => o.naam).join(', ');
    if (!betaling) {
      uit.bewijsVoorwaardeFout = `${namen}: bevestig uitbetaling in euro op de eigen EU/EER-rekening van de aanvrager.`;
      uit.checks.push(open(uit.bewijsVoorwaardeFout));
    }
    if (!invoer.lloydsBuitenlandVoorgelegd) uit.checks.push(info(`Het buitenlandse inkomen uit ${namen} kan vooraf aan Lloyds worden voorgelegd.`));
    const toelichting = 'Box 1 en box 2 tonen de fiscale loon-, winst- en dividendbestanddelen. Lloyds toetst het buitenlandse inkomen bij de hypotheekaanvraag in box 3.';
    uit.rekenToelichting = [uit.rekenToelichting, toelichting].filter(Boolean).join(' ');
  }
  return uit;
}

function berekenLloydsInkomen({ dossier, analyses, ctx, nhg, invoer }) {
  const alle = dossier.ondernemingen || [];
  const onds = alle.filter(onderneming);
  const checks = [...persoonlijkeDuur(onds, ctx, invoer.nhg ? 12 : 24), ...sectorToets(invoer), ...dgaRoute(onds, ctx.datum)];
  const stappen = [];
  if (invoer.nhg) return { ...resultaat(nhgIndicatie(nhg, stappen), stappen, checks), balansgrondslag: 'NHG' };
  if (alle.filter((o) => !o.einddatum || o.einddatum >= ctx.datum).length > 4) checks.push(afwijzing('Het maximum van vier geregistreerde ondernemingen, inclusief dochters, is overschreden.'));
  if (dossier.soort === 'NUL') return resultaat(null, stappen, [...checks, open('Laat Lloyds de risico’s beoordelen wanneer het ondernemingsinkomen buiten de aanvraag blijft.')]);
  if (onds.length !== 1) {
    if (invoer.gezamenlijkVolledigBelang !== true) checks.push(info('De concernindicatie neemt dividend mee na bevestiging van 100% eigendom door de aanvrager(s).'));
    return zakelijkeJaarindicatie(dossier, nhg, stappen, checks, { lloyds: true, dividend: invoer.gezamenlijkVolledigBelang === true });
  }
  const [o] = onds;
  const a = analyses.find((x) => x.id === o.id);
  const laatste = a?.jaren?.[ctx.T.at(-1)];
  if (!laatste?.heeftBalans) checks.push(open('Vul de balans in zodat de solvabiliteit en liquiditeit kunnen worden beoordeeld.'));
  if (laatste?.heeftBalans && (laatste.bal.EV < 0 || laatste.bal.TA <= 0 || laatste.bal.VA <= 0)) {
    checks.push(open('Eigen vermogen is negatief of de balans laat geen positieve vermogens- en liquiditeitspositie zien. Leg de analyse voor aan Lloyds.'));
  }
  if (invoer.balansBeoordeeld !== true) checks.push(open('Bevestig de analyse van de liquiditeit en solvabiliteit.'));
  let jaarreeks;
  if (o.rechtsvorm === 'NV') return resultaat(null, stappen, [...checks, open('Laat Lloyds bevestigen welke loon- en dividendroute bij deze N.V. geldt.')]);
  if (o.rechtsvorm === 'BV') {
    const bezit100 = invoer.gezamenlijkVolledigBelang === true;
    jaarreeks = ctx.T.map((jaar) => {
      const ib = dossier.ib?.[jaar]?.perOnd?.[o.id] || {};
      if (o.startdatum > `${jaar}-12-31` || (o.einddatum && o.einddatum < `${jaar}-01-01`)) return null;
      if (o.jaren?.[jaar]?.meetellen === false) return null;
      if (o.jaren && !afgeslotenKalenderbron(o, jaar, checks)) return null;
      if (!bedragIngevuld(ib.loon) || (bezit100 && !bedragIngevuld(ib.dividend))) {
        const veldnaam = !bedragIngevuld(ib.loon) ? 'betaalde DGA-loon' : 'in privé ontvangen dividend';
        checks.push(rekeninvoer(`Vul bij de IB-aangifte ${jaar} voor ${o.naam} het ${veldnaam} in.`));
        return null;
      }
      return { jaar, bedrag: num(ib.loon) + (bezit100 ? num(ib.dividend) : 0),
        formule: bezit100 ? `${fmt.getal(ib.loon)} loon + ${fmt.getal(ib.dividend)} uitgekeerd dividend` : 'Uitbetaald DGA-loon' };
    });
    if (!bezit100) checks.push(info('Dividend telt mee zodra 100% eigendom door de aanvrager(s) is bevestigd.'));
  } else {
    jaarreeks = fiscaleJaarreeks(dossier, ctx, o);
  }
  if (jaarreeks.some((rij) => !rij)) {
    const ontbrekend = ctx.T.filter((jaar, i) => !jaarreeks[i]);
    const alleenVoorStart = ontbrekend.every((jaar) => `${jaar}-12-31` < o.startdatum);
    if (alleenVoorStart && !checks.some((c) => c.routeBeperking)) {
      checks.push(info(`${o.naam} startte op ${fmt.datum(o.startdatum)}. Lloyds laat de toegestane kortere historie beoordelen door de rekenexpert.`));
      return { ...resultaat(null, stappen, checks), vergelijkOpNhg: true };
    }
    if (!checks.some((c) => c.rekeninvoer || c.routeBeperking)) checks.push(rekeninvoer(`${o.naam}: onderbouw de fiscale kalenderjaarinkomsten en de bijbehorende definitieve perioden voor ${ontbrekend.join(', ')}.`));
    return resultaat(null, stappen, checks);
  }
  jaarreeks.forEach((rij) => stappen.push(stap(`Inkomen ${rij.jaar}`, rij.formule, rij.bedrag)));
  const bedragen = jaarreeks.map((rij) => rij.bedrag);
  const uit = driejaarsResultaat(ctx.T, bedragen, stappen, checks);
  if (o.rechtsvorm === 'BV' && invoer.gezamenlijkVolledigBelang === true) {
    const dividenden = ctx.T.map((jaar) => num(dossier.ib[jaar].perOnd[o.id].dividend));
    const gemiddeldeBasis = gemiddelde(bedragen);
    const gemDividend = gemiddelde(dividenden);
    // Bij gelijke totalen verlaagt het jaarplafond de uitkomst niet: de opbouw van het gemiddelde blijft gelden.
    const box2 = rond(gemiddeldeBasis <= bedragen[2] ? gemDividend : dividenden[2]);
    uit.box2Posten = [{ id: o.id, label: 'Dividend', perJaar: Object.fromEntries(ctx.T.map((y, i) => [y, dividenden[i]])), bedrag: box2 }];
    if (Number.isFinite(box2) && Number.isFinite(uit.bedrag)) {
      uit.box1 = uit.bedrag - box2;
      uit.box2 = box2;
    }
  } else {
    uit.box1 = uit.bedrag;
    uit.box2 = 0;
  }
  return uit;
}

function berekenMunt({ dossier, ctx, nhg, invoer }) {
  const alle = dossier.ondernemingen || [];
  const onds = alle.filter(onderneming);
  const heeftHypotheek = invoer.bestaandeMunt === true;
  const checks = [...persoonlijkeDuur(onds, ctx, invoer.nhg || heeftHypotheek ? 12 : 36), ...sectorToets(invoer), ...dgaRoute(onds, ctx.datum)];
  const stappen = [];
  if (!invoer.nhg) {
    const bvAantal = onds.some(isVpb) ? alle.filter((o) => isVpb(o) && (!o.einddatum || o.einddatum >= ctx.datum)).length : 0;
    if (bvAantal > 5) checks.push(afwijzing('Meer dan vijf vennootschappen overschrijdt de maximale uitloop van de DGA-route.'));
    else if (bvAantal > 3) checks.push(open('Vier of vijf vennootschappen vereisen beoordeling door een MUNT-rekenexpert.'));
    const starter = persoonlijkeDuur(onds, ctx, 36).length > 0;
    for (const o of onds) {
      if (starter) {
        if (heeftHypotheek && !Object.entries(o.jaren || {}).some(([jaar, jd]) => {
          const einddatum = jd.tot || `${jaar}-12-31`;
          return einddatum < ctx.datum && (!jd.status || jd.status === 'definitief') && heeftResultaatinvoer(jd)
            && bedragIngevuld(dossier.ib?.[jaar]?.perOnd?.[o.id]?.[isVpb(o) ? 'loon' : 'sfw']);
        })) {
          checks.push(open(`${o.naam}: lever definitieve jaarcijfers en een verzonden aangifte over ten minste één boekjaar aan.`));
        }
        continue;
      }
      const a = nhg?.ondernemingen?.find((x) => x.id === o.id);
      const j = a?.jaren?.[nhg?.T?.at(-1)];
      if (!j?.heeftBalans) {
        checks.push(open(`${o.naam}: voeg de laatste balans toe voor de MUNT-solvabiliteitstoets.`));
        continue;
      }
      // Gebruik dezelfde NHG-balanscorrecties en laat alleen de correctie voor IVA vervallen.
      const iva = j.corr?.items?.find((c) => c.key === 'iva');
      const ev = j.EVcor - (iva?.av || 0);
      const totaal = j.TVcor - (iva?.bt || 0);
      const ratio = totaal > 0 ? ev / totaal : null;
      const norm = isVpb(o) ? 0.20 : 0.10;
      stappen.push(beleidscontrole(`MUNT-solvabiliteit · ${o.naam}`,
        `${fmt.eur(ev)} ÷ ${fmt.eur(totaal)}. IVA blijft op de balans. Norm > ${fmt.pct(norm)}`,
        ratio === null ? null : fmt.pct(ratio, 2)));
      if (ratio === null || ratio <= norm) checks.push(afwijzing(`${o.naam}: de solvabiliteit moet hoger zijn dan ${fmt.pct(norm)}.`));
    }
  }
  const indicatie = invoer.nhg || onds.every((o) => !isVpb(o)) ? nhgIndicatie(nhg, stappen) : null;
  if (!invoer.nhg && indicatie === null && onds.some(isVpb)) {
    checks.push(info('De MUNT-rekenexpert stelt het bedrag voor de DGA vast. De afwijkende solvabiliteitsnorm is hier apart berekend.'));
  }
  const bewijsVoorwaardeFout = !invoer.nhg && invoer.ikvOpsteller && invoer.muntVerklaring !== true
    ? 'Bevestig dat de inkomensverklaring specifiek voor een MUNT Hypotheek zonder NHG is opgesteld.' : '';
  return { ...resultaat(indicatie, stappen, checks), vergelijkOpNhg: indicatie === null && onds.some(isVpb), bewijsVoorwaardeFout, balansgrondslag: 'NHG',
    ...(indicatie !== null && nhg?.inkomen ? { perJaar: nhg.inkomen.perJaar, box1: nhg.inkomen.box1, box2: nhg.inkomen.box2 } : {}) };
}

const toetredingVeld = veld('toetreding', 'Toetreding tot een onderneming die al 36 maanden bestaat bevestigd');
const toetredingsdatumVeld = veld('toetredingsdatum', 'Datum persoonlijke toetreding (bij toetredingsroute)', 'datum');
const onafhankelijkVeld = veld('opstellerOnafhankelijk', 'Aanvrager heeft en had de afgelopen drie jaar geen zakelijke relatie met de opsteller');

function toetsVerklaringToetreding(args, verhuur) {
  const uitkomst = berekenToetreding(args, verhuur);
  if (!args.invoer.ikvOpsteller) return uitkomst;
  const eisen = [];
  if (args.invoer.opstellerOnafhankelijk !== true) eisen.push('Bevestig de onafhankelijkheid van de opsteller over de afgelopen drie jaar.');
  if (verhuur && args.invoer.dynamicVerklaring !== true) eisen.push('Bevestig dat de inkomensverklaring specifiek voor Dynamic Credit is opgesteld.');
  const reden = [uitkomst.bewijsVoorwaardeFout, ...eisen].filter(Boolean).join(' ');
  return { ...uitkomst, bewijsVoorwaardeFout: reden };
}

function berekenToetreding({ dossier, analyses, ctx, nhg, invoer }, verhuur) {
  const onds = (dossier.ondernemingen || []).filter(onderneming);
  const toetreding = invoer.toetreding === true;
  const checks = [...(toetreding ? [] : persoonlijkeDuur(onds, ctx, 36)), ...sectorToets(invoer), ...dgaRoute(onds, ctx.datum)];
  const stappen = [];
  if (toetreding && dossier.soort !== 'NUL') {
    const ingangsdatum = invoer.toetredingsdatum || (onds.length === 1 && onds[0].voortzetting?.soort === 'overname' && onds[0].voortzetting.onderbouwd && onds[0].voortzetting.datum);
    if (!parseISO(ingangsdatum)) {
      const reden = 'Leg de persoonlijke toetredingsdatum vast om de twaalf maanden ondernemerschap te toetsen.';
      return { ...resultaat(null, stappen, [...checks, open(reden)]), geenReferentie: true, bewijsVoorwaardeFout: reden };
    }
    if (!heeftMinimaleDuur(ingangsdatum, ctx.datum, 12)) checks.push(afwijzing('Er zijn nog geen twaalf maanden verstreken sinds de persoonlijke toetreding.'));
  }
  if (verhuur && invoer.nhg) {
    checks.push(afwijzing('Dit product is de Dynamic Verhuurhypotheek zonder NHG.'));
    return resultaat(null, stappen, checks);
  }
  if (verhuur && invoer.verhuurDoel !== true) checks.push(open('Bevestig dat de aanvraag betrekking heeft op financiering van een woning voor verhuur.'));
  if (dossier.soort === 'NUL') {
    const laatste = ctx.T.at(-1);
    for (const o of (dossier.ondernemingen || [])) {
      const j = analyses.find((a) => a.id === o.id)?.jaren?.[laatste];
      if (j?.heeftBalans && j.bal.EV <= 0) checks.push(open(`${o.naam}: beoordeel het niet-positieve eigen vermogen volgens de productregels.`));
    }
    return { ...inkomensbesluitNietNodig(ctx, { naam: verhuur ? 'Dynamic' : 'bijBouwe' }),
      checks: [...checks, open('Beoordeel de jaarcijfers of toegestane verklaring voor inkomen dat buiten de aanvraag blijft.')], extern: false };
  }
  if (verhuur) {
    if (invoer.toetreding === true && onds.some((o) => !heeftMinimaleDuur(ingeschrevenSinds(o), ctx.datum, 36))) {
      checks.push(open('Laat Dynamic bevestigen welke toetredingsroute volgens de actuele producthandleiding geldt.'));
    }
    if (onds.length !== 1 || isVpb(onds[0])) {
      const uit = zakelijkeJaarindicatie(dossier, nhg, stappen, checks);
      if (!Number.isFinite(uit.bedrag)) return uit;
      const reeks = ctx.T.map((y) => uit.perJaar[y]);
      if (reeks.filter((v) => v === 0).length > 1) checks.push(afwijzing('De standaardroute staat maximaal één kalenderjaar zonder inkomen toe.'));
      const actueelInLijn = vergelijkActueelJaar(reeks, invoer, stappen, checks);
      return { ...uit, berekendToetsinkomen: uit.bedrag, bedrag: actueelInLijn ? uit.bedrag : null };
    }
    const jaarreeks = fiscaleJaarreeks(dossier, ctx, onds[0]);
    if (jaarreeks.some((rij) => !rij)) return { ...resultaat(null, stappen, [...checks, open('Vul drie afgesloten kalenderjaren in. Voer een aantoonbaar nuljaar als 0 in.')]), geenReferentie: true };
    const reeks = jaarreeks.map((rij) => rij.bedrag);
    if (reeks.filter((waarde) => waarde === 0).length > 1) {
      return { ...resultaat(null, stappen, [...checks, afwijzing('De standaardroute staat maximaal één kalenderjaar zonder inkomen toe.')]), geenReferentie: true };
    }
    jaarreeks.forEach((rij) => stappen.push(stap(`Inkomen ${rij.jaar}`, rij.formule, rij.bedrag)));
    const actueelInLijn = vergelijkActueelJaar(reeks, invoer, stappen, checks);
    const uit = driejaarsResultaat(ctx.T, reeks, stappen, checks);
    return { ...uit, berekendToetsinkomen: uit.bedrag, bedrag: actueelInLijn ? uit.bedrag : null };
  }
  // bijBouwe Basis §4.3.1 verwijst ook buiten NHG naar het NHG-beleid als grondslag.
  // Sector en ondernemersduur blijven aparte poorten; de verklaring is verplicht.
  const bedrag = nhgIndicatie(nhg, stappen);
  if (bedrag === null) {
    const concern = onds.some(isVpb) && !dossier.loondienst?.meenemen && !(num(dossier.loondienst?.actueelPct) > 0)
      ? zakelijkeJaarindicatie(dossier, nhg, [], []) : null;
    return { ...resultaat(null, stappen, checks), balansgrondslag: 'NHG', bronpunten: concern?.checks.flatMap((c) => c.bronpunten || []) || [] };
  }
  if (dossier.loondienst?.meenemen || num(dossier.loondienst?.actueelPct) > 0) {
    return { ...resultaat(null, stappen, [...checks, open('Laat bij gecombineerd arbeidsinkomen de actuele dienstbetrekking en de ondernemerscomponent op de bijBouwe-verklaring beoordelen.')]), geenReferentie: true };
  }
  // De NHG-jaarreeks bevat alleen box 1. Gebruik bij een BV de feitelijk
  // ontvangen dividenden in dezelfde periode voor het totale jaarplafond.
  const concern = onds.some(isVpb) ? zakelijkeJaarindicatie(dossier, nhg, stappen, checks) : null;
  if (concern && !Number.isFinite(concern.bedrag)) return { ...concern, geenReferentie: true };
  const perJaar = concern?.perJaar || nhg.inkomen.perJaar;
  const reeks = ctx.T.map((jaar) => perJaar?.[jaar]);
  if (!reeks.every(Number.isFinite)) return { ...resultaat(null, stappen, checks), geenReferentie: true };
  if (reeks.filter((waarde) => waarde === 0).length > 1) {
    return { ...resultaat(null, stappen, [...checks, open('De standaardroute voor bijBouwe laat hoogstens één jaar zonder inkomen toe. Beoordeel een afwijkende situatie met de rekenexpert.')]), geenReferentie: true };
  }
  const actueel = bedragIngevuld(invoer.actueelJaarinkomen) ? invoer.actueelJaarinkomen : nhg.inkomen.controleExtr;
  const actueelInLijn = vergelijkActueelJaar(reeks, { ...invoer, actueelJaarinkomen: actueel }, stappen, checks);
  const basis = Math.max(0, Math.min(bedrag, rond(gemiddelde(reeks)), reeks.at(-1)));
  stappen.push(beleidscontrole('Toetsing laatste jaar bijBouwe', 'Laagste van NHG-indicatie, driejaarsgemiddelde en laatste kalenderjaar', basis));
  const boxen = concern && basis < bedrag ? concern : nhg.inkomen;
  return { ...resultaat(actueelInLijn ? basis : null, stappen, checks), berekendToetsinkomen: basis, balansgrondslag: 'NHG', perJaar,
    rekenBron: concern?.rekenBron, rekenToelichting: concern
      ? 'Zakelijke jaargrondslag met persoonlijk ontvangen dividend. ' + (boxen === concern ? 'Het gemiddelde of laatste jaar begrenst de uitkomst.' : 'De NHG-berekening bepaalt het eindbedrag en de verdeling over de boxen.') : null,
    box1: boxen.box1, box2: boxen.box2, box2Posten: boxen.box2Posten };
}

function berekenMerius({ dossier, ctx, nhg, invoer }) {
  const alle = dossier.ondernemingen || [];
  if (dossier.soort === 'NUL' && alle.length <= 2) {
    return { ...inkomensbesluitNietNodig(ctx, { naam: 'Merius Hypotheken' }), extern: false };
  }
  const checks = [];
  const stappen = [];
  const afgifte = parseISO(invoer.ikvDatum) ? invoer.ikvDatum : ctx.datum;
  const teKort = [];
  const hoofd = alle.filter((o) => onderneming(o) && !o.parentId);
  const classificatie = dgaRoute(hoofd, ctx.datum);
  if (classificatie.some((c) => c.status === 'niet_akkoord')) return { ...resultaat(null, stappen, classificatie), geenReferentie: true };
  if (hoofd.length === 1 && isVpb(hoofd[0]) && Number(directBelang(hoofd[0], ctx.datum)) === 5) {
    classificatie.push(open('De Merius-gids noemt aandelenbelangen boven en onder 5%. Laat Merius de route bij precies 5% bevestigen.'));
  }
  for (const o of hoofd) {
    const start = ctx.ondernemerSinds?.get(o.id) || ingeschrevenSinds(o);
    const bronnen = { ...o.jaren };
    for (const [jaar, bron] of Object.entries(o.bronboekjaren || {})) {
      delete bronnen[Number(jaar) - 1];
      bronnen[jaar] = bron;
    }
    // Rekenperioden die samen uit één jaarrekening komen vormen één boekjaar.
    const perioden = Object.entries(bronnen).filter(([, jd]) => (!jd.status || jd.status === 'definitief') && heeftResultaatinvoer(jd))
      .map(([jaar, jd]) => ({ van: jd.van || `${jaar}-01-01`, tot: jd.tot || `${jaar}-12-31` }))
      .filter(({ van, tot }) => parseISO(van) && parseISO(tot) && tot >= van)
      .sort((a, b) => a.tot.localeCompare(b.tot));
    let vorigeEinde = '';
    let aantal = 0;
    for (const { van, tot } of perioden) {
      if (van > vorigeEinde && parseISO(start) && start <= van && tot < afgifte && addMonthsISO(van, 12) <= addDaysISO(tot, 1)) {
        aantal++;
        vorigeEinde = tot;
      }
    }
    if (aantal >= 2) continue;
    const reden = `${o.naam}: bevestig ten minste twee volledige afgesloten boekjaren op de afgiftedatum van de IKV.`;
    checks.push(open(reden));
    if (parseISO(start)) {
      const begonnen = perioden.find(({ van, tot }) => van <= afgifte && tot >= afgifte);
      let gedektTot = addDaysISO(start, -1);
      for (const { van, tot } of perioden) {
        if (van <= addDaysISO(gedektTot, 1) && tot > gedektTot) gedektTot = tot;
      }
      // Als de lopende jaarrekening nog niet gesloten was, moet de volle
      // historie al vóór de start daarvan zijn behaald.
      if (!heeftMinimaleDuur(start, begonnen?.van || afgifte, 24) || gedektTot >= addDaysISO(afgifte, -1)) teKort.push(reden);
    }
  }
  if (checks.length) return { ...resultaat(null, stappen, [...checks, ...classificatie]), vergelijkOpNhg: true, bewijsVoorwaardeFout: teKort.join(' ') };
  return { ...resultaat(nhgIndicatie(nhg, stappen), stappen, classificatie), balansgrondslag: 'NHG' };
}

function berekenNN({ dossier, ctx }) {
  const onds = (dossier.ondernemingen || []).filter(onderneming);
  const checks = persoonlijkeDuur(onds, ctx, 12);
  const stappen = [];
  if (onds.length !== 1 || isVpb(onds[0])) return { ...resultaat(null, stappen, checks), vergelijkOpNhg: true };
  const [o] = onds;
  if (persoonlijkeDuur(onds, ctx, 36).length) {
    checks.push(info('Laat de rekenexpert bepalen welk eerder looninkomen en welke boekjaren mogen meetellen.'));
    return { ...resultaat(null, stappen, checks), vergelijkOpNhg: true };
  }
  const jaarreeks = fiscaleJaarreeks(dossier, ctx, o);
  if (jaarreeks.some((rij) => !rij)) return resultaat(null, stappen, [...checks, open('Vul drie afgesloten kalenderjaren in voor de standaardindicatie. Laat gebroken boekjaren afzonderlijk beoordelen.')]);
  jaarreeks.forEach((rij) => stappen.push(stap(`Fiscale winst ${rij.jaar}`, rij.formule, rij.bedrag)));
  return driejaarsResultaat(ctx.T, jaarreeks.map((rij) => rij.bedrag), stappen, checks);
}

function vergelijkActueelJaar(reeks, invoer, stappen, checks) {
  if (!bedragIngevuld(invoer.actueelJaarinkomen)) {
    checks.push(open('Leg het actuele jaarinkomen uit de tussentijdse cijfers vast voor de vergelijking met het gemiddelde.'));
    return false;
  }
  const gem = gemiddelde(reeks);
  stappen.push(beleidscontrole('Actueel jaarinkomen', `Vergelijk met gemiddeld inkomen ${fmt.eur(gem)}`, num(invoer.actueelJaarinkomen)));
  if (num(invoer.actueelJaarinkomen) < gem) {
    checks.push(open('Het actuele inkomen ligt onder het gemiddelde. Laat de rekenexpert bevestigen of het lopende jaar in lijn is met de toetsjaren.'));
    return false;
  }
  return true;
}

function berekenTulpBunq({ dossier, ctx, nhg, invoer }, bunq) {
  const onds = (dossier.ondernemingen || []).filter(onderneming);
  const checks = [...persoonlijkeDuur(onds, ctx, 12), ...sectorToets(invoer), ...dgaRoute(onds, ctx.datum)];
  const stappen = [];
  if (invoer.nhg) return { ...resultaat(nhgIndicatie(nhg, stappen), stappen, checks), balansgrondslag: 'NHG', ikvGeldigheid: 6 };
  const bestaand = !persoonlijkeDuur(onds, ctx, 36).length;
  if (onds.length !== 1 || isVpb(onds[0])) {
    if (bestaand && bunq && invoer.gewogen === true) return zakelijkeJaarindicatie(dossier, nhg, stappen, checks, { gewogen: true, aftop: false });
    return { ...resultaat(null, stappen, checks), vergelijkOpNhg: true };
  }
  const [o] = onds;
  if (bestaand && bunq && invoer.gewogen === true) {
    const jaarreeks = fiscaleJaarreeks(dossier, ctx, o);
    if (jaarreeks.some((rij) => !rij)) return resultaat(null, stappen, [...checks, open('Vul drie volledige kalenderjaren fiscale winst in voor de 1-2-3-indicatie.')]);
    jaarreeks.forEach((rij) => stappen.push(stap(`Fiscale winst ${rij.jaar}`, rij.formule, rij.bedrag)));
    return driejaarsResultaat(ctx.T, jaarreeks.map((rij) => rij.bedrag), stappen, checks, [1, 2, 3], false);
  }
  if (bestaand || checks.some((c) => c.status === 'niet_akkoord')) return { ...resultaat(null, stappen, checks), vergelijkOpNhg: true };
  const { start } = ctx.persoonlijkeDuur || ondernemersduur(dossier, ctx.datum);
  const bronnen = starterInkomensbronnen(dossier, o, start);
  if (!bronnen.length) return { ...resultaat(null, stappen, [...checks, rekeninvoer('Onderbouw de persoonlijke startdatum van de aanvrager.')]), geenReferentie: true };
  const [loon1, loon2, winst] = bronnen;
  const ontbrekend = bronnen.filter((v) => !heeftBedrag(v.waarde));
  if (ontbrekend.length) {
    const uitleg = `De starterstoets gebruikt het eerste ondernemersjaar van ${winst.periode} en de jaaropgaven over ${loon1.jaar} en ${loon2.jaar}. Nog in te vullen: ${ontbrekend.map((v) => v.post + ' (' + v.periode + ')').join(', ')}.`;
    checks.push({ ...rekeninvoer(uitleg), starterBronnen: ontbrekend });
    return { ...resultaat(null, stappen, checks), geenReferentie: true };
  }
  const kalenderjaar = start === `${winst.jaar}-01-01`;
  if (kalenderjaar && !fiscaleJaarreeks(dossier, { T: [winst.jaar] }, o)[0]) {
    return { ...resultaat(null, stappen, [...checks, rekeninvoer(`Controleer of ${winst.jaar} een volledig, definitief en meetellend eerste ondernemersjaar is.`)]), geenReferentie: true };
  }
  const starterJaren = bronnen.map((v) => v.jaar);
  const reeks = bronnen.map((v) => num(v.waarde));
  bronnen.forEach((v) => stappen.push(stap(v.post, `${v.stuk} · ${v.periode}`, num(v.waarde))));
  const actueelInLijn = vergelijkActueelJaar(reeks, invoer, stappen, checks);
  const uit = driejaarsResultaat(starterJaren, reeks, stappen, checks);
  return { ...uit, berekendToetsinkomen: uit.bedrag, bedrag: actueelInLijn ? uit.bedrag : null,
    rekenToelichting: kalenderjaar ? '' : 'InCoyle gebruikt de twee volledige kalenderjaren vóór het startjaar en de fiscale winst over de eerste twaalf maanden. Laat de aansluiting met de loondienstperiode tot de start beoordelen door de rekenexpert.' };
}

const starterVeld = veld('actueelJaarinkomen', 'Actueel jaarinkomen voor starterstoets', 'bedrag', {
  hint: 'Gebruik het jaarinkomen op basis van de actuele cijfers, zoals onderbouwd door de rekenexpert.',
});
const tulpBunqRegels = [
  'Voor een starter telt het eerste ondernemersjaar met de twee voorafgaande jaren loondienst. Het laatste jaar begrenst het gemiddelde.',
  'Vergelijk het actuele resultaat met het gemiddelde en leg dit voor aan een gemachtigd rekeninstituut.',
  'Onder meer horeca, agrarische activiteiten, autohandel, onroerendgoedhandel en geldtransfer zijn uitgesloten. Raadpleeg de volledige lijst in de gids.',
];

export const EXTRA_PROFIELEN = [
  {
    id: 'ATTENS', kort: 'Attens', versie: '1 juli 2026', bron: 'Acceptatiegids, Inkomen uit onderneming, p. 10',
    bronUrl: 'https://www.attens.nl/-/media/attens/documenten/documenten-en-formulieren/2026/acceptatiegids-attens-1-juli-2026.pdf',
    basis: 'NHG', methode: 'extern', ikvOptioneel: true, definitiefVanaf: { m: 5, d: 1 }, extraVelden: achmeaVelden,
    bronStatus: 'Niet-NHG: InCoyle rekent de gepubliceerde standaardroute voor één IB-onderneming. Attens beoordeelt de aanvraag.',
    regels: [...achmeaRegels, 'Met NHG is een geldige IKV van een NHG-rekenexpert vereist. Zonder NHG beoordeelt Attens het zakelijk inkomen.'],
    documenten: (args) => achmeaStukken(args, false), bereken: metOpstellers((args) => berekenAchmea(args, false), ({ nhg }) => nhg ? nhgOpstellers : ['Attens']),
  },
  {
    id: 'SYNTRUS', kort: 'Syntrus Achmea', versie: '1 oktober 2026', bron: 'Acceptatiegids, Inkomen uit onderneming, p. 9–10',
    bronUrl: 'https://www.syntrusachmeahypotheken.nl/-/media/syntrus-hypotheken/documenten/documenten-voor-hypotheekadviseurs/2026/acceptatiegids-syntrus-1-oktober-2026.pdf',
    basis: 'NHG', methode: 'extern', ikvOptioneel: true, ikvGeldigheid: 6, definitiefVanaf: { m: 5, d: 1 },
    bronStatus: 'De aanvraagroute via volmacht is versiegebonden. Controleer bij aanvragen vóór oktober 2026 de toen geldende gids.',
    extraVelden: [syntrusKanaal, veld('raadhuys', 'Bij rechtstreekse aanvraag een Raadhuys-verklaring gebruiken'), ...achmeaVelden],
    regels: [...achmeaRegels, 'Zonder NHG is Raadhuys verplicht bij aanvragen via volmacht zonder rechtstreekse aanstelling. Andere adviseurs kunnen rechtstreeks laten beoordelen of een Raadhuys-IKV via HDN opgeven.'],
    documenten: (args) => achmeaStukken(args, true), bereken: metOpstellers((args) => berekenAchmea(args, true), ({ nhg, kanaal, raadhuys }) => {
      if (nhg) return nhgOpstellers;
      if (kanaal === 'volmacht' || (kanaal === 'direct' && raadhuys)) return ['Raadhuys'];
      return kanaal === 'direct' ? ['Syntrus Achmea'] : [];
    }),
  },
  {
    id: 'LLOYDS', kort: 'Lloyds Bank', versie: 'Online hypotheekgids', bron: 'Hypotheekgids §8.10–8.10.2',
    bronUrl: 'https://www.lloydsbank.nl/informatie-voor-financieel-adviseurs/hypotheekgids/lbh-inkomen',
    basis: 'NHG', methode: 'extern', ikvGeldigheid: 6,
    extraVelden: [veld('gezamenlijkVolledigBelang', 'Aanvrager(s) bezitten samen 100% in de toetsjaren'),
      veld('lloydsUitbetaling', 'Uitbetaling van het persoonlijk inkomen', 'keuze', { opties: {
        eur_rekening: 'Euro op eigen EU/EER-IBAN', andere_valuta: 'In andere valuta', contant: 'Contant', andere_rekening: 'Op andere rekening',
      } }),
      veld('lloydsBuitenlandVoorgelegd', 'Buitenlands inkomen vooraf voorgelegd aan Lloyds'),
      veld('balansBeoordeeld', 'Positieve solvabiliteit en liquiditeit beoordeeld'), sectorVeld],
    regels: [
      'Minimaal twee jaar zelfstandig zonder NHG. De fiscale winst over drie kalenderjaren wordt gemiddeld met het laatste jaar als maximum.',
      'Voor een DGA tellen het uitbetaalde loon en bij volledig eigendom door de aanvrager(s) ook uitgekeerd dividend mee. Maximaal vier geregistreerde ondernemingen.',
      'Een geaccepteerde rekenexpert geeft de IKV af. Met NHG geldt minimaal één jaar ondernemerschap en is de NHG-IKV leidend.',
    ],
    documenten: ({ invoer }) => [ikv(invoer.nhg ? 'NHG-rekenexpert. Maximaal zes maanden oud op bindend aanbod' : 'Lloyds-geaccepteerde rekenexpert. Maximaal zes maanden oud op bindend aanbod')],
    bereken: metOpstellers(berekenLloyds, nhgOpstellers),
  },
  {
    id: 'MUNT', kort: 'MUNT Hypotheken', versie: '2026-2', bron: 'Hypotheekgids §2.3.1–2.3.5',
    bronUrl: 'https://www.munthypotheken.nl/site/assets/files/2893/munt_hypotheekgids_2026-2.pdf',
    basis: 'NHG', methode: 'extern', ikvGeldigheid: 6, extraVelden: [veld('bestaandeMunt', 'Aanvrager heeft al een MUNT Hypotheek'),
      sectorVeld, veld('muntVerklaring', 'Verklaring is specifiek voor een MUNT Hypotheek zonder NHG opgesteld')],
    regels: [
      'NHG vormt de basis. Zonder NHG moet een nieuwe klant minimaal 36 maanden ondernemer zijn. Een bestaande klant kan vanaf 12 maanden met een definitieve jaarrekening en verzonden aangifte.',
      'Zonder NHG geldt voor ondernemers vanaf 36 maanden solvabiliteit hoger dan 10% bij IB en hoger dan 20% bij DGA. Immateriële vaste activa blijven op de balans.',
      'Voor DGA’s zonder NHG geldt maximaal drie vennootschappen. Vier of vijf vereisen beoordeling door de rekenexpert. De formele IKV is leidend voor het ondernemersinkomen.',
    ],
    documenten: ({ invoer }) => [ikv(invoer.nhg ? 'NHG-geaccepteerde rekenexpert. Maximaal zes maanden oud op het hypotheekaanbod'
      : 'MUNT-rekenexpert (Raadhuys of Zakelijk Inkomen). Maximaal zes maanden oud op het hypotheekaanbod')],
    bereken: metOpstellers(berekenMunt, ({ nhg }) => nhg ? nhgOpstellers : ['Raadhuys', 'Zakelijk Inkomen']),
  },
  {
    id: 'MERIUS', kort: 'Merius Hypotheken', versie: '2024_01, beleidsroute bevestigd', bron: 'Hypotheekgids §6.3 en adviseurspagina Zelfstandigen',
    bronUrl: 'https://meriushypotheken.nl/adviseur/zelfstandigen/',
    basis: 'NHG', methode: 'extern', ikvGeldigheid: 6,
    regels: [
      'Het NHG-kader is de basis bij aanvragen met en zonder NHG. Minimaal twee volledige boekjaren ondernemerschap bij afgifte.',
      'Merius gebruikt de IKV van een geaccepteerde inkomensbeoordelaar. Voor een aanvraag met NHG geldt de NHG-erkende route.',
      'Wanneer het ondernemingsinkomen niet benodigd is en er maximaal twee ondernemingen zijn, kan Merius het risico beoordelen op basis van de laatste jaarcijfers en IB-aangifte.',
    ],
    documenten: ({ dossier }) => dossier.soort === 'NUL' && (dossier.ondernemingen || []).length <= 2
      ? [stuk('jaarrekening', 'Laatste jaarcijfers', 'Risicobeoordeling'), stuk('ib_aangifte', 'Laatste IB-aangifte', 'Risicobeoordeling')]
      : [ikv('Door Merius geaccepteerde partij. Maximaal zes maanden oud op het hypotheekaanbod')],
    bereken: metOpstellers(berekenMerius, opstellersPerRoute),
  },
  {
    id: 'NN', kort: 'Nationale-Nederlanden', versie: '2026', bron: 'Acceptatiegids Hypotheken §3.9.1–3.9.2',
    bronUrl: 'https://www.nn.nl/Particulier/Hypotheken/Een-hypotheek-voor-ondernemers.htm',
    methode: 'extern', ikvGeldigheid: 6,
    regels: [
      'Ondernemerschap vanaf minimaal 12 maanden. Een starter tussen 12 en 36 maanden toont het toetsinkomen aan met een onafhankelijke verklaring volgens de toepasselijke voorwaarden.',
      'De standaardindicatie neemt drie jaar fiscale winst met het laatste jaar als maximum. De rekenexpert bepaalt hoe eerder loon of gebroken boekjaren meetellen.',
      'De rekenexpert beoordeelt de buffer aan de hand van solvabiliteit, liquiditeit, privévermogen en benodigd inkomen in verhouding tot de resultaten.',
    ],
    documenten: [ikv('Onafhankelijke rekenexpert volgens Nationale-Nederlanden')],
    bereken: metOpstellers(berekenNN, nhgOpstellers),
  },
  {
    id: 'ASR', kort: 'a.s.r.', versie: 'Mei 2026', bron: 'Hypotheekgids §6.5.1–6.5.2',
    bronUrl: 'https://www.asr.nl/ondernemer/life-events/zelfstandig-en-hypotheek',
    basis: 'NHG', methode: 'extern', ikvGeldigheid: 6,
    extraVelden: [
      veld('neveninkomenBestendig', 'Loondienst en onderneming meer dan twee jaar stabiel gecombineerd'),
      veld('slapendOfKleinschalig', 'Uitzondering voor slapende of kleinschalige onderneming onderbouwd'),
    ],
    regels: [
      'Een samenwerkende specialist stelt het ondernemersinkomen vast. Bij NHG volgt de specialist de NHG-normen, zonder NHG gelden ook de eventuele aanvullende a.s.r.-voorwaarden.',
      'Bij combinatie met vast dienstverband beoordeelt de specialist of de verhouding al meer dan twee jaar stabiel is. Bij minimaal 80% dienstverband is het ondernemersinkomen maximaal 30% van het jaarloon.',
      'Zonder benodigd ondernemingsinkomen is een positieve beoordelingsverklaring nodig, behalve bij een aantoonbaar slapende of kleinschalige onderneming.',
    ],
    documenten: ({ dossier, invoer }) => dossier.soort === 'NUL'
      ? invoer.slapendOfKleinschalig ? [stuk('jaarrekening', 'Recente jaarstukken of IB-aangifte', 'Onderbouw de uitzondering')]
        : [beoordeling('Onvoorwaardelijk positief, opgesteld door een samenwerkende specialist')]
      : [ikv('Samenwerkende specialist van a.s.r.')],
    bereken: metOpstellers(({ dossier, nhg, invoer, ctx }) => {
      if (dossier.soort === 'NUL') return { ...inkomensbesluitNietNodig({ T: [] }, { naam: 'a.s.r.' }),
        stappen: [stap('Inkomen niet benodigd', invoer.slapendOfKleinschalig ? 'Uitzondering onderbouwen' : 'Positieve beoordelingsverklaring vereist', 0)], extern: false };
      const checks = dgaRoute((dossier.ondernemingen || []).filter(onderneming), ctx.datum);
      const stappen = [];
      let maximumOndernemersinkomen;
      let bewijsVoorwaardeFout;
      const combinatie = dossier.loondienst?.meenemen === true || num(dossier.loondienst?.actueelPct) > 0 || num(dossier.loondienst?.loonJaar) > 0;
      if (combinatie) {
        if (invoer.neveninkomenBestendig !== true) {
          bewijsVoorwaardeFout = 'Bevestig de stabiele combinatie over meer dan twee jaar of laat het hoogste bestendige afzonderlijke inkomen beoordelen.';
          checks.push(open(bewijsVoorwaardeFout));
        }
        if (num(dossier.loondienst.actueelPct) >= 80 && bedragIngevuld(dossier.loondienst.loonJaar)) {
          maximumOndernemersinkomen = Math.max(0, Math.floor(num(dossier.loondienst.loonJaar) * 30 + 1e-8) / 100);
          stappen.push(beleidscontrole('Maximum ondernemersinkomen naast dienstverband', `${fmt.eur(dossier.loondienst.loonJaar)} jaarloon × 30%`, maximumOndernemersinkomen));
        } else if (!bedragIngevuld(dossier.loondienst.actueelPct) || num(dossier.loondienst.actueelPct) >= 80) {
          bewijsVoorwaardeFout = 'Vul de omvang van het dienstverband en het bijbehorende jaarloon in om de a.s.r.-begrenzing toe te passen.';
          checks.push(open(bewijsVoorwaardeFout));
        }
      }
      // a.s.r. §6.5.1: NHG als rekenbasis met aanvullende beoordeling van de combinatie.
      if (combinatie) {
        checks.push(open('Laat de specialist het gecombineerde inkomen en de afzonderlijke begrenzing vaststellen.'));
        return { ...resultaat(null, stappen, checks), maximumOndernemersinkomen, bewijsVoorwaardeFout, vergelijkOpNhg: true,
          geenReferentie: !bedragIngevuld(dossier.loondienst.actueelPct) || (num(dossier.loondienst.actueelPct) >= 80 && !bedragIngevuld(dossier.loondienst.loonJaar)) };
      }
      const basis = nhgIndicatie(nhg, stappen);
      return { ...resultaat(basis, stappen, checks), balansgrondslag: 'NHG', perJaar: basis === null ? {} : nhg.inkomen.perJaar,
        ...(basis !== null ? { box1: nhg.inkomen.box1, box2: nhg.inkomen.box2 } : {}) };
    }, nhgOpstellers),
  },
  {
    id: 'BIJBOUWE', kort: 'bijBouwe Basis', versie: 'September 2026', bron: 'Acceptatiehandleiding bijBouwe Basis §4.3.1',
    bronUrl: 'https://bijbouwe.nl/belangrijke-documenten',
    basis: 'NHG', methode: 'extern', ikvGeldigheid: 6, ikvVanafDagtekening: true, extraVelden: [toetredingVeld, toetredingsdatumVeld, sectorVeld,
      veld('actueelJaarinkomen', 'Onderbouwd actueel jaarinkomen', 'bedrag'), onafhankelijkVeld],
    regels: [
      'Minimaal 36 maanden actief na KvK-inschrijving. Een uitzondering geldt vanaf 12 maanden na toetreding tot een onderneming die al ten minste 36 maanden bestaat.',
      'Een geselecteerde externe partij geeft de IKV af. Controleer de expliciete sectoruitsluitingen in de gids, waaronder horeca.',
      'Als inkomen niet nodig is, lever jaarcijfers met positief eigen vermogen, recente tussentijdse cijfers bij ontbreken van de jaarrekening of een nulverklaring aan.',
    ],
    documenten: ({ dossier }) => dossier.soort === 'NUL'
      ? [stuk('jaarrekening', 'Laatste jaarrekening, recente tussentijdse cijfers of nulverklaring', 'Risicobeoordeling')]
      : [ikv('Geselecteerde rekenexpert. Maximaal zes maanden geldig')],
    bereken: metOpstellers((args) => toetsVerklaringToetreding(args, false), opstellersPerRoute),
  },
  {
    id: 'DYNAMIC', kort: 'Dynamic Verhuurhypotheek', versie: 'Online inkomensroute, bijlage januari 2024', bron: 'Acceptatiehandleiding Dynamic Verhuurhypotheek en actuele pagina Inkomensverklaring',
    bronUrl: 'https://www.dynamiccredit.nl/verhuurhypotheek/inkomensverklaring',
    methode: 'extern', ikvGeldigheid: 6, ikvVanafDagtekening: true,
    extraVelden: [veld('verhuurDoel', 'Woning wordt voor verhuur gefinancierd'), toetredingVeld, toetredingsdatumVeld, sectorVeld,
      starterVeld, onafhankelijkVeld, veld('dynamicVerklaring', 'Verklaring is specifiek voor Dynamic Credit opgesteld')],
    regels: [
      'Dit profiel geldt voor de Dynamic Verhuurhypotheek. Het onderdeel behandelt ondernemersinkomen in de verhuurfinanciering.',
      'Voor de standaardroute beoordeelt Dynamic ondernemerschap vanaf drie jaar. De bijgevoegde gids noemt ook toetreding vanaf 12 maanden, onder voorbehoud van actuele bevestiging.',
      'De standaardroute neemt drie kalenderjaren, maximaal één jaar zonder inkomen, een aftopping op het laatste jaar en een controle van de actuele cijfers.',
      'De geselecteerde rekenexpert moet de IKV specifiek voor Dynamic opstellen. Controleer de sectoruitsluitingen in de handleiding.',
    ],
    documenten: ({ dossier }) => dossier.soort === 'NUL'
      ? [stuk('jaarrekening', 'Laatste jaarrekening of recente tussentijdse cijfers', 'Beoordeel het eigen vermogen')]
      : [ikv('Opgesteld voor Dynamic Credit door geselecteerde rekenexpert. Maximaal zes maanden geldig')],
    bereken: metOpstellers((args) => toetsVerklaringToetreding(args, true), metViiz),
  },
  {
    id: 'BUNQ', kort: 'bunq Easy Mortgage', versie: 'Februari 2026', bron: 'Acceptatiegids, Inkomen zelfstandig ondernemerschap, p. 15–16',
    bronUrl: 'https://static.bunq.com/website/documents/bunq-mortgages-acceptation-guide-2026-nl.pdf',
    basis: 'NHG', methode: 'extern',
    extraVelden: [starterVeld, veld('gewogen', 'Toon de toegestane 1-2-3-indicatie zonder NHG'), sectorVeld],
    regels: [...tulpBunqRegels, 'De gids staat de 1-2-3-methode toe. Het inkomenscertificaat van het gemachtigde instituut bepaalt het toetsinkomen.'],
    documenten: [ikv('Inkomenscertificaat van een door bunq gemachtigd rekeninstituut')],
    bereken: metOpstellers((args) => berekenTulpBunq(args, true), opstellersPerRoute),
  },
  {
    id: 'TULP', kort: 'Tulp Hypotheek', versie: 'Maart 2025', bron: 'Acceptatiegids Tulp Hypotheek, Inkomen zelfstandig ondernemerschap, p. 13',
    bronUrl: 'https://tulphypotheken.nl/wp-content/uploads/2025/03/acceptatiegids-Tulp-Hypotheek_maart-2025.pdf',
    basis: 'NHG', methode: 'extern', extraVelden: [starterVeld, sectorVeld],
    regels: [...tulpBunqRegels, 'Het inkomenscertificaat van het gemachtigde instituut bepaalt het toetsinkomen.'],
    documenten: [ikv('Inkomenscertificaat van een door Tulp gemachtigd rekeninstituut')],
    bereken: metOpstellers((args) => berekenTulpBunq(args, false), opstellersPerRoute),
  },
];
