// Tabblad Documenten: per sectie (Algemeen / Privé en elke onderneming) de stukken met een uploadvak per stuk
// en de beoordeling door de acceptant: benodigd, akkoord of niet akkoord met toelichting, met de initialen van
// wie het stuk heeft beoordeeld. Afgekeurde bestanden blijven bewaard en staan onder het plusje bij het stuk.
import { esc, fmt, num } from '../util.js';
import { icoon, pil } from './ui.js';
import { datumKort } from './layout.js';
import { ui } from './uistate.js';
import { DOC_ACCEPT, documentOverzicht } from '../schema/documenten.js';

const STATUS = {
  ontbreekt: ['attentie', 'Ontbreekt'],
  opnieuw: ['niet_akkoord', 'Opnieuw aanleveren'],
  te_beoordelen: ['info', 'Te beoordelen'],
  akkoord: ['akkoord', 'Akkoord'],
  niet_benodigd: ['neutraal', 'Niet benodigd'],
};

const grootte = (b) => `${fmt.getal(Math.max(1, Math.round(num(b.grootte) / 1024)))} kB`;
const sectieAnker = (id) => `doc-${String(id).replace(/[^a-zA-Z0-9_-]/g, '-')}`;

export function documentOpenen(b, inhoud, klasse) {
  const bron = b.companiesHouse;
  if (/^[A-Z0-9]{8}$/.test(bron?.bedrijf || '') && /^[A-Za-z0-9_-]+$/.test(bron?.deponering || '')) {
    const url = `https://find-and-update.company-information.service.gov.uk/company/${bron.bedrijf}/filing-history/${bron.deponering}/document?format=pdf&amp;download=0`;
    return `<a class="${klasse}" href="${url}" target="_blank" rel="noopener noreferrer" title="Openen bij Companies House">${inhoud}</a>`;
  }
  return `<button type="button" class="${klasse}" data-actie="doc-download" data-id="${esc(b.id)}" title="Openen">${inhoud}</button>`;
}

function bestandItem(b, { verwijderen = true } = {}) {
  const info = [grootte(b), b.aangemaakt ? datumKort(b.aangemaakt) : '', b.door || '', b.concept ? 'nog niet opgeslagen' : ''].filter(Boolean).join(' · ');
  const inhoud = `${icoon('document')}<span>${esc(b.naam || 'document')}</span>`;
  return `<li>${documentOpenen(b, inhoud, 'knop link doc-open')}
    <span class="dempen klein">${esc(info)}</span>${verwijderen ? `<button type="button" class="knop link klein doc-weg" data-actie="doc-verwijderen" data-id="${esc(b.id)}" title="Verwijderen" aria-label="${esc(`${b.naam || 'Document'} verwijderen`)}">${icoon('sluit')}</button>` : ''}</li>`;
}

function uploadVak(rij) {
  return `<label class="doc-drop" data-doc-drop data-regel="${esc(rij.sleutel)}">
      <input type="file" multiple class="doc-drop-invoer" data-actie="doc-regel-upload" data-regel="${esc(rij.sleutel)}" accept="${DOC_ACCEPT}" aria-label="${esc(`Bestanden kiezen of slepen voor ${rij.label || 'dit stuk'}`)}">
      <span class="doc-drop-tekst" aria-hidden="true"><b>Kies bestanden</b> of sleep ze hierheen</span></label>`;
}

function afkeurNotitie(c) {
  return `<p class="doc-afkeur">${icoon('waarschuwing')}<span><b>Niet akkoord</b>${c.initialen ? ` (${esc(c.initialen)}, ${esc(datumKort(c.datum))})` : ''}${c.toelichting ? `: ${esc(c.toelichting)}` : ''}</span></p>`;
}

function afkeurRij(rij) {
  return `<tr class="doc-subrij doc-afkeur-rij"><td colspan="6">
    <label class="veld"><span>Toelichting bij niet akkoord voor ${esc(rij.label || 'dit stuk')} (verplicht)</span>
      <textarea rows="2" id="doc-toelichting" data-doc-toelichting placeholder="Wat ontbreekt of klopt niet? De toelichting gaat mee in de mail aan de adviseur.">${esc(ui.documenten.toelichting || '')}</textarea></label>
    <div class="acties"><button type="button" class="knop" data-actie="doc-afkeuren-bevestig" data-regel="${esc(rij.sleutel)}">Niet akkoord geven</button>
      <button type="button" class="knop sec" data-actie="doc-afkeuren-annuleer">Annuleren</button>
      <span class="dempen klein">Het stuk gaat weer open. De huidige bestanden blijven bewaard onder het plusje.</span></div></td></tr>`;
}

function historieRij(rij) {
  const c = rij.controle || {};
  const perId = new Map(rij.eerdere.map((b) => [b.id, b]));
  const getoond = new Set();
  const blokken = (c.historie || []).filter((h) => h.actie === 'niet_akkoord').map((h) => {
    const docs = (h.docIds || []).map((id) => perId.get(id)).filter((b) => b && !getoond.has(b.id));
    docs.forEach((b) => getoond.add(b.id));
    if (!docs.length) return '';
    return `<li><p><b>Niet akkoord</b>${h.initialen ? ` · ${esc(h.initialen)}` : ''}${h.datum ? ` · ${esc(datumKort(h.datum))}` : ''}${h.toelichting ? `: ${esc(h.toelichting)}` : ''}</p>
      <ul class="doc-bestanden">${docs.map((b) => bestandItem(b, { verwijderen: false })).join('')}</ul></li>`;
  }).filter(Boolean);
  const rest = rij.eerdere.filter((b) => !getoond.has(b.id));
  if (rest.length) blokken.push(`<li><p><b>Eerder aangeleverd</b></p><ul class="doc-bestanden">${rest.map((b) => bestandItem(b, { verwijderen: false })).join('')}</ul></li>`);
  return `<tr class="doc-subrij doc-historie-rij"><td colspan="6"><p class="dempen klein">Eerder aangeleverd bij ${esc(rij.label || 'dit stuk')}</p><ul class="doc-historie">${blokken.join('')}</ul></td></tr>`;
}

function rijHTML(rij, mag) {
  const [klasse, tekst] = STATUS[rij.status] || STATUS.ontbreekt;
  const c = rij.controle || {};
  const open = ui.documenten.historie.has(rij.sleutel);
  const afkeuren = mag && ui.documenten.afkeuren === rij.sleutel;
  const label = rij.label || '';
  const sleutel = esc(rij.sleutel);
  const naam = rij.handmatig
    ? `<input class="doc-regelnaam" data-doc-regelnaam="${esc(rij.regelId)}" value="${esc(label)}" placeholder="Omschrijving van het document" aria-label="Omschrijving van het document">`
    : `<span class="doc-label">${esc(label)}</span>`;
  const plus = rij.eerdere.length
    ? `<button type="button" class="doc-uitklap" data-actie="doc-historie" data-regel="${sleutel}" aria-expanded="${open}" title="${open ? 'Eerder aangeleverde documenten verbergen' : 'Eerder aangeleverde documenten tonen'}">${open ? '−' : '+'}<span class="sr"> ${rij.eerdere.length} eerder aangeleverd</span></button>` : '';
  const weg = rij.handmatig && !rij.huidige.length && !rij.eerdere.length
    ? `<button type="button" class="knop link klein doc-regel-weg" data-actie="doc-regel-verwijderen" data-regel="${esc(rij.regelId)}" title="Regel verwijderen" aria-label="Regel verwijderen">${icoon('prullenbak')}</button>` : '';
  const toonAfkeur = c.status === 'niet_akkoord' && (rij.status === 'opnieuw' || rij.status === 'te_beoordelen');
  const bestanden = rij.huidige.length
    ? `<ul class="doc-bestanden">${rij.huidige.map((b) => bestandItem(b, { verwijderen: rij.status !== 'akkoord' })).join('')}</ul>` : '';
  const beoordeeld = (rij.status === 'akkoord' || rij.status === 'opnieuw') && c.initialen
    ? `<abbr title="${esc(`${c.door || ''}${c.datum ? `, ${datumKort(c.datum)}` : ''}`)}">${esc(c.initialen)}</abbr>` : '';
  const alleenAcceptant = mag ? '' : ' title="Alleen de acceptant kan dit wijzigen"';
  const kanAkkoord = mag && (rij.huidige.length > 0 || rij.status === 'akkoord');
  const kanAfkeuren = mag && (rij.huidige.length > 0 || rij.status === 'opnieuw');
  return `<tr class="doc-rij" data-status="${rij.status}" data-regel="${sleutel}">
    <th scope="row" class="doc-stuk"><div class="doc-stuk-kop">${plus}${naam}${weg}</div>
      ${rij.hint && rij.toonHint !== false ? `<small class="dempen doc-hint">${esc(rij.hint)}</small>` : ''}
      <span class="doc-status">${pil(klasse, tekst)}</span></th>
    <td class="doc-bestandcel" data-label="Doc naam">${bestanden}${toonAfkeur ? afkeurNotitie(c) : ''}${rij.status === 'akkoord' ? '' : uploadVak(rij)}</td>
    <td class="doc-vink doc-benodigd" data-label="Benodigd"><input type="checkbox" data-actie="doc-benodigd" data-regel="${sleutel}"${rij.benodigd ? ' checked' : ''}${mag ? '' : ' disabled'} aria-label="${esc(`Benodigd: ${label}`)}"${alleenAcceptant}></td>
    <td class="doc-vink" data-label="Akkoord"><input type="checkbox" class="doc-akkoord" data-actie="doc-akkoord" data-regel="${sleutel}"${rij.status === 'akkoord' ? ' checked' : ''}${kanAkkoord ? '' : ' disabled'} aria-label="${esc(`Akkoord: ${label}`)}"${alleenAcceptant}></td>
    <td class="doc-vink" data-label="Niet akkoord"><input type="checkbox" class="doc-nietakkoord" data-actie="doc-niet-akkoord" data-regel="${sleutel}"${rij.status === 'opnieuw' || afkeuren ? ' checked' : ''}${kanAfkeuren ? '' : ' disabled'} aria-label="${esc(`Niet akkoord: ${label}`)}"${alleenAcceptant}></td>
    <td class="doc-vink doc-door" data-label="Initialen">${beoordeeld}</td></tr>${afkeuren ? afkeurRij(rij) : ''}${open && rij.eerdere.length ? historieRij(rij) : ''}`;
}

function sectieHTML(s, mag) {
  const anker = sectieAnker(s.id);
  const catalogus = s.optioneel.map((x) => `<li><button type="button" class="knop link klein" data-actie="doc-regel-toevoegen" data-sectie="${esc(s.id)}" data-categorie="${esc(x.categorie)}" data-naam="${esc(x.naam)}">${esc(x.naam)}</button>${x.bron ? `<small class="dempen">optioneel volgens ${esc(x.bron)}${x.hint ? `: ${esc(x.hint)}` : ''}</small>` : ''}</li>`).join('');
  return `<section class="paneel doc-sectie" aria-labelledby="${anker}">
    <div class="doc-sectiekop"><h2 id="${anker}">${esc(s.titel)}</h2>${s.meta ? `<span class="dempen klein">${esc(s.meta)}</span>` : ''}</div>
    <div class="scroll"><table class="tabel doc-tabel">
      <thead><tr><th scope="col">Stuk</th><th scope="col">Doc naam</th><th scope="col" class="doc-vink">Benodigd</th><th scope="col" class="doc-vink">Akkoord</th><th scope="col" class="doc-vink">Niet akkoord</th><th scope="col" class="doc-vink">Initialen</th></tr></thead>
      <tbody>${s.rijen.map((x) => rijHTML(x, mag)).join('') || '<tr><td colspan="6" class="leeg">Het toetskader vraagt hier geen stukken. Voeg zo nodig een document toe.</td></tr>'}
        <tr class="doc-rij doc-overig"><th scope="row" class="doc-stuk"><span class="doc-label">Overig</span><small class="dempen doc-hint">Een eigen document met een eigen omschrijving.</small></th>
          <td colspan="5"><button type="button" class="knop link" data-actie="doc-regel-toevoegen" data-sectie="${esc(s.id)}" data-categorie="overig">${icoon('plus')}Overig document toevoegen</button></td></tr>
        <tr class="doc-rij doc-plus"><td colspan="6"><details><summary>${icoon('plus')}Optionele documenten en verklaringen</summary>
          <ul class="doc-catalogus">${catalogus}</ul></details></td></tr>
      </tbody></table></div>
    ${s.losse.length ? `<div class="doc-losse"><h3>Niet ingedeelde documenten (${s.losse.length})</h3>
      <p class="dempen klein">Eerder geüpload, maar niet gekoppeld aan een stuk in deze lijst, bijvoorbeeld omdat de berekeningsdatum of de structuur is gewijzigd.</p>
      <ul class="doc-bestanden">${s.losse.map((b) => bestandItem(b)).join('')}</ul></div>` : ''}
  </section>`;
}

/**
 * @param {object} d dossier
 * @param {object} r uitkomst van bereken(d)
 * @param {object[]} docs documenten van het dossier, inclusief nog niet opgeslagen uploads
 * @param {{magBeoordelen?:boolean}} [opties] mag de gebruiker stukken beoordelen (acceptant)?
 */
export function renderDossierDocumenten(d, r, docs, { magBeoordelen = false } = {}) {
  if (ui.documenten.dossierId !== d.id) {
    ui.documenten = { dossierId: d.id, afkeuren: null, toelichting: '', historie: new Set() };
  }
  const ov = documentOverzicht(d, r, docs);
  const t = ov.telling;
  const datum = r?.datum ? String(r.datum).split('-').reverse().join('-') : '';
  const eisen = (r?.vereisten?.teksten || []).join(' ');
  const kader = r?.kaderCfg?.kort || r?.kaderNaam || '';
  const oefenpakket = d.demo && d.id === 'dos_demo_bijzonder_getijwerk'
    ? 'ZIB-oefendossier-0157-Getijwerk.zip'
    : d.demo && /^ZIB-2026-015[0-5]$/.test(d.nummer) && d.id.startsWith('dos_demo_bijzonder_') ? 'ZIB-oefendossiers-0150-0155.zip' : '';
  return `<div class="paneel doc-kop">
    <div class="paginakop" style="margin:0 0 6px"><h2>Benodigde stukken</h2>
      ${ov.ontbrekend.length ? `<button type="button" class="knop sec" data-actie="mail-adviseur">${icoon('mail')}Ontbrekende stukken mailen naar adviseur</button>` : ''}</div>
    <p class="doc-telling">${pil(t.ontbreekt ? 'attentie' : 'akkoord', `${t.ontbreekt} ${t.ontbreekt === 1 ? 'ontbreekt' : 'ontbreken'}`)} ${pil('info', `${t.teBeoordelen} te beoordelen`)} ${pil('akkoord', `${t.akkoord} akkoord`)}
      <span class="dempen klein">van ${t.benodigd} benodigde ${t.benodigd === 1 ? 'stuk' : 'stukken'}</span></p>
    ${eisen ? `<p class="dempen klein">Berekeningsdatum ${esc(datum)}${kader ? ` (${esc(kader)})` : ''}: ${esc(eisen)}</p>` : ''}
    ${oefenpakket ? `<p><a class="knop sec klein" href="https://github.com/BTFBoer/ZIB-Codex/blob/main/voorbeelden/${oefenpakket}" target="_blank" rel="noopener noreferrer">${icoon('document')}Jaarstukken en leeswijzer (privé-GitHub)</a></p>` : ''}
    <p class="dempen klein">${magBeoordelen
    ? 'Als acceptant zet je Benodigd uit als een stuk niet nodig is en geef je akkoord of niet akkoord. Bij niet akkoord vul je een toelichting in en gaat het stuk weer open.'
    : 'Alleen de acceptant kan Benodigd uitzetten en stukken akkoord of niet akkoord geven.'}
      Sleep bestanden op het uploadvak of kies ze: pdf, afbeelding, Excel, Word, csv of tekst, maximaal 15 MB per bestand. Klik op Opslaan om documenten en beoordelingen te bewaren.</p>
  </div>
  ${ov.secties.map((s) => sectieHTML(s, magBeoordelen)).join('')}`;
}
