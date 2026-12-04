// Inkomensberekening van één onderneming op de ondernemingspagina van Berekening. Eerst per jaar de opbouw van het
// inkomen uit deze onderneming, daarna stap voor stap de vaststelling volgens het gekozen toetskader. Bij een
// inkomensanalyse staat er per toetskader een regel die openklapt naar dezelfde berekening.
import { bereken, vergelijkDossierVoorKader } from '../engine/index.js';
import { KADER_VOLGORDE, KADERS } from '../engine/kaders.js';
import { REKENWIJZEN, effectieveRekenwijze } from '../engine/rekenwijze.js';
import { esc, fmt, gemiddelde, isIngevuld, num } from '../util.js';
import { bedrijfsinkomen, inkomensPosten } from './rekenuitkomst.js';
import { geldExact, rekenbedragLabel } from './uitkomst.js';

const LEEG = '—';
const geld = (v) => (Number.isFinite(v) ? fmt.eur(v) : LEEG);
const g = (v) => fmt.getal(Math.round(num(v)));
const som = (waarden) => waarden.map(g).join(' + ');
const BRON = {
  SFW: 'Saldo fiscale winst (IB-aangifte)',
  NW: 'Netto resultaat × aandeel (jaarrekening)',
  LOON: 'Bruto DGA-loon (IB-aangifte)',
  SALARIS: 'Salaris DGA (jaarrekening)',
};
const ROUTE = { route1: 'route 1, uitgekeerd dividend', route2: 'route 2, overwinst', combinatie: 'combinatie van route 1 en 2', geen: 'niet meegenomen' };
const ABN_BRON = { berekend: 'Berekend inkomen', afwijkend: 'Afwijkend inkomen', nul: '0-inkomen', geen: 'Geen inkomen afgeven' };

const stap = (naam, berekening, bedrag, stijl = '') => ({ naam, berekening, bedrag, stijl });

/** Heeft de onderneming in dit jaar inkomen voor box 1 (DGA-loon of winst)? */
function heeftInkomen(a, j) {
  if (!j?.actief || j.inkomen?.bron === 'ROW') return false;
  if (a.soort === 'VPB') return isIngevuld(j.ibOnd?.loon) || isIngevuld(j.vwRuw?.salarisDGA);
  return isIngevuld(j.ibOnd?.sfw) || !!j.heeftResultaatinvoer;
}

function kolommen(r) {
  const uit = [...r.T].sort((x, y) => x - y).map((y) => ({ y, soort: 'jaar', kop: String(y), sub: '' }));
  if (r.C) uit.push({ y: r.C, soort: 'real', kop: String(r.C), sub: 'Gerealiseerd' }, { y: r.C, soort: 'extr', kop: String(r.C), sub: 'Geëxtrapoleerd' });
  return uit;
}

function periodeTekst(k, j) {
  if (!j?.actief) return 'Vóór start';
  if (k.soort === 'jaar') return j.meegeteld ? (j.status === 'tussentijds' ? 'Tussentijds' : 'Toetsjaar') : 'Buiten gemiddelde';
  if (k.soort === 'real') return j.tot ? `t/m ${fmt.datum(j.tot)}` : 'Lopend jaar';
  return `× ${String(j.factor ?? 1).replace('.', ',')}`;
}

/** Opbouw van het inkomen per jaar: grondslag, elke correctie apart, box 1, box 2-componenten en het jaartotaal. */
function jaarTabel(d, r, a) {
  const kol = kolommen(r);
  const p = (r.inkomen?.perOnderneming || []).find((x) => x.id === a.id);
  const posten = inkomensPosten(d, r, a, p);
  const jaar = (k) => a.jaren?.[k.y];
  const factor = (k) => (k.soort === 'extr' ? jaar(k)?.factor || 1 : 1);
  const box1 = (k, fn) => {
    const j = jaar(k);
    if (!heeftInkomen(a, j)) return null;
    const v = fn(j);
    return Number.isFinite(v) ? v * factor(k) : null;
  };
  const bronnen = [...new Set(kol.filter((k) => heeftInkomen(a, jaar(k))).map((k) => jaar(k).inkomen.bron))];
  const grondslag = bronnen.length === 1 ? BRON[bronnen[0]] || 'Grondslag'
    : bronnen.length ? (a.soort === 'VPB' ? 'DGA-loon (IB-aangifte of jaarrekening)' : 'Winst (IB-aangifte of jaarrekening)') : (a.soort === 'VPB' ? 'DGA-loon' : 'Winst');
  const rijen = [{ label: 'Periode', tekst: kol.map((k) => periodeTekst(k, jaar(k))) }];
  rijen.push({ label: grondslag, cellen: kol.map((k) => box1(k, (j) => j.inkomen.basis)) });
  for (const [lijstNaam, teken] of [['pos', 1], ['neg', -1]]) {
    const labels = [...new Set(kol.flatMap((k) => (heeftInkomen(a, jaar(k)) ? (jaar(k).inkomen[lijstNaam] || []).map((x) => x.label) : [])))];
    labels.forEach((label) => rijen.push({
      label: `${teken > 0 ? '+' : '−'} ${label}`,
      cellen: kol.map((k) => box1(k, (j) => {
        const items = (j.inkomen[lijstNaam] || []).filter((x) => x.label === label);
        return items.length ? teken * items.reduce((s, x) => s + num(x.bedrag), 0) : null;
      })),
    }));
  }
  rijen.push({ label: 'Box 1 inkomen', cellen: kol.map((k) => box1(k, (j) => j.inkomen.totaal)), stijl: 'som' });
  for (const deel of posten.delen) {
    if (deel.label === 'Begrenzing box 2') continue;
    rijen.push({ label: deel.label, cellen: kol.map((k) => k.soort === 'extr' ? deel.extrapolatie : deel.jaar(k.y)) });
  }
  if ((r.inkomensanalyse || r.beleid) && a.soort === 'VPB') {
    const cellen = kol.map((k) => k.soort !== 'extr' && isIngevuld(jaar(k)?.ibOnd?.dividend) ? num(jaar(k).ibOnd.dividend) : null);
    if (cellen.some(Number.isFinite)) rijen.push({ label: 'Dividend aan de aanvrager (IB-aangifte)', cellen });
  }
  rijen.push({ label: 'Totaal per jaar (zoals in de uitkomstentabel)', cellen: kol.map((k) => (k.soort === 'extr' ? posten.extrapolatie : posten.jaarBedrag(k.y))), stijl: 'totaal' });
  const kop = `<thead><tr><th scope="col">Post</th>${kol.map((k) => `<th scope="col" class="num">${esc(k.kop)}${k.sub ? `<small>${esc(k.sub)}</small>` : ''}</th>`).join('')}</tr></thead>`;
  const body = rijen.map((rij) => `<tr${rij.stijl ? ` class="reken-ink-${rij.stijl}"` : ''}><th scope="row">${esc(rij.label)}</th>${rij.tekst
    ? rij.tekst.map((t) => `<td class="num reken-ink-periode">${esc(t)}</td>`).join('')
    : rij.cellen.map((v) => `<td class="num">${esc(geld(v))}</td>`).join('')}</tr>`).join('');
  return `<div class="scroll"><table class="tabel reken-tabel reken-inkomen-jaren" aria-label="Inkomen per jaar">${kop}<tbody>${body}</tbody></table></div>`;
}

/** Box 2-stappen van deze onderneming, per model van het toetskader. */
function box2Stappen(a, p) {
  const b = a.box2;
  if (!b) return [];
  const uit = [];
  if (b.model === 'OPT') {
    uit.push(stap('Gemiddeld aandeel in de winst na Vpb', 'Eigen winst na Vpb zonder resultaat deelnemingen × economisch belang', b.gemP));
    uit.push(stap('Uitgekeerd plus uitkeerbare ruimte', `${g(b.gemD)} + ${g(b.ruimte)} =`, b.capaciteit));
    uit.push(stap('Box 2 inkomen (look-through)', 'Gewogen winstaandeel, maximaal de uitkeerbare ruimte', p.box2, 'som'));
    return uit;
  }
  if (b.model === 'ASN') {
    uit.push(stap('Gemiddeld dividend', 'Dividend aan de aanvrager over de toetsjaren', b.gemDividend));
    if (!b.minderheid) {
      uit.push(stap('Gemiddelde winst na Vpb × belang', 'Aandeel van de aanvrager in de positieve gecorrigeerde winst per jaar', b.gemWinst));
      uit.push(stap('Winst na dubbele balanstoets', `Laagste van ${g(b.gemWinst)} en de onttrekkingsruimte van ${g(b.maxWinstDbt)}`, b.winstNaDbt));
    }
    uit.push(stap('Box 2 inkomen volgens ASN Bank', b.minderheid ? 'Dividend uit een minderheidsbelang, gemiddeld en maximaal het laatste jaar'
      : 'Winst na Vpb × belang na de dubbele balanstoets, plus het uitgekeerde dividend', b.totaal, 'som'));
    (b.redenen || []).forEach((t) => uit.push(stap('Voorwaarde', t, null)));
    return uit;
  }
  if (Number.isFinite(b.route1) || Number.isFinite(b.route2)) {
    if (b.dividendInTotaal) uit.push(stap('Meegewogen dividend', 'Dividend uit dezelfde jaren en met dezelfde weging als het begrensde dossierinkomen.', p.dividendGewogen));
    else uit.push(stap('Route 1: uitgekeerd dividend', 'Gemiddeld dividend, maximaal het laatste jaar en maximaal de gemiddelde winst vóór belasting × belang', b.route1));
    const ow = b.overwinst;
    if (ow) {
      uit.push(stap('Overwinst na dubbele balanstoets', `gemiddeld ${g(ow.gem)}; maximaal het laatste jaar ${g(ow.basis)}; na de dubbele balanstoets ${g(ow.naDbt)}`, ow.naDbt));
      uit.push(stap('Route 2: overwinst × belang × (1 − afslag)', `${g(ow.naDbt)} × ${fmt.pct(ow.aandeel)} × ${fmt.pct(1 - (ow.afslag || 0), 0)}${ow.toegestaan ? '' : '; voorwaarden niet akkoord, dus € 0'}`, b.route2));
    }
    if (b.route === 'combinatie' && Number.isFinite(b.capCombinatie)) uit.push(stap('Maximum bij combinatie', '75% van de gemiddelde winst vóór belasting, maximaal het laatste jaar', b.capCombinatie));
    if (b.dividendInTotaal) {
      if (b.route === 'combinatie') {
        uit.push(stap('Dividend binnen het combinatieplafond', 'Het meegewogen dividend tot het maximum bij combinatie.', p.dividendToets));
        uit.push(stap('Aanvullende overwinst', 'Overwinst die past in de resterende ruimte na dividend.', p.box2));
      }
      uit.push(stap('Box 2 inkomen vóór dossierbrede begrenzing', 'Meegewogen dividend en aanvullende overwinst uit deze onderneming.', p.dividendToets + p.box2, 'som'));
    } else uit.push(stap(`Box 2 inkomen (${ROUTE[b.route] || b.route || 'route'})`, '', p.box2, 'som'));
    (b.redenen || []).forEach((t) => uit.push(stap('Voorwaarde', t, null)));
    return uit;
  }
  if (Number.isFinite(b.totaal)) uit.push(stap('Box 2 inkomen', '', b.totaal, 'som'));
  return uit;
}

function rekenwijze(d, r) {
  const id = effectieveRekenwijze(r.kader, d.instellingen, d.beleidsinvoer, r.kaderCfg);
  return REKENWIJZEN[id] || null;
}

/** NHG, ASN Bank, Knab en Optimaal: per onderneming het gemiddelde, de grens van het laatste jaar en box 2. */
function vaststellingStandaard(d, r, a) {
  const p = (r.inkomen?.perOnderneming || []).find((x) => x.id === a.id);
  const o = (d.ondernemingen || []).find((x) => x.id === a.id) || {};
  if (!p) {
    return [stap('Buiten het inkomen', 'Deze onderneming telt niet mee in het inkomen; zij telt alleen mee in de risicobeoordeling.', 0, 'totaal')];
  }
  const posten = inkomensPosten(d, r, a, p);
  const T = [...r.T].sort((x, y) => x - y);
  const reeks = T.map((y) => num(p.jaren?.[y]));
  const uit = [];
  if (T.some((y) => heeftInkomen(a, a.jaren?.[y]))) {
    const gem = gemiddelde(reeks);
    uit.push(stap(`Gemiddeld box 1 inkomen ${T[0]}-${T.at(-1)}`, `(${som(reeks)}) / ${reeks.length} =`, gem));
    uit.push(stap('Maximaal het laatste jaar', `laagste van ${g(gem)} en ${g(reeks.at(-1))}`, p.gemiddelde));
    const rw = rekenwijze(d, r);
    if (rw && rw.gewichten && rw.gewichten.join('') !== '111') {
      uit.push(stap(`Weging ${rw.label}`, 'De weging geldt voor het totaal van het dossier; zie de inkomensberekening van het dossier.', null));
    }
    if (r.C && a.jaren?.[r.C]?.actief && Number.isFinite(p.controleExtr)) {
      uit.push(stap(`Lopend jaar ${r.C}, geëxtrapoleerd`, 'Het lopende jaar kan het inkomen van het dossier alleen verlagen.', p.controleExtr));
    }
  } else {
    uit.push(stap('Box 1 inkomen', a.soort === 'VPB' ? 'Geen DGA-loon uit deze onderneming in de toetsjaren.' : 'Geen winst uit deze onderneming in de toetsjaren.', 0));
  }
  const st = r.inkomen?.starter;
  if (st) uit.push(stap('Startersregel', `${Math.floor(num(st.maanden))} maanden ondernemer${Number.isFinite(st.factor) ? `, factor ${fmt.pct(st.factor, 0)}` : ''}. De regel geldt voor het dossier als geheel.`, null));
  if (Number.isFinite(p.basisMetDividend) && T.some((y) => p.dividendPerJaar[y] > 0)) {
    uit.push(stap('Bedrijfsinkomen inclusief dividend', 'Bedrijfsgrondslag van box 1 plus het dividend uit de dossierweging na toepassing van het eventuele combinatieplafond.', p.basisMetDividend));
  }
  if (!a.box2 && p.dividendPerJaar) uit.push(stap('Dividend minderheidsbelang', 'Meegewogen dividend met drie jaar trackrecord, maximaal het dividend van deze onderneming in het laatste toetsjaar.', p.box2, 'som'));
  uit.push(...box2Stappen(a, p));
  if (a.isDeelneming && Number.isFinite(a.belangInkomen ?? a.belangEconomisch)) {
    uit.push(stap('Belang van de aanvrager door de keten', `${fmt.pct(a.belangInkomen ?? a.belangEconomisch, 1)}; zeggenschap via de keten: ${a.zeggenschap ? 'ja' : 'nee'}`, null));
  }
  const afw = o.afwijkend || {};
  if (afw.actief && isIngevuld(afw.bedrag)) uit.push(stap('Afwijkend jaarinkomen (overrule)', afw.motivatie || 'Handmatig vastgesteld', num(afw.bedrag)));
  if (o.nulInkomen || o.meenemen === false) uit.push(stap('0-inkomen', 'Deze onderneming telt alleen mee in de risicobeoordeling.', 0));
  uit.push(stap('Inkomen uit deze onderneming', 'Gelijk aan de kolom Jaarinkomen bij de uitkomsten', bedrijfsinkomen(r, a, p, posten), 'totaal'));
  return uit;
}

/** ABN AMRO: het inkomen per hoofdbedrijf (rekentool) en de toets aan het Woonbeleid. */
function vaststellingAbn(d, r, a) {
  const perHoofd = r.inkomen?.perHoofdbedrijf || [];
  const h = perHoofd.find((x) => x.id === a.id);
  const jaarinkomen = (hoofd) => {
    const analyse = r.ondernemingen.find((x) => x.id === hoofd.id);
    return bedrijfsinkomen(r, analyse, hoofd, inkomensPosten(d, r, analyse, hoofd));
  };
  if (!h) {
    const hoofd = perHoofd.find((x) => (x.groep || []).includes(a.id));
    return [
      stap('Deelneming', hoofd ? `Deze onderneming telt mee in het toetskader van ${hoofd.naam}. ABN AMRO stelt het inkomen per hoofdbedrijf vast.`
        : 'ABN AMRO stelt het inkomen per hoofdbedrijf vast.', null),
      ...(hoofd ? [
        stap(`Af te geven inkomen ${hoofd.naam}`, ABN_BRON[hoofd.bron] || '', hoofd.bijdrage, 'som'),
        stap(`Jaarinkomen ${hoofd.naam} in de uitkomstentabel`, 'Toets volgens het Woonbeleid', jaarinkomen(hoofd), 'totaal'),
      ] : []),
    ];
  }
  if (h.nul) return [stap('0-inkomen', 'Dit hoofdbedrijf telt alleen mee in de risicobeoordeling.', 0, 'totaal')];
  const jaren = [...r.T].sort((x, y) => x - y).filter((y) => h.perJaar?.[y]?.meegeteld);
  const ink = jaren.map((y) => h.perJaar[y].inkomen);
  const uit = [stap(`Gemiddeld ondernemersinkomen ${jaren.join(', ')}`, `(${som(ink)}) / ${ink.length || 1} =`, h.bziInkomen)];
  if (h.soort === 'VPB') uit.push(stap('Gemiddeld dividend, maximaal de gemiddelde nettowinst × belang', `laagste van ${g(h.gemDivBzi)} en ${g(h.gemNwBzi)}`, h.bziDividend));
  uit.push(stap('Berekend inkomen (rekentool van de bank)', `${g(h.bziInkomen)} + ${g(h.bziDividend)} =`, h.berekend, 'som'));
  uit.push(stap(`Toets Woonbeleid: ${h.categorie}`, h.factor > 0 && h.factor < 1 ? `startersafslag ${fmt.pct(h.factor, 0)}${Number.isFinite(h.prognose) ? `, maximaal de prognose ${g(h.prognose)}` : ''}` : 'laagste van het gemiddelde en het laatste jaar', h.toets));
  if (h.box2) uit.push(stap('Dividend volgens het Woonbeleid', '', h.box2));
  uit.push(stap('Toetsinkomen volgens het Woonbeleid', `${g(h.toets)} + ${g(h.box2)} =`, h.woonbeleid, 'som'));
  uit.push(stap('Af te geven inkomen', ABN_BRON[h.bron] || h.bron, h.bijdrage, 'som'));
  uit.push(stap('Jaarinkomen in de uitkomstentabel', 'Toets volgens het Woonbeleid', jaarinkomen(h), 'totaal'));
  return uit;
}

/** Geldverstrekkers met een eigen beleidsprofiel stellen het inkomen vast voor het dossier als geheel. */
function vaststellingBeleid(d, r, a) {
  const enkel = (r.ondernemingen || []).length === 1;
  const T = [...r.T].sort((x, y) => x - y);
  const uit = [];
  if (!enkel) {
    const bijdrage = T.map((y) => (heeftInkomen(a, a.jaren?.[y]) ? a.jaren[y].inkomen.totaal : null));
    uit.push(stap('Bijdrage van deze onderneming aan het jaarinkomen', bijdrage.map((v, i) => `${T[i]}: ${Number.isFinite(v) ? g(v) : LEEG}`).join(' · '), null));
    uit.push(stap(`${r.kaderCfg.kort} stelt het inkomen vast voor het dossier als geheel`, 'De stappen hieronder gelden voor alle ondernemingen samen.', null));
  }
  (r.beleid?.stappen || []).forEach((s) => uit.push(stap(s.label || 'Stap', s.formule || '', Number.isFinite(s.waarde) ? s.waarde : null)));
  uit.push(stap(enkel ? 'Inkomen uit deze onderneming' : 'Uitkomst voor het dossier', rekenbedragLabel(r), r.rekenuitkomst?.bedrag, 'totaal'));
  return uit;
}

function vaststelling(d, r, a) {
  if (r.soort === 'NUL') {
    return [stap('0-verklaring', r.nul?.conclusie || 'Het zakelijk inkomen is € 0; de onderneming telt alleen mee in de risicobeoordeling.', 0, 'totaal')];
  }
  if (r.beleid) return vaststellingBeleid(d, r, a);
  if (r.familie === 'ABN') return vaststellingAbn(d, r, a);
  return vaststellingStandaard(d, r, a);
}

function stappenTabel(stappen, label) {
  return `<div class="scroll"><table class="tabel reken-tabel reken-vaststelling" aria-label="${esc(label)}">
    <thead><tr><th scope="col">Stap</th><th scope="col">Berekening</th><th scope="col" class="num">Bedrag</th></tr></thead>
    <tbody>${stappen.map((s) => `<tr${s.stijl ? ` class="reken-stap-${s.stijl}"` : ''}><th scope="row">${esc(s.naam)}</th><td class="reken-formule">${esc(s.berekening || '')}</td><td class="num">${Number.isFinite(s.bedrag) ? esc(fmt.eur(s.bedrag)) : ''}</td></tr>`).join('')}</tbody>
  </table></div>`;
}

function regels(cfg) {
  const lijst = cfg?.inkomensberekening || [];
  if (!lijst.length) return '';
  return `<details class="stappen reken-uitklap"><summary>Regels van ${esc(cfg.kort)}</summary><ul>${lijst.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></details>`;
}

/** Inkomensanalyse: per toetskader het inkomen van deze onderneming, open te klappen naar de berekening. */
function analyseLijst(d, a) {
  const rijen = KADER_VOLGORDE.map((id) => {
    try {
      const rk = bereken(vergelijkDossierVoorKader(d, id));
      const ak = (rk.ondernemingen || []).find((x) => x.id === a.id);
      if (!ak) return null;
      const p = (rk.inkomen?.perOnderneming || []).find((x) => x.id === a.id);
      const bedrag = bedrijfsinkomen(rk, ak, p, inkomensPosten(d, rk, ak, p));
      const dossierniveau = !!rk.beleid && (rk.ondernemingen || []).length > 1;
      return { id, kort: rk.kaderCfg.kort, rk, ak, bedrag, dossierniveau };
    } catch (e) {
      return { id, kort: KADERS[id]?.kort || id, fout: e.message };
    }
  }).filter(Boolean);
  return `<div class="reken-ink-analyse">${rijen.map((x) => {
    if (x.fout) return `<details class="stappen reken-uitklap"><summary>${esc(x.kort)} <span class="reken-neutraal">Niet te berekenen</span></summary><p>${esc(x.fout)}</p></details>`;
    const bedrag = x.dossierniveau
      ? `${esc(geldExact(x.rk.rekenuitkomst?.bedrag) || LEEG)} <small>voor het dossier</small>`
      : `${esc(geld(x.bedrag))}`;
    return `<details class="stappen reken-uitklap" data-analysekader="${esc(x.id)}"><summary>${esc(x.kort)} <span class="reken-ink-bedrag">${bedrag}</span></summary>
      <div class="reken-uitklap-inhoud">${stappenTabel(vaststelling(d, x.rk, x.ak), `Vaststelling volgens ${x.kort}`)}${regels(x.rk.kaderCfg)}</div></details>`;
  }).join('')}</div>`;
}

export function renderInkomensberekeningOnderneming(d, r, a) {
  if (!a) return '';
  const titel = `reken-ink-${a.id}`;
  if (r.inkomensanalyse) {
    return `<section class="reken-paneel reken-inkomensberekening" aria-labelledby="${esc(titel)}">
      <div class="reken-paneel-kop"><div><h2 id="${esc(titel)}">Inkomensberekening per toetskader</h2><p class="reken-neutraal">${esc(a.naam)} · open een toetskader voor de berekening</p></div></div>
      <h3>Inkomen per jaar</h3>${jaarTabel(d, r, a)}
      <h3>Vaststelling per toetskader</h3>${analyseLijst(d, a)}
    </section>`;
  }
  const rw = rekenwijze(d, r);
  return `<section class="reken-paneel reken-inkomensberekening" aria-labelledby="${esc(titel)}">
    <div class="reken-paneel-kop"><div><h2 id="${esc(titel)}">Inkomensberekening ${esc(r.kaderCfg.kort)}</h2><p class="reken-neutraal">${esc([a.naam, rw ? `rekenwijze ${rw.label}` : ''].filter(Boolean).join(' · '))}</p></div></div>
    <h3>Inkomen per jaar</h3>${jaarTabel(d, r, a)}
    <h3>Vaststelling volgens ${esc(r.kaderCfg.kort)}</h3>${stappenTabel(vaststelling(d, r, a), `Vaststelling volgens ${r.kaderCfg.kort}`)}
    ${regels(r.kaderCfg)}
  </section>`;
}
