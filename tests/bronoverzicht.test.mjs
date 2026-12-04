import test from 'node:test';
import assert from 'node:assert/strict';
import { demoRecords } from '../public/js/data/demo.js';
import { bronvragenVoorDossier } from '../public/js/views/bronoverzicht.js';
import { bronveldenTabel } from '../public/js/views/bronvelden.js';
import { kerninvoerPad } from '../public/js/views/kerninvoer.js';
import { esc } from '../public/js/util.js';

test('De werkvoorraad koppelt iedere bron in de 42 dossier-kadercombinaties aan het eigen invoerveld', () => {
  const selectie = new Map([
    ['0004', ['BUNQ', 'TULP']], ['0131', ['BIJBOUWE', 'DYNAMIC']],
    ['0134', 19], ['0156', 19],
  ]);
  let aantal = 0;
  for (const d of demoRecords().filter(x => x.type === 'dossier')) {
    const verwacht = selectie.get(d.nummer.slice(-4));
    const voor = JSON.stringify(d);
    const regels = bronvragenVoorDossier(d);
    assert.equal(JSON.stringify(d), voor, 'Het overzicht moet de dossierkeuze en bedragen behouden');
    assert.equal(regels.length, Array.isArray(verwacht) ? verwacht.length : verwacht || 0, d.nummer);
    if (Array.isArray(verwacht)) assert.deepEqual(regels.map(x => x.id), verwacht);
    for (const regel of regels) {
      assert.ok(!regel.fout && regel.velden.length > 0, d.nummer + '/' + regel.id);
      const html = bronveldenTabel(d, regel.velden);
      for (const v of regel.velden) {
        assert.ok(v.stuk && v.post && v.periode);
        assert.ok(html.includes(esc(v.stuk)) && html.includes(esc(v.post)) && html.includes(esc(v.periode)));
        for (const k of [v, ...(v.alternatieven || []), ...(v.invoerkeuzes || [])]) {
          assert.ok(k.bind && k.tab);
          assert.ok(html.includes('href="' + esc(kerninvoerPad(d, k.tab, k.ondId, k.bind)) + '"'));
        }
      }
      aantal++;
    }
  }
  assert.equal(aantal, 42);
});
