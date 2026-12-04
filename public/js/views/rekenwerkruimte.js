import { vergelijkKaders } from '../engine/index.js';
import { REKENWIJZEN, REKENWIJZE_IDS } from '../engine/rekenwijze.js';
import { VERMOGENS_CORRECTIES, WINST_CORRECTIES } from '../schema/correcties.js';
import { renderInkomensbesluitOnderneming } from './fiatbeoordeling.js';
import { heeftBedrag, heeftResultaatVoorBelasting } from '../engine/financieel.js';
import { esc, fmt } from '../util.js';
import { icoon, pil } from './ui.js';
import { kerninvoerPad } from './kerninvoer.js';
import { ondernemingKeuze } from './ondernemingkeuze.js';
import { analyseUitklapKnop, analyseUitklapRij } from './rekenanalyse.js';
import { renderInkomenTabel, renderOndernemingInkomen, renderRekenUitkomst } from './rekenuitkomst.js';
import { renderInkomensberekeningOnderneming } from './rekeninkomen.js';
import { renderRekenBronvergelijking, renderRekenkeuzes } from './rekenkeuzes.js';
import { renderTrace } from './trace-view.js';
import { geldExact } from './uitkomst.js';
import { ui } from './uistate.js';

const BEDRAG_LEEG = '–';
const bedrag = (waarde) => Number.isFinite(waarde) ? fmt.eur(waarde) : BEDRAG_LEEG;
const jarenTekst = (jaren) => jaren?.length ? jaren.join(', ') : '';

function linkNaar(d, tab, tekst, { ondId, bind } = {}) {
  return `<a class="reken-link geen-print" href="${esc(kerninvoerPad(d, tab, ondId, bind))}">${esc(tekst)}${icoon('pijl')}</a>`;
}

function resultaatOordeel(status, beleid, blokkeert) {
  if (status === 'niet_akkoord') return pil(status);
  if (blokkeert) return pil('attentie', beleid?.methode === 'extern' && !beleid.bewijs ? 'Bewijsstuk nodig' : 'Invoer nodig');
  return pil(status, beleid && status === 'akkoord' ? 'Ter beoordeling' : undefined);
}

function invoerActie(d, punt, ondId) {
  const tab = punt.paneel === 'invoer' && !ondId && !d.ondernemingen?.length ? 'ib' : punt.paneel;
  const labels = { klant: 'Klantgegevens', invoer: 'Invoer', vw: 'Winst en verlies', balans: 'Balans', diversen: 'Diversen', ib: 'IB-aangifte', documenten: 'Documenten', berekening: 'Algemene rekenkeuzes' };
  return labels[tab] ? linkNaar(d, tab, labels[tab], { ondId, bind: punt.bind }) : '';
}

function invoerPunten(d, punten, ondId) {
  if (!punten.length) return '';
  return `<ul class="reken-invoerpunten">${punten.map((punt) => `<li>
    <div><b>${esc(punt.label)}</b>${punt.jaren?.length ? ` <span class="reken-jaarlabel">${esc(jarenTekst(punt.jaren))}</span>` : ''}
      ${punt.melding ? `<span class="reken-punt-uitleg">${esc(punt.melding)}</span>` : ''}</div>
    ${invoerActie(d, punt, ondId)}
  </li>`).join('')}</ul>`;
}

export function renderRekenInvoercontroles(d, ontbreekt) {
  const aantal = ontbreekt.dossier.length + ontbreekt.ondernemingen.reduce((n, o) => n + o.punten.length, 0);
  const bedrijven = ontbreekt.ondernemingen.filter(({ punten }) => punten.length);
  const heeftOndernemingen = d.ondernemingen?.length > 0;
  return `<section class="reken-paneel" id="reken-invoer" aria-labelledby="reken-invoertitel">
    <div class="reken-paneel-kop">
      <h3 id="reken-invoertitel">Invoer controleren ${aantal ? pil('attentie', `${aantal} ${aantal === 1 ? 'punt' : 'punten'}`) : ''}</h3>
      ${linkNaar(d, heeftOndernemingen ? 'invoer' : 'ib', 'Cijfers bewerken')}
    </div>
    ${aantal
      ? `${invoerPunten(d, ontbreekt.dossier)}${bedrijven.map((o) => `<details class="stappen reken-uitklap"${bedrijven.length === 1 ? ' open' : ''}>
        <summary>${esc(o.naam)} <span>${o.punten.length} ${o.punten.length === 1 ? 'punt' : 'punten'}</span></summary>
        ${invoerPunten(d, o.punten, o.id)}</details>`).join('')}`
      : '<p class="reken-neutraal">De benodigde basisgegevens zijn ingevuld.</p>'}
  </section>`;
}

function statusBedrijfJaar(j, jaar, C) {
  if (!j?.actief) return 'Vóór start';
  if (jaar === C) return j.status === 'tussentijds' ? 'Controle · tussentijds' : 'Controlejaar';
  if (!j.meegeteld) return 'Buiten gemiddelde';
  return j.status === 'definitief' ? 'Definitief' : j.status === 'tussentijds' ? 'Tussentijds' : 'Toetsjaar';
}

function rij(label, jaren, inhoud, laatste = false) {
  return `<tr${laatste ? ' class="totaal"' : ''}><th scope="row">${esc(label)}</th>${jaren.map((jaar) => `<td class="num">${esc(inhoud(jaar))}</td>`).join('')}</tr>`;
}

function tabelKop(jaren, C) {
  return `<thead><tr><th scope="col">Post</th>${jaren.map((jaar) => `<th scope="col" class="num">${esc(jaar)}${jaar === C ? '<small>Controle</small>' : ''}</th>`).join('')}</tr></thead>`;
}

function jaarTabelBedrijf(a, bron, jaren, C) {
  const isDga = a.soort === 'VPB';
  const jarenWaarde = (label, fn) => rij(label, jaren, (jaar) => {
    const j = a.jaren[jaar];
    return bedrag(j?.actief ? fn(j, bron?.jaren?.[jaar]?.bzi || {}) : null);
  });
  const balansWaarde = (label, invoerveld, veld) => jarenWaarde(label, (j, bzi) =>
    j.heeftBalans && (!j.aggBalans || heeftBedrag(bzi[invoerveld])) ? j.bal[veld] : null);
  return `<div class="scroll"><table class="tabel reken-tabel">
    ${tabelKop(jaren, C)}<tbody>
    ${rij('Periode', jaren, (y) => statusBedrijfJaar(a.jaren[y], y, C))}
    ${C ? rij('Cijfers tot en met', jaren, (y) => y === C ? fmt.datum(bron?.jaren?.[y]?.tot) || BEDRAG_LEEG : BEDRAG_LEEG) : ''}
    ${jarenWaarde('Omzet', (j, bzi) => {
      const isOmzetBekend = heeftBedrag(j.aggVW ? bzi.omzet : j.vwRuw?.omzet);
      return isOmzetBekend ? j.vw.OMZET : null;
    })}
    ${jarenWaarde('Nettowinst', (j) => j.heeftResultaatinvoer ? j.winst.NW : null)}
    ${jarenWaarde('Nettowinst na correcties', (j) => j.heeftResultaatinvoer ? j.winst.NWcor : null)}
    ${isDga ? jarenWaarde('Resultaat vóór belasting', (j, bzi) =>
      heeftResultaatVoorBelasting({ bzi, vw: j.vwRuw }) ? j.winst.RVB : null) : ''}
    ${jarenWaarde(isDga ? 'Loon uit IB-aangifte' : 'Saldo fiscale winst uit IB-aangifte', (j) => {
      const waarde = j.ibOnd?.[isDga ? 'loon' : 'sfw'];
      return heeftBedrag(waarde) ? Number(waarde) : null;
    })}
    ${isDga ? jarenWaarde('Dividend uit IB-aangifte', (j) => heeftBedrag(j.ibOnd?.dividend) ? Number(j.ibOnd.dividend) : null) : ''}
    ${balansWaarde('Eigen vermogen', 'ev', 'EV')}
    ${balansWaarde('Balanstotaal', 'bt', 'TA')}
    ${balansWaarde('Vlottende activa', 'va', 'VA')}
    ${balansWaarde('Kort vreemd vermogen', 'kvv', 'KVV')}
    </tbody></table></div>`;
}

function persoonlijkeCijfers(d, jaren, C) {
  const regels = [['row', 'Resultaat uit overige werkzaamheden'], ['voorStart', 'Loon vóór start onderneming']]
    .filter(([key]) => jaren.some((jaar) => heeftBedrag(d.ib?.[jaar]?.[key])))
    .map(([key, label]) => rij(label, jaren, (jaar) => {
      const waarde = d.ib?.[jaar]?.[key];
      return heeftBedrag(waarde) ? bedrag(Number(waarde)) : BEDRAG_LEEG;
    })).join('');
  if (!regels) return '';
  return `<details class="stappen reken-uitklap" open><summary>Persoonlijke inkomsten</summary>
    <div class="reken-uitklap-inhoud"><div class="scroll"><table class="tabel reken-tabel">
      ${tabelKop(jaren, C)}<tbody>${regels}</tbody>
    </table></div>${linkNaar(d, d.ondernemingen?.length ? 'invoer' : 'ib', 'Persoonlijke inkomsten bewerken')}</div>
  </details>`;
}

const GEEN_CIJFERS = ['Geen cijfers', 'Vul de jaarcijfers in'];

/** Staan er al jaarcijfers in het dossier? Dan zegt "Vul de jaarcijfers in" niet wat er ontbreekt. */
function heeftJaarcijfers(d) {
  return (d.ondernemingen || []).some((o) => Object.values(o.jaren || {}).some((j) => j && (Object.keys(j.balans || {}).length
    || Object.keys(j.vw || {}).some((k) => k !== 'fte') || Object.keys(j.bzi || {}).length)));
}

function geenBedrag(d, x) {
  if (x.duurOntbreekt) return ['Ondernemersduur onderbouwen', 'Vul de persoonlijke begindatum en onderbouwing in bij de algemene rekenkeuzes'];
  if (x.status === 'niet_akkoord') return ['Buiten het kader', 'Voorwaarden niet akkoord'];
  if (!heeftJaarcijfers(d)) return GEEN_CIJFERS;
  if (x.beleid?.methode === 'extern') return ['Bewijsstuk nodig', 'Inkomensverklaring of bankbeoordeling'];
  return ['Geen rekenbedrag', 'Vul de ontbrekende gegevens voor deze route aan'];
}

function analyseUitkomst(d, x) {
  if (x.fout) return ['Niet te berekenen', ''];
  const berekend = x.berekendToetsinkomen;
  const nietAkkoord = x.status === 'niet_akkoord';
  if (Number.isFinite(berekend) && (x.broncontroleOpen || nietAkkoord)) {
    const herkomst = nietAkkoord ? 'Berekend toetsinkomen · niet akkoord' : 'Voorlopig · broncontrole open';
    return [berekend, herkomst];
  }
  if (x.beleid) {
    if (x.bron === 'geen' && x.status === 'niet_akkoord') return ['Buiten het kader', 'Voorwaarden niet akkoord'];
    if (x.beleid.bewijs && Number.isFinite(x.beleid.bedrag)) return [x.beleid.bedrag, 'Op basis van bewijsstuk'];
    if (Number.isFinite(x.beleid.indicatie)) {
      if (x.beleid.indicatieBron === 'nhg-referentie') return [x.beleid.indicatie, 'NHG-referentie · toetsinkomen nog open'];
      const herkomst = x.beleid.methode === 'extern' ? 'Indicatie · inkomensverklaring vereist'
        : x.status === 'niet_akkoord' ? 'Indicatie · voorwaarden niet akkoord' : x.invoerBlokkeert ? 'Indicatie · invoer aanvullen' : 'Indicatie volgens beleid';
      return [x.beleid.indicatie, herkomst];
    }
    return geenBedrag(d, x);
  }
  if (Number.isFinite(x.abnVaststelling?.bedrag) && x.vastgesteld === x.abnVaststelling.bedrag) {
    const methode = x.abnVaststelling.methode === 'verticaal' ? 'verticaal' : 'horizontaal';
    return [x.vastgesteld, `ABN AMRO · ${methode} vastgesteld`];
  }
  const uitkomst = berekend;
  if (!Number.isFinite(uitkomst)) return geenBedrag(d, x);
  return [uitkomst, x.invoerBlokkeert ? 'Indicatie · invoer aanvullen' : 'Berekend toetsinkomen'];
}

export function analyseBedragVoorDossier(d, uitkomst) {
  const [bedrag, herkomst] = analyseUitkomst(d, uitkomst);
  const waarde = Number.isFinite(bedrag) ? geldExact(bedrag) : bedrag;
  return herkomst === 'Berekend toetsinkomen' || !herkomst ? waarde : `${waarde} · ${herkomst}`;
}

function analyseRij(d, x, compact, uitklap) {
  const [uitkomst, herkomst] = analyseUitkomst(d, x);
  const waarde = esc(Number.isFinite(uitkomst) ? geldExact(uitkomst) : uitkomst);
  const jaarinkomen = x.status === 'niet_akkoord' && Number.isFinite(uitkomst) ? `<del>${waarde}</del>` : waarde;
  const oordeel = x.fout ? pil('attentie', 'Rekenfout') : resultaatOordeel(x.status, x.beleid, x.invoerBlokkeert);
  const details = x.fout ? [x.fout] : [...new Set([...(x.nok || []), ...(x.toelichtingen || []), ...(x.stappen || [])])];
  const kernreden = details[0];
  const overige = details.slice(1);
  const uitleg = `${kernreden ? `<p class="reken-kernreden">${esc(kernreden)}</p>` : ''}
    ${overige.length ? `<details class="stappen reken-analyse-uitleg"><summary>Overige aandachtspunten</summary><ul>${overige.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></details>` : ''}`;
  const box1 = Number.isFinite(x.box1) ? geldExact(x.box1) : BEDRAG_LEEG;
  const box2 = Number.isFinite(x.box2) ? geldExact(x.box2) : BEDRAG_LEEG;
  const boxBron = x.boxBron || (x.beleid ? x.beleid.indicatieBron === 'nhg-referentie' ? 'NHG-referentie' : 'Berekende indicatie' : '');
  const toelichting = boxBron ? `<small>${esc(boxBron)}</small>` : '';
  return `<tr data-analysekader="${esc(x.id)}" data-analyse-naam="${esc(x.kort)}"><th scope="row">${esc(x.kort)}<small>${esc(x.versie || '')}</small>${uitklap ? analyseUitklapKnop(d, x.id, x.kort) : ''}</th>
    <td class="num reken-jaarinkomen" data-kop="Jaarinkomen"><strong>${jaarinkomen}</strong>${herkomst ? `<small>${esc(herkomst)}</small>` : ''}</td>
    ${compact && !uitklap ? '' : `<td class="analyse-oordeel">${oordeel}</td>`}<td class="num" data-analyse-kolom data-kop="Box 1">${esc(box1)}${box1 === BEDRAG_LEEG ? '' : toelichting}</td><td class="num" data-analyse-kolom data-kop="Box 2">${esc(box2)}${box2 === BEDRAG_LEEG ? '' : toelichting}</td>
    ${rekenwijzeCellen(x)}${compact ? '' : `<td>${uitleg}</td>`}</tr>${uitklap ? analyseUitklapRij(d, x.id, (compact ? 5 : 6) + REKENWIJZE_IDS.length) : ''}`;
}

/** Uitkomst per rekenwijze; een rekenwijze die de geldverstrekker niet aanbiedt, blijft leeg en grijs. */
function rekenwijzeCellen(x) {
  const rijen = x.perRekenwijze?.rijen || [];
  return REKENWIJZE_IDS.map((id) => {
    const rw = rijen.find((r) => r.id === id);
    if (x.fout || (!rw?.aangeboden && !rw?.toegepast)) {
      const tip = rw?.historisch ? 'Historisch concept van Knab uit 2024' : 'Niet aangeboden door deze geldverstrekker';
      return `<td class="num reken-nvt" data-analyse-kolom data-kop="${esc(REKENWIJZEN[id].label)}" title="${tip}">—</td>`;
    }
    const gebruikt = rw.toegepast && Number.isFinite(rw.bedrag);
    const bijschrift = gebruikt ? (rw.historisch ? 'Historisch concept 2024' : 'Toegepast') : '';
    return `<td data-analyse-kolom data-kop="${esc(REKENWIJZEN[id].label)}" class="num${gebruikt ? ' reken-toegepast' : ''}">${esc(Number.isFinite(rw.bedrag) ? geldExact(rw.bedrag) : BEDRAG_LEEG)}${bijschrift ? `<small>${bijschrift}</small>` : ''}</td>`;
  }).join('');
}

export function renderAnalyseTabel(d, uitkomsten = vergelijkKaders(d), { compact = false, uitklap = false } = {}) {
  const filters = uitklap ? `<div class="analyse-gereedschap geen-print">
    <label class="veld"><span>Zoek een toetskader</span><input type="search" data-analyse-zoek placeholder="Naam of afkorting"></label>
    <output aria-live="polite" data-analyse-aantal>${uitkomsten.length} toetskaders</output></div>` : '';
  return `<div${uitklap ? ' data-analyse-werkblad' : ''}>${filters}<div class="scroll" data-inkomensanalyse><table class="tabel reken-tabel reken-analysetabel">
      <thead><tr><th scope="col">Toetskader</th><th scope="col" class="num">Jaarinkomen</th>${compact && !uitklap ? '' : '<th scope="col">Oordeel</th>'}<th scope="col" class="num" data-analyse-kolom>Box 1</th><th scope="col" class="num" data-analyse-kolom>Box 2</th>${REKENWIJZE_IDS.map((id) => `<th scope="col" class="num" data-analyse-kolom>${esc(REKENWIJZEN[id].label)}</th>`).join('')}${compact ? '' : '<th scope="col">Onderbouwing</th>'}</tr></thead>
      <tbody>${uitkomsten.map((x) => analyseRij(d, x, compact, uitklap)).join('')}</tbody>
    </table></div>${uitklap ? '<p class="filter-leeg" data-analyse-leeg hidden>Geen toetskader gevonden. Pas je zoekterm aan.</p>' : ''}</div>`;
}

function analysePaneel(d, uitkomsten, compact, uitklap = false) {
  const titel = uitklap ? 'rekenresultaten-titel' : 'reken-analysetitel';
  return `<section class="reken-paneel" id="reken-analyse" aria-labelledby="${titel}">
    <div class="reken-paneel-kop"><div><h3 id="${titel}"${uitklap ? ' tabindex="-1"' : ''}>Uitkomsten per toetskader</h3>${uitklap ? '<p class="reken-neutraal" data-analyse-status>Open de rekenwaarden per toetskader voor de keuzes, invoercellen en rekenstappen.</p>' : ''}</div>${uitklap ? '' : `<span class="reken-neutraal">${uitkomsten.length} toetskaders</span>`}</div>
    ${renderAnalyseTabel(d, uitkomsten, { compact, uitklap })}
  </section>`;
}

export function renderUitkomstentabel(d, r, { controles = false } = {}) {
  const jaren = [...new Set([...r.T, ...(r.C ? [r.C] : [])])].sort((a, b) => a - b);
  return `<section class="reken-paneel uitkomsten" aria-label="Uitkomsten per onderneming">
    <div class="reken-paneel-kop"><div><h2>Uitkomsten per onderneming</h2><p class="reken-neutraal">Open een onderneming voor de jaarcijfers en rekenstappen.</p></div></div>
    ${renderInkomenTabel(d, r)}${persoonlijkeCijfers(d, jaren, r.C)}
  </section>${r.inkomensanalyse ? analysePaneel(d, vergelijkKaders(d), !controles) : ''}`;
}

/**
 * Onderaan de ondernemingsberekening: een rekenwaarde aanpassen (correctie per jaar) en het inkomensbesluit voor
 * deze onderneming (overrule of 0-inkomen). Het besluit vraagt dezelfde accreditatie als bij Fiattering.
 */
function ondernemingAanpassen(d, r, a) {
  const o = (d.ondernemingen || []).find((x) => x.id === a.id);
  if (!o || r.inkomensanalyse || d.soort !== 'IKV') return '';
  const jaren = [...new Set([...r.T, ...(r.C ? [r.C] : [])])].sort((x, y) => x - y);
  const correcties = (lijstNaam, titel, defs, sleutel) => {
    const rijen = jaren.flatMap((y) => (o.jaren?.[y]?.[sleutel] || []).map((c) => `<tr><td>${esc(y)}</td><td>${esc(defs[c.type]?.label || c.type)}</td><td class="num">${esc(fmt.eur(c.bedrag))}</td><td>${esc(c.toelichting || '')}</td></tr>`));
    return `<div><h4>${esc(titel)}</h4>
      <div class="scroll"><table class="tabel compact"><thead><tr><th>Jaar</th><th>Soort</th><th class="num">Bedrag</th><th>Toelichting</th></tr></thead>
      <tbody>${rijen.join('') || '<tr><td colspan="4" class="dempen">Nog geen aanpassingen.</td></tr>'}</tbody></table></div>
      <div class="acties" style="margin-top:8px">${jaren.filter((y) => a.jaren?.[y]).map((y) => `<button type="button" class="knop sec klein" data-actie="correctie-open" data-ond="${esc(o.id)}" data-jaar="${y}" data-lijst="${lijstNaam}">${icoon('correctie')}${esc(y)}</button>`).join('')}</div></div>`;
  };
  const besluit = renderInkomensbesluitOnderneming(d, r, o);
  return `<section class="reken-paneel" aria-labelledby="reken-aanpassen-titel">
    <div class="reken-paneel-kop"><h2 id="reken-aanpassen-titel">Aanpassen voor ${esc(a.naam)}</h2></div>
    <div class="reken-aanpassen">
      <h3>Rekenwaarde aanpassen</h3>
      <p class="reken-neutraal">Leg per jaar een correctie op het resultaat of de balans vast. ZIB rekent daarna opnieuw; de correctie staat in de rekenstappen en het rapport.</p>
      <div class="raster-2">${correcties('winst', 'Correcties op het resultaat', WINST_CORRECTIES, 'winstCorrecties')}${correcties('vermogen', 'Correcties op de balans', VERMOGENS_CORRECTIES, 'vermogensCorrecties')}</div>
      <h3>Inkomen overrulen of 0-inkomen afgeven</h3>
      ${besluit || '<p class="reken-neutraal">Bij dit toetskader stelt de geldverstrekker of de rekenexpert het inkomen vast. Een besluit per onderneming is daarom niet beschikbaar; gebruik de invoer van het beleid.</p>'}
    </div>
  </section>`;
}

export function renderOndernemingBerekening(d, r, a, { details = '', weergave = '' } = {}) {
  if (!a) return renderRekenwerkruimte(d, r);
  const bron = (d.ondernemingen || []).find((o) => o.id === a.id);
  const jaren = [...new Set([...r.T, ...(r.C ? [r.C] : [])])].sort((x, y) => x - y);
  return `<div class="berekening rekenwerkruimte${ui.formules ? '' : ' zonder-formules'}">
    ${(d.ondernemingen || []).length > 1 ? ondernemingKeuze(d, 'berekening', a.id) : ''}
    <section class="reken-paneel"${r.inkomensanalyse ? '' : ` data-beoordelingskader="${esc(r.kader)}"`}>
      <div class="reken-paneel-kop"><div>${linkNaar(d, 'berekening', 'Alle uitkomsten')}<h2>${esc(a.naam)}</h2>${r.inkomensanalyse ? '' : `<p class="reken-neutraal">${esc(r.kaderCfg.kort)} · ${esc(r.kaderVersie)}</p>`}</div>
      ${linkNaar(d, 'invoer', 'Cijfers bewerken', { ondId: a.id })}</div>
    </section>
    ${renderInkomensberekeningOnderneming(d, r, a)}
    ${renderOndernemingInkomen(d, r, a)}
    <details class="stappen reken-uitklap"><summary>Onderliggende jaarcijfers</summary><div class="reken-uitklap-inhoud">${jaarTabelBedrijf(a, bron, jaren, r.C)}</div></details>
    ${r.inkomensanalyse ? `<section class="reken-paneel"><h2>Uitkomsten voor het dossier</h2><p>De kaders berekenen een dossieruitkomst. Voor meerdere ondernemingen is die niet altijd aan één onderneming toe te rekenen.</p>${renderAnalyseTabel(d, undefined, { compact: true })}</section>` : `<section class="reken-paneel"><div class="reken-paneel-kop"><h2>Rekenstappen</h2>${weergave}</div>${renderTrace({ ...a.trace, secties: (a.trace?.secties || []).filter((s) => !['controles', 'voorwaarden'].includes(s.groep)) })}${r.beleid ? `<details class="stappen reken-uitklap"><summary>Berekening volgens ${esc(r.kaderCfg.kort)}</summary><div class="reken-uitklap-inhoud">${renderTrace({ ...r.trace, secties: (r.trace?.secties || []).filter((s) => s.groep === 'inkomen') })}</div></details>` : ''}${details}</section>`}
    ${ondernemingAanpassen(d, r, a)}
  </div>`;
}

export function renderRekenwerkruimte(d, r, { berekend = false } = {}) {
  const analyse = r.inkomensanalyse && berekend;
  return `<div class="berekening rekenwerkruimte${ui.formules ? '' : ' zonder-formules'}">
    ${renderRekenkeuzes(d, r, berekend)}
    ${berekend ? `<div id="rekenresultaten" class="rekenwerkruimte">${analyse ? analysePaneel(d, vergelijkKaders(d), true, true) : ''}${renderRekenUitkomst(d, r)}${analyse ? '' : renderRekenBronvergelijking(d, r)}</div>` : ''}
  </div>`;
}
