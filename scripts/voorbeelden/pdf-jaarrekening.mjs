// Sjablonen voor de fictieve jaarrekeningen: enkelvoudig, tussentijds en geconsolideerd.
// Alle bedragen komen uit model.json. Subtotalen worden opgeteld uit de getoonde posten en vergeleken met de
// totalen van het model: wijkt iets af, dan stopt de generator met een foutmelding.
import { eur, euro, pct, datum, datumKort, plusMaanden, esc, alinea, alineas } from './pdf-basis.mjs';
import { document, kop, omslag, inhoudsopgave, staat, tabel, boom, kolomkop } from './pdf-opmaak.mjs';

const n = (x) => Number(x) || 0;
const somK = (obj, keys) => keys.reduce((t, k) => t + n(obj?.[k]), 0);
const somL = (lijst) => lijst.reduce((t, x) => t + n(x), 0);
export const LANDNAAM = { NL: 'Nederland', BE: 'België', DK: 'Denemarken' };
const REGNR = { NL: 'KvK-nummer', BE: 'Ondernemingsnummer', DK: 'CVR-nummer' };

// ---------------------------------------------------------------------------
// Algemene hulpjes
// ---------------------------------------------------------------------------
export const periodeVan = (o, y) => o.perioden.find((p) => p.sleutel === y) || null;
export function jaarLabel(per) {
  const a = per.van.slice(0, 4);
  const b = per.tot.slice(0, 4);
  return a === b ? b : `${a}/${b}`;
}
export const periodeTekst = (per) => `${datum(per.van)} tot en met ${datum(per.tot)}`;
export const persoonNaam = (a) => [a.voorletters, a.tussenvoegsel, a.achternaam].filter(Boolean).join(' ');
const maandenTekst = (m) => (m === 1 ? '1 maand' : `${m} maanden`);
const isVolJaar = (per) => per.maanden === 12;
const gebroken = (per) => per.tot.slice(5) !== '12-31';
const bedragTekst = (x) => euro(x);
export function dagVoor(iso) { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
const plaatsVan = (o) => (o.adres || '').split(', ').slice(-1)[0].replace(/^\d{4}\s*[A-Z]{0,2}\s*/, '').replace(/\s*\(.*\)$/, '');

// "aan A" of "aan A (€ x) en B (€ y)": bedragen per ontvanger alleen als er meer dan één ontvanger is.
export function ontvangersTekst(g) {
  const lijst = [...Object.entries(g?.dividendBetaaldIntern || {}).filter(([, x]) => n(x)).map(([id, x]) => [id, x]), ...(g?.dividendExtern || []).filter((x) => n(x.bedrag)).map((x) => [x.naam, x.bedrag, true])];
  return (v) => {
    const naam = ([id, , extern]) => (extern ? id : (ondVan(v, id)?.naam || id));
    if (!lijst.length) return '';
    if (lijst.length === 1) return ` aan ${naam(lijst[0])}`;
    const delen = lijst.map((x) => `${naam(x)} (${euro(x[1])})`);
    return ` aan ${delen.slice(0, -1).join(', ')} en ${delen[delen.length - 1]}`;
  };
}

function controleer(wat, a, b) {
  if (Math.abs(n(a) - n(b)) > 0.5) throw new Error(`Controle mislukt (${wat}): ${a} <> ${b}`);
}

export function ondVan(v, id) { return v.ondernemingen.find((o) => o.id === id) || null; }

// Datums van opmaak en vaststelling (fictief, maar consistent: vóór de berekeningsdatum 16 november 2026).
export function documentData(per, soort) {
  if (soort === 'tussentijds') return { opmaak: plusMaanden(per.tot, 1, 31) };
  if (gebroken(per)) return { opmaak: plusMaanden(per.tot, 3, 15), vaststelling: plusMaanden(per.tot, 4, 15) };
  return { opmaak: plusMaanden(per.tot, 5, 15), vaststelling: plusMaanden(per.tot, 6, 20) };
}

// ---------------------------------------------------------------------------
// Presentatie van de balans
// ---------------------------------------------------------------------------
const ACTIVA = [
  { kop: 'Vaste activa', groepen: [
    { label: 'Immateriële vaste activa', tot: 'IVA', posten: [['ivaGoodwillEV', 'Goodwill'], ['ivaGoodwillNietEV', 'Goodwill (overig)'], ['ivaOverig', 'Overige immateriële vaste activa']] },
    { label: 'Materiële vaste activa', tot: 'MVA', posten: [['mvaGebouwen', 'Bedrijfsgebouwen en -terreinen'], ['mvaMachines', 'Machines en installaties'], ['mvaOverig', 'Andere vaste bedrijfsmiddelen']] },
    { label: 'Financiële vaste activa', tot: 'FVA', posten: [['fvaDeelnemingen', 'Deelnemingen'], ['fvaGroep', 'Vorderingen op groepsmaatschappijen'], ['fvaDGA', 'Vordering op bestuurder-aandeelhouder'], ['fvaParticipanten', 'Vorderingen op participanten en deelnemingen'], ['fvaOverig', 'Overige financiële vaste activa'], ['fvaLatenteBelasting', 'Latente belastingvorderingen']] },
  ] },
  { kop: 'Vlottende activa', groepen: [
    { label: 'Voorraden', tot: 'VOORRADEN', posten: [['voorraden', 'Voorraden'], ['onderhandenWerk', 'Onderhanden projecten']] },
    { label: 'Vorderingen', tot: 'VORDERINGEN', posten: [['debiteuren', 'Handelsdebiteuren'], ['vordGroepKort', 'Vorderingen op groepsmaatschappijen'], ['vordDGAKort', 'Rekening-courant bestuurder-aandeelhouder'], ['vordParticipantenKort', 'Vorderingen op participanten en deelnemingen'], ['vordOB', 'Omzetbelasting'], ['vordLatenteBelasting', 'Latente belastingvorderingen'], ['vordOverig', 'Overige vorderingen en overlopende activa']] },
    { label: 'Effecten', posten: [['effecten', 'Effecten']] },
    { label: 'Liquide middelen', posten: [['liquideMiddelen', 'Liquide middelen']], waarvan: ['liquideNietVrij', 'waarvan niet vrij beschikbaar (G-rekening)'] },
  ] },
];
const EV_POSTEN = [['evKapitaal', 'Geplaatst kapitaal'], ['evAgio', 'Agioreserve'], ['evFOR', 'Fiscale oudedagsreserve'], ['evOverig', 'Wettelijke en overige reserves'], ['evWinstreserve', 'Overige reserves']];
const VZ_POSTEN = [['vzGarantie', 'Garantievoorziening'], ['vzStamrecht', 'Stamrechtvoorziening'], ['vzODV', 'Oudedagsverplichting'], ['vzLatenteBelasting', 'Voorziening latente belastingen'], ['vzDeelneming', 'Voorziening voor deelnemingen'], ['vzOverig', 'Overige voorzieningen']];
const LL_POSTEN = [['llLeningen', 'Leningen'], ['llKrediet', 'Schulden aan kredietinstellingen'], ['llGroep', 'Schulden aan groepsmaatschappijen'], ['llDGA', 'Schuld aan bestuurder-aandeelhouder'], ['llAchtergesteld', 'Achtergestelde leningen']];
const KL_POSTEN = [['klAflossing', 'Aflossingsverplichtingen langlopende schulden'], ['klKrediet', 'Schulden aan kredietinstellingen'], ['klCrediteuren', 'Schulden aan leveranciers'], ['klGroep', 'Schulden aan groepsmaatschappijen'], ['klDGA', 'Schuld aan bestuurder-aandeelhouder'], ['klParticipanten', 'Schulden aan participanten en deelnemingen'], ['klVPB', 'Vennootschapsbelasting'], ['klLoonheffing', 'Loonheffing'], ['klOB', 'Omzetbelasting'], ['klOverig', 'Overige schulden en overlopende passiva']];
export const POST_LABEL = Object.fromEntries([...ACTIVA.flatMap((k) => k.groepen.flatMap((g) => g.posten)), ...EV_POSTEN, ...VZ_POSTEN, ...LL_POSTEN, ...KL_POSTEN]);

const DETAIL_LABEL = {
  terreinen: 'Terreinen', gebouwen: 'Gebouwen', verbouwingen: 'Verbouwingen en installaties', machines: 'Machines', gereedschappen: 'Gereedschappen',
  inventaris: 'Inventaris', vervoer: 'Auto\'s en transportmiddelen', groep: 'Deelnemingen in groepsmaatschappijen', nietHyp: 'Niet hypothecair', hyp: 'Hypothecair (eigen woning)',
  debiteuren: 'Handelsdebiteuren', ntf: 'Nog te factureren', voorziening: 'Voorziening dubieuze debiteuren', vooruitbetaald: 'Vooruitbetaalde bedragen',
  nogTeOntvangen: 'Nog te ontvangen bedragen', dividend: 'Dividend', kas: 'Kas', bank: 'Bank', kruisposten: 'Kruisposten', herwaardering: 'Herwaarderingsreserve',
  wettelijk: 'Wettelijke en statutaire reserves', resultaat: 'Onverdeeld resultaat', hypothecair: 'Hypothecaire leningen', lease: 'Leaseverplichtingen',
  ntb: 'Nog te betalen bedragen', vooruitontvangen: 'Vooruitontvangen bedragen', hoofd: 'Omzet hoofdactiviteit', managementFee: 'Managementvergoedingen',
  huur: 'Huur', onderhoud: 'Onderhoud', energie: 'Energie en water', brandstof: 'Brandstof', advies: 'Accountants- en advieskosten', verzekering: 'Verzekeringen',
  telecom: 'Telefoon en internet', rente: 'Rente', boekwinst: 'Boekwinst', subsidies: 'Subsidies', overig: 'Overig',
};
const detailLabel = (post, d) => {
  if (post === 'vordOverig' && d === 'dividend') return 'Nog te ontvangen dividend';
  if (post === 'klOverig' && d === 'dividend') return 'Te betalen dividend';
  if (post === 'financieleBaten' && d === 'dividend') return 'Ontvangen dividend';
  if (post === 'financieleBaten' && d === 'rente') return 'Rentebaten';
  return DETAIL_LABEL[d] || d;
};

// Balans voor de presentatie: voorziening voor deelnemingen met een negatieve waarde en het aandeel derden apart.
function presentatie(b, { vzDeelneming = 0, derden = 0 } = {}) {
  const uit = { ...b };
  uit.vzOverig = n(b.vzOverig) - vzDeelneming - derden;
  uit.vzDeelneming = vzDeelneming;
  uit.derden = derden;
  return uit;
}

function groepRijen(g, nu, vorig, nKol) {
  const keys = g.posten.map(([k]) => k);
  const posten = g.posten.filter(([k]) => n(nu[k]) !== 0 || (vorig && n(vorig[k]) !== 0));
  if (!posten.length) return { rijen: [], tot: [0, 0] };
  const tot = [somK(nu, keys), vorig ? somK(vorig, keys) : null];
  const w = (a, b) => (nKol === 2 ? [a, b] : [a]);
  const rijen = [];
  if (posten.length === 1) {
    rijen.push({ t: 'groep1', label: g.label, w: w(tot[0], tot[1]) });
  } else {
    rijen.push({ t: 'blok', label: g.label });
    posten.forEach(([k, label], i) => {
      const laatste = i === posten.length - 1;
      rijen.push({ t: 'item', label: g.labels?.[k] || label, w: w(n(nu[k]), vorig ? n(vorig[k]) : null), totaal: laatste ? w(tot[0], tot[1]) : undefined, onder: laatste });
    });
  }
  if (g.waarvan) {
    const [k, label] = g.waarvan;
    if (n(nu[k]) || (vorig && n(vorig[k]))) rijen.push({ t: 'waarvan', label, w: w(n(nu[k]), vorig ? n(vorig[k]) : null) });
  }
  return { rijen, tot };
}

/** Activa- en passivazijde van de balans. b: { nu, vorig, totNu, totVorig } met presentatiebalansen en modeltotalen. */
export function balansStaten({ nu, vorig, totNu, totVorig, koppen, ez, geconsolideerd, llLabel, derdenAltijd }) {
  const nKol = vorig ? 2 : 1;
  const w = (a, b) => (nKol === 2 ? [a, b] : [a]);
  const activa = [];
  let ta = [0, 0];
  for (const blok of ACTIVA) {
    const delen = blok.groepen.map((g) => ({ g, ...groepRijen(g, nu, vorig, nKol) })).filter((x) => x.rijen.length);
    if (!delen.length) continue;
    activa.push({ t: 'kop', label: blok.kop });
    for (const d of delen) {
      activa.push(...d.rijen);
      if (d.g.tot) { controleer(`${d.g.tot} ${koppen[0]}`, d.tot[0], totNu[d.g.tot]); if (vorig) controleer(`${d.g.tot} vorig`, d.tot[1], totVorig[d.g.tot]); }
      ta = [ta[0] + d.tot[0], ta[1] + n(d.tot[1])];
    }
  }
  controleer('TA', ta[0], totNu.TA);
  if (vorig) controleer('TA vorig', ta[1], totVorig.TA);
  activa.push({ t: 'leeg' }, { t: 'eind', label: 'Totaal activa', w: w(ta[0], ta[1]) });

  const passiva = [];
  let tp = [0, 0];
  const ev = groepRijen({ label: ez ? 'Ondernemingsvermogen' : 'Eigen vermogen', posten: ez ? [['evKapitaal', 'Ondernemingsvermogen']] : EV_POSTEN }, nu, vorig, nKol);
  passiva.push(...ev.rijen);
  controleer('EV', ev.tot[0], totNu.EV);
  if (vorig) controleer('EV vorig', ev.tot[1], totVorig.EV);
  tp = [ev.tot[0], n(ev.tot[1])];
  if (geconsolideerd && (n(nu.derden) || (vorig && n(vorig.derden)) || derdenAltijd)) {
    passiva.push({ t: 'groep1', label: 'Aandeel derden', w: w(n(nu.derden), vorig ? n(vorig.derden) : null) });
    passiva.push({ t: 'sub', label: 'Groepsvermogen', w: w(ev.tot[0] + n(nu.derden), vorig ? n(ev.tot[1]) + n(vorig.derden) : null) });
    tp = [tp[0] + n(nu.derden), tp[1] + (vorig ? n(vorig.derden) : 0)];
  }
  const vz = groepRijen({ label: 'Voorzieningen', posten: VZ_POSTEN }, nu, vorig, nKol);
  const ll = groepRijen({ label: 'Langlopende schulden', posten: LL_POSTEN, labels: { llLeningen: llLabel || 'Leningen' } }, nu, vorig, nKol);
  const kl = groepRijen({ label: 'Kortlopende schulden', posten: KL_POSTEN }, nu, vorig, nKol);
  controleer('VZ', vz.tot[0] + n(nu.derden), totNu.VZ);
  if (vorig) controleer('VZ vorig', n(vz.tot[1]) + n(vorig.derden), totVorig.VZ);
  controleer('LVV', ll.tot[0], totNu.LVV);
  controleer('KVV', kl.tot[0], totNu.KVV);
  if (vorig) { controleer('LVV vorig', n(ll.tot[1]), totVorig.LVV); controleer('KVV vorig', n(kl.tot[1]), totVorig.KVV); }
  for (const d of [vz, ll, kl]) { passiva.push(...d.rijen); tp = [tp[0] + d.tot[0], tp[1] + n(d.tot[1])]; }
  controleer('TP', tp[0], totNu.TP);
  if (vorig) controleer('TP vorig', tp[1], totVorig.TP);
  passiva.push({ t: 'leeg' }, { t: 'eind', label: 'Totaal passiva', w: w(tp[0], tp[1]) });
  return { activa: staat(koppen.slice(0, nKol), activa), passiva: staat(koppen.slice(0, nKol), passiva) };
}

// ---------------------------------------------------------------------------
// Winst-en-verliesrekening
// ---------------------------------------------------------------------------
function blokItems(items, vwNu, vwV, nKol, { totaalLabel } = {}) {
  // items: [[key|fn, label, teken]]
  const val = (vw, it) => (vw ? (typeof it[0] === 'function' ? it[0](vw) : n(vw[it[0]])) * (it[2] || 1) : null);
  const zicht = items.filter((it) => val(vwNu, it) !== 0 || (vwV && val(vwV, it) !== 0));
  const w = (a, b) => (nKol === 2 ? [a, b] : [a]);
  const tot = [somL(items.map((it) => val(vwNu, it))), vwV ? somL(items.map((it) => val(vwV, it))) : null];
  if (!zicht.length) return { rijen: [], tot };
  if (zicht.length === 1 && !totaalLabel) return { rijen: [{ t: 'enkel', label: zicht[0][1], w: w(tot[0], tot[1]) }], tot };
  const rijen = zicht.map((it, i) => {
    const laatste = i === zicht.length - 1;
    return { t: 'item', label: it[1], w: w(val(vwNu, it), vwV ? val(vwV, it) : null), totaal: laatste && !totaalLabel ? w(tot[0], tot[1]) : undefined, onder: laatste };
  });
  if (totaalLabel) rijen.push({ t: 'enkel', label: totaalLabel, w: w(tot[0], tot[1]) });
  return { rijen, tot };
}

export function vwStaat({ vwNu, vwV, totNu, totV, koppen, ez, land, salarisLabel, derden, derdenAltijd, nwLabel }) {
  const nKol = vwV ? 2 : 1;
  const w = (a, b) => (nKol === 2 ? [a, b] : [a]);
  const g = (vw, k) => (vw ? n(vw[k]) : null);
  const rijen = [];
  rijen.push({ t: 'groep1', label: 'Netto-omzet', w: w(g(vwNu, 'omzet'), g(vwV, 'omzet')) });
  if (n(vwNu.overigeOpbrengsten) || n(vwV?.overigeOpbrengsten)) rijen.push({ t: 'groep1', label: 'Overige bedrijfsopbrengsten', w: w(g(vwNu, 'overigeOpbrengsten'), g(vwV, 'overigeOpbrengsten')) });
  const kp = blokItems([['inkoopwaarde', 'Inkoopwaarde van de omzet'], ['uitbesteedWerk', 'Uitbesteed werk en andere externe kosten']], vwNu, vwV, nKol);
  rijen.push(...kp.rijen);
  const bruto = [n(vwNu.omzet) + n(vwNu.overigeOpbrengsten) - kp.tot[0], vwV ? n(vwV.omzet) + n(vwV.overigeOpbrengsten) - n(kp.tot[1]) : null];
  controleer('BRUTO', bruto[0], totNu.BRUTO);
  if (vwV) controleer('BRUTO vorig', bruto[1], totV.BRUTO);
  if (kp.rijen.length) rijen.push({ t: 'sub', label: 'Brutomarge', w: w(bruto[0], bruto[1]) });
  rijen.push({ t: 'kop', label: 'Bedrijfslasten' });
  const kosten = blokItems([
    ['lonen', 'Lonen en salarissen personeel'], ['salarisDGA', salarisLabel || 'Salaris bestuurder'], ['socialeLasten', 'Sociale lasten'], ['pensioenlasten', 'Pensioenlasten'],
    [(x) => n(x.afschrijvingIVA) + n(x.afschrijvingMVA), 'Afschrijvingen op vaste activa'], ['huisvesting', 'Huisvestingskosten'], ['autokosten', 'Auto- en transportkosten'],
    ['verkoopkosten', 'Verkoopkosten'], ['kantoorkosten', 'Kantoorkosten'], ['algemeneKosten', 'Algemene kosten'], ['overigeKosten', 'Overige bedrijfskosten'],
  ], vwNu, vwV, nKol, { totaalLabel: 'Som der bedrijfslasten' });
  rijen.push(...kosten.rijen);
  controleer('KOSTEN', kosten.tot[0], totNu.KOSTEN);
  if (vwV) controleer('KOSTEN vorig', kosten.tot[1], totV.KOSTEN);
  const br = [bruto[0] - kosten.tot[0], vwV ? bruto[1] - kosten.tot[1] : null];
  controleer('BEDRIJFSRESULTAAT', br[0], totNu.BEDRIJFSRESULTAAT);
  rijen.push({ t: 'sub', label: 'Bedrijfsresultaat', w: w(br[0], br[1]) });
  const fin = blokItems([['financieleBaten', 'Financiële baten'], ['financieleLasten', 'Financiële lasten', -1]], vwNu, vwV, nKol);
  const bijz = blokItems([['bijzondereBaten', 'Bijzondere baten'], ['bijzondereLasten', 'Bijzondere lasten', -1]], vwNu, vwV, nKol);
  rijen.push(...fin.rijen, ...bijz.rijen);
  const rvb = [br[0] + fin.tot[0] + bijz.tot[0], vwV ? br[1] + fin.tot[1] + bijz.tot[1] : null];
  controleer('RVB', rvb[0], totNu.RVB);
  if (vwV) controleer('RVB vorig', rvb[1], totV.RVB);
  const heeftVpb = n(vwNu.vpb) || n(vwV?.vpb);
  const heeftDn = n(vwNu.resultaatDeelnemingen) || n(vwV?.resultaatDeelnemingen) || derden;
  if (!ez && (heeftVpb || heeftDn)) rijen.push({ t: 'sub', label: 'Resultaat vóór belastingen', w: w(rvb[0], rvb[1]) });
  if (heeftVpb) rijen.push({ t: 'enkel', label: land === 'NL' ? 'Vennootschapsbelasting' : 'Belastingen naar de winst', w: w(-g(vwNu, 'vpb'), vwV ? -g(vwV, 'vpb') : null) });
  let nw = [rvb[0] - n(vwNu.vpb), vwV ? rvb[1] - n(vwV.vpb) : null];
  if (derden) {
    // Geconsolideerd: in het model staat het aandeel derden als negatief bedrag in resultaatDeelnemingen.
    const dn = [n(vwNu.resultaatDeelnemingen) + n(derden[0]), vwV ? n(vwV.resultaatDeelnemingen) + n(derden[1]) : null];
    if (dn[0] || n(dn[1])) rijen.push({ t: 'enkel', label: 'Resultaat deelnemingen', w: w(dn[0], dn[1]) });
    if (n(derden[0]) || n(derden[1]) || derdenAltijd) rijen.push({ t: 'enkel', label: 'Aandeel derden in het resultaat', w: w(-n(derden[0]), vwV ? -n(derden[1]) : null) });
    nw = [nw[0] + n(vwNu.resultaatDeelnemingen), vwV ? nw[1] + n(vwV.resultaatDeelnemingen) : null];
  } else if (n(vwNu.resultaatDeelnemingen) || n(vwV?.resultaatDeelnemingen)) {
    rijen.push({ t: 'enkel', label: 'Resultaat deelnemingen', w: w(g(vwNu, 'resultaatDeelnemingen'), g(vwV, 'resultaatDeelnemingen')) });
    nw = [nw[0] + n(vwNu.resultaatDeelnemingen), vwV ? nw[1] + n(vwV.resultaatDeelnemingen) : null];
  }
  controleer('NW', nw[0], totNu.NW);
  if (vwV) controleer('NW vorig', nw[1], totV.NW);
  rijen.push({ t: 'leeg' }, { t: 'eind', label: nwLabel || (ez ? 'Resultaat' : 'Resultaat na belastingen'), w: w(nw[0], nw[1]) });
  return staat(koppen.slice(0, nKol), rijen);
}

// ---------------------------------------------------------------------------
// Kasstroomoverzicht
// ---------------------------------------------------------------------------
const KS_VOLGORDE = {
  operationeel: ['Resultaat na belastingen', 'Afschrijvingen', 'Resultaat deelnemingen', 'Ontvangen dividend deelnemingen', 'Boekresultaat verkoop vaste activa', 'Resultaat verkoop deelnemingen', 'Mutatie voorzieningen', 'Mutatie voorraden en vorderingen', 'Mutatie kortlopende schulden', 'Mutatie te betalen vennootschapsbelasting'],
  investering: ['Investeringen in vaste activa', 'Verkoop vaste activa', 'Kapitaalstorting en aankoop deelnemingen', 'Verkoop deelnemingen (na kosten)', 'Verstrekte leningen', 'Ontvangen aflossingen', 'Aankoop effecten', 'Verkoop effecten'],
  financiering: ['Opgenomen leningen', 'Aflossingen leningen', 'Kapitaalstorting', 'Betaald dividend', 'Privé-opnamen', 'Privé-stortingen', 'Mutatie rekening-courant groepsmaatschappijen en deelnemingen', 'Mutatie rekening-courant DGA'],
};
const KS_TITEL = { operationeel: 'Kasstroom uit operationele activiteiten', investering: 'Kasstroom uit investeringsactiviteiten', financiering: 'Kasstroom uit financieringsactiviteiten' };

export function kasstroomStaat({ ksNu, ksV, koppen, ez, beginLabel }) {
  const nKol = ksV ? 2 : 1;
  const w = (a, b) => (nKol === 2 ? [a, b] : [a]);
  const rijen = [];
  for (const sec of ['operationeel', 'investering', 'financiering']) {
    const lab = new Set([...(ksNu[sec].regels || []).map((r) => r.label), ...((ksV?.[sec].regels) || []).map((r) => r.label)]);
    const volg = [...KS_VOLGORDE[sec].filter((l) => lab.has(l)), ...[...lab].filter((l) => !KS_VOLGORDE[sec].includes(l))];
    const waarde = (ks, l) => (ks ? n(ks[sec].regels.find((r) => r.label === l)?.bedrag) : null);
    rijen.push({ t: 'blok', label: KS_TITEL[sec] });
    if (!volg.length) {
      rijen.push({ t: 'item', label: 'Geen', w: w(0, ksV ? 0 : null), totaal: w(0, ksV ? 0 : null), onder: true });
      continue;
    }
    const somNu = somL(volg.map((l) => waarde(ksNu, l)));
    controleer(`kasstroom ${sec}`, somNu, ksNu[sec].totaal);
    if (ksV) controleer(`kasstroom ${sec} vorig`, somL(volg.map((l) => waarde(ksV, l))), ksV[sec].totaal);
    volg.forEach((l, i) => {
      const laatste = i === volg.length - 1;
      const label = ez && l === 'Resultaat na belastingen' ? 'Resultaat' : l === 'Mutatie rekening-courant DGA' ? 'Mutatie rekening-courant bestuurder-aandeelhouder' : l;
      rijen.push({ t: 'item', label, w: w(waarde(ksNu, l), waarde(ksV, l)), totaal: laatste ? w(ksNu[sec].totaal, ksV ? ksV[sec].totaal : null) : undefined, onder: laatste });
    });
  }
  rijen.push({ t: 'sub', label: 'Mutatie liquide middelen', w: w(ksNu.mutatie, ksV ? ksV.mutatie : null) });
  rijen.push({ t: 'leeg' });
  rijen.push({ t: 'enkel', label: beginLabel || 'Liquide middelen begin boekjaar', w: w(ksNu.beginLiquide, ksV ? ksV.beginLiquide : null) });
  rijen.push({ t: 'enkel', label: 'Mutatie liquide middelen', w: w(ksNu.mutatie, ksV ? ksV.mutatie : null) });
  rijen.push({ t: 'eind', label: 'Liquide middelen einde boekjaar', w: w(ksNu.eindLiquide, ksV ? ksV.eindLiquide : null) });
  controleer('kasstroom sluit', ksNu.beginLiquide + ksNu.mutatie, ksNu.eindLiquide);
  return staat(koppen.slice(0, nKol), rijen);
}

// ---------------------------------------------------------------------------
// Structuur (groepsstructuur in tekst, per jaar uit de aandeelhouders van het model)
// ---------------------------------------------------------------------------
export function structuurTekst(v, y, { focusId, labels = {}, focusTekst = '[deze jaarrekening]', achter = {}, peil } = {}) {
  // Alleen ondernemingen die op de peildatum (standaard het einde van het boekjaar van de focus) bestaan:
  // een eenmanszaak die halverwege het jaar is ingebracht, hoort niet meer in de structuur per 31 december.
  const focus = v.ondernemingen.find((o) => o.id === focusId);
  const peildatum = peil || (focus && periodeVan(focus, y)?.tot);
  const comps = v.ondernemingen.filter((o) => {
    const p = periodeVan(o, y);
    return p && (!peildatum || (p.van <= peildatum && p.tot >= peildatum));
  });
  const regels = [persoonNaam(v.aanvrager)];
  const bezocht = new Set();
  const isDGA = (h) => h.id === null && h.dga;
  const kinderen = (ouderId) => comps.filter((c) => {
    if (c.rechtsvorm === 'EZ') return ouderId === null;
    return (periodeVan(c, y).aandeelhouders || []).some((h) => (ouderId === null ? isDGA(h) : h.id === ouderId));
  });
  function voeg(c, diepte, ouderId) {
    if (bezocht.has(c.id)) return;
    bezocht.add(c.id);
    const p = periodeVan(c, y);
    // Het merkteken "[deze jaarrekening]" staat direct achter de naam, vóór de toelichting.
    const merk = c.id === focusId ? ` ${focusTekst}` : '';
    let label;
    if (c.rechtsvorm === 'EZ') label = `${c.naam} (eenmanszaak)${merk}`;
    else {
      const h = p.aandeelhouders.find((x) => (ouderId === null ? isDGA(x) : x.id === ouderId));
      const anderen = p.aandeelhouders.filter((x) => x !== h);
      label = `${pct(h.pct)} ${c.naam}${merk}`;
      if (h.toelichting) label += ` (${h.toelichting})`;
      if (c.land && c.land !== 'NL') label += `, ${LANDNAAM[c.land]}`;
      if (anderen.length) label += `; overige aandeelhouders: ${anderen.map((x) => `${x.naam} ${pct(x.pct)}`).join(' en ')}`;
    }
    if (achter[c.id]) label += ` ${achter[c.id]}`;
    regels.push(`${' '.repeat(4 * diepte)}> ${label}`);
    for (const k of kinderen(c.id)) voeg(k, diepte + 1, c.id);
    for (const l of (v.organogram?.lijnen || []).filter((x) => x.van === c.id)) {
      const kn = (v.organogram.knopen || []).find((k) => k.id === l.naar);
      if (kn) regels.push(`${' '.repeat(4 * (diepte + 1))}> ${labels[kn.id] || `${pct(l.pct)} ${kn.naam}`}`);
    }
  }
  for (const c of kinderen(null)) voeg(c, 1, null);
  return regels.join('\n');
}

// ---------------------------------------------------------------------------
// Context voor één document
// ---------------------------------------------------------------------------
// ctx: { m, v, o, per, vorig, soort: 'enkelvoudig'|'tussentijds', teksten }
function salarisLabel(v, o, per, teksten) {
  const eigen = teksten?.ond?.[o.id]?.salarisLabel;
  if (eigen) return typeof eigen === 'function' ? eigen(per) : eigen;
  const fee = (v.stromen[String(per.sleutel)] || []).filter((f) => f.soort === 'fee' && f.naar === o.id && !f.kostenpost);
  if (fee.length && n(per.vw.salarisDGA)) return `Management fee ${fee.map((f) => ondVan(v, f.van)?.naam || f.van).join(', ')}`;
  return 'Salaris bestuurder';
}

function vergelijkBalans(ctx) {
  const { per, vorig } = ctx;
  if (vorig) return { b: vorig.balans, tot: vorig.totalen.balans, kop: kolomkop.balans(vorig.tot) };
  if (per.beginBalans && Object.keys(per.beginBalans).length) {
    const bb = per.beginBalans;
    const tot = balansTotalenLokaal(bb);
    const label = ctx.o.inbreng ? 'na inbreng' : 'openingsbalans';
    return { b: bb, tot, kop: kolomkop.balans(per.van, label) };
  }
  return null;
}

// Zelfde optelling als balansTotalen() in ZIB (financieel.js), voor de openingsbalans die geen totalen meekrijgt.
export function balansTotalenLokaal(b) {
  const v = (k) => n(b[k]);
  const IVA = v('ivaGoodwillEV') + v('ivaGoodwillNietEV') + v('ivaOverig');
  const MVA = v('mvaGebouwen') + v('mvaMachines') + v('mvaOverig');
  const FVA = v('fvaDeelnemingen') + v('fvaGroep') + v('fvaDGA') + v('fvaParticipanten') + v('fvaOverig') + v('fvaLatenteBelasting');
  const VOORRADEN = v('voorraden') + v('onderhandenWerk');
  const VORDERINGEN = v('debiteuren') + v('vordOB') + v('vordGroepKort') + v('vordDGAKort') + v('vordParticipantenKort') + v('vordOverig') + v('vordLatenteBelasting');
  const VA = VOORRADEN + VORDERINGEN + v('effecten') + v('liquideMiddelen');
  const TA = IVA + MVA + FVA + VA;
  const EV = v('evKapitaal') + v('evAgio') + v('evWinstreserve') + v('evFOR') + v('evOverig');
  const VZ = v('vzGarantie') + v('vzStamrecht') + v('vzODV') + v('vzLatenteBelasting') + v('vzOverig');
  const LVV = v('llLeningen') + v('llKrediet') + v('llGroep') + v('llDGA') + v('llAchtergesteld');
  const KVV = v('klCrediteuren') + v('klLoonheffing') + v('klOB') + v('klGroep') + v('klDGA') + v('klParticipanten') + v('klKrediet') + v('klVPB') + v('klAflossing') + v('klOverig');
  return { IVA, MVA, FVA, VOORRADEN, VORDERINGEN, VA, TA, EV, VZ, LVV, KVV, TP: EV + VZ + LVV + KVV };
}

const negDeelnemingen = (lijst, veld) => -somL((lijst || []).filter((d) => n(d[veld]) < 0).map((d) => d[veld]));

function llLabelVan(detailNu, detailV) {
  const delen = new Set([...Object.keys(detailNu?.llLeningen || {}), ...Object.keys(detailV?.llLeningen || {})]);
  if (delen.size === 1 && delen.has('hypothecair')) return 'Hypothecaire leningen';
  return 'Leningen';
}

function bestuurVan(ctx) {
  const { v, o, per, teksten } = ctx;
  const t = teksten.ond?.[o.id]?.bestuur;
  if (t) return typeof t === 'function' ? t(per) : t;
  const dga = persoonNaam(v.aanvrager);
  if (o.rechtsvorm === 'EZ') return `${dga} (eigenaar)`;
  const h = (per.aandeelhouders || []).find((x) => x.id === null && x.dga);
  if (h) return `${dga} (directeur)`;
  if (n(per.vw?.salarisDGA) && !/fee/i.test(salarisLabel(v, o, per, teksten))) return `${dga} (directeur)`;
  const moeder = (per.aandeelhouders || []).find((x) => x.id);
  return moeder ? `${moeder.naam} (bestuurder), vertegenwoordigd door ${dga}` : `${dga} (directeur)`;
}

// Toelichting bij een aandeelhouder: uit het model, anders uit het organogram (externe knoop met dezelfde naam).
export function aandeelhouderToelichting(v, h) {
  if (h.toelichting) return h.toelichting;
  if (h.dga) return 'directeur-grootaandeelhouder';
  if (h.id) return 'groepsmaatschappij';
  const kn = (v.organogram?.knopen || []).find((k) => k.naam === h.naam);
  return kn?.toelichting ? kn.toelichting.split(';')[0] : '';
}

function tekstLijst(waarde, ctx) {
  if (!waarde) return [];
  const w = typeof waarde === 'function' ? waarde(ctx) : waarde;
  return (Array.isArray(w) ? w : [w]).filter(Boolean);
}

// ---------------------------------------------------------------------------
// Onderdelen van het rapport
// ---------------------------------------------------------------------------
function opdrachtSectie(ctx) {
  const { v } = ctx;
  return alineas([
    `Dit document is een fictieve ${ctx.soort === 'tussentijds' ? 'set tussentijdse cijfers' : 'jaarrekening'}. Het is gemaakt als oefenmateriaal voor ZIB, het programma waarmee hypotheekacceptanten het duurzaam zakelijk inkomen van ondernemers en directeuren-grootaandeelhouders (DGA's) bepalen. Het hoort bij oefendossier ${v.nummer} (${persoonNaam(v.aanvrager)}).`,
    'De onderneming, de personen, de adressen, de KvK-nummers en alle bedragen zijn verzonnen. Er bestaat geen onderneming met deze naam en dit nummer. Er is geen accountantskantoor bij betrokken. Er is dus geen samenstellingsverklaring, geen beoordelingsverklaring en geen controleverklaring afgegeven.',
    'De opbouw lijkt op die van een jaarrekening van een Nederlands accountantskantoor. Zo kun je oefenen met het overnemen van de cijfers in ZIB. Alle bedragen zijn in hele euro\'s. De balans, de winst-en-verliesrekening, het kasstroomoverzicht en de toelichting komen uit één rekenmodel en sluiten op elkaar aan.',
  ]) + `<h2>Gebruik in ZIB</h2>` + alineas([
    'Neem de balans en de winst-en-verliesrekening over bij de jaarcijfers van deze onderneming. In de toelichting vind je de details die ZIB vraagt: de verdeling van de posten, leningen, deelnemingen, de rekening-courant met de DGA, management fees en dividend.',
    `Het document "Overzicht voorbeelddossiers.pdf" beschrijft per dossier het verhaal, de structuur en waar je als acceptant op let.`,
  ]);
}

function kerncijfers(ctx) {
  const { per, vorig } = ctx;
  const t = per.totalen;
  const tv = vorig?.totalen;
  const kol = [{ kop: '' }, { kop: kolomkop.periode(per), bedrag: true, breedte: '30mm' }];
  if (tv) kol.push({ kop: kolomkop.periode(vorig), bedrag: true, breedte: '30mm' });
  const r = (label, a, b) => ({ c: tv ? [label, a, b] : [label, a] });
  const solv = (x) => (x.balans.TA ? `${String(Math.round((x.balans.EV / x.balans.TA) * 1000) / 10).replace('.', ',')}%` : '-');
  return tabel(kol, [
    r('Netto-omzet', t.vw.OMZET, tv?.vw.OMZET),
    r('Brutomarge', t.vw.BRUTO, tv?.vw.BRUTO),
    r('Bedrijfsresultaat', t.vw.BEDRIJFSRESULTAAT, tv?.vw.BEDRIJFSRESULTAAT),
    r(ctx.ez ? 'Resultaat' : 'Resultaat na belastingen', t.vw.NW, tv?.vw.NW),
    r(ctx.ez ? 'Ondernemingsvermogen' : 'Eigen vermogen', t.balans.EV, tv?.balans.EV),
    r('Balanstotaal', t.balans.TA, tv?.balans.TA),
    r('Solvabiliteit (eigen vermogen / balanstotaal)', solv(t), tv ? solv(tv) : undefined),
  ], { klasse: 'smal' });
}

function algemeenSectie(ctx) {
  const { v, o, per, teksten } = ctx;
  const delen = [];
  delen.push('<h2>Activiteiten</h2>');
  const act = [`${o.activiteit}.`];
  if (o.rechtsvorm === 'EZ') act.push(`De onderneming is een eenmanszaak van ${persoonNaam(v.aanvrager)} en is gestart op ${datum(o.startdatum)}.`);
  else act.push(`${o.naam} is opgericht op ${datum(o.startdatum)}${o.land && o.land !== 'NL' ? ` en is gevestigd in ${LANDNAAM[o.land]}` : ''}.`);
  if (o.startActiviteiten && o.inbreng) {
    const bron = ondVan(v, o.inbreng.van);
    act.push(`De activiteiten bestaan sinds ${datum(o.startActiviteiten)}. Tot en met ${datum(dagVoor(o.inbreng.datum))} werden ze uitgeoefend in ${bron ? bron.naam + (bron.rechtsvorm === 'EZ' ? ' (eenmanszaak)' : '') : 'de vorige onderneming'}.`);
  }
  act.push(`${REGNR[o.land || 'NL']}: ${o.kvk}. SBI-code: ${o.sbi}.`);
  if (o.medewerkers) act.push(`Gemiddeld aantal medewerkers: ${o.medewerkers}.`);
  else if (o.rechtsvorm !== 'EZ') act.push('De vennootschap heeft geen personeel in dienst, afgezien van de bestuurder.');
  delen.push(alineas(act));
  for (const t of tekstLijst(teksten.ond?.[o.id]?.activiteiten, ctx)) delen.push(alinea(t));

  delen.push('<h2>Structuur</h2>');
  delen.push(alinea(`Zo ziet de structuur eruit ${gebroken(per) ? 'aan het einde van het boekjaar' : `per ${datum(per.tot)}`} (percentages van het geplaatste kapitaal):`));
  delen.push(boom(structuurTekst(v, per.sleutel, { focusId: o.id, labels: teksten.structuurLabels || {} })));
  for (const t of tekstLijst(teksten.ond?.[o.id]?.structuur, ctx)) delen.push(alinea(t));

  delen.push('<h2>Bestuur</h2>');
  delen.push(alinea(`Het bestuur bestaat uit: ${bestuurVan(ctx)}.`));

  if (o.rechtsvorm !== 'EZ') {
    delen.push('<h2>Aandeelhouders</h2>');
    delen.push(tabel([{ kop: 'Aandeelhouder' }, { kop: 'Belang', breedte: '25mm' }, { kop: 'Toelichting', breedte: '70mm', links: true }],
      (per.aandeelhouders || []).map((h) => ({ c: [h.naam, pct(h.pct), aandeelhouderToelichting(v, h)] })), { klasse: 'vol boven' }));
  }
  if (ctx.soort !== 'tussentijds') {
    delen.push('<h2>Kerncijfers</h2>');
    delen.push(kerncijfers(ctx));
    if (!isVolJaar(per) || (ctx.vorig && !isVolJaar(ctx.vorig))) delen.push(`<p class="klein">Let op: ${!isVolJaar(per) ? `dit boekjaar telt ${maandenTekst(per.maanden)}` : ''}${!isVolJaar(per) && ctx.vorig && !isVolJaar(ctx.vorig) ? ' en ' : ''}${ctx.vorig && !isVolJaar(ctx.vorig) ? `het vorige boekjaar telt ${maandenTekst(ctx.vorig.maanden)}` : ''}. De bedragen zijn daarom niet zonder meer vergelijkbaar.</p>`);
  }
  return delen.join('\n');
}

function tariefTekst(land, per) {
  const start = Number(per.van.slice(0, 4));
  const f = per.maanden / 12;
  const grens = (g) => `€ ${eur(g * f)}`;
  const kort = per.maanden !== 12 ? ` Omdat het boekjaar ${maandenTekst(per.maanden)} telt, is de schijfgrens naar evenredigheid aangepast.` : '';
  if (land === 'BE') return `In België geldt voor kleine vennootschappen 20% over de eerste ${grens(100000)} en 25% over het meerdere.${kort}`;
  if (land === 'DK') return 'In Denemarken is het tarief van de vennootschapsbelasting (selskabsskat) 22%.';
  if (start <= 2021) return `Het tarief is 15% over de eerste ${grens(245000)} en 25% over het meerdere.${kort}`;
  if (start === 2022) return `Het tarief is 15% over de eerste ${grens(395000)} en 25,8% over het meerdere.${kort}`;
  return `Het tarief is 19% over de eerste ${grens(200000)} en 25,8% over het meerdere.${kort}`;
}

function fiscaleSectie(ctx) {
  const { v, o, per } = ctx;
  const b = per.belasting;
  const delen = [];
  if (b.soort === 'IB') {
    delen.push(alinea('Een eenmanszaak betaalt zelf geen vennootschapsbelasting. De winst valt in de inkomstenbelasting van de ondernemer. Hieronder staat de fiscale winst uit onderneming zoals die uit deze jaarrekening volgt.'));
    delen.push(tabel([{ kop: 'Fiscale winst uit onderneming' }, { kop: jaarLabel(per), bedrag: true, breedte: '30mm' }], [
      { c: ['Resultaat volgens de jaarrekening', b.winst] },
      { c: ['Bij: bijtelling privégebruik auto', b.bijtelling] },
      { c: ['Bij: beperkt aftrekbare kosten', b.beperktAftrekbaar] },
      { c: ['Af: investeringsaftrek', -n(b.investeringsaftrek)] },
      { c: ['Fiscale winst uit onderneming', b.sfw], s: 'eind' },
    ], { klasse: 'smal' }));
    controleer('fiscale winst', n(b.winst) + n(b.bijtelling) + n(b.beperktAftrekbaar) - n(b.investeringsaftrek), b.sfw);
    delen.push(alinea('Ondernemersaftrek, MKB-winstvrijstelling en de belasting zelf horen bij de aangifte inkomstenbelasting van de ondernemer. Die staan niet in deze jaarrekening.'));
    return delen.join('\n');
  }
  const fiscaal = n(b.rvb) - n(b.vrijgesteld) + n(b.nietAftrekbaar);
  const rijen = [{ c: ['Resultaat vóór belastingen', b.rvb] }];
  if (n(per.vw.resultaatDeelnemingen)) rijen[0].c[0] = 'Resultaat vóór belastingen (zonder resultaat deelnemingen)';
  if (n(b.vrijgesteld)) rijen.push({ c: ['Af: deelnemingsvrijstelling', -n(b.vrijgesteld)] });
  if (n(b.nietAftrekbaar)) rijen.push({ c: ['Bij: niet aftrekbare kosten', b.nietAftrekbaar] });
  if (b.fiscaleEenheid) {
    rijen.push({ c: ['Belastbaar bedrag van deze vennootschap binnen de fiscale eenheid', b.belastbaar], s: 'eind' });
  } else {
    rijen.push({ c: ['Fiscaal resultaat', fiscaal], s: 'sub' });
    if (n(b.verrekend)) rijen.push({ c: ['Af: verrekening met verliezen uit eerdere jaren', -n(b.verrekend)] });
    rijen.push({ c: ['Belastbaar bedrag', b.belastbaar], s: 'eind' });
  }
  delen.push(tabel([{ kop: 'Berekening belastbaar bedrag' }, { kop: jaarLabel(per), bedrag: true, breedte: '30mm' }], rijen, { klasse: 'smal' }));
  if (!b.fiscaleEenheid) controleer('belastbaar', Math.max(0, fiscaal - n(b.verrekend)), b.belastbaar);
  if (n(b.vrijgesteld)) delen.push(alinea(`De deelnemingsvrijstelling geldt voor ${n(per.vw.bijzondereBaten) ? 'de verkoopwinst op aandelen en ' : ''}dividenden uit deelnemingen van ten minste 5%. Dat deel van de winst is niet belast.`));
  if (n(per.vw.resultaatDeelnemingen)) delen.push(alinea(`Het resultaat uit deelnemingen (${euro(per.vw.resultaatDeelnemingen)}) is ook vrijgesteld. Het staat daarom niet in het resultaat vóór belastingen hierboven.`));
  const landTxt = o.land === 'NL' ? 'vennootschapsbelasting' : `belasting naar de winst in ${LANDNAAM[o.land]}`;
  if (b.fiscaleEenheid) {
    const fe = b.eenheid;
    const moeder = ondVan(v, fe.moeder);
    delen.push('<h2>Fiscale eenheid</h2>');
    delen.push(alinea(`${o.id === fe.moeder ? `${o.naam} is de moedermaatschappij van de fiscale eenheid voor de vennootschapsbelasting.` : `${o.naam} maakt deel uit van de fiscale eenheid voor de vennootschapsbelasting met ${moeder.naam} als moedermaatschappij.`} De belasting wordt berekend over het totaal van de belastbare bedragen. Daarna wordt de belasting verdeeld over de vennootschappen naar verhouding van hun belastbare bedrag. Een vennootschap met een verlies krijgt een negatief bedrag toegerekend. De afrekening loopt via de rekening-courant met ${moeder.naam}.`));
    const vpbVan = (id) => n(periodeVan(ondVan(v, id), per.sleutel)?.belasting?.vpb);
    const rij = fe.leden.map((id) => ({ c: [ondVan(v, id).naam + (id === o.id ? ' (deze vennootschap)' : ''), fe.basis[id], vpbVan(id)] }));
    delen.push(tabel([{ kop: 'Vennootschap' }, { kop: 'Belastbaar bedrag', bedrag: true, breedte: '32mm' }, { kop: 'Toegerekende belasting', bedrag: true, breedte: '32mm' }],
      [...rij, { c: ['Fiscale eenheid', fe.belastbaar, fe.vpb], s: 'eind' }], { klasse: 'vol' }));
    controleer('FE verdeling', somL(fe.leden.map(vpbVan)), fe.vpb);
    if (n(fe.verrekend)) delen.push(alinea(`De fiscale eenheid heeft ${euro(fe.verrekend)} verrekend met verliezen uit eerdere jaren.`));
    delen.push(alinea(`De belasting van de fiscale eenheid over ${jaarLabel(per)} is ${euro(fe.vpb)}. ${tariefTekst('NL', per)} Aan ${o.naam} is ${euro(b.vpb)} toegerekend.`));
  } else {
    delen.push('<h2>Belasting</h2>');
    const zin = [`De ${landTxt} over ${jaarLabel(per)} bedraagt ${euro(b.vpb)}.`];
    if (n(b.belastbaar) > 0) zin.push(tariefTekst(o.land, per));
    if (n(b.nieuwVerlies)) zin.push(`Het fiscale verlies van dit jaar (${euro(b.nieuwVerlies)}) kan worden verrekend met winsten van latere jaren.`);
    if (n(b.verliesEind)) zin.push(`Aan het einde van het boekjaar is er nog ${euro(b.verliesEind)} aan te verrekenen verliezen.`);
    else zin.push('Er zijn aan het einde van het boekjaar geen te verrekenen verliezen.');
    delen.push(alinea(zin.join(' ')));
  }
  const schuld = n(per.balans.klVPB);
  if (o.land === 'NL' && !b.fiscaleEenheid) delen.push(alinea(schuld ? `Op de balans staat ${euro(schuld)} aan te betalen vennootschapsbelasting.` : 'Op de balansdatum staat geen vennootschapsbelasting meer open.'));
  return delen.join('\n');
}

// ---------------------------------------------------------------------------
// Toelichting
// ---------------------------------------------------------------------------
function toelichtingAlgemeen(ctx) {
  const { v, o, per, vorig, teksten, soort } = ctx;
  const delen = [];
  delen.push('<h2>Algemeen</h2>');
  const z = [];
  if (o.rechtsvorm === 'EZ') z.push(`De jaarrekening betreft de eenmanszaak ${o.naam} van ${persoonNaam(v.aanvrager)}, gevestigd te ${plaatsVan(o)}.`);
  else z.push(`${o.naam} is een besloten vennootschap${o.land === 'BE' ? ' naar Belgisch recht' : o.land === 'DK' ? ' naar Deens recht (anpartsselskab)' : ''}, statutair gevestigd te ${plaatsVan(o)}${o.land && o.land !== 'NL' ? ` (${LANDNAAM[o.land]})` : ''}.`);
  if (o.rechtsvorm === 'EZ') z.push('De jaarrekening is opgesteld op basis van fiscale grondslagen.');
  else if (o.land === 'NL') z.push('De jaarrekening is opgesteld volgens Titel 9 Boek 2 van het Burgerlijk Wetboek en de Richtlijnen voor de jaarverslaggeving voor kleine rechtspersonen.');
  else z.push(`De jaarrekening is opgesteld volgens de regels in ${LANDNAAM[o.land]}. Voor dit oefendocument zijn de cijfers omgezet naar de indeling en de waarderingsgrondslagen van de Nederlandse jaarrekening, zodat ze aansluiten op de geconsolideerde jaarrekening van de moedermaatschappij.`);
  delen.push(alineas(z));

  const moeder = (per.aandeelhouders || []).find((h) => h.id);
  if (moeder || v.ondernemingen.length > 1) {
    delen.push('<h2>Groepsverhoudingen</h2>');
    const g = [];
    const top = v.ondernemingen.find((x) => (periodeVan(x, per.sleutel)?.aandeelhouders || []).some((h) => h.id === null && h.dga));
    if (o.rechtsvorm === 'EZ') g.push(`${persoonNaam(v.aanvrager)} is ook (indirect) aandeelhouder van de vennootschappen die in de structuur bij Algemeen staan.`);
    else if (top && top.id !== o.id) g.push(`De vennootschap maakt deel uit van een groep met ${top.naam} aan het hoofd.`);
    else if (top && top.id === o.id) g.push(`De vennootschap staat aan het hoofd van de groep. ${persoonNaam(v.aanvrager)} houdt alle aandelen.`);
    for (const c of v.consolidaties || []) {
      if (c.leden.includes(o.id)) g.push(`De cijfers van de vennootschap zijn opgenomen in de geconsolideerde jaarrekening van ${ondVan(v, c.moeder).naam}.`);
      if (c.moeder === o.id) g.push(`De vennootschap maakt ook een geconsolideerde jaarrekening. Die staat in een apart document.`);
    }
    delen.push(alineas(g));
  }

  delen.push('<h2>Verslaggevingsperiode</h2>');
  const p = [`${soort === 'tussentijds' ? 'De cijfers hebben' : 'De jaarrekening heeft'} betrekking op de periode van ${periodeTekst(per)} (${maandenTekst(per.maanden)}).`];
  if (gebroken(per) && per.maanden === 12) p.push('Het boekjaar loopt van 1 juli tot en met 30 juni.');
  if (!isVolJaar(per) && soort !== 'tussentijds') p.push(o.inbreng && per.van === o.startdatum ? 'Dit is het eerste boekjaar van de vennootschap. Het is korter dan twaalf maanden.' : 'Dit boekjaar is korter dan twaalf maanden.');
  if (!vorig) p.push(o.inbreng ? `Er zijn geen vergelijkende cijfers over een vorig boekjaar. Naast de balans per ${datum(per.tot)} staat ter vergelijking de balans direct na de inbreng per ${datum(per.van)}.` : 'Er zijn geen vergelijkende cijfers.');
  else if (!isVolJaar(vorig)) p.push(`Het vorige boekjaar telde ${maandenTekst(vorig.maanden)}. De vergelijkende cijfers in de winst-en-verliesrekening zijn daardoor niet goed vergelijkbaar.`);
  delen.push(alineas(p));

  delen.push('<h2>Continuïteit</h2>');
  const cont = tekstLijst(teksten.ond?.[o.id]?.continuiteit, ctx);
  delen.push(alineas(cont.length ? cont : ['De jaarrekening is opgesteld uitgaande van de continuïteit van de onderneming.']));

  delen.push('<h2>Schattingen</h2>');
  delen.push(alinea('Bij het opstellen van de jaarrekening maakt de directie schattingen, bijvoorbeeld over de gebruiksduur van vaste activa en over voorzieningen. De werkelijke uitkomsten kunnen daarvan afwijken.'));

  delen.push('<h2>Verbonden partijen</h2>');
  delen.push(alinea('Transacties met verbonden partijen (groepsmaatschappijen, de bestuurder en de aandeelhouders) vinden plaats tegen zakelijke voorwaarden. De belangrijkste transacties staan in de toelichting op de winst-en-verliesrekening.'));
  return delen.join('\n');
}

function grondslagenSectie(ctx) {
  const { o, per } = ctx;
  const b = per.balans;
  const heeft = (...keys) => keys.some((k) => n(b[k]) || n(ctx.bVorig?.[k]));
  const delen = [];
  delen.push('<h2>Algemeen</h2>');
  delen.push(alinea('Activa en passiva staan tegen nominale waarde in de balans, tenzij hieronder anders staat. Baten en lasten horen bij het jaar waarop ze betrekking hebben. Winsten zijn alleen opgenomen als ze op de balansdatum zijn gerealiseerd; verliezen en risico\'s zodra ze bekend zijn.'));
  if (o.rechtsvorm === 'EZ') delen.push(alinea('De jaarrekening is opgesteld op fiscale grondslagen. De waardering sluit aan op de aangifte inkomstenbelasting van de ondernemer.'));
  if (heeft('ivaGoodwillEV', 'ivaGoodwillNietEV', 'ivaOverig')) {
    delen.push('<h2>Immateriële vaste activa</h2>');
    delen.push(alinea('Immateriële vaste activa staan tegen verkrijgingsprijs min lineaire afschrijving over de verwachte gebruiksduur.'));
  }
  if (heeft('mvaGebouwen', 'mvaMachines', 'mvaOverig')) {
    delen.push('<h2>Materiële vaste activa</h2>');
    delen.push(alinea('Materiële vaste activa staan tegen verkrijgingsprijs min lineaire afschrijving over de verwachte gebruiksduur. Op terreinen wordt niet afgeschreven. Gebouwen worden in 30 tot 40 jaar afgeschreven, machines en installaties in 5 tot 10 jaar en andere vaste bedrijfsmiddelen (inventaris en vervoermiddelen) in 3 tot 5 jaar.'));
  }
  if (heeft('fvaDeelnemingen', 'vzDeelneming') || (per.deelnemingen || []).length) {
    delen.push('<h2>Financiële vaste activa</h2>');
    const neg = (per.deelnemingen || []).some((d) => n(d.eind) < 0 || n(d.begin) < 0);
    delen.push(alinea(`Deelnemingen waarin de vennootschap invloed van betekenis heeft, staan tegen nettovermogenswaarde: het aandeel in het eigen vermogen van de deelneming, gewaardeerd volgens de grondslagen van deze jaarrekening. Het resultaat van de deelneming staat in de winst-en-verliesrekening als resultaat deelnemingen. Ontvangen dividend verlaagt de waarde van de deelneming.${neg ? ' Als de nettovermogenswaarde negatief is, staat de deelneming op nul. Voor zover de vennootschap instaat voor de schulden van de deelneming, is een voorziening voor deelnemingen gevormd.' : ''}`));
  }
  if (heeft('fvaGroep', 'fvaDGA', 'fvaOverig', 'fvaParticipanten')) {
    if (!delen.some((d) => d.includes('Financiële vaste activa'))) delen.push('<h2>Financiële vaste activa</h2>');
    delen.push(alinea('Verstrekte leningen staan tegen nominale waarde, zo nodig min een voorziening voor oninbaarheid. Aflossingen die binnen een jaar worden ontvangen, staan onder de financiële vaste activa zolang de lening langer dan een jaar loopt.'));
  }
  if (heeft('voorraden', 'onderhandenWerk')) {
    delen.push('<h2>Voorraden</h2>');
    delen.push(alinea(`Voorraden staan tegen verkrijgingsprijs of lagere opbrengstwaarde.${heeft('onderhandenWerk') ? ' Onderhanden projecten staan tegen de gemaakte projectkosten plus de toegerekende winst, min gedeclareerde termijnen en verwachte verliezen.' : ''}`));
  }
  delen.push('<h2>Vorderingen</h2>');
  delen.push(alinea('Vorderingen staan tegen nominale waarde, min een voorziening voor oninbaarheid waar dat nodig is.'));
  if (heeft('effecten')) {
    delen.push('<h2>Effecten</h2>');
    delen.push(alinea('Beursgenoteerde effecten staan tegen de beurswaarde op de balansdatum. Waardeveranderingen staan in de winst-en-verliesrekening.'));
  }
  delen.push('<h2>Liquide middelen</h2>');
  delen.push(alinea(`Liquide middelen staan tegen nominale waarde. Ze staan ter vrije beschikking, tenzij anders vermeld.${heeft('liquideNietVrij') ? ' Het saldo op de G-rekening is alleen te gebruiken voor de betaling van loonheffing en omzetbelasting.' : ''}`));
  if (heeft('vzGarantie', 'vzStamrecht', 'vzODV', 'vzLatenteBelasting', 'vzOverig')) {
    delen.push('<h2>Voorzieningen</h2>');
    const z = ['Voorzieningen zijn gevormd voor verplichtingen waarvan de omvang op de balansdatum nog niet vaststaat.'];
    if (heeft('vzGarantie')) z.push('De garantievoorziening is een schatting van de kosten van garantiewerk op verkochte installaties en projecten.');
    if (heeft('vzODV')) z.push('De oudedagsverplichting is het in 2017 omgezette pensioen in eigen beheer. De verplichting staat tegen de fiscale waarde en rent jaarlijks op; de oprenting staat onder de pensioenlasten.');
    if (heeft('vzStamrecht')) z.push('De stamrechtvoorziening staat tegen contante waarde.');
    if (heeft('vzLatenteBelasting')) z.push('De voorziening voor latente belastingen staat tegen nominale waarde.');
    delen.push(alinea(z.join(' ')));
  }
  delen.push('<h2>Schulden</h2>');
  delen.push(alinea('Schulden staan tegen nominale waarde. Het deel van langlopende schulden dat binnen een jaar wordt afgelost, staat onder de kortlopende schulden.'));
  delen.push('<h2>Resultaatbepaling</h2>');
  const r = ['De netto-omzet is de opbrengst van geleverde goederen en diensten, zonder omzetbelasting en na kortingen. Kosten horen bij het jaar waarin ze zijn gemaakt. Afschrijvingen worden berekend over de verkrijgingsprijs, lineair over de verwachte gebruiksduur.'];
  if (o.rechtsvorm !== 'EZ') r.push(o.land === 'NL' ? 'De vennootschapsbelasting is berekend over het fiscale resultaat, tegen het tarief van het boekjaar en rekening houdend met fiscale vrijstellingen zoals de deelnemingsvrijstelling.' : `De belasting naar de winst is berekend volgens de regels in ${LANDNAAM[o.land]}.`);
  delen.push(alinea(r.join(' ')));
  if (ctx.soort !== 'tussentijds') {
    delen.push('<h2>Kasstroomoverzicht</h2>');
    delen.push(alinea('Het kasstroomoverzicht is opgesteld volgens de indirecte methode. Schulden aan kredietinstellingen in rekening-courant (bankkrediet) tellen mee als liquide middelen.'));
  }
  return delen.join('\n');
}

function bewegingsTabel(va, klassen, { inbreng } = {}) {
  const kol = [{ kop: '' }, ...klassen.map(([, label]) => ({ kop: label, bedrag: true })), { kop: 'Totaal', bedrag: true }];
  const rij = (label, f, s) => {
    const w = klassen.map(([k]) => f(va[k] || {}));
    return { c: [label, ...w, somL(w)], s };
  };
  const rijen = [rij(inbreng ? `Boekwaarde bij de inbreng` : 'Boekwaarde begin boekjaar', (x) => n(x.begin))];
  if (klassen.some(([k]) => n(va[k]?.investeringen))) rijen.push(rij('Investeringen', (x) => n(x.investeringen)));
  if (klassen.some(([k]) => n(va[k]?.desinvesteringen))) rijen.push(rij('Desinvesteringen (boekwaarde)', (x) => -n(x.desinvesteringen)));
  rijen.push(rij('Afschrijvingen', (x) => -n(x.afschrijvingen)));
  rijen.push(rij('Boekwaarde einde boekjaar', (x) => n(x.eind), 'eind'));
  for (const [k] of klassen) controleer(`vaste activa ${k}`, n(va[k]?.begin) + n(va[k]?.investeringen) - n(va[k]?.desinvesteringen) - n(va[k]?.afschrijvingen), va[k]?.eind);
  return tabel(kol, rijen, { klasse: 'vol' });
}

function postTabel(posten, nu, vorig, detailNu, detailV, koppen, { totaalLabel } = {}) {
  const kol = [{ kop: '' }, { kop: koppen[0], bedrag: true, breedte: '30mm' }];
  if (vorig) kol.push({ kop: koppen[1], bedrag: true, breedte: '30mm' });
  const rijen = [];
  for (const [k, label] of posten) {
    if (!n(nu[k]) && !(vorig && n(vorig[k]))) continue;
    rijen.push({ c: vorig ? [label, n(nu[k]), n(vorig[k])] : [label, n(nu[k])] });
    const delen = [...new Set([...Object.keys(detailNu?.[k] || {}), ...Object.keys(detailV?.[k] || {})])];
    if (delen.length > 1) for (const d of delen) rijen.push({ c: vorig ? [detailLabel(k, d), n(detailNu?.[k]?.[d]), n(detailV?.[k]?.[d])] : [detailLabel(k, d), n(detailNu?.[k]?.[d])], s: 'det' });
  }
  if (!rijen.length) return '';
  if (totaalLabel && rijen.filter((r) => r.s !== 'det').length > 1) {
    const keys = posten.map(([k]) => k);
    rijen.push({ c: vorig ? [totaalLabel, somK(nu, keys), somK(vorig, keys)] : [totaalLabel, somK(nu, keys)], s: 'eind' });
  }
  return tabel(kol, rijen, { klasse: 'smal' });
}

function toelichtingBalans(ctx) {
  const { v, o, per, vorig, teksten } = ctx;
  const b = ctx.bNu;
  const bv = ctx.bVorig;
  const koppen = [datum(per.tot), ctx.kopVorigKort];
  const delen = [];
  const k = (titel) => delen.push(`<h2>${esc(titel)}</h2>`);
  const va = per.vasteActiva || {};
  const mva = [['mvaGebouwen', 'Gebouwen en terreinen'], ['mvaMachines', 'Machines en installaties'], ['mvaOverig', 'Andere vaste bedrijfsmiddelen']].filter(([key]) => va[key] && (n(va[key].begin) || n(va[key].eind) || n(va[key].investeringen)));
  const iva = [['ivaGoodwillEV', 'Goodwill'], ['ivaGoodwillNietEV', 'Goodwill (overig)'], ['ivaOverig', 'Overige']].filter(([key]) => va[key] && (n(va[key].begin) || n(va[key].eind)));
  const inbrengJaar = !!(o.inbreng && per.van === o.startdatum);
  if (iva.length) { k('Immateriële vaste activa'); delen.push(bewegingsTabel(va, iva, { inbreng: inbrengJaar })); }
  if (mva.length) {
    k('Materiële vaste activa');
    delen.push(bewegingsTabel(va, mva, { inbreng: inbrengJaar }));
    if (inbrengJaar) delen.push(alinea(`De materiële vaste activa zijn per ${datum(per.van)} tegen boekwaarde ingebracht.`));
    for (const [key] of mva) controleer(`MVA ${key} balans`, va[key].eind, b[key]);
  }
  // Deelnemingen
  const dn = per.deelnemingen || [];
  if (dn.length) {
    k('Deelnemingen');
    const kol = [{ kop: 'Deelneming' }, { kop: 'Belang', breedte: '13mm' }, { kop: 'Begin', bedrag: true }, { kop: 'Storting / aankoop', bedrag: true }, { kop: 'Verkocht', bedrag: true }, { kop: 'Resultaat', bedrag: true }, { kop: 'Dividend', bedrag: true }, { kop: 'Einde', bedrag: true }];
    const rijen = dn.map((d) => ({ c: [d.naam, pct(d.pctNu), d.begin, d.storting, -n(d.verkocht), d.resultaat, -n(d.dividend), d.eind] }));
    if (dn.length > 1) rijen.push({ c: ['Totaal', '', somL(dn.map((d) => d.begin)), somL(dn.map((d) => d.storting)), -somL(dn.map((d) => d.verkocht)), somL(dn.map((d) => d.resultaat)), -somL(dn.map((d) => d.dividend)), somL(dn.map((d) => d.eind))], s: 'eind' });
    delen.push(tabel(kol, rijen, { klasse: 'vol' }));
    for (const d of dn) controleer(`deelneming ${d.naam}`, n(d.begin) + n(d.storting) - n(d.verkocht) + n(d.resultaat) - n(d.dividend), d.eind);
    const z = [];
    for (const d of dn) {
      const c = ondVan(v, d.id);
      const plaats = c ? `${plaatsVan(c)}${c.land && c.land !== 'NL' ? `, ${LANDNAAM[c.land]}` : ''}` : '';
      let t = `${d.naam}${plaats ? ` (${plaats})` : ''}: belang ${pct(d.pctNu)}${n(d.pctVoor) !== n(d.pctNu) ? ` (begin boekjaar ${pct(d.pctVoor)})` : ''}, gewaardeerd tegen nettovermogenswaarde.`;
      if (n(d.verkocht)) t += ` In het boekjaar is een deel van de aandelen verkocht; de boekwaarde van het verkochte deel was ${euro(d.verkocht)} en de verkoopwinst ${euro(d.verkoopResultaat)}.`;
      if (n(d.eind) < 0) t += ` De nettovermogenswaarde is negatief (${euro(d.eind)}). Dit bedrag staat onder de voorzieningen als voorziening voor deelnemingen.`;
      z.push(t);
    }
    delen.push(`<ul>${z.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`);
    const pos = somL(dn.filter((d) => n(d.eind) > 0).map((d) => d.eind));
    controleer('fvaDeelnemingen', pos, b.fvaDeelnemingen);
  }
  // Verstrekte leningen
  const vord = per.vorderingen || [];
  if (vord.length) {
    k('Verstrekte leningen');
    const kol = [{ kop: 'Lening' }, { kop: 'Rente', breedte: '13mm' }, { kop: 'Begin', bedrag: true, breedte: '21mm' }, { kop: 'Verstrekt', bedrag: true, breedte: '19mm' }, { kop: 'Aflossing', bedrag: true, breedte: '19mm' }, { kop: 'Einde', bedrag: true, breedte: '21mm' }, { kop: 'Rentebaten', bedrag: true, breedte: '20mm' }];
    delen.push(tabel(kol, vord.map((l) => ({ c: [l.naam, pct(l.rentePct), l.begin, l.verstrekt, -n(l.aflossing), l.eind, l.rente] })), { klasse: 'vol' }));
    for (const l of vord) controleer(`lening u/g ${l.naam}`, n(l.begin) + n(l.verstrekt) - n(l.aflossing), l.eind);
    for (const t of tekstLijst(teksten.ond?.[o.id]?.leningenUG, ctx)) delen.push(alinea(t));
  }
  // Voorraden
  if (n(b.voorraden) || n(b.onderhandenWerk) || n(bv?.voorraden) || n(bv?.onderhandenWerk)) {
    k('Voorraden');
    delen.push(postTabel([['voorraden', 'Voorraden'], ['onderhandenWerk', 'Onderhanden projecten']], b, bv, per.balansDetail, ctx.detailVorig, koppen, { totaalLabel: 'Totaal' }));
  }
  // Vorderingen
  const vordPosten = ACTIVA[1].groepen[1].posten;
  const vt = postTabel(vordPosten, b, bv, per.balansDetail, ctx.detailVorig, koppen, { totaalLabel: 'Totaal vorderingen' });
  if (vt) {
    k('Vorderingen');
    delen.push(vt);
    delen.push(alinea('De vorderingen hebben een looptijd korter dan een jaar.'));
  }
  // Rekening-courant groep
  const rc = Object.entries(per.rekeningCourant || {}).filter(([, x]) => n(x.begin) || n(x.eind) || n(x.mutaties) || n(x.afgerekend));
  if (rc.length) {
    k('Rekening-courant met groepsmaatschappijen');
    const kol = [{ kop: 'Groepsmaatschappij' }, { kop: 'Begin', bedrag: true, breedte: '24mm' }, { kop: 'Boekingen', bedrag: true, breedte: '24mm' }, { kop: 'Afgerekend via bank', bedrag: true, breedte: '28mm' }, { kop: 'Einde', bedrag: true, breedte: '24mm' }];
    delen.push(tabel(kol, rc.map(([id, x]) => ({ c: [ondVan(v, id)?.naam || id, x.begin, x.mutaties, -n(x.afgerekend), x.eind] })), { klasse: 'vol' }));
    for (const [id, x] of rc) controleer(`rc ${id}`, n(x.begin) + n(x.mutaties) - n(x.afgerekend), x.eind);
    delen.push(alinea('Een positief bedrag is een vordering op de groepsmaatschappij, een negatief bedrag een schuld. Onder boekingen vallen onder meer management fees, dividend en (bij een fiscale eenheid) de toegerekende vennootschapsbelasting. Over de rekening-courant wordt geen rente berekend; er zijn geen zekerheden gesteld.'));
  }
  const rcd = per.rekeningCourantDGA || {};
  if (n(rcd.begin) || n(rcd.eind)) {
    k('Rekening-courant bestuurder-aandeelhouder');
    const t = tekstLijst(teksten.ond?.[o.id]?.rcDGA, ctx);
    delen.push(alinea(`De rekening-courant met ${persoonNaam(v.aanvrager)} was aan het begin van het boekjaar ${euro(rcd.begin)} en aan het einde ${euro(rcd.eind)} (positief: vordering op de bestuurder).`));
    for (const x of t) delen.push(alinea(x));
  }
  // Liquide middelen
  if (n(b.liquideNietVrij)) {
    k('Liquide middelen');
    delen.push(alinea(`Van de liquide middelen staat ${euro(b.liquideNietVrij)} op een G-rekening. Dat bedrag is niet vrij beschikbaar. De rest staat ter vrije beschikking.`));
  } else if (n(b.liquideMiddelen)) {
    k('Liquide middelen');
    delen.push(alinea('De liquide middelen staan ter vrije beschikking.'));
  }
  // Eigen vermogen
  const ev = per.eigenVermogen;
  k(o.rechtsvorm === 'EZ' ? 'Ondernemingsvermogen' : 'Eigen vermogen');
  if (o.rechtsvorm === 'EZ') {
    const rijen = [{ c: ['Stand begin boekjaar', ev.begin] }, { c: ['Resultaat', ev.resultaat] }];
    if (n(ev.priveOpnamen)) rijen.push({ c: ['Privé-opnamen', -n(ev.priveOpnamen)] });
    if (n(ev.priveStortingen)) rijen.push({ c: ['Privé-stortingen', ev.priveStortingen] });
    rijen.push({ c: ['Stand einde boekjaar', ev.eind], s: 'eind' });
    delen.push(tabel([{ kop: 'Verloop ondernemingsvermogen' }, { kop: jaarLabel(per), bedrag: true, breedte: '30mm' }], rijen, { klasse: 'smal' }));
    controleer('ondernemingsvermogen', n(ev.begin) + n(ev.resultaat) - n(ev.priveOpnamen) + n(ev.priveStortingen) + n(ev.inbreng), ev.eind);
  } else {
    const comp = EV_POSTEN.filter(([key]) => n(ev.posten.begin[key]) || n(ev.posten.eind[key]));
    const kol = [{ kop: '' }, ...comp.map(([, label]) => ({ kop: label, bedrag: true })), { kop: 'Totaal', bedrag: true }];
    const d = (key) => n(ev.posten.eind[key]) - n(ev.posten.begin[key]);
    const rij = (label, f, s) => { const w = comp.map(([key]) => f(key)); return { c: [label, ...w, somL(w)], s }; };
    const rijen = [rij(n(ev.begin) || !n(ev.inbreng) ? 'Stand begin boekjaar' : 'Stand bij oprichting', (key) => n(ev.posten.begin[key]))];
    const winst = 'evWinstreserve';
    const overige = (key) => (key === winst ? d(key) - n(ev.resultaat) + n(ev.dividend) : d(key));
    if (comp.some(([key]) => key !== winst && d(key))) rijen.push(rij(n(ev.inbreng) ? 'Inbreng en storting' : 'Kapitaalstorting', (key) => (key === winst ? 0 : d(key))));
    rijen.push(rij('Resultaat boekjaar', (key) => (key === winst ? n(ev.resultaat) : 0)));
    if (n(ev.dividend)) rijen.push(rij('Dividend', (key) => (key === winst ? -n(ev.dividend) : 0)));
    if (comp.some(([key]) => key === winst && Math.abs(overige(key)) > 0.5)) rijen.push(rij('Overige mutaties', (key) => (key === winst ? overige(key) : 0)));
    rijen.push(rij('Stand einde boekjaar', (key) => n(ev.posten.eind[key]), 'eind'));
    if (!comp.some(([key]) => key === winst)) throw new Error(`${o.naam}: geen winstreserve in het eigen vermogen`);
    const evTabel = tabel(kol, rijen, { klasse: 'vol' });
    controleer('eigen vermogen', n(ev.begin) + n(ev.inbreng) + n(ev.storting) + n(ev.resultaat) - n(ev.dividend), ev.eind);
    const z = [];
    if (n(ev.posten.eind.evKapitaal)) z.push(`Het geplaatste en gestorte kapitaal is ${euro(ev.posten.eind.evKapitaal)}.`);
    if (n(ev.inbreng)) {
      // Bij oprichting zit de inbreng al in de beginstand (balans direct na de inbreng).
      const basis = n(ev.begin) ? ev.posten.begin : {};
      const kap = n(ev.posten.eind.evKapitaal) - n(basis.evKapitaal);
      const agio = n(ev.posten.eind.evAgio) - n(basis.evAgio);
      z.push(Math.abs(kap + agio - n(ev.inbreng)) < 1
        ? `Bij de inbreng is ${euro(ev.inbreng)} aan vermogen ingebracht: ${euro(kap)} als geplaatst kapitaal en ${euro(agio)} als agio.`
        : `Bij de inbreng is ${euro(ev.inbreng)} aan vermogen ingebracht.`);
    }
    if (n(ev.dividend)) {
      z.push(`In het boekjaar is ${euro(ev.dividend)} dividend uitgekeerd${ontvangersTekst(per.geldstromen)(v)}.`);
    }
    z.push('Het resultaat over het boekjaar is toegevoegd aan de overige reserves.');
    delen.push(`<div class="houd">${evTabel}${alineas(z)}</div>`);
  }
  // Voorzieningen
  const vzKeys = VZ_POSTEN.filter(([key]) => n(b[key]) || n(bv?.[key]));
  if (vzKeys.length) {
    k('Voorzieningen');
    const kol = [{ kop: 'Voorziening' }, { kop: ctx.kopVorigKort || 'Begin', bedrag: true, breedte: '28mm' }, { kop: 'Mutatie', bedrag: true, breedte: '24mm' }, { kop: koppen[0], bedrag: true, breedte: '28mm' }];
    delen.push(tabel(kol, vzKeys.map(([key, label]) => ({ c: [label, n(bv?.[key]), n(b[key]) - n(bv?.[key]), n(b[key])] })), { klasse: 'vol' }));
    for (const t of tekstLijst(teksten.ond?.[o.id]?.voorzieningen, ctx)) delen.push(alinea(t));
  }
  // Langlopende schulden
  const len = (per.leningen || []);
  if (len.length) {
    k('Leningen');
    const kol = [{ kop: 'Lening' }, { kop: 'Rente', breedte: '12mm' }, { kop: 'Begin', bedrag: true, breedte: '19mm' }, { kop: 'Opname', bedrag: true, breedte: '17mm' }, { kop: 'Aflossing', bedrag: true, breedte: '17mm' }, { kop: 'Einde', bedrag: true, breedte: '19mm' }, { kop: 'Binnen 1 jaar', bedrag: true, breedte: '17mm' }, { kop: 'Na 1 jaar', bedrag: true, breedte: '19mm' }];
    const rijen = len.map((l) => ({ c: [l.naam, pct(l.rentePct), l.begin, l.opname, -n(l.aflossing), l.eind, l.kortlopend, n(l.eind) - n(l.kortlopend)] }));
    if (len.length > 1) rijen.push({ c: ['Totaal', '', somL(len.map((l) => l.begin)), somL(len.map((l) => l.opname)), -somL(len.map((l) => l.aflossing)), somL(len.map((l) => l.eind)), somL(len.map((l) => l.kortlopend)), somL(len.map((l) => n(l.eind) - n(l.kortlopend)))], s: 'eind' });
    delen.push(tabel(kol, rijen, { klasse: 'vol' }));
    for (const l of len) controleer(`lening ${l.naam}`, n(l.begin) + n(l.opname) - n(l.aflossing), l.eind);
    const rente = somL(len.map((l) => l.rente));
    delen.push(alinea(`De rentelasten over deze leningen waren in het boekjaar ${euro(rente)}. Het deel dat binnen een jaar wordt afgelost, staat onder de kortlopende schulden als aflossingsverplichting.`));
    for (const t of tekstLijst(teksten.ond?.[o.id]?.leningen, ctx)) delen.push(alinea(t));
  }
  // Kortlopende schulden
  const kt = postTabel(KL_POSTEN, b, bv, per.balansDetail, ctx.detailVorig, koppen, { totaalLabel: 'Totaal kortlopende schulden' });
  if (kt) {
    k('Kortlopende schulden');
    delen.push(kt);
    if (n(b.klKrediet)) delen.push(alinea('De schulden aan kredietinstellingen zijn het opgenomen bedrag in rekening-courant bij de bank.'));
  }
  return delen.join('\n');
}

function nietInBalansSectie(ctx) {
  const { v, o, per, teksten } = ctx;
  const z = [...tekstLijst(teksten.ond?.[o.id]?.nietInBalans, ctx)];
  if (per.belasting?.fiscaleEenheid) {
    const moeder = ondVan(v, per.belasting.eenheid.moeder);
    if (ctx.soort === 'geconsolideerd') z.push(`${moeder.naam} vormt met haar dochters een fiscale eenheid voor de vennootschapsbelasting. Elke vennootschap in de fiscale eenheid is hoofdelijk aansprakelijk voor de vennootschapsbelasting van de hele fiscale eenheid.`);
    else if (moeder.id === o.id) z.push('De vennootschap is moedermaatschappij van de fiscale eenheid voor de vennootschapsbelasting. Zij en haar dochters zijn hoofdelijk aansprakelijk voor de vennootschapsbelasting van de hele fiscale eenheid.');
    else z.push(`De vennootschap maakt deel uit van de fiscale eenheid voor de vennootschapsbelasting met ${moeder.naam} als moedermaatschappij. Daardoor is zij hoofdelijk aansprakelijk voor de vennootschapsbelasting van de hele fiscale eenheid.`);
  }
  if (!z.length) z.push('Er zijn geen niet in de balans opgenomen verplichtingen van betekenis.');
  return z.length > 1 ? `<ul>${z.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : alinea(z[0]);
}

function vwPostTabel(posten, vwNu, vwV, detNu, detV, koppen, totaalLabel) {
  const kol = [{ kop: '' }, { kop: koppen[0], bedrag: true, breedte: '30mm' }];
  if (vwV) kol.push({ kop: koppen[1], bedrag: true, breedte: '30mm' });
  const rijen = [];
  for (const [k, label] of posten) {
    const a = typeof k === 'function' ? k(vwNu) : n(vwNu[k]);
    const bb = vwV ? (typeof k === 'function' ? k(vwV) : n(vwV[k])) : 0;
    if (!a && !bb) continue;
    rijen.push({ c: vwV ? [label, a, bb] : [label, a] });
    if (typeof k === 'string') {
      const delen = [...new Set([...Object.keys(detNu?.[k] || {}), ...Object.keys(detV?.[k] || {})])];
      if (delen.length > 1) for (const d of delen) rijen.push({ c: vwV ? [detailLabel(k, d), n(detNu?.[k]?.[d]), n(detV?.[k]?.[d])] : [detailLabel(k, d), n(detNu?.[k]?.[d])], s: 'det' });
    }
  }
  if (!rijen.length) return '';
  if (totaalLabel && rijen.filter((r) => r.s !== 'det').length > 1) {
    const t = (vw) => somL(posten.map(([k]) => (typeof k === 'function' ? k(vw) : n(vw[k]))));
    rijen.push({ c: vwV ? [totaalLabel, t(vwNu), t(vwV)] : [totaalLabel, t(vwNu)], s: 'eind' });
  }
  return tabel(kol, rijen, { klasse: 'smal' });
}

function toelichtingVW(ctx) {
  const { v, o, per, vorig } = ctx;
  const vw = per.vw;
  const vwV = vorig?.vw;
  const koppen = [kolomkop.periode(per), vorig ? kolomkop.periode(vorig) : ''];
  const delen = [];
  const k = (t) => delen.push(`<h2>${esc(t)}</h2>`);
  k('Netto-omzet');
  delen.push(vwPostTabel([['omzet', 'Netto-omzet'], ['overigeOpbrengsten', 'Overige bedrijfsopbrengsten']], vw, vwV, per.vwDetail, vorig?.vwDetail, koppen));
  if (vwV && isVolJaar(per) && isVolJaar(vorig) && n(vwV.omzet)) {
    const d = Math.round(((n(vw.omzet) - n(vwV.omzet)) / n(vwV.omzet)) * 1000) / 10;
    delen.push(alinea(`De netto-omzet is ${d >= 0 ? 'gestegen' : 'gedaald'} met ${String(Math.abs(d)).replace('.', ',')}% ten opzichte van het vorige boekjaar.`));
  }
  const pers = vwPostTabel([['lonen', 'Lonen en salarissen personeel'], ['salarisDGA', ctx.salarisLabel], ['socialeLasten', 'Sociale lasten'], ['pensioenlasten', 'Pensioenlasten']], vw, vwV, per.vwDetail, vorig?.vwDetail, koppen, 'Totaal personeelskosten');
  if (pers) {
    k('Personeelskosten');
    delen.push(pers);
    const z = [];
    if (o.medewerkers) z.push(`Gemiddeld waren er ${o.medewerkers} medewerkers in dienst${o.rechtsvorm === 'EZ' ? '' : ', de bestuurder niet meegerekend'}.`);
    const eigenPers = tekstLijst(ctx.teksten.ond?.[o.id]?.personeel, ctx);
    if (eigenPers.length) z.push(...eigenPers);
    else if (n(vw.salarisDGA)) z.push(ctx.salarisLabel.startsWith('Management fee') ? `De bestuurder is niet in dienst van de vennootschap. ${ctx.salarisLabel.replace('Management fee', 'De management fee wordt gefactureerd door')}; het bedrag is ${euro(vw.salarisDGA)}.` : `Het salaris van de bestuurder is ${euro(vw.salarisDGA)}.`);
    if (n(vw.pensioenlasten) && n(ctx.bNu.vzODV)) z.push('Onder de pensioenlasten valt de jaarlijkse oprenting van de oudedagsverplichting.');
    if (z.length) delen.push(alineas(z));
  }
  const va = per.vasteActiva || {};
  const vaV = vorig?.vasteActiva || null;
  const afsKeys = [...new Set([...Object.keys(va), ...Object.keys(vaV || {})])].filter((key) => n(va[key]?.afschrijvingen) || n(vaV?.[key]?.afschrijvingen));
  const afs = afsKeys.map((key) => [key, va[key] || {}]);
  if (afs.length) {
    k('Afschrijvingen');
    const metV = !!(vorig && vaV);
    const rij = afsKeys.map((key) => ({ c: metV ? [POST_LABEL[key] || key, n(va[key]?.afschrijvingen), n(vaV[key]?.afschrijvingen)] : [POST_LABEL[key] || key, n(va[key]?.afschrijvingen)] }));
    if (afs.length > 1) rij.push({ c: metV ? ['Totaal afschrijvingen', somL(afsKeys.map((key) => va[key]?.afschrijvingen)), somL(afsKeys.map((key) => vaV[key]?.afschrijvingen))] : ['Totaal afschrijvingen', somL(afsKeys.map((key) => va[key]?.afschrijvingen))], s: 'eind' });
    const kolA = [{ kop: '' }, { kop: koppen[0], bedrag: true, breedte: '30mm' }];
    if (metV) kolA.push({ kop: koppen[1], bedrag: true, breedte: '30mm' });
    delen.push(tabel(kolA, rij, { klasse: 'smal' }));
    if (metV) controleer('afschrijvingen vorig', somL(afsKeys.map((key) => vaV[key]?.afschrijvingen)), n(vwV.afschrijvingIVA) + n(vwV.afschrijvingMVA));
    controleer('afschrijvingen', somL(afs.map(([, x]) => x.afschrijvingen)), n(vw.afschrijvingIVA) + n(vw.afschrijvingMVA));
  }
  const ok = vwPostTabel([['huisvesting', 'Huisvestingskosten'], ['autokosten', 'Auto- en transportkosten'], ['verkoopkosten', 'Verkoopkosten'], ['kantoorkosten', 'Kantoorkosten'], ['algemeneKosten', 'Algemene kosten'], ['overigeKosten', 'Overige bedrijfskosten']], vw, vwV, per.vwDetail, vorig?.vwDetail, koppen, 'Totaal overige bedrijfskosten');
  if (ok) { k('Overige bedrijfskosten'); delen.push(ok); }
  const fin = vwPostTabel([['financieleBaten', 'Financiële baten'], [(x) => -n(x.financieleLasten), 'Financiële lasten']], vw, vwV, per.vwDetail, vorig?.vwDetail, koppen, 'Saldo financiële baten en lasten');
  if (fin) {
    k('Financiële baten en lasten');
    delen.push(fin);
    const z = [];
    const rl = (per.leningen || []).filter((l) => n(l.rente));
    if (rl.length) z.push(`De financiële lasten bestaan uit rente op ${rl.map((l) => `${l.naam.charAt(0).toLowerCase() + l.naam.slice(1)} (${euro(l.rente)})`).join(', ')}${Math.abs(somL(rl.map((l) => l.rente)) - n(vw.financieleLasten)) > 0.5 ? ' en overige rente en bankkosten' : ''}.`);
    const rv = (per.vorderingen || []).filter((l) => n(l.rente));
    if (rv.length) z.push(`Onder de financiële baten valt rente op verstrekte leningen: ${rv.map((l) => `${euro(l.rente)}`).join(', ')}.`);
    if (n(per.vwDetail?.financieleBaten?.dividend)) z.push(`Ontvangen dividend: ${euro(per.vwDetail.financieleBaten.dividend)}.`);
    if (z.length) delen.push(alineas(z));
  }
  const bijz = vwPostTabel([['bijzondereBaten', 'Bijzondere baten'], [(x) => -n(x.bijzondereLasten), 'Bijzondere lasten']], vw, vwV, per.vwDetail, vorig?.vwDetail, koppen, 'Saldo bijzondere baten en lasten');
  if (bijz) {
    k('Bijzondere baten en lasten');
    delen.push(bijz);
    for (const t of tekstLijst(ctx.teksten.ond?.[o.id]?.bijzonder, ctx)) delen.push(alinea(t));
  }
  if (n(vw.vpb) || n(vwV?.vpb)) {
    k(o.land === 'NL' ? 'Vennootschapsbelasting' : 'Belastingen naar de winst');
    const eff = n(per.totalen.vw.RVB) ? Math.round((n(vw.vpb) / n(per.totalen.vw.RVB)) * 1000) / 10 : 0;
    delen.push(alinea(`De belasting over het boekjaar is ${euro(vw.vpb)}${n(per.totalen.vw.RVB) > 0 ? `. Dat is ${String(eff).replace('.', ',')}% van het resultaat vóór belastingen` : ''}. De berekening staat bij de fiscale positie in het rapport.`));
  }
  const dn = (per.deelnemingen || []).filter((d) => n(d.resultaat));
  if (dn.length) {
    k('Resultaat deelnemingen');
    const rij = dn.map((d) => ({ c: [d.naam, d.resultaat] }));
    if (dn.length > 1) rij.push({ c: ['Totaal', somL(dn.map((d) => d.resultaat))], s: 'eind' });
    delen.push(tabel([{ kop: '' }, { kop: koppen[0], bedrag: true, breedte: '30mm' }], rij, { klasse: 'smal' }));
    controleer('resultaat deelnemingen', somL(dn.map((d) => d.resultaat)), vw.resultaatDeelnemingen);
  }
  // Transacties met verbonden partijen
  const g = per.geldstromen || {};
  const tr = [];
  const naam = (id) => ondVan(v, id)?.naam || id;
  for (const [id, x] of Object.entries(g.feeOntvangen || {})) tr.push([`Management fee gefactureerd aan ${naam(id)}`, x]);
  for (const [id, x] of Object.entries(g.feeBetaald || {})) tr.push([`Management fee betaald aan ${naam(id)}`, -x]);
  for (const [id, x] of Object.entries(g.huurOntvangen || {})) tr.push([`Huur ontvangen van ${naam(id)}`, x]);
  for (const [id, x] of Object.entries(g.huurBetaald || {})) tr.push([`Huur betaald aan ${naam(id)}`, -x]);
  for (const f of (v.stromen[String(per.sleutel)] || [])) {
    if (f.soort === 'goederen' && f.van === o.id) tr.push([`${f.omschrijving || 'Leveringen'} aan ${naam(f.naar)}`, f.bedrag]);
    if (f.soort === 'goederen' && f.naar === o.id) tr.push([`${f.omschrijving || 'Inkoop'} van ${naam(f.van)}`, -f.bedrag]);
    if (f.soort === 'rente' && f.van === o.id) tr.push([`Rente ontvangen van ${naam(f.naar)}`, f.bedrag]);
    if (f.soort === 'rente' && f.naar === o.id) tr.push([`Rente betaald aan ${naam(f.van)}`, -f.bedrag]);
  }
  for (const [id, x] of Object.entries(g.dividendOntvangen || {})) tr.push([`Dividend ontvangen van ${naam(id)}`, x]);
  for (const [id, x] of Object.entries(g.dividendBetaaldIntern || {})) tr.push([`Dividend uitgekeerd aan ${naam(id)}`, -x]);
  for (const x of g.dividendExtern || []) tr.push([`Dividend uitgekeerd aan ${x.naam}${x.dga ? ' (DGA)' : ''}`, -x.bedrag]);
  for (const [l, x] of (typeof ctx.teksten.ond?.[o.id]?.transacties === 'function' ? ctx.teksten.ond[o.id].transacties(ctx) : [])) tr.push([l, x]);
  if (n(vw.salarisDGA) && !ctx.salarisFee) tr.push([`Salaris ${persoonNaam(v.aanvrager)} (bestuurder)`, -n(vw.salarisDGA)]);
  if (tr.length) {
    k('Transacties met verbonden partijen');
    delen.push(tabel([{ kop: 'Transactie' }, { kop: koppen[0], bedrag: true, breedte: '30mm' }], tr.map(([l, x]) => ({ c: [l, x] })), { klasse: 'vol' }));
    delen.push(alinea('Positief: ontvangen of opbrengst. Negatief: betaald of kosten. Dividend loopt via het eigen vermogen en niet via de winst-en-verliesrekening, behalve het ontvangen dividend van deelnemingen die niet tegen nettovermogenswaarde staan.'));
  }
  return delen.join('\n');
}

function naBalansdatumSectie(ctx) {
  const { v, o, per, teksten, volgend } = ctx;
  const z = [...tekstLijst(teksten.ond?.[o.id]?.naBalansdatum?.[per.sleutel], ctx)];
  if (volgend && o.rechtsvorm !== 'EZ' && n(volgend.eigenVermogen?.dividend) && !gebroken(per)) {
    const g = volgend.geldstromen || {};
    z.push(`De directie heeft voorgesteld om ${euro(volgend.eigenVermogen.dividend)} dividend uit te keren${ontvangersTekst(g)(v)}. De algemene vergadering heeft dit voorstel op ${datum(documentData(per, 'enkelvoudig').vaststelling)} aangenomen. Dit dividend is niet in deze jaarrekening verwerkt.`);
  }
  if (!z.length) z.push('Na de balansdatum hebben zich geen gebeurtenissen voorgedaan die van belang zijn voor het inzicht in deze jaarrekening.');
  return z.length > 1 ? `<ul>${z.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : alinea(z[0]);
}

function vaststellingSectie(ctx) {
  const { o, per, soort } = ctx;
  const d = documentData(per, soort);
  const z = [];
  if (soort === 'tussentijds') z.push(`Deze tussentijdse cijfers zijn opgesteld door de directie op ${datum(d.opmaak)}.`);
  else if (o.rechtsvorm === 'EZ') z.push(`De jaarrekening is opgemaakt door de ondernemer op ${datum(d.opmaak)}.`);
  else {
    z.push(`De directie heeft de jaarrekening opgemaakt op ${datum(d.opmaak)}.`);
    z.push(`De algemene vergadering heeft de jaarrekening vastgesteld op ${datum(d.vaststelling)}. Het resultaat over het boekjaar is toegevoegd aan de overige reserves.`);
  }
  const wie = bestuurVan(ctx);
  return alineas(z) + `<table class="handtekening"><tr><td>${esc(plaatsVan(o))}, ${esc(datum(d.opmaak))}</td></tr><tr><td><strong>${esc(wie)}</strong></td></tr><tr><td class="klein">Fictieve bestuurder. Dit oefendocument is niet ondertekend.</td></tr></table>`;
}

// ---------------------------------------------------------------------------
// Document: enkelvoudige jaarrekening of tussentijdse cijfers
// ---------------------------------------------------------------------------
export function bouwContext({ m, v, o, y, soort, teksten }) {
  const per = periodeVan(o, y);
  if (!per) throw new Error(`${o.naam}: geen periode ${y}`);
  const vorig = periodeVan(o, y - 1);
  const volgend = periodeVan(o, y + 1);
  const ctx = { m, v, o, per, vorig, volgend, soort, teksten, ez: o.rechtsvorm === 'EZ' };
  const vb = vergelijkBalans(ctx);
  ctx.bNu = presentatie(per.balans, { vzDeelneming: negDeelnemingen(per.deelnemingen, 'eind') });
  ctx.bVorig = vb ? presentatie(vb.b, { vzDeelneming: negDeelnemingen(per.deelnemingen, 'begin') }) : null;
  ctx.totVorig = vb?.tot || null;
  ctx.kopVorig = vb?.kop || null;
  // Kolomkop voor de toelichtingstabellen: datum, bij een openingsbalans met de toevoeging op een eigen regel.
  ctx.kopVorigKort = vb ? vb.kop.replace(/<span[^>]*>|<\/span>/g, '') : null;
  ctx.detailVorig = vorig ? vorig.balansDetail : per.beginBalansDetail;
  ctx.salarisLabel = salarisLabel(v, o, per, teksten);
  ctx.salarisFee = /fee/i.test(ctx.salarisLabel);
  return ctx;
}

export function titelVan(ctx) {
  if (ctx.soort === 'tussentijds') return `Tussentijdse cijfers ${ctx.per.tot.slice(0, 4)}`;
  return `Jaarrekening ${jaarLabel(ctx.per)} (enkelvoudig)`;
}

export function omslagGegevens(ctx, extra = []) {
  const { v, o } = ctx;
  return [[REGNR[o.land || 'NL'], o.kvk], ['Oefendossier ZIB', `${v.nummer} (${persoonNaam(v.aanvrager)})`], ...extra];
}

const ONDER_OMSLAG = (ctx) => `<strong>Fictief oefendocument voor ZIB.</strong> Dit document hoort bij oefendossier ${esc(ctx.v.nummer)}. De onderneming, de personen en alle bedragen zijn verzonnen. Er is geen accountant bij betrokken: dit document bevat geen samenstellingsverklaring, beoordelingsverklaring of controleverklaring.`;

function adresRegels(o) {
  return (o.adres || '').split(', ');
}

export function enkelvoudigHtml(ctx, toc) {
  const { o, per } = ctx;
  const titel = titelVan(ctx);
  const tuss = ctx.soort === 'tussentijds';
  const periodeZin = tuss ? `${datum(per.van)} tot en met ${datum(per.tot)}` : `boekjaar ${periodeTekst(per)}`;
  const balansTitel = `Balans per ${datum(per.tot)}`;
  const vwTitel = tuss ? `Winst-en-verliesrekening ${datum(per.van)} tot en met ${datum(per.tot)}` : `Winst-en-verliesrekening over ${per.maanden === 12 ? jaarLabel(per) : periodeTekst(per)}`;
  const ksTitel = `Kasstroomoverzicht over ${per.maanden === 12 ? jaarLabel(per) : periodeTekst(per)}`;
  const items = tuss
    ? [{ nr: 1, titel: 'Toelichting bij de tussentijdse cijfers' }, { nr: 2, titel: 'Algemeen' }, { nr: 3, titel: balansTitel }, { nr: 4, titel: vwTitel }, { nr: 5, titel: 'Toelichting op de balans' }, { nr: 6, titel: 'Opstelling' }]
    : [{ deel: 'Rapport' }, { nr: 1, titel: 'Opdracht en verantwoording' }, { nr: 2, titel: 'Algemeen' }, { nr: 3, titel: 'Fiscale positie' },
      { deel: 'Jaarrekening' }, { nr: 4, titel: balansTitel }, { nr: 5, titel: vwTitel }, { nr: 6, titel: ksTitel }, { nr: 7, titel: 'Toelichting algemeen' },
      { nr: 8, titel: 'Grondslagen voor waardering en resultaatbepaling' }, { nr: 9, titel: 'Toelichting op de balans' }, { nr: 10, titel: 'Niet in de balans opgenomen verplichtingen' },
      { nr: 11, titel: 'Toelichting op de winst-en-verliesrekening' }, { nr: 12, titel: 'Gebeurtenissen na balansdatum' }, { nr: 13, titel: 'Vaststelling' }];
  const koppenBalans = [kolomkop.balans(per.tot), ctx.kopVorig];
  const bal = balansStaten({ nu: ctx.bNu, vorig: ctx.bVorig, totNu: per.totalen.balans, totVorig: ctx.totVorig, koppen: koppenBalans, ez: ctx.ez, llLabel: llLabelVan(per.balansDetail, ctx.detailVorig) });
  const vwKoppen = [kolomkop.periode(per), ctx.vorig ? kolomkop.periode(ctx.vorig) : null];
  const vw = vwStaat({ vwNu: per.vw, vwV: ctx.vorig?.vw || null, totNu: per.totalen.vw, totV: ctx.vorig?.totalen.vw, koppen: vwKoppen, ez: ctx.ez, land: o.land, salarisLabel: ctx.salarisLabel });
  const sec = (nr, titelTekst, inhoud, { nieuw = true, sub } = {}) => `<section class="${nieuw ? 'nieuw' : ''}">${sub ? `<div class="deel">${esc(sub)}</div>` : ''}${kop(1, nr, titelTekst, toc)}${inhoud}</section>`;
  const balansDelen = `<section class="nieuw"><div class="deel">Jaarrekening</div>${kop(1, tuss ? 3 : 4, balansTitel, toc)}<p class="grijs">${tuss ? '(niet gecontroleerd)' : '(na verwerking van het resultaat)'}</p><h2>Activa</h2>${bal.activa}</section>
<section class="nieuw"><h1>${esc(balansTitel)}</h1><p class="grijs">${tuss ? '(niet gecontroleerd)' : '(na verwerking van het resultaat)'}</p><h2>Passiva</h2>${bal.passiva}</section>`;
  let body = omslag({ naam: o.naam, adresRegels: adresRegels(o), titel, periode: periodeZin, gegevens: omslagGegevens(ctx), onder: ONDER_OMSLAG(ctx) });
  body += inhoudsopgave(items, toc);
  if (tuss) {
    body += sec(1, 'Toelichting bij de tussentijdse cijfers', tussentijdsToelichting(ctx), { sub: 'Tussentijdse cijfers' });
    body += sec(2, 'Algemeen', algemeenSectie(ctx), { nieuw: false });
    body += balansDelen;
    body += sec(4, vwTitel, `<p class="grijs">(niet gecontroleerd)</p>${vw}`);
    body += sec(5, 'Toelichting op de balans', tussentijdsBalans(ctx));
    body += sec(6, 'Opstelling', vaststellingSectie(ctx), { nieuw: false });
  } else {
    body += sec(1, 'Opdracht en verantwoording', opdrachtSectie(ctx), { sub: 'Rapport' });
    body += sec(2, 'Algemeen', algemeenSectie(ctx));
    body += sec(3, 'Fiscale positie', fiscaleSectie(ctx));
    body += balansDelen;
    body += sec(5, vwTitel, vw);
    const ksKoppen = [kolomkop.periode(per), ctx.vorig ? kolomkop.periode(ctx.vorig) : null];
    const ks = kasstroomStaat({ ksNu: per.kasstroom, ksV: ctx.vorig?.kasstroom || null, koppen: ksKoppen, ez: ctx.ez, beginLabel: o.inbreng && per.van === o.startdatum ? 'Liquide middelen bij de inbreng' : undefined });
    const krediet = n(per.balans.klKrediet) || n(ctx.bVorig?.klKrediet);
    body += sec(6, ksTitel, ks + (krediet ? '<p class="voetnoot">De liquide middelen zijn hier verminderd met de schulden aan kredietinstellingen in rekening-courant.</p>' : ''));
    body += sec(7, 'Toelichting algemeen', toelichtingAlgemeen(ctx));
    body += sec(8, 'Grondslagen voor waardering en resultaatbepaling', grondslagenSectie(ctx));
    body += sec(9, 'Toelichting op de balans', toelichtingBalans(ctx));
    body += sec(10, 'Niet in de balans opgenomen verplichtingen', nietInBalansSectie(ctx), { nieuw: false });
    body += sec(11, 'Toelichting op de winst-en-verliesrekening', toelichtingVW(ctx));
    body += sec(12, 'Gebeurtenissen na balansdatum', naBalansdatumSectie(ctx));
    body += sec(13, 'Vaststelling', vaststellingSectie(ctx), { nieuw: false });
  }
  return document({ titel: `${o.naam} - ${titel}`, kopLinks: o.naam, kopRechts: titel, body });
}

// ---------------------------------------------------------------------------
// Tussentijdse cijfers
// ---------------------------------------------------------------------------
function tussentijdsToelichting(ctx) {
  const { o, per, vorig, teksten } = ctx;
  const z = [
    `Deze cijfers geven de stand per ${datum(per.tot)} en het resultaat over ${periodeTekst(per)} (${maandenTekst(per.maanden)}). De directie heeft ze opgesteld uit de administratie.`,
    'De cijfers zijn niet gecontroleerd en niet beoordeeld door een accountant. Er zijn geen volledige eindejaarsboekingen gedaan. De vennootschapsbelasting is een schatting over het resultaat tot en met deze datum.',
    `Naast de balans per ${datum(per.tot)} staat de balans per ${datum(vorig.tot)}. Naast de winst-en-verliesrekening over ${maandenTekst(per.maanden)} staan de cijfers over het hele boekjaar ${jaarLabel(vorig)} (${maandenTekst(vorig.maanden)}). Reken de tussentijdse cijfers dus niet zonder meer door naar een heel jaar.`,
    'Dit document is fictief oefenmateriaal voor ZIB. Er is geen accountant bij betrokken.',
  ];
  if (o.rechtsvorm === 'EZ') z[1] = 'De cijfers zijn niet gecontroleerd en niet beoordeeld door een accountant. Er zijn geen volledige eindejaarsboekingen gedaan.';
  const extra = tekstLijst(teksten.ond?.[o.id]?.tussentijds, ctx);
  return alineas(z) + (extra.length ? `<h2>Bijzonderheden</h2>${alineas(extra)}` : '');
}

function tussentijdsBalans(ctx) {
  const { v, o, per } = ctx;
  const ev = per.eigenVermogen;
  const delen = [];
  delen.push('<h2>Verloop eigen vermogen</h2>');
  const rijen = [{ c: [`Stand ${datum(ctx.vorig.tot)}`, ev.begin] }, { c: [`Resultaat ${periodeTekst(per)}`, ev.resultaat] }];
  if (n(ev.dividend)) rijen.push({ c: ['Dividend', -n(ev.dividend)] });
  if (n(ev.storting) || n(ev.inbreng)) rijen.push({ c: ['Kapitaalstorting', n(ev.storting) + n(ev.inbreng)] });
  if (n(ev.priveOpnamen)) rijen.push({ c: ['Privé-opnamen', -n(ev.priveOpnamen)] });
  rijen.push({ c: [`Stand ${datum(per.tot)}`, ev.eind], s: 'eind' });
  delen.push(tabel([{ kop: '' }, { kop: 'Bedrag', bedrag: true, breedte: '30mm' }], rijen, { klasse: 'smal' }));
  controleer('ev tussentijds', n(ev.begin) + n(ev.resultaat) - n(ev.dividend) + n(ev.storting) + n(ev.inbreng) - n(ev.priveOpnamen) + n(ev.priveStortingen), ev.eind);
  if (n(ev.dividend)) {
    delen.push(alinea(`In de algemene vergadering van juni ${per.tot.slice(0, 4)} is ${euro(ev.dividend)} dividend vastgesteld en uitgekeerd${ontvangersTekst(per.geldstromen)(v)}.`));
  }
  const dn = per.deelnemingen || [];
  if (dn.length) {
    delen.push('<h2>Deelnemingen</h2>');
    delen.push(tabel([{ kop: 'Deelneming' }, { kop: 'Belang', breedte: '14mm' }, { kop: 'Begin', bedrag: true }, { kop: 'Resultaat', bedrag: true }, { kop: 'Dividend', bedrag: true }, { kop: 'Overig', bedrag: true }, { kop: 'Einde', bedrag: true }],
      dn.map((d) => ({ c: [d.naam, pct(d.pctNu), d.begin, d.resultaat, -n(d.dividend), n(d.storting) - n(d.verkocht), d.eind] })), { klasse: 'vol' }));
  }
  const len = per.leningen || [];
  if (len.length) {
    delen.push('<h2>Leningen</h2>');
    delen.push(tabel([{ kop: 'Lening' }, { kop: 'Rente', breedte: '13mm' }, { kop: 'Begin', bedrag: true }, { kop: 'Opname', bedrag: true }, { kop: 'Aflossing', bedrag: true }, { kop: 'Stand', bedrag: true }],
      len.map((l) => ({ c: [l.naam, pct(l.rentePct), l.begin, l.opname, -n(l.aflossing), l.eind] })), { klasse: 'vol' }));
  }
  const rcd = per.rekeningCourantDGA || {};
  if (n(rcd.begin) || n(rcd.eind)) delen.push(alinea(`De rekening-courant met ${persoonNaam(v.aanvrager)} staat per ${datum(per.tot)} op ${euro(rcd.eind)} (begin boekjaar ${euro(rcd.begin)}).`));
  const vord = per.vorderingen || [];
  for (const l of vord) delen.push(alinea(`${l.naam}: stand ${euro(l.eind)} (begin boekjaar ${euro(l.begin)}).`));
  for (const t of tekstLijst(ctx.teksten.ond?.[o.id]?.tussentijdsBalans, ctx)) delen.push(alinea(t));
  return delen.join('\n');
}

// Hulpjes voor de geconsolideerde jaarrekening (pdf-geconsolideerd.mjs).
export {
  n, somK, somL, controleer, REGNR, ACTIVA, EV_POSTEN, VZ_POSTEN, LL_POSTEN, KL_POSTEN, presentatie, kerncijfers, bestuurVan, tekstLijst,
  grondslagenSectie, bewegingsTabel, postTabel, vwPostTabel, nietInBalansSectie, vaststellingSectie, adresRegels, ONDER_OMSLAG,
  plaatsVan, maandenTekst, isVolJaar, gebroken, detailLabel,
};
