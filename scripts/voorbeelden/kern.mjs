// Deterministisch rekenmodel voor de fictieve voorbeeldjaarrekeningen (bijzondere groepsvoorbeelden).
//
// Per onderneming en per periode bouwt het model een volledige winst-en-verliesrekening en balans die per constructie
// sluiten: de liquide middelen (of het rekening-courantkrediet) zijn de sluitpost. Het eigen vermogen rolt door
// (begin + resultaat - dividend + stortingen), vaste activa rollen door met investeringen en afschrijvingen, leningen met
// aflossingen (het deel binnen een jaar staat onder klAflossing). Intercompany-stromen (management fee, huur, leveringen,
// rente, dividend, kapitaalstorting en vpb binnen een fiscale eenheid) worden aan beide kanten geboekt; de saldi in
// rekening-courant zijn één getal per paar, dus altijd gespiegeld. Deelnemingen staan tegen nettovermogenswaarde.
//
// Alle bedragen zijn hele euro's. Balans- en V&W-sleutels zijn exact die van BALANS_RIJEN en VW_RIJEN in
// public/js/schema/fields.js; de totalen komen uit public/js/engine/financieel.js, dus dezelfde definities als ZIB.
import { balansTotalen, vwTotalen } from '../../public/js/engine/financieel.js';
import { BALANS_RIJEN, VW_RIJEN } from '../../public/js/schema/fields.js';

export const r0 = (x) => Math.round(x);
export const r100 = (x) => Math.round(x / 100) * 100;
export const r1000 = (x) => Math.round(x / 1000) * 1000;
const som = (lijst) => lijst.reduce((a, b) => a + (b || 0), 0);
const kloon = (x) => JSON.parse(JSON.stringify(x));

// ---------------------------------------------------------------------------
// Perioden
// ---------------------------------------------------------------------------
export function maandenTussen(van, tot) {
  const [y1, m1] = van.split('-').map(Number);
  const [y2, m2] = tot.split('-').map(Number);
  return (y2 - y1) * 12 + (m2 - m1) + 1;
}

/** Een verslagperiode. sleutel = het jaar waarin de periode eindigt (zo staat hij ook in ZIB onder jaren[sleutel]). */
export function periode(sleutel, van, tot, status = 'definitief') {
  return { sleutel, van, tot, maanden: maandenTussen(van, tot), status };
}
export const kalenderjaar = (y, status = 'definitief') => periode(y, `${y}-01-01`, `${y}-12-31`, status);
/** 2022 (vergelijkend jaar), 2023-2025 (toetsjaren) en 1 januari t/m 30 september 2026 (controlejaar, tussentijds). */
export const STANDAARD_PERIODEN = [2022, 2023, 2024, 2025].map((y) => kalenderjaar(y)).concat(periode(2026, '2026-01-01', '2026-09-30', 'tussentijds'));

// ---------------------------------------------------------------------------
// Belasting
// ---------------------------------------------------------------------------
/**
 * Vennootschapsbelasting over een belastbaar bedrag. NL: 19% tot € 200.000 en 25,8% daarboven (boekjaren vanaf 2023;
 * 2022: 15% tot € 395.000 en 25,8%; 2021: 15% tot € 245.000 en 25%). Het tarief volgt het kalenderjaar waarin het boekjaar
 * begint. De schijfgrens gaat naar tijdsgelang bij een (gebroken of tussentijdse) periode die korter is dan twaalf maanden.
 * BE: 20% over de eerste € 100.000 (kmo-tarief), daarna 25%. DK: 22%.
 */
export function vpbTarief(land, belastbaar, per) {
  if (belastbaar <= 0) return 0;
  const f = per.maanden / 12; // korter of langer boekjaar: schijfgrens naar evenredigheid
  const startJaar = Number(per.van.slice(0, 4));
  if (land === 'NL') {
    const t = startJaar <= 2021 ? { grens: 245000, laag: 0.15, hoog: 0.25 }
      : startJaar === 2022 ? { grens: 395000, laag: 0.15, hoog: 0.258 } : { grens: 200000, laag: 0.19, hoog: 0.258 };
    const g = t.grens * f;
    return r0(Math.min(belastbaar, g) * t.laag + Math.max(0, belastbaar - g) * t.hoog);
  }
  if (land === 'BE') {
    const g = 100000 * f;
    return r0(Math.min(belastbaar, g) * 0.20 + Math.max(0, belastbaar - g) * 0.25);
  }
  if (land === 'DK') return r0(belastbaar * 0.22);
  throw new Error(`Onbekend belastingland: ${land}`);
}

// ---------------------------------------------------------------------------
// Toestand (balans in modeltermen)
// ---------------------------------------------------------------------------
export const VASTE_KLASSEN = ['ivaGoodwillEV', 'ivaGoodwillNietEV', 'ivaOverig', 'mvaGebouwen', 'mvaMachines', 'mvaOverig'];
export const WK_ACTIVA = ['voorraden', 'onderhandenWerk', 'debiteuren', 'vordOB', 'vordOverig'];
export const WK_PASSIVA = ['klCrediteuren', 'klLoonheffing', 'klOB', 'klOverig'];
const VZ_KEYS = ['vzGarantie', 'vzStamrecht', 'vzODV', 'vzLatenteBelasting', 'vzOverig'];
const EV_KEYS = ['evKapitaal', 'evAgio', 'evWinstreserve', 'evFOR', 'evOverig'];

export function leegState() {
  return {
    vaste: Object.fromEntries(VASTE_KLASSEN.map((k) => [k, 0])),
    deelnemingen: {}, deelnemingVz: {}, vorderingen: {}, effecten: 0,
    wk: Object.fromEntries([...WK_ACTIVA, ...WK_PASSIVA].map((k) => [k, 0])),
    rcDGA: 0, ic: {}, leningen: {},
    vz: Object.fromEntries(VZ_KEYS.map((k) => [k, 0])),
    vpbSchuld: 0, dividendSchuld: 0,
    ev: Object.fromEntries(EV_KEYS.map((k) => [k, 0])),
    verlies: 0, liquide: 0, krediet: 0, gRekening: 0,
  };
}
const evTotaal = (s) => som(EV_KEYS.map((k) => s.ev[k]));
const netKas = (s) => s.liquide - s.krediet;

/** Vult een gedeeltelijke toestand aan tot een volledige. */
function vulState(deel = {}) {
  const s = leegState();
  for (const [k, v] of Object.entries(deel)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && s[k] && typeof s[k] === 'object') Object.assign(s[k], v);
    else s[k] = v;
  }
  return s;
}

// ---------------------------------------------------------------------------
// Model
// ---------------------------------------------------------------------------
/**
 * @param {object} cfg  { sleutel, ondernemingen: [...] (in rekenvolgorde: dochters vóór moeders), icLeningen, fiscaleEenheden }
 * Onderneming: { id, naam, rechtsvorm ('BV'|'EZ'), land ('NL'|'BE'|'DK'), perioden, opening | inbreng, aandeelhouders
 *   (lijst, of per sleutel met 'standaard'), leningen, vorderingen, afschrijving, voorzieningLast, vpbBetaaldPct,
 *   renteKrediet, renteTegoed, renteRcDGA, kredietLimiet, waardering ({ [dochter]: 'kostprijs' }), negatieveDeelneming
 *   ('nul'), jaren: { [sleutel]: invoer } }
 * Invoer per periode: { vw, vwDetail, icStromen ([{ soort: fee|huur|goederen, naar, bedrag, kostenpost }]; kostenpost bij de
 *   ontvanger, standaard salarisDGA (fee) of inkoopwaarde (goederen; bijv. uitbesteedWerk voor ingehuurd personeel)), investeringen,
 *   afschrijving, desinvesteringen, wk, voorzieningen, rcDGA, dividend, dividendOpen, storting, prive, effecten,
 *   verkoopDeelnemingen, nietAftrekbaar, vrijgesteld, ic ({ [ander]: eindsaldo }), bijtelling, fte }
 * icLeningen: [{ id, naam, van, naar, keyVan, keyNaar, rentePct, saldo, opnames, aflossingen, aflossingPerJaar }]
 */
export function maakModel(cfg) {
  const model = {
    sleutel: cfg.sleutel,
    ond: new Map(),
    volgorde: [],
    icLeningen: cfg.icLeningen || [],
    icLeningSaldo: {},
    fiscaleEenheden: cfg.fiscaleEenheden || [],
    meldingen: [],
  };
  for (const def of cfg.ondernemingen) {
    model.ond.set(def.id, { ...def, res: {}, state: null });
    model.volgorde.push(def.id);
  }
  return model;
}

/** Aandeelhouders van een onderneming in een periode: [{ id, naam, pct, dga, zeggenschap }]. */
export function houdersVan(c, k) {
  const a = c.aandeelhouders;
  if (!a) return [];
  if (Array.isArray(a)) return a;
  if (typeof a === 'function') return a(k);
  return a[k] || a.standaard || [];
}
const pctIn = (sub, houderId, k) => som(houdersVan(sub, k).filter((h) => h.id === houderId).map((h) => h.pct));

/** Behoren a en b in periode k tot dezelfde groep (meerderheid of zeggenschap, direct of via een gezamenlijke moeder)? */
export function isGroep(model, a, b, k) {
  const beheerst = (moeder, dochter) => {
    const d = model.ond.get(dochter);
    if (!d) return false;
    return houdersVan(d, k).some((h) => h.id === moeder && (h.pct > 50 || h.zeggenschap));
  };
  if (beheerst(a, b) || beheerst(b, a)) return true;
  for (const x of model.ond.keys()) if (beheerst(x, a) && beheerst(x, b)) return true;
  return false;
}

/** Verdeelt een bedrag naar percentages; afrondingsverschil bij de grootste. */
export function verdeel(totaal, pcts) {
  const ruw = pcts.map((p) => r0((totaal * p) / 100));
  const verschil = totaal - som(ruw);
  if (verschil && ruw.length) {
    const i = pcts.indexOf(Math.max(...pcts));
    ruw[i] += verschil;
  }
  return ruw;
}

const paar = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export function bereken(model) {
  const sleutels = [...new Set([...model.ond.values()].flatMap((c) => c.perioden.map((p) => p.sleutel)))].sort((a, b) => a - b);
  for (const k of sleutels) verwerkPeriode(model, k);
  return model;
}

// ---------------------------------------------------------------------------
// Fiscale eenheid voor de vennootschapsbelasting
// ---------------------------------------------------------------------------
// cfg.fiscaleEenheden = [{ id, moeder, leden: [dochters], vanaf: sleutel (optioneel), tot: sleutel (optioneel) }]
// De vpb wordt berekend over de som van de belastbare bedragen van moeder en leden (één schijfgrens, verliezen binnen de
// eenheid direct verrekend, voorwaartse verliesverrekening op het niveau van de eenheid). De vpb wordt verdeeld naar rato
// van het belastbare bedrag per vennootschap (een verlieslatend lid krijgt een negatieve vpb: het belastingvoordeel) en
// afgerekend via rekening-courant met de moeder. De moeder draagt de vpb af; alleen zij heeft een vpb-schuld.

/** De fiscale eenheden die in periode k gelden, met de leden die in die periode bestaan. */
function actieveFE(model, k) {
  return model.fiscaleEenheden
    .filter((fe) => (fe.vanaf ?? -Infinity) <= k && k <= (fe.tot ?? Infinity))
    .map((fe) => ({ ...fe, alle: [fe.moeder, ...fe.leden].filter((id) => model.ond.get(id)?.perioden.some((p) => p.sleutel === k)) }));
}

/** Verdeelt de vpb van elke fiscale eenheid over moeder en leden; gebruikt de belastbare bedragen uit de proefronde. */
function verdeelFE(model, k, fes, basis) {
  const uit = {};
  model.feState = model.feState || {};
  for (const fe of fes) {
    const st = model.feState[fe.id] || (model.feState[fe.id] = { verlies: fe.verlies || 0 });
    const moeder = model.ond.get(fe.moeder);
    const per = moeder.perioden.find((p) => p.sleutel === k);
    const b = Object.fromEntries(fe.alle.map((id) => [id, basis[id] || 0]));
    const totaal = som(Object.values(b));
    let belastbaar = totaal;
    let verrekend = 0;
    let nieuwVerlies = 0;
    if (belastbaar > 0 && st.verlies > 0) { verrekend = Math.min(belastbaar, st.verlies); belastbaar -= verrekend; st.verlies -= verrekend; }
    if (belastbaar < 0) { nieuwVerlies = -belastbaar; st.verlies += nieuwVerlies; belastbaar = 0; }
    const vpb = vpbTarief(moeder.land || 'NL', belastbaar, per);
    const ids = fe.alle;
    const deel = vpb && totaal > 0 ? Object.fromEntries(ids.map((id) => [id, r0((vpb * b[id]) / totaal)])) : Object.fromEntries(ids.map((id) => [id, 0]));
    deel[fe.moeder] += vpb - som(Object.values(deel)); // afrondingsverschil bij de moeder
    const samen = { fe: fe.id, moeder: fe.moeder, leden: ids, basis: b, totaal, verrekend, nieuwVerlies, belastbaar, vpb, verliesEind: st.verlies };
    for (const id of ids) uit[id] = { vpb: deel[id], basis: b[id], eenheid: samen };
  }
  return uit;
}

function verwerkPeriode(model, k) {
  const fes = actieveFE(model, k);
  if (!fes.length) return draaiPeriode(model, k, null);
  // Proefronde voor de belastbare bedragen; daarna alles terugzetten en definitief rekenen met de verdeelde vpb.
  const bewaar = {
    states: new Map([...model.ond].map(([id, c]) => [id, c.state])),
    saldo: { ...model.icLeningSaldo },
    meldingen: model.meldingen.length,
  };
  const basis = {};
  draaiPeriode(model, k, { proef: true, basis, leden: new Set(fes.flatMap((fe) => fe.alle)) });
  for (const [id, st] of bewaar.states) { const c = model.ond.get(id); c.state = st; delete c.res[k]; }
  model.icLeningSaldo = bewaar.saldo;
  model.meldingen.length = bewaar.meldingen;
  const verdeling = verdeelFE(model, k, fes, basis);
  draaiPeriode(model, k, { verdeling });
}

function draaiPeriode(model, k, fe) {
  const stromen = verzamelStromen(model, k);
  const icSaldi = verzamelIcSaldi(model, k);
  const icLen = verwerkIcLeningen(model, k, stromen);
  if (fe?.verdeling) {
    // Vpb binnen de fiscale eenheid: lid -> moeder (voor het overzicht en de rekening-courant).
    for (const [id, x] of Object.entries(fe.verdeling)) if (id !== x.eenheid.moeder && x.vpb) stromen.push({ soort: 'vpb', van: id, naar: x.eenheid.moeder, bedrag: x.vpb, fe: x.eenheid.fe });
  }
  model.stromen = model.stromen || {};
  model.stromen[k] = stromen;
  for (const id of model.volgorde) {
    const c = model.ond.get(id);
    const per = c.perioden.find((p) => p.sleutel === k);
    if (per) verwerkOnderneming(model, c, per, stromen, icSaldi, icLen, fe);
  }
}

/** Alle intercompany- en dividendstromen van een periode (invoer, dus vooraf bekend). */
function verzamelStromen(model, k) {
  const uit = [];
  for (const c of model.ond.values()) {
    if (!c.perioden.some((p) => p.sleutel === k)) continue;
    const d = c.jaren?.[k] || {};
    for (const s of d.icStromen || []) {
      if (!model.ond.has(s.naar)) throw new Error(`${c.id} ${k}: onbekende tegenpartij ${s.naar}`);
      uit.push({ ...s, van: c.id });
    }
    if (d.dividend) {
      const houders = houdersVan(c, k);
      if (Math.abs(som(houders.map((h) => h.pct)) - 100) > 1e-9) throw new Error(`${c.id} ${k}: aandeelhouders tellen niet op tot 100%`);
      verdeel(d.dividend, houders.map((h) => h.pct)).forEach((bedrag, i) => {
        const h = houders[i];
        if (model.ond.has(h.id)) uit.push({ soort: 'dividend', van: c.id, naar: h.id, bedrag });
        else uit.push({ soort: 'dividendExtern', van: c.id, naar: h.id || h.naam, naam: h.naam, dga: !!h.dga, bedrag });
      });
    }
    if (d.storting && model.ond.has(d.storting.door)) uit.push({ soort: 'storting', van: d.storting.door, naar: c.id, bedrag: d.storting.bedrag });
  }
  return uit;
}

/** Eindsaldi rekening-courant per paar: opgegeven bij één van beide ondernemingen (positief = vordering van die onderneming). */
function verzamelIcSaldi(model, k) {
  const uit = new Map();
  for (const c of model.ond.values()) {
    for (const [ander, saldo] of Object.entries(c.jaren?.[k]?.ic || {})) {
      const sleutel = paar(c.id, ander);
      const vanuitEerste = c.id < ander ? saldo : -saldo;
      if (uit.has(sleutel) && uit.get(sleutel) !== vanuitEerste) throw new Error(`Tegenstrijdig rc-saldo ${sleutel} in ${k}`);
      uit.set(sleutel, vanuitEerste);
    }
  }
  return uit;
}

/** Leningen binnen de groep: één saldo per lening, bij de verstrekker vordering en bij de ontvanger schuld. */
function verwerkIcLeningen(model, k, stromen) {
  const uit = {};
  for (const l of model.icLeningen) {
    const vanC = model.ond.get(l.van);
    const per = vanC.perioden.find((p) => p.sleutel === k);
    if (!per) continue;
    const begin = model.icLeningSaldo[l.id] ?? (l.saldo || 0);
    const opname = l.opnames?.[k] || 0;
    const afl = Math.min(begin + opname, l.aflossingen?.[k] ?? r0(((l.aflossingPerJaar || 0) * per.maanden) / 12));
    const eind = begin + opname - afl;
    const rente = r0(((l.rentePct / 100) * (begin + eind) / 2 * per.maanden) / 12);
    model.icLeningSaldo[l.id] = eind;
    uit[l.id] = { begin, opname, aflossing: afl, eind, rente };
    if (rente) stromen.push({ soort: 'rente', van: l.van, naar: l.naar, bedrag: rente, lening: l.id });
  }
  return uit;
}

// ---------------------------------------------------------------------------
// Openingstoestand
// ---------------------------------------------------------------------------
function openingState(model, c, per) {
  const k = per.sleutel;
  if (c.inbreng?.soort === 'onderneming') {
    // Geruisloze inbreng: alle activa en passiva van de eenmanszaak tegen boekwaarde; het ondernemingsvermogen wordt
    // gestort kapitaal plus agio.
    const ez = model.ond.get(c.inbreng.van);
    const bron = ez.res[k]?.slot;
    if (!bron) throw new Error(`${c.id}: inbreng zonder eindbalans van ${ez.id} in ${k}`);
    const s = kloon(bron);
    const ev = evTotaal(bron);
    s.ev = { evKapitaal: c.inbreng.kapitaal, evAgio: ev - c.inbreng.kapitaal, evWinstreserve: 0, evFOR: 0, evOverig: 0 };
    s.verlies = 0;
    return { state: s, inbreng: ev };
  }
  if (c.inbreng?.soort === 'aandelen') {
    // Aandelen ingebracht tegen uitreiking van eigen aandelen (aandelenfusie): deelneming = vermogen van de dochter.
    const dochter = model.ond.get(c.inbreng.van);
    const ev = evTotaal(dochter.res[k].open);
    const s = leegState();
    s.deelnemingen[dochter.id] = ev;
    s.ev.evKapitaal = c.inbreng.kapitaal;
    s.ev.evAgio = ev - c.inbreng.kapitaal;
    return { state: s, inbreng: ev };
  }
  const s = vulState(c.opening || {});
  for (const l of c.leningen || []) if (!(l.id in s.leningen) && l.saldo) s.leningen[l.id] = l.saldo;
  for (const v of c.vorderingen || []) if (!(v.id in s.vorderingen) && v.saldo) s.vorderingen[v.id] = v.saldo;
  for (const l of model.icLeningen) {
    if (!l.saldo) continue;
    if (l.van === c.id) s.vorderingen[l.id] = l.saldo;
    if (l.naar === c.id) s.leningen[l.id] = l.saldo;
  }
  // Deelnemingen in dochters uit het model: nettovermogenswaarde op de openingsdatum.
  for (const sub of model.ond.values()) {
    const pct = pctIn(sub, c.id, k);
    if (pct > 0 && !(sub.id in (c.opening?.deelnemingen || {}))) {
      const subOpen = sub.res[k]?.open;
      if (!subOpen) throw new Error(`${c.id}: dochter ${sub.id} moet eerder in de rekenvolgorde staan`);
      const w = nvwWaarde(pct, evTotaal(subOpen), c.negatieveDeelneming);
      if (w > 0) s.deelnemingen[sub.id] = w;
      if (w < 0) s.deelnemingVz[sub.id] = -w;
    }
  }
  // Sluitpost van de openingsbalans: het eigen vermogen (winstreserve; bij een eenmanszaak het kapitaal).
  const b = balansUitState(model, c, s, k);
  const t = balansTotalen(b);
  const plugKey = c.rechtsvorm === 'EZ' ? 'evKapitaal' : 'evWinstreserve';
  s.ev[plugKey] += t.TA - t.TP;
  return { state: s, inbreng: 0 };
}

// ---------------------------------------------------------------------------
// Eén onderneming in één periode
// ---------------------------------------------------------------------------
const DETAIL_STANDAARD = { omzet: 'hoofd', financieleBaten: 'rente', bijzondereBaten: 'overig', huisvesting: 'overig' };

function verwerkOnderneming(model, c, per, stromen, icSaldi, icLen, fe = null) {
  const k = per.sleutel;
  const d = c.jaren?.[k] || {};
  const isEZ = c.rechtsvorm === 'EZ';
  let open;
  let inbreng = 0;
  if (!c.state) {
    const o = openingState(model, c, per);
    open = o.state;
    inbreng = o.inbreng;
  } else open = c.state;
  const s = kloon(open);
  const vw = {};
  const vwDet = {};
  const plus = (key, bedrag, sub) => {
    if (!bedrag) return;
    vw[key] = (vw[key] || 0) + bedrag;
    const deel = sub || DETAIL_STANDAARD[key];
    if (deel) {
      vwDet[key] = vwDet[key] || {};
      vwDet[key][deel] = (vwDet[key][deel] || 0) + bedrag;
    }
  };
  // Kasstroomgegevens die niet uit balansmutaties volgen.
  const fr = { investeringen: 0, desinvOpbrengst: 0, boekwinst: 0, dnAankoop: 0, dnVerkoopOpbrengst: 0, dnVerkoopResultaat: 0,
    dnDividend: 0, lenOpname: 0, lenAflossing: 0, vordVerstrekt: 0, vordAflossing: 0, effAankoop: 0, effVerkoop: 0,
    stortingOntvangen: 0, dividendGedeclareerd: 0, priveOpnamen: 0, priveStortingen: 0 };
  let vrijgesteld = d.vrijgesteld || 0;

  // 1. Externe posten
  for (const [key, v] of Object.entries(d.vw || {})) plus(key, v);
  for (const [key, delen] of Object.entries(d.vwDetail || {})) for (const [sub, v] of Object.entries(delen)) plus(key, v, sub);

  // 2. Intercompany-stromen
  const icMut = {};
  const acc = (ander, bedrag) => { icMut[ander] = (icMut[ander] || 0) + bedrag; };
  const geld = { feeOntvangen: {}, feeBetaald: {}, dividendOntvangen: {}, dividendBetaaldIntern: {}, dividendExtern: [], huurOntvangen: {}, huurBetaald: {} };
  for (const f of stromen) {
    if (f.van !== c.id && f.naar !== c.id) continue;
    const ik = f.van === c.id ? 'van' : 'naar';
    const ander = ik === 'van' ? f.naar : f.van;
    switch (f.soort) {
      case 'fee':
        if (ik === 'van') { plus('omzet', f.bedrag, 'managementFee'); acc(ander, f.bedrag); geld.feeOntvangen[ander] = (geld.feeOntvangen[ander] || 0) + f.bedrag; }
        else { plus(f.kostenpost || 'salarisDGA', f.bedrag); acc(ander, -f.bedrag); geld.feeBetaald[ander] = (geld.feeBetaald[ander] || 0) + f.bedrag; }
        break;
      case 'huur':
        if (ik === 'van') { plus('omzet', f.bedrag, 'hoofd'); acc(ander, f.bedrag); geld.huurOntvangen[ander] = (geld.huurOntvangen[ander] || 0) + f.bedrag; }
        else { plus('huisvesting', f.bedrag, 'huur'); acc(ander, -f.bedrag); geld.huurBetaald[ander] = (geld.huurBetaald[ander] || 0) + f.bedrag; }
        break;
      case 'goederen':
        if (ik === 'van') { plus('omzet', f.bedrag, 'hoofd'); acc(ander, f.bedrag); }
        else { plus(f.kostenpost || 'inkoopwaarde', f.bedrag); acc(ander, -f.bedrag); }
        break;
      case 'rente':
        if (ik === 'van') { plus('financieleBaten', f.bedrag, 'rente'); acc(ander, f.bedrag); }
        else { plus('financieleLasten', f.bedrag); acc(ander, -f.bedrag); }
        break;
      case 'dividend':
        if (ik === 'van') { acc(ander, -f.bedrag); geld.dividendBetaaldIntern[ander] = f.bedrag; fr.dividendGedeclareerd += f.bedrag; }
        else { acc(ander, f.bedrag); geld.dividendOntvangen[ander] = (geld.dividendOntvangen[ander] || 0) + f.bedrag; }
        break;
      case 'dividendExtern':
        if (ik === 'van') { geld.dividendExtern.push({ naar: f.naar, naam: f.naam, dga: f.dga, bedrag: f.bedrag }); fr.dividendGedeclareerd += f.bedrag; }
        break;
      case 'storting':
        if (ik === 'van') { acc(ander, -f.bedrag); fr.dnAankoop += f.bedrag; }
        else { acc(ander, f.bedrag); fr.stortingOntvangen += f.bedrag; }
        break;
      case 'vpb':
        // Fiscale eenheid: de moeder brengt het lid zijn deel van de vpb in rekening (de last zelf staat bij stap 9).
        if (ik === 'van') acc(ander, -f.bedrag); else acc(ander, f.bedrag);
        break;
      default:
        throw new Error(`Onbekende stroom ${f.soort}`);
    }
  }

  // 3. Vaste activa
  const mva = {};
  for (const kl of VASTE_KLASSEN) {
    const begin = s.vaste[kl] || 0;
    const inv = d.investeringen?.[kl] || 0;
    const des = (d.desinvesteringen || []).filter((x) => x.klasse === kl);
    const bw = som(des.map((x) => x.boekwaarde));
    const opbr = som(des.map((x) => x.opbrengst));
    const pct = c.afschrijving?.[kl];
    const afs = d.afschrijving?.[kl] ?? (pct ? r100((pct * (begin - bw + inv / 2) * per.maanden) / 12) : 0);
    const eind = begin + inv - bw - afs;
    if (eind < 0) throw new Error(`${c.id} ${k}: negatieve boekwaarde ${kl}`);
    s.vaste[kl] = eind;
    if (begin || inv || bw || afs || eind) mva[kl] = { begin, investeringen: inv, desinvesteringen: bw, afschrijvingen: afs, eind };
    plus(kl.startsWith('iva') ? 'afschrijvingIVA' : 'afschrijvingMVA', afs);
    fr.investeringen += inv;
    fr.desinvOpbrengst += opbr;
    fr.boekwinst += opbr - bw;
  }
  if (fr.boekwinst > 0) plus('bijzondereBaten', fr.boekwinst, 'boekwinst');
  if (fr.boekwinst < 0) plus('bijzondereLasten', -fr.boekwinst);

  // 4. Leningen o/g (extern) en 5. vorderingen u/g
  const leningen = [];
  for (const l of c.leningen || []) {
    const begin = s.leningen[l.id] ?? 0;
    const opname = l.opnames?.[k] || 0;
    const afl = Math.min(begin + opname, l.aflossingen?.[k] ?? r0(((l.aflossingPerJaar || 0) * per.maanden) / 12));
    const eind = begin + opname - afl;
    const rente = r0(((l.rentePct / 100) * (begin + eind) / 2 * per.maanden) / 12);
    s.leningen[l.id] = eind;
    plus('financieleLasten', rente);
    fr.lenOpname += opname;
    fr.lenAflossing += afl;
    if (begin || eind || opname) leningen.push({ id: l.id, naam: l.naam, key: l.key, detail: l.detail, rentePct: l.rentePct, begin, opname, aflossing: afl, eind, kortlopend: kortDeel(l, eind, k), rente });
  }
  const vorderingen = [];
  for (const v of c.vorderingen || []) {
    const begin = s.vorderingen[v.id] ?? 0;
    const verstrekt = v.verstrekkingen?.[k] || 0;
    const afl = Math.min(begin + verstrekt, v.aflossingen?.[k] ?? r0(((v.aflossingPerJaar || 0) * per.maanden) / 12));
    const eind = begin + verstrekt - afl;
    const rente = r0(((v.rentePct / 100) * (begin + eind) / 2 * per.maanden) / 12);
    s.vorderingen[v.id] = eind;
    plus('financieleBaten', rente, 'rente');
    fr.vordVerstrekt += verstrekt;
    fr.vordAflossing += afl;
    if (begin || eind || verstrekt) vorderingen.push({ id: v.id, naam: v.naam, key: v.key, detail: v.detail, rentePct: v.rentePct, begin, verstrekt, aflossing: afl, eind, rente });
  }
  // Leningen binnen de groep
  for (const l of model.icLeningen) {
    const r = icLen[l.id];
    if (!r || (l.van !== c.id && l.naar !== c.id)) continue;
    if (l.van === c.id) { s.vorderingen[l.id] = r.eind; fr.vordVerstrekt += r.opname; fr.vordAflossing += r.aflossing; vorderingen.push({ id: l.id, naam: l.naam, key: l.keyVan, intern: true, rentePct: l.rentePct, begin: r.begin, verstrekt: r.opname, aflossing: r.aflossing, eind: r.eind, rente: r.rente }); }
    else { s.leningen[l.id] = r.eind; fr.lenOpname += r.opname; fr.lenAflossing += r.aflossing; leningen.push({ id: l.id, naam: l.naam, key: l.keyNaar, intern: true, rentePct: l.rentePct, begin: r.begin, opname: r.opname, aflossing: r.aflossing, eind: r.eind, kortlopend: 0, rente: r.rente }); }
  }
  // Rente rekening-courantkrediet en tegoed over de beginstand (geen kringverwijzing met de sluitpost).
  plus('financieleLasten', r0((open.krediet * (c.renteKrediet ?? 0.065) * per.maanden) / 12));
  plus('financieleBaten', r0((open.liquide * (c.renteTegoed ?? 0) * per.maanden) / 12), 'rente');
  // Rente rekening-courant DGA (c.renteRcDGA, bijv. 0.06) over de beginstand: bate bij een vordering, last bij een schuld.
  const renteDGA = r0((open.rcDGA * (c.renteRcDGA ?? 0) * per.maanden) / 12);
  if (renteDGA > 0) plus('financieleBaten', renteDGA, 'rente');
  if (renteDGA < 0) plus('financieleLasten', -renteDGA);

  // 6. Voorzieningen: niveau per einde periode, mutatie ten laste van de opgegeven kostenpost.
  for (const [vz, niveau] of Object.entries(d.voorzieningen || {})) {
    const delta = niveau - (s.vz[vz] || 0);
    s.vz[vz] = niveau;
    plus(c.voorzieningLast?.[vz] || 'overigeKosten', delta);
  }

  // 7. Effecten (tegen kostprijs; couponrente als financiële bate in de invoer)
  if (d.effecten) {
    s.effecten += (d.effecten.aankoop || 0) - (d.effecten.verkoop || 0);
    fr.effAankoop += d.effecten.aankoop || 0;
    fr.effVerkoop += d.effecten.verkoop || 0;
  }

  // 8. Deelnemingen (nettovermogenswaarde, of kostprijs)
  const deelnemingen = [];
  const subIds = new Set([...Object.keys(s.deelnemingen), ...Object.keys(s.deelnemingVz)]);
  for (const sub of model.ond.values()) if (pctIn(sub, c.id, k) > 0) subIds.add(sub.id);
  for (const subId of subIds) {
    const sub = model.ond.get(subId);
    const pctNu = pctIn(sub, c.id, k);
    const verkopen = (d.verkoopDeelnemingen || []).filter((v) => v.id === subId);
    const pctVerkocht = som(verkopen.map((v) => v.pct || 0));
    const pctVoor = pctNu + pctVerkocht;
    const waardering = c.waardering?.[subId] || 'nvw';
    const begin = (s.deelnemingen[subId] || 0) - (s.deelnemingVz[subId] || 0);
    const verkochtBW = pctVerkocht ? r0((begin * pctVerkocht) / pctVoor) : 0;
    const dividend = geld.dividendOntvangen[subId] || 0;
    const storting = som(stromen.filter((f) => f.soort === 'storting' && f.van === c.id && f.naar === subId).map((f) => f.bedrag));
    let eind;
    let resultaat = 0;
    if (waardering === 'nvw') {
      const subRes = sub.res[k];
      if (!subRes) throw new Error(`${c.id} ${k}: resultaat van ${subId} ontbreekt (rekenvolgorde)`);
      eind = nvwWaarde(pctNu, subRes.ev.eind, c.negatieveDeelneming);
      resultaat = eind - (begin - verkochtBW) + dividend - storting;
      plus('resultaatDeelnemingen', resultaat);
      fr.dnDividend += dividend;
    } else {
      eind = begin - verkochtBW + storting;
      plus('financieleBaten', dividend, 'dividend');
      vrijgesteld += dividend;
    }
    s.deelnemingen[subId] = Math.max(0, eind);
    s.deelnemingVz[subId] = Math.max(0, -eind);
    if (!s.deelnemingen[subId]) delete s.deelnemingen[subId];
    if (!s.deelnemingVz[subId]) delete s.deelnemingVz[subId];
    let verkoopResultaat = 0;
    for (const v of verkopen) {
      const bw = pctVerkocht ? r0((verkochtBW * (v.pct || 0)) / pctVerkocht) : 0;
      const r = v.opbrengst - (v.kosten || 0) - bw;
      verkoopResultaat += r;
      fr.dnVerkoopOpbrengst += v.opbrengst - (v.kosten || 0);
    }
    if (verkoopResultaat > 0) plus('bijzondereBaten', verkoopResultaat, 'boekwinst');
    if (verkoopResultaat < 0) plus('bijzondereLasten', -verkoopResultaat);
    fr.dnVerkoopResultaat += verkoopResultaat;
    vrijgesteld += verkoopResultaat; // deelnemingsvrijstelling (ook de verkoopkosten vallen eronder)
    deelnemingen.push({ id: subId, naam: sub.naam, pctVoor, pctNu, waardering, negatief: c.negatieveDeelneming || 'aandeel', begin, verkocht: verkochtBW, storting, resultaat, dividend,
      verkoopResultaat, eind, groep: isGroep(model, c.id, subId, k) });
  }

  // 9. Belasting
  const vt0 = vwTotalen(vw);
  let fiscaal;
  if (isEZ) {
    const bijtelling = d.bijtelling || 0;
    const beperkt = d.beperktAftrekbaar || 0;
    const kia = d.investeringsaftrek || 0;
    fiscaal = { soort: 'IB', winst: vt0.RVB, bijtelling, beperktAftrekbaar: beperkt, investeringsaftrek: kia, sfw: vt0.RVB + bijtelling + beperkt - kia };
  } else if (fe?.proef && fe.leden.has(c.id)) {
    // Proefronde fiscale eenheid: alleen het belastbare bedrag vastleggen.
    fe.basis[c.id] = vt0.RVB - vrijgesteld + (d.nietAftrekbaar ?? c.nietAftrekbaar ?? 0);
    s.vpbSchuld = 0;
    fiscaal = { soort: 'VPB', proef: true };
  } else if (fe?.verdeling?.[c.id]) {
    const lid = fe.verdeling[c.id];
    const e = lid.eenheid;
    plus('vpb', lid.vpb);
    // Alleen de moeder heeft een schuld aan de Belastingdienst (over de vpb van de hele eenheid).
    s.vpbSchuld = c.id === e.moeder && e.vpb > 0 ? r100(e.vpb * (1 - (c.vpbBetaaldPct ?? 0.75))) : 0;
    fiscaal = { soort: 'VPB', land: c.land || 'NL', rvb: vt0.RVB, vrijgesteld, nietAftrekbaar: d.nietAftrekbaar ?? c.nietAftrekbaar ?? 0,
      belastbaar: lid.basis, vpb: lid.vpb, fiscaleEenheid: e.fe, moeder: e.moeder, eenheid: e, verliesEind: s.verlies };
  } else {
    const nietAftrekbaar = d.nietAftrekbaar ?? c.nietAftrekbaar ?? 0;
    let belastbaar = vt0.RVB - vrijgesteld + nietAftrekbaar;
    let verrekend = 0;
    if (belastbaar > 0 && s.verlies > 0) { verrekend = Math.min(belastbaar, s.verlies); belastbaar -= verrekend; s.verlies -= verrekend; }
    let nieuwVerlies = 0;
    if (belastbaar < 0) { nieuwVerlies = -belastbaar; s.verlies += nieuwVerlies; belastbaar = 0; }
    const vpb = vpbTarief(c.land || 'NL', belastbaar, per);
    plus('vpb', vpb);
    s.vpbSchuld = vpb > 0 ? r100(vpb * (1 - (c.vpbBetaaldPct ?? 0.75))) : 0;
    fiscaal = { soort: 'VPB', land: c.land || 'NL', rvb: vt0.RVB, vrijgesteld, nietAftrekbaar, verrekend, nieuwVerlies, belastbaar, vpb, verliesEind: s.verlies };
  }
  const vt = vwTotalen(vw);
  const NW = vt.NW;

  // 10. Eigen vermogen
  const evBegin = evTotaal(open) - inbreng;
  let stortingExtern = 0;
  if (d.storting && !model.ond.has(d.storting.door)) { stortingExtern = d.storting.bedrag; fr.stortingOntvangen += stortingExtern; }
  const storting = fr.stortingOntvangen;
  if (isEZ) {
    fr.priveOpnamen = d.prive?.opnamen || 0;
    fr.priveStortingen = d.prive?.stortingen || 0;
    s.ev.evKapitaal += NW - fr.priveOpnamen + fr.priveStortingen;
  } else {
    s.ev.evWinstreserve += NW - fr.dividendGedeclareerd;
    s.ev.evAgio += storting;
  }
  const evEind = evTotaal(s);

  // 11. Werkkapitaal, rekening-courant DGA, dividendschuld
  for (const key of [...WK_ACTIVA, ...WK_PASSIVA]) if (d.wk && key in d.wk) s.wk[key] = d.wk[key];
  if ('rcDGA' in d) s.rcDGA = d.rcDGA;
  // G-rekening (uitzendbureau, ketenaansprakelijkheid): deel van de liquide middelen dat niet vrij beschikbaar is.
  if ('gRekening' in d) s.gRekening = d.gRekening;
  s.dividendSchuld = d.dividendOpen || 0;

  // 12. Rekening-courant binnen de groep: eindsaldo per paar (geen opgave = volledig afgerekend).
  const icVerloop = {};
  const andere = new Set([...Object.keys(open.ic), ...Object.keys(icMut)]);
  for (const [sleutel] of icSaldi) { const [a, b] = sleutel.split('|'); if (a === c.id) andere.add(b); if (b === c.id) andere.add(a); }
  for (const ander of andere) {
    const spec = icSaldi.get(paar(c.id, ander));
    const eind = spec === undefined ? 0 : (c.id < ander ? spec : -spec);
    const begin = open.ic[ander] || 0;
    const mut = icMut[ander] || 0;
    s.ic[ander] = eind;
    if (!eind) delete s.ic[ander];
    icVerloop[ander] = { begin, mutaties: mut, afgerekend: begin + mut - eind, eind, groep: isGroep(model, c.id, ander, k) };
  }

  // 13. Sluitpost: liquide middelen of rekening-courantkrediet
  s.liquide = 0;
  s.krediet = 0;
  const t0 = balansTotalen(balansUitState(model, c, s, k));
  const netto = t0.TP - t0.TA;
  if (netto >= 0) s.liquide = netto; else s.krediet = -netto;
  if (s.krediet > (c.kredietLimiet ?? 0)) model.meldingen.push(`${c.id} ${k}: rekening-courantkrediet ${s.krediet} boven de limiet ${c.kredietLimiet ?? 0}`);

  const balansRes = balansUitState(model, c, s, k, { detail: true });
  const kasstroom = berekenKasstroom(open, s, vw, fr);

  c.res[k] = {
    per, open, slot: s, balans: balansRes.balans, balansDetail: balansRes.detail, vw: afgerond(vw), vwDetail: informatiefDetail(vwDet, vw), vwDetailVol: kloon(vwDet),
    beginBalans: balansUitState(model, c, open, k, { detail: true }),
    totalen: { balans: balansTotalen(balansRes.balans), vw: vt },
    ev: { begin: evBegin, inbreng, resultaat: NW, dividend: fr.dividendGedeclareerd, storting, priveOpnamen: fr.priveOpnamen, priveStortingen: fr.priveStortingen, eind: evEind,
      posten: { begin: kloon(open.ev), eind: kloon(s.ev) } },
    mva, leningen, vorderingen, deelnemingen, fiscaal, icVerloop, geld, kasstroom, fr,
    rcDGA: { begin: open.rcDGA, eind: s.rcDGA },
  };
  c.state = s;
}

/**
 * Nettovermogenswaarde van een belang. Bij een negatief vermogen van de deelneming (c.negatieveDeelneming):
 *   'aandeel'  (standaard) voorziening voor het eigen aandeel in het negatieve vermogen;
 *   'volledig' de moeder draagt het hele negatieve vermogen (ook het deel van de minderheidsaandeelhouder, die niet
 *              hoeft bij te storten); in de consolidatie wordt het aandeel derden dan nul, niet negatief;
 *   'nul'      waardering op nul zonder voorziening (alleen als de moeder niet instaat voor de schulden).
 */
export function nvwWaarde(pct, evDeelneming, negatief = 'aandeel') {
  if (evDeelneming >= 0) return r0((pct / 100) * evDeelneming);
  if (negatief === 'nul') return 0;
  if (negatief === 'volledig') return evDeelneming;
  return r0((pct / 100) * evDeelneming);
}

function kortDeel(l, eind, k) {
  const volgende = l.aflossingen?.[k + 1] ?? l.aflossingPerJaar ?? 0;
  return Math.min(eind, volgende);
}

const afgerond = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== 0));

/**
 * Onderverdeling zoals ZIB die kent: alleen posten met een onderverdeling in BALANS_RIJEN/VW_RIJEN, alleen bestaande
 * onderdelen, en de onderdelen tellen altijd op tot de post (ZIB maakt van een post de som van zijn onderdelen). Een
 * restant gaat naar 'overig'; heeft de post geen 'overig', dan vervalt de onderverdeling. Alleen opgenomen als die iets
 * toevoegt (meer dan één onderdeel of een ander onderdeel dan de standaard).
 */
export function zibDetail(posten, det, sectie, standaard = {}) {
  const rijen = sectie === 'balans' ? BALANS_RIJEN : VW_RIJEN;
  const uit = {};
  for (const [post, delen] of Object.entries(det)) {
    const rij = rijen.find((x) => x.k === post && x.detail);
    if (!rij || !posten[post]) continue;
    const toegestaan = new Set(rij.detail.map(([d]) => d));
    const echt = Object.fromEntries(Object.entries(delen).filter(([d, v]) => v && toegestaan.has(d)));
    const rest = posten[post] - som(Object.values(echt));
    if (rest) {
      if (!toegestaan.has('overig')) continue;
      echt.overig = (echt.overig || 0) + rest;
      if (!echt.overig) delete echt.overig;
    }
    const keys = Object.keys(echt);
    if (keys.length > 1 || (keys.length === 1 && keys[0] !== standaard[post])) uit[post] = echt;
  }
  return uit;
}
const informatiefDetail = (det, vw) => zibDetail(vw, det, 'vw', DETAIL_STANDAARD);

// ---------------------------------------------------------------------------
// Toestand -> ZIB-balans (sleutels van BALANS_RIJEN)
// ---------------------------------------------------------------------------
const STANDAARD_BALANSDETAIL = { vordOverig: 'overig', klOverig: 'ntb', llLeningen: 'overig', fvaDGA: 'nietHyp', fvaDeelnemingen: 'groep' };

export function balansUitState(model, c, s, k, { detail = false, vol = false } = {}) {
  const b = {};
  const det = {};
  const zet = (key, v, sub) => {
    if (!v) return;
    b[key] = (b[key] || 0) + v;
    const deel = sub || STANDAARD_BALANSDETAIL[key];
    if (deel) { det[key] = det[key] || {}; det[key][deel] = (det[key][deel] || 0) + v; }
  };
  for (const kl of VASTE_KLASSEN) zet(kl, s.vaste[kl]);
  for (const [id, v] of Object.entries(s.deelnemingen)) zet('fvaDeelnemingen', v, isGroep(model, c.id, id, k) ? 'groep' : 'overig');
  for (const [id, v] of Object.entries(s.vorderingen)) {
    const def = (c.vorderingen || []).find((x) => x.id === id) || model.icLeningen.find((x) => x.id === id);
    if (!def) throw new Error(`${c.id}: onbekende vordering ${id}`);
    zet(def.key || def.keyVan, v, def.detail);
  }
  for (const key of WK_ACTIVA) zet(key, s.wk[key]);
  for (const [ander, v] of Object.entries(s.ic)) {
    const groep = isGroep(model, c.id, ander, k);
    if (v > 0) zet(groep ? 'vordGroepKort' : 'vordParticipantenKort', v);
    if (v < 0) zet(groep ? 'klGroep' : 'klParticipanten', -v);
  }
  if (s.rcDGA > 0) zet('vordDGAKort', s.rcDGA);
  if (s.rcDGA < 0) zet('klDGA', -s.rcDGA);
  if (s.vpbSchuld < 0) zet('vordOverig', -s.vpbSchuld, 'nogTeOntvangen');
  zet('effecten', s.effecten);
  zet('liquideMiddelen', s.liquide);
  // "waarvan niet ter vrije beschikking" telt niet mee in de totalen (balansTotalen kent de post niet).
  if (s.gRekening > 0 && s.liquide > 0) b.liquideNietVrij = Math.min(s.gRekening, s.liquide);
  for (const key of EV_KEYS) zet(key, s.ev[key]);
  for (const key of VZ_KEYS) zet(key, s.vz[key]);
  for (const v of Object.values(s.deelnemingVz)) zet('vzOverig', v);
  for (const l of c.leningen || []) {
    const eind = s.leningen[l.id] || 0;
    const kort = kortDeel(l, eind, k);
    zet(l.key, eind - kort, l.detail);
    zet('klAflossing', kort);
  }
  for (const l of model.icLeningen) if (l.naar === c.id && s.leningen[l.id]) zet(l.keyNaar, s.leningen[l.id]);
  for (const key of WK_PASSIVA) zet(key, s.wk[key]);
  zet('klKrediet', s.krediet);
  if (s.vpbSchuld > 0) zet('klVPB', s.vpbSchuld);
  zet('klOverig', s.dividendSchuld, 'dividend');
  if (!detail) return b;
  if (vol) return { balans: b, detail: det };
  // Onderverdeling alleen waar die iets toevoegt.
  return { balans: b, detail: zibDetail(b, det, 'balans', STANDAARD_BALANSDETAIL) };
}
export { STANDAARD_BALANSDETAIL, DETAIL_STANDAARD };

// ---------------------------------------------------------------------------
// Kasstroomoverzicht (indirecte methode)
// ---------------------------------------------------------------------------
export function berekenKasstroom(open, s, vw, fr) {
  const d = (fn) => fn(s) - fn(open);
  const wkA = (st) => som(WK_ACTIVA.map((k) => st.wk[k]));
  const wkP = (st) => som(WK_PASSIVA.map((k) => st.wk[k]));
  const vz = (st) => som(VZ_KEYS.map((k) => st.vz[k]));
  const ic = (st) => som(Object.values(st.ic));
  const n = (v) => v || 0;
  const operationeel = [
    ['Resultaat na belastingen', vwTotalen(vw).NW],
    ['Afschrijvingen', n(vw.afschrijvingIVA) + n(vw.afschrijvingMVA)],
    ['Resultaat deelnemingen', -n(vw.resultaatDeelnemingen)],
    ['Ontvangen dividend deelnemingen', fr.dnDividend],
    ['Boekresultaat verkoop vaste activa', -fr.boekwinst],
    ['Resultaat verkoop deelnemingen', -fr.dnVerkoopResultaat],
    ['Mutatie voorzieningen', d(vz)],
    ['Mutatie voorraden en vorderingen', -d(wkA)],
    ['Mutatie kortlopende schulden', d(wkP)],
    ['Mutatie te betalen vennootschapsbelasting', d((st) => st.vpbSchuld)],
  ];
  const investering = [
    ['Investeringen in vaste activa', -fr.investeringen],
    ['Verkoop vaste activa', fr.desinvOpbrengst],
    ['Kapitaalstorting en aankoop deelnemingen', -fr.dnAankoop],
    ['Verkoop deelnemingen (na kosten)', fr.dnVerkoopOpbrengst],
    ['Verstrekte leningen', -fr.vordVerstrekt],
    ['Ontvangen aflossingen', fr.vordAflossing],
    ['Aankoop effecten', -fr.effAankoop],
    ['Verkoop effecten', fr.effVerkoop],
  ];
  const financiering = [
    ['Opgenomen leningen', fr.lenOpname],
    ['Aflossingen leningen', -fr.lenAflossing],
    ['Kapitaalstorting', fr.stortingOntvangen],
    ['Betaald dividend', -fr.dividendGedeclareerd + d((st) => st.dividendSchuld)],
    ['Privé-opnamen', -fr.priveOpnamen],
    ['Privé-stortingen', fr.priveStortingen],
    ['Mutatie rekening-courant groepsmaatschappijen en deelnemingen', -d(ic)],
    ['Mutatie rekening-courant DGA', -d((st) => st.rcDGA)],
  ];
  const tot = (rijen) => som(rijen.map((r) => r[1]));
  const sec = (rijen) => ({ regels: rijen.filter((r) => r[1] !== 0).map(([label, bedrag]) => ({ label, bedrag })), totaal: tot(rijen) });
  const uit = { operationeel: sec(operationeel), investering: sec(investering), financiering: sec(financiering) };
  uit.mutatie = uit.operationeel.totaal + uit.investering.totaal + uit.financiering.totaal;
  uit.beginLiquide = netKas(open);
  uit.eindLiquide = netKas(s);
  uit.verschil = uit.eindLiquide - uit.beginLiquide - uit.mutatie;
  return uit;
}
