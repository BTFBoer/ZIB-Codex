import assert from 'node:assert/strict';
import test from 'node:test';
import { iconRecords } from '../public/js/data/demo-icon.js';
import { praktijkRecords } from '../public/js/data/demo-praktijk.js';
import { bereken, vergelijkDossierVoorKader, vergelijkKaders } from '../public/js/engine/index.js';
import { ontbrekendeBronvelden } from '../public/js/engine/ontbrekende-bronvelden.js';
import { setPath } from '../public/js/util.js';

const praktijk = praktijkRecords();
const veldman = praktijk.find((d) => d.nummer.endsWith('0131'));
const praktijkplein = praktijk.find((d) => d.nummer.endsWith('0134'));
const icon = iconRecords()[0];

function route(d, id) {
  return structuredClone(vergelijkDossierVoorKader({ ...d, soort: 'ANALYSE' }, id));
}

function openVelden(d) {
  return ontbrekendeBronvelden(d, bereken(d));
}

test('Alle 40 open combinaties voor Veldman, Praktijkplein en I.Con herberekenen na invoer via de aangeboden velden', () => {
  let combinaties = 0;
  for (const [oefendossier, verwacht] of [[veldman, 2], [praktijkplein, 19], [icon, 19]]) {
    let aantal = 0;
    for (const kader of vergelijkKaders({ ...oefendossier, soort: 'ANALYSE' })) {
      const d = route(oefendossier, kader.id);
      const velden = openVelden(d);
      if (!velden.length) {
        assert.ok(Number.isFinite(kader.rekenuitkomst.bedrag) || kader.id === 'VENN');
        continue;
      }
      assert.equal(kader.rekenuitkomst.bedrag, null);
      for (const v of velden) {
        assert.ok(v.stuk && v.post && v.onderneming && v.periode.includes(String(v.jaar)));
        // Uitsluitend testwaarden op een kopie. Ook een gedocumenteerde
        // nuluitkering moet de dividendbron volledig kunnen afsluiten.
        if (v.tab === 'ib') setPath(d, v.bind, v.bind.endsWith('.dividend') ? 0 : 45000);
        else {
          assert.equal(v.tab, 'vw');
          const o = d.ondernemingen.find((o) => o.id === v.ondId);
          const pad = v.bind.slice(`ond:${o.id}.`.length);
          if (pad.endsWith('.vw.omzet')) {
            setPath(o, pad, 120000);
            setPath(o, pad.replace(/omzet$/, 'inkoopwaarde'), 75000);
          } else setPath(o, pad, `${v.jaar}-${v.bind.endsWith('.van') ? '01-01' : '12-31'}`);
        }
      }
      const r = bereken(d);
      assert.ok(Number.isFinite(r.rekenuitkomst.bedrag), `${d.nummer} / ${kader.id}`);
      assert.deepEqual(ontbrekendeBronvelden(d, r), []);
      aantal++;
    }
    assert.equal(aantal, verwacht);
    combinaties += aantal;
  }
  assert.equal(combinaties, 40);
});

test('Veldman vraagt privédividend van de holding in de drie afzonderlijke toetsjaren en accepteert een aangetoonde nul', () => {
  for (const id of ['BIJBOUWE', 'DYNAMIC']) {
    const d = route(veldman, id);
    const pad = (y) => `ib.${y}.perOnd.ond_prk_veldman.dividend`;
    assert.deepEqual(openVelden(d).map((v) => v.bind), [2021, 2022, 2023].map(pad));
    setPath(d, pad(2022), 0);
    assert.deepEqual(openVelden(d).map((v) => v.bind), [2021, 2023].map(pad));
  }
});

test('Praktijkplein houdt de bekende fiscale winst van 2023 intact en onderscheidt verplichte dividendinvoer', () => {
  for (const id of ['NHG', 'ING', 'LLOYDS', 'DYNAMIC', 'BIJBOUWE']) {
    const d = route(praktijkplein, id);
    const velden = openVelden(d);
    assert.deepEqual(velden.filter((v) => v.bind.endsWith('.sfw')).map((v) => v.jaar), [2021, 2022]);
    assert.deepEqual(velden.filter((v) => v.bind.endsWith('.loon')).map((v) => v.jaar), [2021, 2022, 2023]);
    assert.equal(velden.filter((v) => v.bind.endsWith('.dividend')).length, ['DYNAMIC', 'BIJBOUWE'].includes(id) ? 3 : 0);
    assert.ok(velden.every((v) => !v.bind.includes('ikvBedrag')));
  }
});

test('De vier aangetoonde nuldividenden van I. Con sluiten uitsluitend de bijbehorende dividendvragen', () => {
  for (const id of ['BIJBOUWE', 'DYNAMIC']) {
    const d = route(icon, id);
    const velden = openVelden(d).map((v) => v.bind);
    for (const [jaar, betaler] of [[2023, 'ond_garland'], [2024, 'ond_garland'], [2025, 'ond_garland'], [2025, 'ond_icon_emea']]) {
      assert.equal(d.ib[jaar].perOnd[betaler].dividend, 0);
      assert.ok(!velden.includes(`ib.${jaar}.perOnd.${betaler}.dividend`), id);
      assert.ok(velden.includes(`ib.${jaar}.perOnd.${betaler}.loon`), id);
    }
    assert.ok(velden.includes('ib.2024.perOnd.ond_icon_emea.dividend'), id);
    assert.equal(bereken(d).rekenuitkomst.bedrag, null);
  }
});

test('De loonbetaler is selecteerbaar binnen de actieve groep en het gezamenlijke loon leidt naar de nog ontbrekende bijtelling', () => {
  const d = route(icon, 'NHG');
  const eerste = openVelden(d)[0];
  assert.ok(eerste.alternatieven.length);
  const betaler = eerste.alternatieven.at(-1);
  setPath(d, betaler.bind, 0);
  assert.deepEqual(openVelden(d).map((v) => v.jaar), [2024, 2025]);

  const p = route(praktijkplein, 'NHG');
  setPath(p, 'ib.2021.dgaGezamenlijk.loon', 50000);
  const open = openVelden(p).filter((v) => v.jaar === 2021);
  assert.ok(open.some((v) => v.bind === 'ib.2021.dgaGezamenlijk.bijtelling'));
  assert.ok(!open.some((v) => v.bind.endsWith('.loon')));
});

test('De juridische betaler en de periode volgen het bestaan van iedere vennootschap bij de Protec-herstructurering', () => {
  for (const id of ['ABN', 'NHG', 'ING', 'BIJBOUWE', 'DYNAMIC', 'LLOYDS']) {
    const d = route(icon, id);
    const velden = openVelden(d).flatMap((v) => [v, ...(v.alternatieven || [])]);
    assert.ok(velden.every((v) => v.ondId !== 'ond_protec_groep'), id);
    assert.ok(velden.some((v) => v.jaar === 2023 && v.ondId === 'ond_protec' && v.bind.endsWith('.loon')), id);
    assert.ok(velden.every((v) => v.jaar !== 2023 || v.ondId !== 'ond_protec_holdings'), id);
    const oprichtingsjaar = velden.find((v) => v.jaar === 2024 && v.ondId === 'ond_protec_holdings' && v.bind.endsWith('.loon'));
    assert.match(oprichtingsjaar.periode, /^16-12-2024/, id);
    setPath(d, 'ib.2023.perOnd.ond_protec_groep.loon', 100000);
    setPath(d, 'ib.2023.perOnd.ond_protec_groep.dividend', 50000);
    assert.deepEqual(openVelden(d).map((v) => v.bind), openVelden(route(icon, id)).map((v) => v.bind), id);
  }
});
