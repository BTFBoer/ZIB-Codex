// De inschrijfdatum, de fiscale ingangsdatum en de persoonlijke ondernemershistorie kunnen verschillen.
// Alleen de rekenkopie wordt begrensd. De oorspronkelijke jaarstukken blijven in het dossier beschikbaar.
import { addDaysISO } from './periods.js';

function datumGeldig(datum) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datum || '')) return false;
  const tijd = Date.parse(datum);
  return Number.isFinite(tijd) && new Date(tijd).toISOString().slice(0, 10) === datum;
}

function ingevuldeOvergang(o) {
  const v = o.voortzetting;
  return v && (v.soort || v.voorgangerId || v.datum || v.onderbouwd || v.toelichting) ? v : null;
}

export function bedrijfsverloop(dossier, peildatum) {
  const onds = dossier.ondernemingen || [];
  const sinds = new Map();
  const historischVoor = new Map();
  const punten = [];
  if (!onds.some((o) => o.einddatum || ingevuldeOvergang(o))) return { dossier, sinds, historischVoor, punten };
  const perId = new Map(onds.map((o) => [o.id, o]));
  const einde = new Map();
  const voorganger = new Map();
  const opvolgers = new Map();
  const signaal = (o, tekst, jaar = null) => punten.push({ ondId: o.id, jaar, tekst: `${o.naam || o.id}: ${tekst}` });

  for (const o of onds) {
    if (datumGeldig(o.einddatum)) einde.set(o.id, o.einddatum);
    else if (o.einddatum) signaal(o, 'Controleer de einddatum van de onderneming.');
  }
  for (const o of onds) {
    const v = ingevuldeOvergang(o);
    if (!v) continue;
    if (!['rechtsvormwijziging', 'overname'].includes(v.soort) || !datumGeldig(v.datum)) {
      signaal(o, 'Vul de soort overgang en de economische of fiscale overdrachtsdatum in.');
      continue;
    }
    if (v.datum > peildatum) continue;
    if (!v.onderbouwd || !String(v.toelichting || '').trim()) {
      signaal(o, 'Onderbouw de overdrachtsdatum en de toerekening van de resultaten aan de aanvrager.');
      continue;
    }
    if (v.soort !== 'rechtsvormwijziging') continue;
    const oud = perId.get(v.voorgangerId);
    const tot = addDaysISO(v.datum, -1);
    const startOud = oud?.voortzetting?.datum || oud?.startActiviteiten || oud?.startdatum;
    if (!oud || oud === o || !datumGeldig(startOud) || startOud > tot || (einde.has(oud.id) && einde.get(oud.id) !== tot)) {
      signaal(o, 'Koppel de eigen voorganger en laat de einddatum aansluiten op de ingangsdatum van de nieuwe rechtsvorm.');
      continue;
    }
    voorganger.set(o.id, oud);
    if (!opvolgers.has(oud.id)) opvolgers.set(oud.id, []);
    opvolgers.get(oud.id).push(o);
  }
  for (const groep of opvolgers.values()) {
    if (groep.length > 1) {
      for (const o of groep) {
        voorganger.delete(o.id);
        signaal(o, 'Verdeel de historische activiteiten tussen de opvolgers voordat de ondernemershistorie wordt doorgetrokken.');
      }
    }
  }
  for (const [id, oud] of voorganger) {
    const o = perId.get(id);
    const van = o.voortzetting.datum;
    const tot = addDaysISO(van, -1);
    einde.set(oud.id, tot);
    const raaktGrens = (bedrijf, kant, grens) => Object.entries(bedrijf.jaren || {}).some(([y, j]) =>
      (j?.[kant] || `${y}-${kant === 'van' ? '01-01' : '12-31'}`) === grens);
    if (!raaktGrens(oud, 'tot', tot) || !raaktGrens(o, 'van', van)) {
      signaal(o, `De cijfers van de voorganger en opvolger sluiten nog niet aan op ${van}. Leg beide deelperioden vast.`, Number(van.slice(0, 4)));
    }
  }
  for (const o of onds) {
    const eind = einde.get(o.id);
    if (!voorganger.has(o.id) || o.meenemen === false || o.nulInkomen || (eind && eind < peildatum)) continue;
    let bron = o;
    while (voorganger.has(bron.id)) {
      bron = voorganger.get(bron.id);
      historischVoor.set(bron.id, o.id);
    }
    sinds.set(o.id, bron.voortzetting?.datum || bron.startActiviteiten || bron.startdatum);
  }

  const ib = { ...dossier.ib };
  const ondernemingen = onds.map((o) => {
    const v = ingevuldeOvergang(o);
    const begin = datumGeldig(v?.datum) ? v.datum : null;
    const eind = einde.get(o.id);
    if (!begin && !eind) return o;
    if (begin && eind && eind < begin) signaal(o, 'De einddatum ligt voor de ingangsdatum.');
    const gesloten = eind && eind < peildatum;
    const jaren = { ...o.jaren };
    const boekjaren = new Set([...Object.keys(jaren), ...Object.keys(ib).filter((y) => ib[y]?.perOnd?.[o.id])]);
    for (const jaar of boekjaren) {
      const jd = jaren[jaar] || {};
      const van = jd.van || `${jaar}-01-01`;
      const tot = jd.tot || `${jaar}-12-31`;
      if ((!begin || van >= begin) && (!eind || tot <= eind)) continue;
      if ((!begin || tot >= begin) && (!eind || van <= eind)) {
        signaal(o, `De cijfers over ${jaar} overspannen de overdracht of staking. Leg de eigen deelperiode en de daarbij horende bedragen vast.`, Number(jaar));
      }
      delete jaren[jaar];
      if (ib[jaar]?.perOnd?.[o.id]) {
        const perOnd = { ...ib[jaar].perOnd };
        delete perOnd[o.id];
        ib[jaar] = { ...ib[jaar], perOnd };
      }
    }
    return { ...o, jaren, ...(eind ? { einddatum: eind } : {}), ...(begin ? { startActiviteiten: begin } : {}),
      ...(gesloten || (begin && begin > peildatum) ? { actief: false, ...(historischVoor.has(o.id) ? {} : { meenemen: false }) } : eind ? { actief: true } : {}) };
  });
  return { dossier: { ...dossier, ondernemingen, ib }, sinds, historischVoor, punten };
}
