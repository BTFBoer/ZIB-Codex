// Leeswijzer en modeluitkomsten bij de zes bijzondere oefendossiers.
import { isDeepStrictEqual } from 'node:util';
import { bereken, vergelijkKaders } from '../../public/js/engine/index.js';
import { bijzondereRecords } from '../../public/js/data/demo-bijzonder.js';
import { concernRecords } from '../../public/js/data/demo-concern.js';
import { analyseBedragVoorDossier } from '../../public/js/views/rekenwerkruimte.js';
import { STATUS_TEKST } from '../../public/js/views/ui.js';
import { hoofduitkomst } from '../../public/js/views/uitkomst.js';
import { alinea, datum, esc } from './pdf-basis.mjs';
import { boom, document, inhoudsopgave, kop, omslag, tabel } from './pdf-opmaak.mjs';
import { exportModel } from './bouw.mjs';
import { rekenAlles } from './voorbeelden.mjs';

const oefenvraag = {
  getijwerk: 'Sluit de slotbalans van het ontwerpbureau aan op de openingsbalans van de B.V. Verklaar het verschil tussen het inkomen in 2024 en het loon op de loonstroken. Bepaal het belang in Planning na de verkoop. Verdeel het eerste boekjaar van Licenties over 2024 en 2025 aan de hand van de administratieve specificatie in dit pakket.',
  inbreng: 'Sluit het ondernemingsvermogen op 30 juni 2024 aan op het gestorte kapitaal en agio in de openingsbalans van de werkmaatschappij?',
  prioriteit: 'Vergelijk het economische belang met de zeggenschap. Welke winst komt de persoonlijke holding toe en welk dividend is werkelijk ontvangen?',
  verkoop: 'Vergelijk de aandelenpercentages over 2024 en 2025. Waar zijn de verkoopopbrengst en de managementvergoeding terug te vinden?',
  'fiscale-eenheid': 'Vergelijk de belastinglast van de afzonderlijke groepsleden met de geconsolideerde belastinglast. Welke onderlinge posten vallen weg?',
  'gebroken-boekjaar': 'Zoek de einddatum van het controlejaar en verklaar het verschil tussen de handelsgroep als geheel en het belang van de moeder in de Deense dochter.',
  maatschap: 'Volg het winstaandeel van de praktijk-B.V. in de coöperatie en spoor de ODV, de hypotheekvordering en de rekening-courant op in de balans.',
};

const lijst = (items) => `<ul>${items.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;

export function maakOverzicht(model, documenten) {
  const concern = model.voorbeelden?.length === 1 && model.voorbeelden[0].sleutel === 'getijwerk';
  const alles = rekenAlles({ concern });
  const dossiers = concern ? concernRecords() : bijzondereRecords();
  if (!isDeepStrictEqual(model, exportModel(alles)) || !isDeepStrictEqual(dossiers, JSON.parse(JSON.stringify(alles.map((x) => x.dossier))))) {
    throw new Error('Het PDF-model of de InCoyle-oefendossiers wijken af van het actuele rekenmodel. Bouw model.json opnieuw met scripts/voorbeelden/bouw.mjs.');
  }
  const hoofdstukken = model.voorbeelden.map((v, i) => {
    const dossier = dossiers[i];
    const resultaat = bereken(dossier);
    const vergelijking = vergelijkKaders(dossier).sort((a, b) => a.kort.localeCompare(b.kort, 'nl'));
    const fout = vergelijking.find((x) => x.fout);
    if (fout) throw new Error(`${v.nummer} / ${fout.id}: ${fout.fout}`);
    const stukken = documenten.filter((doc) => doc.v.nummer === v.nummer);
    return { v, dossier, resultaat, vergelijking, stukken };
  });
  const titel = 'Overzicht voorbeelddossiers';
  return function html(toc) {
    const peildatum = datum(model.berekeningsdatum);
    const inhoud = hoofdstukken.map(({ stukken, v }, i) => ({ nr: i + 1, titel: `${stukken[0].map} · ${v.kader}` }));
    let body = omslag({ merk: true, adresRegels: ['Zakelijk inkomen · Oefenmateriaal hypotheekacceptatie'],
      titel, periode: `${hoofdstukken.length} groepsdossier${hoofdstukken.length === 1 ? '' : 's'} met bijbehorende jaarstukken`, eenheid: `Berekeningsdatum ${peildatum}`,
      gegevens: [['Dossiers', hoofdstukken.map(({ v }) => v.nummer.slice(-4)).join(' · ')], ['Bijlagen', `${documenten.length} financiële documenten`]],
      onder: 'De personen, ondernemingen en cijfers zijn fictief. De rekenuitkomsten horen bij de gekozen instellingen en de berekeningsdatum van elk oefendossier.' });
    body += inhoudsopgave(inhoud, toc);
    for (const [i, { v, dossier, resultaat, vergelijking, stukken }] of hoofdstukken.entries()) {
      const uitkomst = hoofduitkomst(resultaat, { berekend: true });
      const kenmerk = stukken[0].map;
      const deel = `<p class="deel">${esc(kenmerk)}</p>`;
      body += `<section class="nieuw">${deel}${kop(1, i + 1, v.titel[0].toUpperCase() + v.titel.slice(1), toc)}
        <h2>Uitkomst in InCoyle</h2><div class="kader"><p><strong>${esc(resultaat.kaderCfg.kort)} · ${esc(uitkomst.tekst)}</strong></p>
        <p>${esc(uitkomst.label)} · ${esc(STATUS_TEKST[resultaat.status] || resultaat.status)} · ${esc(peildatum)}</p></div>
        <h2>Groepsstructuur</h2>${boom(v.structuur)}
        <h2>Gebeurtenissen in het dossier</h2>${lijst(v.gebeurtenissen)}
        <h2>Opdracht</h2>${alinea(oefenvraag[v.sleutel])}</section>`;
      body += `<section class="nieuw">${deel}<h1>Waar let je op?</h1>${lijst(v.leerpunten)}
        <h2>Controle in InCoyle</h2><ol>
        <li>Open oefendossier ${esc(v.nummer)} en vergelijk de eigendomsverhoudingen en boekjaren met de jaarstukken in de bijbehorende map.</li>
        <li>Bekijk in Documenten welke stukken bij de berekeningsdatum nodig zijn. Vergelijk de balans- en resultaatsregels met de cijfers in de berekening per onderneming.</li>
        <li>Vergelijk de uitkomst bij ${esc(resultaat.kaderCfg.kort)} met de inkomensanalyse. Onderzoek in een kopie van het oefendossier welke eisen veranderen als je de berekeningsdatum verzet. Controleer ook een eventueel vastgezet toetsjaar.</li></ol></section>`;
      const rijen = vergelijking.map((x) => ({ c: [x.kort, analyseBedragVoorDossier(dossier, x), STATUS_TEKST[x.status] || x.status] }));
      body += `<section class="nieuw">${deel}<h1>Vergelijking per toetskader</h1>
        ${alinea('De bedragen en kwalificaties komen uit de inkomensanalyse van dit oefendossier. De status geeft het oordeel van de rekenmodule over de ingevoerde gegevens en voorwaarden.')}
        ${tabel([{ kop: 'Toetskader', breedte: '39mm' }, { kop: 'Uitkomst volgens inkomensanalyse', links: true }, { kop: 'Status', breedte: '21mm', links: true }], rijen, { klasse: 'boven' })}</section>`;
      body += `<section class="nieuw">${deel}<h1>Bijbehorende jaarstukken</h1>
        ${alinea(`De map ${kenmerk} bevat ${stukken.length} documenten. Bij gebroken of korte boekjaren staat de exacte verslagperiode op de omslag.`)}
        ${tabel([{ kop: 'Bestandsnaam' }], stukken.map((s) => ({ c: [s.bestand] })), { klasse: 'bestandslijst' })}</section>`;
    }
    return document({ titel, kopLinks: 'InCoyle · Oefendossiers', kopRechts: titel, body });
  };
}
