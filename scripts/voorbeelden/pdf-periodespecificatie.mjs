import { balansTotalen, vwTotalen } from '../../public/js/engine/financieel.js';
import { VW_RIJEN } from '../../public/js/schema/fields.js';
import { datum, datumKort, esc } from './pdf-basis.mjs';
import { document, tabel } from './pdf-opmaak.mjs';

export function periodespecificatieHtml({ o, y, titel, specificatie }) {
  const jaarstuk = o.perioden.find((p) => p.sleutel === y);
  const delen = specificatie.perioden;
  const balansdata = [jaarstuk.beginBalans, ...delen.map((p) => p.balans)];
  const balansen = balansdata.map((balans) => ({ ...balans, ...balansTotalen(balans) }));
  const resultaten = [...delen, jaarstuk].map((p) => ({ ...p.vw, ...vwTotalen(p.vw) }));
  const kolom = (kop) => ({ kop, bedrag: true, breedte: '31mm' });
  const rij = (gegevens, k, label, s) => ({ c: [label, ...gegevens.map((set) => set[k] || 0)], s });
  const balansrij = (k, label, s) => rij(balansen, k, label, s);
  const kolommenBalans = [{ kop: 'Bedragen in euro’s' }, kolom(datumKort(jaarstuk.van)), ...delen.map((p) => kolom(datumKort(p.tot)))];
  const balans = tabel(kolommenBalans, [
    { c: ['Activa'], s: 'kop' }, balansrij('debiteuren', 'Handelsdebiteuren'), balansrij('liquideMiddelen', 'Liquide middelen'),
    balansrij('TA', 'Totaal activa', 'eind'), { c: ['Passiva'], s: 'kop' }, balansrij('evKapitaal', 'Geplaatst kapitaal'),
    balansrij('evWinstreserve', 'Winstreserve'), balansrij('EV', 'Eigen vermogen', 'sub'), balansrij('klCrediteuren', 'Handelscrediteuren'),
    balansrij('klVPB', 'Te betalen vennootschapsbelasting'), balansrij('KVV', 'Kortlopende schulden', 'sub'), balansrij('TP', 'Totaal passiva', 'eind'),
  ]);
  const rijen = VW_RIJEN.slice(0, VW_RIJEN.findIndex((r) => r.k === 'NW') + 1);
  const vw = tabel([{ kop: 'Bedragen in euro’s' }, ...delen.map((p) => kolom(p.tot.slice(0, 4))), kolom('Jaarrekening<br>18 maanden')],
    rijen.map((r) => r.t === 'kop' ? { c: [r.label], s: 'kop' } : rij(resultaten, r.k, r.label, r.k === 'NW' ? 'eind' : r.t === 'som' ? 'sub' : '')));
  const body = `<section><p class="deel">${esc(o.naam)} · Oefendossier 0157</p>
    <h1>Administratieve specificatie van het eerste boekjaar</h1>
    <p>Deze bijlage bij de enkelvoudige jaarrekening van ${esc(o.naam)} over ${datum(jaarstuk.van)} tot en met ${datum(jaarstuk.tot)} geeft de tussentijdse balansen en de bijbehorende winst-en-verliesrekeningen.</p>
    <p>De halfjaarafsluiting over juli tot en met december 2024 en de jaarafsluiting over januari tot en met december 2025 volgen de geboekte facturen, kosten en belastinglast van elke periode.</p>
    <h2>Balansen op drie peildata</h2>${balans}
    <p>De eerste kolom bevat de openingsbalans na storting van het aandelenkapitaal. De middelste kolom sluit het eerste halfjaar af en opent het daaropvolgende kalenderjaar. De laatste kolom sluit aan op de balans in de gepubliceerde oefenjaarrekening.</p>
    <h2>Gebruik in het oefendossier</h2>
    <ol><li>Selecteer bij Balans en V&amp;W de onderneming ${esc(o.naam)} en kies ‘Verdeel boekjaar over twee perioden’.</li>
      <li>Gebruik de twee eindbalansen hierboven en de bijbehorende periodecijfers op pagina 2. Alle overige balansposten zijn nihil.</li>
      <li>Volgens de aandeelhoudersbesluiten bedraagt het uitgekeerde dividend over beide perioden € 0. Vul onder Diversen bij elke periode een nul in.</li>
      <li>Controleer het resultaat en het balanstotaal voor beide kalenderjaren. De resultaatposten tellen op tot het jaarstuk. De balans van 31 december 2025 sluit aan op de eindbalans van het jaarstuk.</li></ol></section>
    <section class="nieuw"><p class="deel">${esc(o.naam)} · Oefendossier 0157</p><h1>Winst-en-verliesrekening per periode</h1>
    <p>De eerste bedragkolom betreft 1 juli tot en met 31 december 2024. De tweede kolom betreft 1 januari tot en met 31 december 2025. De laatste kolom geeft het volledige eerste boekjaar weer.</p>
    ${vw}</section>`;
  return document({ titel, kopLinks: o.naam, kopRechts: 'Specificatie verlengd boekjaar', body });
}
