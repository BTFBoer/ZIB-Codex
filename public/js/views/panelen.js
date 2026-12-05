// Panelen die zowel in de ViiZ-weergave (tabblad Klantgegevens) als in de BZI-weergave
// (stap Kredieten en verplichtingen) worden gebruikt.
import { esc, fmt, num, isIngevuld } from '../util.js';
import { soortOndernemer, RECHTSVORMEN, kaderVoor } from '../engine/kaders.js';
import { ZK_SOORTEN } from '../engine/nulverklaring.js';
import { ondernemingenZonderInkomen } from '../engine/index.js';
import { bedrag, veld, keuze, vink, tekstvak, melding, icoon } from './ui.js';

const ondOpties = (d, filter = () => true) => (d.ondernemingen || []).filter(filter).map((o) => [o.id, o.naam || '(naamloos)']);

export function historieOnderneming(d, o) {
  const b = `ond:${o.id}`;
  const v = o.voortzetting || {};
  const kandidaten = ondOpties(d, (ander) => ander.id !== o.id);
  return `<details class="historie-onderneming"${v.soort || o.einddatum ? ' open' : ''}>
    <summary>Beëindiging, rechtsvormwijziging of overname</summary>
    <div class="raster-3">
      ${veld('Laatste dag eigen activiteiten', `${b}.einddatum`, o.einddatum, { type: 'datum' })}
      ${keuze('Voortzetting', `${b}.voortzetting.soort`, { rechtsvormwijziging: 'Rechtsvormwijziging', overname: 'Overname' }, v.soort, { leeg: 'Geen', render: true })}
      ${v.soort ? keuze('Voorganger in dit dossier', `${b}.voortzetting.voorgangerId`, kandidaten, v.voorgangerId, { leeg: 'Kies onderneming' }) : ''}
      ${v.soort ? veld('Economische of fiscale ingangsdatum', `${b}.voortzetting.datum`, v.datum, { type: 'datum' }) : ''}
      ${v.soort ? tekstvak('Toelichting en bewijsstukken', `${b}.voortzetting.toelichting`, v.toelichting, { rijen: 2 }) : ''}
      ${v.soort ? vink('Continuïteit onderbouwd met stukken', `${b}.voortzetting.onderbouwd`, v.onderbouwd === true) : ''}
    </div>
  </details>`;
}

export function aandelenverloop(d, o, jaren, { bzi = false } = {}) {
  if (soortOndernemer(o.rechtsvorm) !== 'VPB') return '';
  const jd = (jaar) => o.jaren?.[jaar] || {};
  const rij = (label, invoer) => `<tr><th scope="row">${esc(label)}</th>${jaren.map((y) => `<td class="invoer">${invoer(y, `ond:${o.id}.jaren.${y}`)}</td>`).join('')}</tr>`;
  const percentage = (bind, waarde, label, terugval = '') => `<input type="text" inputmode="decimal" aria-label="${esc(label)}" data-bind="${esc(bind)}" data-type="pct" placeholder="${esc(terugval)}" value="${isIngevuld(waarde) ? esc(String(waarde).replace('.', ',')) : ''}">`;
  const kinderen = bzi ? [] : (d.ondernemingen || []).filter((kind) =>
    kind.parentId === o.id || kind.extraParents?.some((p) => p.id === o.id)
    || jaren.some((y) => isIngevuld(jd(y).geldstromen?.ontvangenDividend?.[kind.id])));
  const gewijzigd = jaren.some((y) => Object.values(jd(y).aandelenwijziging || {}).some(isIngevuld));
  const grondslag = d.soort === 'ANALYSE' ? 'Volg voor Optimaal de winst exclusief deelnemingsresultaat en voor ABN AMRO de gekozen groepsbron.'
    : kaderVoor(d).id === 'OPT' ? 'Gebruik de winst exclusief deelnemingsresultaat.'
      : kaderVoor(d).id === 'ABN' ? 'Sluit aan op de gekozen groepsbron van ABN AMRO.' : '';
  return `<details class="paneel aandeelverloop"${gewijzigd ? ' open' : ''}>
    <summary>Belang, resultaat en dividend per boekjaar</summary>
    <p>Registreer de overdrachtsdatum en het eerdere belang bij de onderneming waarvan de aandelen zijn overgedragen. Verandert alleen het belang in de bovenliggende holding? Vul hier de resultaatdelen en hun bron in en splits een eventuele bruto dividenduitkering volgens de uitkeringsbesluiten.</p>
    <div class="scroll"><table class="kern-tabel" aria-label="Belang, resultaat en dividend per boekjaar"><thead><tr><th scope="col">Gegeven</th>${jaren.map((y) => `<th scope="col">${y}</th>`).join('')}</tr></thead><tbody>
      ${bzi ? '' : rij('Belang aan einde boekjaar (%)', (y, b) => percentage(`${b}.aandeelPct`, jd(y).aandeelPct, `Belang aan einde boekjaar ${y} (%)`, o.aandeelPct ?? 100))}
      ${rij('Overdrachtsdatum', (y, b) => `<input type="date" aria-label="Overdrachtsdatum ${y}" data-bind="${esc(b)}.aandelenwijziging.datum" data-type="datum" value="${esc(jd(y).aandelenwijziging?.datum || '')}">`)}
      ${rij('Belang vóór overdracht (%)', (y, b) => percentage(`${b}.aandelenwijziging.voorPct`, jd(y).aandelenwijziging?.voorPct, `Belang vóór overdracht ${y} (%)`))}
      <tr class="kern-tussenkop"><th colspan="${jaren.length + 1}">Nettoresultaat na correcties<small>Gebruik de werkelijke bedragen per periode, inclusief verlies. ${grondslag}</small></th></tr>
      ${[['winstVoor', 'Nettoresultaat vóór overdracht'], ['winstNa', 'Nettoresultaat vanaf overdracht']].map(([k, label]) => rij(label, (y, b) => bedrag(`${b}.aandelenwijziging.${k}`, jd(y).aandelenwijziging?.[k], { label: `${label} ${y}` }))).join('')}
      ${rij('Bron van de resultaatverdeling', (y, b) => `<input type="text" aria-label="Bron van de resultaatverdeling ${y}" placeholder="Document, rekening of pagina" data-bind="${esc(b)}.aandelenwijziging.winstBron" data-type="tekst" value="${esc(jd(y).aandelenwijziging?.winstBron || '')}">`)}
      <tr class="kern-tussenkop"><th colspan="${jaren.length + 1}">Dividend<small>Gebruik de uitkeringsbesluiten of de werkelijk geboekte ontvangst bij de ontvangende onderneming.</small></th></tr>
      ${[['dividendVoor', 'Bruto dividend vóór overdracht'], ['dividendNa', 'Bruto dividend na overdracht']].map(([k, label]) => rij(label, (y, b) => bedrag(`${b}.aandelenwijziging.${k}`, jd(y).aandelenwijziging?.[k], { label: `${label} ${y}` }))).join('')}
      ${kinderen.map((kind) => rij(`Ontvangen dividend van ${kind.naam || 'deelneming'}`, (y, b) => bedrag(`${b}.geldstromen.ontvangenDividend.${kind.id}`, jd(y).geldstromen?.ontvangenDividend?.[kind.id], { label: `Ontvangen dividend van ${kind.naam || 'deelneming'} ${y}` }))).join('')}
    </tbody></table></div></details>`;
}

export function paneelRC(d, r) {
  const rc = d.rc || {};
  return `<div class="paneel"><h2>Rekening-courant directie</h2>
    <div class="raster-3">
      ${veld('Uitstaand saldo (verklaring accountant)', 'rc.saldo', rc.saldo, { type: 'getal', render: true })}
      ${veld('Rentepercentage', 'rc.rente', rc.rente, { type: 'pct', render: true })}
      ${veld('Kredietlimiet (indien bekend)', 'rc.limiet', rc.limiet, { type: 'getal', render: true })}
    </div>
    <div class="raster-2" style="margin-top:12px">
      ${vink('Kasrondje aangetoond (verklaring en aangifte dividendbelasting)', 'rc.kasrondje', !!rc.kasrondje, { render: true })}
      ${vink('Saldo het hele boekjaar onder € 17.500', 'rc.onderDrempel', !!rc.onderDrempel, { render: true })}
      ${vink('Explain: afbouw R/C met voldoende aantoonbaar vermogen', 'rc.explain', !!rc.explain, { render: true })}
    </div>
    ${r.rc?.tekst ? `<div style="margin-top:12px">${melding('info', `Maandlast: ${esc(r.rc.tekst)} Ter vergelijking 2% van de limiet: ${esc(fmt.eur(r.rc.gedragscode))} per maand.`)}</div>` : ''}
  </div>`;
}

export function paneelLeningDirectie(d, r) {
  const ld = d.leningDirectie || {};
  const vpb = ondOpties(d, (o) => soortOndernemer(o.rechtsvorm) === 'VPB');
  return `<div class="paneel"><h2>Lening directie (lening van de BV aan de DGA)</h2>
    <p class="dempen klein">Bijvoorbeeld een annuïtaire lening van de BV voor de eigen woning van de DGA. De maandlast is een verplichting in privé; de vordering wordt op de balans van de BV gecorrigeerd.</p>
    <div class="raster-3">
      ${keuze('Verstrekt door', 'leningDirectie.ondId', vpb, ld.ondId, { leeg: 'Kies de BV', render: true })}
      ${veld('Hoofdsom', 'leningDirectie.hoofdsom', ld.hoofdsom, { type: 'getal', render: true })}
      ${veld('Rente (% per jaar)', 'leningDirectie.rente', ld.rente, { type: 'pct', render: true })}
      ${veld('Looptijd (maanden)', 'leningDirectie.looptijdMnd', ld.looptijdMnd, { type: 'getal', render: true })}
      ${veld('Contractuele termijn per maand (optioneel)', 'leningDirectie.termijn', ld.termijn, { type: 'getal', render: true, hint: 'Leeg = annuïteit berekenen.' })}
      ${veld('Ingangsdatum', 'leningDirectie.ingangsdatum', ld.ingangsdatum, { type: 'datum' })}
    </div>
    <div class="raster-2" style="margin-top:12px">
      ${vink('Hypothecaire zekerheid (eigen woning DGA)', 'leningDirectie.hypothecair', !!ld.hypothecair, { render: true })}
      ${tekstvak('Toelichting (bron, overeenkomst)', 'leningDirectie.toelichting', ld.toelichting, { rijen: 2 })}
    </div>
    ${r.leningDirectie?.maandlast ? `<div style="margin-top:12px">${melding('info', `Maandlast lening directie: ${esc(r.leningDirectie.tekst)}`)}</div>` : ''}
  </div>`;
}

export function paneelZK(d) {
  const zk = Array.isArray(d.zk) ? d.zk : [];
  const onds = ondOpties(d);
  const rij = (x, i) => `<tr>
    <td>${keuze(null, `zk.${i}.soort`, ZK_SOORTEN, x.soort || 'krediet', { render: true })}</td>
    <td><input value="${esc(x.kredietgever || '')}" data-bind="zk.${i}.kredietgever" data-type="tekst" aria-label="Kredietgever" placeholder="Kredietgever"></td>
    <td><input value="${esc(x.omschrijving || '')}" data-bind="zk.${i}.omschrijving" data-type="tekst" aria-label="Omschrijving" placeholder="Omschrijving / object"></td>
    <td>${keuze(null, `zk.${i}.ondId`, onds, x.ondId || '', { leeg: 'Privé / algemeen', render: true })}</td>
    <td class="num">${bedrag(`zk.${i}.maandlast`, x.maandlast, { label: 'Maandlast', render: true })}</td>
    <td class="num">${bedrag(`zk.${i}.saldo`, x.saldo, { label: 'Saldo', render: true })}</td>
    <td>${keuze(null, `zk.${i}.gedragenDoor`, { onderneming: 'Onderneming', prive: 'Privé' }, x.gedragenDoor || 'onderneming', { render: true })}</td>
    <td>${keuze(null, `zk.${i}.status`, { lopend: 'Lopend', afgelost: 'Afgelost' }, x.status || 'lopend', { render: true })}</td>
    <td><input value="${esc(x.afgelostIn || '')}" data-bind="zk.${i}.afgelostIn" data-type="tekst" aria-label="Afgelost in (jaar)" placeholder="jaar" style="width:64px"></td>
    <td><button type="button" class="knop link klein" data-actie="zk-verwijderen" data-index="${i}" title="Verwijderen">${icoon('prullenbak')}</button></td>
  </tr>`;
  return `<div class="paneel"><div class="paginakop" style="margin:0 0 8px"><h2>Zakelijke kredieten en lease (ZK / BKR)</h2>
      <button class="knop sec klein" data-actie="zk-toevoegen">${icoon('plus')}Krediet toevoegen</button></div>
    <p class="dempen klein">Leg per krediet of leaseverplichting vast of het nog loopt. Lopende lasten van de onderneming worden getoetst in de kasstroom (0-verklaring); lasten in privé zijn een financiële verplichting.</p>
    ${zk.length ? `<div class="scroll"><table class="tabel compact invoer-tabel"><thead><tr><th>Soort</th><th>Kredietgever</th><th>Omschrijving</th><th>Onderneming</th><th class="num">Maandlast</th><th class="num">Saldo</th><th>Gedragen door</th><th>Status</th><th>Afgelost in</th><th></th></tr></thead>
      <tbody>${zk.map(rij).join('')}</tbody></table></div>` : '<p class="dempen">Geen zakelijke kredieten vastgelegd.</p>'}
  </div>`;
}

export function paneelLoondienst(d, r) {
  const ld = d.loondienst || {};
  return `<div class="paneel"><h2>Loondienst</h2>
    <div class="raster-3">
      ${veld('Actueel dienstverband (%)', 'loondienst.actueelPct', ld.actueelPct, { type: 'pct', render: true })}
      ${veld('Actueel loondienstinkomen op jaarbasis', 'loondienst.loonJaar', ld.loonJaar, { type: 'getal', render: true })}
      ${['KNAB', 'NIBC'].includes(r.kader) || d.soort === 'ANALYSE' ? veld('Contracturen per week', 'loondienst.urenPerWeek', ld.urenPerWeek, {
        type: 'getal', render: true, hint: 'Vul de werkelijke uren in voor de 32-uurstoets. Zonder uren gebruikt InCoyle het ingevulde percentage.',
      }) : ''}
    </div>
    ${(r.kader === 'NHG' || d.soort === 'ANALYSE') && num(ld.actueelPct) >= 80 && num(ld.actueelPct) < 100
      ? tekstvak('Onderbouwing hoger NHG-maximum bij deeltijd', 'loondienst.nhgOnderbouwing', ld.nhgOnderbouwing || '', {
        rijen: 2, hint: 'Laat leeg voor 30% van het werkelijke jaarloon. Onderbouw hier waarom het hogere ondernemersinkomen naast dit dienstverband bestendig is om de NHG-berekening A + B te gebruiken.',
      }) : ''}
    <div class="raster-2" style="margin-top:12px">
      ${kaderVoor(d).familie === 'NHG' && d.soort === 'IKV' ? `
        ${vink('Looninkomen naast de onderneming meenemen in de inkomensverklaring', 'loondienst.meenemen', !!ld.meenemen, { render: true, hint: 'Situatie 1 en 2 uit de toelichting; bij gestegen loon (situatie 3) in principe niet.' })}
        ${vink('Looninkomsten vóór de start van de onderneming meenemen', 'loondienst.voorStartMeenemen', ld.voorStartMeenemen !== false, { render: true, hint: 'Alleen uit dezelfde branche; exclusief ontslagvergoedingen.' })}
        ${vink('Resultaat uit overige werkzaamheden meenemen', 'loondienst.rowMeenemen', ld.rowMeenemen !== false, { render: true })}
        ${vink('Er loopt nog een inkomensvervangende uitkering', 'uitkeringLooptNog', !!d.uitkeringLooptNog, { render: true })}` : ''}
    </div>
    ${r.toets30 ? `<div style="margin-top:12px">${melding('info', `Maximaal ondernemersinkomen naast loondienst bedraagt ${esc(fmt.eur(r.toets30.max))}. ${esc(r.toets30.f)}.`)}</div>` : ''}
  </div>`;
}

export function paneelNul(d) {
  const nul = d.nul || {};
  const kader = ['ABN', 'ASN'].includes(d.kader) ? d.kader : kaderVoor(d).id;
  const abn = kader === 'ABN';
  const buitenIkv = d.soort !== 'NUL' ? ondernemingenZonderInkomen(d) : null;
  const ondernemingen = (d.ondernemingen || []).map((o, i) => ({ o, b: `ondernemingen.${i}.nulVerlies` }))
    .filter(({ o }) => !buitenIkv || buitenIkv.has(o.id));
  const box3Verdeling = (d.ondernemingen || []).length > 1 && ondernemingen.length ? `<details class="stappen"><summary>Vrij privévermogen per onderneming onderbouwen</summary>
    ${ondernemingen.map(({ o, b }) => `<div class="raster-2" style="margin-top:12px">
      ${veld(`Reservering voor ${o.naam || 'onderneming'}`, `${b}.box3VoorRisico`, o.nulVerlies?.box3VoorRisico, {
        type: 'getal', render: true, hint: 'Vul de aangetoonde reservering voor deze onderneming in bij een gedeeld tekort. Gebruik € 0 voor een bevestigde reservering van nihil.',
      })}
      ${tekstvak('Bron van de reservering', `${b}.bronBox3`, o.nulVerlies?.bronBox3, { rijen: 2, hint: 'Vermeld het vermogensbestanddeel, het bewijsstuk en de peildatum.' })}
    </div>`).join('')}</details>` : '';
  const verlieslasten = abn || kader === 'ASN' ? ondernemingen.map(({ o, b }) => {
    if (kader === 'ASN') return `<div class="raster-2" style="margin-top:12px">
      ${veld(`Jaarcorrectie box 1 volgens beoordelingsverklaring · ${o.naam || 'onderneming'}`, `${b}.box1Correctie`, o.nulVerlies?.box1Correctie, {
        type: 'getal', render: true, hint: 'Neem het door CTZI of de aangewezen partij vastgestelde bedrag over. Vul bij een bevestigde correctie van nihil € 0 in.',
      })}
      ${d.soort !== 'NUL' && num(o.nulVerlies?.box1Correctie) > 0 ? veld('Deel van de jaarcorrectie dat in deze IKV valt', `${b}.box1InIKV`, o.nulVerlies?.box1InIKV, {
        type: 'getal', render: true, hint: 'Vul € 0 in als de hele correctie op ander box 1-inkomen in de hypotheekaanvraag ziet.',
      }) : ''}
      ${tekstvak('Referentie en onderbouwing van de beoordelingsverklaring', `${b}.onderbouwing`, o.nulVerlies?.onderbouwing, { rijen: 2 })}
    </div>`;
    return `<div class="raster-2" style="margin-top:12px">
      ${veld(`Maandverplichting bij verlies · ${o.naam || 'onderneming'}`, `${b}.maandlast`, o.nulVerlies?.maandlast, {
        type: 'getal', render: true, hint: 'Vul de werkelijke maandverplichting in. Vul bij aantoonbare volledige dekking € 0 in.',
      })}
      ${tekstvak('Onderbouwing dekking of verplichting', `${b}.onderbouwing`, o.nulVerlies?.onderbouwing, {
        rijen: 2, hint: 'Vermeld het vermogensbestanddeel of de contractuele verplichting, het bedrag en het bewijsstuk.',
      })}
    </div>`;
  }).join('') : '';
  return `<div class="paneel"><h2>Zekerheden en verplichtingen (0-verklaring)</h2>
    <div class="raster-2">
      ${abn ? '' : vink('Hobbymatige onderneming met beperkt verlies', 'nul.hobbymatig', !!nul.hobbymatig, { render: true })}
      ${abn ? '' : vink('Verlies kan aantoonbaar uit privévermogen worden gedragen', 'nul.verliesGedektPrive', !!nul.verliesGedektPrive, { render: true })}
      ${vink('Borgstelling of persoonlijke zekerheid', 'nul.borgstelling.ja', !!nul.borgstelling?.ja, { render: true })}
      ${vink('Hoofdelijke aansprakelijkheid (vof/maatschap) beoordeeld', 'nul.hoofdelijkBeoordeeld', !!nul.hoofdelijkBeoordeeld, { render: true })}
      ${vink('Achterstanden bij de Belastingdienst', 'nul.belastingachterstand', !!nul.belastingachterstand, { render: true })}
      ${vink('Medeaanvrager ontvangt loon uit de onderneming', 'nul.medeaanvragerLoondienst', !!nul.medeaanvragerLoondienst, { render: true })}
    </div>
    <div class="raster-3" style="margin-top:12px">
      ${veld('Bedrag borgstelling', 'nul.borgstelling.bedrag', nul.borgstelling?.bedrag, { type: 'getal', render: true })}
    </div>
    ${verlieslasten}
    ${box3Verdeling}
    <p class="dempen klein" style="margin-top:8px">Zakelijke kredieten leg je vast in de lijst "Zakelijke kredieten en lease".</p></div>`;
}

export function paneelAfwijkend(d, r) {
  const afw = d.afwijkend || {};
  const ph = r?.familie === 'ABN' ? (r?.inkomen?.perHoofdbedrijf || []).filter((h) => !h.nul) : [];
  const perHoofd = ph.length ? `<h3 style="margin-top:4px">Per hoofdbedrijf (zoals in de rekentool van de bank)</h3>
    ${ph.map((h) => {
    const o = (d.ondernemingen || []).find((x) => x.id === h.id) || {};
    const a = o.afwijkend || {};
    const b = `ond:${h.id}.afwijkend`;
    return `<div class="afw-hoofd"><div class="bzi-rij"><b>${esc(h.naam)}</b><span class="dempen klein">berekend ${esc(fmt.eur(h.berekend))} · Woonbeleid ${esc(fmt.eur(h.woonbeleidVoorAfslag))}${h.overwinstMee ? ` (incl. overwinst ${esc(fmt.eur(h.overwinstMee))})` : ''}</span></div>
      ${vink('Geen inkomen afgeven voor dit hoofdbedrijf', `ond:${h.id}.geenInkomen`, !!o.geenInkomen, { render: true })}
      ${o.geenInkomen ? '' : vink('Afwijkend inkomen voor dit hoofdbedrijf', `${b}.actief`, !!a.actief, { render: true })}
      ${a.actief && !o.geenInkomen ? `<div class="raster-3" style="margin-top:8px">${veld('Afwijkend inkomen', `${b}.bedrag`, a.bedrag, { type: 'getal', render: true })}</div>
        <div style="margin-top:8px">${tekstvak('Motivatie en rekenkundige onderbouwing', `${b}.motivatie`, a.motivatie, { rijen: 6 })}</div>` : ''}</div>`;
  }).join('')}
    <h3 style="margin-top:14px">Totaal (alle hoofdbedrijven samen)</h3>` : '';
  return `<div class="paneel"><h2>Afwijkend inkomen (expert judgement)</h2>
    ${perHoofd}
    ${vink(ph.length ? 'Ik wijk gemotiveerd af van het totale berekende inkomen' : 'Ik wijk gemotiveerd af van het berekende inkomen', 'afwijkend.actief', !!afw.actief, { render: true })}
    ${afw.actief ? `<div class="raster-3" style="margin-top:12px">${veld('Afwijkend inkomen', 'afwijkend.bedrag', afw.bedrag, { type: 'getal', render: true })}</div>
      <div class="raster-2" style="margin-top:12px">
        ${tekstvak('Motivatie voor de afwijking', 'afwijkend.motivatie', afw.motivatie, { rijen: 3 })}
        ${tekstvak('Vaststelling en volledig uitgeschreven rekenkundige onderbouwing', 'afwijkend.onderbouwing', afw.onderbouwing, { rijen: 4 })}
        ${tekstvak('Bestendigheid van het afwijkende inkomen', 'afwijkend.bestendigheid', afw.bestendigheid, { rijen: 3 })}
        ${tekstvak('Onderliggende documentatie', 'afwijkend.documentatie', afw.documentatie, { rijen: 2 })}
      </div>` : '<p class="dempen klein" style="margin-top:8px">Een afwijking is geen explain op inkomen; leg de motivatie herleidbaar vast.</p>'}
  </div>`;
}

/** Structuurvelden van een onderneming: onderdeel van (ouder), belang en gedeelde deelnemingen. */
export function structuurVelden(d, o, { render = true } = {}) {
  const b = `ond:${o.id}`;
  const andere = (d.ondernemingen || []).filter((x) => x.id !== o.id);
  const ouders = andere.map((x) => [x.id, x.naam || '(naamloos)']);
  const extra = o.extraParents || [];
  return `<div class="structuur">
    ${keuze('Onderdeel van', `${b}.parentId`, ouders, o.parentId || '', { leeg: 'Geen (hoofdbedrijf)', render })}
    ${o.rechtsvorm !== 'EZ' ? veld(soortOndernemer(o.rechtsvorm) === 'VPB' ? 'Belang (%)' : 'Winstaandeel (%)', `${b}.aandeelPct`, o.aandeelPct ?? 100, { type: 'pct', render }) : ''}
    ${o.parentId ? `<div class="veld"><span class="label">Ook deelneming van</span>
      ${extra.map((x, i) => `<div class="extra-ouder">${keuze(null, `${b}.extraParents.${i}.id`, ouders.filter(([id]) => id !== o.parentId), x.id || '', { leeg: 'Kies', render })}
        <input class="pct" inputmode="decimal" value="${isIngevuld(x.pct) ? esc(String(x.pct).replace('.', ',')) : ''}" data-bind="${b}.extraParents.${i}.pct" data-type="pct" data-render="1" aria-label="Belang (%)" placeholder="%">
        <input class="pct" inputmode="numeric" value="${isIngevuld(x.vanaf) ? esc(String(x.vanaf)) : ''}" data-bind="${b}.extraParents.${i}.vanaf" data-type="getal" data-render="1" aria-label="Belang vanaf jaar" placeholder="vanaf" title="Vanaf welk jaar bestaat dit belang? Leeg = altijd">
        <input class="pct" inputmode="numeric" value="${isIngevuld(x.tot) ? esc(String(x.tot)) : ''}" data-bind="${b}.extraParents.${i}.tot" data-type="getal" data-render="1" aria-label="Belang tot en met jaar" placeholder="t/m" title="Tot en met welk jaar? Leeg = nog steeds">
        <button type="button" class="knop link klein" data-actie="extra-ouder-weg" data-ond="${esc(o.id)}" data-index="${i}" title="Verwijderen">${icoon('prullenbak')}</button></div>`).join('')}
      <button type="button" class="knop link klein" data-actie="extra-ouder-toevoegen" data-ond="${esc(o.id)}">${icoon('plus')}Andere aandeelhouder binnen de structuur</button></div>` : ''}
  </div>`;
}

export function rechtsvormOpties() {
  return Object.fromEntries(Object.entries(RECHTSVORMEN).map(([k, v]) => [k, `${v.label} (${v.soort === 'IB' ? 'IB' : 'VPB/DGA'})`]));
}

export function heeftWaarde(x) {
  return isIngevuld(x) && num(x) !== 0;
}
