export const nhgOpstellers = ['Raadhuys', 'Pentrax', 'Overviewz', 'Zakelijk Inkomen'];
export const metViiz = [...nhgOpstellers, 'ViiZ'];
export const opstellersPerRoute = ({ nhg }) => nhg ? nhgOpstellers : metViiz;

const handelsnamen = new Map([
  ['raadhuys', 'Raadhuys'], ['rdhs', 'Raadhuys'], ['rdhsraadhuys', 'Raadhuys'],
  ['raadhuystaxlegalaccounting', 'Raadhuys'], ['rdhsraadhuystaxlegalaccounting', 'Raadhuys'],
  ['pentrax', 'Pentrax'], ['pentraxadvies', 'Pentrax'], ['overviewz', 'Overviewz'],
  ['zakelijkinkomen', 'Zakelijk Inkomen'], ['viiz', 'ViiZ'],
  ['rabobank', 'Rabobank'], ['rabobanknederland', 'Rabobank'], ['cooperatieverabobankua', 'Rabobank'],
  ['ing', 'ING'], ['ingbank', 'ING'], ['ingbanknv', 'ING'],
  ['attens', 'Attens'], ['attenshypotheken', 'Attens'],
  ['syntrusachmea', 'Syntrus Achmea'], ['syntrusachmeahypotheken', 'Syntrus Achmea'],
]);

export function metOpstellers(bereken, opstellers) {
  return (args) => {
    const uitkomst = bereken(args);
    const ingevoerd = String(args.invoer?.ikvOpsteller || '').trim();
    if (!ingevoerd) return uitkomst;
    const toegestaan = typeof opstellers === 'function' ? opstellers(args.invoer) : opstellers;
    const sleutel = ingevoerd.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/bv$/, '');
    if (toegestaan.includes(handelsnamen.get(sleutel))) return uitkomst;
    const uitleg = toegestaan.length ? `Toegelaten opstellers voor deze route: ${toegestaan.join(', ')}.` : 'Leg eerst het aanvraagkanaal vast.';
    return { ...uitkomst, bewijsOpstellerFout: uitleg };
  };
}
