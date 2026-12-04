import { bereken, vergelijkDossierVoorKader } from '../engine/index.js';
import { KADERS, KADER_VOLGORDE } from '../engine/kaders.js';
import { ontbrekendeBronvelden } from '../engine/ontbrekende-bronvelden.js';
import { redenOpenInkomen } from '../engine/reken-invoer.js';
import { esc, naamAanvrager } from '../util.js';
import { bronveldenTabel } from './bronvelden.js';

export function renderBronoverzicht(dossierId) {
  const terug = dossierId ? `<a class="reken-link" href="#/dossier/${encodeURIComponent(dossierId)}/berekening">Terug naar berekening</a>`
    : '<a class="reken-link" href="#/klanten">Terug naar aanvragen</a>';
  return `<section class="reken-paneel" data-bronoverzicht aria-labelledby="bronoverzicht-titel">
    ${terug}
    <h1 id="bronoverzicht-titel">Ontbrekende brongegevens</h1>
    <p>Open een toetskader en kies een periode om naar het bijbehorende bedrag in het dossier te gaan.</p>
    <div class="bronoverzicht-filters">
      <label class="veld"><span>Dossier</span><select data-brondossier disabled><option value="">Alle dossiers</option></select></label>
      <label class="veld"><span>Geldverstrekker of toetskader</span><select data-bronkader disabled><option value="">Alle toetskaders</option></select></label>
    </div>
    <p class="reken-neutraal" role="status" data-brontelling>Dossiers controleren…</p>
    <div data-bronresultaten></div></section>`;
}

function dossierNaam(d) {
  return [d.nummer, d.ondernemingen?.[0]?.naam || naamAanvrager(d.aanvrager)].filter(Boolean).join(' · ');
}

export function bronvragenVoorDossier(dossier) {
  const d = { ...dossier, soort: 'ANALYSE' };
  const combinaties = [];
  for (const id of KADER_VOLGORDE) {
    try {
      const ikv = vergelijkDossierVoorKader(d, id);
      const r = bereken(ikv);
      const reden = redenOpenInkomen(ikv, r);
      if (reden?.titel !== 'Invoer aanvullen') continue;
      combinaties.push({ id, naam: r.kaderCfg.kort, velden: ontbrekendeBronvelden(ikv, r), uitleg: reden.tekst });
    } catch (error) {
      combinaties.push({ id, naam: KADERS[id].kort, fout: error.message || 'Berekening mislukt.' });
    }
  }
  return combinaties;
}

export async function vulBronoverzicht(el, dossiers, geselecteerd) {
  const dossierkeuze = el.querySelector('[data-brondossier]');
  const kaderkeuze = el.querySelector('[data-bronkader]');
  const status = el.querySelector('[data-brontelling]');
  const resultaten = el.querySelector('[data-bronresultaten]');
  const bewaard = history.state?.bronoverzicht;
  const dossierfilter = bewaard?.dossier ?? geselecteerd ?? '';
  const kaderfilter = bewaard?.kader || '';
  const rijen = [];
  const kaders = new Set();
  function filter() {
    let n = 0, fouten = 0, aantalDossiers = 0;
    for (const groep of rijen) {
      let zichtbaar = false;
      for (const regel of groep.querySelectorAll('[data-kader]')) {
        const toon = (!dossierkeuze.value || groep.dataset.dossier === dossierkeuze.value)
          && (!kaderkeuze.value || regel.dataset.kader === kaderkeuze.value);
        regel.hidden = !toon;
        if (!toon) continue;
        zichtbaar = true;
        if (regel.hasAttribute('data-fout')) fouten++; else n++;
      }
      groep.hidden = !zichtbaar;
      if (zichtbaar) aantalDossiers++;
    }
    status.textContent = n
      ? `${n} open ${n === 1 ? 'combinatie' : 'combinaties'} in ${aantalDossiers} ${aantalDossiers === 1 ? 'dossier' : 'dossiers'}.`
      : 'Geen open bronvragen voor deze selectie.';
    if (fouten) status.textContent += ` Bij ${fouten} ${fouten === 1 ? 'toetskader kon' : 'toetskaders kon'} de berekening niet worden uitgevoerd.`;
  }
  // Elke dossierberekening geeft de browser daarna gelegenheid voor tekenen en navigatie.
  for (const d of [...dossiers].sort((a, b) => String(a.nummer).localeCompare(String(b.nummer), 'nl', { numeric: true }))) {
    await new Promise(resolve => setTimeout(resolve, 0));
    if (!el.isConnected) return;
    const regels = bronvragenVoorDossier(d);
    const naam = dossierNaam(d);
    if (!regels.length && d.id !== geselecteerd) continue;
    dossierkeuze.add(new Option(naam, d.id));
    if (!regels.length) continue;
    const groep = document.createElement('section');
    groep.className = 'bronoverzicht-dossier';
    groep.dataset.dossier = d.id;
    groep.hidden = !!dossierfilter && dossierfilter !== d.id;
    groep.innerHTML = `<h2>${esc(naam)}</h2>` + regels.map(x => {
      kaders.add(x.id);
      return `<details class="bronoverzicht-kader" data-kader="${esc(x.id)}"${x.fout ? ' data-fout' : ''}>
        <summary>${esc(x.naam)}</summary>${x.fout ? `<p>${esc(x.fout)}</p>` : x.velden.length
          ? bronveldenTabel(d, x.velden) : `<p>${esc(x.uitleg)}</p>`}</details>`;
    }).join('');
    resultaten.append(groep);
    rijen.push(groep);
  }
  if (!el.isConnected) return;
  for (const id of KADER_VOLGORDE.filter(id => kaders.has(id))) kaderkeuze.add(new Option(KADERS[id].kort, id));
  dossierkeuze.value = dossierfilter;
  kaderkeuze.value = kaderfilter;
  for (const groep of rijen) {
    for (const regel of groep.querySelectorAll('details[data-kader]')) {
      regel.open = bewaard?.open?.includes(groep.dataset.dossier + '/' + regel.dataset.kader) || false;
    }
  }
  function onthoud() {
    const open = [...resultaten.querySelectorAll('details[open][data-kader]')]
      .map(regel => regel.closest('[data-dossier]').dataset.dossier + '/' + regel.dataset.kader);
    history.replaceState({ ...history.state, bronoverzicht: { dossier: dossierkeuze.value, kader: kaderkeuze.value, open } }, '');
  }
  dossierkeuze.disabled = false;
  kaderkeuze.disabled = false;
  el.addEventListener('change', () => { filter(); onthoud(); });
  resultaten.addEventListener('toggle', e => {
    if (el.isConnected && e.target.matches('details[data-kader]')) onthoud();
  }, true);
  filter();
}
