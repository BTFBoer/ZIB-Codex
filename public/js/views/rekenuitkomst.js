import { heeftBalans, heeftBedrag } from '../engine/financieel.js';
import { esc, fmt, gemiddelde } from '../util.js';
import { heeftControleperiode, kerninvoerPad } from './kerninvoer.js';
import { icoon, pil } from './ui.js';
import { rekenbedragLabel } from './uitkomst.js';
import { renderDossierVaststelling } from './rekenvaststelling.js';
import { redenOpenInkomen } from '../engine/reken-invoer.js';
import { renderOntbrekendeBronvelden } from './bronvelden.js';

const LEEG = '—';
const geld = (v) => Number.isFinite(v) ? fmt.eur(v, Number.isInteger(v) ? 0 : 2) : LEEG;
const opmaak = (v, fn) => Number.isFinite(v) ? fn(v) : LEEG;
const gem = (lijst) => lijst.length && lijst.every(Number.isFinite) ? gemiddelde(lijst) : null;
const samen = (...bedragen) => {
  const bekend = bedragen.filter(Number.isFinite);
  return bekend.length ? bekend.reduce((som, v) => som + v, 0) : null;
};

function kolom(label, toelichting = '') {
  return `<th scope="col" class="num">${esc(label)}${toelichting ? `<small>${esc(toelichting)}</small>` : ''}</th>`;
}

function geldcel(v, klasse = '', kop = '') {
  return `<td${kop ? ` data-kop="${esc(kop)}"` : ''} class="num${klasse ? ` ${klasse}` : ''}">${esc(geld(v))}</td>`;
}

function bronJaar(d, a, jaar) {
  return d.ondernemingen?.find((o) => o.id === a.id)?.jaren?.[jaar];
}

function heeftJaarinkomen(a, jaar) {
  const j = a.jaren?.[jaar];
  if (!j?.actief || j.inkomen?.bron === 'ROW') return false;
  if (a.soort === 'VPB') return heeftBedrag(j.ibOnd?.loon) || heeftBedrag(j.vwRuw?.salarisDGA);
  return heeftBedrag(j.ibOnd?.sfw) || j.heeftResultaatinvoer;
}

function box2Posten(r, a, p, dividend) {
  const b = a.box2;
  if (a.meenemen === false || a.geconsolideerd || a.soort !== 'VPB') return [];
  const post = (label, jaar, gemiddelde, gecorrigeerd, uitleg = '') => ({ label, jaar, gemiddelde, gecorrigeerd, uitleg });
  if (r.beleid) {
    const { box1, box2, indicatie, indicatieBron } = r.beleid;
    const grondslag = r.beleid.berekendToetsinkomen ?? indicatie;
    if (indicatieBron === 'nhg-referentie' || !Number.isFinite(grondslag)) return [];
    const eigenPosten = (r.beleid.box2Posten || []).filter((x) => x.id === a.id);
    if (eigenPosten.length) return eigenPosten.map((x) => post(`Box 2 · ${x.label.toLowerCase()}`, (y) => x.perJaar[y] ?? null,
      gem(r.T.map((y) => x.perJaar[y])), x.bedrag, Number.isFinite(x.voorBegrenzing)
        ? `Bijdrage na begrenzing (vóór begrenzing ${geld(x.voorBegrenzing)})` : 'Bijdrage aan de berekende indicatie'));
    if (r.ondernemingen.length !== 1 || ![box1, box2].every(Number.isFinite) || !box2 || Math.abs(box1 + box2 - grondslag) >= 0.01) return [];
    return [post(r.kader === 'ING' ? 'Box 2 · uitkeerbare winst' : 'Box 2 · berekende indicatie', () => null, null, box2, 'Bijdrage aan de berekende indicatie')];
  }
  if (!p || p.nul) return [];
  const ontvangen = (y) => a.jaren[y]?.actief && heeftBedrag(a.jaren[y].ibOnd?.dividend) ? Number(a.jaren[y].ibOnd.dividend) : null;
  const nihilOf = (bedrag) => b?.toegestaan === false || b?.afwijkend ? 0 : bedrag;
  if (b?.model === 'ASN') {
    if (b.minderheid) return [post('Box 2 · dividend minderheidsbelang', ontvangen, b.gemDividend, b.totaal, 'Terugkerend dividend aan de aanvrager')];
    const waarde = (waarden, y) => a.jaren[y]?.actief ? waarden?.[r.T.indexOf(y)] ?? null : null;
    return [
      post('Box 2 · dividend', (y) => Number.isFinite(ontvangen(y)) ? waarde(b.divDeel, y) : null, b.gemDividend, nihilOf(b.gemDividend), 'Dividend aan de aanvrager, begrensd per toetsjaar'),
      post('Box 2 · winst na Vpb', (y) => a.jaren[y]?.heeftResultaatinvoer ? waarde(b.winstDeel, y) : null, b.gemWinst, nihilOf(b.winstNaDbt), 'Winstaandeel vóór en na de dubbele balanstoets'),
    ];
  }
  if (b?.model === 'OPT') {
    return [{ ...post('Box 2 · winstaandeel', (y) => a.jaren[y]?.actief && r.T.includes(y) ? b.P?.[y] : null, b.gemP, p.box2, 'Gewogen aandeel in de eigen winst na Vpb, begrensd op de uitkeerbare ruimte'), extrapolatie: b.P?.[r.C] }];
  }
  if (!b) return p.dividendPerJaar
    ? [post('Box 2 · dividend minderheidsbelang', (y) => p.dividendPerJaar[y], gem(r.T.map((y) => p.dividendPerJaar[y])), p.box2, 'Dividend met aangetoond trackrecord')]
    : [];
  if (b.holding) return [post('Box 2 · dividend holdingroute', (y) => b.holding.perJaar[y], b.holding.gemiddelde, p.box2, 'Dividend uit minderheidsdeelnemingen, getoetst bij de holding')];
  const abn = r.familie === 'ABN';
  const uit = [];
  if ((abn || ['route1', 'combinatie'].includes(b.route)) && (!a.isDeelneming || r.T.some((y) => ontvangen(y) > 0))) {
    const perJaar = p.dividendPerJaar ? (y) => Number.isFinite(ontvangen(y)) ? p.dividendPerJaar[y] ?? null : null : abn ? dividend : ontvangen;
    uit.push(post('Box 2 · dividend', perJaar, gem(r.T.map(perJaar)), b.dividendInTotaal ? p.dividendToets : nihilOf(abn ? p.uitgekeerdDividend : b.route1),
      b.dividendInTotaal ? 'Meegewogen dividend na het eventuele combinatieplafond' : 'Uitgekeerd dividend aan de aanvrager'));
  }
  if (b.overwinstMeenemen || ['route2', 'combinatie'].includes(b.route)) {
    const ow = b.overwinst;
    // De winstreserve is een grondslag op BV-niveau. Belang en afslag zitten al in het berekende toetsbedrag.
    const perJaar = (y) => r.T.includes(y) && a.jaren[y]?.heeftResultaatinvoer ? ow?.ow?.[y] ?? null : null;
    uit.push({ ...post('Box 2 · overwinst', perJaar, ow?.gem, nihilOf(abn ? p.overwinstMee : r.kader === 'KNAB' ? p.box2 : b.route2),
      'Onuitgekeerde winst van de BV. Het toetsbedrag bevat het aandeel van de aanvrager en de eventuele afslag.'), extrapolatie: ow?.owC });
  }
  if (!b.dividendInTotaal && uit.length === 2 && uit.every((x) => Number.isFinite(x.gecorrigeerd))) {
    const verschil = p.box2 - uit.reduce((v, x) => v + x.gecorrigeerd, 0);
    if (verschil < -0.005) uit.push(post('Begrenzing box 2', () => null, null, verschil, 'Gezamenlijk plafond voor dividend en overwinst'));
  }
  return uit;
}

export function inkomensPosten(d, r, a, p) {
  const i = r.inkomen;
  const b2 = a.box2;
  const isVpb = a.soort === 'VPB';
  const gezamenlijk = isVpb && !!i?.dgaGezamenlijk;
  const box1 = (y) => {
    const j = a.jaren[y];
    const heeftGroepscorrectie = i?.groepsloon?.perJaar[y] && j?.actief && (j.inkomen.neg.length || j.inkomen.pos.length);
    return !gezamenlijk && (heeftJaarinkomen(a, y) || heeftGroepscorrectie) ? j.inkomen.totaal : null;
  };
  const dividend = (y) => {
    const j = a.jaren?.[y];
    if (!isVpb || !j?.actief) return null;
    if (b2?.holding) return b2.holding.perJaar[y] ?? null;
    if (heeftBedrag(j.ibOnd?.dividend)) return Number(j.ibOnd.dividend);
    const bruto = j.geldstroom?.dividendPriveBruto;
    return !a.isDeelneming && heeftBedrag(bruto) ? Number(bruto) * j.aandeel : null;
  };
  const delen = box2Posten(r, a, p, dividend);
  const winstaandeel = (y) => b2?.model === 'OPT' && r.T.includes(y) && a.jaren[y]?.actief ? b2.P?.[y] ?? null : null;
  const jaren = r.T.filter((y) => a.jaren?.[y]?.meegeteld);
  const C = r.C;
  const heeftC = C && heeftControleperiode(bronJaar(d, a, C) || {}, C, r.datum);
  const loonExtr = heeftC && Number.isFinite(box1(C)) ? a.jaren[C].inkomen.extr : null;
  const extrapolatie = samen(loonExtr, heeftC && b2?.model === 'OPT' ? b2.P?.[C] : null);
  const gemiddeldBox1 = gem(jaren.map(box1));
  const toetsBox1 = Number.isFinite(gemiddeldBox1) ? p?.toets ?? p?.gemiddelde ?? null : null;
  const jaarBedrag = (y) => {
    if (r.beleid && r.ondernemingen.length === 1 && Number.isFinite(r.beleid.perJaar?.[y])) return r.beleid.perJaar[y];
    if (r.familie === 'ABN') return samen(box1(y), dividend(y));
    if (p?.dividendPerJaar && r.T.includes(y) && a.jaren?.[y]?.actief && (heeftBedrag(a.jaren[y].ibOnd?.dividend) || p.dividendPerJaar[y])) return samen(box1(y), p.dividendPerJaar[y]);
    if (Number.isFinite(winstaandeel(y))) return samen(box1(y), winstaandeel(y));
    return box1(y);
  };
  return {
    jaarBedrag, extrapolatie, gemiddeld: gem(jaren.map(jaarBedrag)), delen,
    posten: [
      { label: 'Box 1 inkomen', jaar: box1, gemiddelde: gemiddeldBox1, gecorrigeerd: toetsBox1, extrapolatie: loonExtr },
      ...delen,
    ],
    box2Route: b2?.holding ? 'Holdingroute' : { route1: 'Route 1 · dividend', route2: 'Route 2 · overwinst', combinatie: 'Combinatie', geen: 'Geen box 2' }[b2?.route],
  };
}

export function bedrijfsinkomen(r, a, p, gegevens) {
  if (r.inkomensanalyse || r.soort === 'NUL' || a.meenemen === false || a.geconsolideerd) return null;
  if (r.beleid) return r.ondernemingen.length === 1 ? r.rekenuitkomst?.bedrag : null;
  // Een dochter zonder DGA-loon kan wel box 2 inkomen hebben (overwinst door de keten).
  if (!p || (!r.T.some((y) => Number.isFinite(gegevens.jaarBedrag(y))) && !(p.box2 > 0))) return null;
  if (r.familie === 'ABN') {
    if (p.nul) return 0;
    return r.inkomen?.dgaGezamenlijk && a.soort === 'VPB' ? p.box2 : p.woonbeleid;
  }
  // Dit is het bedrijfsbedrag vóór een eventuele dossierbrede begrenzing.
  const basis = p.basisMetDividend ?? p.gemiddelde;
  return Number.isFinite(basis) ? Math.max(0, basis) + (p.box2 || 0) : null;
}

export function renderInkomenTabel(d, r, { links = true } = {}) {
  const i = r.inkomen;
  const C = r.C;
  const jaren = C ? [...r.T, C] : r.T;
  const analyse = r.inkomensanalyse;
  const analyses = r.ondernemingen || [];
  const perOnd = new Map((i?.perOnderneming || []).map((o) => [o.id, o]));
  const bronDga = (jaar) => d.ib?.[jaar]?.dgaGezamenlijk;
  const heeftBronDga = analyse && jaren.some((jaar) => heeftBedrag(bronDga(jaar)?.loon));
  const dga = i?.dgaGezamenlijk;
  const groepsloon = i?.groepsloon?.perJaar || {};
  const kader = analyse ? 'Ingevoerde bedragen' : r.kaderCfg.kort;
  const uitkomst = r.rekenuitkomst;
  const duurOpen = r.bronpunten?.some(p => p.key === 'persoonlijkeOndernemersduur');
  const kaderbedrag = r.soort === 'NUL' ? 0 : uitkomst?.bedrag;
  const openReden = redenOpenInkomen(d, r);
  const kaderlabel = !analyse && r.soort !== 'NUL'
    ? (Number.isFinite(kaderbedrag) ? rekenbedragLabel(r) : openReden?.tekst) : '';
  const vastgesteld = r.vastgesteld;
  const abnModel = i?.abnVaststelling;
  const voorwaarden = !r.inkomensanalyse && !r.beleid;
  const gegevens = analyses.map((a) => {
    const p = perOnd.get(a.id);
    const posten = inkomensPosten(d, r, a, p);
    return { a, p, posten, bedrag: bedrijfsinkomen(r, a, p, posten) };
  });
  const invoerBedrag = (a, y) => {
    const j = a.jaren?.[y];
    if (!j?.actief) return null;
    if (a.soort !== 'VPB') {
      if (heeftBedrag(j.ibOnd?.sfw)) return Number(j.ibOnd.sfw);
      return j.heeftResultaatinvoer ? j.winst.NW : null;
    }
    const loon = heeftBedrag(j.ibOnd?.loon) ? Number(j.ibOnd.loon)
      : heeftBedrag(j.vwRuw?.salarisDGA) ? Number(j.vwRuw.salarisDGA) : null;
    const dividend = heeftBedrag(j.ibOnd?.dividend) ? Number(j.ibOnd.dividend)
      : !a.isDeelneming && heeftBedrag(j.geldstroom?.dividendPriveBruto) ? Number(j.geldstroom.dividendPriveBruto) * j.aandeel : null;
    return samen(loon, dividend);
  };
  const jaarKop = (y) => y === C ? `${y} gerealiseerd` : String(y);
  const jaarCel = (y, waarde) => geldcel(waarde, '', jaarKop(y));
  const gemiddeldCel = (v) => geldcel(v, '', 'Gemiddelde');
  const controleCel = (v) => geldcel(v, '', `${C} geëxtrapoleerd`);
  const inkomenCel = (v) => geldcel(v, '', 'Jaarinkomen');
  const toonDelen = !analyse && r.soort !== 'NUL';
  const componenten = (a, posten) => !toonDelen ? '' : posten.delen.map((x) =>
    `<tr class="reken-box2-post" data-box2-onderneming="${esc(a.id)}"><th scope="row">${esc(x.label)}${x.uitleg ? `<small>${esc(x.uitleg)}</small>` : ''}</th>
      ${jaren.map((y) => jaarCel(y, x.jaar(y))).join('')}${gemiddeldCel(x.gemiddelde)}${C ? controleCel(x.extrapolatie) : ''}${inkomenCel(x.gecorrigeerd)}${voorwaarden ? '<td></td>' : ''}</tr>`).join('');
  const bedrijfsbedragCel = (bedrag, p, posten) => {
    if (!posten.delen.length || !Number.isFinite(bedrag) || !Number.isFinite(p?.box2) || r.beleid) return inkomenCel(bedrag);
    const uitleg = r.kader === 'KNAB' && p.dividendPerJaar
      ? [p.dividendToets ? `Dividend ${geld(p.dividendToets)}` : '', p.box2 ? `Overwinst ${geld(p.box2)}` : ''].filter(Boolean).join(' · ')
      : `Waarvan box 2 ${geld(p.box2)}`;
    return `<td data-kop="Jaarinkomen" class="num">${esc(geld(bedrag))}${uitleg ? `<small class="reken-bedrijf-box2">${esc(uitleg)}</small>` : ''}</td>`;
  };
  const rijen = gegevens.map(({ a, p, posten, bedrag }) => {
    const duur = a.start && Number.isFinite(a.maandenOndernemer) ? `${fmt.getal(a.maandenOndernemer)} maanden ondernemer` : '';
    const naam = links ? `<a href="${esc(kerninvoerPad(d, 'berekening', a.id))}">${esc(a.naam)}${icoon('rechts')}</a>` : esc(a.naam);
    return `<tr><th scope="row">${naam}
      <small>${esc([a.rechtsvormKort, duur, a.geconsolideerd ? 'Geconsolideerd' : '', a.meenemen === false ? 'Buiten het inkomen' : ''].filter(Boolean).join(' · '))}</small></th>
      ${jaren.map((y) => jaarCel(y, analyse ? invoerBedrag(a, y) : posten.jaarBedrag(y))).join('')}${analyse ? '' : `${gemiddeldCel(posten.gemiddeld)}${C ? controleCel(posten.extrapolatie) : ''}${bedrijfsbedragCel(bedrag, p, posten)}${voorwaarden ? `<td data-kop="Voorwaarden">${pil(a.status)}</td>` : ''}`}</tr>${componenten(a, posten)}`;
  }).join('');
  const dgaRij = dga ? `<tr><th scope="row">Gezamenlijk DGA-loon<small>Voor alle eigen vennootschappen</small></th>
    ${jaren.map((y) => jaarCel(y, dga.perJaar?.[y]?.inkomen)).join('')}${gemiddeldCel(dga.berekend)}${C ? controleCel(dga.perJaar?.[C]?.geëxtrapoleerd) : ''}
    ${inkomenCel(dga.inUitkomst ? dga.toetsinkomen : null)}${voorwaarden ? '<td></td>' : ''}</tr>`
    : jaren.some(y => groepsloon[y]) ? `<tr><th scope="row">Gezamenlijk DGA-loon<small>Bijdrage uit de IB-aangifte na correcties</small></th>
      ${jaren.map(y => jaarCel(y, groepsloon[y]?.aanvulling)).join('')}${gemiddeldCel(gem(r.T.map(y => groepsloon[y]?.aanvulling)))}
      ${C ? controleCel(groepsloon[C]?.extr) : ''}${inkomenCel(null)}${voorwaarden ? '<td></td>' : ''}</tr>` : '';
  const bronDgaRij = heeftBronDga ? `<tr><th scope="row">Gezamenlijk bruto DGA-loon<small>Op aanvragerniveau</small></th>${jaren.map((y) => jaarCel(y, heeftBedrag(bronDga(y)?.loon) ? Number(bronDga(y).loon) : null)).join('')}</tr>
    <tr><th scope="row">Bijtelling gezamenlijk DGA-loon</th>${jaren.map((y) => jaarCel(y, heeftBedrag(bronDga(y)?.bijtelling) ? Number(bronDga(y).bijtelling) : null)).join('')}</tr>` : '';
  const persoon = (y) => {
    if (analyse) return samen(...['voorStart', 'naast', 'uitkeringen', 'row'].map((k) => heeftBedrag(d.ib?.[y]?.[k]) ? Number(d.ib[y][k]) : null));
    if (r.familie === 'ABN') return heeftBedrag(d.ib?.[y]?.row) ? Number(d.ib[y].row) : null;
    if (['voorStart', 'naast', 'uitkeringen', 'row'].some((k) => heeftBedrag(d.ib?.[y]?.[k]))) return i?.persoonlijk?.[y]?.totaal;
    return null;
  };
  const persoonlijkeBronnen = [
    ['voorStart', 'Loon vóór start onderneming'], ['naast', 'Loon naast onderneming'],
    ['uitkeringen', 'Inkomensvervangende uitkeringen'], ['row', 'Resultaat uit overige werkzaamheden'],
  ].filter(([key]) => (analyse || r.familie !== 'ABN' || key === 'row') && jaren.some(y => heeftBedrag(d.ib?.[y]?.[key])));
  const persoonlijkLabel = persoonlijkeBronnen.length === 1 ? persoonlijkeBronnen[0][1] : 'Overig box 1 inkomen';
  const persoonRij = jaren.some((y) => Number.isFinite(persoon(y))) ? `<tr><th scope="row">${esc(persoonlijkLabel)}</th>${jaren.map((y) => jaarCel(y, persoon(y))).join('')}
    ${analyse ? '' : `${gemiddeldCel(gem(r.T.map(persoon)))}${C ? controleCel(null) : ''}${inkomenCel(i?.row)}${voorwaarden ? '<td></td>' : ''}`}</tr>` : '';
  const jaartotaal = (y) => {
    if (r.inkomensanalyse || r.soort === 'NUL') return null;
    if (r.beleid) return r.beleid.perJaar?.[y];
    if (dga && !dga.inUitkomst) return null;
    if (!Number.isFinite(persoon(y)) && !Number.isFinite(dga?.perJaar?.[y]?.inkomen) && !groepsloon[y] && !gegevens.some((x) => Number.isFinite(x.posten.jaarBedrag(y)))) return null;
    return i?.perJaar?.[y] ?? (y === C ? i?.controleReal : null);
  };
  const jaartotalen = jaren.map(jaartotaal);
  // Kaders zonder eigen totaalgemiddelde (beleidsprofielen, ABN AMRO) tonen het gemiddelde van de jaartotalen.
  const somGemiddeld = !r.inkomensanalyse && jaartotalen.some(Number.isFinite)
    ? (!r.beleid && Number.isFinite(i?.gemiddelde) ? i.gemiddelde : gem(r.T.map(jaartotaal))) : null;
  const somExtr = C && !r.inkomensanalyse
    ? (Number.isFinite(jaartotaal(C)) && Number.isFinite(i?.controleExtr) ? i.controleExtr
      : !r.beleid && r.familie === 'ABN' ? samen(...gegevens.map((x) => x.posten.extrapolatie)) : null) : null;
  const totaal = r.inkomensanalyse ? LEEG : Number.isFinite(kaderbedrag) ? geld(kaderbedrag)
    : openReden?.titel || (duurOpen ? 'Ondernemersduur onderbouwen' : 'Invoer aanvullen');
  const aantal = analyse ? jaren.length + 1 : r.T.length + (C ? 2 : 0) + (voorwaarden ? 4 : 3);
  const extraTotaal = (label, v) => `<tr><th scope="row" colspan="${aantal - (voorwaarden ? 2 : 1)}">${esc(label)}</th>${geldcel(v)}${voorwaarden ? '<td></td>' : ''}</tr>`;
  const herkomst = uitkomst?.indicatieBron === 'nhg-referentie' ? ' · NHG-referentie' : r.beleid ? ' · berekende indicatie' : ' · na dossiertoets';
  const uitsplitsing = toonDelen && Number.isFinite(kaderbedrag)
    ? extraTotaal('Box 1 inkomen' + herkomst, uitkomst.box1) + extraTotaal('Box 2 inkomen' + herkomst, uitkomst.box2) : '';
  const verrekend = i?.verrekening > 0 ? i.verrekening : 0;
  // Aanpassingen op het totaal (beletperiode, incidenteel jaar) als eigen regel: zo sluiten de ondernemingsregels
  // aan op het jaartotaal.
  const vervangen = !analyse && !r.beleid ? [i?.belet, i?.incident].find((x) => x && !x.fout && Number.isFinite(x.nieuw) && Number.isFinite(x.oud) && x.nieuw !== x.oud) : null;
  const vervangRij = vervangen ? `<tr class="reken-aanpassing"><th scope="row">${esc(vervangen === i?.belet ? `Beletperiode ${vervangen.jaar} vervangen` : `Incidenteel jaar ${vervangen.jaar} vervangen`)}<small>${esc(`${geld(vervangen.oud)} → ${geld(vervangen.nieuw)} · ${vervangen.bron || ''}`)}</small></th>
    ${jaren.map((y) => jaarCel(y, y === vervangen.jaar ? vervangen.nieuw - vervangen.oud : null)).join('')}${gemiddeldCel(null)}${C ? controleCel(null) : ''}${inkomenCel(null)}${voorwaarden ? '<td></td>' : ''}</tr>` : '';
  const vergelijkWoonbeleid = Number.isFinite(abnModel?.bedrag) && Number.isFinite(r.toetsinkomen) && abnModel.bedrag !== r.toetsinkomen;
  const toonVaststelling = Number.isFinite(vastgesteld) && (r.bron === 'afwijkend' || r.bron === 'verklaring');
  const totaalTekst = r.status === 'niet_akkoord' && Number.isFinite(kaderbedrag) && r.soort !== 'NUL' ? `<del>${esc(totaal)}</del>` : esc(totaal);
  return `<div class="reken-inkomen-volledig"><table class="tabel reken-tabel reken-inkomenstabel uitkomsten-tabel" aria-label="Inkomen per onderneming" data-uitkomstentabel>
    ${toonDelen && gegevens.some(({ posten }) => posten.delen.length) ? `<caption>${r.beleid ? 'De box 2-regels onder de onderneming horen bij de berekende indicatie. Een geregistreerde inkomensverklaring kan een ander bedrag geven.' : 'Bedrijfsregels tonen de jaarlijkse rekenbasis. De ingesprongen box 2-regels tonen de grondslag per jaar en de bijdrage vóór eventuele begrenzing op dossierniveau.'}</caption>` : ''}
    <thead><tr><th scope="col" rowspan="2">Onderneming</th><th scope="colgroup" colspan="${aantal - 1}" class="reken-tabelkop">${esc(kader)}</th></tr><tr>
    ${r.T.map((y) => kolom(y)).join('')}${C ? kolom(C, 'Gerealiseerd') : ''}${analyse ? '' : `${kolom('Gemiddelde', 'Na jaarlijkse correcties')}${C ? kolom(C, 'Geëxtrapoleerd') : ''}${kolom('Jaarinkomen', 'Na toetsing')}${voorwaarden ? kolom('Voorwaarden') : ''}`}</tr></thead>
    <tbody>${dgaRij}${bronDgaRij}${rijen}${persoonRij}${vervangRij}${!analyses.length && !persoonRij && !bronDgaRij ? `<tr><td colspan="${aantal}">Geen ondernemingen opgenomen.</td></tr>` : ''}</tbody>
    ${analyse ? '' : `<tfoot>${verrekend ? extraTotaal('Ongedekt verlies niet-meegenomen ondernemingen', -verrekend) : ''}${uitsplitsing}<tr class="totaal"><th scope="row">Toetsinkomen totaal</th>${jaartotalen.map((v, n) => jaarCel(jaren[n], v)).join('')}${gemiddeldCel(somGemiddeld)}${C ? controleCel(somExtr) : ''}
    <td data-kop="Jaarinkomen" class="num reken-uitkomstbedrag"><strong>${totaalTekst}</strong>${kaderlabel ? `<small>${esc(kaderlabel)}</small>` : ''}${uitkomst?.verdeling ? `<small>${esc(uitkomst.verdeling)}</small>` : ''}</td>${voorwaarden ? '<td></td>' : ''}</tr>
    ${vergelijkWoonbeleid ? extraTotaal('Ter vergelijking · Woonbeleid', r.toetsinkomen) : ''}
    ${r.beleid?.bewijs ? extraTotaal('Bedrag op de inkomensverklaring', r.beleid.bewijs.bedrag) : ''}
    ${toonVaststelling && vastgesteld !== r.beleid?.bewijs?.bedrag ? extraTotaal(r.bron === 'verklaring' ? 'Verklaring na toetsing' : 'Afwijkend vastgesteld inkomen', vastgesteld) : ''}
    </tfoot>`}</table></div>`;
}

function renderBedrijfsinkomen(d, r, a) {
  if (r.soort === 'NUL' || r.inkomensanalyse) return '';
  const p = r.inkomen?.perOnderneming?.find((o) => o.id === a.id);
  const posten = inkomensPosten(d, r, a, p);
  const C = r.C;
  return `<div class="scroll"><table class="tabel reken-tabel reken-toetsingstabel" aria-label="Inkomensposten per onderneming"><thead><tr>
    <th scope="col">Inkomen</th>${r.T.map((y) => kolom(y)).join('')}${kolom('Gemiddelde', 'Na jaarlijkse correcties')}${kolom('Na toetsing')}${C ? kolom(C, 'Geëxtrapoleerd') : kolom('Geen controlejaar')}</tr></thead><tbody>
    ${posten.posten.map((x) => `<tr><th scope="row">${esc(x.label)}</th>${r.T.map((y) => geldcel(x.jaar(y))).join('')}${geldcel(x.gemiddelde)}${geldcel(x.gecorrigeerd)}${geldcel(x.extrapolatie)}</tr>`).join('')}
    ${posten.box2Route ? `<tr><th scope="row">Box 2 route</th><td colspan="${r.T.length + 3}">${esc(posten.box2Route)}</td></tr>` : ''}
    <tr class="reken-toetsing-totaal"><th scope="row">Totaal inkomen</th>${r.T.map((y) => geldcel(posten.jaarBedrag(y))).join('')}${geldcel(posten.gemiddeld)}
    ${geldcel(bedrijfsinkomen(r, a, p, posten))}${geldcel(posten.extrapolatie)}</tr></tbody></table></div>`;
}

function renderRatios(d, r, a) {
  const C = r.C;
  const jaren = C ? [...r.T, C] : r.T;
  const laatste = r.T.at(-1);
  const j = (y) => a.jaren?.[y];
  const balansPosten = (y, posten) => {
    const bron = bronJaar(d, a, y);
    return j(y)?.actief && (heeftBalans(bron?.balans) || posten.every((k) => heeftBedrag(bron?.bzi?.[k])));
  };
  const liquiditeit = (y) => balansPosten(y, ['va', 'kvv']);
  const solvabiliteit = (y) => balansPosten(y, ['ev', 'bt']);
  const winst = (y) => j(y)?.actief && j(y).heeftResultaatinvoer;
  const overigeVoorwaarden = !r.beleid && !r.inkomensanalyse;
  const check = (key, bekend = true) => {
    if (!overigeVoorwaarden) return '';
    const status = a.checks?.find((x) => x.key === key)?.status;
    if (!bekend && status !== 'niet_akkoord') return pil('attentie', 'Open');
    return status ? pil(status) : LEEG;
  };
  const bedrijf = d.ondernemingen?.find((o) => o.id === a.id);
  const definitief = (y) => winst(y) && (y !== C || heeftControleperiode(bronJaar(d, a, y) || {}, y, r.datum));
  const kern = [
    ['Winstgevendheid', 'winst', (y) => definitief(y) ? y === C ? j(y).winst.NWcorExtr : j(y).winst.NWcor : null, geld, winst(laatste)],
    ['Liquiditeit · Current ratio', 'liquiditeit', (y) => liquiditeit(y) ? j(y).CR : null, fmt.ratio, liquiditeit(laatste)],
    ['Liquiditeit · Werkkapitaal', 'werkkapitaal', (y) => liquiditeit(y) ? j(y).WK : null, fmt.getal, liquiditeit(laatste)],
    ['Solvabiliteit', 'solvabiliteit', (y) => solvabiliteit(y) ? j(y).SV : null, fmt.pct, solvabiliteit(laatste)],
    ['Buitenland', 'buitenland', () => null, String, !!bedrijf?.land],
    ['Branche / sector', a.checks?.some((c) => c.key === 'sector') ? 'sector' : 'branche', () => null, String, !!(bedrijf?.sbi || bedrijf?.branche)],
  ];
  const kolommen = (label) => `<thead><tr><th scope="col">${esc(label)}</th>${r.T.map((y) => kolom(y)).join('')}
    ${C ? kolom(C, 'Controlejaar') : kolom('Geen controlejaar')}${overigeVoorwaarden || label === 'Overig' ? '<th scope="col">Resultaat</th>' : ''}</tr></thead>`;
  const jaarcellen = (waarde, fn) => `${jaren.map((y) => `<td class="num">${esc(opmaak(waarde(y), fn))}</td>`).join('')}${C ? '' : '<td class="num">—</td>'}`;
  const trendWaarde = (key, bekend, y, n) => n > 0 && bekend(y) && bekend(jaren[n - 1]) ? a.trendPct?.[key]?.[n] ?? null : null;
  const trends = [['winst', 'Trend winstgevendheid', definitief], ['cr', 'Trend liquiditeit', (y) => liquiditeit(y) && Number.isFinite(j(y).CR)],
    ['wk', 'Trend werkkapitaal', liquiditeit], ['sv', 'Trend solvabiliteit', (y) => solvabiliteit(y) && Number.isFinite(j(y).SV)]];
  const pct = (v) => `${v > 0 ? '+' : ''}${fmt.pct(v)}`;
  const omloop = (key, balansveld, label) => `<tr><th scope="row">${label}</th>${jaarcellen((y) => {
    const bron = bronJaar(d, a, y);
    return j(y)?.actief && heeftBedrag(bron?.balans?.[balansveld]) ? j(y)[key] : null;
  }, fmt.getal)}<td></td></tr>`;
  const totaal = a.status === 'akkoord' && kern.some((x) => !x[4]) ? pil('attentie', 'Open') : pil(a.status);
  return `<div class="scroll"><table class="tabel reken-tabel reken-toetsingstabel" aria-label="Kengetallen en voorwaarden">
    ${kolommen('Kengetallen, ratio’s en voorwaarden')}<tbody>${kern.map(([label, key, waarde, fn, bekend]) => `<tr><th scope="row">${esc(label)}</th>
    ${jaarcellen(waarde, fn)}${overigeVoorwaarden ? `<td class="reken-toetsing-status">${check(key, bekend)}</td>` : ''}</tr>`).join('')}
    ${overigeVoorwaarden ? `<tr class="reken-toetsing-totaal"><th scope="row">Totaalresultaat</th><td colspan="${r.T.length + 1}"></td><td class="reken-toetsing-status">${totaal}</td></tr>` : ''}</tbody></table></div>
    <div class="scroll"><table class="tabel reken-tabel reken-toetsingstabel" aria-label="Trends en omlooptijden">${kolommen('Overig')}<tbody>
    ${trends.map(([key, label, bekend]) => {
      const waarden = jaren.map((y, n) => trendWaarde(key, bekend, y, n));
      // Een door de engine berekende trend kan ontbrekende jaren als nul bevatten. Toon dan alleen verifieerbare mutaties.
      const oordeel = jaren.every(bekend) ? a.trendLabels?.[key] : null;
      return `<tr><th scope="row">${label}</th>${jaarcellen((y) => waarden[jaren.indexOf(y)], pct)}<td class="reken-toetsing-status">${esc(oordeel || LEEG)}</td></tr>`;
    }).join('')}${omloop('omlDeb', 'debiteuren', 'Omlooptijd debiteuren (dagen)')}${omloop('omlCred', 'klCrediteuren', 'Omlooptijd crediteuren (dagen)')}</tbody></table></div>`;
}

export function renderOndernemingInkomen(d, r, a) {
  return `<section class="reken-paneel reken-bedrijfblok" aria-label="Inkomen, ratio’s en voorwaarden van de onderneming">
    <div class="reken-paneel-kop"><h2>Inkomen, ratio’s en voorwaarden</h2></div>${renderBedrijfsinkomen(d, r, a)}${renderRatios(d, r, a)}</section>`;
}

export function renderRekenUitkomst(d, r) {
  const analyse = r.inkomensanalyse;
  const regels = !r.inkomensanalyse && r.soort !== 'NUL' ? r.kaderCfg.inkomensberekening || [] : [];
  return `<section class="reken-paneel uitkomsten" aria-label="${analyse ? 'Invoer per onderneming' : 'Uitkomsten per onderneming'}">
    ${analyse ? `<details class="stappen reken-uitklap"><summary>Invoer per onderneming en aanvrager</summary><div class="reken-uitklap-inhoud"><p class="reken-neutraal">De tabel toont de bekende bedragen uit het dossier. De toetsinkomens staan bij de afzonderlijke kaders.</p>${renderInkomenTabel(d, r)}</div></details>` : `
    <div class="reken-paneel-kop"><div><h2 id="rekenresultaten-titel" tabindex="-1">Inkomen</h2><p class="reken-neutraal">Open een onderneming voor de uitsplitsing van het inkomen en de rekenstappen.</p></div></div>
    ${renderOntbrekendeBronvelden(d, r)}
    ${renderInkomenTabel(d, r)}${regels.length ? `<details class="stappen reken-uitklap"><summary>Inkomensberekening volgens ${esc(r.kaderCfg.kort)}</summary><ul>${regels.map((tekst) => `<li>${esc(tekst)}</li>`).join('')}</ul></details>` : ''}`}</section>
    ${!analyse ? renderDossierVaststelling(d, r) : ''}
    ${(r.ondernemingen || []).length ? `<section class="reken-paneel" aria-labelledby="reken-ratios-titel"><div class="reken-paneel-kop"><h2 id="reken-ratios-titel">Ratio’s en voorwaarden</h2></div>
    ${r.beleid || r.inkomensanalyse ? '<p class="reken-neutraal">De jaarcijfers en ratio’s staan hieronder. De voorwaarden voor het gekozen toetskader staan bij Fiattering.</p>' : ''}
    ${r.ondernemingen.map((a, n) => `<details class="stappen reken-uitklap reken-bedrijfblok"${n === 0 ? ' open' : ''}><summary>${esc(a.naam)}</summary>
      <div class="reken-uitklap-inhoud">${renderRatios(d, r, a)}</div></details>`).join('')}</section>` : ''}`;
}
