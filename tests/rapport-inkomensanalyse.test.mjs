import assert from 'node:assert/strict';
import test from 'node:test';
import { beleidsvoorbeeldVoor, demoRecords } from '../public/js/data/demo.js';
import { bereken, vergelijkDossierVoorKader, vergelijkKaders } from '../public/js/engine/index.js';
import { renderRapport } from '../public/js/views/rapport.js';
import { renderAnalyseTabel } from '../public/js/views/rekenwerkruimte.js';
import { renderInkomenTabel } from '../public/js/views/rekenuitkomst.js';
import { geldExact } from '../public/js/views/uitkomst.js';

test('Alle twintig kaders hebben in het analyserapport dezelfde boxen en einduitkomst als in de berekening', () => {
  const dossiers = demoRecords().filter((d) => d.type === 'dossier');
  for (const bron of dossiers) {
    const d = { ...bron, soort: 'ANALYSE' };
    const rapport = renderRapport(d, bereken(d));
    const rijen = new Map([...rapport.matchAll(/<tr data-analysekader="([^"]+)">([\s\S]*?)<\/tr>/g)].map(([, id, html]) => [id, html]));
    assert.equal(rijen.size, 20);
    for (const kader of vergelijkKaders(d)) {
      const ikv = vergelijkDossierVoorKader(d, kader.id);
      const r = bereken(ikv);
      const { bedrag, box1, box2 } = r.rekenuitkomst;
      const werkblad = renderAnalyseTabel(d, [kader]);
      const berekening = renderInkomenTabel(ikv, r);
      const locatie = `${d.nummer} · ${kader.kort}`;
      assert.doesNotMatch(werkblad, /Bewijsstuk nodig/, locatie);
      const rij = rijen.get(kader.id);
      assert.ok(rij.includes(`data-kop="Box 1">${geldExact(box1) || '—'}</td>`), kader.kort);
      assert.ok(rij.includes(`data-kop="Box 2">${geldExact(box2) || '—'}</td>`), kader.kort);
      if (Number.isFinite(bedrag)) {
        assert.ok(Number.isFinite(box1) && Number.isFinite(box2), locatie);
        assert.equal(Math.round(box1 * 100) + Math.round(box2 * 100), Math.round(bedrag * 100), locatie);
        for (const [label, v] of [['Box 1', box1], ['Box 2', box2]]) {
          assert.ok(werkblad.includes(`data-kop="${label}">${geldExact(v)}<`), locatie);
          const boxrij = berekening.split('<tr>').find((rij) => rij.includes(`>${label} inkomen ·`));
          assert.ok(boxrij?.includes(`class="num">${geldExact(v)}</td>`), locatie);
        }
        const tekst = kader.status === 'niet_akkoord' ? `<del>${geldExact(bedrag)}</del>` : geldExact(bedrag);
        assert.ok(rij.includes(`data-kop="Jaarinkomen"><strong>${tekst}</strong>`), kader.kort);
        assert.ok(werkblad.includes(`data-kop="Jaarinkomen"><strong>${tekst}</strong>`), locatie);
        assert.ok(berekening.includes(`reken-uitkomstbedrag"><strong>${tekst}</strong>`), locatie);
      } else {
        assert.deepEqual([box1, box2], [null, null], locatie);
        assert.doesNotMatch(rij, /data-kop="Jaarinkomen"><strong>(?:<del>)?€/, locatie);
      }
    }
    if (bron.id === 'dos_demo_bijzonder_getijwerk') {
      const asn = rijen.get('ASN');
      assert.match(asn, /148\.233[\s\S]*1\.088\.911[\s\S]*<del>€ 1\.237\.144<\/del>/);
      const ikv = vergelijkDossierVoorKader(d, 'ASN');
      const samenvatting = renderRapport(ikv, bereken(ikv)).split('class="kern-feiten"')[0];
      assert.match(samenvatting, /<del>€ 1\.237\.144<\/del>/);
      assert.match(samenvatting, /Box 1 <b>€ 148\.233<\/b>/);
      assert.match(samenvatting, /Box 2 <b>€ 1\.088\.911<\/b>/);
    }
  }
});

test('Ontbrekend persoonlijk dividend bij Lloyds verwijst op alle drie de schermen naar hetzelfde IB-veld', () => {
  const d = demoRecords().find((x) => x.id === 'dos_demo_bijzonder_getijwerk');
  d.beleidsinvoer = { ...d.beleidsinvoer, LLOYDS: { ...d.beleidsinvoer?.LLOYDS, gezamenlijkVolledigBelang: true } };
  delete d.ib[2025].perOnd.ond_weide_beheer.dividend;
  const ikv = vergelijkDossierVoorKader(d, 'LLOYDS');
  const regel = vergelijkKaders(d).find((x) => x.id === 'LLOYDS');
  assert.equal(regel.rekenuitkomst.bedrag, null);
  const analyse = { ...d, soort: 'ANALYSE' };
  for (const html of [renderInkomenTabel(ikv, bereken(ikv)), renderAnalyseTabel(d, [regel]), renderRapport(analyse, bereken(analyse))]) {
    assert.match(html, /IB-aangifte 2025 voor Getijwerk Beheer B\.V\. het persoonlijk ontvangen dividend/);
  }
});

test('Een nulverklaring en een inkomensanalyse met uitgesloten ondernemingen houden een verschillende uitkomst', () => {
  const origineel = demoRecords().find((d) => d.nummer === 'ZIB-2026-0003');
  assert.equal(origineel.soort, 'NUL');
  assert.equal(bereken(origineel).rekenuitkomst.bedrag, 0);
  const analyse = { ...origineel, soort: 'ANALYSE' };
  const regels = vergelijkKaders(analyse);
  const rapport = renderRapport(analyse, bereken(analyse));
  for (const x of regels) {
    assert.equal(x.rekenuitkomst.bedrag, null, x.kort);
    assert.equal(x.openReden.titel, 'Geen ondernemingsinkomen ingezet', x.kort);
    const ikv = vergelijkDossierVoorKader(analyse, x.id);
    assert.match(renderInkomenTabel(ikv, bereken(ikv)), /Alle ondernemingen zijn uitgesloten/);
    assert.match(renderAnalyseTabel(analyse, [x]), /Geen ondernemingsinkomen ingezet/);
  }
  assert.equal((rapport.match(/data-kop="Jaarinkomen"><strong>Geen ondernemingsinkomen ingezet/g) || []).length, 20);
});

test('NIBC toont het originele bedrag van de verklaring en het begrensde bedrag naast de eigen berekening', () => {
  const d = beleidsvoorbeeldVoor('NIBC');
  Object.assign(d.beleidsinvoer.NIBC, {
    aowDatum: '2048-01-01', ikvBedrag: 180000, ikvOpsteller: 'Raadhuys', ikvDatum: '2026-09-10',
  });
  const r = bereken(d);
  assert.equal(r.beleid.bedrag, 111060);
  assert.equal(r.beleid.bewijs.bedrag, 180000);
  const analyse = { ...d, soort: 'ANALYSE' };
  assert.match(renderRapport(analyse, bereken(analyse)), /Inkomensverklaring · € 180\.000 · na toetsing € 111\.060/);
});

test('Rapporten houden een onafhankelijke bankverklaring apart van het berekende toetsinkomen', () => {
  const d = beleidsvoorbeeldVoor('RABO');
  d.berekeningsdatum = '2026-11-25';
  d.datumBindendAanbod = '2026-11-30';
  Object.assign(d.beleidsinvoer.RABO, { raboKanaal: 'direct', ikvBedrag: 81000.47,
    ikvOpsteller: 'Rabobank', ikvDatum: '2026-10-19', ikvGeldigTot: '2026-11-30' });
  const ikv = renderRapport(d, bereken(d));
  assert.match(ikv, /class="bedrag-groot">€ 91\.050<\/div>/);
  assert.match(ikv, /Geregistreerde inkomensverklaring <strong>€ 81\.000,47<\/strong>/);
  const analyse = { ...d, soort: 'ANALYSE' };
  const rapport = renderRapport(analyse, bereken(analyse));
  assert.match(rapport, /data-analysekader="RABO"[^]*?data-kop="Jaarinkomen"><strong>€ 91\.050<\/strong>/);
  assert.match(rapport, /Inkomensverklaring · € 81\.000,47/);
});

test('De opgegeven disclaimer sluit uitsluitend het rapport inkomensanalyse af, na de dossiernotities', () => {
  const tekst = [
    'De berekende toetsinkomens zijn indicaties van mogelijk door de geldverstrekkers te hanteren zakelijke inkomens. Geldverstrekkers stellen bij een aanvraag altijd het inkomen zelf vast en kunnen - zelfs substantieel - afwijken van de berekende toetsinkomens. Voorwaarden, beoordelingsrichtlijnen en acceptatiekaders van geldverstrekkers zijn voortdurend aan veranderingen onderhevig, welke (nog) niet bekend kunnen zijn of nog niet in de systemen zijn doorgevoerd bij het maken van de berekeningen. Er is geen informatie- of documentencontrole uitgevoerd. De Inkomensanalyse wordt opgesteld op basis van de door Opdrachtgever aangeleverde informatie en documenten. Opdrachtnemer is nimmer aansprakelijk voor afwijkingen, fouten of onvolledigheden bij de berekende inkomens of de gevolgen daarvan.',
    'De berekende inkomens en overige informatie zijn indicatief en als richtlijn bedoeld en er kunnen geen rechten aan worden ontleend.',
  ];
  const d = beleidsvoorbeeldVoor('ANALYSE');
  d.notities = { conclusie: 'Dossierconclusie ter controle.' };
  const rapport = renderRapport(d, bereken(d));
  assert.equal(rapport.match(/>Disclaimer<\/h2>/g)?.length, 1);
  assert.ok(rapport.includes(`>Disclaimer</h2><p>${tekst[0]}</p><p>${tekst[1]}</p></footer>`));
  assert.ok(rapport.indexOf(d.notities.conclusie) < rapport.indexOf('>Disclaimer</h2>'));
  assert.match(rapport, /<\/footer>\s*<\/article>$/);
  for (const soort of ['IKV', 'NUL']) {
    const ander = { ...d, soort, kader: 'NHG' };
    assert.doesNotMatch(renderRapport(ander, bereken(ander)), /rapport-disclaimer/);
  }
});
