import { VENN_ING } from './policy-venn-ing.js';
import { RABO_NIBC } from './policy-rabo-nibc.js';
import { EXTRA_PROFIELEN } from './policy-extra.js';
import { addMonthsISO, geldigTot } from './periods.js';
import { heeftBedrag, inkomensbronnen, nhgInkomenBeschikbaar } from './financieel.js';
import { fmt, isIngevuld, num, rond, rond2 } from '../util.js';
import { beleidsinvoerMetRekenwijze } from './rekenwijze.js';
import { begrensBoxen } from './toetsinkomen.js';

export const BELEIDSPROFIELEN = [...VENN_ING, ...RABO_NIBC, ...EXTRA_PROFIELEN];
export const BELEID_PER_ID = Object.fromEntries(BELEIDSPROFIELEN.map((p) => [p.id, p]));
export const METHODE_LABEL = {
  eigen: 'Eigen rekenregels',
  nhg: 'NHG als rekenbasis',
  extern: 'Inkomensverklaring of bankbeoordeling',
};

const tekst = (v) => typeof v === 'string' ? v.trim() : '';
function geldigeDatum(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

function ontbrekendeNhgBronnen(nhg) {
  if (!nhg?.T || !nhg.ondernemingen) return [];
  const groep = nhg.inkomen?.groepsloon;
  const bronnen = inkomensbronnen(nhg.T, nhg.ondernemingen, groep);
  return [...(groep?.bronpunten || []).filter((p) => nhg.T.includes(p.jaar)), ...bronnen.ontbreekt];
}

/** Bereken de route van de geldverstrekker; een bankverklaring is een bron, geen ZIB-berekening. */
export function toetsBeleidsprofiel(profiel, dossier, analyses, ctx, nhg) {
  // De rekenwijze bij de algemene rekenkeuzes (bijv. 1-2-3 bij NIBC of bunq) stuurt de route van het profiel.
  const invoer = beleidsinvoerMetRekenwijze(profiel.id, { ...dossier.beleidsinvoer?.[profiel.id], nhg: ctx.kader.nhg === true }, dossier.instellingen);
  const grondslag = profiel.bereken?.({ dossier, analyses, ctx, nhg, invoer }) || {};
  if (dossier.soort === 'NUL') {
    return {
      methode: 'extern', bedrag: null, indicatie: null, bewijs: null, versie: grondslag.versie || profiel.versie,
      bronUrl: grondslag.bronUrl || profiel.bronUrl, perJaar: {},
      stappen: Number.isFinite(grondslag.bedrag) && grondslag.bedrag === 0 ? grondslag.stappen || [] : [],
      checks: [...(grondslag.bedrag === 0 ? grondslag.checks || [] : []), { status: 'attentie', tekst: 'Controleer het ondernemingsrisico en leg de voorgeschreven nul- of beoordelingsverklaring vast.' }],
      documenten: grondslag.documenten ?? (typeof profiel.documenten === 'function' ? profiel.documenten({ ctx, dossier, invoer }) : undefined),
    };
  }
  const extern = grondslag.extern ?? profiel.methode === 'extern';
  const checks = [...(grondslag.checks || [])];
  const stappen = [...(grondslag.stappen || [])];
  const meld = (status, tekst) => checks.push({ status, tekst });
  let bedrag = Number.isFinite(grondslag.bedrag) ? rond(Math.max(0, grondslag.bedrag)) : null;
  const toegevoegd = dossier.ondernemingen || [];
  const actief = analyses.filter((a) => a.meenemen !== false && !a.geconsolideerd && !a.isDeelneming
    && toegevoegd.find((o) => o.id === a.id)?.actief !== false);
  if (profiel.minMaanden && actief.length) {
    if (!ctx.persoonlijkeDuur?.start) meld('attentie', 'Vul de persoonlijke startdatum in om de minimale ondernemersduur te toetsen.');
    else if (ctx.persoonlijkeDuur.maanden < profiel.minMaanden) meld('niet_akkoord', `Deze route vereist minimaal ${profiel.minMaanden} maanden ondernemerschap van de aanvrager.`);
  }
  if (profiel.basis === 'NHG' && profiel.methode === 'nhg' && grondslag.bedrag === undefined && !extern) {
    bedrag = nhgInkomenBeschikbaar(nhg) && nhg.status !== 'niet_akkoord' && !['geen', 'open'].includes(nhg.bron) ? nhg.toetsinkomen : null;
    stappen.push({ fase: 'grondslag', label: 'Uitkomst NHG-rekenbasis', formule: 'NHG IKV; zie de rekenstappen van het NHG-dossier', waarde: bedrag });
    if (nhg?.status !== 'akkoord') meld(nhg?.status === 'niet_akkoord' ? 'niet_akkoord' : 'attentie', 'De NHG-berekening heeft open of afgewezen voorwaarden. Controleer de onderbouwing.');
  }
  let bewijs = null;
  let indicatie = bedrag;
  const maximum = Number.isFinite(grondslag.maximumOndernemersinkomen) ? Math.max(0, grondslag.maximumOndernemersinkomen) : null;
  // Alleen routes waarvoor de bank de berekening aan de expert laat, kunnen een
  // afzonderlijk gelabelde ZIB-vergelijking gebruiken. Een ontbrekend loon of
  // onbekende periode in een concrete bankformule vraagt om die broninvoer.
  const nhgBedrag = nhg && 'berekendToetsinkomen' in nhg ? nhg.berekendToetsinkomen : nhg?.toetsinkomen;
  const referentie = indicatie === null && !Number.isFinite(grondslag.berekendToetsinkomen)
    && grondslag.vergelijkOpNhg === true && !grondslag.geenReferentie && Number.isFinite(nhgBedrag) && nhgInkomenBeschikbaar(nhg);
  if (referentie) {
    indicatie = Math.max(0, nhgBedrag);
    stappen.push({ fase: 'grondslag', label: 'InCoyle-vergelijkingsindicatie op NHG-grondslag', formule: 'Berekening op dezelfde broninvoer. De geldverstrekker beoordeelt deze situatie afzonderlijk.', waarde: indicatie });
  }
  if (maximum !== null && indicatie !== null && indicatie > maximum) {
    indicatie = maximum;
    if (bedrag !== null) bedrag = Math.min(bedrag, maximum);
    stappen.push({ fase: 'controle', label: 'Begrenzing volgens de geldverstrekker', formule: `Maximaal ${fmt.eur(maximum)}`, waarde: indicatie });
  }
  const geldigheid = grondslag.ikvGeldigheid ?? profiel.ikvGeldigheid ?? (invoer.nhg ? 6 : null);
  const bewijsOpstellerFout = grondslag.bewijsOpstellerFout || '';
  const afwijzing = checks.find((c) => c.status === 'niet_akkoord');
  const bewijsVoorwaardeFout = grondslag.bewijsVoorwaardeFout || (afwijzing && `Deze aanvraag valt buiten de bewijsroute. ${afwijzing.tekst}`) || '';
  const heeftIkvInvoer = ['ikvBedrag', 'ikvDatum', 'ikvOpsteller', 'ikvGeldigTot'].some((key) => isIngevuld(invoer[key]));
  let bewijsDatumFout = null;
  if (extern || (profiel.ikvOptioneel && heeftIkvInvoer)) {
    if (extern) bedrag = null;
    const datum = tekst(invoer.ikvDatum);
    const opsteller = tekst(invoer.ikvOpsteller);
    const offerte = tekst(dossier.datumBindendAanbod || grondslag.datumBindendAanbod);
    const peildatum = offerte || ctx.datum;
    const opBewijs = tekst(invoer.ikvGeldigTot);
    const afgifteGeldig = geldigeDatum(datum);
    // Een maximale ouderdom omvat de zesmaandsdag zelf. Bij een termijn die
    // op de dag van afgifte begint, telt die dag als eerste geldigheidsdag.
    const beleidsgrens = profiel.ikvVanafDagtekening ? geldigTot : addMonthsISO;
    const eindeBeleid = geldigheid && afgifteGeldig ? beleidsgrens(datum, geldigheid) : '';
    const einde = [opBewijs, eindeBeleid].filter(Boolean).sort()[0];
    if (offerte && (!geldigeDatum(offerte) || (afgifteGeldig && offerte < datum))) {
      bewijsDatumFout = { veld: 'datumBindendAanbod', tekst: 'De datum bindend aanbod moet geldig zijn en op of na de afgifte van de verklaring liggen.' };
    } else if (opBewijs && (!geldigeDatum(opBewijs) || (afgifteGeldig && opBewijs < datum))) {
      bewijsDatumFout = { veld: 'ikvGeldigTot', tekst: 'De laatste geldigheidsdag op het bewijsstuk moet op of na de afgiftedatum liggen.' };
    } else if (afgifteGeldig && einde && peildatum > einde) {
      const gedrukteGrens = opBewijs === einde;
      const reden = gedrukteGrens ? 'volgens het bewijsstuk verlopen' : 'ouder dan toegestaan volgens het toetskader';
      bewijsDatumFout = { veld: gedrukteGrens ? 'ikvGeldigTot' : 'ikvDatum',
        tekst: `De inkomensverklaring is ${reden} op de ${offerte ? 'datum bindend aanbod' : 'berekeningsdatum'}. De laatste geldige dag is ${fmt.datum(einde)}.` };
    }
    const bedragIngevoerd = heeftBedrag(invoer.ikvBedrag) && num(invoer.ikvBedrag) >= 0;
    if (!bedragIngevoerd || !opsteller || !afgifteGeldig) {
      meld('attentie', 'Registreer bedrag, datum en opsteller van de vereiste inkomensverklaring of bankbeoordeling.');
    } else if (datum > ctx.datum) {
      meld('attentie', 'De datum van het bewijsstuk ligt na de berekeningsdatum.');
    } else if (bewijsOpstellerFout || bewijsVoorwaardeFout) {
      meld('attentie', bewijsOpstellerFout || bewijsVoorwaardeFout);
      stappen.push({ label: 'Ingevoerde inkomensverklaring buiten de bewijsroute',
        formule: `${opsteller} · ${fmt.datum(datum)} · ${bewijsOpstellerFout || bewijsVoorwaardeFout}`, waarde: rond2(num(invoer.ikvBedrag)) });
    } else if (bewijsDatumFout) {
      meld('attentie', bewijsDatumFout.tekst);
    } else {
      bewijs = { datum, opsteller, bedrag: rond2(num(invoer.ikvBedrag)),
        peildatum, peildatumBron: offerte ? 'Bindend aanbod' : 'Berekeningsdatum', ...(einde ? { geldigTot: einde } : {}) };
      const factor = grondslag.externFactor ?? 1;
      bedrag = rond2(bewijs.bedrag * factor);
      stappen.push({ label: 'Geregistreerde inkomensverklaring of bankuitkomst', formule: `${opsteller} · ${fmt.datum(datum)}`, waarde: bewijs.bedrag });
      if (factor !== 1) stappen.push({ label: 'Mee te nemen deel volgens toetskader', formule: `${fmt.eur(bewijs.bedrag)} × ${fmt.pct(factor)}`, waarde: bedrag });
      if (maximum !== null && bedrag > maximum) {
        bedrag = maximum;
        stappen.push({ label: 'Begrenzing van het bewijsbedrag', formule: `Maximaal ${fmt.eur(maximum)} volgens het toetskader`, waarde: bedrag });
      }
      meld('info', 'Controleer of de geldverstrekker de opsteller, verklaring en geldigheid voor deze aanvraag accepteert.');
    }
    if (extern && indicatie !== null && !referentie) stappen.push({ label: 'Eigen rekenindicatie', formule: 'Ter vergelijking met de voorgeschreven verklaring of eigen beoordeling.', waarde: indicatie });
  }
  if (bedrag === null && !checks.some((c) => c.status === 'attentie' || c.status === 'niet_akkoord')) {
    meld('attentie', 'Voor deze situatie is nog geen toetsinkomen onderbouwd.');
  }
  const alleenIB = actief.length > 0 && actief.every((a) => a.soort === 'IB');
  const berekendeBasis = indicatie ?? grondslag.berekendToetsinkomen;
  const berekendToetsinkomen = Number.isFinite(berekendeBasis) ? Math.min(berekendeBasis, maximum ?? Infinity) : null;
  if (berekendToetsinkomen === null) {
    if (toegevoegd.length && toegevoegd.every((o) => o.meenemen === false || o.nulInkomen)) {
      checks.unshift({ status: 'info', routeBeperking: true, tekst: 'Alle ondernemingen zijn uitgesloten van het ondernemersinkomen in dit dossier.' });
    } else if (grondslag.vergelijkOpNhg || grondslag.balansgrondslag === 'NHG' || grondslag.methode === 'nhg') {
      const bronpunten = ontbrekendeNhgBronnen(nhg);
      if (bronpunten.length) checks.push({ status: 'attentie', rekeninvoer: true, bronpunt: bronpunten[0].key, tekst: bronpunten[0].tekst, bronpunten });
    }
  }
  if (Number.isFinite(berekendToetsinkomen) && berekendeBasis > berekendToetsinkomen) {
    stappen.push({ fase: 'controle', label: 'Begrenzing volgens de geldverstrekker', formule: `Maximaal ${fmt.eur(maximum)}`, waarde: berekendToetsinkomen });
  }
  const nhgBedragen = referentie || grondslag.balansgrondslag === 'NHG' || grondslag.methode === 'nhg';
  const basis = nhg?.rekenuitkomst ?? nhg?.inkomen;
  const bronBox1 = grondslag.box1 ?? (nhgBedragen ? basis?.box1 : alleenIB ? berekendToetsinkomen : null);
  const bronBox2 = grondslag.box2 ?? (nhgBedragen ? basis?.box2 : alleenIB ? 0 : null);
  const boxen = begrensBoxen(berekendToetsinkomen, bronBox1, bronBox2);
  if (boxen.verdeling) stappen.push({ fase: 'controle', label: 'Verdeling van het eindbedrag over de boxen', formule: boxen.verdeling, waarde: berekendToetsinkomen });
  let box2Posten = referentie ? [] : grondslag.box2Posten || [];
  if (Number.isFinite(boxen.box2) && bronBox2 > 0 && boxen.box2 < bronBox2 && box2Posten.length
    && Math.abs(box2Posten.reduce((s, p) => s + p.bedrag, 0) - bronBox2) < 0.01) {
    let cumulatief = 0;
    let verdeeld = 0;
    box2Posten = box2Posten.map((p) => {
      cumulatief += p.bedrag;
      const begrensd = rond2(cumulatief * boxen.box2 / bronBox2);
      const post = { ...p, voorBegrenzing: p.bedrag, bedrag: rond2(begrensd - verdeeld) };
      verdeeld = begrensd;
      return post;
    });
  }
  const perJaarGrondslag = grondslag.perJaar && Object.keys(grondslag.perJaar).length ? grondslag.perJaar : null;
  return {
    methode: extern ? 'extern' : grondslag.methode || (profiel.methode === 'extern' ? 'eigen' : profiel.methode),
    bronpunten: grondslag.bronpunten || [],
    berekendToetsinkomen, rekenBron: berekendToetsinkomen === null ? null : referentie ? 'nhg-referentie' : grondslag.rekenBron || 'kader',
    rekenToelichting: [referentie && 'InCoyle berekent deze vergelijking op NHG-grondslag. De geldverstrekker of rekenexpert beoordeelt de specifieke aanvraag.',
      grondslag.rekenToelichting].filter(Boolean).join(' ') || null,
    bedrag, indicatie, indicatieBron: indicatie === null ? null : referentie ? 'nhg-referentie' : grondslag.rekenBron || 'kader',
    balansgrondslag: !grondslag.geenReferentie && !afwijzing &&
      (referentie || grondslag.balansgrondslag === 'NHG' || grondslag.methode === 'nhg' || profiel.methode === 'nhg') ? 'NHG' : null,
    stappen, checks, bewijs, bewijsOpstellerFout, bewijsVoorwaardeFout, bewijsDatumFout,
    ...boxen,
    box2Posten,
    rc: grondslag.rc,
    ...(grondslag.vervanging ? { vervanging: grondslag.vervanging } : {}),
    versie: grondslag.versie || profiel.versie,
    bronUrl: grondslag.bronUrl || profiel.bronUrl,
    perJaar: perJaarGrondslag || (referentie ? { ...nhg.inkomen?.perJaar } : {}),
    documenten: grondslag.documenten ?? (typeof profiel.documenten === 'function' ? profiel.documenten({ ctx, dossier, invoer }) : profiel.documenten),
  };
}
