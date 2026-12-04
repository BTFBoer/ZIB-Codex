import assert from 'node:assert/strict';
import test from 'node:test';
import { demoRecords } from '../public/js/data/demo.js';
import { bereken, vergelijkDossierVoorKader } from '../public/js/engine/index.js';
import { ontbrekendeStartervelden } from '../public/js/engine/ontbrekende-startervelden.js';
import { renderDossier } from '../public/js/views/dossier.js';

const voorbeeld = demoRecords().find((d) => d.nummer === 'ZIB-2026-0004');

test('De drie ontbrekende startersposten hebben voor beide kaders een bewerkbaar en uniek IB-veld', () => {
  for (const kader of ['BUNQ', 'TULP']) {
    const d = vergelijkDossierVoorKader(structuredClone(voorbeeld), kader);
    const r = bereken(d);
    const bronnen = ontbrekendeStartervelden(d, r);
    assert.deepEqual(bronnen.map((v) => [v.bind, v.periode]), [
      ['ib.2022.voorStart', '01-01-2022 tot en met 31-12-2022'],
      ['ib.2023.voorStart', '01-01-2023 tot en met 31-12-2023'],
      ['ond:ond_elamrani.starterResultaten.2024-04-01', '01-04-2024 tot en met 31-03-2025'],
    ]);
    assert.match(bronnen[2].toelichting, /21.500.*01-01-2025 t\/m 31-03-2025/);
    for (const { bind, tab, ondId, post, stuk } of bronnen) {
      assert.ok(post && stuk);
      for (const bronveld of ['', bind]) {
        const html = renderDossier(d, tab, ondId, r, { bronveld });
        assert.equal(html.split(`data-bind="${bind}"`).length - 1, 1, bind);
      }
    }
  }
  const origineel = { ...voorbeeld, weergave: 'bzi' };
  const kader = bereken(vergelijkDossierVoorKader(origineel, 'BUNQ'));
  for (const { bind, tab, ondId } of ontbrekendeStartervelden(origineel, kader)) {
    const pagina = renderDossier(origineel, tab, ondId, bereken(origineel), { bronveld: bind });
    assert.equal(pagina.split(`data-bind="${bind}"`).length - 1, 1, `BZI · ${bind}`);
  }
});

test('Deeljaarstarter gebruikt het exacte eerste ondernemersjaar en beide volledige loonjaren één keer', () => {
  for (const kader of ['BUNQ', 'TULP']) {
    const d = vergelijkDossierVoorKader(structuredClone(voorbeeld), kader);
    const o = d.ondernemingen[0];
    d.ib[2022] = { voorStart: 0 };
    assert.equal(ontbrekendeStartervelden(d, bereken(d)).length, 2, 'een expliciet nulbedrag is ingevuld');
    d.ib[2023] = { ...d.ib[2023], voorStart: 36000 };
    assert.equal(bereken(d).rekenuitkomst.bedrag, null, 'de jaarlijkse IB-winst levert geen werkelijk kwartaalresultaat');
    o.starterResultaten = { '2024-04-01': 33000 };
    const r = bereken(d);
    assert.deepEqual(ontbrekendeStartervelden(d, r), []);
    assert.deepEqual([r.rekenuitkomst.box1, r.rekenuitkomst.box2, r.rekenuitkomst.bedrag], [23000, 0, 23000]);
    assert.deepEqual(r.beleid.perJaar, { 2022: 0, 2023: 36000, 2024: 33000 });
    assert.ok(r.beleid.stappen.some((s) => s.waarde === 33000 && s.formule.includes('31-03-2025')));
    d.ib[2022].voorStart = 90000;
    d.ib[2024].voorStart = 12000;
    assert.equal(bereken(d).rekenuitkomst.bedrag, 33000, 'de werkelijke winst over de eerste twaalf maanden begrenst de uitkomst');
    o.startdatum = '2024-04-02';
    const gewijzigd = bereken(d);
    assert.equal(gewijzigd.rekenuitkomst.bedrag, null);
    assert.equal(ontbrekendeStartervelden(d, gewijzigd)[0]?.bind, 'ond:ond_elamrani.starterResultaten.2024-04-02');
  }
});
