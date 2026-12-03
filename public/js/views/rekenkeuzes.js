import { getekendeDossierfase } from '../engine/beoordelingsrechten.js';
import { standaardLaatsteToetsjaar, uitkomstenPerRekenwijze } from '../engine/index.js';
import { KADERS } from '../engine/kaders.js';
import { REKENWIJZEN, effectieveRekenwijze, rekenwijzenVoor } from '../engine/rekenwijze.js';
import { esc, fmt } from '../util.js';
import { renderBronUitkomsten } from './broncontrole.js';

function opties(waarden, huidig) {
  return waarden.map(([waarde, label]) => `<option value="${esc(waarde)}"${waarde === huidig ? ' selected' : ''}>${esc(label)}</option>`).join('');
}

/** Keuze en uitkomst per rekenwijze (1-1-1, 1-2-3, 1-3-4); niet aangeboden rekenwijzen blijven grijs. */
function rekenwijzeKeuze(d, r, gesloten, kies) {
  if (r.inkomensanalyse) return 'Per toetskader; zie de kolommen 1-1-1, 1-2-3 en 1-3-4 bij de uitkomsten';
  if (r.soort === 'NUL') return 'Niet van toepassing bij een 0-verklaring';
  const maanden = r.inkomen?.knabMaanden;
  const { aangeboden, historisch = [], toelichting } = rekenwijzenVoor(r.kader, maanden);
  const toegepast = effectieveRekenwijze(r.kader, d.instellingen, d.beleidsinvoer, r.kaderCfg, maanden);
  const opties = aangeboden.map((id) => [id, `${REKENWIJZEN[id].label} · ${REKENWIJZEN[id].omschrijving.toLowerCase()}`]);
  for (const id of historisch) opties.push([id, `${REKENWIJZEN[id].label} · historisch concept 2024`]);
  if (toegepast === 'eigen') opties.push(['eigen', `${(r.kaderCfg.methode123?.gewichten || []).join('-')} · eigen weging (parameters)`]);
  const veld = opties.length > 1
    ? kies('reken-rekenwijze', 'instellingen.rekenwijze', toegepast, opties, { kenmerk: 'data-reken-rekenwijze', uit: gesloten })
    : `<span>${esc(opties[0]?.[1] || '1-1-1')}</span>`;
  return `${veld}<small>${esc(toelichting)}</small>`;
}

function uitkomstPerRekenwijze(d, r) {
  const per = uitkomstenPerRekenwijze(d, r);
  const cellen = per.rijen.map((x) => {
    const toon = x.aangeboden || x.toegepast;
    const toegepast = x.toegepast && Number.isFinite(x.bedrag);
    const bijschrift = toegepast ? (x.historisch ? 'Historisch concept 2024' : 'Toegepast') : '';
    return `<td class="num${toon ? '' : ' reken-nvt'}${toegepast ? ' reken-toegepast' : ''}">${esc(toon && Number.isFinite(x.bedrag) ? fmt.eur(x.bedrag) : '—')}${bijschrift ? `<small>${bijschrift}</small>` : ''}</td>`;
  }).join('');
  return `<div class="scroll"><table class="tabel reken-tabel reken-rekenwijzetabel" aria-label="Uitkomst per rekenwijze"><thead><tr>${per.rijen.map((x) => `<th scope="col" class="num">${esc(x.label)}</th>`).join('')}</tr></thead>
    <tbody><tr>${cellen}</tr></tbody></table></div>`;
}

/** Berekeningsdatum: bepaalt de toetsjaren en de cijfers en stukken die op die datum vereist zijn. */
function datumKeuze(d, r, gesloten) {
  const teksten = [...(r.vereisten?.teksten || [])];
  const vast = Number(d.instellingen?.laatsteToetsjaar);
  const kader = r.kaderCfg?.beleid && r.kaderCfg?.nhg ? KADERS.NHG : r.kaderCfg;
  if (vast && kader && vast !== standaardLaatsteToetsjaar(kader, r.datum)) teksten.push(`De toetsjaren staan met de hand vast op ${vast - 2} t/m ${vast}.`);
  return `<input type="date" aria-labelledby="reken-datum" data-bind="berekeningsdatum" data-rekenkeuze data-reken-datum value="${esc(d.berekeningsdatum || r.datum || '')}"${gesloten ? ' disabled' : ''}>${teksten.length ? `<small>${teksten.map(esc).join(' ')}</small>` : ''}`;
}

/** Startersmethode: Ja of Nee, en bij Ja de periode waarover het inkomen wordt bepaald. */
function startersRijen(d, r, gesloten, kies, toonUitkomst) {
  if (r.soort === 'NUL') return [['Startersmethode toepassen', 'Niet van toepassing bij een 0-verklaring', 'reken-starters']];
  const sm = r.rekenkeuzes?.startersmethode;
  if (!sm) return [];
  const aan = sm.toepassen === 'auto' ? sm.automatisch : sm.toepassen === 'ja';
  const maanden = Math.floor(sm.maanden);
  const duur = sm.start ? `de onderneming bestaat ${maanden} maanden` : 'de startdatum is niet ingevuld';
  const uitleg = sm.toepassen !== 'auto' ? 'Gekozen door de acceptant; motiveer de keuze bij Fiattering.'
    : sm.automatisch ? `Automatisch: ${duur}.`
      : r.inkomensanalyse ? 'Per toetskader; kies Ja om de methode voor alle toetskaders toe te passen.'
        : sm.maanden < 36 ? `Automatisch niet: ${r.kaderCfg.kort} kent geen aparte startersroute.` : `Automatisch niet: ${duur}.`;
  const rijen = [['Startersmethode toepassen', `${kies('reken-starters', 'instellingen.startersmethode.toepassen', aan ? 'ja' : 'nee', [['ja', 'Ja'], ['nee', 'Nee']], { kenmerk: 'data-reken-starters', uit: gesloten })}<small>${esc(uitleg)}</small>`, 'reken-starters']];
  if (!aan) return rijen;
  const opties = sm.opties.map((o) => {
    const jaren = o.jaren.length ? `${o.jaren.join(o.jaren.length > 2 ? ', ' : ' en ')}${o.metLopend ? ' en het lopende jaar' : ''}` : '';
    const factor = !r.inkomensanalyse && Number.isFinite(o.factor) ? ` · ${Math.round(o.factor * 100)}%` : '';
    return `<option value="${esc(o.id)}"${o.id === sm.periode ? ' selected' : ''}${o.beschikbaar ? '' : ` disabled title="${esc(o.reden)}"`}>${esc(`${o.label}${jaren ? ` (${jaren})` : ''}${factor}`)}</option>`;
  }).join('');
  const formule = toonUitkomst && sm.uitkomst
    ? `<small data-reken-keuze-uitkomst>${esc(sm.uitkomst.formule)}</small>`
    : `<small>${r.inkomensanalyse ? 'Het percentage volgt per geldverstrekker. ' : ''}Inkomen = [(inkomen over de periode) / aantal maanden × 12] × factor.</small>`;
  rijen.push(['Periode startersmethode', `<select aria-labelledby="reken-starters-periode" data-bind="instellingen.startersmethode.periode" data-rekenkeuze data-reken-starters-periode${gesloten ? ' disabled' : ''}>${opties}</select>${formule}`, 'reken-starters-periode']);
  return rijen;
}

function surplusKeuze(d, r, gesloten, kies, toonUitkomst) {
  const kader = r.kaderCfg;
  const toepasbaar = r.inkomensanalyse || kader.correctieModel === 'NHG' || !!kader.beleid;
  if (!toepasbaar) return 'Niet van toepassing: ABN AMRO toetst de groep in het eigen groepsmodel';
  const aan = d.instellingen?.surplusWerkkapitaal === true;
  const verdeling = r.surplusWerkkapitaal;
  const uitleg = toonUitkomst && aan && !r.inkomensanalyse
    ? verdeling?.toegepast ? `${verdeling.overdrachten.length} ${verdeling.overdrachten.length === 1 ? 'inzet' : 'inzetten'} verwerkt als balanscorrectie (zie Meldingen bij Fiattering)`
      : kader.beleid ? 'Toegepast in de NHG-rekenbasis van deze geldverstrekker' : verdeling?.reden || ''
    : 'Van dochter naar moeder naar rato van het belang, van moeder naar dochter 100%; de gevende vennootschap blijft aan de normen voldoen.';
  return `${kies('reken-surplus', 'instellingen.surplusWerkkapitaal', String(aan), [['false', 'Nee'], ['true', 'Ja']], { kenmerk: 'data-reken-surplus', uit: gesloten })}<small${toonUitkomst ? ' data-reken-keuze-uitkomst' : ''}>${esc(uitleg)}</small>`;
}

export function renderRekenkeuzes(d, r, toonUitkomst) {
  const inst = d.instellingen || {};
  const keuze = r.rekenkeuzes || {};
  const controleAan = inst.controlejaar !== false;
  const heeftVervanging = keuze.vervanging?.beschikbaar === true;
  const vervangPad = r.kader === 'VENN' ? 'beleidsinvoer.VENN.tussentijdsVervangen' : 'instellingen.vervangOudsteJaar';
  const vervang = r.kader === 'VENN' ? d.beleidsinvoer?.VENN?.tussentijdsVervangen === true : inst.vervangOudsteJaar === true;
  const methode = ['horizontaal', 'verticaal'].includes(inst.abnVaststelling) ? inst.abnVaststelling : d.abnGroep ? 'horizontaal' : 'standaard';
  const heeftMethode = r.soort === 'IKV' && r.kader === 'ABN';
  const gesloten = getekendeDossierfase(d);
  const jaNee = [['true', 'Ja'], ['false', 'Nee']];
  const kies = (id, pad, waarde, waarden, { kenmerk = '', uit = false } = {}) => `<select aria-labelledby="${id}" data-bind="${pad}" data-rekenkeuze${kenmerk ? ` ${kenmerk}` : ''}${uit ? ' disabled' : ''}>${opties(waarden, waarde)}</select>`;
  const controleToelichting = toonUitkomst && controleAan
    ? `<small data-reken-keuze-uitkomst>${r.C ? esc(r.C) : 'Geen bruikbare cijfers voor het controlejaar'}</small>` : '';
  const vervangToelichting = toonUitkomst && keuze.vervanging?.reden
    ? `<small data-reken-keuze-uitkomst>${esc(keuze.vervanging.reden)}</small>` : '';
  const regels = [
    ['Berekeningsdatum', datumKeuze(d, r, gesloten), 'reken-datum'],
    ['Toetsjaren', esc(r.T.join(' · '))],
    ['Controlejaar', `${kies('reken-controlejaar', 'instellingen.controlejaar', String(controleAan), [['true', 'Aan'], ['false', 'Uit']], { kenmerk: 'data-reken-controlejaar', uit: gesloten })}${controleToelichting}`, 'reken-controlejaar'],
    ['Oudste toetsjaar vervangen', r.inkomensanalyse ? 'In te stellen bij de toepasselijke toetskaders' : heeftVervanging ? `${kies('reken-vervanging', vervangPad, String(vervang), jaNee, { kenmerk: 'data-reken-vervanging', uit: gesloten || !controleAan })}${vervangToelichting}` : 'Niet van toepassing', 'reken-vervanging'],
    ['Vaststellingsmethode', r.inkomensanalyse ? 'Per toetskader' : heeftMethode ? kies('reken-methode', 'instellingen.abnVaststelling', methode, [...(!d.abnGroep ? [['standaard', 'Standaard volgens Woonbeleid']] : []), ['horizontaal', 'Horizontaal'], ['verticaal', 'Verticaal']], { uit: gesloten }) : 'Volgens het gekozen toetskader', 'reken-methode'],
    ['Rekenwijze (weging toetsjaren)', rekenwijzeKeuze(d, r, gesloten, kies), 'reken-rekenwijze'],
    ...(toonUitkomst && !r.inkomensanalyse && r.soort !== 'NUL' ? [['Uitkomst per rekenwijze', uitkomstPerRekenwijze(d, r)]] : []),
    ...startersRijen(d, r, gesloten, kies, toonUitkomst),
    ['Surplus werkkapitaal uit meerderheidsbelangen inzetten', surplusKeuze(d, r, gesloten, kies, toonUitkomst), 'reken-surplus'],
  ];
  return `<section class="reken-paneel reken-algemeen" aria-labelledby="reken-algemeen-titel"${r.inkomensanalyse ? ' data-inkomensanalyse' : ` data-beoordelingskader="${esc(r.kader)}"`}>
    <div class="reken-paneel-kop"><div><h2 id="reken-algemeen-titel">Algemene rekenkeuzes</h2><p class="reken-neutraal">${esc(r.inkomensanalyse ? 'Inkomensanalyse' : [r.kaderCfg.kort, r.kaderVersie].filter(Boolean).join(' · '))}</p></div></div>
    <div class="scroll"><table class="tabel reken-keuzetabel"><thead><tr><th scope="col">Rekeninstelling</th><th scope="col">Keuze</th></tr></thead><tbody>${regels.map(([label, veld, id]) => `<tr><th scope="row"${id ? ` id="${id}"` : ''}>${esc(label)}</th><td>${veld}</td></tr>`).join('')}</tbody></table></div>
    <div class="reken-keuze-acties"><button type="button" class="knop" data-actie="dossier-berekenen">Berekenen</button><span class="reken-neutraal" role="status" data-rekenstatus>${gesloten ? 'Dit dossier is vergrendeld. Je kunt de opgeslagen keuzes doorrekenen.' : toonUitkomst ? 'Uitkomst berekend met de getoonde keuzes.' : 'Bereken het inkomen en de ratio’s met deze keuzes.'}</span></div>
  </section>`;
}

export function renderRekenBronvergelijking(d, r) {
  const vergelijking = r.inkomen?.abnBronVergelijking;
  const model = r.inkomen?.abnVaststelling;
  const uitkomsten = Array.isArray(d.broncontrole?.uitkomsten) ? d.broncontrole.uitkomsten : [];
  if (r.inkomensanalyse || r.kader !== 'ABN' || (!vergelijking && !model && !uitkomsten.length)) return '';
  const modellen = [['horizontaal', 'Horizontaal'], ['verticaal', 'Verticaal']];
  const geld = (bedrag) => Number.isFinite(bedrag) ? fmt.eur(bedrag, 2) : '—';
  const cijfers = modellen.map(([id, label]) => {
    const bedrag = vergelijking?.[id] ?? model?.[id];
    const getal = Number.isFinite(bedrag) ? fmt.eur(bedrag, 2) : 'Onvoldoende grondslag';
    return `<tr${model?.methode === id ? ' class="totaal"' : ''}><th scope="row">${label}${model?.methode === id ? ' <small>Gekozen methode</small>' : ''}</th><td class="num">${esc(getal)}</td></tr>`;
  }).join('');
  const jaarposten = [
    ['Gezamenlijk DGA-loon', 'dga'], ['Winst na correcties', 'winst'], ['Ontvangen minderheidsdividend', 'minderheidsdividend'],
    ['Uitgekeerd dividend', 'uitgekeerd'], ['Niet-uitgekeerde winst', 'nietUitgekeerd'], ['Uitkeringsruimte', 'uitkeringsruimte'],
  ];
  const jaarTabel = vergelijking?.perJaar && !vergelijking.open?.length
    ? `<details class="stappen reken-uitklap"><summary>Jaarbedragen uit het groepsmodel</summary><div class="reken-uitklap-inhoud scroll"><table class="tabel reken-tabel reken-toetsingstabel"><thead><tr><th scope="col">Post</th>${r.T.map((jaar) => `<th scope="col" class="num">${jaar}</th>`).join('')}</tr></thead><tbody>${jaarposten.map(([label, veld]) => `<tr><th scope="row">${label}</th>${r.T.map((jaar) => `<td class="num">${esc(geld(vergelijking.perJaar[jaar]?.[veld]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>` : '';
  return `<section class="reken-paneel" aria-labelledby="reken-bronnen-titel">
    <h2 id="reken-bronnen-titel">Uitkomst vergeleken met bronbestanden</h2>
    ${vergelijking || model ? `<div class="scroll"><table class="tabel reken-tabel reken-bronnentabel"><thead><tr><th scope="col">Methode</th><th scope="col" class="num">Herberekend per jaar</th></tr></thead><tbody>${cijfers}</tbody></table></div>` : ''}
    ${jaarTabel}
    ${uitkomsten.length ? `<details class="stappen reken-uitklap"><summary>Bedragen uit het rapport en Excel</summary><div class="reken-uitklap-inhoud">${renderBronUitkomsten(uitkomsten)}</div></details>` : ''}
  </section>`;
}
