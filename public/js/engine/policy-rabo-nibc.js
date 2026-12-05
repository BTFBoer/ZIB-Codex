import { beleidsstap as stap, beleidscontrole } from './trace.js';
import { addMonthsISO, days360, eindeBoekjaren, parseISO } from './periods.js';
import { fmt, gemiddelde, isIngevuld, num, rond } from '../util.js';
import { metOpstellers, nhgOpstellers, opstellersPerRoute } from './policy-opstellers.js';
import { nhgInkomenBeschikbaar, rowBronpunt, uitsluitendRow } from './financieel.js';
import { ondernemersduur } from './ondernemersduur.js';

const RABO_BELEID = 'https://media.rabobank.com/asset/8459b3ed-b9e7-4823-8025-b64fcb3f2a56/Acceptatiebeleid-Rabobank-november-2026.pdf';
const RABO_FEBRUARI = 'https://hypotheekcompany.nl/wp-content/uploads/2026/02/Rabobank-acceptatie-feb-2026.pdf';
const RABO_INDICATIE = 'https://www.rabobank.nl/bedrijven/intermediairs/hypotheek/ondernemer-in-prive/indicatieve-inkomenstool/gebruik-indicatieve-inkomenstool';
const RABO_ZZP = 'https://www.rabobank.nl/particulieren/hypotheek/hypotheek-voor-ondernemers/zzp';
const NIBC_GIDS = 'https://nibc.nl/media/zzqnjuq1/hypotheekgids-2026.pdf';
const NIBC_WERKINSTRUCTIE = 'https://nibc.nl/media/pidhezud/werkinstructie_toetsinkomen_ondernemers-202601.pdf';
const IKV_RABO = { categorie: 'ikv', naam: 'Inkomensverklaring of nulverklaring', wanneer: 'Rabobank of een geaccepteerde rekenexpert volgens het aanvraagkanaal', geldigheid: '6 maanden' };
const IKV_NIBC = { categorie: 'ikv', naam: 'Inkomensverklaring van een geaccrediteerde rekenexpert', wanneer: 'Bij inkomen uit onderneming' };

const melding = (tekst, status = 'attentie') => ({ status, tekst });
const geldigBedrag = (x) => isIngevuld(x) && Number.isFinite(Number(x));
const euro = (x) => fmt.eur(x);
const laagste = (grenzen) => `Laagste van ${grenzen.map(euro).join(', ')}`;
const gemiddeldeFormule = (reeks) => `(${reeks.map(euro).join(' + ')}) / ${reeks.length}`;
const gewogenFormule = (reeks) => `(${euro(reeks[0])} + 2 × ${euro(reeks[1])} + 3 × ${euro(reeks[2])}) / 6`;
const gewogen = (reeks) => (reeks[0] + 2 * reeks[1] + 3 * reeks[2]) / 6;

const volledigJaar = (j) => j?.actief && j.meegeteld !== false && j.status === 'definitief'
  && j.tot === eindeBoekjaren(j.van) && j.heeftResultaatinvoer;
const volledigeJaren = (a, jaren) => jaren.length === 3 && jaren.every((jaar) => volledigJaar(a.jaren[jaar]));

function meegenomen(analyses, dossier) {
  const inactief = new Set((dossier.ondernemingen || []).filter((o) => o.actief === false).map((o) => o.id));
  return analyses.filter((a) => a.meenemen && !a.geconsolideerd && !inactief.has(a.id));
}

// Definitieve SVB-cohorten per december 2026. Voor latere, nog onbekende
// pensioendata kan de beoordelaar de bevestigde ingangsdatum vastleggen.
function aowBereikt(dossier, datum, aowDatum) {
  if (!parseISO(datum)) return null;
  if (parseISO(aowDatum)) return datum >= aowDatum;
  const geboorte = dossier.aanvrager?.geboortedatum;
  if (!parseISO(geboorte)) return null;
  if (geboorte < '1956-06-01' && datum >= '2024-01-01') return true;
  if (geboorte >= '1956-06-01' && geboorte < '1957-03-01') return datum >= addMonthsISO(geboorte, 66 * 12 + 10);
  if (geboorte >= '1957-03-01' && geboorte < '1961-01-01') return datum >= addMonthsISO(geboorte, 67 * 12);
  if (geboorte >= '1961-01-01' && geboorte < '1965-10-01') return datum >= addMonthsISO(geboorte, 67 * 12 + 3);
  return datum < addMonthsISO(geboorte, 65 * 12) ? false : null;
}

function brutoDividend(dossier, bedrijven, jaar) {
  const bedragen = bedrijven.map((a) => dossier.ib?.[jaar]?.perOnd?.[a.id]?.dividend);
  if (!bedragen.every(geldigBedrag)) return null;
  return bedragen.reduce((som, bedrag) => som + Number(bedrag), 0);
}

function berekenRabo({ dossier, analyses, ctx, nhg, invoer }) {
  const bedrijven = meegenomen(analyses, dossier).filter((a) => !a.isDeelneming);
  const { T } = ctx;
  const stappen = [];
  const checks = [];
  const bron = ctx.datum < '2026-11-23' ? { versie: 'Geraadpleegde gids 2 februari 2026', bronUrl: RABO_FEBRUARI } : {};
  const resultaat = { bedrag: null, stappen, checks, extern: true, documenten: [IKV_RABO], ...bron };
  if (dossier.soort === 'NUL') return resultaat;

  if (invoer.raboRoute === 'row') {
    resultaat.extern = invoer.nhg === true;
    const jaren = resultaat.extern ? nhg?.T || T : T;
    const row = jaren.map((jaar) => dossier.ib?.[jaar]?.row);
    resultaat.documenten = [
      { categorie: 'ib_aangifte', naam: 'IB-aangiften met netto resultaat uit overige werkzaamheden', wanneer: jaren.join(', '), aantal: 3 },
      { categorie: 'bankafschrift', naam: 'Rekeningafschrift met drie recente bijschrijvingen', wanneer: 'Ter onderbouwing van resultaat uit overige werkzaamheden' },
      ...(resultaat.extern ? [IKV_RABO] : []),
    ];
    if (bedrijven.length) {
      checks.push(melding('Er is ook inkomen uit onderneming geselecteerd. Beoordeel de ondernemingsinkomsten en het ROW elk in hun eigen route.'));
      return resultaat;
    }
    if (!row.every(geldigBedrag)) {
      checks.push(melding('Voer het netto resultaat uit overige werkzaamheden van elk van de drie jaren in. Gebruik 0 voor een aangifte zonder resultaat.'));
      return resultaat;
    }
    const reeks = row.map(Number);
    const gemiddeld = gemiddelde(reeks);
    const bedrag = Math.max(0, rond(Math.min(gemiddeld, reeks[2])));
    stappen.push(stap('Gemiddeld resultaat uit overige werkzaamheden', gemiddeldeFormule(reeks), rond(gemiddeld)));
    stappen.push(beleidscontrole('ROW, maximaal het laatste kalenderjaar', laagste([gemiddeld, reeks[2]]), bedrag));
    return { ...resultaat, bedrag, box1: bedrag, box2: 0, perJaar: Object.fromEntries(jaren.map((jaar, i) => [jaar, reeks[i]])) };
  }

  if (invoer.raboRoute === 'minderheid') {
    const gecombineerd = invoer.raboBelangSamen;
    const eigenBelang = Math.max(0, ...bedrijven.map((a) => (a.belangEconomisch ?? a.aandeel ?? 0) * 100));
    if (bedrijven.length !== 1 || bedrijven[0].soort !== 'VPB') {
      checks.push(melding('Selecteer één VPB-onderneming voor de berekening met een werkgeversverklaring. Bij een gemengde structuur beoordeelt de rekenexpert de ondernemingsinkomsten.'));
      return resultaat;
    }
    if (!geldigBedrag(gecombineerd) || Number(gecombineerd) < 0 || Number(gecombineerd) < eigenBelang - 1e-6 || Number(gecombineerd) > 100) {
      checks.push(melding('Leg het hoogste percentage aandelenbelang of zeggenschap inclusief eventuele partner vast.'));
      return resultaat;
    }
    const bedrijf = (dossier.ondernemingen || []).find((o) => o.id === bedrijven[0].id);
    if (Number(gecombineerd) > 25 || bedrijf?.zeggenschap === true) {
      checks.push(melding('Bij meer dan 25% gecombineerd aandelenbelang of zeggenschap geldt de inkomensverklaring.'));
      return resultaat;
    }
    resultaat.extern = false;
    resultaat.documenten = [
      { categorie: 'werkgeversverklaring', naam: 'Werkgeversverklaring', wanneer: 'Directeur/aandeelhouder met ten hoogste 25% aandelenbelang en zeggenschap', geldigheid: '3 maanden' },
      { categorie: 'loonstrook', naam: 'Salarisoverzicht', wanneer: 'Bij de werkgeversverklaring', geldigheid: '3 maanden' },
    ];
    const loon = invoer.raboWerkgeversverklaring;
    if (!geldigBedrag(loon) || Number(loon) < 0) {
      checks.push(melding('Voer het jaarinkomen volgens de werkgeversverklaring in.'));
      return resultaat;
    }
    stappen.push(stap('Inkomen volgens werkgeversverklaring', 'Rabobank §3.1.2', Number(loon)));
    let dividend = 0;
    let perJaar;
    const peildatum = dossier.datumBindendAanbod || ctx.datum;
    const naAow = aowBereikt(dossier, peildatum, invoer.aowDatum);
    if (invoer.raboDividend && naAow === null) {
      checks.push(melding('Controleer de AOW-datum voordat dividend wordt meegeteld.'));
      return { ...resultaat, geenReferentie: true };
    }
    if (invoer.raboDividend && naAow) stappen.push(beleidscontrole('Dividend na ingangsdatum AOW', 'Dividend bij maximaal 25% belang telt tot de AOW-datum.', 0));
    if (invoer.raboDividend === true && !naAow) {
      resultaat.documenten.push(
        { categorie: 'dividendbeleid', naam: 'Aandeelhoudersverslag met dividendbeleid', wanneer: 'Bij meetellen van dividend' },
        { categorie: 'aandeelhouderschap', naam: 'Bewijs van aandeelhouderschap', wanneer: 'Bij meetellen van dividend' },
        { categorie: 'dividendbewijs', naam: 'Bewijs van ontvangen bruto dividend', wanneer: 'Drie jaren bij de huidige werkgever' },
      );
      const reeks = T.map((jaar) => brutoDividend(dossier, bedrijven, jaar));
      if (reeks.some((x) => x === null)) {
        checks.push(melding('Vul het ontvangen bruto dividend per jaar in op het tabblad IB-aangifte. Gebruik 0 bij een jaar zonder dividend.'));
        return resultaat;
      }
      if (invoer.raboZelfdeWerkgever !== true) {
        checks.push(melding('Bevestig dat het dividend in de drie jaren door de huidige werkgever is uitgekeerd.'));
        return resultaat;
      }
      dividend = reeks.every((x) => x > 0) ? rond(Math.min(...reeks)) : 0;
      perJaar = Object.fromEntries(T.map((jaar, i) => [jaar, reeks[i]]));
      stappen.push(beleidscontrole('Meetellend bruto dividend', laagste(reeks), dividend));
    }
    const bedrag = rond(Number(loon) + dividend);
    stappen.push(beleidscontrole('Totaal volgens de loondienstroute', `${euro(Number(loon))} + ${euro(dividend)}`, bedrag));
    return { ...resultaat, bedrag, box1: bedrag - dividend, box2: dividend,
      box2Posten: perJaar ? [{ id: bedrijven[0].id, label: 'Dividend', perJaar, bedrag: dividend }] : [] };
  }

  if (invoer.nhg === true) {
    const bedrag = nhg && 'berekendToetsinkomen' in nhg ? nhg.berekendToetsinkomen : nhg?.toetsinkomen;
    const afgewezen = nhg?.status === 'niet_akkoord';
    if (afgewezen) checks.push(melding('De aanvraag voldoet niet aan de voorwaarden van de geselecteerde NHG-route.', 'niet_akkoord'));
    if (!nhgInkomenBeschikbaar(nhg) || !Number.isFinite(bedrag)) return resultaat;
    stappen.push(stap('Inkomen volgens NHG-basis', 'NHG Toetskaders IKV', bedrag));
    return { ...resultaat, balansgrondslag: 'NHG', bedrag: afgewezen ? null : bedrag, berekendToetsinkomen: bedrag, perJaar: nhg.inkomen?.perJaar };
  }
  if (!bedrijven.length) return resultaat;
  if (bedrijven.some((a) => !['EZ', 'VOF', 'MTS', 'CV'].includes(a.rechtsvorm))) return { ...resultaat, vergelijkOpNhg: true };
  for (const a of bedrijven) {
    for (const jaar of T) {
      const j = a.jaren[jaar];
      if (j?.actief && j.meegeteld !== false && uitsluitendRow(j.ibOnd)) {
        const punt = rowBronpunt(a, jaar);
        checks.push({ ...melding(punt.tekst), rekeninvoer: true, bronpunt: punt.key });
      }
    }
  }
  if (checks.some((c) => c.rekeninvoer)) return resultaat;
  if (bedrijven.some((a) => !volledigeJaren(a, T))) {
    const duur = ctx.persoonlijkeDuur || ondernemersduur(ctx.dossierMetHistorie || dossier, ctx.datum);
    const korteHistorie = duur.start > `${T[0]}-01-01`;
    for (const a of bedrijven) {
      const ontbrekend = T.filter((y) => {
        const j = a.jaren[y];
        if (!korteHistorie) return !volledigJaar(j);
        if (`${y}-12-31` < duur.start) return false;
        // Een correct vastgelegd kort eerste jaar hoort bij de starter. Een
        // ontbrekend, voorlopig of bewust uitgesloten jaar is geen korte historie.
        return !volledigJaar(j) && !(y === duur.startY && j?.van === duur.start && j.actief
          && j.meegeteld !== false && j.status === 'definitief' && j.heeftResultaatinvoer);
      });
      if (ontbrekend.length) checks.push({ ...melding(`${a.naam}: vul de definitieve, meegetelde jaarresultaten en juiste boekjaarperioden in voor ${ontbrekend.join(', ')}.`), rekeninvoer: true });
    }
    if (!korteHistorie || checks.some((c) => c.rekeninvoer)) return resultaat;
    const [a] = bedrijven;
    const bron = dossier.ondernemingen?.find((o) => o.id === a.id);
    const zzp = bedrijven.length === 1 && a.rechtsvorm === 'EZ' && geldigBedrag(bron?.medewerkers) && Number(bron.medewerkers) === 0;
    const aantal = duur.maanden > 24 ? 2 : 1;
    const jaren = T.slice(-aantal);
    if (zzp && duur.beschikbaar && duur.maanden > 12 && jaren.every((y) => volledigJaar(a.jaren[y]))) {
      const reeks = jaren.map((y) => a.jaren[y].inkomen.totaal);
      const bedrag = Math.max(0, rond(Math.min(gemiddelde(reeks), reeks.at(-1))));
      stappen.push(stap('Rabobank · starter zonder personeel', aantal === 1 ? `Eén volledig boekjaar (${jaren[0]})` : `${gemiddeldeFormule(reeks)}, maximaal het laatste boekjaar`, bedrag));
      return { ...resultaat, bedrag, box1: bedrag, box2: 0, perJaar: Object.fromEntries(jaren.map((y, i) => [y, reeks[i]])) };
    }
    checks.push(melding('Rabobank beoordeelt de kortere ondernemershistorie, eventuele eerdere arbeid in loondienst en tussentijdse cijfers individueel.', 'info'));
    return { ...resultaat, vergelijkOpNhg: true };
  }
  const reeks = T.map((jaar) => bedrijven.reduce((som, a) => som + num(a.jaren[jaar].inkomen.totaal), 0));
  const bedrag = Math.max(0, rond(gemiddelde(reeks)));
  stappen.push(stap('Indicatief IB-inkomen', gemiddeldeFormule(reeks), bedrag));
  if (ctx.C && bedrijven.some((a) => days360(a.jaren[ctx.C]?.van, a.jaren[ctx.C]?.tot) >= 180 && a.jaren[ctx.C]?.heeftResultaatinvoer)) {
    checks.push(melding('Tussentijdse cijfers over ten minste een halfjaar kunnen bij groei worden beoordeeld door de inkomensspecialist.', 'info'));
  }
  return { ...resultaat, bedrag, perJaar: Object.fromEntries(T.map((jaar, i) => [jaar, reeks[i]])) };
}

function basisNIBC(nhg, kortZelfstandig, metNhg) {
  const externFactor = kortZelfstandig && !metNhg ? 0.9 : 1;
  const bedrag = nhgInkomenBeschikbaar(nhg) ? nhg.toetsinkomen : null;
  const stappen = [];
  if (Number.isFinite(bedrag)) stappen.push(stap('Inkomen volgens NHG-basis', 'NHG Toetskaders IKV', bedrag));
  if (externFactor < 1 && Number.isFinite(bedrag)) {
    stappen.push(beleidscontrole('NIBC-afslag voor kort-zelfstandigen', `${euro(bedrag)} × 90%`, rond(bedrag * externFactor)));
  }
  return {
    bedrag: Number.isFinite(bedrag) ? rond(bedrag * externFactor) : null,
    stappen,
    checks: [],
    extern: true,
    externFactor,
    balansgrondslag: 'NHG',
    perJaar: bedrag === null ? {} : nhg?.inkomen?.perJaar,
  };
}

function ruimteBijtelling(a, jaar, laatsteJaar) {
  const j = a.jaren[jaar];
  if (!j || (a.soort === 'VPB' && jaar !== laatsteJaar && !j.isC)) return 0;
  const bijtelling = Math.abs(num(j.ibOnd?.bijtelling));
  const inkomenZonderBijtelling = Math.max(0, num(j.inkomen.basis) - bijtelling);
  return Math.min(bijtelling, 0.2 * inkomenZonderBijtelling);
}

function gewogenBox2(a, T) {
  const box2 = a.box2;
  if (!box2?.toegestaan || box2.route === 'geen') return 0;
  const winst = T.map((jaar) => num(a.jaren[jaar]?.winst?.RVBcor));
  const capWinst = Math.max(0, Math.min(gewogen(winst), winst[2])) * a.aandeel;
  const dividend = T.map((jaar) => num(a.jaren[jaar]?.ibOnd?.dividend));
  const route1 = Math.max(0, Math.min(gewogen(dividend), dividend[2], capWinst));
  const o = box2.overwinst;
  const winstreserve = T.map((jaar) => num(o?.ow[jaar]));
  const grenzen = [gewogen(winstreserve), winstreserve[2], o?.dbt.max ?? 0, o?.owC ?? Infinity, o?.vrij ?? Infinity];
  const route2 = o?.toegestaan ? Math.max(0, Math.min(...grenzen)) * a.aandeel * (1 - o.afslag) : 0;
  if (box2.route === 'route1') return rond(route1);
  if (box2.route === 'route2') return rond(route2);
  return rond(Math.min(route1 + route2, capWinst * (1 - (o?.afslag ?? 0.25))));
}

function berekenNIBC({ dossier, analyses, ctx, nhg, invoer }) {
  const metNhg = invoer.nhg === true;
  const bedrijven = meegenomen(nhg?.ondernemingen || analyses, dossier);
  const T = nhg?.T || ctx.T;
  const C = nhg ? nhg.C : ctx.C;
  // Oude NIBC-dossiers hadden een afzonderlijke offertedatum. Een bewuste
  // wijziging of leegmaking van het gedeelde veld gaat voor.
  const datumBindendAanbod = dossier.datumBindendAanbod ?? invoer.nibcAanboddatum ?? '';
  const aanboddatum = datumBindendAanbod || ctx.datum;
  const bronDossier = ctx.dossierMetHistorie || { ...dossier, ondernemingen: (dossier.ondernemingen || []).map(o => ({
    ...o, startdatum: o.startdatum || bedrijven.find(a => a.id === o.id)?.start,
  })) };
  const persoon = aanboddatum === ctx.datum && ctx.persoonlijkeDuur ? ctx.persoonlijkeDuur : ondernemersduur(bronDossier, aanboddatum);
  const heeft12Maanden = persoon.start && aanboddatum >= addMonthsISO(persoon.start, 12);
  const heeftMeerDan36Maanden = persoon.start && aanboddatum > addMonthsISO(persoon.start, 36);
  // §5.2.1 telt beschikbare jaarcijfers. Ook een definitieve eerste jaarrekening
  // met de feitelijke startdatum kan een toetsjaar onderbouwen.
  const jaarcijfersBeschikbaar = (jaar) => bedrijven.some((a) => {
    const j = a.jaren?.[jaar];
    return j?.actief && j.status === 'definitief' && j.heeftResultaatinvoer;
  });
  const minderDanDrieJaarcijfers = T.filter(jaarcijfersBeschikbaar).length < 3;
  const aanvullendLoon = T.some((jaar) => jaar <= persoon.startY && num(nhg?.inkomen?.persoonlijk?.[jaar]?.voorStart) > 0
    && (!jaarcijfersBeschikbaar(jaar) || (jaar === persoon.startY && persoon.start > `${jaar}-01-01`)));
  const kortZelfstandig = heeft12Maanden && (persoon.beschikbaar || (minderDanDrieJaarcijfers && aanvullendLoon));
  const basis = { ...basisNIBC(nhg, kortZelfstandig, metNhg), datumBindendAanbod };
  const { checks, stappen } = basis;
  if (dossier.soort === 'NUL') return { ...basis, bedrag: null };
  if (!parseISO(aanboddatum)) {
    const reden = 'Controleer de datum bindend aanbod voor de toets op ondernemersduur en AOW.';
    checks.push(melding(reden));
    return { ...basis, bedrag: null, geenReferentie: true, bewijsVoorwaardeFout: reden };
  }
  const naAow = aowBereikt(dossier, aanboddatum, invoer.aowDatum);
  if (naAow) {
    const reden = 'NIBC neemt vanaf de AOW-leeftijd geen inkomen uit de onderneming mee.';
    checks.push(melding(reden));
    return { ...basis, bedrag: null, geenReferentie: true, bewijsVoorwaardeFout: reden };
  }
  if (naAow === null) {
    basis.bewijsVoorwaardeFout = 'Vul de geboortedatum of bevestigde AOW-datum in om het ondernemersinkomen te toetsen.';
    checks.push(melding(basis.bewijsVoorwaardeFout));
  }
  const ld = dossier.loondienst || {};
  const uren = geldigBedrag(ld.urenPerWeek) ? Number(ld.urenPerWeek) : null;
  const pct = geldigBedrag(ld.actueelPct) ? Number(ld.actueelPct) : null;
  if (ld.meenemen || (uren ?? 0) > 0 || (pct ?? 0) > 0) {
    const begrensd = uren !== null ? uren >= 32 : pct !== null && pct >= 80;
    if ((uren === null && pct === null) || (begrensd && (!geldigBedrag(ld.loonJaar) || Number(ld.loonJaar) < 0))) {
      const reden = 'Vul contracturen of dienstverbandpercentage en het werkelijke jaarloon in voor de 30%-grens van NIBC.';
      checks.push(melding(reden));
      return { ...basis, bedrag: null, geenReferentie: true, bewijsVoorwaardeFout: reden };
    }
    if (begrensd) {
      basis.maximumOndernemersinkomen = Math.floor(Number(ld.loonJaar) * 30 + 1e-8) / 100;
      stappen.push(beleidscontrole('Maximum ondernemingsinkomen naast loondienst', `${euro(ld.loonJaar)} werkelijk jaarloon × 30%`, basis.maximumOndernemersinkomen));
    }
  }
  if (!persoon.start) {
    const reden = 'Vul de startdatum in om de duur en eventuele startersafslag op de datum van het bindend aanbod te toetsen.';
    checks.push(melding(reden));
    return { ...basis, bedrag: null, bewijsVoorwaardeFout: reden };
  }
  if (!heeft12Maanden) {
    checks.push(melding('NIBC verlangt ten minste twaalf maanden actief ondernemerschap.', 'niet_akkoord'));
    return { ...basis, bedrag: null };
  }
  if (kortZelfstandig && !metNhg && !datumBindendAanbod) {
    checks.push(melding('Controleer de ondernemersduur op de datum van het bindend aanbod voor de startersafslag.'));
  }
  const methode = invoer.nibcMethode || 'standaard';
  const nhgAfgekeurd = nhg?.status === 'niet_akkoord';
  if (methode !== 'ratios' && nhgAfgekeurd) {
    checks.push(melding('De NHG-basis voldoet op één of meer onderdelen niet. Controleer de voorwaarden met de rekenexpert.'));
    if (methode === 'standaard') return { ...basis, bedrag: null, berekendToetsinkomen: basis.bedrag };
  }
  if (nhg?.status === 'attentie') checks.push(melding('De NHG-basis heeft open aandachtspunten. Controleer de voorwaarden met de rekenexpert.'));
  if (methode === 'standaard') return basis;
  if (metNhg) {
    checks.push(melding('De gekozen afwijking geldt uitsluitend zonder NHG. De NHG-basis is weergegeven.'));
    return basis;
  }
  if (!heeftMeerDan36Maanden || !bedrijven.length || bedrijven.some((a) => !volledigeJaren(a, T))) {
    const reden = 'Een afwijkende methode vereist meer dan 36 maanden ondernemerschap en drie volledige jaarrekeningen. Vul de ontbrekende cijfers aan of kies de standaardmethode.';
    checks.push(melding(reden));
    return { ...basis, bedrag: null, bewijsVoorwaardeFout: reden };
  }
  if (!nhgInkomenBeschikbaar(nhg)) {
    const reden = 'Vul de NHG-basis in voor de absolute bovengrens bij de afwijkende NIBC-methode.';
    checks.push(melding(reden));
    return { ...basis, bedrag: null, geenReferentie: true, bewijsVoorwaardeFout: reden };
  }
  const maxAfwijking = Math.max(0, Math.floor(nhg.toetsinkomen * 120 + 1e-8) / 100);
  basis.maximumOndernemersinkomen = Math.min(maxAfwijking, basis.maximumOndernemersinkomen ?? Infinity);
  if (methode === 'ratios') {
    const financiering = invoer.nibcHypotheekbedrag;
    const extra = { ...basis, documenten: [IKV_NIBC, { categorie: 'prognose', naam: 'Onderbouwde herstelprognose en verklaring deskundige', wanneer: 'Bij voorleggen van liquiditeit of solvabiliteit' }] };
    if (!geldigBedrag(financiering) || Number(financiering) <= 0) {
      checks.push(melding('Voer het hypotheekbedrag exclusief overbrugging in om de route voor een ratioafwijking te beoordelen.'));
      return { ...extra, bedrag: null, geenReferentie: true, bewijsVoorwaardeFout: checks.at(-1).tekst };
    }
    if (Number(financiering) >= 2000000) {
      checks.push(melding('Vanaf € 2.000.000 exclusief overbrugging kent NIBC geen afwijking op de ratio’s.', 'niet_akkoord'));
      return { ...extra, bedrag: null, geenReferentie: true, bewijsVoorwaardeFout: checks.at(-1).tekst };
    }
    const ratioChecks = bedrijven.flatMap((a) => (a.checks || []).filter((c) => c.status === 'niet_akkoord' && ['liquiditeit', 'solvabiliteit'].includes(c.key)));
    if (new Set(ratioChecks.map((c) => c.key)).size > 1) {
      checks.push(melding('NIBC laat een afwijking voor zowel liquiditeit als solvabiliteit in dezelfde aanvraag niet toe.', 'niet_akkoord'));
      return { ...extra, bedrag: null, geenReferentie: true, bewijsVoorwaardeFout: checks.at(-1).tekst };
    }
    for (const a of bedrijven) {
      const recente = [a.jaren[T[2]], a.jaren[C]].filter((j) => j?.heeftBalans);
      if (recente.some((j) => (Number.isFinite(j.CR) && j.CR < 0.7) || (Number.isFinite(j.SV) && j.SV < 0.15))) {
        checks.push(melding(`${a.naam}: de ratio ligt onder de NIBC-ondergrens voor voorleggen (current ratio 0,70 of solvabiliteit 15%).`, 'niet_akkoord'));
      }
    }
    const afwijzing = checks.find((c) => c.status === 'niet_akkoord');
    if (afwijzing) return { ...extra, bedrag: null, geenReferentie: true, bewijsVoorwaardeFout: afwijzing.tekst };
    if (invoer.nibcHypotheekdeskAkkoord !== true) {
      const reden = 'Leg de ratioafwijking met herstelprognose en deskundigenverklaring voor en registreer het akkoord van de NIBC Hypotheekdesk.';
      checks.push(melding(reden));
      return { ...extra, bedrag: null, bewijsVoorwaardeFout: reden };
    }
    stappen.push(beleidscontrole('Individuele NIBC-beoordeling', 'Akkoord van de Hypotheekdesk op de onderbouwde ratioafwijking is geregistreerd.', null));
    return { ...extra, bedrag: null };
  }
  if (methode !== 'gewogen' && methode !== 'bijtelling') return basis;

  const gewichten = methode === 'gewogen';
  if (gewichten) {
    for (const a of bedrijven.filter((a) => !a.isDeelneming && a.soort === 'VPB' && a.box2?.toegestaan && ['route1', 'combinatie'].includes(a.box2.route))) {
      const ontbrekend = T.filter((y) => !geldigBedrag(a.jaren[y]?.ibOnd?.dividend));
      if (ontbrekend.length) {
        checks.push({ ...melding(`Vul bij IB-aangifte het persoonlijk ontvangen dividend van ${a.naam} in voor ${ontbrekend.join(', ')}. Vul € 0 in bij een aangetoonde nul.`), rekeninvoer: true });
        return { ...basis, bedrag: null, geenReferentie: true };
      }
    }
  }
  const complexeBox2 = gewichten && bedrijven.some((a) => a.soort === 'VPB' && a.box2?.toegestaan && a.box2.route !== 'geen'
    && (a.box2.route !== 'route1' || T.some((y) => num(a.jaren[y]?.ibOnd?.dividend) > 0))
    && (a.isDeelneming || T.some((y) => a.jaren[y]?.aandelenwijziging || a.jaren[y]?.aandeel !== a.aandeel)));
  if (complexeBox2) {
    checks.push(melding('Laat de rekenexpert box 2 bij een indirect of gewijzigd belang per periode aan de aanvrager toerekenen. De gepubliceerde NIBC-voorbeelden werken deze situatie niet uit.'));
    return { ...basis, bedrag: null, geenReferentie: true };
  }
  const plus = (jaar) => bedrijven.reduce((som, a) => som + ruimteBijtelling(a, jaar, T[2]), 0);
  const persoonlijk = (jaar) => gewichten ? 0 : num(nhg.inkomen?.persoonlijk?.[jaar]?.totaal);
  const reeks = T.map((jaar) => bedrijven.reduce((som, a) => som + num(a.jaren[jaar]?.inkomen?.totaal), persoonlijk(jaar)) + (gewichten ? 0 : plus(jaar)));
  const perJaar = Object.fromEntries(T.map((jaar, i) => [jaar, rond(reeks[i])]));
  const gemiddeld = gewichten ? gewogen(reeks) : gemiddelde(reeks);
  const winstLaatste = reeks[2];
  const controleVolledig = C && bedrijven.every((a) => a.jaren[C]?.heeftResultaatinvoer || geldigBedrag(a.jaren[C]?.ibOnd?.loon));
  if (C && !controleVolledig) {
    checks.push(melding(`Vul de resultaatcijfers van ${C} aan voor de gekozen NIBC-afwijking.`));
    return { ...basis, bedrag: null, perJaar };
  }
  const gemLabel = gewichten ? 'Gewogen zakelijk inkomen box 1 (1-2-3)' : 'Gemiddeld box 1 inkomen na aangepaste bijtelling';
  stappen.push(stap(gemLabel, gewichten ? gewogenFormule(reeks) : gemiddeldeFormule(reeks), rond(gemiddeld)));
  if (!gewichten) T.forEach((jaar) => stappen.push(stap(`Minder aftrek autobijtelling ${jaar}`, 'Maximaal 20% van het inkomen exclusief de bijtelling', rond(plus(jaar)))));

  let grensBox1 = winstLaatste;
  if (controleVolledig && gewichten && C === (nhg?.jaarNu ?? ctx.jaarNu)) {
    const real = bedrijven.reduce((som, a) => som + num(a.jaren[C]?.inkomen?.totaal), 0);
    grensBox1 = Math.max(winstLaatste, real);
    stappen.push(beleidscontrole('Plafond op basis van gerealiseerde cijfers', `Hoogste van ${euro(winstLaatste)} en ${euro(real)}; controlejaar zonder extrapolatie`, rond(grensBox1)));
  } else if (controleVolledig && !gewichten && Number.isFinite(nhg.inkomen?.controleExtr)) {
    const extra = bedrijven.reduce((som, a) => som + ruimteBijtelling(a, C, T[2]) * num(a.jaren[C]?.factor), 0);
    grensBox1 = Math.min(winstLaatste, nhg.inkomen.controleExtr + extra);
    stappen.push(beleidscontrole('Verlagende controlejaargrens', laagste([winstLaatste, nhg.inkomen.controleExtr + extra]), rond(grensBox1)));
  }

  let box1 = Math.max(0, Math.min(gemiddeld, grensBox1));
  const maxBijLoon = nhg.inkomen?.toets30?.max;
  if (Number.isFinite(maxBijLoon)) {
    const loonGrens = maxBijLoon + gemiddelde(T.map(persoonlijk));
    box1 = Math.min(box1, loonGrens);
    stappen.push(beleidscontrole('Plafond bij loondienst naast ondernemerschap', 'NHG-inkomenstoets bij ≥80% loondienst', rond(loonGrens)));
  }
  const box2 = gewichten ? bedrijven.reduce((som, a) => som + gewogenBox2(a, T), 0) : num(nhg.inkomen?.box2);
  const voorPlafond = box1 + box2;
  const plafond = Math.max(0, Math.floor(nhg.toetsinkomen * 1.2 + Number.EPSILON));
  stappen.push(beleidscontrole('Box 1 na begrenzing', laagste([gemiddeld, grensBox1]), rond(box1)));
  if (box2 > 0) stappen.push(beleidscontrole('Box 2 volgens NHG-uitkeringstoets', gewichten ? '1-2-3 op dividend en overwinst' : 'NHG zonder wijziging van box 2', box2));
  stappen.push(beleidscontrole('Maximum van 120% van de NHG-basis', `${euro(nhg.toetsinkomen)} × 120%`, plafond));
  const bedrag = Math.max(0, Math.min(rond(voorPlafond), plafond));
  stappen.push(beleidscontrole('Indicatief inkomen volgens NIBC', laagste([voorPlafond, plafond]), bedrag));
  if (gewichten && Math.abs(voorPlafond - nhg.toetsinkomen) > 0.2 * nhg.toetsinkomen) {
    const reden = 'De 1-2-3-uitkomst wijkt meer dan 20% af van NHG. Leg het dossier voor aan de NIBC Hypotheekdesk.';
    checks.push(melding(reden));
    if (invoer.nibcHypotheekdeskAkkoord !== true) basis.bewijsVoorwaardeFout = reden;
  }
  if (dossier.instellingen?.vervangOudsteJaar && gewichten) {
    checks.push(melding('De 1-2-3-methode gebruikt drie volledige jaren. Het oudste jaar is in deze berekening behouden.', 'info'));
  }
  if (gewichten && C && grensBox1 > winstLaatste) {
    checks.push(melding('Bevestig het hogere gerealiseerde controlejaarbedrag met de rekenexpert. De NIBC-werkinstructie gebruikt dit plafond in het rekenvoorbeeld.'));
  }
  return { ...basis, bedrag: nhgAfgekeurd ? null : bedrag, berekendToetsinkomen: bedrag, perJaar, box1: rond(voorPlafond) - box2, box2 };
}

export const RABO_NIBC = [
  {
    id: 'RABO',
    kort: 'Rabobank',
    versie: 'November 2026',
    bron: 'Acceptatiebeleid Rabobank §§3.2–3.3 en documentenlijst. Bijlage februari 2026 vergeleken met de actuele gids.',
    bronUrl: RABO_BELEID,
    bronStatus: 'De bank of een geaccepteerde rekenexpert bepaalt het inkomen op de inkomensverklaring.',
    bronnen: [{ label: 'Rabobank Indicatieve Inkomenstool', url: RABO_INDICATIE }, { label: 'Rabobank, hypotheek voor zzp’ers', url: RABO_ZZP }],
    basis: 'NHG',
    methode: 'eigen',
    definitiefVanaf: { m: 7, d: 1 },
    ikvGeldigheid: 6, ikvVanafDagtekening: true,
    documenten: [IKV_RABO],
    regels: [
      'IB en VPB met meer dan 25% aandelenbelang of zeggenschap samen met de partner gebruiken een inkomensverklaring of nulverklaring.',
      'Voor IB met drie volledige boekjaren zonder NHG toont InCoyle een indicatie met drie gelijk gewogen jaren.',
      'Bij een zzp’er met meer dan één jaar historie gebruikt Rabobank één volledig boekjaar; bij meer dan twee jaar het gemiddelde van twee volledige boekjaren, maximaal het laatste jaar. Kortere verslagperioden en eerdere loondienst vragen een individuele beoordeling.',
      'Bij ten hoogste 25% aandelenbelang en zeggenschap geldt de werkgeversverklaring. Bruto dividend telt voor het laagste jaarbedrag mee als het in alle drie de jaren bij de huidige werkgever is ontvangen.',
      'Netto resultaat uit overige werkzaamheden wordt gemiddeld over drie kalenderjaren, tot maximaal het laatste jaar.',
    ],
    extraVelden: [
      { key: 'raboRoute', label: 'Inkomensroute', type: 'keuze', standaard: 'ikv', opties: { ikv: 'Ondernemingsinkomen (IKV)', minderheid: 'Directeur/aandeelhouder t/m 25%', row: 'Resultaat uit overige werkzaamheden' } },
      { key: 'raboKanaal', label: 'Aanvraagkanaal', type: 'keuze', standaard: 'intermediair', opties: { intermediair: 'Intermediair', direct: 'Rechtstreeks bij Rabobank' } },
      { key: 'aowDatum', label: 'Bevestigde ingangsdatum AOW (indien nodig)', type: 'datum' },
      { key: 'raboBelangSamen', label: 'Hoogste aandelenbelang of zeggenschap samen met partner (%)', type: 'bedrag' },
      { key: 'raboWerkgeversverklaring', label: 'Jaarinkomen volgens werkgeversverklaring', type: 'bedrag' },
      { key: 'raboDividend', label: 'Ontvangen dividend meenemen', type: 'bool' },
      { key: 'raboZelfdeWerkgever', label: 'Dividend in alle drie jaren ontvangen bij de huidige werkgever', type: 'bool' },
    ],
    bereken: metOpstellers(berekenRabo, ({ raboKanaal }) => raboKanaal === 'direct' ? ['Rabobank'] : ['Rabobank', ...nhgOpstellers]),
  },
  {
    id: 'NIBC',
    kort: 'NIBC',
    versie: '2026.01',
    bron: 'Hypotheekgids 2026 §§5.2–5.2.3 en Werkinstructie Toetsinkomen Ondernemers januari 2026 §§2–3.',
    bronUrl: NIBC_GIDS,
    bronStatus: 'De rekenexpert stelt de IKV op. Ratioafwijkingen worden voorgelegd aan de Hypotheekdesk.',
    bronnen: [{ label: 'NIBC Werkinstructie Toetsinkomen Ondernemers', url: NIBC_WERKINSTRUCTIE }],
    basis: 'NHG',
    methode: 'eigen',
    definitiefVanaf: { m: 5, d: 1 },
    documenten: [IKV_NIBC],
    regels: [
      'NHG is de basis. Vanaf twaalf maanden actief kan een ondernemer in aanmerking komen voor een inkomensverklaring.',
      'Zonder NHG geldt voor kort-zelfstandigen 90% van het inkomen op de inkomensverklaring.',
      'Zonder NHG en na meer dan 36 maanden kan met drie volledige jaarrekeningen één afwijking worden beoordeeld: 1-2-3, aangepaste autobijtelling of voorleggen van één ratio.',
      'Vanaf 32 uur loondienst (80%) telt maximaal 30% van het werkelijke jaarloon als ondernemersinkomen mee. Na ingang van de AOW telt ondernemersinkomen niet meer mee.',
      'De alternatieve inkomensmethoden blijven begrensd op 120% van het NHG-inkomen.',
    ],
    extraVelden: [
      { key: 'nibcMethode', label: 'Rekenroute', type: 'keuze', standaard: 'standaard', opties: { standaard: 'NHG-basis en eventuele startersafslag', gewogen: '1-2-3-methode', bijtelling: 'Aangepaste autobijtelling', ratios: 'Ratioafwijking voorleggen' } },
      { key: 'aowDatum', label: 'Bevestigde ingangsdatum AOW (indien nodig)', type: 'datum' },
      { key: 'nibcHypotheekdeskAkkoord', label: 'Akkoord van de Hypotheekdesk op de voorgelegde afwijking vastgelegd', type: 'bool' },
      { key: 'nibcHypotheekbedrag', label: 'Hypotheekbedrag exclusief overbrugging', type: 'bedrag', hint: 'Nodig bij een ratioafwijking.' },
    ],
    bereken: metOpstellers(berekenNIBC, opstellersPerRoute),
  },
];
