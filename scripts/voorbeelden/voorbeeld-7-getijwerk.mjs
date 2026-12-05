// Fictief dossier 0157. Alle jaarstukken komen uit deze broninvoer in hele euro's.
import { STANDAARD_PERIODEN, kalenderjaar, periode, r100 } from './kern.mjs';
import { hoofduitkomst } from '../../public/js/views/uitkomst.js';
import { licentieSpecificatie } from './periodesplitsing-getijwerk.mjs';

const TOP = 'ond_weide_beheer';
const SYSTEEM = 'ond_weide_systemen';
const SERVICE = 'ond_weide_service';
const PLANNING = 'ond_weide_planning';
const EZ = 'ond_weide_ontwerp_ez';
const BV = 'ond_weide_ontwerp_bv';
const DGA = 'M. Weidekroon';
const FONDS = 'Fictief Transitiefonds Oost B.V.';
const BELONING = 9000;
const jaren = (perioden, fn) => Object.fromEntries(perioden.map((p) => [p.sleutel, fn(p)]));
const naam = (kort) => `Getijwerk ${kort} B.V.`;
const id = (kort) => `ond_weide_${kort}`;
const eigenaar = (ouder, pct = 100) => ({ id: ouder, naam: naam(ouder === TOP ? 'Beheer' : ouder === SYSTEEM ? 'Systemen' : 'Servicegroep'), pct });
const prive = [{ naam: DGA, pct: 100, dga: true }];
const trend = { 2022: 0.88, 2023: 0.95, 2024: 1.00, 2025: 1.09, 2026: 1.12 };

const werkmaatschappijen = [
  // id, naam, hoofdactiviteit, moeder, belang, externe jaaromzet, materiaalquote, fte, materieel
  ['montage', 'Montage', 'Montage van meet- en regelsystemen', SYSTEEM, 100, 3520000, 0.38, 22, 370000],
  ['werkplaats', 'Werkplaats', 'Bouw van testopstellingen en schakelpanelen', SYSTEEM, 100, 2460000, 0.44, 13, 420000],
  ['keuring', 'Keuring', 'Keuring en kalibratie van installaties', SYSTEEM, 80, 1480000, 0.15, 11, 280000],
  ['veldservice', 'Veldservice', 'Storingsdiensten voor industriële installaties', SERVICE, 100, 2100000, 0.22, 15, 240000],
  ['onderhoud', 'Onderhoud', 'Preventief onderhoud aan pompen en afsluiters', SERVICE, 75, 1810000, 0.27, 12, 340000],
  ['kade', 'Kadeservice', 'Onderhoud en inspectie aan kade-installaties', SERVICE, 60, 1270000, 0.29, 8, 320000],
  ['planning', 'Planning', 'Planningssoftware voor servicebedrijven', TOP, 40, 1350000, 0.12, 10, 125000],
  ['data', 'Meetdata', 'Analyse van meetdata voor externe opdrachtgevers', TOP, 30, 1080000, 0.14, 8, 134000],
];

function externeHouder(kort) {
  return kort === 'planning' ? FONDS : `Fictieve Partner ${kort} B.V.`;
}

function houders(kort, ouder, pct) {
  const p = (jaar) => kort === 'planning' && jaar < 2025 ? 100 : pct;
  return (jaar) => [eigenaar(ouder, p(jaar)), ...(p(jaar) < 100 ? [{ naam: externeHouder(kort), pct: 100 - p(jaar) }] : [])];
}

function bedrijf([kort, titel, activiteit, ouder, pct, omzetBasis, materiaalquote, fte, materieel], i) {
  const naamBV = naam(titel);
  return {
    id: id(kort), naam: naamBV, rechtsvorm: 'BV', kvk: `000057${String(i+1).padStart(2, '0')}`,
    activiteit, startdatum: `201${i}-04-01`, adres: `Oefenkade ${12+i}, 0000 ZZ Oefenhaven`,
    medewerkers: fte, sbi: kort === 'planning' || kort === 'data' ? '62.01 Software en gegevensverwerking' : '33.12 Reparatie en onderhoud van machines',
    perioden: STANDAARD_PERIODEN, aandeelhouders: houders(kort, ouder, pct),
    opening: { vaste: { mvaMachines: materieel, mvaOverig: fte*2400 }, wk: { debiteuren: r100(omzetBasis*0.085), voorraden: r100(omzetBasis*materiaalquote*0.12), klCrediteuren: r100(omzetBasis*materiaalquote*0.08) },
      ev: { evKapitaal: 1000 }, liquide: r100(omzetBasis*0.08) },
    leningen: [{ id: 'bank_'+kort, naam: 'Financiering inventaris en machines', key: 'llKrediet', rentePct: 4.3, saldo: r100(materieel*0.5), aflossingPerJaar: r100(materieel*0.065) }],
    kredietLimiet: r100(omzetBasis*0.1), afschrijving: { mvaMachines: 0.14, mvaOverig: 0.20 },
    jaren: jaren(STANDAARD_PERIODEN, (p) => {
      const jaaromzet = omzetBasis*trend[p.sleutel];
      const duur = p.maanden/12;
      const bedrag = (fractie) => r100(jaaromzet*fractie*duur);
      const loon = r100(fte*47600*trend[p.sleutel]*duur);
      return {
        vw: { omzet: bedrag(1), inkoopwaarde: bedrag(materiaalquote), lonen: loon, socialeLasten: r100(loon*0.18), pensioenlasten: r100(loon*0.055),
          huisvesting: bedrag(0.055), autokosten: bedrag(0.032), verkoopkosten: bedrag(0.021), kantoorkosten: bedrag(0.017), algemeneKosten: bedrag(0.039) },
        wk: { voorraden: r100(jaaromzet*materiaalquote*0.13), debiteuren: r100(jaaromzet*0.095), klCrediteuren: r100(jaaromzet*materiaalquote*0.085), klLoonheffing: r100(loon/duur*0.026), klOB: r100(jaaromzet*0.011) },
        investeringen: { mvaMachines: r100(materieel*(p.sleutel===2025 ? 0.31 : 0.13)*duur), mvaOverig: r100(fte*450*duur) },
        dividend: r100(omzetBasis*0.038*trend[p.sleutel]), fte,
      };
    }),
  };
}

function holding(sleutel, titel, kvk, moeder, factureert) {
  const isTop = sleutel===TOP;
  return {
    id: sleutel, naam: naam(titel), rechtsvorm: 'BV', kvk, activiteit: isTop ? 'Groepsbestuur, financiering en deelnemingen' : 'Divisiemanagement en projectcoördinatie',
    sbi: '70.10 Hoofdkantoren', medewerkers: isTop ? 1 : 2, loonAanvrager: isTop, adres: 'Oefenkade 10, 0000 ZZ Oefenhaven',
    startdatum: '2008-01-01', perioden: STANDAARD_PERIODEN, aandeelhouders: isTop ? prive : [eigenaar(moeder)],
    opening: { ev: { evKapitaal: 18000 }, liquide: isTop ? 250000 : 100000 },
    jaren: jaren(STANDAARD_PERIODEN, (p) => {
      const schaal = trend[p.sleutel]*p.maanden/12;
      const fees = factureert.map(([naar, basis]) => ({ soort:'fee', naar, bedrag:r100(basis*schaal), kostenpost:'overigeKosten' }));
      return {
        vw: { ...(isTop ? { salarisDGA:r100(88000*schaal) } : { lonen:r100(104000*schaal) }), socialeLasten:r100((isTop ? 7500 : 18700)*schaal),
          kantoorkosten:r100(8400*schaal), algemeneKosten:r100(11600*schaal) },
        wk: { klLoonheffing:r100(2400*trend[p.sleutel]), klOverig:r100(1700*trend[p.sleutel]) },
        icStromen: fees, ic: Object.fromEntries(fees.map(f=>[f.naar,r100(f.bedrag/p.maanden)])),
        dividend: r100((isTop ? 42000 : 72000)*trend[p.sleutel]), fte: isTop ? 1 : 2,
        ...(isTop ? { bijtelling: r100(6000*p.maanden/12) } : {}),
        ...(isTop && p.sleutel===2025 ? { verkoopDeelnemingen: [{id:PLANNING,pct:60,opbrengst:600000,kosten:12000,datum:'2025-01-01',koper:FONDS}] } : {}),
      };
    }),
  };
}

function ontwerpbureau() {
  const oud = [kalenderjaar(2022), kalenderjaar(2023), periode(2024,'2024-01-01','2024-06-30')];
  const nieuw = [periode(2024,'2024-07-01','2024-12-31'), kalenderjaar(2025), periode(2026,'2026-01-01','2026-09-30','tussentijds')];
  const basis = { adres:'Oefenhof 3, 0000 ZZ Oefenhaven', activiteit:'Ontwerp van hydraulische proefopstellingen', sbi:'71.12 Technisch ontwerp en advies',
    medewerkers:1, afschrijving:{mvaMachines:0.18} };
  const reeks = (per, bv) => jaren(per,p=>{
    const f=trend[p.sleutel]*p.maanden/12;
    return {
      vw:{omzet:r100(147000*f), inkoopwaarde:r100(22000*f), huisvesting:r100(9800*f), algemeneKosten:r100(11000*f), kantoorkosten:r100(4900*f),
        ...(bv ? {salarisDGA:p.sleutel===2024?5400:r100(21600*f), socialeLasten:r100(1900*f),
          ...(p.sleutel===2024?{overigeKosten:BELONING}:{})} : {})},
      wk:{debiteuren:r100(14000*trend[p.sleutel]), klCrediteuren:r100(2600*trend[p.sleutel])},
      investeringen:{mvaMachines:r100(2200*f)}, fte:1, ...(bv?{dividend:p.sleutel===2024?0:9000}:{prive:{opnamen:r100(44000*f)}}),
    };
  });
  return [
    {...basis,id:EZ,naam:'Weidekroon Ontwerpbureau',rechtsvorm:'EZ',kvk:'00005712',startdatum:'2017-02-01',actief:false,
      zibExtra:{einddatum:'2024-06-30'},perioden:oud,opening:{liquide:35000,vaste:{mvaMachines:18000}},jaren:reeks(oud,false)},
    {...basis,id:BV,naam:'Weidekroon Ontwerp B.V.',rechtsvorm:'BV',kvk:'00005713',startdatum:'2024-10-01',startActiviteiten:'2017-02-01',loonAanvrager:true,
      aandeelhouders:prive,perioden:nieuw,inbreng:{soort:'onderneming',van:EZ,kapitaal:100,datum:'2024-07-01'},
      zibExtra:{voortzetting:{soort:'rechtsvormwijziging',voorgangerId:EZ,datum:'2024-07-01',onderbouwd:true,toelichting:'Sluitende slot- en inbrengbalans per 30 juni en 1 juli 2024; notariële oprichting op 1 oktober 2024.'}},
      ibKalender:{2024:{voorbeloning:BELONING}},jaren:reeks(nieuw,true)},
  ];
}

export function voorbeeldGetijwerk() {
  const dochters=werkmaatschappijen.map(bedrijf);
  const systemen=holding(SYSTEEM,'Systemen','00005709',TOP,[[id('montage'),92000],[id('werkplaats'),61000],[id('keuring'),44000]]);
  const service=holding(SERVICE,'Servicegroep','00005710',TOP,[[id('veldservice'),77000],[id('onderhoud'),68000],[id('kade'),54000]]);
  const hoofd=holding(TOP,'Beheer','00005711',null,[[SYSTEEM,64000],[SERVICE,54000]]);
  const rechtenPerioden = [periode(2025,'2024-07-01','2025-12-31'), periode(2026,'2026-01-01','2026-09-30','tussentijds')];
  const rechten = {
    id:id('licenties'), naam:'Weidekroon Licenties B.V.', rechtsvorm:'BV', kvk:'00005714', startdatum:'2024-07-01',
    activiteit:'Exploitatie van ontwerpsoftware via licenties aan externe machinebouwers', sbi:'58.29 Uitgeverijen van software',
    adres:'Oefenhof 3, 0000 ZZ Oefenhaven', perioden:rechtenPerioden, aandeelhouders:prive,
    ibKalender: {
      2024: { loon: 0, dividend: 0 }, 2025: { loon: 0, dividend: 0 }, 2026: { loon: 0, dividend: 6000 },
    },
    opening:{liquide:15000,ev:{evKapitaal:15000}},
    jaren: {
      2025: {
        vw: Object.fromEntries(['omzet', 'uitbesteedWerk', 'kantoorkosten', 'algemeneKosten'].map((post) =>
          [post, licentieSpecificatie.perioden.reduce((totaal, p) => totaal + p.vw[post], 0)])),
        wk: { debiteuren:8600, klCrediteuren:2900 },
      },
      2026: {
        vw: { omzet:55800, uitbesteedWerk:25200, kantoorkosten:4050, algemeneKosten:2790 },
        wk: { debiteuren:8600, klCrediteuren:2900 }, dividend:6000,
      },
    },
  };
  const ondernemingen=[...dochters,systemen,service,hoofd,...ontwerpbureau(),rechten];
  const structuur=[DGA,`    > 100% ${hoofd.naam}`];
  for(const h of [systemen,service]) {
    structuur.push(`        > 100% ${h.naam}`);
    for(const [kort,titel,,moeder,pct] of werkmaatschappijen.filter(x=>x[3]===h.id)) structuur.push(`            > ${pct}% ${naam(titel)}`);
  }
  structuur.push('        > 40% Getijwerk Planning B.V. (tot en met 2024 100%)','        > 30% Getijwerk Meetdata B.V.',
    '    > Weidekroon Ontwerpbureau (eenmanszaak tot en met 30 juni 2024)','    > 100% Weidekroon Ontwerp B.V. (vanaf 1 juli 2024 voor rekening van de B.V.)', '    > 100% Weidekroon Licenties B.V. (zelfstandig sinds 1 juli 2024)');
  const minderheden=werkmaatschappijen.filter(x=>x[4]<100);
  return {
    sleutel:'getijwerk',nummer:'0157',kader:'ABN',label:'ABN AMRO',titel:'Industrieel serviceconcern met deelverkoop en omzetting van het ontwerpbureau',
    alleenBroninvoer:true, jaarstukkenVanaf:2022, persoonlijkRow:{2024:BELONING},
    aanvrager:{voorletters:'M.',achternaam:'Weidekroon',geboortedatum:'1979-04-15',woonplaats:'Oefenhaven'},
    accountant:{naam:'Fictief Oefenkantoor Getij B.V.',plaats:'Oefenhaven',kvk:'00005957',soort:'fictieve opstelling'},
    ondernemingen, structuur:structuur.join('\n'), specificaties:[licentieSpecificatie],
    organogram:{knopen:minderheden.map(([kort])=>({id:'partner_'+kort,soort:'bv',naam:externeHouder(kort)})),
      lijnen:minderheden.map(([kort,,,,pct])=>({id:'partnerlijn_'+kort,van:'partner_'+kort,naar:id(kort),pct:100-pct,soort:'aandelen'})),
      situaties:[{id:'situatie_2024',titel:'31 december 2024',tekst:'Getijwerk Beheer B.V. bezit nog alle aandelen in Getijwerk Planning B.V. Op 1 januari 2025 neemt het externe transitiefonds 60% over.'}]},
    consolidaties:[{moeder:SYSTEEM,leden:[id('montage'),id('werkplaats'),id('keuring')],naam:naam('Systemen')+' en haar drie dochters'}],
    gebeurtenissen:[
      'Op 1 juli 2024 gaan de activiteiten van de eenmanszaak voor rekening van de op te richten Weidekroon Ontwerp B.V. verder. De notariële oprichting volgt op 1 oktober. De slotbalans van de eenmanszaak vormt de openingsbalans van de B.V.',
      'De aanvrager ontvangt € 9.000 voor werkzaamheden in de voorperiode juli tot en met september 2024. Deze vergoeding is als overige kosten verwerkt in het eerste boekjaar van de B.V. en opgenomen in de persoonlijke IB 2024 onder resultaat uit overige werkzaamheden. Het DGA-loon uit de ontwerp-B.V. over oktober tot en met december bedraagt € 5.400.',
      'Op 1 januari 2025 verkoopt Getijwerk Beheer B.V. 60% van Getijwerk Planning B.V. voor € 600.000. De verkoopkosten bedragen € 12.000. Het resterende belang van 40% deelt vanaf 2025 mee in de uitkeringen.',
      'De subgroep Systemen verstrekt naast de enkelvoudige jaarrekeningen een consolidatie. InCoyle bevat voor elke onderneming de enkelvoudige cijfers. Vergelijk de consolidatie afzonderlijk om de eliminaties te controleren.',
      'Weidekroon Licenties B.V. heeft een verlengd eerste boekjaar van 1 juli 2024 tot en met 31 december 2025. De omzet van € 111.600 betreft achttien maanden. De volgende tussentijdse omzet van € 55.800 betreft negen maanden.',
    ],
    leerpunten:({model,zib,euro})=>[
      `De openingsinbreng in Weidekroon Ontwerp B.V. bedraagt ${euro(model.ond.get(EZ).res[2024].ev.eind)}. Vergelijk eigen vermogen, kas en machines met de slotbalans van de eenmanszaak. In 2024 rapporteert elke rechtsvorm zes maanden.`,
      'De € 9.000 voorbeloning zit in het ROW-totaal van de aanvrager over 2024. De vermelding bij de ontwerp-B.V. specificeert dezelfde vergoeding. Het DGA-loon van € 5.400 betreft de drie volgende maanden.',
      `De jaarrekening 2025 van Getijwerk Beheer bevat ${euro(model.ond.get(TOP).res[2025].fr.dnVerkoopResultaat)} verkoopresultaat. Onderscheid dit incidentele resultaat van de terugkerende dividendstroom. In 2024 is het belang in Planning 100%, in 2025 40%.`,
      'Vergelijk de facturen voor managementdiensten tussen de twee divisieholdings en hun dochters. De tegenposten verdwijnen in de consolidatie binnen de subgroep. Het belang van externe aandeelhouders in Getijwerk Keuring bedraagt 20%.',
      `De ABN AMRO-berekening geeft een voorlopig toetsinkomen van ${hoofduitkomst(zib, { berekend: true }).tekst}. Gebruik de administratieve specificatie van Weidekroon Licenties B.V. voor de uitsplitsing van de jaarrekening 2024/2025. De zes maanden in 2024 en de twaalf maanden in 2025 hebben elk een eigen winst-en-verliesrekening en eindbalans. Controleer daarna het effect op de inkomensanalyse.`,
    ],
  };
}
