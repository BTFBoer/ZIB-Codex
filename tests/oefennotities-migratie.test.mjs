import assert from 'node:assert/strict';
import test from 'node:test';
import { bijzondereRecords } from '../public/js/data/demo-bijzonder.js';
import { concernRecords } from '../public/js/data/demo-concern.js';
import { praktijkRecords } from '../public/js/data/demo-praktijk.js';
import { demoRecords, migreerLokaleOefenbronnen } from '../public/js/data/demo.js';
import { exporteer, migreer, start, state, volgendDossiernummer } from '../public/js/state.js';
import { LocalAdapter } from '../public/js/store/local.js';

// Eerder geleverde teksten uit de twee oefendossiers, onafhankelijk van de migratieregels.
const geleverd = {
  'ZIB-2026-0153': [
    "- Nationale-Nederlanden rekent zelf alleen voor één IB-onderneming. Voor deze DGA-structuur stelt een rekenexpert het inkomen vast met een inkomensverklaring (IKV). ZIB toont daarom een rekenindicatie: het gemiddelde van de jaarinkomens 2023-2025 uit de NHG-rekenkern (€ 126.000, € 132.000, € 128.700), maximaal het laatste jaar: € 128.700. Die jaarinkomens zijn het loon van de DGA uit de holding (2025 na aftrek van de bijtelling van € 9.300); het dividend aan de DGA (€ 50.000, € 60.000, € 60.000) zit er niet in. De status blijft attentie tot de IKV met bedrag, datum en opsteller is geregistreerd.",
  ],
  'ZIB-2026-0154': [
    "- Het DGA-salaris gaat elk jaar per 1 juli omhoog. Daardoor wijkt het loon in de jaarrekening af van het loon in de IB-aangifte: in de jaarrekening 2024/2025 staat € 126.000, in de IB-aangifte 2025 € 129.000 (een half jaar € 126.000 en een half jaar € 132.000 per jaar). ZIB rekent per kalenderjaar met het loon uit de IB-gegevens: € 117.000, € 123.000, € 119.200 (2025 na aftrek van de bijtelling van € 9.800).",
    "- Lloyds accepteert maximaal vier geregistreerde ondernemingen, inclusief dochters. Dit dossier heeft er precies vier. Bij meer dan één onderneming stelt een door Lloyds geaccepteerde rekenexpert het inkomen vast met een inkomensverklaring (IKV). ZIB toont een rekenindicatie: het gemiddelde van de jaarinkomens 2023-2025 (€ 117.000, € 123.000, € 119.200), maximaal het laatste jaar: € 119.200. Het dividend dat Zeeman Beheer aan de DGA uitkeert (€ 40.000, € 40.000, € 50.000), zit niet in deze jaarreeks. Lloyds telt uitgekeerd dividend wel mee als de aanvrager alle aandelen bezit (hier 100% via Zeeman Beheer); dat beoordeelt de rekenexpert in de IKV. De status blijft attentie tot de IKV met bedrag, datum en opsteller is geregistreerd.",
  ],
};

const oudGetijwerk = '- De uitkomst bij opening van de ABN AMRO-berekening luidt ‘Nog te bepalen’. Gebruik de administratieve specificatie van Weidekroon Licenties B.V. voor de uitsplitsing van de jaarrekening 2024/2025. De zes maanden in 2024 en de twaalf maanden in 2025 hebben elk een eigen winst-en-verliesrekening en eindbalans. Controleer daarna het effect op de inkomensanalyse.';

function oorspronkelijkeInvoer(d) {
  d.notities.algemeen = d.notities.algemeen.replaceAll('InCoyle', 'ZIB');
  const jaren = [2023, 2024, 2025, 2026];
  const ondernemingen = jaar => d.ib[jaar].perOnd;
  switch (d.nummer) {
    case 'ZIB-2026-0150':
      delete d.ondernemingen.find(o => o.id === 'ond_kuip_ez').einddatum;
      delete d.ondernemingen.find(o => o.id === 'ond_kuip_bv').voortzetting;
      for (const jaar of [2024, 2025, 2026]) delete ondernemingen(jaar).ond_kuip_beheer;
      d.notities.algemeen = d.notities.algemeen.replace('€ 0 overwinst mee en wordt het toetsinkomen € 69.900', '€ 26.098 overwinst mee en wordt het toetsinkomen € 95.998');
      break;
    case 'ZIB-2026-0152':
      for (const jaar of [2023, 2024]) delete ondernemingen(jaar).ond_lvr_holding.loon;
      delete ondernemingen(2026).ond_lvr_holding.dividend;
      break;
    case 'ZIB-2026-0154':
      for (const jaar of jaren) delete ondernemingen(jaar).ond_zm_beheer.loon;
      d.notities.algemeen = d.notities.algemeen.replace(/^- Lloyds hanteert .*$/m, '- Lloyds hanteert voor deze productroute een maximum van vier geregistreerde ondernemingen, inclusief dochters. Dit dossier telt er vier. Bij deze groepsstructuur bepaalt een door Lloyds geaccepteerde rekenexpert het inkomen met een inkomensverklaring. In het dossier ontbreekt die verklaring. De uitkomst bij Lloyds blijft daarom open. De expert moet het kalenderjaarloon uit de IB-aangifte aansluiten op de gebroken boekjaren en de positie van de buitenlandse dochters beoordelen.');
      break;
    case 'ZIB-2026-0155':
      for (const jaar of jaren) delete ondernemingen(jaar).ond_hs_holding.loon;
      break;
    case 'ZIB-2026-0157':
      for (const jaar of [2024, 2025]) delete ondernemingen(jaar).ond_weide_licenties;
      delete ondernemingen(2026).ond_weide_licenties.loon;
      d.notities.algemeen = d.notities.algemeen.replace(/^- De ABN AMRO-berekening .*$/m, oudGetijwerk);
      break;
  }
  return d;
}

test('De vijf oorspronkelijke lokaal toegevoegde oefendossiers krijgen exact de actuele kalender-IB en verloopgegevens', async () => {
  const voorbeelden = [...bijzondereRecords(), ...concernRecords()].filter(d => /015[02457]$/.test(d.nummer));
  assert.equal(voorbeelden.length, 5);
  for (const d of voorbeelden) {
    const actueel = { ...d, version: 1, updated_at: d.gewijzigd };
    const oud = oorspronkelijkeInvoer(structuredClone(actueel));
    assert.notDeepEqual(oud.ib, actueel.ib);
    await migreerLokaleOefenbronnen(oud);
    assert.deepEqual(oud, actueel, d.nummer);
    await migreerLokaleOefenbronnen(oud);
    assert.deepEqual(oud, actueel, d.nummer);
  }
});

test('Alleen de ongewijzigde Getijwerk-bron wordt aangevuld, de standaardalinea kan ook los migreren', async () => {
  const [basis] = concernRecords();
  const actueel = { ...basis, version: 1, updated_at: basis.gewijzigd };
  for (const pasAan of [
    d => { delete d.ib[2026].perOnd.ond_weide_licenties.dividend; },
    d => { d.ib[2024].perOnd.ond_weide_beheer.dividend++; },
    d => { d.notities.eigen = 'Beoordeling acceptant'; },
    d => { d.version++; },
    d => { d.updated_at = '2026-12-05'; },
    d => { d.id += '_kopie'; },
    d => { d.deleted = true; },
  ]) {
    const d = oorspronkelijkeInvoer(structuredClone(actueel));
    pasAan(d);
    const verwacht = structuredClone(d);
    await migreerLokaleOefenbronnen(d);
    assert.deepEqual(d, verwacht);
  }
  const gewijzigd = oorspronkelijkeInvoer(structuredClone(actueel));
  gewijzigd.version = 2;
  gewijzigd.notities.algemeen += '\r\nMijn bespreking van het loon.';
  await migreerLokaleOefenbronnen(gewijzigd);
  assert.equal(migreer(gewijzigd).notities.algemeen, actueel.notities.algemeen + '\r\nMijn bespreking van het loon.');
  assert.equal(gewijzigd.ib[2025].perOnd.ond_weide_licenties, undefined);
  const eigenRegel = oorspronkelijkeInvoer(structuredClone(actueel));
  eigenRegel.notities.algemeen = eigenRegel.notities.algemeen.replace(oudGetijwerk, oudGetijwerk + ' Eigen uitleg.');
  assert.ok(migreer(eigenRegel).notities.algemeen.includes(oudGetijwerk + ' Eigen uitleg.'));
  const alBijgewerkt = oorspronkelijkeInvoer(structuredClone(actueel));
  migreer(alBijgewerkt);
  await migreerLokaleOefenbronnen(alBijgewerkt);
  assert.deepEqual(alBijgewerkt, actueel);
});

test('Zonder Web Crypto blijft de invoer onaangeroerd en kan een eerdere oefennotitie worden geopend', async t => {
  t.mock.getter(globalThis, 'crypto', () => ({}));
  const [d] = concernRecords();
  const oud = oorspronkelijkeInvoer({ ...d, version: 1, updated_at: d.gewijzigd });
  const ib = structuredClone(oud.ib);
  await migreerLokaleOefenbronnen(oud);
  assert.deepEqual(migreer(oud).ib, ib);
  assert.ok(oud.notities.algemeen.includes('voorlopig toetsinkomen'));
});

test('De versie-update bewaart de herkende bron in lokale opslag en export en eerbiedigt gelijktijdige wijzigingen', async t => {
  const geheugen = new Map([['zib.opslagvoorkeur', 'lokaal'], ['zib.demo.geladen', '1'], ['zib.demo.versie', '2026-12b']]);
  const eigenschap = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: k => geheugen.get(k) ?? null, setItem: (k, v) => geheugen.set(k, v), removeItem: k => geheugen.delete(k),
  } });
  t.after(() => {
    if (eigenschap) Object.defineProperty(globalThis, 'localStorage', eigenschap);
    else delete globalThis.localStorage;
    state.records.clear();
  });
  const metVersie = d => ({ ...d, version: 1, updated_at: d.gewijzigd });
  const kuiper = metVersie(praktijkRecords().find(d => d.nummer.endsWith('0134')));
  const oudeKuiper = structuredClone(kuiper);
  delete oudeKuiper.ondernemingen[1].jaren[2023].tot;
  delete oudeKuiper.broncontrole.specificaties;
  oudeKuiper.broncontrole.controlepunten.pop();
  const getijwerk = oorspronkelijkeInvoer(metVersie(concernRecords()[0]));
  const verwijderd = oorspronkelijkeInvoer(metVersie(bijzondereRecords().find(d => d.nummer.endsWith('0150'))));
  const tweedeTab = new LocalAdapter();
  await tweedeTab.init();
  await tweedeTab.importAll({ records: [oudeKuiper, getijwerk, verwijderd] });
  const origineel = globalThis.crypto.subtle.digest.bind(globalThis.crypto.subtle);
  t.mock.method(globalThis.crypto.subtle, 'digest', async (...args) => {
    // Een geïmporteerde back-up kan hetzelfde versienummer en dezelfde datum hebben.
    const eigen = structuredClone(getijwerk);
    eigen.notities.eigen = 'Aanvulling van de tweede acceptant';
    await tweedeTab.importAll({ records: [eigen] });
    await tweedeTab.remove(verwijderd.id, verwijderd.version);
    return origineel(...args);
  }, { times: 1 });
  for (let keer = 0; keer < 2; keer++) {
    state.records.clear();
    await start();
    const backup = (await exporteer()).records;
    const bewaard = Object.values(JSON.parse(geheugen.get('zib.records.v1')));
    for (const records of [[...state.records.values()], backup, bewaard]) {
      const dossier = records.find(r => r.id === kuiper.id);
      assert.equal(dossier.ondernemingen[1].jaren[2023].tot, '2023-12-31');
      assert.deepEqual(dossier.broncontrole.specificaties, kuiper.broncontrole.specificaties);
      assert.equal(dossier.updated_at, kuiper.gewijzigd);
      assert.equal(dossier.version, 1);
      const bewerkt = records.find(r => r.id === getijwerk.id);
      assert.equal(bewerkt.notities.eigen, 'Aanvulling van de tweede acceptant');
      assert.deepEqual(bewerkt.ib, getijwerk.ib);
      assert.ok(records.some(r => r.id === 'doc_demo_icon_emea_2025'));
    }
    assert.equal(state.records.has(verwijderd.id), false);
    assert.equal(backup.find(r => r.id === verwijderd.id).deleted, true);
    assert.equal(bewaard.find(r => r.id === verwijderd.id).deleted, true);
  }
});

test('De twaalf ongewijzigde oefendossiers uit de vorige huisstijl krijgen hun nieuwe standaardtekst', async () => {
  const dossiers = demoRecords().filter(d => d.type === 'dossier' && JSON.stringify(d).includes('InCoyle'));
  assert.equal(dossiers.length, 12);
  for (const d of dossiers) {
    const actueel = { ...d, version: 1, updated_at: d.gewijzigd };
    const oud = JSON.parse(JSON.stringify(actueel).replaceAll('InCoyle', 'ZIB'));
    assert.ok(await migreerLokaleOefenbronnen(oud), d.id);
    assert.deepEqual(oud, actueel);
  }
});

test('InCoyle-dossiernummers sluiten per jaar aan op de reeks met beide voorvoegsels', t => {
  const vorige = state.records;
  state.records = new Map();
  t.after(() => { state.records = vorige; });
  for (const nummer of ['ZIB-2026-0008', 'ZIB-2025-0099', 'Eigen-2026-1000']) {
    state.records.set(nummer, { nummer, type: 'dossier' });
  }
  assert.equal(volgendDossiernummer(2026), 'InCoyle-2026-0009');
  state.records.set('nieuw', { nummer: 'InCoyle-2026-0010', type: 'dossier' });
  assert.equal(volgendDossiernummer(2026), 'InCoyle-2026-0011');
});

function oefenversies(nummer) {
  const actueel = bijzondereRecords().find(d => d.nummer === nummer);
  const oud = structuredClone(actueel);
  for (const alinea of geleverd[nummer]) {
    const begin = alinea.split(' ').slice(0, 2).join(' ') + ' ';
    const nieuw = actueel.notities.algemeen.split('\n').filter(l => l.startsWith(begin));
    assert.equal(nieuw.length, 1, nummer + ' ' + begin);
    oud.notities.algemeen = oud.notities.algemeen.replace(nieuw[0], alinea);
  }
  return { actueel, oud };
}

test('Beide eerder geleverde oefennotities worden exact gelijk aan de huidige gegenereerde standaard', () => {
  for (const nummer of Object.keys(geleverd)) {
    const { oud, actueel } = oefenversies(nummer);
    for (const d of [actueel, oud]) {
      d.ondernemingen[0].jaren[2025].vw.omzet = 123456789;
      d.notities.eigen = 'Aanvullende beoordeling van de acceptant.';
      d.updated_at = '2026-04-04T20:01:00Z';
      d.gewijzigd = '2026-04-04T20:01:00Z';
      d.version = 47;
    }
    const verwacht = structuredClone(actueel);
    assert.deepEqual(migreer(oud), verwacht);
    assert.deepEqual(migreer(oud), verwacht);
    assert.deepEqual(migreer(actueel), verwacht);
  }
});

test('Wijzigingen aan een oude alinea blijven intact, herkenbare andere alinea’s worden afzonderlijk bijgewerkt', () => {
  const nummer = 'ZIB-2026-0154';
  const { oud, actueel } = oefenversies(nummer);
  const eigen = geleverd[nummer][0] + ' Gecontroleerd met mijn eigen loonstaat.';
  const bewerk = tekst => 'Eigen notitie bovenaan.\r\n' + tekst.replaceAll('\n', '\r\n') + '\r\nNabespreking.';
  oud.notities.algemeen = bewerk(oud.notities.algemeen.replace(geleverd[nummer][0], eigen));
  const actueleLoonalinea = actueel.notities.algemeen.split('\n').find(l => l.startsWith('- Het DGA-salaris '));
  const verwacht = bewerk(actueel.notities.algemeen.replace(actueleLoonalinea, eigen));
  assert.equal(migreer(oud).notities.algemeen, verwacht);
});

test('Gewijzigde alinea, kopie met ander ID, ander dossiernummer en losse citaattekst blijven behouden', () => {
  const nummer = 'ZIB-2026-0153';
  for (const pasAan of [
    d => { d.notities.algemeen += ' Mijn eigen slot op dezelfde regel.'; },
    d => { d.id = 'mijn-kopie'; },
    d => { d.nummer = 'ZIB-2026-0900'; },
    d => { d.notities.algemeen = 'Bespreking vorige versie\n' + geleverd[nummer][0]; },
    d => { d.notities.algemeen = 'Zelf geschreven beoordeling.'; },
  ]) {
    const { oud } = oefenversies(nummer);
    pasAan(oud);
    const verwacht = structuredClone(oud);
    assert.deepEqual(migreer(oud), verwacht);
  }
});
