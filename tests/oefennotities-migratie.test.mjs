import assert from 'node:assert/strict';
import test from 'node:test';
import { bijzondereRecords } from '../public/js/data/demo-bijzonder.js';
import { migreer } from '../public/js/state.js';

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
