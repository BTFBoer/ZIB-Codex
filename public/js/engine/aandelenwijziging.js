import { isIngevuld, rond2 } from '../util.js';

const getal = (v, max = Infinity) => isIngevuld(v) && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= max ? Number(v) : null;

/** Verwachte uitkering volgens de betalende BV. Een ontbrekende uitsplitsing blijft onbekend. */
export function dividendVolgensBelang(jaar, percentage = jaar?.aandeel, primair = true) {
  const totaal = getal(jaar?.geldstroom?.internDividendBron);
  const wijziging = primair && jaar?.aandelenwijziging;
  if (!wijziging) return totaal === null || !Number.isFinite(percentage) ? null : rond2(totaal * percentage);
  if (wijziging.fout) return null;
  if (totaal === 0) return 0;
  return wijziging.verwacht;
}

export function wijzigingInBoekjaar(jd, van, tot, totaal) {
  const v = jd.aandelenwijziging;
  if (!v || ![v.datum, v.voorPct].some(isIngevuld)) return null;
  const tijd = Date.parse(v.datum);
  const voor = getal(v.voorPct, 100);
  const na = getal(jd.aandeelPct, 100);
  const a = getal(v.dividendVoor);
  const b = getal(v.dividendNa);
  if (!Number.isFinite(tijd) || new Date(tijd).toISOString().slice(0, 10) !== v.datum || v.datum < van || v.datum > tot || voor === null || na === null) {
    return { fout: 'Vul de overdrachtsdatum binnen dit boekjaar en de percentages vóór en na overdracht in.' };
  }
  if (v.datum === van || voor === na) return null;
  if (isIngevuld(v.dividendVoor) || isIngevuld(v.dividendNa)) {
    if (a === null || b === null || (isIngevuld(totaal) && Math.abs(a + b - Number(totaal)) > 0.01)) {
      return { fout: 'Vul de beide bruto dividendbedragen in. Hun som moet aansluiten op de uitkering over het gehele boekjaar.' };
    }
    return { datum: v.datum, voor: voor / 100, na: na / 100, bruto: rond2(a + b), verwacht: rond2((a * voor + b * na) / 100),
      minderheid: rond2(((voor <= 50 ? a * voor : 0) + (na <= 50 ? b * na : 0)) / 100) };
  }
  return { datum: v.datum, voor: voor / 100, na: na / 100, verwacht: null, bruto: null, minderheid: null };
}

export function controleerAandelenwijzigingen(analyses, uitgesloten, kader, dossier) {
  const perId = new Map(analyses.map((a) => [a.id, a]));
  const ondernemingen = new Map((dossier.ondernemingen || []).map((o) => [o.id, o]));
  const punten = [];
  for (const a of analyses) {
    if (uitgesloten.has(a.id)) continue;
    for (const j of Object.values(a.jaren)) {
      const v = j.aandelenwijziging;
      if (!v) continue;
      const ontvangst = a.parentId ? perId.get(a.parentId)?.jaren[j.y]?.geldstroom.ontvangenDividend?.[a.id] : j.ibOnd?.dividend;
      let tekst = v.fout;
      if (!tekst && dividendVolgensBelang(j) === null && getal(ontvangst) === null) {
        tekst = 'Leg het werkelijk ontvangen dividend vast of splits de bruto dividenduitkering uit naar vóór en na de aandelenoverdracht. Vul 0 in bij een aangetoonde nihiluitkering.';
      }
      const gebruiktOverwinst = kader.box2?.model === 'NHG' && ['route2', 'combinatie'].includes(dossier.instellingen?.box2Route)
        || kader.box2?.model === 'ABN' && !a.parentId && (ondernemingen.get(a.id)?.overwinst?.meenemen ?? dossier.instellingen?.abnDividend?.nietUitgekeerd);
      if (!tekst && gebruiktOverwinst && j.winst.NWcor > 0 && getal(ontvangst) > 0 && getal(j.geldstroom.internDividendBron) === null) {
        tekst = 'Leg de bruto uitkering van de vennootschap vast voor de overwinstberekening. Uit de ontvangen betaling kan het jaartotaal bij gewijzigde aandelen niet worden herleid.';
      }
      const gebruiktMinderheid = ondernemingen.get(a.parentId)?.holdingroute || dossier.abnGroep?.minderheidsdividendInWinst;
      if (!tekst && gebruiktMinderheid && kader.box2?.model === 'ABN' && (v.voor > 0.5) !== (v.na > 0.5)
        && (v.minderheid === null || isIngevuld(ontvangst) && Math.abs(ontvangst - v.verwacht) > 0.01)
        && getal(ontvangst) !== 0 && getal(j.geldstroom.internDividendBron) !== 0) {
        tekst = 'Splits het dividend uit naar de perioden met en zonder meerderheidsbelang voordat het minderheidsdividend wordt toegerekend.';
      }
      if (tekst) punten.push({ key: 'aandelenwijziging', ondId: a.id, jaar: j.y, paneel: 'diversen', label: 'Aandelenwijziging binnen boekjaar',
        bind: `ond:${a.id}.jaren.${j.y}.aandelenwijziging.datum`, tekst: `${a.naam} ${j.y}: ${tekst}` });
    }
  }
  return punten;
}

/** Resultaatsdelen uit één bronperiode. De nettoresultaten mogen verlies bevatten. */
export function resultaatPerFase(invoer, jaarwinst, fasen) {
  const { winstVoor, winstNa, winstBron } = invoer || {};
  const basis = { fasen };
  if (fasen.length !== 1) return { ...basis, fout: 'Meerdere overdrachtsdatums wijzigen dit economisch belang in één boekjaar. Onderbouw de resultaten per afzonderlijke eigendomsperiode.' };
  if (![winstVoor, winstNa].every((v) => isIngevuld(v) && Number.isFinite(Number(v))) || !String(winstBron || '').trim()) {
    return { ...basis, fout: `Vul de gecorrigeerde nettoresultaten vóór en vanaf ${fasen[0].datum} en de bronverwijzing in.` };
  }
  if (Math.abs(Number(winstVoor) + Number(winstNa) - jaarwinst) > 0.01) {
    return { ...basis, fout: `De resultaatdelen sluiten niet aan op de nettojaargrondslag van ${rond2(jaarwinst)}. Controleer de correcties en de eliminatie van deelnemingsresultaten.` };
  }
  const f = fasen[0];
  const voor = Number(winstVoor) * f.voor;
  const na = Number(winstNa) * f.na;
  return { ...basis, winstVoor: Number(winstVoor), winstNa: Number(winstNa), winstBron: String(winstBron).trim(),
    aandeel: rond2(voor + na), gecontroleerd: rond2((f.zeggenschapVoor ? voor : 0) + (f.zeggenschapNa ? na : 0)),
    minderheid: rond2((f.zeggenschapVoor ? 0 : voor) + (f.zeggenschapNa ? 0 : na)) };
}

export function dividendPerFase(invoer, totaal, fase) {
  const a = getal(invoer.dividendVoor);
  const b = getal(invoer.dividendNa);
  if (a === null && b === null && getal(totaal) === 0) return { aandeel: 0, minderheid: 0 };
  if (a === null || b === null || isIngevuld(totaal) && Math.abs(a + b - totaal) > 0.01) return null;
  return { aandeel: rond2(a * fase.voor + b * fase.na),
    minderheid: rond2((fase.zeggenschapVoor ? 0 : a * fase.voor) + (fase.zeggenschapNa ? 0 : b * fase.na)) };
}
