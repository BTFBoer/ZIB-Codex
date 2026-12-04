import { addMonthsISO, parseISO } from './periods.js';
import { bedrijfsverloop } from './bedrijfsverloop.js';

const datumGeldig = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !!parseISO(s);
const positief = n => Number(n) > 0;
const onbekend = reden => ({ beschikbaar: false, start: '', maanden: null, startY: null, reden, naam: '' });

function duurVanaf(start, peildatum, reden, naam = '') {
  const a = parseISO(start);
  const b = parseISO(peildatum);
  let heel = (b.y - a.y) * 12 + b.m - a.m;
  if (addMonthsISO(start, heel) > peildatum) heel--;
  const laatste = Date.parse(addMonthsISO(start, heel));
  const volgende = Date.parse(addMonthsISO(start, heel + 1));
  const maanden = heel + (Date.parse(peildatum) - laatste) / (volgende - laatste);
  return { beschikbaar: heel < 36, start, maanden, startY: a.y, reden, naam };
}

function verwerving(o, datum) {
  const jaren = Object.entries(o.jaren || {}).sort(([a], [b]) => Number(a) - Number(b));
  let sinds;
  for (const [jaar, j] of jaren) {
    const v = j.aandelenwijziging;
    if (v && v.voorPct !== '' && v.voorPct != null && Number(v.voorPct) === 0 && positief(j.aandeelPct)) {
      sinds = datumGeldig(v.datum) && v.datum <= datum ? v.datum : null;
    } else if (j.aandeelPct != null && j.aandeelPct !== '' && Number(j.aandeelPct) === 0 && Number(jaar) <= Number(datum.slice(0, 4))) {
      sinds = null;
    }
  }
  return sinds;
}

function eerdereWerkmaatschappijen(holding, ondernemingen, start, datum) {
  const stapel = [holding.id];
  const bezocht = new Set(stapel);
  const ouder = [];
  const jaar = Number(datum.slice(0, 4));
  while (stapel.length) {
    const id = stapel.pop();
    for (const o of ondernemingen) {
      if (bezocht.has(o.id) || o.actief === false) continue;
      const extra = o.extraParents?.some(p => p.id === id && positief(p.pct)
        && (!p.vanaf || Number(p.vanaf) <= jaar) && (!p.tot || Number(p.tot) >= jaar));
      if (o.parentId !== id && !extra) continue;
      bezocht.add(o.id);
      const v = o.voortzetting;
      if (v?.soort === 'overname' && v.onderbouwd && String(v.toelichting || '').trim() && datumGeldig(v.datum) && v.datum >= start) continue;
      stapel.push(o.id);
      if ((o.startdatum || o.startActiviteiten || datum) < start) ouder.push(o);
    }
  }
  return ouder;
}

/** De doorlopende ondernemersduur van de aanvrager, los van de ouderdom van afzonderlijke rechtspersonen. */
export function ondernemersduur(dossier, datum, voortgezetteStart) {
  if (!datumGeldig(datum)) return onbekend('Vul de peildatum in om de ondernemersduur te bepalen.');
  if (!voortgezetteStart) {
    const verloop = bedrijfsverloop(dossier, datum);
    dossier = verloop.dossier;
    voortgezetteStart = verloop.sinds;
  }
  const historiek = dossier.ondernemershistorie;
  if (datumGeldig(historiek?.sinds) && historiek.sinds <= datum && String(historiek.onderbouwing || '').trim()) {
    return duurVanaf(historiek.sinds, datum, 'Onderbouwde persoonlijke ondernemershistorie.');
  }

  const ondernemingen = dossier.ondernemingen || [];
  const hoofden = ondernemingen.filter(o => !o.parentId && o.actief !== false && !(o.einddatum && o.einddatum < datum)
    && (o.rechtsvorm === 'EZ' || o.aandeelPct == null || o.aandeelPct === '' || positief(o.aandeelPct)));
  const kandidaten = [];
  let onduidelijk = false;
  let onzekereOvergang = false;
  for (const o of hoofden) {
    const v = o.voortzetting;
    let start = o.startActiviteiten || o.startdatum;
    if (v?.soort === 'overname') {
      start = v.onderbouwd && String(v.toelichting || '').trim() ? v.datum : null;
    } else if (v?.soort === 'rechtsvormwijziging') {
      start = voortgezetteStart.get(o.id);
    } else if (o.rechtsvorm === 'BV' || o.rechtsvorm === 'NV') {
      // De start van de activiteiten kan bij een nieuw opgerichte holding die van een voorganger zijn.
      // Voor de persoonlijke duur telt eerdere historie uitsluitend met persoonlijke onderbouwing.
      start = o.startdatum || o.startActiviteiten;
    }
    const gekocht = verwerving(o, datum);
    if (gekocht !== undefined) start = gekocht === null ? null : (start && start > gekocht ? start : gekocht);
    if (!datumGeldig(start) || start > datum) {
      onduidelijk = true;
      if (v?.soort || gekocht !== undefined) onzekereOvergang = true;
      continue;
    }

    const leeftijd = duurVanaf(start, datum, 'Start van een eigen actieve onderneming.', o.naam);
    kandidaten.push(leeftijd);
    if (!leeftijd.beschikbaar || v?.soort || gekocht) continue;
    // Een belang van de huidige holding in een oudere BV zegt niets over het eerdere persoonlijke belang.
    for (const dochter of eerdereWerkmaatschappijen(o, ondernemingen, start, datum)) {
      onduidelijk = true;
      onzekereOvergang = true;
      // Persoonlijk DGA-loon uit diezelfde werkmaatschappij in de IB-aangifte is bewijs van activiteit
      // uiterlijk aan het einde van dat jaar. Vereis een aaneengesloten reeks tot de holdingstart.
      let oudste = Number(start.slice(0, 4));
      for (let jaar = oudste - 1; jaar > 0 && positief(dossier.ib?.[jaar]?.perOnd?.[dochter.id]?.loon); jaar--) oudste = jaar;
      const uiterlijk = `${oudste}-12-31`;
      if (addMonthsISO(uiterlijk, 36) <= datum && oudste < Number(start.slice(0, 4))) {
        kandidaten.push(duurVanaf(uiterlijk, datum, 'Minimaal drie jaar eigen DGA-activiteit volgt uit de opeenvolgende IB-aangiften van de werkmaatschappij.', dochter.naam));
      }
    }
  }
  kandidaten.sort((a, b) => a.start.localeCompare(b.start));
  const beste = kandidaten[0];
  if (beste && (!beste.beschikbaar || !onduidelijk)) return beste;
  const reden = onzekereOvergang
    ? 'Onderbouw sinds wanneer de aanvrager zelf doorlopend ondernemer is. Bij een overname telt de persoonlijke overdrachtsdatum.'
    : 'Vul de startdatum van de eigen ondernemersactiviteit in bij de onderneming, of leg de persoonlijke begindatum met onderbouwing vast bij Algemene rekenkeuzes.';
  return { ...onbekend(reden), onzekereOvergang };
}
