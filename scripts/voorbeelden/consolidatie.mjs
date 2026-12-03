// Geconsolideerde jaarrekening: moeder plus geconsolideerde dochters, regel voor regel opgeteld. Deelnemingen in
// geconsolideerde dochters, onderlinge vorderingen en schulden (rekening-courant, leningen) en onderlinge opbrengsten en
// kosten (management fee, huur, leveringen, rente) vallen weg. Het aandeel van derden staat apart. Omdat de moeder haar
// dochters tegen nettovermogenswaarde waardeert, is het geconsolideerde eigen vermogen gelijk aan dat van de moeder.
//
// In de ZIB-balans staat het aandeel derden onder vzOverig (BALANS_RIJEN kent geen aparte post) en in de ZIB-V&W het
// aandeel derden in het resultaat als negatief bedrag onder resultaatDeelnemingen; zo blijft NW het resultaat van de moeder.
import { balansTotalen, vwTotalen } from '../../public/js/engine/financieel.js';
import { balansUitState, berekenKasstroom, isGroep, houdersVan, zibDetail, WK_ACTIVA, WK_PASSIVA, STANDAARD_BALANSDETAIL, DETAIL_STANDAARD } from './kern.mjs';

const som = (lijst) => lijst.reduce((a, b) => a + (b || 0), 0);
const EV_KEYS = ['evKapitaal', 'evAgio', 'evWinstreserve', 'evFOR', 'evOverig'];
const VZ_KEYS = ['vzGarantie', 'vzStamrecht', 'vzODV', 'vzLatenteBelasting', 'vzOverig'];

function telOp(doel, bron) {
  for (const [k, v] of Object.entries(bron)) doel[k] = (doel[k] || 0) + v;
}
function telOpDetail(doel, bron) {
  for (const [post, delen] of Object.entries(bron)) {
    doel[post] = doel[post] || {};
    for (const [d, v] of Object.entries(delen)) doel[post][d] = (doel[post][d] || 0) + v;
  }
}
function min(b, det, key, v, deel) {
  if (!v) return;
  b[key] = (b[key] || 0) - v;
  if (deel && det[key]) det[key][deel] = (det[key][deel] || 0) - v;
}
const schoon = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== 0));

/** Aandeel van de leden (moeder en geconsolideerde dochters) in een onderneming. */
function pctLeden(model, sub, leden, k) {
  return som(houdersVan(sub, k).filter((h) => leden.has(h.id)).map((h) => h.pct));
}

/**
 * Geconsolideerde balans (sleutels van BALANS_RIJEN) op het begin- of eindmoment van periode k, plus een toestand
 * in modeltermen voor het kasstroomoverzicht.
 */
function consolideerMoment(model, cfg, k, moment) {
  const leden = [cfg.moeder, ...cfg.leden];
  const set = new Set(leden);
  const b = {};
  const det = {};
  const st = { wk: {}, vz: {}, ic: {}, vpbSchuld: 0, dividendSchuld: 0, rcDGA: 0, liquide: 0, krediet: 0 };
  let aandeelDerden = 0;
  for (const id of leden) {
    const c = model.ond.get(id);
    const s = c.res[k]?.[moment];
    if (!s) throw new Error(`Consolidatie ${cfg.moeder} ${k}: geen ${moment} voor ${id}`);
    const r = balansUitState(model, c, s, k, { detail: true, vol: true });
    telOp(b, r.balans);
    telOpDetail(det, r.detail);
    // Deelnemingen in geconsolideerde dochters vallen weg.
    for (const sub of cfg.leden) {
      min(b, det, 'fvaDeelnemingen', s.deelnemingen[sub] || 0, isGroep(model, id, sub, k) ? 'groep' : 'overig');
      min(b, det, 'vzOverig', s.deelnemingVz[sub] || 0);
    }
    // Onderlinge rekening-courantposities.
    for (const [ander, v] of Object.entries(s.ic)) {
      if (!set.has(ander)) { st.ic[`${id}>${ander}`] = v; continue; }
      const groep = isGroep(model, id, ander, k);
      if (v > 0) min(b, det, groep ? 'vordGroepKort' : 'vordParticipantenKort', v);
      if (v < 0) min(b, det, groep ? 'klGroep' : 'klParticipanten', -v);
    }
    // Onderlinge leningen.
    for (const l of model.icLeningen) {
      if (!set.has(l.van) || !set.has(l.naar)) continue;
      if (l.van === id) min(b, det, l.keyVan, s.vorderingen[l.id] || 0);
      if (l.naar === id) min(b, det, l.keyNaar, s.leningen[l.id] || 0);
    }
    // Eigen vermogen van dochters valt weg; aandeel derden apart.
    if (id !== cfg.moeder) {
      for (const key of EV_KEYS) min(b, det, key, s.ev[key] || 0);
      const ev = som(EV_KEYS.map((key) => s.ev[key]));
      const houders = leden.filter((x) => x !== id);
      const netto = som(houders.map((x) => {
        const hs = model.ond.get(x).res[k]?.[moment];
        return (hs?.deelnemingen[id] || 0) - (hs?.deelnemingVz[id] || 0);
      }));
      aandeelDerden += ev - netto;
    }
    for (const key of [...WK_ACTIVA, ...WK_PASSIVA]) st.wk[key] = (st.wk[key] || 0) + s.wk[key];
    for (const key of VZ_KEYS) st.vz[key] = (st.vz[key] || 0) + s.vz[key];
    st.vpbSchuld += s.vpbSchuld;
    st.dividendSchuld += s.dividendSchuld;
    st.rcDGA += s.rcDGA;
    st.liquide += s.liquide;
    st.krediet += s.krediet;
  }
  // ZIB-balans: aandeel derden onder overige voorzieningen.
  if (aandeelDerden) b.vzOverig = (b.vzOverig || 0) + aandeelDerden;
  const balans = schoon(b);
  return { balans, detail: zibDetail(balans, det, 'balans', STANDAARD_BALANSDETAIL), aandeelDerden, state: st };
}

/** Geconsolideerde V&W van periode k en de kasstroomgegevens zonder onderlinge posten. */
function consolideerPeriode(model, cfg, k, derdenBegin, derdenEind) {
  const leden = [cfg.moeder, ...cfg.leden];
  const set = new Set(leden);
  const vw = {};
  const det = {};
  const fr = {};
  for (const id of leden) {
    const r = model.ond.get(id).res[k];
    telOp(vw, r.vw);
    telOpDetail(det, r.vwDetailVol);
    // Resultaat uit geconsolideerde deelnemingen valt weg (de regels van de dochter zijn opgeteld).
    for (const dn of r.deelnemingen) if (set.has(dn.id)) vw.resultaatDeelnemingen = (vw.resultaatDeelnemingen || 0) - dn.resultaat;
    for (const [key, v] of Object.entries(r.fr)) fr[key] = (fr[key] || 0) + v;
    // Onderlinge posten in de kasstroomgegevens.
    for (const dn of r.deelnemingen) if (set.has(dn.id)) { fr.dnDividend -= dn.dividend; fr.dnAankoop -= dn.storting; }
  }
  const elim = [];
  for (const f of model.stromen[k] || []) {
    if (!set.has(f.van) || !set.has(f.naar)) continue;
    const e = (key, v, deel) => { vw[key] = (vw[key] || 0) - v; if (deel && det[key]) det[key][deel] = (det[key][deel] || 0) - v; };
    if (f.soort === 'fee') { e('omzet', f.bedrag, 'managementFee'); e(f.kostenpost || 'salarisDGA', f.bedrag); }
    else if (f.soort === 'huur') { e('omzet', f.bedrag, 'hoofd'); e('huisvesting', f.bedrag, 'huur'); }
    else if (f.soort === 'goederen') { e('omzet', f.bedrag, 'hoofd'); e(f.kostenpost || 'inkoopwaarde', f.bedrag); }
    else if (f.soort === 'rente') { e('financieleBaten', f.bedrag, 'rente'); e('financieleLasten', f.bedrag); }
    else if (f.soort === 'dividend') { fr.dividendGedeclareerd -= f.bedrag; }
    else if (f.soort === 'storting') { fr.stortingOntvangen -= f.bedrag; }
    else continue;
    elim.push({ soort: f.soort, van: f.van, naar: f.naar, bedrag: f.bedrag });
  }
  for (const l of model.icLeningen) {
    if (!set.has(l.van) || !set.has(l.naar)) continue;
    const rv = model.ond.get(l.van).res[k].vorderingen.find((x) => x.id === l.id);
    if (rv) { fr.vordVerstrekt -= rv.verstrekt; fr.vordAflossing -= rv.aflossing; fr.lenOpname -= rv.verstrekt; fr.lenAflossing -= rv.aflossing; }
  }
  // Aandeel derden in het resultaat: mutatie aandeel derden + dividend aan derden - stortingen door derden.
  let divDerden = 0;
  let stortDerden = 0;
  for (const sub of cfg.leden) {
    const r = model.ond.get(sub).res[k];
    const c = model.ond.get(sub);
    const pctL = pctLeden(model, c, set, k);
    for (const x of r.geld.dividendExtern) divDerden += x.bedrag;
    if (pctL < 100 && c.jaren?.[k]?.storting && !model.ond.has(c.jaren[k].storting.door)) stortDerden += c.jaren[k].storting.bedrag;
  }
  const derdenResultaat = derdenEind - derdenBegin + divDerden - stortDerden;
  if (derdenResultaat) vw.resultaatDeelnemingen = (vw.resultaatDeelnemingen || 0) - derdenResultaat;
  const vwSchoon = schoon(vw);
  return { vw: vwSchoon, vwDetail: zibDetail(vwSchoon, det, 'vw', DETAIL_STANDAARD), fr, eliminaties: elim, derdenResultaat, divDerden };
}

/**
 * @param {object} cfg { moeder, leden: [ids], naam }
 * @returns {{ moeder, naam, leden, perioden: { [k]: {...} } }}
 */
export function consolideer(model, cfg) {
  const M = model.ond.get(cfg.moeder);
  const uit = { moeder: cfg.moeder, naam: cfg.naam || `${M.naam} (geconsolideerd)`, leden: cfg.leden, perioden: {} };
  for (const p of M.perioden) {
    const k = p.sleutel;
    const open = consolideerMoment(model, cfg, k, 'open');
    const slot = consolideerMoment(model, cfg, k, 'slot');
    const per = consolideerPeriode(model, cfg, k, open.aandeelDerden, slot.aandeelDerden);
    const kasstroom = berekenKasstroom(open.state, slot.state, per.vw, per.fr);
    const mRes = M.res[k];
    uit.perioden[k] = {
      per: p,
      beginBalans: { balans: open.balans, detail: open.detail },
      balans: slot.balans, balansDetail: slot.detail, aandeelDerden: { begin: open.aandeelDerden, resultaat: per.derdenResultaat, dividend: per.divDerden, eind: slot.aandeelDerden },
      vw: per.vw, vwDetail: per.vwDetail, totalen: { balans: balansTotalen(slot.balans), vw: vwTotalen(per.vw) },
      ev: mRes.ev, kasstroom, eliminaties: per.eliminaties,
      controle: {
        evGelijk: balansTotalen(slot.balans).EV - mRes.totalen.balans.EV,
        nwGelijk: vwTotalen(per.vw).NW - mRes.totalen.vw.NW,
        verschil: balansTotalen(slot.balans).VERSCHIL,
        kasstroom: kasstroom.verschil,
      },
    };
  }
  return uit;
}
