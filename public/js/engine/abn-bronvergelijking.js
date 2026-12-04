import { gemiddelde, rond2 } from '../util.js';
import { balansOntbreekt, heeftBedrag, heeftVW } from './financieel.js';
import { dividendVolgensBelang } from './aandelenwijziging.js';

const getal = (waarde) => heeftBedrag(waarde) ? Number(waarde) : null;

function ontvangenMinderheidsdividend(ouder, jaar, opties, perId, structuur, zeggenschap, opgenomenInBron) {
  const j = ouder.jaren?.[jaar] || {};
  const aandeelOuder = zeggenschap(ouder.id, jaar)?.belangJaar(jaar) ?? 0;
  const kandidaten = structuur.kinderen(ouder.id).filter((link) => link.pctJaar(jaar) > 0 || perId.get(link.kind)?.jaren[jaar]?.belangFasen?.some((f) => f.voor > 0));
  const minderheidsLinks = kandidaten.filter((link) => {
    const kind = perId.get(link.kind);
    const belang = zeggenschap(link.kind, jaar);
    const fasen = kind?.jaren[jaar]?.belangFasen;
    return kind?.soort === 'VPB' && !opgenomenInBron(kind) && !kind.geconsolideerd && (fasen
      ? fasen.some((f) => !f.zeggenschapVoor && f.voor > 0 && f.voor <= 0.5 || !f.zeggenschapNa && f.na > 0 && f.na <= 0.5)
      : belang?.keten === false && belang.belangJaar(jaar) <= 0.5);
  });
  if (!opties.minderheidsdividendInWinst || aandeelOuder <= 0) return 0;
  const totaal = getal(j.geldstroom?.totaalOntvangenDividend);
  if (totaal === 0) return 0;
  if (!minderheidsLinks.length) return totaal !== null && totaal > 0 ? null : 0;
  if (!opties.nettowinstExclusiefDeelnemingen) return null;

  let nominaal = 0;
  let aantoonbaar = 0;
  let heeftAlleOntvangsten = true;
  let bekendeOntvangsten = 0;
  for (const link of minderheidsLinks) {
    const kind = perId.get(link.kind);
    const ontvangen = getal(j.geldstroom?.ontvangenDividend?.[link.kind]);
    const child = kind.jaren?.[jaar];
    let betaald = dividendVolgensBelang(child, link.pctJaar(jaar), !link.extra);
    const fasen = child?.belangFasen;
    if (fasen?.some((f) => f.zeggenschapVoor !== f.zeggenschapNa)) {
      const wijziging = child.aandelenwijziging;
      if (fasen.length !== 1 || link.extra || aandeelOuder !== 1 || kind.extraParents?.length || !wijziging
        || wijziging.minderheid === null || ontvangen === null || betaald === null || Math.abs(betaald - ontvangen) > 0.01) return null;
      nominaal += wijziging.minderheid;
      aantoonbaar += wijziging.minderheid;
      bekendeOntvangsten += ontvangen;
      continue;
    }
    if (betaald === null || (ontvangen !== null && ontvangen < 0)) return null;
    nominaal += betaald;
    heeftAlleOntvangsten &&= ontvangen !== null || betaald === 0;
    aantoonbaar += Math.min(betaald, ontvangen ?? 0);
    bekendeOntvangsten += ontvangen ?? 0;
  }
  if (heeftAlleOntvangsten && (totaal === null || bekendeOntvangsten <= totaal + 0.01)) return rond2(aantoonbaar * aandeelOuder);

  // Een bevestigd ontvangertotaal blijft één bedrag. Alleen als alle mogelijke betalende
  // deelnemingen in dit jaar aan de route voldoen, is het groepsdeel zonder verdeling te begrenzen.
  if (totaal === null || totaal < 0 || bekendeOntvangsten > totaal + 0.01 || minderheidsLinks.length !== kandidaten.length) return null;
  return rond2(Math.min(totaal, nominaal) * aandeelOuder);
}

/** Onafhankelijke herberekening van het horizontale groepsmodel uit het bronwerkboek. */
export function vergelijkAbnBronmodel(d, ctx, analyses, st, dga, zeggenschap, overigeInkomsten = 0) {
  const opties = d.abnGroep;
  if (!opties || ctx.kaderId !== 'ABN' || ctx.soort !== 'IKV') return null;
  const { T } = ctx;
  const laatste = T.at(-1);
  const perId = new Map(analyses.map((a) => [a.id, a]));
  const ondernemingen = new Map((d.ondernemingen || []).map((o) => [o.id, o]));
  const uitgesloten = Array.isArray(opties.uitgeslotenOndernemingen) ? new Set(opties.uitgeslotenOndernemingen) : null;
  const opgenomenInBron = (a) => uitgesloten ? !uitgesloten.has(a.id) : a.meenemen;
  const relevanteBV = new Set(analyses.filter((a) => a.soort === 'VPB' && opgenomenInBron(a) && !a.geconsolideerd && ondernemingen.get(a.id)?.actief !== false).map((a) => a.id));
  const open = [];
  const puntenOverdracht = [];
  const controleDividend = (a, jaar, tekst, geraakt) => {
    open.push(tekst);
    if (geraakt) puntenOverdracht.push({ key: 'bronDividendOverdracht', ondId: a.id, jaar, paneel: 'diversen', label: 'Dividend bij gewijzigde aandelen',
      bind: `ond:${a.id}.jaren.${jaar}.aandelenwijziging.dividendVoor`, tekst });
  };
  const perJaar = {};
  if (dga?.factor !== 1 || !dga.compleet || !T.every((jaar) => Number.isFinite(dga.perJaar[jaar]?.inkomen))) open.push('De herleidbare loonreeks voor drie volledige boekjaren ontbreekt.');
  if ([...relevanteBV].some((id) => ondernemingen.get(id)?.holdingroute)) open.push('De ingestelde holdingroute wijkt af van dit horizontale bronmodel.');
  const ibOndernemingen = analyses.filter((a) => a.soort === 'IB' && opgenomenInBron(a) && !a.geconsolideerd && ondernemingen.get(a.id)?.actief !== false);
  for (const jaar of T) {
    let winst = 0;
    let uitgekeerd = 0;
    let minderheidsdividend = 0;
    let uitkeringUitWinst = 0;
    let liquiditeitsruimte = 0;
    let solvabiliteitsruimte = 0;
    let balansCompleet = true;
    let winstAanwezig = false;
    for (const a of analyses.filter((x) => x.soort === 'VPB')) {
      const j = a.jaren[jaar];
      const o = ondernemingen.get(a.id);
      if (!j?.actief || !j.meegeteld || o?.actief === false) continue;
      const belang = zeggenschap(a.id, jaar)?.belangJaar(jaar) ?? 0;
      if (belang <= 0 && !j.resultaatverdeling) continue;
      const brutoUit = getal(j.geldstroom?.dividendPriveBruto);
      const priveUit = getal(j.ibOnd?.dividend);
      const direct = st.hoofden.find((h) => h.id === a.id)?.pctJaar(jaar) ?? 0;
      const directHoofd = st.hoofden.some((h) => h.id === a.id);
      const berekendDividend = j.aandelenwijziging && directHoofd ? j.resultaatverdeling?.dividend?.aandeel ?? null : brutoUit !== null ? brutoUit * direct : null;
      if (brutoUit > 0 && berekendDividend === null && priveUit === null) controleDividend(a, jaar, `${jaar}: tijdstip of ontvangst van het privédividend van ${a.naam} ontbreekt.`, j.aandelenwijziging);
      const toegerekend = priveUit ?? berekendDividend ?? 0;
      if (directHoofd && berekendDividend !== null && priveUit !== null && Math.abs(berekendDividend - priveUit) > 0.01) {
        controleDividend(a, jaar, `${jaar}: het uitgekeerde dividend van ${a.naam} sluit niet aan op de privé-aangifte.`, j.aandelenwijziging);
      }
      if (directHoofd) uitgekeerd += toegerekend;
      if (!relevanteBV.has(a.id)) continue;
      uitkeringUitWinst += toegerekend;
      if (!j.heeftResultaatinvoer) open.push(`${jaar}: nettowinst ontbreekt bij ${a.naam}.`);
      else {
        const afschrijvingOnbekend = ctx.kader.cashflowCorrectie && Number(j.div.aflossingenLVV) > 0 && !j.div.cashflowNietToepassen
          && !(o.jaren?.[jaar]?.winstCorrecties || []).some((x) => x.type === 'cashflow' && heeftBedrag(x.bedrag))
          && !heeftVW(j.vwRuw, o.jaren?.[jaar]?.bzi) && !heeftBedrag(o.jaren?.[jaar]?.bzi?.afschrijvingen);
        if (afschrijvingOnbekend) open.push(`${jaar}: afschrijvingen ontbreken voor de cashflowcorrectie bij ${a.naam}.`);
        if (j.resultaatverdeling?.fout) open.push(`${jaar}: ${a.naam}: ${j.resultaatverdeling.fout}`);
        winst += j.resultaatverdeling ? j.resultaatverdeling.aandeel ?? 0 : j.winst.NWcor * belang;
        winstAanwezig = true;
      }
      const dividend = ontvangenMinderheidsdividend(a, jaar, opties, perId, st, zeggenschap, opgenomenInBron);
      const belangGewijzigd = j.belangFasen?.length || st.kinderen(a.id).some((link) => perId.get(link.kind)?.jaren[jaar]?.belangFasen);
      if (dividend === null) controleDividend(a, jaar, `${jaar}: ontvangen minderheidsdividend bij ${a.naam} vraagt een aansluiting op de betaalde dividenden en de belangen.`, belangGewijzigd);
      else if (j.belangFasen && (dividend > 0 || !belang && opties.minderheidsdividendInWinst && getal(j.geldstroom.totaalOntvangenDividend) > 0)) {
        controleDividend(a, jaar, `${jaar}: het ontvangen minderheidsdividend van ${a.naam} vraagt toerekening naar haar economische belang op de ontvangstdatums. Onderbouw dit afzonderlijk voor de groepsbeoordeling.`, true);
      }
      else minderheidsdividend += dividend;
      if (balansOntbreekt(o?.jaren?.[jaar]).length || j.liqRuimte === null || (direct > 0 && j.solvRuimte === null)) balansCompleet = false;
      else {
        liquiditeitsruimte += j.liqRuimte * belang;
        if (direct > 0) solvabiliteitsruimte += j.solvRuimte * direct;
      }
    }
    if (!winstAanwezig) open.push(`${jaar}: geen onderbouwde nettowinst voor de meegetelde BV’s.`);
    const netto = rond2(winst + minderheidsdividend);
    perJaar[jaar] = { dga: dga?.perJaar[jaar]?.inkomen ?? null, winst: rond2(winst), minderheidsdividend: rond2(minderheidsdividend), netto,
      uitgekeerd: rond2(uitgekeerd), nietUitgekeerd: rond2(netto - uitkeringUitWinst),
      uitkeringsruimte: balansCompleet ? rond2(Math.max(0, Math.min(liquiditeitsruimte, solvabiliteitsruimte))) : null };
  }
  const l = perJaar[laatste];
  if (opties.overwinstMeenemen && opties.uitkeringsruimteMaximeren && l.uitkeringsruimte === null) open.push(`${laatste}: de balans voor de groepsuitkeringstoets is onvolledig.`);
  if (open.length) return { perJaar, open: [...new Set(open)], horizontaal: null, ...(puntenOverdracht.length ? { puntenOverdracht } : {}) };

  const gemiddeldeVan = (key) => gemiddelde(T.map((jaar) => perJaar[jaar][key]));
  const winstplafond = Math.max(0, Math.min(gemiddeldeVan('netto'), l.netto));
  const uitgekeerd = Math.max(0, Math.min(gemiddeldeVan('uitgekeerd'), l.uitgekeerd, winstplafond));
  const ruimte = opties.uitkeringsruimteMaximeren ? l.uitkeringsruimte : Infinity;
  const nietUitgekeerd = opties.overwinstMeenemen ? Math.max(0, Math.min(gemiddeldeVan('nietUitgekeerd'), l.nietUitgekeerd, winstplafond - uitgekeerd, ruimte)) : 0;
  // Overzicht!C63:F67: begrens box 2 per kolom en pas het laatste-jaarplafond op het totaal toe.
  // De bronimport bevat de vertaling van de BV-route. Een IB-onderneming vraagt haar eigen bronkeuzes.
  const verticaleBox2 = (betaald, over, plafond) => Math.max(0, Math.min(
    betaald + (opties.overwinstMeenemen ? over : 0), plafond,
    opties.overwinstMeenemen ? Math.min(betaald, plafond) + ruimte : Infinity,
  ));
  const rowPerJaar = T.map((jaar) => getal(d.ib?.[jaar]?.row) ?? 0);
  const box1Gemiddeld = gemiddeldeVan('dga') + gemiddelde(rowPerJaar);
  const box1Laatste = l.dga + rowPerJaar.at(-1);
  const verticaalGemiddeld = box1Gemiddeld + verticaleBox2(gemiddeldeVan('uitgekeerd'), gemiddeldeVan('nietUitgekeerd'), winstplafond);
  const verticaalLaatste = box1Laatste + verticaleBox2(l.uitgekeerd, l.nietUitgekeerd, Infinity);
  const verticaal = ibOndernemingen.length ? null : rond2(Math.min(verticaalGemiddeld, verticaalLaatste));
  const horizontaal = rond2(dga.toetsinkomen + overigeInkomsten + uitgekeerd + nietUitgekeerd);
  const verdeling = (totaal, box1) => ({ box1: rond2(box1), box2: rond2(totaal - rond2(box1)) });
  const gelijkeKolommen = verticaalGemiddeld === verticaalLaatste && rond2(box1Gemiddeld) !== rond2(box1Laatste);
  const boxen = {
    horizontaal: verdeling(horizontaal, dga.toetsinkomen + overigeInkomsten),
    verticaal: verticaal === null ? null : { ...verdeling(verticaal, verticaalGemiddeld <= verticaalLaatste ? box1Gemiddeld : box1Laatste),
      ...(gelijkeKolommen ? { verdeling: 'Beide bronkolommen hebben hetzelfde totaal. De boxverdeling volgt het gemiddelde van de toetsjaren.' } : {}) },
  };
  return { perJaar, open: [], boxen, dga: dga.toetsinkomen, overigeInkomsten, uitgekeerd: rond2(uitgekeerd), nietUitgekeerd: rond2(nietUitgekeerd),
    winstplafond: rond2(winstplafond), uitkeringsruimte: l.uitkeringsruimte, horizontaal,
    verticaal, verticaalGemiddeld: verticaal === null ? null : rond2(verticaalGemiddeld), verticaalLaatste: verticaal === null ? null : rond2(verticaalLaatste) };
}

/** Boxen van de gekozen rekenmethode; de rekentool en het Woonbeleid hebben een eigen grondslag. */
export function abnToetsboxen(inkomen, methode = inkomen?.abnVaststelling) {
  if (Number.isFinite(methode?.bedrag)) {
    const boxen = inkomen.abnBronVergelijking?.boxen?.[methode.methode];
    return { box1: boxen?.box1 ?? null, box2: boxen?.box2 ?? null, boxBron: `Groepsmodel · ${methode.methode}`, ...(boxen?.verdeling ? { verdeling: boxen.verdeling } : {}) };
  }
  if (!Number.isFinite(inkomen?.toetsinkomen)) return { box1: null, box2: null, boxBron: 'Woonbeleid' };
  const box2 = (inkomen.perHoofdbedrijf || []).reduce((som, o) => som + (o.nul ? 0 : o.box2), 0);
  return { box1: rond2(inkomen.toetsinkomen - box2), box2, boxBron: 'Woonbeleid' };
}

export function kiesAbnVaststelling(d, vergelijking) {
  const keuze = d.instellingen?.abnVaststelling;
  const methode = keuze === 'verticaal' || keuze === 'horizontaal' ? keuze : vergelijking ? 'horizontaal' : null;
  if (!methode) return null;
  const horizontaal = vergelijking?.horizontaal ?? null;
  const verticaal = vergelijking?.verticaal ?? null;
  const bedrag = methode === 'horizontaal' ? horizontaal : verticaal;
  return { methode, bedrag, bron: bedrag === null ? 'open' : 'herberekend', horizontaal, verticaal };
}
