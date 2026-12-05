// Geconsolideerde jaarrekening (voorbeeld 2, 4 en 5): balans met aandeel derden, winst-en-verliesrekening,
// kasstroomoverzicht, consolidatiekring en eliminaties. Alle bedragen komen uit model.json (consolidaties[].perioden en de
// perioden van de groepsmaatschappijen). Optellingen worden gecontroleerd tegen de totalen van het model.
import { euro, pct, datum, esc, alinea, alineas } from './pdf-basis.mjs';
import { document, kop, omslag, inhoudsopgave, tabel, boom, kolomkop } from './pdf-opmaak.mjs';
import {
  n, somL, controleer, presentatie, kerncijfers, bestuurVan, tekstLijst, grondslagenSectie, bewegingsTabel, postTabel,
  vwPostTabel, vaststellingSectie, adresRegels, plaatsVan, maandenTekst, isVolJaar, gebroken, balansStaten, vwStaat,
  kasstroomStaat, structuurTekst, periodeVan, periodeTekst, jaarLabel, persoonNaam, ondVan, LANDNAAM, documentData,
  ontvangersTekst, omslagGegevens, aandeelhouderToelichting, POST_LABEL, ACTIVA, VZ_POSTEN, KL_POSTEN, LL_POSTEN,
} from './pdf-jaarrekening.mjs';

const TELWOORD = ['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien'];
const ROL = { goederen: 'Leveringen', fee: 'Management fee', huur: 'Huur', rente: 'Rente op lening binnen de groep', dividend: 'Dividend' };

export function titelCons(ctx) { return `Jaarrekening ${jaarLabel(ctx.per)} (geconsolideerd)`; }

export function bouwConsContext({ m, v, c, y, teksten }) {
  const p = c.perioden.find((x) => x.sleutel === y);
  if (!p) throw new Error(`${c.naam || c.moeder}: geen geconsolideerde periode ${y}`);
  const pv = c.perioden.find((x) => x.sleutel === y - 1) || null;
  const pn = c.perioden.find((x) => x.sleutel === y + 1) || null;
  const o = ondVan(v, c.moeder);
  const moederPer = periodeVan(o, y);
  const per = { ...p, aandeelhouders: moederPer.aandeelhouders, belasting: moederPer.belasting, deelnemingen: [] };
  const vorig = pv ? { ...pv, aandeelhouders: periodeVan(o, y - 1)?.aandeelhouders || [] } : null;
  const groep = [c.moeder, ...c.leden].map((id) => {
    const ond = ondVan(v, id);
    return { o: ond, per: periodeVan(ond, y), vorig: periodeVan(ond, y - 1) };
  });
  const ctx = { m, v, o, c, per, vorig, volgend: pn, moederPer, groep, soort: 'geconsolideerd', teksten, ez: false };
  ctx.bNu = presentatie(p.balans, { derden: n(p.aandeelDerden?.eind) });
  ctx.bVorig = pv ? presentatie(pv.balans, { derden: n(pv.aandeelDerden?.eind) }) : null;
  ctx.totVorig = pv ? pv.totalen.balans : null;
  ctx.kopVorig = pv ? kolomkop.balans(pv.tot) : null;
  ctx.kopVorigKort = pv ? datum(pv.tot) : null;
  ctx.detailVorig = pv ? pv.balansDetail : null;
  ctx.salarisLabel = teksten.cons?.salarisLabel || 'Salarissen en management fees bestuurders';
  ctx.salarisFee = true;
  // Groepsmaatschappijen met andere aandeelhouders (aandeel derden).
  ctx.minderheid = groep.slice(1).map((g) => {
    const derden = (g.per.aandeelhouders || []).filter((h) => h.id !== c.moeder);
    return derden.length ? { ...g, derden } : null;
  }).filter(Boolean);
  ctx.buitenland = groep.filter((g) => g.o.land && g.o.land !== 'NL');
  return ctx;
}

const belangIn = (ctx, g) => n((g.per.aandeelhouders || []).find((h) => h.id === ctx.c.moeder)?.pct);

// ---------------------------------------------------------------------------
// Rapport
// ---------------------------------------------------------------------------
function opdrachtCons(ctx) {
  const { v, o, groep } = ctx;
  const leden = groep.slice(1).map((g) => g.o.naam);
  return alineas([
    `Dit document is een fictieve geconsolideerde jaarrekening. Het is gemaakt als oefenmateriaal voor InCoyle, het programma waarmee hypotheekacceptanten het duurzaam zakelijk inkomen van ondernemers en directeuren-grootaandeelhouders (DGA's) bepalen. Het hoort bij oefendossier ${v.nummer} (${persoonNaam(v.aanvrager)}).`,
    'De ondernemingen, de personen, de adressen, de registratienummers en alle bedragen zijn verzonnen. Er is geen accountantskantoor bij betrokken. Er is dus geen samenstellingsverklaring, geen beoordelingsverklaring en geen controleverklaring afgegeven.',
    `In een geconsolideerde jaarrekening staan de cijfers van ${o.naam} en haar groepsmaatschappijen samen, alsof het één onderneming is. Leveringen, management fees, huur, rente, dividend, rekening-courantposities en leningen tussen de groepsmaatschappijen vallen tegen elkaar weg.`,
  ]) + '<h2>Gebruik in InCoyle</h2>' + alineas([
    `In het oefendossier staat ${o.naam} met de geconsolideerde cijfers uit dit document. ${leden.join(', ').replace(/, ([^,]*)$/, ' en $1')} ${leden.length > 1 ? 'staan' : 'staat'} in InCoyle op "geconsolideerd": hun eigen cijfers tellen dan niet nog een keer mee.`,
    `De enkelvoudige jaarrekeningen van ${o.naam} en van de groepsmaatschappijen staan in aparte documenten. Het document "Overzicht voorbeelddossiers.pdf" beschrijft per dossier het verhaal, de structuur en waar je als acceptant op let.`,
  ]);
}

function algemeenCons(ctx) {
  const { v, o, per, groep, teksten } = ctx;
  const d = [];
  d.push('<h2>Activiteiten van de groep</h2>');
  d.push(alinea(`De groep bestaat uit ${o.naam} en ${groep.length - 1 === 1 ? 'één groepsmaatschappij' : `${TELWOORD[groep.length - 1] || groep.length - 1} groepsmaatschappijen`}:`));
  d.push(`<ul>${groep.map((g) => `<li>${esc(`${g.o.naam}${g.o.land && g.o.land !== 'NL' ? ` (${LANDNAAM[g.o.land]})` : ''}: ${g.o.activiteit.charAt(0).toLowerCase()}${g.o.activiteit.slice(1)}.`)}</li>`).join('')}</ul>`);
  const mw = somL(groep.map((g) => g.o.medewerkers));
  if (mw) d.push(alinea(`Gemiddeld aantal medewerkers in de groep: ${mw}.`));
  for (const t of tekstLijst(teksten.cons?.activiteiten, ctx)) d.push(alinea(t));
  d.push('<h2>Structuur</h2>');
  d.push(alinea(`Zo ziet de structuur eruit ${gebroken(per) ? 'aan het einde van het boekjaar' : `per ${datum(per.tot)}`} (percentages van het geplaatste kapitaal):`));
  const achter = Object.fromEntries(groep.slice(1).map((g) => [g.o.id, '(geconsolideerd)']));
  d.push(boom(structuurTekst(v, per.sleutel, { focusId: o.id, focusTekst: '[deze geconsolideerde jaarrekening]', achter, labels: teksten.structuurLabels || {} })));
  d.push('<h2>Bestuur</h2>');
  d.push(alinea(`Het bestuur van ${o.naam} bestaat uit: ${bestuurVan(ctx)}.`));
  d.push(`<h2>Aandeelhouders van ${esc(o.naam)}</h2>`);
  d.push(tabel([{ kop: 'Aandeelhouder' }, { kop: 'Belang', breedte: '25mm' }, { kop: 'Toelichting', breedte: '70mm', links: true }],
    (per.aandeelhouders || []).map((h) => ({ c: [h.naam, pct(h.pct), aandeelhouderToelichting(ctx.v, h)] })), { klasse: 'vol boven' }));
  d.push('<h2>Kerncijfers van de groep</h2>');
  d.push(kerncijfers(ctx));
  if (!isVolJaar(per) || (ctx.vorig && !isVolJaar(ctx.vorig))) d.push('<p class="klein">Let op: niet alle boekjaren tellen 12 maanden.</p>');
  return d.join('\n');
}

// ---------------------------------------------------------------------------
// Toelichting
// ---------------------------------------------------------------------------
function toelichtingAlgemeenCons(ctx) {
  const { o, per, vorig, c, groep, teksten } = ctx;
  const d = [];
  d.push('<h2>Algemeen</h2>');
  d.push(alineas([
    `${o.naam} is een besloten vennootschap, statutair gevestigd te ${plaatsVan(o)}. Zij staat aan het hoofd van de groep die in deze jaarrekening is geconsolideerd.`,
    'De geconsolideerde jaarrekening is opgesteld volgens Titel 9 Boek 2 van het Burgerlijk Wetboek en de Richtlijnen voor de jaarverslaggeving.',
  ]));
  d.push('<h2>Consolidatiekring</h2>');
  d.push(alinea(`In de consolidatie zijn ${o.naam} en de volgende groepsmaatschappijen opgenomen:`));
  const rijen = groep.map((g, i) => ({ c: [g.o.naam, `${plaatsVan(g.o)}${g.o.land && g.o.land !== 'NL' ? ` (${LANDNAAM[g.o.land]})` : ''}`, i === 0 ? 'moeder' : pct(belangIn(ctx, g)), i === 0 ? 'moedermaatschappij' : 'integraal geconsolideerd'] }));
  d.push(tabel([{ kop: 'Vennootschap' }, { kop: 'Statutaire zetel', breedte: '42mm', links: true }, { kop: 'Belang', breedte: '18mm' }, { kop: 'Verwerking', breedte: '44mm', links: true }], rijen, { klasse: 'vol boven' }));
  const zelf = (per.aandeelhouders || []).filter((h) => h.id || !h.dga);
  if (zelf.length > 1) d.push(alinea(`De aandeelhouders van ${o.naam} zelf (${zelf.map((h) => `${h.naam} ${pct(h.pct)}`).join(', ')}) staan buiten deze consolidatie. Hun belang telt dus niet als aandeel derden.`));
  d.push('<h2>Grondslagen voor de consolidatie</h2>');
  const z = [
    'De groepsmaatschappijen zijn integraal geconsolideerd: hun activa, passiva, baten en lasten zijn voor 100% opgenomen. Het deel van het vermogen en het resultaat dat aan andere aandeelhouders toekomt, staat apart als aandeel derden.',
    'Transacties en posities tussen de groepsmaatschappijen zijn geëlimineerd. Het gaat om leveringen, management fees, huur, rente, dividend, rekening-courantposities en leningen binnen de groep. De eliminaties over het boekjaar staan in de toelichting op de winst-en-verliesrekening.',
  ];
  if (ctx.minderheid.length) z.push('Is het eigen vermogen van een groepsmaatschappij negatief en hoeven de andere aandeelhouders niet bij te storten, dan is het aandeel derden nihil. Het hele negatieve vermogen komt dan voor rekening van de groep. Wordt het eigen vermogen later weer positief, dan komt eerst dat verlies terug bij de groep.');
  if (ctx.buitenland.length) z.push(`De cijfers van ${ctx.buitenland.map((g) => g.o.naam).join(' en ')} zijn opgesteld volgens dezelfde grondslagen als de rest van de groep.${ctx.buitenland.some((g) => g.o.land === 'DK') ? ' Bedragen in Deense kronen zijn omgerekend naar euro\'s: balansposten tegen de koers op de balansdatum, baten en lasten tegen de gemiddelde koers.' : ''}`);
  d.push(alineas(z));
  d.push('<h2>Verslaggevingsperiode</h2>');
  const p = [`De geconsolideerde jaarrekening heeft betrekking op de periode van ${periodeTekst(per)} (${maandenTekst(per.maanden)}).`];
  if (gebroken(per)) p.push('Alle vennootschappen in de groep hebben een boekjaar van 1 juli tot en met 30 juni.');
  if (!vorig) p.push('Er zijn geen vergelijkende cijfers.');
  d.push(alineas(p));
  d.push('<h2>Continuïteit</h2>');
  const cont = tekstLijst(teksten.cons?.continuiteit, ctx);
  d.push(alineas(cont.length ? cont : ['De geconsolideerde jaarrekening is opgesteld uitgaande van de continuïteit van de groep.']));
  d.push('<h2>Verbonden partijen</h2>');
  d.push(alinea('Transacties met verbonden partijen buiten de groep (de bestuurders, de aandeelhouders en hun holdings) vinden plaats tegen zakelijke voorwaarden.'));
  return d.join('\n');
}

// Optelling van het verloop van de vaste activa van alle groepsmaatschappijen.
function vasteActivaGroep(ctx, welk = 'per') {
  const som = {};
  for (const g of ctx.groep) {
    for (const [k, x] of Object.entries(g[welk]?.vasteActiva || {})) {
      som[k] ??= { begin: 0, investeringen: 0, desinvesteringen: 0, afschrijvingen: 0, eind: 0 };
      for (const veld of Object.keys(som[k])) som[k][veld] += n(x[veld]);
    }
  }
  return som;
}

function toelichtingBalansCons(ctx) {
  const { o, per, vorig, groep, teksten } = ctx;
  const b = ctx.bNu;
  const bv = ctx.bVorig;
  const koppen = [datum(per.tot), ctx.kopVorigKort];
  const d = [];
  const k = (t) => d.push(`<h2>${esc(t)}</h2>`);
  const va = vasteActivaGroep(ctx);
  const mva = [['mvaGebouwen', 'Gebouwen en terreinen'], ['mvaMachines', 'Machines en installaties'], ['mvaOverig', 'Andere vaste bedrijfsmiddelen']].filter(([key]) => va[key] && (n(va[key].begin) || n(va[key].eind) || n(va[key].investeringen)));
  if (mva.length) {
    k('Materiële vaste activa');
    d.push(bewegingsTabel(va, mva));
    for (const [key] of mva) controleer(`MVA groep ${key}`, va[key].eind, b[key]);
  }
  if (n(b.voorraden) || n(b.onderhandenWerk) || n(bv?.voorraden) || n(bv?.onderhandenWerk)) {
    k('Voorraden');
    d.push(postTabel([['voorraden', 'Voorraden'], ['onderhandenWerk', 'Onderhanden projecten']], b, bv, per.balansDetail, ctx.detailVorig, koppen, { totaalLabel: 'Totaal' }));
  }
  const vt = postTabel(ACTIVA[1].groepen[1].posten, b, bv, per.balansDetail, ctx.detailVorig, koppen, { totaalLabel: 'Totaal vorderingen' });
  if (vt) { k('Vorderingen'); d.push(vt); d.push(alinea('De vorderingen hebben een looptijd korter dan een jaar. Vorderingen op groepsmaatschappijen zijn geëlimineerd.')); }
  k('Liquide middelen');
  d.push(alinea(n(b.liquideNietVrij) ? `Van de liquide middelen staat ${euro(b.liquideNietVrij)} op een G-rekening. De rest staat ter vrije beschikking.` : 'De liquide middelen staan ter vrije beschikking.'));

  // Groepsvermogen
  k('Groepsvermogen');
  const ev = per.eigenVermogen;
  const ad = per.aandeelDerden || { begin: 0, resultaat: 0, dividend: 0, eind: 0 };
  const rij = (label, a, x, s) => ({ c: [label, a, x, n(a) + n(x)], s });
  const rijen = [rij('Stand begin boekjaar', ev.begin, ad.begin), rij('Resultaat boekjaar', ev.resultaat, ad.resultaat)];
  if (n(ev.dividend) || n(ad.dividend)) rijen.push(rij('Dividend', -n(ev.dividend), -n(ad.dividend)));
  if (n(ev.storting) || n(ev.inbreng)) rijen.push(rij('Kapitaalstorting', n(ev.storting) + n(ev.inbreng), 0));
  rijen.push(rij('Stand einde boekjaar', ev.eind, ad.eind, 'eind'));
  controleer('ev groep', n(ev.begin) + n(ev.resultaat) - n(ev.dividend) + n(ev.storting) + n(ev.inbreng), ev.eind);
  controleer('aandeel derden', n(ad.begin) + n(ad.resultaat) - n(ad.dividend), ad.eind);
  controleer('ev groep balans', ev.eind, per.totalen.balans.EV);
  const evTabel = tabel([{ kop: '' }, { kop: 'Eigen vermogen', bedrag: true, breedte: '30mm' }, { kop: 'Aandeel derden', bedrag: true, breedte: '30mm' }, { kop: 'Groepsvermogen', bedrag: true, breedte: '30mm' }], rijen, { klasse: 'vol' });
  const z = [];
  const mEV = ctx.moederPer.totalen.balans.EV;
  controleer('ev gelijk aan moeder', mEV, ev.eind);
  controleer('resultaat gelijk aan moeder', ctx.moederPer.totalen.vw.NW, per.totalen.vw.NW);
  z.push(`Het geconsolideerde eigen vermogen is gelijk aan het eigen vermogen in de enkelvoudige jaarrekening van ${o.naam}: ${euro(mEV)}. Ook het resultaat is gelijk: ${euro(per.totalen.vw.NW)}.`);
  if (n(ev.dividend)) z.push(`Het dividend van ${euro(ev.dividend)} is uitgekeerd door ${o.naam}${ontvangersTekst(ctx.moederPer.geldstromen)(ctx.v)}.`);
  d.push(`<div class="houd">${evTabel}${alineas(z)}</div>`);
  if (ctx.minderheid.length) {
    k('Aandeel derden');
    const t = [];
    for (const g of ctx.minderheid) {
      const evLid = g.per.totalen.balans.EV;
      const wie = g.derden.map((h) => `${h.naam}${h.toelichting ? ` (${h.toelichting.charAt(0).toLowerCase()}${h.toelichting.slice(1)})` : ''} houdt ${pct(h.pct)}`).join(' en ');
      let zin = `${wie} van ${g.o.naam}. Het eigen vermogen van deze groepsmaatschappij is ${euro(evLid)}.`;
      if (evLid < 0) zin += ` Dat is negatief. ${g.derden.length === 1 ? 'De andere aandeelhouder hoeft' : 'De andere aandeelhouders hoeven'} niet bij te storten; ${o.naam} draagt het hele negatieve vermogen. Het aandeel derden is daarom nihil.`;
      else zin += ` Het aandeel derden is ${euro(ad.eind)}.`;
      t.push(zin);
    }
    if (n(ad.resultaat)) t.push(`Het aandeel derden in het resultaat over het boekjaar is ${euro(ad.resultaat)}.${n(ad.eind) === 0 && n(ad.begin) ? ' Het aandeel derden aan het begin van het boekjaar is daarmee helemaal opgebruikt door verliezen.' : ''}`);
    d.push(alineas(t));
  } else {
    k('Aandeel derden');
    d.push(alinea(`Alle groepsmaatschappijen zijn voor 100% eigendom van ${o.naam}. Er zijn geen andere aandeelhouders in de groepsmaatschappijen; het aandeel derden is daarom nihil.`));
  }
  // Voorzieningen
  const vzKeys = VZ_POSTEN.filter(([key]) => n(b[key]) || n(bv?.[key]));
  if (vzKeys.length) {
    k('Voorzieningen');
    d.push(tabel([{ kop: 'Voorziening' }, { kop: ctx.kopVorigKort || 'Begin', bedrag: true, breedte: '28mm' }, { kop: 'Mutatie', bedrag: true, breedte: '24mm' }, { kop: koppen[0], bedrag: true, breedte: '28mm' }],
      vzKeys.map(([key, label]) => ({ c: [label, n(bv?.[key]), n(b[key]) - n(bv?.[key]), n(b[key])] })), { klasse: 'vol' }));
  }
  // Leningen van buiten de groep
  const len = groep.flatMap((g) => (g.per.leningen || []).filter((l) => !l.intern && !['llGroep', 'klGroep'].includes(l.key)).map((l) => ({ ...l, wie: g.o.naam })));
  if (len.length) {
    k('Leningen');
    const kol = [{ kop: 'Lening' }, { kop: 'Rente', breedte: '12mm' }, { kop: 'Begin', bedrag: true, breedte: '19mm' }, { kop: 'Opname', bedrag: true, breedte: '17mm' }, { kop: 'Aflossing', bedrag: true, breedte: '17mm' }, { kop: 'Einde', bedrag: true, breedte: '19mm' }, { kop: 'Binnen 1 jaar', bedrag: true, breedte: '17mm' }, { kop: 'Na 1 jaar', bedrag: true, breedte: '19mm' }];
    const r = len.map((l) => ({ c: [`${l.naam} (${l.wie})`, pct(l.rentePct), l.begin, l.opname, -n(l.aflossing), l.eind, l.kortlopend, n(l.eind) - n(l.kortlopend)] }));
    if (len.length > 1) r.push({ c: ['Totaal', '', somL(len.map((l) => l.begin)), somL(len.map((l) => l.opname)), -somL(len.map((l) => l.aflossing)), somL(len.map((l) => l.eind)), somL(len.map((l) => l.kortlopend)), somL(len.map((l) => n(l.eind) - n(l.kortlopend)))], s: 'eind' });
    d.push(tabel(kol, r, { klasse: 'vol' }));
    const langBalans = somL(LL_POSTEN.filter(([key]) => key !== 'llGroep').map(([key]) => b[key]));
    controleer('leningen groep langlopend', somL(len.map((l) => n(l.eind) - n(l.kortlopend))), langBalans);
    d.push(alinea(`De rentelasten over deze leningen waren in het boekjaar ${euro(somL(len.map((l) => l.rente)))}. Leningen tussen de groepsmaatschappijen zijn geëlimineerd.`));
  }
  const kt = postTabel(KL_POSTEN, b, bv, per.balansDetail, ctx.detailVorig, koppen, { totaalLabel: 'Totaal kortlopende schulden' });
  if (kt) {
    k('Kortlopende schulden');
    d.push(kt);
    if (n(b.klKrediet)) d.push(alinea('De schulden aan kredietinstellingen zijn het opgenomen bedrag in rekening-courant bij de bank.'));
  }
  for (const t of tekstLijst(teksten.cons?.balans, ctx)) d.push(alinea(t));
  return d.join('\n');
}

function nietInBalansCons(ctx) {
  const { v, teksten } = ctx;
  const z = [...tekstLijst(teksten.cons?.nietInBalans, ctx)];
  if (ctx.moederPer.belasting?.fiscaleEenheid) {
    const moeder = ondVan(v, ctx.moederPer.belasting.eenheid.moeder);
    z.push(`${moeder.naam} vormt met haar dochters een fiscale eenheid voor de vennootschapsbelasting. Elke vennootschap in de fiscale eenheid is hoofdelijk aansprakelijk voor de vennootschapsbelasting van de hele fiscale eenheid.`);
  }
  if (!z.length) z.push('Er zijn geen niet in de balans opgenomen verplichtingen van betekenis.');
  return z.length > 1 ? `<ul>${z.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : alinea(z[0]);
}

function toelichtingVWCons(ctx) {
  const { v, o, per, vorig, groep, teksten } = ctx;
  const vw = per.vw;
  const vwV = vorig?.vw;
  const koppen = [kolomkop.periode(per), vorig ? kolomkop.periode(vorig) : ''];
  const d = [];
  const k = (t) => d.push(`<h2>${esc(t)}</h2>`);
  const elim = per.eliminaties || [];
  const omschrijving = (e) => (v.stromen[String(per.sleutel)] || []).find((f) => f.soort === e.soort && f.van === e.van && f.naar === e.naar)?.omschrijving;

  // Netto-omzet: van de omzet per vennootschap naar de geconsolideerde omzet.
  k('Netto-omzet');
  const omzetLeden = groep.map((g) => [g.o.naam, n(g.per.vw.omzet)]).filter(([, x]) => x);
  const elimOmzet = somL(elim.filter((e) => ['goederen', 'fee', 'huur'].includes(e.soort)).map((e) => e.bedrag));
  if (Math.abs(somL(omzetLeden.map(([, x]) => x)) - elimOmzet - n(vw.omzet)) < 0.5 && elimOmzet) {
    const r = omzetLeden.map(([naam, x]) => ({ c: [naam, x] }));
    r.push({ c: ['Af: leveringen, fees en huur binnen de groep', -elimOmzet] });
    r.push({ c: ['Geconsolideerde netto-omzet', vw.omzet], s: 'eind' });
    d.push(tabel([{ kop: 'Netto-omzet per vennootschap' }, { kop: kolomkop.periode(per), bedrag: true, breedte: '30mm' }], r, { klasse: 'smal' }));
  } else {
    d.push(vwPostTabel([['omzet', 'Netto-omzet'], ['overigeOpbrengsten', 'Overige bedrijfsopbrengsten']], vw, vwV, per.vwDetail, vorig?.vwDetail, koppen));
  }
  const pers = vwPostTabel([['lonen', 'Lonen en salarissen personeel'], ['salarisDGA', ctx.salarisLabel], ['socialeLasten', 'Sociale lasten'], ['pensioenlasten', 'Pensioenlasten'],
    ['overigePersoneelskosten', 'Overige of ongespecificeerde personeelskosten']], vw, vwV, per.vwDetail, vorig?.vwDetail, koppen, 'Totaal personeelskosten');
  if (pers) {
    k('Personeelskosten');
    d.push(pers);
    const z = [];
    const mw = somL(groep.map((g) => g.o.medewerkers));
    if (mw) z.push(`Gemiddeld waren er ${mw} medewerkers in dienst van de groep.`);
    z.push(...tekstLijst(teksten.cons?.personeel, ctx));
    if (z.length) d.push(alineas(z));
  }
  const vaNu = vasteActivaGroep(ctx, 'per');
  const vaV = vorig ? vasteActivaGroep(ctx, 'vorig') : null;
  const afsKeys = [...new Set([...Object.keys(vaNu), ...Object.keys(vaV || {})])].filter((key) => n(vaNu[key]?.afschrijvingen) || n(vaV?.[key]?.afschrijvingen));
  if (afsKeys.length) {
    k('Afschrijvingen');
    const metV = !!vaV;
    const r = afsKeys.map((key) => ({ c: metV ? [POST_LABEL[key], n(vaNu[key]?.afschrijvingen), n(vaV[key]?.afschrijvingen)] : [POST_LABEL[key], n(vaNu[key]?.afschrijvingen)] }));
    if (afsKeys.length > 1) r.push({ c: metV ? ['Totaal afschrijvingen', somL(afsKeys.map((key) => vaNu[key]?.afschrijvingen)), somL(afsKeys.map((key) => vaV[key]?.afschrijvingen))] : ['Totaal afschrijvingen', somL(afsKeys.map((key) => vaNu[key]?.afschrijvingen))], s: 'eind' });
    const kol = [{ kop: '' }, { kop: koppen[0], bedrag: true, breedte: '30mm' }];
    if (metV) kol.push({ kop: koppen[1], bedrag: true, breedte: '30mm' });
    d.push(tabel(kol, r, { klasse: 'smal' }));
    controleer('afschrijvingen groep', somL(afsKeys.map((key) => vaNu[key]?.afschrijvingen)), n(vw.afschrijvingIVA) + n(vw.afschrijvingMVA));
    if (metV) controleer('afschrijvingen groep vorig', somL(afsKeys.map((key) => vaV[key]?.afschrijvingen)), n(vwV.afschrijvingIVA) + n(vwV.afschrijvingMVA));
  }
  const ok = vwPostTabel([['huisvesting', 'Huisvestingskosten'], ['autokosten', 'Auto- en transportkosten'], ['verkoopkosten', 'Verkoopkosten'], ['kantoorkosten', 'Kantoorkosten'], ['algemeneKosten', 'Algemene kosten'], ['overigeKosten', 'Overige bedrijfskosten']], vw, vwV, per.vwDetail, vorig?.vwDetail, koppen, 'Totaal overige bedrijfskosten');
  if (ok) { k('Overige bedrijfskosten'); d.push(ok); }
  const fin = vwPostTabel([['financieleBaten', 'Financiële baten'], [(x) => -n(x.financieleLasten), 'Financiële lasten']], vw, vwV, per.vwDetail, vorig?.vwDetail, koppen, 'Saldo financiële baten en lasten');
  if (fin) {
    k('Financiële baten en lasten');
    d.push(fin);
    const rente = elim.filter((e) => e.soort === 'rente');
    if (rente.length) d.push(alinea(`De rente op leningen binnen de groep (${euro(somL(rente.map((e) => e.bedrag)))}) is geëlimineerd.`));
  }
  if (n(vw.bijzondereBaten) || n(vw.bijzondereLasten) || n(vwV?.bijzondereBaten) || n(vwV?.bijzondereLasten)) {
    k('Bijzondere baten en lasten');
    d.push(vwPostTabel([['bijzondereBaten', 'Bijzondere baten'], [(x) => -n(x.bijzondereLasten), 'Bijzondere lasten']], vw, vwV, per.vwDetail, vorig?.vwDetail, koppen, 'Saldo bijzondere baten en lasten'));
  }
  // Belastingen per vennootschap
  k(ctx.buitenland.length ? 'Belastingen naar de winst' : 'Vennootschapsbelasting');
  const br = groep.map((g) => ({ c: [`${g.o.naam}${g.o.land && g.o.land !== 'NL' ? ` (${LANDNAAM[g.o.land]})` : ''}`, g.per.belasting?.fiscaleEenheid ? n(g.per.belasting.belastbaar) : n(g.per.belasting?.belastbaar), n(g.per.vw.vpb)] }));
  controleer('belasting groep', somL(groep.map((g) => g.per.vw.vpb)), vw.vpb);
  br.push({ c: ['Totaal', somL(br.map((r) => r.c[1])), vw.vpb], s: 'eind' });
  d.push(tabel([{ kop: 'Vennootschap' }, { kop: 'Belastbaar bedrag', bedrag: true, breedte: '32mm' }, { kop: 'Belasting', bedrag: true, breedte: '30mm' }], br, { klasse: 'vol' }));
  const bz = ['De belasting in de geconsolideerde winst-en-verliesrekening is de som van de belasting van de vennootschappen in de groep.'];
  if (ctx.moederPer.belasting?.fiscaleEenheid) bz.push(`De vennootschappen vormen een fiscale eenheid voor de vennootschapsbelasting. ${ondVan(v, ctx.moederPer.belasting.eenheid.moeder).naam} doet de aangifte; de belasting is naar verhouding van de belastbare bedragen over de vennootschappen verdeeld.`);
  const verlies = groep.filter((g) => n(g.per.belasting?.verliesEind));
  for (const g of verlies) bz.push(`${g.o.naam} heeft aan het einde van het boekjaar ${euro(g.per.belasting.verliesEind)} aan fiscale verliezen die met latere winsten kunnen worden verrekend. Hiervoor is geen belastingvordering opgenomen.`);
  if (groep.some((g) => n(g.per.belasting?.vrijgesteld))) bz.push('Dividend van groepsmaatschappijen valt onder de deelnemingsvrijstelling.');
  d.push(alineas(bz));
  // Aandeel derden
  if (ctx.minderheid.length) {
    k('Aandeel derden in het resultaat');
    const ad = per.aandeelDerden || {};
    d.push(alinea(n(ad.resultaat) ? `Het aandeel derden in het resultaat is ${euro(ad.resultaat)}. In de winst-en-verliesrekening staat het met het omgekeerde teken: een verlies voor derden verhoogt het resultaat van de groep.` : 'Het aandeel derden in het resultaat is nihil, omdat het aandeel derden in het vermogen al nihil was en het verlies van de groepsmaatschappij volledig voor rekening van de groep komt.'));
  }
  // Eliminaties
  if (elim.length) {
    k('Eliminaties binnen de groep');
    const naam = (id) => ondVan(v, id)?.naam || id;
    const r = elim.map((e) => {
      const wat = e.soort === 'goederen' ? (omschrijving(e) || ROL.goederen) : (ROL[e.soort] || e.soort);
      const [van, naar] = e.soort === 'fee' || e.soort === 'goederen' || e.soort === 'huur' ? [e.van, e.naar] : e.soort === 'rente' ? [e.naar, e.van] : [e.van, e.naar];
      return { c: [wat, naam(van), naam(naar), e.bedrag] };
    });
    d.push(tabel([{ kop: 'Soort' }, { kop: 'Van', breedte: '50mm', links: true }, { kop: 'Aan', breedte: '50mm', links: true }, { kop: 'Bedrag', bedrag: true, breedte: '24mm' }], r, { klasse: 'vol' }));
    d.push(alinea('Bij leveringen, management fees en huur staat bij "van" de vennootschap die factureert. Bij rente staat bij "van" de vennootschap die de rente betaalt, bij dividend de vennootschap die uitkeert. Deze bedragen staan wel in de enkelvoudige jaarrekeningen, maar niet in deze geconsolideerde jaarrekening.'));
  }
  return d.join('\n');
}

function naBalansdatumCons(ctx) {
  const { v, o, per, teksten, volgend } = ctx;
  const z = [...tekstLijst(teksten.cons?.naBalansdatum?.[per.sleutel], ctx)];
  if (volgend && n(volgend.eigenVermogen?.dividend) && !gebroken(per)) {
    const g = periodeVan(o, per.sleutel + 1)?.geldstromen || {};
    z.push(`De directie van ${o.naam} heeft voorgesteld om ${euro(volgend.eigenVermogen.dividend)} dividend uit te keren${ontvangersTekst(g)(v)}. De algemene vergadering heeft dit voorstel op ${datum(documentData(per, 'enkelvoudig').vaststelling)} aangenomen. Dit dividend is niet in deze jaarrekening verwerkt.`);
  }
  if (!z.length) z.push('Na de balansdatum hebben zich geen gebeurtenissen voorgedaan die van belang zijn voor het inzicht in deze jaarrekening.');
  return z.length > 1 ? `<ul>${z.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : alinea(z[0]);
}

// ---------------------------------------------------------------------------
// Document
// ---------------------------------------------------------------------------
export function geconsolideerdHtml(ctx, toc) {
  const { o, per, vorig } = ctx;
  const titel = titelCons(ctx);
  const overPeriode = per.maanden === 12 ? jaarLabel(per) : periodeTekst(per);
  const balansTitel = `Geconsolideerde balans per ${datum(per.tot)}`;
  const vwTitel = `Geconsolideerde winst-en-verliesrekening over ${overPeriode}`;
  const ksTitel = `Geconsolideerd kasstroomoverzicht over ${overPeriode}`;
  const items = [{ deel: 'Rapport' }, { nr: 1, titel: 'Opdracht en verantwoording' }, { nr: 2, titel: 'Algemeen' },
    { deel: 'Geconsolideerde jaarrekening' }, { nr: 3, titel: balansTitel }, { nr: 4, titel: vwTitel }, { nr: 5, titel: ksTitel },
    { nr: 6, titel: 'Toelichting algemeen en consolidatiekring' }, { nr: 7, titel: 'Grondslagen voor waardering en resultaatbepaling' },
    { nr: 8, titel: 'Toelichting op de geconsolideerde balans' }, { nr: 9, titel: 'Niet in de balans opgenomen verplichtingen' },
    { nr: 10, titel: 'Toelichting op de geconsolideerde winst-en-verliesrekening' }, { nr: 11, titel: 'Gebeurtenissen na balansdatum' }, { nr: 12, titel: 'Vaststelling' }];
  // Aandeel derden staat altijd in de geconsolideerde staten, ook als het nihil is (alle dochters 100%).
  const derdenAltijd = true;
  const bal = balansStaten({ nu: ctx.bNu, vorig: ctx.bVorig, totNu: per.totalen.balans, totVorig: ctx.totVorig, koppen: [kolomkop.balans(per.tot), ctx.kopVorig], ez: false, geconsolideerd: true, derdenAltijd, llLabel: 'Leningen' });
  const land = ctx.buitenland.length ? 'XX' : 'NL';
  const vw = vwStaat({ vwNu: per.vw, vwV: vorig?.vw || null, totNu: per.totalen.vw, totV: vorig?.totalen.vw, koppen: [kolomkop.periode(per), vorig ? kolomkop.periode(vorig) : null], ez: false, land, salarisLabel: ctx.salarisLabel, derden: [n(per.aandeelDerden?.resultaat), vorig ? n(vorig.aandeelDerden?.resultaat) : 0], derdenAltijd });
  const ks = kasstroomStaat({ ksNu: per.kasstroom, ksV: vorig?.kasstroom || null, koppen: [kolomkop.periode(per), vorig ? kolomkop.periode(vorig) : null], ez: false });
  const krediet = n(per.balans.klKrediet) || n(ctx.bVorig?.klKrediet);
  const sec = (nr, t, inhoud, { nieuw = true, sub } = {}) => `<section class="${nieuw ? 'nieuw' : ''}">${sub ? `<div class="deel">${esc(sub)}</div>` : ''}${kop(1, nr, t, toc)}${inhoud}</section>`;
  const balansDelen = `<section class="nieuw"><div class="deel">Geconsolideerde jaarrekening</div>${kop(1, 3, balansTitel, toc)}<p class="grijs">(na verwerking van het resultaat)</p><h2>Activa</h2>${bal.activa}</section>
<section class="nieuw"><h1>${esc(balansTitel)}</h1><p class="grijs">(na verwerking van het resultaat)</p><h2>Passiva</h2>${bal.passiva}${derdenAltijd ? '<p class="voetnoot">Groepsvermogen = eigen vermogen plus aandeel derden. Zie de toelichting op de geconsolideerde balans.</p>' : ''}</section>`;
  let body = omslag({ naam: o.naam, adresRegels: adresRegels(o), titel, periode: `boekjaar ${periodeTekst(per)}`, gegevens: omslagGegevens(ctx, [['Consolidatie', `${o.naam} en ${TELWOORD[ctx.groep.length - 1]} groepsmaatschappij${ctx.groep.length - 1 === 1 ? '' : 'en'}`]]), onder: `<strong>Fictief oefendocument voor InCoyle.</strong> Dit document hoort bij oefendossier ${esc(ctx.v.nummer)}. De ondernemingen, de personen en alle bedragen zijn verzonnen. Er is geen accountant bij betrokken: dit document bevat geen samenstellingsverklaring, beoordelingsverklaring of controleverklaring.` });
  body += inhoudsopgave(items, toc);
  body += sec(1, 'Opdracht en verantwoording', opdrachtCons(ctx), { sub: 'Rapport' });
  body += sec(2, 'Algemeen', algemeenCons(ctx));
  body += balansDelen;
  body += sec(4, vwTitel, vw);
  body += sec(5, ksTitel, ks + (krediet ? '<p class="voetnoot">De liquide middelen zijn hier verminderd met de schulden aan kredietinstellingen in rekening-courant.</p>' : ''));
  body += sec(6, 'Toelichting algemeen en consolidatiekring', toelichtingAlgemeenCons(ctx));
  body += sec(7, 'Grondslagen voor waardering en resultaatbepaling', grondslagenSectie(ctx));
  body += sec(8, 'Toelichting op de geconsolideerde balans', toelichtingBalansCons(ctx));
  body += sec(9, 'Niet in de balans opgenomen verplichtingen', nietInBalansCons(ctx), { nieuw: false });
  body += sec(10, 'Toelichting op de geconsolideerde winst-en-verliesrekening', toelichtingVWCons(ctx));
  body += sec(11, 'Gebeurtenissen na balansdatum', naBalansdatumCons(ctx));
  body += sec(12, 'Vaststelling', vaststellingSectie(ctx), { nieuw: false });
  return document({ titel: `${o.naam} - ${titel}`, kopLinks: o.naam, kopRechts: titel, body });
}
