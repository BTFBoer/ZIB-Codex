import { kanBoekjaarSplitsen, splitsgrens, controleerSplitsing } from '../engine/boekjaarsplitsing.js';
import { BALANS_RIJEN, DIVERSEN_RIJEN, VW_RIJEN } from '../schema/fields.js';
import { esc, fmt, num } from '../util.js';

const secties = { balans: BALANS_RIJEN, vw: VW_RIJEN, div: DIVERSEN_RIJEN };
function leesbaar(punt) {
  return punt.replace(/^(balans|vw|div)\.([\w]+):/, (match, sectie, key) =>
    (secties[sectie].find((x) => x.k === key)?.label || key) + ':');
}

export function boekjaarPaneel(ond, jaren) {
  return jaren.map((jaar) => {
    const origineel = ond.bronboekjaren?.[jaar];
    const j = origineel || ond.jaren?.[jaar];
    if (!j || !splitsgrens(j.van, j.tot)) return '';
    if (!origineel) {
      if (!jaren.includes(jaar - 1) || !kanBoekjaarSplitsen(ond, jaar)) return '';
      return `<section class="melding"><strong>Verlengd boekjaar ${fmt.datum(j.van)} – ${fmt.datum(j.tot)}</strong>
        <p>Met een specificatie uit de administratie kun je twee aansluitende perioden invoeren. InCoyle bewaart de oorspronkelijke jaarrekening en controleert de aansluiting per post.</p>
        <button type="button" class="knop sec klein" data-actie="boekjaar-splitsen" data-ond="${esc(ond.id)}" data-jaar="${jaar}">Verdeel boekjaar over twee perioden</button></section>`;
    }
    const punten = controleerSplitsing(ond, jaar);
    const rij = (naam, waarde, detail = false) => `<tr${detail ? ' class="waarvan"' : ''}><th scope="row">${esc(naam)}</th><td class="num">${fmt.getal(num(waarde), Number.isInteger(num(waarde)) ? 0 : 2)}</td></tr>`;
    const tabel = Object.entries(secties).flatMap(([sectie, rijen]) => rijen
      .filter((r) => r.k && j[sectie]?.[r.k] != null && typeof j[sectie][r.k] !== 'boolean')
      .flatMap((r) => [rij(r.label, j[sectie][r.k]), ...(r.detail || [])
        .filter(([k]) => j[`${sectie}Detail`]?.[r.k]?.[k] != null)
        .map(([k, naam]) => rij(naam, j[`${sectie}Detail`][r.k][k], true))])).join('');
    return `<details class="paneel"><summary><strong>Periodeverdeling ${jaar - 1} en ${jaar}</strong> · ${punten.length ? 'Aansluiting controleren' : 'Aangesloten op het bronboekjaar'}</summary>
      <p>Vul de werkelijke posten in bij Balans, V&amp;W en Diversen. De IB-aangifte volgt het kalenderjaar.</p>
      ${punten.length ? `<ul>${punten.map((p) => `<li>${esc(leesbaar(p))}</li>`).join('')}</ul>` : ''}
      <details><summary>Oorspronkelijke jaarrekening ${fmt.datum(j.van)} – ${fmt.datum(j.tot)}</summary><table class="tabel"><thead><tr><th>Post</th><th class="num">Bronbedrag</th></tr></thead><tbody>${tabel}</tbody></table></details></details>`;
  }).join('');
}
