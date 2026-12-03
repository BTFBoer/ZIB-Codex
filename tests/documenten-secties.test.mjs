import test from 'node:test';
import assert from 'node:assert/strict';
import { bereken } from '../public/js/engine/index.js';
import { beoordelingsInhoud } from '../public/js/engine/beoordelingsrechten.js';
import { demoRecords } from '../public/js/data/demo.js';
import {
  documentBestandFout, documentOverzicht, documentSecties, initialen, koppelDocumenten, ontbrekendeStukkenTekst, pasDocumentcontroleToe,
} from '../public/js/schema/documenten.js';
import { renderDossierDocumenten } from '../public/js/views/dossierdocumenten.js';
import { ui } from '../public/js/views/uistate.js';

const demo = (id, extra = {}) => ({ ...structuredClone(demoRecords().find((r) => r.id === id)), ...extra });
const groep = (datum = '2026-11-20') => {
  const d = demo('dos_demo_groep_stak', { berekeningsdatum: datum });
  const r = bereken(d);
  assert.equal(r.kader, 'NHG');
  return { d, r };
};
const rij = (ov, sleutel) => ov.rijen.find((x) => x.sleutel === sleutel);

test('Secties: Algemeen / Privé en daarna elke onderneming, met stukken per jaar van nieuw naar oud', () => {
  const { d, r } = groep();
  const secties = documentSecties(d, r);
  assert.equal(secties[0].titel, 'Algemeen / Privé');
  assert.deepEqual(secties.slice(1).map((s) => s.titel), d.ondernemingen.map((o, i) => `Onderneming ${i + 1}: ${o.naam}`));
  const prive = secties[0].rijen.map((x) => x.label);
  assert.deepEqual(prive.slice(0, 3), ['Aangifte inkomstenbelasting 2025 (definitief)', 'Aangifte inkomstenbelasting 2024 (definitief)', 'Aangifte inkomstenbelasting 2023 (definitief)']);
  assert.ok(prive.includes('Definitieve aanslag inkomstenbelasting 2025'));
  const bouw = secties.find((s) => s.titel.includes('Meulen Bouw')).rijen.map((x) => x.label);
  assert.deepEqual(bouw.slice(0, 7), ['Jaarrekening 2025 (definitief)', 'Jaarrekening 2024 (definitief)', 'Jaarrekening 2023 (definitief)',
    'Tussentijdse cijfers 2026 t/m 30-09', 'Aangifte omzetbelasting Q1 2026', 'Aangifte omzetbelasting Q2 2026', 'Aangifte omzetbelasting Q3 2026']);
  // Een holding doet alleen aangifte omzetbelasting als zij zelf btw-plichtig is: niet standaard benodigd.
  const ov = documentOverzicht(d, r, []);
  const holding = d.ondernemingen.find((o) => d.ondernemingen.some((x) => x.parentId === o.id));
  assert.equal(rij(ov, `ond:${holding.id}:ob_aangifte:2026-Q1`).benodigd, false);
  assert.equal(rij(ov, 'ond:ond_mln_bouw:ob_aangifte:2026-Q1').benodigd, true);
  // NHG vraagt de laatste twee definitieve aanslagen en de verklaring geregistreerd inkomen over de oudste twee jaren.
  assert.equal(rij(ov, 'prive:ib_aanslag:2023').benodigd, false);
  assert.equal(rij(ov, 'prive:vgi:2025').benodigd, false);
  assert.equal(rij(ov, 'prive:vgi:2023').benodigd, true);
});

test('De berekeningsdatum bepaalt welke tussentijdse cijfers en kwartaalaangiften nodig zijn', () => {
  const aug = documentOverzicht(...(() => { const { d, r } = groep('2026-08-15'); return [d, r, []]; })());
  const nov = documentOverzicht(...(() => { const { d, r } = groep('2026-11-20'); return [d, r, []]; })());
  const labels = (ov) => ov.rijen.filter((x) => x.ondId === 'ond_mln_bouw').map((x) => x.label);
  assert.ok(labels(aug).includes('Tussentijdse cijfers 2026 t/m 30-06'));
  assert.equal(labels(aug).includes('Aangifte omzetbelasting Q3 2026'), false);
  assert.ok(labels(nov).includes('Tussentijdse cijfers 2026 t/m 30-09'));
  assert.ok(labels(nov).includes('Aangifte omzetbelasting Q3 2026'));
  // ABN AMRO vraagt tussentijdse cijfers maar geen aangiften omzetbelasting.
  const d = demo('dos_demo_groep_piramide', { berekeningsdatum: '2026-11-20' });
  const r = bereken(d);
  assert.equal(r.kader, 'ABN');
  const abn = documentOverzicht(d, r, []);
  assert.equal(abn.rijen.some((x) => x.categorie === 'ob_aangifte'), false);
  assert.ok(abn.rijen.some((x) => x.label === 'Tussentijdse cijfers 2026 t/m 30-09'));
});

test('Bestanden: een upload hangt aan zijn regel, oudere bestanden gaan op soort, jaar en onderneming', () => {
  const { d, r } = groep();
  const secties = documentSecties(d, r);
  const docs = [
    { id: 'a', categorie: 'jaarrekening', jaar: '2024', ondId: 'ond_mln_bouw', aangemaakt: '2026-11-01' },
    { id: 'b', regel: 'prive:ib_aangifte:2025', categorie: 'ib_aangifte', jaar: '2025', aangemaakt: '2026-11-02' },
    { id: 'c', regel: 'ond:ond_mln_bouw:tussentijds:2026-06-30', categorie: 'tussentijds', ondId: 'ond_mln_bouw', aangemaakt: '2026-11-03' },
    { id: 'd', categorie: 'ib_aangifte', jaar: '', aangemaakt: '2026-11-04' },
  ];
  const { perRegel, losse } = koppelDocumenten(secties, docs);
  assert.deepEqual(perRegel.get('ond:ond_mln_bouw:jaarrekening:2024').map((x) => x.id), ['a']);
  assert.deepEqual(perRegel.get('prive:ib_aangifte:2025').map((x) => x.id), ['b']);
  assert.deepEqual(perRegel.get('prive:ib_aangifte:2024').map((x) => x.id), ['d'], 'zonder jaar naar de eerste lege regel');
  assert.deepEqual(losse.get('ond:ond_mln_bouw').map((x) => x.id), ['c'], 'een regel die niet meer bestaat: niet ingedeeld');
});

test('Oudere stukken van een gekozen of verwijderde onderneming behouden hun bestemming', () => {
  const { d } = groep();
  d.ondernemingen = d.ondernemingen.filter((ond) => ond.id !== 'ond_mln_prefab');
  const r = bereken(d);
  const oudPrivestuk = { id: 'ib', categorie: 'ib_aangifte', jaar: 2024, ondId: 'ond_mln_bouw' };
  const oudJaarstuk = { id: 'jr', categorie: 'jaarrekening', jaar: 2025, ondId: 'ond_mln_prefab' };
  const ov = documentOverzicht(d, r, [oudPrivestuk, oudJaarstuk]);
  assert.deepEqual(rij(ov, 'prive:ib_aangifte:2024').huidige, [oudPrivestuk]);
  assert.equal(rij(ov, 'ond:ond_mln_beheer:jaarrekening:2025').status, 'ontbreekt');
  assert.deepEqual(ov.secties.find((s) => s.id === 'prive').losse, [oudJaarstuk]);
});

test('De getypte afkeurreden en geopende historie volgen uitsluitend het actieve dossier', () => {
  const { d, r } = groep();
  const sleutel = 'prive:ib_aangifte:2024';
  const docs = [{ id: 'bestand', regel: sleutel }];
  const opties = { magBeoordelen: true };
  renderDossierDocumenten(d, r, docs, opties);
  Object.assign(ui.documenten, { afkeuren: sleutel, toelichting: 'Uitleg voor het eerste dossier' });
  ui.documenten.historie.add(sleutel);
  assert.match(renderDossierDocumenten(d, r, docs, opties), /Uitleg voor het eerste dossier/);
  const ander = { ...d, id: 'dos_ander' };
  assert.doesNotMatch(renderDossierDocumenten(ander, r, docs, opties), /Uitleg voor het eerste dossier|id="doc-toelichting"/);
  assert.equal(ui.documenten.historie.size, 0);
});

test('Beoordeling: akkoord met een bestand, niet akkoord met toelichting zet het stuk weer open', () => {
  const { d, r } = groep();
  const sleutel = 'ond:ond_mln_bouw:jaarrekening:2025';
  const docs = [{ id: 'j1', regel: sleutel, categorie: 'jaarrekening', jaar: '2025', ondId: 'ond_mln_bouw', aangemaakt: '2026-11-01' }];
  const door = { naam: 'A. de Groot', datum: '2026-11-20T10:00:00Z' };
  assert.equal(rij(documentOverzicht(d, r, []), sleutel).status, 'ontbreekt');
  assert.match(pasDocumentcontroleToe(d, rij(documentOverzicht(d, r, []), sleutel), 'akkoord', door).fout, /Upload eerst/);
  let ov = documentOverzicht(d, r, docs);
  assert.equal(rij(ov, sleutel).status, 'te_beoordelen');
  assert.match(pasDocumentcontroleToe(d, rij(ov, sleutel), 'niet_akkoord', door).fout, /toelichting/);
  assert.deepEqual(pasDocumentcontroleToe(d, rij(ov, sleutel), 'niet_akkoord', { ...door, toelichting: 'Niet ondertekend' }), { tekst: 'Jaarrekening 2025 (definitief): niet akkoord (Niet ondertekend)' });
  ov = documentOverzicht(d, r, docs);
  assert.equal(rij(ov, sleutel).status, 'opnieuw');
  assert.deepEqual(rij(ov, sleutel).eerdere.map((x) => x.id), ['j1']);
  assert.equal(rij(ov, sleutel).controle.initialen, 'AdG');
  assert.match(ontbrekendeStukkenTekst(ov), /Onderneming 3: Meulen Bouw B\.V\.:\n(- .*\n)*- Jaarrekening 2025 \(definitief\) \(niet akkoord: Niet ondertekend\)/);
  // Nieuwe upload: weer te beoordelen, daarna akkoord; het afgekeurde bestand blijft eerder aangeleverd.
  const nieuw = [...docs, { id: 'j2', regel: sleutel, categorie: 'jaarrekening', jaar: '2025', ondId: 'ond_mln_bouw', aangemaakt: '2026-11-21' }];
  ov = documentOverzicht(d, r, nieuw);
  assert.equal(rij(ov, sleutel).status, 'te_beoordelen');
  pasDocumentcontroleToe(d, rij(ov, sleutel), 'akkoord', door);
  ov = documentOverzicht(d, r, nieuw);
  assert.equal(rij(ov, sleutel).status, 'akkoord');
  assert.deepEqual(rij(ov, sleutel).huidige.map((x) => x.id), ['j2']);
  assert.deepEqual(rij(ov, sleutel).eerdere.map((x) => x.id), ['j1']);
  assert.equal(ov.telling.akkoord, 1);
  pasDocumentcontroleToe(d, rij(ov, sleutel), 'akkoord_intrekken', door);
  assert.equal(rij(documentOverzicht(d, r, nieuw), sleutel).status, 'te_beoordelen');
  assert.deepEqual(d.documentcontrole[sleutel].historie.map((h) => h.actie), ['akkoord_intrekken', 'akkoord', 'niet_akkoord']);
});

test('Benodigd uitzetten haalt een stuk uit de ontbrekende stukken; terugzetten herstelt de standaard', () => {
  const { d, r } = groep();
  const sleutel = 'prive:uwv';
  let ov = documentOverzicht(d, r, []);
  const voor = ov.telling.ontbreekt;
  pasDocumentcontroleToe(d, rij(ov, sleutel), 'benodigd', { naam: 'A. de Groot' });
  ov = documentOverzicht(d, r, []);
  assert.equal(rij(ov, sleutel).status, 'niet_benodigd');
  assert.equal(ov.telling.ontbreekt, voor - 1);
  pasDocumentcontroleToe(d, rij(ov, sleutel), 'benodigd', { naam: 'A. de Groot' });
  assert.equal('benodigd' in d.documentcontrole[sleutel], false, 'gelijk aan de standaard: geen afwijking opgeslagen');
});

test('Eigen regels (Overig en optionele stukken) staan in de sectie en tellen mee', () => {
  const { d, r } = groep();
  d.documentregels = [{ id: 'r1', sectie: 'prive', categorie: 'overig', naam: 'Echtscheidingsconvenant' },
    { id: 'r2', sectie: 'ond:ond_mln_bouw', categorie: 'kredietovereenkomst', naam: 'Zakelijke kredietovereenkomst en BKR-uitdraai' },
    { id: 'r3', sectie: 'ond:bestaat_niet', categorie: 'overig', naam: 'Weg' }];
  const ov = documentOverzicht(d, r, [{ id: 'x', regel: 'regel:r1', categorie: 'overig' }]);
  assert.equal(rij(ov, 'regel:r1').status, 'te_beoordelen');
  assert.equal(rij(ov, 'regel:r2').ondId, 'ond_mln_bouw');
  assert.equal(rij(ov, 'regel:r3'), undefined);
});

test('Initialen met tussenvoegsels en controle op bestanden', () => {
  assert.equal(initialen('A. de Groot'), 'AdG');
  assert.equal(initialen('Jan van der Berg'), 'JvdB');
  assert.equal(initialen('Fatima El Amrani'), 'FEA');
  assert.equal(initialen('acceptant@voorbeeld.nl'), 'AC');
  assert.equal(documentBestandFout({ name: 'jaarrekening.pdf', size: 1000 }), '');
  assert.match(documentBestandFout({ name: 'setup.exe', size: 1000 }), /kies een pdf/);
  assert.match(documentBestandFout({ name: 'groot.pdf', size: 16 * 1024 * 1024 }), /15 MB/);
});

test('De beoordeling van stukken valt buiten de vergrendelde dossierinhoud', () => {
  const inhoud = beoordelingsInhoud({ id: 'x', kader: 'NHG', documentcontrole: { a: { status: 'akkoord' } }, documentregels: [{ id: 'r' }] });
  assert.equal('documentcontrole' in inhoud, false);
  assert.equal('documentregels' in inhoud, false);
  assert.equal(inhoud.kader, 'NHG');
});

test('Weergave: uploadvak per stuk, vinkjes alleen voor de acceptant, toelichting en eerder aangeleverde stukken', () => {
  const { d, r } = groep();
  const sleutel = 'ond:ond_mln_bouw:jaarrekening:2025';
  const docs = [{ id: 'j1', regel: sleutel, naam: 'jaarrekening-2025.pdf', categorie: 'jaarrekening', jaar: '2025', ondId: 'ond_mln_bouw', grootte: 2048, aangemaakt: '2026-11-01' }];
  const adviseur = renderDossierDocumenten(d, r, docs, { magBeoordelen: false });
  assert.match(adviseur, /Algemeen \/ Privé/);
  assert.match(adviseur, /Onderneming 3: Meulen Bouw B\.V\./);
  assert.match(adviseur, /<label class="doc-drop" data-doc-drop data-regel="prive:ib_aangifte:2025">/);
  assert.match(adviseur, /<input type="file" multiple class="doc-drop-invoer" data-actie="doc-regel-upload"/);
  assert.match(adviseur, /Kies bestanden<\/b> of sleep ze hierheen/);
  assert.match(adviseur, /data-actie="doc-benodigd" data-regel="prive:uwv" checked disabled/);
  assert.match(adviseur, /Alleen de acceptant kan Benodigd uitzetten/);
  assert.match(adviseur, /jaarrekening-2025\.pdf/);
  assert.match(adviseur, /Optionele documenten en verklaringen/);
  assert.match(adviseur, /Overig document toevoegen/);
  const acceptant = renderDossierDocumenten(d, r, docs, { magBeoordelen: true });
  assert.match(acceptant, new RegExp(`data-actie="doc-akkoord" data-regel="${sleutel}" aria-label`));
  ui.documenten.afkeuren = sleutel;
  try {
    assert.match(renderDossierDocumenten(d, r, docs, { magBeoordelen: true }), /Toelichting bij niet akkoord voor Jaarrekening 2025 \(definitief\) \(verplicht\)/);
  } finally {
    ui.documenten.afkeuren = null;
  }
  pasDocumentcontroleToe(d, documentOverzicht(d, r, docs).rijen.find((x) => x.sleutel === sleutel), 'niet_akkoord', { naam: 'A. de Groot', datum: '2026-11-20', toelichting: 'Concept, niet definitief' });
  const na = renderDossierDocumenten(d, r, docs, { magBeoordelen: true });
  assert.match(na, /data-actie="doc-historie" data-regel="ond:ond_mln_bouw:jaarrekening:2025" aria-expanded="false"/);
  assert.match(na, /Niet akkoord<\/b> \(AdG, .*\): Concept, niet definitief/);
  assert.match(na, /<abbr title="A\. de Groot, .*">AdG<\/abbr>/);
});
