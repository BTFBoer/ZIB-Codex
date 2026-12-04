// Zet een doorgerekend voorbeeld om naar een ZIB-dossier (zelfde opbouw als public/js/data/demo-groepen.js, maar met de
// gedetailleerde balans en V&W per jaar in plaats van totaalposten).
//
// Een onderneming met zibGeconsolideerd: true krijgt in ZIB de geconsolideerde cijfers (uit consolidatie.mjs); haar
// geconsolideerde dochters staan in ZIB met geconsolideerd: true en hun eigen enkelvoudige cijfers.
import { houdersVan } from './kern.mjs';

const NU = '2026-11-16T09:00:00.000Z';
const DATUM = '2026-11-16';
const IB_JAREN = [2023, 2024, 2025, 2026];
const som = (lijst) => lijst.reduce((a, b) => a + (b || 0), 0);
const leeg = (o) => !o || Object.keys(o).length === 0;

/** De moeder(s) binnen het dossier van een onderneming, met het belang in een jaar. */
function moedersIn(model, c, k) {
  return houdersVan(c, k).filter((h) => model.ond.has(h.id));
}

/** Contractuele aflossingen op externe leningen in een periode (bij geconsolideerde cijfers: alle leden samen). */
function aflossingen(model, ids, k) {
  return som(ids.map((id) => model.ond.get(id).res[k]).filter(Boolean)
    .flatMap((r) => r.leningen.filter((l) => !l.intern).map((l) => l.aflossing)));
}

function ondernemingRecord(v, model, def, consolidaties) {
  const c = model.ond.get(def.id);
  const isEZ = def.rechtsvorm === 'EZ';
  const cons = def.zibGeconsolideerd ? consolidaties.find((x) => x.moeder === def.id) : null;
  if (def.zibGeconsolideerd && !cons) throw new Error(`${def.id}: geen consolidatie gevonden`);
  const sleutels = c.perioden.map((p) => p.sleutel);
  const refJaar = sleutels.includes(2025) ? 2025 : sleutels[sleutels.length - 1];
  const moeders = moedersIn(model, c, refJaar);
  const hoofd = moeders[0];
  const pctPerJaar = Object.fromEntries(sleutels.map((k) => [k, moedersIn(model, c, k).find((h) => h.id === hoofd?.id)?.pct ?? null]));
  const wisselend = new Set(Object.values(pctPerJaar)).size > 1;
  const jaren = {};
  for (const p of c.perioden) {
    const k = p.sleutel;
    const r = c.res[k];
    const bron = cons ? cons.perioden[k] : r;
    const d = c.jaren?.[k] || {};
    const kalender = p.van === `${k}-01-01` && p.tot === `${k}-12-31`;
    const j = { status: p.status };
    if (!kalender) { j.van = p.van; j.tot = p.tot; }
    if (hoofd && wisselend) j.aandeelPct = pctPerJaar[k];
    j.balans = bron.balans;
    if (!leeg(bron.balansDetail)) j.balansDetail = bron.balansDetail;
    // Personeel: bij geconsolideerde cijfers het totaal van de groep.
    const fte = cons ? som([def.id, ...cons.leden].map((id) => model.ond.get(id).jaren?.[k]?.fte || 0)) : d.fte;
    j.vw = { ...bron.vw, ...(fte ? { fte } : {}) };
    if (!leeg(bron.vwDetail)) j.vwDetail = bron.vwDetail;
    // Diversen
    const div = {};
    if (isEZ) {
      if (r.fiscaal.investeringsaftrek) div.investeringsaftrek = r.fiscaal.investeringsaftrek;
      if (r.fiscaal.beperktAftrekbaar) div.beperktAftrekbaar = r.fiscaal.beperktAftrekbaar;
    } else {
      div.dividenduitkering = r.fr.dividendGedeclareerd;
    }
    const afl = aflossingen(model, cons ? [def.id, ...cons.leden] : [def.id], k);
    if (afl) div.aflossingenLVV = afl;
    if (!leeg(div)) j.div = div;
    // Geldstromen: bij de betaler de management fee aan de moeder en het totale interne dividend (ZIB rekent het deel
    // per aandeelhouder met het belang); bij de ontvanger per dochter de ontvangen fee en het ontvangen dividend.
    if (moedersIn(model, c, k).length) {
      const feeAanMoeder = som(Object.entries(r.geld.feeBetaald).filter(([id]) => moedersIn(model, c, k).some((h) => h.id === id)).map(([, b]) => b));
      if (v.alleenBroninvoer) {
        if (feeAanMoeder) div.managementFeeBetaald = feeAanMoeder;
      } else {
        j.bzi = { managementFee: feeAanMoeder, internDividend: r.fr.dividendGedeclareerd };
      }
    }
    const gs = {};
    const dochterIds = new Set([...model.ond.values()].filter((x) => moedersIn(model, x, k).some((h) => h.id === c.id)).map((x) => x.id));
    const fee = Object.fromEntries(Object.entries(r.geld.feeOntvangen).filter(([id]) => dochterIds.has(id)));
    if (!leeg(fee)) gs.ontvangenFee = fee;
    if (!leeg(r.geld.dividendOntvangen)) gs.ontvangenDividend = { ...r.geld.dividendOntvangen };
    const dga = som(r.geld.dividendExtern.filter((x) => x.dga).map((x) => x.bedrag));
    if (dga) gs.dividendDGA = dga;
    if (!v.alleenBroninvoer && !leeg(gs)) j.geldstromen = gs;
    jaren[k] = j;
  }
  const rec = {
    id: def.id, naam: def.naam, rechtsvorm: def.rechtsvorm, kvk: def.kvk, activiteit: def.activiteit, startdatum: def.startdatum,
    ...(def.startActiviteiten ? { startActiviteiten: def.startActiviteiten } : {}),
  };
  if (!isEZ) {
    rec.aandeelPct = hoofd ? hoofd.pct : 100;
    rec.direct = !hoofd;
    if (hoofd) rec.parentId = hoofd.id;
    if (moeders.length > 1) rec.extraParents = moeders.slice(1).map((h) => ({ id: h.id, pct: h.pct }));
  } else {
    rec.aandeelPct = 100;
    rec.direct = true;
  }
  if (def.zeggenschap) rec.zeggenschap = true;
  if (def.geconsolideerd) rec.geconsolideerd = true;
  Object.assign(rec, {
    land: def.land || 'NL', belastingplichtig: def.belastingplichtig || def.land || 'NL', actief: def.actief !== false, meenemen: def.meenemen !== false,
    beroepsgroep: def.beroepsgroep || 'overig', ...(def.medewerkers ? { medewerkers: def.medewerkers } : {}),
    sbi: def.sbi, ...(def.zibExtra || {}), jaren,
  });
  return rec;
}

/** IB-gegevens per jaar: saldo fiscale winst (eenmanszaak), loon en bijtelling (de vennootschap die het loon betaalt) en dividend. */
function ibRecord(v, model) {
  const ib = {};
  for (const y of IB_JAREN) {
    const perOnd = {};
    for (const c of model.ond.values()) {
      const r = c.res[y];
      const kalenderIb = c.ibKalender?.[y];
      if (!r) {
        if (!leeg(kalenderIb)) perOnd[c.id] = { ...kalenderIb };
        continue;
      }
      const d = c.jaren?.[y] || {};
      const e = {};
      if (c.rechtsvorm === 'EZ') {
        if (y < 2026) e.sfw = r.fiscaal.sfw;
        if (d.bijtelling) e.bijtelling = d.bijtelling;
      } else {
        // Loon uit dienstbetrekking: het salaris dat in de invoer van de werkgever onder salarisDGA staat. Een vennootschap
        // die alleen een management fee aan de holding van de DGA betaalt (ook onder salarisDGA), krijgt loon 0; anders
        // leest ZIB die fee als loon (bron 'salaris uit V&W').
        if (c.loonAanvrager && d.vw?.salarisDGA) e.loon = d.vw.salarisDGA;
        else if (r.vw.salarisDGA) e.loon = 0;
        if (d.bijtelling) e.bijtelling = d.bijtelling;
        const div = som(r.geld.dividendExtern.filter((x) => x.dga).map((x) => x.bedrag));
        // Ook in het controlejaar: het dividend dat de holding in 2026 uitkeerde, heeft de DGA ontvangen (box 2).
        if (div || (y < 2026 && c.loonAanvrager && e.loon)) e.dividend = div;
        const periode = c.perioden.find((p) => p.sleutel === y);
        const eigenKalenderperiode = periode?.van.startsWith(String(y)) && periode.tot.startsWith(String(y));
        if (eigenKalenderperiode && houdersVan(c, y).some((h) => h.dga && h.pct > 0)) {
          e.loon = c.loonAanvrager ? (d.vw?.salarisDGA || 0) : 0;
          e.dividend = div;
        }
      }
      // Afwijkende IB-gegevens per kalenderjaar (bijv. bij een gebroken boekjaar: loon en bijtelling volgens de aangifte).
      Object.assign(e, kalenderIb || {});
      if (!leeg(e)) perOnd[c.id] = e;
    }
    ib[y] = { perOnd, ...(v.box3?.[y] ? { box3: v.box3[y] } : {}), ...(v.persoonlijkRow?.[y] !== undefined ? { row: v.persoonlijkRow[y] } : {}) };
  }
  return ib;
}

export function maakDossier(v, model, consolidaties = []) {
  const ondernemingen = v.ondernemingen.map((def) => ondernemingRecord(v, model, def, consolidaties));
  const ib = ibRecord(v, model);
  return {
    id: `dos_demo_bijzonder_${v.sleutel}`, type: 'dossier', nummer: `ZIB-2026-${v.nummer}`, soort: v.soort || 'IKV', kader: v.kader,
    ...(v.metNhg ? { metNhg: true } : {}), demo: true, groepsvoorbeeld: true, status: 'beoordeling_1', statusDatum: NU, niveau: 'Top',
    behandelaar: 'A. de Groot', advieskantoorId: v.kantoor || 'adv_demo_vandijk', aangemaakt: NU, gewijzigd: NU,
    berekeningsdatum: DATUM, datumAanvraag: DATUM, label: v.label || '', leningnummer: `DEMO-${v.nummer}`, via: 'Adviseur',
    aanvrager: v.aanvrager,
    instellingen: { laatsteToetsjaar: 2025, controlejaar: true, initieelAantalOndernemingen: ondernemingen.length, box2Route: 'route1', ...(v.instellingen || {}) },
    loondienst: { meenemen: false, voorStartMeenemen: true },
    ondernemingen, ib,
    ...(v.organogram ? { organogram: v.organogram } : {}),
    ...(v.beleidsinvoer ? { beleidsinvoer: v.beleidsinvoer } : {}),
    ...(v.extra || {}),
    weergave: 'viiz',
    notities: {
      algemeen: `Fictief voorbeeld: ${v.titel}.\n\nStructuur\n${v.structuur}\n\nWaar let je op?\n${(Array.isArray(v.leerpunten) ? v.leerpunten : []).map((x) => `- ${x}`).join('\n')}`,
      controles: { google: 'Ja', kvk: 'Ja', boekhouder: 'Ja', aflos: 'Ja', ubo: 'Ja', big: v.big || 'N.v.t.', lrk: 'N.v.t.' },
      boekhouder: { optie: '1', lijst: [{ naam: v.accountant.naam, kvk: v.accountant.kvk, raAa: true }] },
    },
    historie: [{ at: NU, door: 'A. de Groot', actie: 'Oefendossier aangemaakt' }],
  };
}
