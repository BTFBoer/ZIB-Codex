import { esc } from '../util.js';
import { RECHTSVORMEN } from '../engine/kaders.js';
import { icoon } from './ui.js';

/** De keuze verwijst naar hetzelfde werkblad voor een andere onderneming. */
export function ondernemingKeuze(d, tab, id, { alle = false } = {}) {
  const ondernemingen = d.ondernemingen || [];
  if (!ondernemingen.length) return '';
  const index = ondernemingen.findIndex((o) => o.id === id);
  const huidig = ondernemingen[index];
  const pad = (ondId) => `#/dossier/${encodeURIComponent(d.id)}/${tab}${ondId ? `/${encodeURIComponent(ondId)}` : ''}`;
  const naam = (o) => o.naam || 'Naamloze onderneming';
  const ouder = ondernemingen.find((o) => o.id === huidig?.parentId);
  const context = huidig ? [RECHTSVORMEN[huidig.rechtsvorm]?.label, ouder && `Deelneming van ${naam(ouder)}`].filter(Boolean).join(' · ') : 'Cijfers van de hele groep';
  const aantal = ondernemingen.length;
  return `<div class="onderneming-context">
    <span class="onderneming-ico" aria-hidden="true">${icoon('gebouw')}</span>
    <div class="onderneming-veld">
      ${aantal === 1 ? `<span class="context-label">Onderneming</span><strong>${esc(naam(ondernemingen[0]))}</strong>` : `<label class="context-label" for="bron-onderneming">Onderneming</label>
      <select id="bron-onderneming" data-actie="dossier-route">
        ${alle ? `<option value="${esc(pad(''))}"${huidig ? '' : ' selected'}>Alle ondernemingen</option>` : ''}
        ${ondernemingen.map((o) => `<option value="${esc(pad(o.id))}"${o.id === huidig?.id ? ' selected' : ''}>${esc(naam(o))}</option>`).join('')}
      </select>`}
      ${context ? `<small>${esc(context)}</small>` : ''}
    </div>
    ${aantal > 1 ? `<span class="context-aantal">${huidig ? `${index + 1} van ${aantal}` : `${aantal} ondernemingen`}</span>` : ''}
  </div>`;
}
