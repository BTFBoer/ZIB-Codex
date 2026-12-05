// Voorbeeld 6 "maatschap": een medisch specialist (orthopedisch chirurg). Haar persoonlijke holding houdt een praktijk-B.V.
// die lid is van een coöperatie van zes orthopedisch chirurgen (medisch-specialistisch bedrijf) met een winstaandeel van
// 1/6. De coöperatie valt buiten de berekening en staat als externe knoop in het organogram. De praktijk-B.V. heeft een
// oudedagsverplichting (vzODV), een hypothecaire lening aan de DGA voor haar eigen woning (fvaDGA, hypothecair) en een
// rekening-courantvordering op de DGA boven € 17.500 (vordDGAKort). Kader a.s.r. Alles is fictief.
import { STANDAARD_PERIODEN } from './kern.mjs';
import { berekenRC, berekenLeningDirectie } from '../../public/js/engine/index.js';

const H = 'ond_hs_holding';
const P = 'ond_hs_praktijk';
const COOP = 'Coöperatie Orthopedie Lindewaarde U.A.';

// Winst van de coöperatie die over de zes leden wordt verdeeld (2026: 1 januari t/m 30 september, voorschotten plus de
// geschatte afrekening). Het winstaandeel van de praktijk-B.V. is 1/6.
const coopWinst = { 2022: 2232000, 2023: 2340000, 2024: 2430000, 2025: 2556000, 2026: 1980000 };
const winstaandeel = (k) => coopWinst[k] / 6;

// Praktijk-B.V.: salaris en leaseauto van de DGA, verzekeringen (beroepsaansprakelijkheid en arbeidsongeschiktheid),
// opleiding en congressen. odv = stand van de oudedagsverplichting op balansdatum (oprenting 2,5% per jaar).
// nto = nog te ontvangen winstaandeel (afrekening van de coöperatie na balansdatum). rc = rekening-courant DGA.
const praktijk = {
  2022: { loon: 150000, soc: 4100, lease: 15500, advies: 8500, verz: 13500, overig: 11000, kant: 3800, odv: 319800, nto: 44600, lh: 5900, klOverig: 9200, rc: 21300, dividend: 110000 },
  2023: { loon: 155000, soc: 4600, lease: 16000, advies: 8800, verz: 14000, overig: 11700, kant: 3900, odv: 327800, nto: 46800, lh: 6100, klOverig: 9400, rc: 26400, dividend: 120000, bijtelling: 8900 },
  2024: { loon: 160000, soc: 4800, lease: 16500, advies: 9100, verz: 14300, overig: 12100, kant: 4000, odv: 336000, nto: 48600, lh: 6300, klOverig: 9600, rc: 31900, dividend: 130000, bijtelling: 9200 },
  2025: { loon: 165000, soc: 4900, lease: 17000, advies: 9400, verz: 14800, overig: 12800, kant: 4100, odv: 344400, nto: 51100, lh: 6500, klOverig: 9800, rc: 38600, dividend: 140000, bijtelling: 9500 },
  2026: { loon: 127500, soc: 3750, lease: 13000, advies: 7300, verz: 11400, overig: 9800, kant: 3100, odv: 350900, nto: 66000, lh: 6700, klOverig: 9900, rc: 42100, dividend: 150000, bijtelling: 7300 },
};
// Holding: beheerkosten, opbrengst van de beleggingen (dividend en coupons), aankoop van beleggingen, dividend aan de DGA.
const holding = {
  2022: { alg: 3600, opbrengst: 5200, effecten: 0, dividend: 30000 },
  2023: { alg: 3700, opbrengst: 6500, effecten: 60000, dividend: 40000 },
  2024: { alg: 3800, opbrengst: 7800, effecten: 80000, dividend: 50000 },
  2025: { alg: 3900, opbrengst: 9100, effecten: 80000, dividend: 60000 },
  2026: { alg: 3000, opbrengst: 7500, effecten: 60000, dividend: 60000 },
};
const RENTE_RC = 6; // procent per jaar, over de beginstand van de rekening-courant
const LENING = { naam: 'Hypothecaire lening aan J.M. Hofstede (eigen woning, eerste hypotheek)', rentePct: 3.2, saldo: 348000, aflossingPerJaar: 12000 };

export function voorbeeldMaatschap() {
  const per = STANDAARD_PERIODEN;
  const jaren = (fn) => Object.fromEntries(per.map((p) => [p.sleutel, fn(p.sleutel, p.maanden)]));
  const ondernemingen = [
    {
      id: P, naam: 'Hofstede Orthopedie B.V.', rechtsvorm: 'BV', kvk: '00001552', startdatum: '2015-01-01', loonAanvrager: true,
      beroepsgroep: 'medisch_juridisch',
      sbi: '86.22 Medisch-specialistische praktijken', activiteit: `Praktijk-B.V. van orthopedisch chirurg J.M. Hofstede; lid van ${COOP} met een winstaandeel van 1/6`,
      adres: 'Lindewaardelaan 2, 6800 AC Arnhem', perioden: per,
      aandeelhouders: [{ id: H, naam: 'J.M. Hofstede Holding B.V.', pct: 100 }],
      opening: {
        wk: { vordOverig: 42000, klLoonheffing: 5600, klOverig: 9000 },
        rcDGA: 16800,
        vz: { vzODV: 312000 },
        vpbSchuld: 9000,
        liquide: 185000,
        ev: { evKapitaal: 18000 },
      },
      vorderingen: [{ id: 'vord_hs_hyp', key: 'fvaDGA', detail: 'hyp', ...LENING }],
      renteRcDGA: RENTE_RC / 100,
      voorzieningLast: { vzODV: 'pensioenlasten' },
      jaren: jaren((k) => {
        const x = praktijk[k];
        return {
          vw: { omzet: winstaandeel(k), salarisDGA: x.loon, socialeLasten: x.soc, kantoorkosten: x.kant },
          vwDetail: { autokosten: { lease: x.lease }, algemeneKosten: { advies: x.advies, verzekering: x.verz, overig: x.overig } },
          voorzieningen: { vzODV: x.odv },
          wk: { vordOverig: x.nto, klLoonheffing: x.lh, klOverig: x.klOverig },
          rcDGA: x.rc,
          dividend: x.dividend,
          ...(x.bijtelling ? { bijtelling: x.bijtelling } : {}),
          fte: 1,
        };
      }),
    },
    {
      id: H, naam: 'J.M. Hofstede Holding B.V.', rechtsvorm: 'BV', kvk: '00001551', startdatum: '2012-04-01',
      sbi: '64.21 Financiële holdings', activiteit: 'Persoonlijke holding van J.M. Hofstede; houdt de aandelen van de praktijk-B.V. en belegt de overtollige middelen',
      adres: 'Lindenhof 31, 6800 AB Arnhem', perioden: per,
      aandeelhouders: [{ naam: 'J.M. Hofstede', pct: 100, dga: true }],
      opening: { liquide: 140000, effecten: 260000, wk: { klOverig: 2500 }, ev: { evKapitaal: 18000 } },
      renteTegoed: 0.01,
      jaren: jaren((k) => {
        const x = holding[k];
        return {
          vw: { algemeneKosten: x.alg },
          vwDetail: { financieleBaten: { dividend: x.opbrengst } },
          ...(x.effecten ? { effecten: { aankoop: x.effecten } } : {}),
          wk: { klOverig: 2500 },
          dividend: x.dividend,
        };
      }),
    },
  ];
  return {
    sleutel: 'maatschap', nummer: '0155', kader: 'ASR', label: 'a.s.r.', kantoor: 'adv_demo_vandijk',
    titel: 'medisch specialist met een praktijk-B.V. die lid is van een coöperatie van zes specialisten (winstaandeel 1/6)',
    aanvrager: { voorletters: 'J.M.', achternaam: 'Hofstede', geslacht: 'V', geboortedatum: '1979-02-17', woonplaats: 'Arnhem' },
    accountant: { naam: 'Lindehof Accountants', plaats: 'Arnhem', kvk: '00009551', soort: 'samenstellingsverklaring bij de jaarrekeningen van de holding en de praktijk-B.V.' },
    box3: { 2023: 85000, 2024: 92000, 2025: 98000 },
    big: 'Ja',
    ondernemingen,
    extra: {
      rc: { saldo: praktijk[2026].rc, rente: RENTE_RC, limiet: 50000 },
      leningDirectie: { hoofdsom: 291000, rente: LENING.rentePct, looptijdMnd: 291, termijn: 1776 },
    },
    gebeurtenissen: [
      `Hofstede Orthopedie B.V. is lid van ${COOP}, het medisch-specialistisch bedrijf van zes orthopedisch chirurgen in Ziekenhuis Lindewaarde. De coöperatie sluit de contracten met het ziekenhuis en verdeelt haar winst in gelijke delen over de zes leden: elk lid krijgt 1/6.`,
      'De omzet van de praktijk-B.V. is haar winstaandeel in de coöperatie. De coöperatie betaalt maandelijks voorschotten; de afrekening volgt na afloop van het jaar (nog te ontvangen winstaandeel).',
      'J.M. Hofstede is in dienst van de praktijk-B.V. Haar pensioen in eigen beheer is in 2017 omgezet in een oudedagsverplichting, die jaarlijks met 2,5% oprent.',
      `In 2019 heeft de praktijk-B.V. haar een lening verstrekt voor de eigen woning, met een eerste hypotheek als zekerheid (${String(LENING.rentePct).replace('.', ',')}% rente, € 12.000 aflossing per jaar). Daarnaast loopt een rekening-courant met de DGA, waarover ${RENTE_RC}% rente wordt berekend.`,
    ],
    organogram: {
      knopen: [
        { id: 'k_coop', soort: 'overig', naam: COOP, toelichting: 'Medisch-specialistisch bedrijf (coöperatie) van zes orthopedisch chirurgen; elk lid heeft een winstaandeel van 1/6. Valt buiten de berekening.' },
        { id: 'k_leden', soort: 'bv', naam: 'Vijf andere praktijk-B.V.\'s', toelichting: 'De andere leden van de coöperatie, elk met een winstaandeel van 1/6' },
      ],
      lijnen: [
        { id: 'l1', van: P, naar: 'k_coop', pct: 16.67, soort: 'aandelen' },
        { id: 'l2', van: 'k_leden', naar: 'k_coop', pct: 83.33, soort: 'aandelen' },
      ],
    },
    structuur: `J.M. Hofstede\n    > 100% J.M. Hofstede Holding B.V.\n        > 100% Hofstede Orthopedie B.V. (praktijk-B.V.)\n            > lid met een winstaandeel van 1/6: ${COOP} (buiten de berekening; zes leden)`,
    leerpunten,
  };
}

/** Waar let je op? Met de bedragen die ZIB zelf berekent (zie voorbeelden.mjs). */
function leerpunten({ model, dossier, zib, euro, berekenZIB }) {
  const r = (id, k) => model.ond.get(id).res[k];
  const p25 = r(P, 2025);
  const pct = (x) => `${Math.round(x * 100)}%`;
  const b = zib.beleid || {};
  const reeks = [2023, 2024, 2025].map((y) => b.perJaar?.[y]);
  const ib = (y) => dossier.ib[y].perOnd;
  const loonReeks = [2023, 2024, 2025].map((y) => (ib(y)[P]?.loon || 0) - (y === 2025 ? ib(y)[P]?.bijtelling || 0 : 0));
  const volgtLoon = reeks.every((x, i) => x === loonReeks[i]);
  const div = [2023, 2024, 2025].map((y) => ib(y)[H]?.dividend || 0);
  const box2 = zib.inkomen?.box2;
  const lening = p25.vorderingen.find((x) => x.id === 'vord_hs_hyp');
  const oprenting = praktijk[2025].odv - praktijk[2024].odv;
  // Ter vergelijking: dezelfde cijfers onder NHG, de normen die de specialist voor a.s.r. volgt. In het a.s.r.-kader zelf
  // rekent ZIB alleen de indicatie; de balanscorrecties en de privélasten staan in de NHG-beoordeling.
  const nhg = berekenZIB({ ...dossier, kader: 'NHG', metNhg: true });
  const nhgP = nhg.ondernemingen.find((a) => a.id === P)?.jaren?.[2025];
  const item = (key) => nhgP?.corr?.items?.find((x) => x.key === key);
  const rc = item('rc');
  const odv = item('odv');
  const hypGecorrigeerd = !!item('leningDGA');
  const melding = (begin) => (nhg.meldingen || []).find((m) => m.tekst.startsWith(begin));
  const rcLast = berekenRC(dossier.rc);
  const leningLast = berekenLeningDirectie(dossier.leningDirectie);
  const svVoor = p25.totalen.balans.EV / p25.totalen.balans.TA;
  return [
    `Hofstede Orthopedie B.V. is een van de zes leden van ${COOP}, het medisch-specialistisch bedrijf van de orthopedisch chirurgen. De coöperatie verdeelt haar winst in gelijke delen over de leden; het winstaandeel van 1/6 is de omzet van de praktijk-B.V. (${euro(winstaandeel(2025))} in 2025, bij een winst van de coöperatie van ${euro(coopWinst[2025])}). De coöperatie valt buiten de berekening, want de praktijk-B.V. heeft er geen zeggenschap over. Ze staat daarom als externe knoop in het organogram. Vraag de ledenovereenkomst op met de winstverdeling en de afspraken bij uittreden.`,
    `a.s.r. laat het inkomen vaststellen door een samenwerkende specialist, die bij een hypotheek met NHG de NHG-normen volgt. InCoyle toont daarom een indicatie volgens de NHG-rekenkern: ${euro(b.indicatie)}.${volgtLoon ? ` Dat is het loon van de DGA uit de praktijk-B.V. (${reeks.map(euro).join(', ')}; 2025 na aftrek van de bijtelling van ${euro(ib(2025)[P].bijtelling)}), maximaal het laatste jaar` : ''}${box2 ? `${volgtLoon ? ',' : ''} plus het gemiddelde dividend dat de holding aan haar uitkeert (${div.map(euro).join(', ')}; gemiddeld ${euro(box2)}).` : '.'} De status blijft attentie tot de inkomensverklaring van de specialist met bedrag, datum en opsteller is geregistreerd.`,
    `In het a.s.r.-kader rekent InCoyle alleen de indicatie; de specialist beoordeelt de balans. Zet je het kader op NHG, dan zie je de correcties die de NHG-normen voorschrijven.${rc ? ` De rekening-courant met de DGA (${euro(-rc.av)} eind 2025, meer dan € 17.500) gaat dan af van de vlottende activa en het eigen vermogen.` : ''}${odv ? ` De oudedagsverplichting (${euro(odv.av)}) is een schuld aan de DGA zelf en telt InCoyle juist op bij het eigen vermogen. Na deze correcties is de solvabiliteit van de praktijk-B.V. eind 2025 ${pct(nhgP.SV)} (zonder correcties ${pct(svVoor)}).` : ''} De oprenting van de oudedagsverplichting (${euro(oprenting)} in 2025) staat onder de pensioenlasten, maar daar gaat geen geld voor de deur uit.`,
    `De praktijk-B.V. heeft de DGA een hypothecaire lening voor haar eigen woning verstrekt (${euro(lening.eind)} eind 2025, ${String(LENING.rentePct).replace('.', ',')}% rente). In de balans staat die onder "vorderingen op DGA hypothecair".${hypGecorrigeerd ? '' : ' Onder NHG ziet InCoyle dat deel als gedekt en corrigeert het niet.'} Het is wel een privéschuld van de aanvrager. Ga na of de lening bij de nieuwe hypotheek wordt afgelost of blijft bestaan.${melding('Lening directie') ? ` Blijft hij bestaan, dan hoort de maandlast van ${euro(leningLast.maandlast)} bij de financiële verplichtingen in privé (zo meldt InCoyle het onder NHG).` : ''}`,
    `Over de rekening-courant betaalt de DGA ${RENTE_RC}% rente; die staat onder de financiële baten van de praktijk-B.V. Op 30 september 2026 staat de rekening-courant op ${euro(praktijk[2026].rc)}.${melding('Maandlast rekening-courant') ? ` Onder NHG neemt InCoyle daarvoor een maandlast van ${euro(rcLast.maandlast)} mee als financiële verplichting in privé.` : ''} Vraag hoe en wanneer de DGA de rekening-courant aflost. Controleer bij een medisch specialist ook de BIG-registratie (in dit dossier staat die bij de controles in de notities op "Ja").`,
  ];
}
