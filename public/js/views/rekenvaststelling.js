import { redenOpenInkomen } from '../engine/reken-invoer.js';
import { toelichtingRijen } from '../toelichting.js';
import { esc } from '../util.js';
import { geldExact, rekenbedragLabel } from './uitkomst.js';

const stap = (label, formule, bedrag) => ({ label, formule, uitkomst: geldExact(bedrag) });
const kop = (label) => ({ soort: 'groep', label });

function abnStappen(r) {
  const inkomen = r.inkomen;
  const groep = inkomen.abnBronVergelijking;
  const model = inkomen.abnVaststelling;
  const basis = [];
  const controles = [];
  if (Number.isFinite(model?.bedrag) && groep) {
    for (const [veld, label] of [['dga', 'Gezamenlijk DGA-loon'], ['netto', 'Winst inclusief meegeteld minderheidsdividend'],
      ['uitgekeerd', 'Uitgekeerd dividend'], ['nietUitgekeerd', 'Niet-uitgekeerde winst']]) {
      basis.push(stap(label, r.T.map(y => `${y} · ${geldExact(groep.perJaar[y]?.[veld]) || '—'}`).join(' / ')));
    }
    const laatste = r.T.at(-1);
    controles.push(stap('Winstplafond', 'Laagste van de gemiddelde winst en de winst in het laatste toetsjaar', groep.winstplafond));
    if (model.methode === 'verticaal') {
      controles.push(stap('Gemiddelde van de toetsjaren', 'Box 1 en begrensd box 2-inkomen in de gemiddelde kolom', groep.verticaalGemiddeld),
        stap(`Laatste toetsjaar · ${laatste}`, 'Box 1 en begrensd box 2-inkomen in de laatstejaarskolom', groep.verticaalLaatste),
        stap('Verticale vaststelling', `Laagste van ${geldExact(groep.verticaalGemiddeld)} en ${geldExact(groep.verticaalLaatste)}`, model.bedrag));
    } else {
      controles.push(stap('Gezamenlijk DGA-loon na toetsing', '', groep.dga), stap('Overige inkomsten', '', groep.overigeInkomsten),
        stap('Uitgekeerd dividend na begrenzing', 'Gemiddeld dividend, maximaal het laatste jaar en het winstplafond', groep.uitgekeerd),
        stap('Niet-uitgekeerde winst na begrenzing', 'Resterende ruimte volgens de gekozen overwinst- en balansinstellingen', groep.nietUitgekeerd));
    }
  } else {
    const gezamenlijk = inkomen.dgaGezamenlijk;
    for (const o of inkomen.perHoofdbedrijf || []) {
      if (o.nul) continue;
      const jaren = r.T.filter(y => o.perJaar[y]?.meegeteld);
      if (!(gezamenlijk?.inUitkomst && o.soort === 'VPB')) {
        basis.push(stap(o.naam, jaren.map(y => `${y} · ${geldExact(o.perJaar[y].inkomen)}`).join(' / '), o.bziInkomen));
        controles.push(stap(o.naam, [o.categorie, o.toetsFormule].filter(Boolean).join(' · '), o.toets));
      }
      if (o.box2) controles.push(stap(`Box 2 · ${o.naam}`, 'Dividend en/of overwinst volgens het Woonbeleid', o.box2));
    }
    if (gezamenlijk?.inUitkomst) {
      basis.push(stap('Gezamenlijk DGA-loon', r.T.map(y => `${y} · ${geldExact(gezamenlijk.perJaar[y]?.inkomen)}`).join(' / '), gezamenlijk.berekend));
      controles.push(stap('Gezamenlijk DGA-loon na toetsing', 'Eenmaal meegenomen voor alle betrokken vennootschappen', gezamenlijk.toetsinkomen));
    }
    if (inkomen.row) controles.push(stap('Resultaat uit overige werkzaamheden', 'Gemiddelde, maximaal het laatste kalenderjaar', inkomen.row));
  }
  return { basis, controles };
}

function afgifteAbn(r) {
  const inkomen = r.inkomen;
  const gezamenlijk = inkomen.dgaGezamenlijk?.inUitkomst ? inkomen.dgaGezamenlijk : null;
  const rijen = [];
  if (gezamenlijk) rijen.push(stap('Gezamenlijk DGA-loon vóór de toets', 'Eenmaal meegenomen voor de vennootschappen', Math.round(gezamenlijk.berekend)));
  for (const o of inkomen.perHoofdbedrijf || []) {
    if (gezamenlijk && o.soort === 'VPB') {
      rijen.push(stap(o.naam, 'Dividend volgens de rekentool. Het DGA-loon is hierboven opgenomen.', o.bziDividend));
    } else {
      const grondslagen = { berekend: `Rekentool: ${geldExact(o.bziInkomen)} + ${geldExact(o.bziDividend)}${o.factor > 0 && o.factor < 1 ? ' vóór startersafslag' : ''}`,
        afwijkend: ['Afwijkend inkomen voor deze onderneming', o.afwijkend?.motivatie].filter(Boolean).join(' · '),
        nul: '0-inkomen', geen: 'Geen inkomen afgeven', open: 'Grondslag open' };
      rijen.push(stap(o.naam, grondslagen[o.bron], o.bijdrage));
    }
  }
  if (inkomen.row) rijen.push(stap('Resultaat uit overige werkzaamheden', '', inkomen.row));
  if (inkomen.verrekening) rijen.push(stap('Ongedekt verlies niet-meegenomen ondernemingen', 'Verrekend op het af te geven inkomen', -inkomen.verrekening));
  return rijen;
}

function rekenstappen(r) {
  if (r.familie === 'ABN' && !r.beleid) return abnStappen(r);
  const secties = (r.trace?.secties || []).filter(s => s.groep === 'inkomen');
  const nhg = secties.filter(s => s.rekenbron === 'NHG');
  const eigen = secties.filter(s => !s.rekenbron);
  const rijen = (lijst, fase) => lijst.flatMap(s => toelichtingRijen({ ...s, rijen: s.rijen.filter(rij => rij.fase === fase) }));
  const perFase = (fase) => {
    const bron = rijen(nhg, fase);
    const kader = rijen(eigen, fase);
    if (!bron.length) return kader;
    return [kop('Onderliggende NHG-berekening'), ...bron, ...(kader.length ? [kop(r.kaderCfg.kort), ...kader] : [])];
  };
  return { basis: perFase('grondslag'), controles: perFase('controle') };
}

function stapHtml(x) {
  if (x.soort === 'groep') return `<tr class="reken-stapgroep"><th colspan="3">${esc(x.label)}</th></tr>`;
  const soort = x.eind ? 'reken-stap-eind' : x.stijl ? 'reken-stap-subtotaal' : '';
  const uitkomst = x.afgewezen ? `<del>${esc(x.uitkomst)}</del>` : esc(x.uitkomst || '');
  return `<tr${soort ? ` class="${soort}"` : ''}><th scope="row">${esc(x.label)}</th><td class="reken-stap-formule">${esc(x.formule || '')}</td><td class="num">${uitkomst}</td></tr>`;
}

function paneel(id, titel, rijen) {
  return `<section class="reken-paneel reken-vaststellingspaneel" aria-labelledby="${esc(id)}">
    <div class="reken-paneel-kop"><h2 id="${esc(id)}">${esc(titel)}</h2></div>
    <table class="tabel reken-tabel reken-dossierstappen" aria-labelledby="${esc(id)}"><thead><tr><th scope="col">Rekenstap</th><th scope="col">Berekening</th><th scope="col" class="num">Uitkomst</th></tr></thead>
    <tbody>${rijen.map(stapHtml).join('')}</tbody></table></section>`;
}

/** Eén herleidbare uitkomst voor het dossier, ook wanneer de bank box 1 en box 2 samen weegt. */
export function renderDossierVaststelling(d, r, prefix = 'reken') {
  if (r.inkomensanalyse || r.soort === 'NUL') return '';
  const u = r.rekenuitkomst;
  const bekend = Number.isFinite(u?.bedrag);
  const reden = bekend ? null : redenOpenInkomen(d, r);
  const { basis, controles } = bekend ? rekenstappen(r) : { basis: [], controles: [] };
  if (!basis.length) basis.push(stap(bekend ? 'Grondslag voor dit toetskader' : reden?.titel || 'Onvolledige grondslag',
    bekend ? u.toelichting || rekenbedragLabel(r) : reden?.tekst || 'Onderbouw de brongegevens over de toetsperiode.'));
  const model = r.inkomen?.abnVaststelling;
  const gemengd = r.kader === 'KNAB' && r.inkomen?.perOnderneming?.some(o => Object.values(o.dividendPerJaar || {}).some(v => v > 0));
  const titel = r.familie === 'ABN' ? (Number.isFinite(model?.bedrag) ? `Inkomensgrondslag van het ${model.methode === 'verticaal' ? 'verticale' : 'horizontale'} groepsmodel` : 'Inkomensgrondslag per hoofdbedrijf')
    : r.kader === 'OPT' ? 'Gemiddeld economisch inkomen in de toetsjaren'
    : gemengd ? 'Gemiddeld box 1-inkomen en meegewogen dividend in de toetsjaren'
    : r.beleid ? 'Inkomensgrondslag in de toetsjaren' : 'Gemiddeld box 1-inkomen in de toetsjaren van alle ondernemingen';
  if (bekend) {
    const afboeking = r.inkomen?.verrekening;
    if (afboeking > 0) controles.push(stap('Ongedekt verlies niet-meegenomen ondernemingen', 'Verrekend op dossierniveau', -afboeking));
    if (Number.isFinite(u.box1)) controles.push(stap('Box 1 na weging en plafonds', '', u.box1));
    if (Number.isFinite(u.box2) && (u.box2 !== 0 || r.ondernemingen?.some(a => a.soort === 'VPB'))) {
      controles.push(stap('Box 2 na weging en plafonds', 'Dividend en/of overwinst', u.box2));
    }
    const som = [u.box1, u.box2].every(Number.isFinite) ? `${geldExact(u.box1)} + ${geldExact(u.box2)}` : '';
    const vastgesteld = r.bron === 'berekend' && r.status !== 'niet_akkoord' && r.vastgesteld === u.bedrag;
    controles.push({ ...stap(vastgesteld ? 'Vastgesteld inkomen' : 'Berekend toetsinkomen', [som, rekenbedragLabel(r)].filter(Boolean).join(' · '), u.bedrag),
      eind: true, afgewezen: r.status === 'niet_akkoord' });
    if (u.verdeling) controles.push(stap('Verdeling over de boxen', u.verdeling));
  } else {
    controles.push({ ...stap('Toetsinkomen', reden?.titel || 'Onvoldoende brongegevens'), uitkomst: 'Open', eind: true });
  }
  if (Number.isFinite(r.beleid?.bewijs?.bedrag)) {
    const bewijs = r.beleid.bewijs;
    controles.push(stap('Bedrag op de inkomensverklaring', [bewijs.opsteller, bewijs.datum].filter(Boolean).join(' · '), bewijs.bedrag));
  }
  if (Number.isFinite(r.vastgesteld) && (r.bron === 'afwijkend' || r.bron === 'verklaring' && r.vastgesteld !== r.beleid?.bewijs?.bedrag
    || bekend && r.bron === 'berekend' && r.vastgesteld !== u.bedrag)) {
    const label = r.bron === 'afwijkend' ? 'Afwijkend vastgesteld inkomen' : r.bron === 'verklaring' ? 'Verklaring na toetsing' : 'Vastgesteld inkomen';
    const verklaring = r.bron === 'verklaring';
    const dossierbesluit = r.bron === 'afwijkend' && d.afwijkend?.actief;
    let formule = verklaring ? 'Bedrag na toetsing van de afzonderlijke verklaring' : '';
    if (dossierbesluit) formule = d.afwijkend.motivatie || 'Afwijkend inkomensbesluit voor het dossier';
    else if (!verklaring && r.familie === 'ABN') {
      const afgifte = afgifteAbn(r);
      controles.push(kop('Grondslag voor afgifte'), ...afgifte);
      formule = afgifte.map(x => x.uitkomst).filter(Boolean).join(' + ');
    }
    controles.push(stap(label, formule, r.vastgesteld));
  }
  return paneel(`${prefix}-grondslag-titel`, titel, basis) + paneel(`${prefix}-controles-titel`, 'Van gemiddeld inkomen naar toetsinkomen', controles);
}
