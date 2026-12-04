// Benodigde stukken, afgeleid van de dossiersituatie. "categorie" koppelt een geüpload document
// aan een regel van de lijst, zodat het tabblad Documenten kan tonen wat nog ontbreekt.

export const CATEGORIEEN = {
  ikv: 'Inkomensverklaring ondernemer / beoordeling geldverstrekker',
  beoordelingsverklaring: 'Beoordelingsverklaring onderneming',
  kvk: 'Uittreksel KvK',
  ib_aangifte: 'IB-aangifte',
  ib_aanslag: 'IB-aanslag',
  vgi: 'Verklaring geregistreerd inkomen (Belastingdienst)',
  jaarrekening: 'Jaarrekening',
  geconsolideerde_jaarrekening: 'Geconsolideerde jaarrekening',
  tussentijds: 'Tussentijdse cijfers (balans en W&V)',
  ob_aangifte: 'Aangifte omzetbelasting',
  prognose: 'Prognose (RA/AA)',
  werkgeversverklaring: 'Werkgeversverklaring',
  loonstrook: 'Loonstrook',
  loonstrook_dec: 'Loonstrook december laatste jaar',
  uwv: 'UWV verzekeringsbericht',
  organogram: 'Organogram',
  woz: 'WOZ-beschikking / taxatierapport zakelijk pand',
  box3: 'Bankafschrift box 3 vermogen',
  beroepsregister: 'Uittreksel beroepsregister (BIG/NBA/NOvA/KNB)',
  rc_verklaring: 'Verklaring saldo en rente rekening-courant directie',
  kredietovereenkomst: 'Kredietovereenkomst zakelijk krediet + BKR',
  kasboek: 'Kasboek laatste volledige boekjaar',
  verklaring_boekhouder: 'Verklaring vaste boekhouder/accountant',
  samenwerking: 'VOF-/maatschapsovereenkomst',
  dividendbeleid: 'Dividendbeleid / aandeelhoudersbesluit',
  aandeelhouderschap: 'Bewijs van aandeelhouderschap',
  dividendbewijs: 'Bewijs van ontvangen bruto dividend',
  bankafschrift: 'Bankafschrift met bijschrijvingen',
  leningovereenkomst: 'Overeenkomst lening directie',
  grootboek: 'Grootboek- of saldibalans',
  overig: 'Overig',
};

function item(categorie, naam, wanneer, opties = {}) {
  return { categorie, naam, wanneer, geldigheid: opties.geldigheid || '', verplicht: opties.verplicht !== false,
    aantal: opties.aantal || 1, jaren: opties.jaren || null };
}

/**
 * @param {object} d dossier
 * @param {object} ctx { kader, T:[y1,y2,y3], C, heeftVPB, heeftSamenwerking, sbi45, nul, ... }
 */
export function documentenlijst(d, ctx) {
  const lijst = [];
  const { T = [], C, heeftVPB, heeftSamenwerking, sbi45 } = ctx;
  const jaren3 = T.join(', ');
  const box3Stuk = ctx.box3 && (ctx.box3BewijsDrempel === 0
    ? item('box3', 'Onderbouwing vrij beschikbare liquide middelen of effecten', 'Bij inzet van privévermogen als balansversterking')
    : item('box3', 'Dagafschriften box 3-vermogen met tenaamstelling, saldo en datum', 'Bij meer dan € 1.000 inzet in een jaar. Afschrift op of na de balansdatum.'));
  const profiel = ctx.kaderCfg?.beleid;
  if (profiel) {
    const invoer = d.beleidsinvoer?.[profiel.id] || {};
    const items = ctx.beleid?.documenten ?? (typeof profiel.documenten === 'function' ? profiel.documenten({ ctx, dossier: d, invoer }) : profiel.documenten) ?? [];
    const regels = items.map((x) => item(x.categorie, x.naam, x.wanneer, x));
    if (d.soort === 'NUL' && typeof profiel.documenten !== 'function') return [item('ikv', 'Beoordelingsverklaring geldverstrekker', 'Controleer of voor dit product een 0-verklaring wordt geaccepteerd')];
    if ((ctx.beleid?.methode ?? profiel.methode) === 'extern' && !regels.some((x) => x.categorie === 'ikv')) {
      regels.unshift(item('ikv', 'Inkomensverklaring ondernemer of bankbeoordeling', 'Voor deze route; controleer de erkende opsteller en geldigheid'));
    }
    return regels;
  }

  if (d.soort === 'NUL') {
    const actief = (d.ondernemingen || []).some((o) => o.actief !== false);
    const lopend = ctx.jaarNu || jaarVan(d.berekeningsdatum);
    const afgesloten = lopend ? lopend - 1 : T[2];
    lijst.push(item('kvk', 'Uittreksel KvK', 'Alle ondernemingen', { geldigheid: 'Niet ouder dan 6 maanden op datum bindend aanbod' }));
    lijst.push(item('jaarrekening', `Jaarcijfers laatste afgesloten boekjaar (${afgesloten ?? ''})`, 'Altijd', { jaren: [afgesloten] }));
    lijst.push(item('ib_aangifte', `Aangifte IB laatste afgesloten boekjaar (${afgesloten ?? ''})`, 'Altijd', { jaren: [afgesloten] }));
    if (actief) lijst.push(item('tussentijds', 'Cijfers lopend boekjaar', 'Bij een actieve onderneming', { jaren: [lopend] }));
    if (ctx.zk) lijst.push(item('kredietovereenkomst', 'Kredietovereenkomst zakelijk krediet en BKR-uitdraai', 'Bij een zakelijk krediet'));
    if (box3Stuk) lijst.push(box3Stuk);
    if (d.notities?.kyc) {
      const jaren = afgesloten ? [afgesloten - 2, afgesloten - 1, afgesloten] : T;
      lijst.push(item('jaarrekening', 'Jaarcijfers laatste drie boekjaren', 'Bij voorleggen aan KYC', { aantal: 3, jaren }));
      lijst.push(item('ib_aangifte', 'Aangiften IB laatste drie boekjaren', 'Bij voorleggen aan KYC', { aantal: 3, jaren }));
    }
    if (sbi45) lijst.push(item(d.ondernemingen?.some((o) => o.kasgeld === 'ja') ? 'kasboek' : 'verklaring_boekhouder',
      d.ondernemingen?.some((o) => o.kasgeld === 'ja') ? 'Kasboek laatste volledige boekjaar' : 'Verklaring vaste boekhouder/accountant over kasgeld',
      'SBI-code begint met 45 (autobranche)'));
    return lijst;
  }

  const familie = ctx.familie || (ctx.kader === 'ABN' ? 'ABN' : 'NHG');
  const k = ctx.kaderCfg || {};
  const dv = k.definitiefVerplichtVanaf ? `${String(k.definitiefVerplichtVanaf.d).padStart(2, '0')}-${String(k.definitiefVerplichtVanaf.m).padStart(2, '0')}` : '01-05';
  if (familie === 'NHG') {
    lijst.push(item('kvk', 'Uittreksel KvK', 'Bij KvK-plichtige ondernemers', { geldigheid: 'Niet ouder dan 3 maanden' }));
    lijst.push(item('ib_aangifte', `IB-aangiftes laatste drie jaar (${jaren3})`, `Laatste jaar vanaf ${dv}; de aangifte moet zijn ingediend`, { aantal: 3, jaren: T }));
    lijst.push(item('jaarrekening', `Jaarrekeningen (${jaren3})`, `Laatste jaar vanaf ${dv}`, { aantal: 3, jaren: T }));
    if (ctx.starter) lijst.push(item('prognose', k.id === 'KNAB' || k.id === 'OPT' ? 'Prognose volgens NBA-standaard 3400 (lopend en komend jaar)' : 'Prognose met gerealiseerde cijfers lopend jaar en onderbouwing', 'Bij starters (12 tot 36 maanden); opgesteld door de vaste accountant of boekhouder'));
    if (k.beletRegel && ctx.belet) lijst.push(item('verklaring_boekhouder', 'Verklaring boekhouder over de oorzaak van het belet en tussentijdse cijfers ná het belet (min. 6 maanden)', 'Bij een beletperiode'));
    if (k.incidentRegel && ctx.belet) lijst.push(item('tussentijds', 'Tussentijdse cijfers die het herstel na het incident aantonen (opgesteld door de vaste accountant)', 'Bij een incidenteel jaar (§3.8)'));
    lijst.push(item('ib_aanslag', 'IB-aanslagen: de laatste twee definitieve', 'Altijd', { aantal: 2 }));
    lijst.push(item('vgi', 'Verklaring geregistreerd inkomen (oudste twee jaren)', 'Digitaal, onder de oorspronkelijke bestandsnaam', { aantal: 2 }));
    lijst.push(item('uwv', 'UWV verzekeringsbericht', 'In alle situaties'));
    if (ctx.kwartaaltermijn) {
      const { jaar, kwartaal, vanaf } = ctx.kwartaaltermijn;
      const toelichting = kwartaal === 4 ? ', of de definitieve jaarrekening als die al beschikbaar is' : k.tussentijdsPerKwartaal ? ', met positief resultaat' : '';
      lijst.push(item('tussentijds', `Winst- en verliesrekening ${jaar} t/m Q${kwartaal}`, `Vanaf ${vanaf}${toelichting}`, { jaren: [jaar] }));
      lijst.push(item('ob_aangifte', `Aangiften omzetbelasting ${jaar} t/m Q${kwartaal}`,
        `Vanaf ${vanaf}; controleer of alle verstreken aangiftetijdvakken zijn aangeleverd`, { jaren: [jaar] }));
    } else if (C) {
      lijst.push(item('tussentijds', `Winst- en verliesrekening controlejaar ${C}`, 'Bij gebruik van een controlejaar', { jaren: [C] }));
      lijst.push(item('ob_aangifte', `Aangiften omzetbelasting controlejaar ${C}`, 'Over de gebruikte controleperiode', { jaren: [C] }));
    }
    if (ctx.vervanging) lijst.push(item('tussentijds', 'Tussentijdse balans (geen kolommenbalans) en W&V', 'Bij vervangen oudste jaar door lopend jaar (vanaf 01-04, hele maanden)'));
    if (d.loondienst?.meenemen || num(d.loondienst?.loonJaar) > 0) {
      lijst.push(item('werkgeversverklaring', 'Werkgeversverklaring', 'Bij meenemen loondienstinkomen', { geldigheid: 'Niet ouder dan 3 maanden' }));
      lijst.push(item('loonstrook', 'Recente loonstrook', 'Bij meenemen loondienstinkomen', { geldigheid: 'Niet ouder dan 3 maanden' }));
    }
    if (heeftVPB) {
      lijst.push(item('loonstrook', 'Recente loonstrook DGA', 'Bij directeur-grootaandeelhouder'));
      lijst.push(item('loonstrook_dec', 'Loonstrook december laatste boekjaar', 'Bij directeur-grootaandeelhouder'));
    }
    if (ctx.meerdereBV || ctx.deelnemingen) lijst.push(item('organogram', 'Organogram met belangen per vennootschap', 'Bij meerdere BV\'s of deelnemingen'));
    if (ctx.stilleReserves) lijst.push(item('woz', 'WOZ zakelijk pand of taxatierapport', 'Bij correctie stille reserve', { geldigheid: 'Meest recente / taxatie niet ouder dan 6 maanden' }));
    if (box3Stuk) lijst.push(box3Stuk);
    if (ctx.leningDirectie) lijst.push(item('leningovereenkomst', 'Overeenkomst lening u/g aan de DGA (hoofdsom, rente, aflossing, zekerheid)', 'Bij een vordering op de DGA'));
    if (ctx.dividendbeleid) lijst.push(item('dividendbeleid', 'Dividendbeleid of aandeelhoudersbesluit', 'Bij box 2 inkomen uit een structuur met minderheidsbelangen'));
  } else {
    lijst.push(item('kvk', 'Uittreksel KvK (B143)', 'Altijd', { geldigheid: 'Niet ouder dan 6 maanden op datum bindend aanbod' }));
    lijst.push(item('ib_aangifte', `Aangiftes IB (B02) ${jaren3}`, 'De aangifte is verzonden aan de Belastingdienst', { aantal: 3, jaren: T }));
    lijst.push(item('jaarrekening', `Jaarcijfers (B72) ${jaren3}`, 'Vanaf 1 juli de afgelopen drie boekjaren; balans, W&V en toelichting', { aantal: 3, jaren: T }));
    if (ctx.kwartaaltermijn) {
      const { jaar, kwartaal, vanaf } = ctx.kwartaaltermijn;
      lijst.push(item('tussentijds', `Tussentijdse cijfers ${jaar} t/m Q${kwartaal} (B76)`, `Vanaf ${vanaf}; PDF van de (kolommen)balans en W&V uit het accountantspakket`, { jaren: [jaar] }));
    } else if (C) {
      lijst.push(item('tussentijds', 'Tussentijdse cijfers (B76)', 'Bij gebruik van een controlejaar; PDF uit het accountantspakket', { jaren: [C] }));
    }
    if (ctx.starter) lijst.push(item('prognose', 'Prognose jaarcijfers (B112)', 'Bij starters; opgesteld door RA/AA, met naam opsteller'));
    if (ctx.accountantsverklaring) lijst.push(item('jaarrekening', 'Accountantsverklaring bij de jaarcijfers', 'Middelgrote/grote onderneming, 3 of meer BV\'s / fiscale eenheid, of inbreng in een BV'));
    if (ctx.beroepsregister) lijst.push(item('beroepsregister', 'Uittreksel BIG-, NBA-, NOvA- of KNB-register', 'Bij zorgverleners, accountants, advocaten en notarissen'));
    if (ctx.rc) lijst.push(item('rc_verklaring', 'Verklaring van accountant met uitstaand saldo en rente R/C directie', 'Bij een rekening-courant directie'));
    if (ctx.leningDirectie) lijst.push(item('leningovereenkomst', 'Overeenkomst lening directie (hoofdsom, rente, looptijd, termijn)', 'Bij een lening van de BV aan de DGA'));
    if (ctx.zk) lijst.push(item('kredietovereenkomst', 'Kredietovereenkomst zakelijk krediet en BKR-uitdraai', 'Bij een zakelijk krediet in BKR'));
    if (heeftVPB) lijst.push(item('organogram', 'Organogram met belangen per vennootschap', 'Bij een BV-structuur', { verplicht: !!(ctx.meerdereBV || ctx.deelnemingen) }));
    if (ctx.dividendbeleid) lijst.push(item('dividendbeleid', 'Dividendbeleid of aandeelhoudersbesluit (2 jaar)', 'Bij dividend uit een structuur met minderheidsbelangen of bij niet-uitgekeerd dividend'));
    if (heeftVPB && C) lijst.push(item('loonstrook', 'Recente salarisstrook DGA', 'Voor het DGA-inkomen over de periode van de tussentijdse cijfers'));
  }

  if (heeftSamenwerking) lijst.push(item('samenwerking', 'VOF-/maatschapsovereenkomst (winstverdeling)', 'Bij een vof, maatschap of cv'));
  if (sbi45) {
    const kas = (d.ondernemingen || []).some((o) => o.kasgeld === 'ja');
    lijst.push(item(kas ? 'kasboek' : 'verklaring_boekhouder',
      kas ? 'Kasboek laatste volledige boekjaar' : 'Verklaring vaste boekhouder/accountant over kasgeld',
      'SBI-code begint met 45 (handel/reparatie auto\'s)'));
  }
  return lijst;
}

function num(v) {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
}


// ---------------------------------------------------------------------------
// Documentcontrole per stuk
// De lijst van het toetskader wordt per sectie (Algemeen / Privé en elke onderneming) uitgeschreven in regels:
// per jaar, per kwartaal of per stuk. Elke regel heeft een vaste sleutel. Een geüpload bestand hangt aan een
// regel (doc.regel); de beoordeling door de acceptant staat in dossier.documentcontrole[sleutel] en eigen
// regels (Overig en optionele stukken) in dossier.documentregels.
// ---------------------------------------------------------------------------

/** Bestandssoorten die bij een stuk kunnen worden geüpload (keuzevenster en slepen). */
export const DOC_ACCEPT = '.pdf,image/*,.xlsx,.xls,.csv,.docx,.doc,.txt';
export const DOC_MAX_BYTES = 15 * 1024 * 1024;
const DOC_EXTENSIE = /\.(pdf|png|jpe?g|gif|webp|heic|heif|tiff?|bmp|xlsx|xls|csv|docx|doc|txt)$/i;

/** Foutmelding als een bestand niet bij een stuk kan worden geüpload, anders een lege tekst. */
export function documentBestandFout(bestand) {
  if (!bestand) return 'Kies eerst een bestand.';
  const naam = bestand.name || 'Het bestand';
  if (!DOC_EXTENSIE.test(bestand.name || '') && !String(bestand.type || '').startsWith('image/')) {
    return `${naam}: kies een pdf, afbeelding, Excel-, Word-, csv- of tekstbestand.`;
  }
  if (num(bestand.size) > DOC_MAX_BYTES) return `${naam} is groter dan 15 MB.`;
  return '';
}

/** Stukken van de aanvrager zelf: die staan onder Algemeen / Privé. De overige stukken horen bij een onderneming. */
const PRIVE = new Set(['ikv', 'beoordelingsverklaring', 'ib_aangifte', 'ib_aanslag', 'vgi', 'uwv', 'werkgeversverklaring',
  'loonstrook', 'loonstrook_dec', 'box3', 'bankafschrift', 'dividendbewijs', 'organogram', 'beroepsregister']);

/** Stukken die per jaar worden gevraagd, met de naam van de regel. */
const PER_JAAR = {
  ib_aangifte: (y) => `Aangifte inkomstenbelasting ${y} (definitief)`,
  ib_aanslag: (y) => `Definitieve aanslag inkomstenbelasting ${y}`,
  vgi: (y) => `Verklaring geregistreerd inkomen ${y}`,
  jaarrekening: (y) => `Jaarrekening ${y} (definitief)`,
  geconsolideerde_jaarrekening: (y) => `Geconsolideerde jaarrekening ${y}`,
};

/** Volgorde van de stukken binnen een sectie; stukken van dezelfde soort houden de volgorde van de lijst. */
const VOLGORDE = ['ib_aangifte', 'ib_aanslag', 'vgi', 'loonstrook', 'loonstrook_dec', 'werkgeversverklaring', 'uwv', 'box3',
  'dividendbewijs', 'bankafschrift', 'beroepsregister', 'organogram', 'ikv', 'beoordelingsverklaring',
  'jaarrekening', 'geconsolideerde_jaarrekening', 'tussentijds', 'ob_aangifte', 'prognose', 'kredietovereenkomst', 'rc_verklaring',
  'leningovereenkomst', 'dividendbeleid', 'aandeelhouderschap', 'samenwerking', 'grootboek', 'kasboek', 'verklaring_boekhouder', 'woz', 'kvk'];
const plaats = (cat) => {
  const i = VOLGORDE.indexOf(cat);
  return i === -1 ? VOLGORDE.length : i;
};

/** Optionele stukken die onder het plusje van een sectie kunnen worden toegevoegd. */
export const OPTIONEEL_PRIVE = [
  ['loonstrook', 'Salarisstrook'], ['werkgeversverklaring', 'Werkgeversverklaring'], ['uwv', 'UWV verzekeringsbericht'],
  ['vgi', 'Verklaring geregistreerd inkomen'], ['ib_aangifte', 'Aangifte inkomstenbelasting'],
  ['ib_aanslag', 'Definitieve aanslag inkomstenbelasting'], ['box3', 'Bankafschrift box 3 vermogen'],
  ['dividendbewijs', 'Bewijs van ontvangen bruto dividend'], ['bankafschrift', 'Bankafschrift met bijschrijvingen'],
  ['ikv', 'Inkomensverklaring ondernemer of beoordeling geldverstrekker'], ['organogram', 'Organogram'],
  ['beroepsregister', 'Uittreksel beroepsregister (BIG, NBA, NOvA of KNB)'],
];
export const OPTIONEEL_ONDERNEMING = [
  ['prognose', 'Prognose (RA/AA)'], ['tussentijds', 'Tussentijdse cijfers'], ['ob_aangifte', 'Aangifte omzetbelasting'],
  ['jaarrekening', 'Jaarrekening (ander jaar)'], ['geconsolideerde_jaarrekening', 'Geconsolideerde jaarrekening'],
  ['kvk', 'Uittreksel KvK'], ['kredietovereenkomst', 'Zakelijke kredietovereenkomst en BKR-uitdraai'],
  ['rc_verklaring', 'Verklaring saldo en rente rekening-courant directie'], ['leningovereenkomst', 'Overeenkomst lening directie'],
  ['grootboek', 'Grootboek- of saldibalans'], ['dividendbeleid', 'Dividendbeleid of aandeelhoudersbesluit'],
  ['aandeelhouderschap', 'Bewijs van aandeelhouderschap'], ['samenwerking', 'VOF- of maatschapsovereenkomst'],
  ['kasboek', 'Kasboek'], ['verklaring_boekhouder', 'Verklaring boekhouder of accountant'],
  ['woz', 'WOZ-beschikking of taxatierapport'],
];

const pad2 = (n) => String(n).padStart(2, '0');
const dagMaand = (iso) => String(iso).slice(5, 10).split('-').reverse().join('-');
const jaarVan = (iso) => {
  const y = Number(String(iso || '').slice(0, 4));
  return Number.isInteger(y) && y > 1900 ? y : null;
};
const slug = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);

function kwartaalEinde(jaar, kwartaal) {
  const m = kwartaal * 3;
  return `${jaar}-${pad2(m)}-${pad2(new Date(Date.UTC(jaar, m, 0)).getUTCDate())}`;
}

const startVan = (o) => o?.startdatum || o?.startActiviteiten || '';

/** Heeft de onderneming dochters in het dossier (een holding)? */
function heeftDochters(o, onds) {
  return onds.some((x) => x.parentId === o.id || (x.extraParents || []).some((p) => (p?.id ?? p) === o.id));
}

/** Laatste jaar waarin een onderneming cijfers heeft (voor een onderneming die niet meer actief is). */
function laatsteJaarMetCijfers(o) {
  const jaren = Object.entries(o.jaren || {})
    .filter(([, j]) => j && typeof j === 'object' && Object.keys(j).some((k) => k !== 'status'))
    .map(([y]) => Number(y)).filter(Number.isInteger);
  return jaren.length ? Math.max(...jaren) : null;
}

/** Bestond de onderneming in boekjaar y? (niet voor de start en niet na het laatste jaar van een gestopte onderneming) */
function bestaatInJaar(o, y) {
  const start = jaarVan(startVan(o));
  if (start && y < start) return false;
  if (o.actief === false) {
    const laatste = laatsteJaarMetCijfers(o);
    if (laatste && y > laatste) return false;
  }
  return true;
}

/** Het hoofdbedrijf voor stukken die niet per onderneming worden gevraagd: de eerste meegenomen onderneming bovenin de structuur. */
function hoofdOnderneming(onds, r) {
  const mee = new Set((r?.ondernemingen || []).filter((a) => a.meenemen !== false && !a.isDeelneming).map((a) => a.id));
  return onds.find((o) => mee.has(o.id)) || onds.find((o) => !o.parentId && o.meenemen !== false) || onds[0] || null;
}

/** Sectie(s) waarin een stuk van de lijst thuishoort. */
function doelSecties(item, ctx) {
  const { prive, perOnd, hoofd } = ctx;
  if (PRIVE.has(item.categorie) || !perOnd.length) return [prive];
  const filter = (f) => {
    const s = perOnd.filter(f);
    return s.length ? s : [hoofd];
  };
  switch (item.categorie) {
    case 'jaarrekening':
    case 'kvk':
      return perOnd;
    case 'tussentijds':
    case 'ob_aangifte':
      return filter((s) => s.ond.actief !== false);
    case 'samenwerking':
      return filter((s) => ['VOF', 'MTS', 'CV'].includes(s.ond.rechtsvorm));
    case 'kasboek':
    case 'verklaring_boekhouder':
      return /sbi|auto/i.test(item.wanneer || '') ? filter((s) => String(s.ond.sbi || '').startsWith('45')) : [hoofd];
    case 'woz':
      return filter((s) => Object.values(s.ond.jaren || {}).some((j) => num(j?.div?.stilleReserves) > 0));
    case 'geconsolideerde_jaarrekening': {
      const moeders = new Set(perOnd.filter((s) => s.ond.geconsolideerd && s.ond.parentId).map((s) => s.ond.parentId));
      return filter((s) => moeders.has(s.ond.id));
    }
    default:
      return [hoofd];
  }
}

/** De regels van één stuk van de lijst binnen een sectie. */
function rijenVoor(item, s, ctx) {
  const cat = item.categorie;
  const o = s.ond || null;
  const verplicht = item.verplicht !== false && (!o || o.meenemen !== false);
  const hint = [item.wanneer, item.geldigheid].filter(Boolean).join(' · ');
  const basis = { categorie: cat, hint, geldigheid: item.geldigheid || '', bron: item.naam, verplicht };

  // Per jaar, het meest recente jaar bovenaan. Een stuk voor 'de oudste jaren' vraagt de oudste jaren.
  const eigenJaren = (item.jaren || []).filter(Boolean).map(Number);
  if (PER_JAAR[cat] && (eigenJaren.length || ((item.aantal || 1) > 1 && ctx.T.length))) {
    const eigen = eigenJaren;
    const jaren = [...new Set(eigen.length ? eigen : ctx.T)].sort((a, b) => a - b);
    const aantal = eigen.length ? jaren.length : Math.min(item.aantal || 1, jaren.length);
    const nodig = new Set(/oudste/i.test(item.naam || '') ? jaren.slice(0, aantal) : jaren.slice(-aantal));
    return jaren.filter((y) => !o || bestaatInJaar(o, y)).reverse().map((y, i) => ({
      ...basis, sleutel: `${s.id}:${cat}:${y}`, jaar: y, label: PER_JAAR[cat](y), verplicht: verplicht && nodig.has(y), toonHint: i === 0,
    }));
  }

  // Tussentijdse cijfers: de periode die op de berekeningsdatum vereist is, anders de periode van het controlejaar.
  if (cat === 'tussentijds' && item === ctx.hoofdTussentijds) {
    const t = ctx.vereisten?.tussentijds;
    const a = o ? ctx.analyses.get(o.id) : null;
    const jaar = t?.jaar ?? (Number(item.jaren?.[0]) || ctx.C || (ctx.T3 ? ctx.T3 + 1 : null));
    const tot = t?.tot || (ctx.C && jaar === ctx.C ? a?.jaren?.[ctx.C]?.tot : '') || '';
    if (!jaar) return [{ ...basis, sleutel: `${s.id}:tussentijds`, label: item.naam }];
    if (o && tot && startVan(o) && startVan(o) > tot) return [];
    return [{ ...basis, sleutel: `${s.id}:tussentijds:${tot || jaar}`, jaar, tot,
      label: `Tussentijdse cijfers ${jaar}${tot ? ` t/m ${dagMaand(tot)}` : ''}` }];
  }

  // Aangiften omzetbelasting per kwartaal. Een holding doet die alleen als zij zelf btw-plichtig is.
  if (cat === 'ob_aangifte') {
    const uitNaam = /Q([1-4])/.exec(item.naam || '');
    // Zonder datumvereiste: de verstreken kwartalen uit de naam van het stuk of uit de periode van het controlejaar.
    const ctot = ctx.C && o ? ctx.analyses.get(o.id)?.jaren?.[ctx.C]?.tot || '' : '';
    const kwartalen = ctx.vereisten?.omzetbelasting?.length ? ctx.vereisten.omzetbelasting
      : uitNaam && item.jaren?.[0] ? Array.from({ length: Number(uitNaam[1]) }, (_, i) => ({ jaar: Number(item.jaren[0]), kwartaal: i + 1 }))
        : jaarVan(ctot) === ctx.C ? Array.from({ length: Math.floor(Number(String(ctot).slice(5, 7)) / 3) }, (_, i) => ({ jaar: ctx.C, kwartaal: i + 1 })) : [];
    if (!kwartalen.length) return [{ ...basis, sleutel: `${s.id}:ob_aangifte`, label: item.naam }];
    const holding = !!o && heeftDochters(o, ctx.onds);
    return kwartalen.filter(({ jaar, kwartaal }) => !o || !startVan(o) || startVan(o) <= kwartaalEinde(jaar, kwartaal))
      .map(({ jaar, kwartaal }, i) => ({
        ...basis, sleutel: `${s.id}:ob_aangifte:${jaar}-Q${kwartaal}`, jaar, kwartaal, label: `Aangifte omzetbelasting Q${kwartaal} ${jaar}`,
        verplicht: verplicht && !holding, hint: holding ? 'Bij een holding alleen als die zelf aangifte omzetbelasting doet.' : hint, toonHint: i === 0,
      }));
  }

  return [{ ...basis, sleutel: `${s.id}:${cat}`, label: item.naam, enkel: true }];
}

/** Regel toevoegen; dezelfde regel uit twee stukken van de lijst wordt samengevoegd. */
function voegRijToe(s, rij, gezien) {
  let sleutel = rij.sleutel;
  const bestaand = gezien.get(sleutel);
  if (bestaand) {
    if (!rij.enkel || bestaand.bron === rij.bron) {
      bestaand.verplicht = bestaand.verplicht || rij.verplicht;
      return;
    }
    sleutel = `${rij.sleutel}~${slug(rij.bron)}`;
    if (gezien.has(sleutel)) {
      gezien.get(sleutel).verplicht ||= rij.verplicht;
      return;
    }
  }
  const nieuw = { ...rij, sleutel, sectie: s.id, ondId: s.ondId };
  gezien.set(sleutel, nieuw);
  s.rijen.push(nieuw);
}

/**
 * De stukken per sectie: Algemeen / Privé en daarna elke onderneming in de volgorde van het dossier.
 * @param {object} d dossier
 * @param {object} r uitkomst van bereken(d) (T, C, vereisten, documenten en ondernemingen)
 * @returns {Array<{id:string, titel:string, ondId:string, meta:string, hoofd?:boolean, rijen:object[], optioneel:object[]}>}
 */
export function documentSecties(d, r) {
  const onds = d?.ondernemingen || [];
  const T = (r?.T || []).filter(Boolean).map(Number);
  const prive = { id: 'prive', titel: 'Algemeen / Privé', ondId: '', meta: '', rijen: [], optioneel: [] };
  const perOnd = onds.map((o, i) => ({
    id: `ond:${o.id}`, titel: `Onderneming ${i + 1}: ${o.naam || '(naamloos)'}`, ondId: o.id, ond: o, rijen: [], optioneel: [],
    meta: [o.rechtsvorm, o.meenemen === false ? 'telt niet mee in de berekening' : '', o.actief === false ? 'niet meer actief' : ''].filter(Boolean).join(' · '),
  }));
  const hoofdOnd = hoofdOnderneming(onds, r);
  const hoofd = perOnd.find((s) => s.ondId === hoofdOnd?.id) || perOnd[0] || prive;
  if (hoofd !== prive) hoofd.hoofd = true;
  const documenten = r?.documenten || [];
  const ctx = {
    T, T3: r?.T3, C: r?.C, vereisten: r?.vereisten, onds, prive, perOnd, hoofd,
    analyses: new Map((r?.ondernemingen || []).map((a) => [a.id, a])),
    hoofdTussentijds: documenten.find((x) => x.categorie === 'tussentijds' && x.verplicht !== false
      && !/belet|incident|herstel|vervang/i.test(`${x.naam} ${x.wanneer}`)),
  };
  const kaderNaam = r?.kaderCfg?.kort || r?.kaderNaam || '';
  const gezien = new Map();
  for (const item of documenten) {
    const doelen = doelSecties(item, ctx);
    if (item.verplicht === false) {
      for (const s of doelen) s.optioneel.push({ categorie: item.categorie, naam: item.naam, bron: kaderNaam, hint: item.wanneer || '' });
      continue;
    }
    for (const s of doelen) for (const rij of rijenVoor(item, s, ctx)) voegRijToe(s, rij, gezien);
  }
  // Vaste regels op soort; eigen regels komen daarna in de volgorde waarin ze zijn toegevoegd.
  for (const s of [prive, ...perOnd]) s.rijen = s.rijen.map((x, i) => [x, i]).sort((a, b) => plaats(a[0].categorie) - plaats(b[0].categorie) || a[1] - b[1]).map(([x]) => x);
  for (const regel of d?.documentregels || []) {
    const s = regel?.sectie === 'prive' ? prive : perOnd.find((x) => x.id === regel?.sectie);
    if (!s || !regel.id) continue;
    s.rijen.push({ sleutel: `regel:${regel.id}`, sectie: s.id, ondId: s.ondId, categorie: regel.categorie || 'overig',
      label: regel.naam || '', hint: '', geldigheid: '', handmatig: true, regelId: regel.id, verplicht: regel.verplicht !== false });
  }
  for (const s of [prive, ...perOnd]) {
    const namen = new Set();
    s.optioneel = [...s.optioneel, ...(s === prive ? OPTIONEEL_PRIVE : OPTIONEEL_ONDERNEMING).map(([categorie, naam]) => ({ categorie, naam }))]
      .filter((x) => !namen.has(x.naam.toLowerCase()) && namen.add(x.naam.toLowerCase()));
    delete s.ond;
  }
  return [prive, ...perOnd];
}

/**
 * Geüploade bestanden koppelen aan de regels. Een bestand met een regel hangt aan die regel; een ouder bestand
 * zonder regel gaat op categorie, jaar en onderneming naar de eerste passende regel. Wat nergens past, komt in de
 * sectie onder 'Niet ingedeelde documenten'.
 */
export function koppelDocumenten(secties, docs = []) {
  const perRegel = new Map();
  const losse = new Map(secties.map((s) => [s.id, []]));
  const rijen = secties.flatMap((s) => s.rijen);
  const index = new Set(rijen.map((x) => x.sleutel));
  const hoofd = secties.find((s) => s.hoofd) || secties.find((s) => s.ondId) || secties[0];
  const sectieVan = (doc) => {
    if (PRIVE.has(doc.categorie)) return 'prive';
    if (doc.ondId) return `ond:${doc.ondId}`;
    return hoofd?.id || 'prive';
  };
  // Bewaar stukken van een verdwenen onderneming bij de niet-ingedeelde dossierstukken.
  const nietIngedeeld = (sid, doc) => (losse.get(sid) || losse.get('prive'))?.push(doc);
  const voeg = (sleutel, doc) => {
    if (!perRegel.has(sleutel)) perRegel.set(sleutel, []);
    perRegel.get(sleutel).push(doc);
  };
  const ouder = [];
  for (const doc of docs) {
    if (doc.regel && index.has(doc.regel)) voeg(doc.regel, doc);
    else if (doc.regel) nietIngedeeld(sectieVan(doc), doc);
    else ouder.push(doc);
  }
  for (const doc of ouder.sort((a, b) => String(a.aangemaakt || '').localeCompare(String(b.aangemaakt || '')))) {
    const sid = sectieVan(doc);
    const kandidaten = rijen.filter((x) => x.sectie === sid && !x.handmatig && x.categorie === doc.categorie
      && (!doc.jaar || !x.jaar || String(x.jaar) === String(doc.jaar)));
    const doel = kandidaten.find((x) => !perRegel.has(x.sleutel)) || kandidaten[0];
    if (doel) voeg(doel.sleutel, doc);
    else nietIngedeeld(sid, doc);
  }
  return { perRegel, losse };
}

/**
 * Status van één regel. Afgekeurde bestanden blijven bewaard als eerder aangeleverd; de regel gaat dan weer open.
 * @returns {{benodigd:boolean, status:'ontbreekt'|'opnieuw'|'te_beoordelen'|'akkoord'|'niet_benodigd', huidige:object[], eerdere:object[]}}
 */
export function rijStatus(rij, bestanden = [], controle = null) {
  const afgekeurd = new Set(controle?.afgekeurd || []);
  const opDatum = (a, b) => String(a.aangemaakt || '').localeCompare(String(b.aangemaakt || ''));
  const huidige = bestanden.filter((b) => !afgekeurd.has(b.id)).sort(opDatum);
  const eerdere = bestanden.filter((b) => afgekeurd.has(b.id)).sort(opDatum);
  const benodigd = typeof controle?.benodigd === 'boolean' ? controle.benodigd : !!rij.verplicht;
  const goedgekeurd = new Set(controle?.status === 'akkoord' ? controle.docIds || [] : []);
  let status;
  if (huidige.length) status = huidige.every((b) => goedgekeurd.has(b.id)) ? 'akkoord' : 'te_beoordelen';
  else if (!benodigd) status = 'niet_benodigd';
  else if (controle?.status === 'niet_akkoord') status = 'opnieuw';
  else status = 'ontbreekt';
  return { benodigd, status, huidige, eerdere };
}

/**
 * Het documentenoverzicht van een dossier: de secties met per regel de status, de tellingen en de lijsten
 * van ontbrekende en te beoordelen stukken.
 * @param {object} d dossier
 * @param {object|null} r uitkomst van bereken(d); mag ontbreken als secties al zijn bepaald
 * @param {object[]} docs geüploade documenten van het dossier (inclusief nog niet opgeslagen uploads)
 * @param {{secties?:object[]}} [opties] vooraf bepaalde secties (bijvoorbeeld uit een cache)
 */
export function documentOverzicht(d, r, docs = [], { secties } = {}) {
  const basis = secties || documentSecties(d, r);
  const { perRegel, losse } = koppelDocumenten(basis, docs);
  const controle = d?.documentcontrole || {};
  const telling = { regels: 0, benodigd: 0, ontbreekt: 0, opnieuw: 0, teBeoordelen: 0, akkoord: 0, nietBenodigd: 0 };
  const uit = basis.map((s) => ({
    ...s,
    losse: losse.get(s.id) || [],
    rijen: s.rijen.map((rij) => {
      const c = controle[rij.sleutel] || null;
      const st = rijStatus(rij, perRegel.get(rij.sleutel) || [], c);
      telling.regels += 1;
      if (st.benodigd) telling.benodigd += 1;
      if (st.status === 'ontbreekt' || st.status === 'opnieuw') telling.ontbreekt += 1;
      if (st.status === 'opnieuw') telling.opnieuw += 1;
      if (st.status === 'te_beoordelen') telling.teBeoordelen += 1;
      if (st.status === 'akkoord') telling.akkoord += 1;
      if (st.status === 'niet_benodigd') telling.nietBenodigd += 1;
      return { ...rij, ...st, controle: c, sectieTitel: s.titel };
    }),
  }));
  const rijen = uit.flatMap((s) => s.rijen);
  return {
    secties: uit, telling, rijen,
    ontbrekend: rijen.filter((x) => x.status === 'ontbreekt' || x.status === 'opnieuw'),
    teBeoordelen: rijen.filter((x) => x.status === 'te_beoordelen'),
  };
}

const TUSSENVOEGSELS = new Set(['van', 'de', 'der', 'den', 'het', 'ten', 'ter', 'te', 't', 'in', 'op', 'la', 'le', 'du', 'da', 'von', 'vom']);

/** Initialen van een naam, met tussenvoegsels in kleine letters: 'A. de Groot' wordt 'AdG'. */
export function initialen(naam) {
  const delen = String(naam || '').split('@')[0].replace(/[._]+/g, ' ').trim().split(/[\s-]+/)
    .map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean);
  if (!delen.length) return '';
  if (delen.length === 1) return delen[0].slice(0, 2).toUpperCase();
  return delen.map((w) => (TUSSENVOEGSELS.has(w.toLowerCase()) ? w[0].toLowerCase() : w[0].toUpperCase())).join('');
}

/**
 * Een beoordeling door de acceptant vastleggen in dossier.documentcontrole.
 * @param {object} d dossier (wordt aangepast)
 * @param {object} rij regel uit documentOverzicht (met benodigd, verplicht, status en huidige bestanden)
 * @param {'benodigd'|'akkoord'|'akkoord_intrekken'|'niet_akkoord'|'niet_akkoord_intrekken'} actie
 * @param {{naam?:string, datum?:string, toelichting?:string}} [opties]
 * @returns {{fout?:string, tekst?:string}}
 */
export function pasDocumentcontroleToe(d, rij, actie, { naam = '', datum = '', toelichting = '' } = {}) {
  const alle = d.documentcontrole || {};
  const c = { ...(alle[rij.sleutel] || {}) };
  const wie = { door: naam, initialen: initialen(naam), datum };
  const ids = (rij.huidige || []).map((b) => b.id);
  const label = rij.label || 'Overig document';
  const uitleg = String(toelichting || '').trim();
  const wis = (...keys) => keys.forEach((k) => delete c[k]);
  let tekst;
  let extra = {};
  if (actie === 'benodigd') {
    const nieuw = !rij.benodigd;
    if (nieuw === !!rij.verplicht) delete c.benodigd;
    else c.benodigd = nieuw;
    extra = { waarde: nieuw };
    tekst = `${label}: ${nieuw ? 'benodigd' : 'niet benodigd'}`;
  } else if (actie === 'akkoord') {
    if (!ids.length) return { fout: 'Upload eerst een document voordat je akkoord geeft.' };
    wis('toelichting');
    Object.assign(c, { status: 'akkoord', docIds: ids, ...wie });
    extra = { docIds: ids };
    tekst = `${label}: akkoord`;
  } else if (actie === 'niet_akkoord') {
    if (!uitleg) return { fout: 'Vul een toelichting in bij niet akkoord.' };
    if (!ids.length) return { fout: 'Er is geen document om af te keuren.' };
    Object.assign(c, { status: 'niet_akkoord', docIds: ids, afgekeurd: [...new Set([...(c.afgekeurd || []), ...ids])], toelichting: uitleg, ...wie });
    extra = { docIds: ids, toelichting: uitleg };
    tekst = `${label}: niet akkoord (${uitleg})`;
  } else if (actie === 'akkoord_intrekken') {
    if (c.status !== 'akkoord') return { fout: 'Dit stuk is niet akkoord gegeven.' };
    wis('status', 'docIds', 'door', 'initialen', 'datum');
    tekst = `${label}: akkoord ingetrokken`;
  } else if (actie === 'niet_akkoord_intrekken') {
    if (c.status !== 'niet_akkoord') return { fout: 'Dit stuk is niet afgekeurd.' };
    const terug = new Set(c.docIds || []);
    c.afgekeurd = (c.afgekeurd || []).filter((id) => !terug.has(id));
    if (!c.afgekeurd.length) delete c.afgekeurd;
    wis('status', 'docIds', 'door', 'initialen', 'datum', 'toelichting');
    tekst = `${label}: niet akkoord ingetrokken`;
  } else {
    return { fout: 'Onbekende beoordeling.' };
  }
  c.historie = [{ actie, ...wie, ...extra }, ...(c.historie || [])].slice(0, 50);
  d.documentcontrole = { ...alle, [rij.sleutel]: c };
  return { tekst };
}

/** Tekst voor de mail aan de adviseur: per sectie de stukken die ontbreken of opnieuw moeten worden aangeleverd. */
export function ontbrekendeStukkenTekst(overzicht) {
  return overzicht.secties.map((s) => {
    const rijen = s.rijen.filter((x) => x.status === 'ontbreekt' || x.status === 'opnieuw');
    if (!rijen.length) return '';
    const regels = rijen.map((x) => {
      const extra = x.status === 'opnieuw' && x.controle?.toelichting ? `niet akkoord: ${x.controle.toelichting}`
        : x.geldigheid ? x.geldigheid.toLowerCase() : '';
      return `- ${x.label || 'Overig document'}${extra ? ` (${extra})` : ''}`;
    });
    return `${s.titel}:\n${regels.join('\n')}`;
  }).filter(Boolean).join('\n\n');
}
