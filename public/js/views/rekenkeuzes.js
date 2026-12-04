import { getekendeDossierfase } from '../engine/beoordelingsrechten.js';
import { standaardLaatsteToetsjaar, uitkomstenPerRekenwijze } from '../engine/index.js';
import { KADERS } from '../engine/kaders.js';
import { box3Verzoek } from '../engine/box3.js';
import { REKENWIJZEN, effectieveRekenwijze, rekenwijzenVoor } from '../engine/rekenwijze.js';
import { esc, fmt } from '../util.js';
import { renderBronUitkomsten } from './broncontrole.js';
import { kerninvoerPad } from './kerninvoer.js';
import { heeftBedrag } from '../engine/financieel.js';
import { geldExact } from './uitkomst.js';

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
  const aan = sm.beschikbaar && (sm.toepassen === 'auto' ? sm.automatisch : sm.toepassen === 'ja');
  const keuzes = sm.beschikbaar
    ? [['auto', r.inkomensanalyse ? 'Automatisch per toetskader' : `Automatisch · ${sm.automatisch ? 'Ja' : 'Nee'}`], ['ja', 'Ja'], ['nee', 'Nee']]
    : [['nee', sm.start ? 'Nee' : 'Ondernemersduur onderbouwen']];
  const keuzeveld = kies('reken-starters', 'instellingen.startersmethode.toepassen', sm.beschikbaar ? sm.toepassen : 'nee', keuzes, { kenmerk: 'data-reken-starters', uit: gesloten || !sm.beschikbaar });
  const historie = d.ondernemershistorie || {};
  const uit = gesloten ? ' disabled' : '';
  const onderbouwing = `<details class="reken-historie"${historie.sinds || historie.onderbouwing ? ' open' : ''}>
    <summary>Ondernemershistorie onderbouwen</summary>
    <label class="veld"><span>Aanvrager onafgebroken ondernemer sinds</span><input type="date" max="${esc(r.datum)}" data-bind="ondernemershistorie.sinds" data-rekenkeuze data-reken-historie value="${esc(historie.sinds || '')}"${uit}></label>
    <label class="veld"><span>Onderbouwing uit dossierstukken</span><textarea rows="2" data-bind="ondernemershistorie.onderbouwing" data-render="1" data-rekenkeuze data-reken-historie${uit}>${esc(historie.onderbouwing || '')}</textarea></label>
  </details>`;
  const duur = sm.start ? `Aanvrager sinds ${fmt.datum(sm.start)} ondernemer (${Math.floor(sm.maanden)} maanden).` : '';
  const rijen = [['Startersmethode toepassen', `${keuzeveld}<small>${esc([duur, sm.reden].filter(Boolean).join(' '))}</small>${onderbouwing}`, 'reken-starters']];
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
  const verdeling = r.surplusWerkkapitaal;
  if (!verdeling?.toepasbaar && !r.inkomensanalyse) return esc(verdeling?.reden || 'Deze route kent geen balansversterking met surplus.');
  const ingesteld = d.instellingen?.surplusWerkkapitaal;
  const opties = [['auto', `Automatisch · ${verdeling?.automatisch ? 'Ja' : 'Nee'}`], ['true', 'Ja'], ['false', 'Nee']];
  const veld = kies('reken-surplus', 'instellingen.surplusWerkkapitaal', typeof ingesteld === 'boolean' ? String(ingesteld) : 'auto', opties, { kenmerk: 'data-reken-surplus', uit: gesloten });
  const toelichting = toonUitkomst && verdeling?.toegepast && !r.inkomensanalyse
    ? `${verdeling.overdrachten.length} overdrachten verwerkt. De balans van de gevende vennootschap blijft aan de normen voldoen.`
    : 'De automatische keuze volgt de ondernemersduur van de aanvrager en de zelfstandige dividendbevoegdheid bij een meerderheidsbelang.';
  return `${veld}<small>${esc(toelichting)}</small>`;
}

function box3Keuze(d, r, gesloten, kies, toonUitkomst) {
  const inzet = r.box3Inzet;
  if (!r.inkomensanalyse && inzet?.toepasbaar === false) return 'Niet van toepassing bij deze rekenroute.';
  const aan = d.instellingen?.box3Inzetten === true;
  const jaren = [...new Set([...r.T, ...(r.C ? [r.C] : [])])];
  const handmatig = (d.ondernemingen || []).some((o) => jaren.some((jaar) => box3Verzoek(o.jaren?.[jaar] || {}) !== null));
  const keuzes = [...(handmatig ? [['bestaand', 'Volgens ingevulde correcties']] : []), ['false', 'Nee'], ['true', 'Ja']];
  const volgensCorrecties = handmatig && d.instellingen?.box3Inzetten == null;
  const veld = kies('reken-box3', 'instellingen.box3Inzetten', volgensCorrecties ? 'bestaand' : String(aan), keuzes, { kenmerk: 'data-reken-box3', uit: gesloten });
  const rijen = jaren.map((jaar) => {
    const saldo = d.ib?.[jaar]?.box3;
    const bron = kerninvoerPad(d, 'ib', null, `ib.${jaar}.box3`);
    const perJaar = inzet?.perJaar?.[jaar];
    const maximum = d.instellingen?.box3Maximum?.[jaar];
    const toekomstig = `${jaar}-12-31` > r.datum;
    const grens = !toekomstig && heeftBedrag(saldo) ? Math.max(0, Number(saldo)) : 0;
    const veldMaximum = `<input type="number" step="0.01" min="0" max="${grens}" inputmode="decimal" aria-label="Maximum box 3 voor ${jaar}" data-bind="instellingen.box3Maximum.${jaar}" data-rekenkeuze data-reken-box3max value="${heeftBedrag(maximum) ? esc(Math.min(grens, Math.max(0, Number(maximum)))) : ''}" placeholder="IB-ruimte"${gesloten || !aan || !grens ? ' disabled' : ''}>`;
    const verdeling = (perJaar?.ondernemingen || []).filter((o) => o.ingezet > 0).map((o) => `<li>${esc(o.naam)} · ${esc(geldExact(o.ingezet))}</li>`).join('');
    return `<tr><th scope="row">${esc(jaar)}</th><td class="num"><a href="${esc(bron)}">${heeftBedrag(saldo) ? esc(geldExact(Number(saldo))) : 'Invullen'}</a>${toekomstig ? '<small>Peildatum nog niet bereikt</small>' : ''}</td>
      <td>${veldMaximum}</td>${toonUitkomst && !r.inkomensanalyse ? `<td class="num">${verdeling ? `<details><summary>${esc(geldExact(perJaar.ingezet))}</summary><ul>${verdeling}</ul></details>` : esc(geldExact(perJaar?.ingezet ?? 0))}</td>` : ''}</tr>`;
  }).join('');
  const basis = inzet?.grondslag === 'NHG' && !r.inkomensanalyse ? ' De bedragen hieronder horen bij de NHG-rekenbasis.' : '';
  const risico = r.soort === 'NUL' ? ' Het resterende privévermogen kan bij de afzonderlijke beoordeling van ondernemingsrisico meetellen.' : '';
  return `${veld}<small>Het vrije IB-vermogen is de bovengrens voor alle ondernemingen samen. Vul per jaar desgewenst een lager maximum in.${basis}${risico}</small>
    <details class="reken-historie"${aan || volgensCorrecties ? ' open' : ''}><summary>Box 3 per 31 december</summary><div class="scroll"><table class="tabel compact" aria-label="Box 3 per balansdatum">
    <thead><tr><th scope="col">Jaar</th><th scope="col" class="num">Vrij beschikbaar · IB</th><th scope="col">Maximum (€)</th>${toonUitkomst && !r.inkomensanalyse ? '<th scope="col" class="num">Ingezet</th>' : ''}</tr></thead><tbody>${rijen}</tbody></table></div></details>`;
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
    ['Box 3-vermogen inzetten voor balansversterking', box3Keuze(d, r, gesloten, kies, toonUitkomst), 'reken-box3'],
    ['Surplus werkkapitaal uit meerderheidsbelangen inzetten', surplusKeuze(d, r, gesloten, kies, toonUitkomst), 'reken-surplus'],
  ];
  return `<section class="reken-paneel reken-algemeen" aria-labelledby="reken-algemeen-titel"${r.inkomensanalyse ? ' data-inkomensanalyse' : ` data-beoordelingskader="${esc(r.kader)}"`}>
    <div class="reken-paneel-kop"><div><h2 id="reken-algemeen-titel">Algemene rekenkeuzes</h2><p class="reken-neutraal">${esc(r.inkomensanalyse ? 'Inkomensanalyse' : [r.kaderCfg.kort, r.kaderVersie].filter(Boolean).join(' · '))}</p></div></div>
    <div class="scroll"><table class="tabel reken-keuzetabel"><thead><tr><th scope="col">Rekeninstelling</th><th scope="col">Keuze</th></tr></thead><tbody>${regels.map(([label, veld, id]) => `<tr><th scope="row"${id ? ` id="${id}"` : ''}>${esc(label)}</th><td>${veld}</td></tr>`).join('')}</tbody></table></div>
    <div class="reken-keuze-acties"><button type="button" class="knop" data-actie="dossier-berekenen">Berekenen</button><span class="reken-neutraal" role="status" data-rekenstatus>${gesloten ? 'Dit dossier is vergrendeld. Je kunt de opgeslagen keuzes doorrekenen.' : toonUitkomst ? 'Uitkomst berekend met de getoonde keuzes.' : 'Bereken het inkomen en de ratio’s met deze keuzes.'}</span>
      <a class="reken-link" href="#/brongegevens/${encodeURIComponent(d.id)}">Ontbrekende brongegevens per toetskader</a></div>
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
