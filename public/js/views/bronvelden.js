import { ontbrekendeBronvelden } from '../engine/ontbrekende-bronvelden.js';
import { esc } from '../util.js';
import { kerninvoerPad } from './kerninvoer.js';
import { icoon } from './ui.js';

function veldLink(d, v, label) {
  const doel = kerninvoerPad(d, v.tab, v.ondId, v.bind);
  const naam = [v.post, v.label, v.onderneming, v.periode].filter(Boolean).join(' · ');
  return `<a class="bronveld-link" href="${esc(doel)}" aria-label="Invoerveld voor ${esc(naam)}">${esc(label)} ${icoon('pijl')}</a>`;
}

function periodeLink(d, v) {
  const heelJaar = v.periode === `01-01-${v.jaar} tot en met 31-12-${v.jaar}`;
  const label = heelJaar ? String(v.jaar) : v.periode;
  if (v.invoerkeuzes?.length) return `<div><span>${esc(label)}</span><div class="bronveld-perioden">
    ${v.invoerkeuzes.map(k => veldLink(d, { ...v, ...k }, k.label)).join('')}</div></div>`;
  if (!v.alternatieven?.length) return veldLink(d, v, label);
  const keuzes = [v, ...v.alternatieven.map(a => ({ ...v, ...a }))];
  return `<details class="bronveld-keuze"><summary>${esc(label)} · Kies de betaler</summary>
    <div>${keuzes.map(k => veldLink(d, k, k.onderneming)).join('')}</div></details>`;
}

export function bronveldenTabel(d, velden) {
  const groepen = new Map();
  for (const v of velden) {
    const sleutel = JSON.stringify([v.stuk, v.post, v.alternatieven?.length ? '' : v.onderneming, v.toelichting]);
    if (!groepen.has(sleutel)) groepen.set(sleutel, []);
    groepen.get(sleutel).push(v);
  }
  const rijen = [...groepen.values()].map(groep => {
    const v = groep[0];
    const bedrijf = v.alternatieven?.length ? 'Aanvrager' : v.onderneming;
    return `<tr><th scope="row"><strong>${esc(v.post)}</strong>${bedrijf ? `<small>${esc(bedrijf)}</small>` : ''}</th>
      <td>${esc(v.stuk)}${v.toelichting ? `<small>${esc(v.toelichting)}</small>` : ''}</td>
      <td><div class="bronveld-perioden">${groep.map(x => periodeLink(d, x)).join('')}</div></td></tr>`;
  }).join('');
  return `<table class="tabel bronvelden-tabel" aria-label="Benodigde stukken en invoervelden">
    <thead><tr><th scope="col">Bedrag of boekjaargegeven</th><th scope="col">Benodigd stuk</th><th scope="col">Periode en invoerveld</th></tr></thead>
    <tbody>${rijen}</tbody></table>`;
}

export function renderOntbrekendeBronvelden(d, r, velden = ontbrekendeBronvelden(d, r)) {
  if (!velden.length) return '';
  return `<section class="bronvelden" aria-label="Ontbrekende brongegevens" data-bronvelden="${esc(r.kader)}">
    <h3>Ontbrekende brongegevens</h3>
    <p class="reken-neutraal">${esc(d.nummer)} · ${esc(r.kaderCfg.kort)}. Kies de periode of het bronveld dat je wilt invullen.</p>
    ${bronveldenTabel(d, velden)}</section>`;
}
