import assert from 'node:assert/strict';
import test from 'node:test';
import { praktijkRecords } from '../public/js/data/demo-praktijk.js';
import { bereken, vergelijkDossierVoorKader } from '../public/js/engine/index.js';
import { ontbrekendeBronvelden } from '../public/js/engine/ontbrekende-bronvelden.js';
import { setPath } from '../public/js/util.js';

const voorbeeld = praktijkRecords().find((d) => d.nummer.endsWith('0134'));
const groep = 'ib.2021.dgaGezamenlijk.';
const bv = 'ib.2021.perOnd.ond_prk_praktijkplein.';
const kopie = (kader) => vergelijkDossierVoorKader(structuredClone(voorbeeld), kader);
const loonvelden = (d) => ontbrekendeBronvelden(d, bereken(d)).map((v) => v.bind)
  .filter((bind) => bind.startsWith(groep) || (bind.startsWith(bv) && /\.(loon|bijtelling)$/.test(bind))).sort();

test('Een bijtelling boven het gezamenlijke loon leidt rechtstreeks naar beide bedragen in de groep', () => {
  for (const kader of ['NHG', 'ABN', 'LLOYDS']) {
    const d = kopie(kader);
    setPath(d, groep + 'loon', 1000);
    setPath(d, groep + 'bijtelling', 1200);
    assert.deepEqual(loonvelden(d), [groep + 'bijtelling', groep + 'loon'], kader);
    setPath(d, groep + 'bijtelling', 200);
    assert.deepEqual(loonvelden(d), [], kader);
  }
});

test('Een te korte loonperiode linkt alleen de te corrigeren datum en een verschil in bijtelling alleen de bijtelling', () => {
  const d = kopie('NHG');
  setPath(d, groep + 'loon', 50000);
  setPath(d, groep + 'bijtelling', 1000);
  setPath(d, groep + 'tot', '2021-11-30');
  assert.deepEqual(loonvelden(d), [groep + 'tot']);
  setPath(d, groep + 'tot', '2021-12-31');
  setPath(d, bv + 'loon', 50000);
  assert.deepEqual(loonvelden(d), [groep + 'bijtelling', bv + 'bijtelling']);
  setPath(d, bv + 'bijtelling', 1000);
  assert.deepEqual(loonvelden(d), []);
});
