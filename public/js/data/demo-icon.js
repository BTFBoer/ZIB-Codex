// Oefendossier I. Con: een inkomensanalyse van een groep Britse vennootschappen met echte jaarcijfers en een
// fictieve aanvrager. De cijfers komen uit de jaarrekeningen die de vennootschappen bij Companies House hebben
// gedeponeerd (openbare bron, bedragen in Britse ponden). De aanvrager, zijn belangen en de aanvraag zijn verzonnen;
// de structuur en de percentages zijn een testopzet en geven niet de werkelijke eigendom weer.
//
// In deze oefening geldt elk bedrag uit de Britse jaarrekeningen één op één als eurobedrag.
//
// Kleinere vennootschappen deponeren alleen een balans ("filleted accounts"). Hun resultaat na belasting is afgeleid
// uit de mutatie van de winstreserve plus het uitgekeerde dividend, en staat als totaalpost (nettowinst) in ZIB.
// Garland stelt sinds de overname van IDF (21 oktober 2024) een geconsolideerde jaarrekening op; Protec International
// Holdings consolideert Protec International met haar dochters volgens merger accounting. De geconsolideerde
// dochters staan op geconsolideerd en tellen niet apart mee.

const ID = 'dos_demo_icon';
const NU = '2026-11-27T12:00:00.000Z';
const HERCONTROLE = '2026-12-04T12:00:00.000Z';

/**
 * Bronbedragen in GBP per onderneming en boekjaar (ZIB-jaar = het kalenderjaar waarin het boekjaar eindigt).
 * soort: volledig (met winst-en-verliesrekening), filleted (alleen balans; nettowinst afgeleid) of dormant.
 */
const BRON = {
  icon: {
    2022: {"van":"2022-01-01","tot":"2022-12-31","soort":"filleted","balans":{"voorraden":912934,"debiteuren":1550695,"vordOverig":142368,"vordLatenteBelasting":7250,"liquideMiddelen":762910,"klCrediteuren":852078,"klGroep":1744095,"klVPB":49764,"klLoonheffing":110760,"klOverig":422601,"evKapitaal":400000,"evWinstreserve":-203141},"nettowinst":172753,"fte":10},
    2023: {"van":"2023-01-01","tot":"2023-12-31","soort":"filleted","balans":{"mvaMachines":29635,"voorraden":881536,"debiteuren":1527814,"vordOverig":93115,"liquideMiddelen":2306107,"klCrediteuren":812868,"klGroep":2290994,"klVPB":205800,"klLoonheffing":78122,"klOverig":476623,"vzLatenteBelasting":4940,"evKapitaal":400000,"evWinstreserve":568860},"nettowinst":772001,"fte":14},
    2024: {
      van: '2024-01-01', tot: '2024-12-31', soort: 'volledig',
      balans: {
        ivaGoodwillNietEV: 179292, ivaOverig: 494444, mvaGebouwen: 2781966, mvaMachines: 68296,
        mvaOverig: 17499, fvaDeelnemingen: 60, voorraden: 1809901, debiteuren: 1998493,
        vordOverig: 760336, liquideMiddelen: 1576175, klCrediteuren: 1105850, klGroep: 6304962,
        klVPB: 212287, klLoonheffing: 54664, klOverig: 747840, vzLatenteBelasting: 7671,
        evKapitaal: 400000, evWinstreserve: 853188,
      },
      vw: {
        omzet: 11011943, inkoopwaarde: 7885036, lonen: 1339803, socialeLasten: 150976, pensioenlasten: 78370,
        afschrijvingIVA: 6912, afschrijvingMVA: 49050,
        overigeKosten: 2483276 - 1339803 - 150976 - 78370 - 6912 - 49050,
        bijzondereLasten: 164341, vpb: 194962,
      },
    },
    2025: {
      van: '2025-01-01', tot: '2025-12-31', soort: 'volledig',
      balans: {
        ivaGoodwillNietEV: 166598, ivaOverig: 461111, mvaGebouwen: 2761003, mvaMachines: 39998,
        mvaOverig: 14092, fvaDeelnemingen: 60, voorraden: 1725546, debiteuren: 2060274, vordOverig: 29138,
        vordLatenteBelasting: 1470, liquideMiddelen: 2792820, klCrediteuren: 1056878, klGroep: 5608320,
        klVPB: 215465, klLoonheffing: 69462, klOverig: 3838 + 843302, evKapitaal: 400000, evWinstreserve: 1854845,
      },
      vw: {
        omzet: 12155557, inkoopwaarde: 8755184, lonen: 1470628, socialeLasten: 179077, pensioenlasten: 57105,
        afschrijvingIVA: 46027, afschrijvingMVA: 106859,
        overigeKosten: 2072714 - 1470628 - 179077 - 57105 - 46027 - 106859,
        financieleBaten: 5535, financieleLasten: 3759, vpb: 327778,
      },
      dividend: 0,
    },
  },
  fendwrap: {
    2024: {"van":"2023-11-15","tot":"2024-10-29","soort":"filleted","balans":{"ivaGoodwillNietEV":83333,"ivaOverig":500000,"voorraden":127534,"debiteuren":109432,"vordOverig":102537,"klCrediteuren":600000,"klVPB":23006,"klOverig":247416,"evKapitaal":60,"evWinstreserve":52354},"nettowinst":52354},
    2025: {"van":"2024-10-30","tot":"2025-12-31","soort":"filleted","balans":{"vordGroepKort":60,"evKapitaal":60},"nettowinst":0},
  },
  viking: {
    2022: {"van":"2022-01-01","tot":"2022-12-31","soort":"filleted","balans":{"voorraden":634462,"debiteuren":313015,"vordOverig":1349,"liquideMiddelen":3542834,"klCrediteuren":57339,"klGroep":2506369,"klVPB":26857,"klLoonheffing":83970,"klOverig":214100,"evKapitaal":2,"evWinstreserve":1603023},"nettowinst":537604,"vpb":124111,"fte":38},
    2023: {"van":"2023-01-01","tot":"2023-12-31","soort":"filleted","balans":{"voorraden":533385,"debiteuren":331684,"vordOverig":32064,"liquideMiddelen":5126166,"klCrediteuren":13118,"klGroep":3346025,"klVPB":81993,"klLoonheffing":93621,"klOverig":297496,"evKapitaal":2,"evWinstreserve":2191044},"nettowinst":588021,"vpb":180386,"fte":38},
    2024: {"van":"2024-01-01","tot":"2024-12-31","soort":"filleted","balans":{"voorraden":559110,"debiteuren":480698,"vordGroepKort":2526015,"vordOverig":76197,"liquideMiddelen":134373,"klCrediteuren":61685,"klVPB":315840,"klLoonheffing":120753,"klOverig":380984,"evKapitaal":2,"evWinstreserve":2897129},"nettowinst":706085,"fte":44},
    2025: {"van":"2025-01-01","tot":"2025-12-31","soort":"filleted","balans":{"voorraden":558442,"debiteuren":307097,"vordGroepKort":3056109,"vordOverig":91403,"liquideMiddelen":134693,"klCrediteuren":41483,"klVPB":163711,"klLoonheffing":118878,"klOverig":317741,"evKapitaal":2,"evWinstreserve":3505929},"nettowinst":608800,"fte":47},
  },
  ram: {
    2022: {"van":"2022-01-01","tot":"2022-12-31","soort":"filleted","balans":{"mvaMachines":101815,"voorraden":181006,"debiteuren":205067,"vordGroepKort":100763,"vordOverig":5524,"liquideMiddelen":1293352,"klCrediteuren":2073,"klGroep":2139748,"klVPB":3503,"klOverig":74748,"vzLatenteBelasting":8027,"evKapitaal":1,"evWinstreserve":-340573},"nettowinst":146659,"fte":4},
    2023: {"van":"2023-01-01","tot":"2023-12-31","soort":"filleted","balans":{"mvaMachines":82949,"voorraden":278959,"debiteuren":230337,"vordGroepKort":72656,"vordOverig":1097,"vordLatenteBelasting":3941,"liquideMiddelen":1552505,"klCrediteuren":1816,"klGroep":2201564,"klVPB":45250,"klOverig":138154,"evKapitaal":1,"evWinstreserve":-164341},"nettowinst":176232,"fte":4},
    2024: {"van":"2024-01-01","tot":"2024-12-31","soort":"filleted","balans":{"vordOverig":1,"evKapitaal":1},"nettowinst":164341,"fte":2,"correcties":[{"type":"incidenteleBaat","bedrag":164341,"toelichting":"De activiteiten, bezittingen en schulden zijn per 1 januari 2024 overgedragen aan Icon Protection EMEA Ltd. De stijging van de winstreserve van -€ 164.341 naar nihil komt uit het overdragen van de netto schulden, niet uit de bedrijfsvoering; daarna is de vennootschap slapend."}]},
    2025: {"van":"2025-01-01","tot":"2025-12-31","soort":"dormant","balans":{"vordOverig":1,"evKapitaal":1},"nettowinst":0,"fte":2},
  },
  hardbanding: {
    2022: {"van":"2022-01-01","tot":"2022-12-31","soort":"filleted","balans":{"mvaMachines":5060,"voorraden":383772,"debiteuren":257019,"vordGroepKort":273307,"vordOverig":39037,"liquideMiddelen":243687,"klCrediteuren":30214,"klGroep":44742,"klVPB":28259,"klOverig":28833,"evKapitaal":93,"evWinstreserve":1069741},"fte":7},
    2023: {"van":"2023-01-01","tot":"2023-12-31","soort":"filleted","balans":{"mvaMachines":55903,"voorraden":449736,"debiteuren":281191,"vordGroepKort":273307,"vordOverig":61083,"liquideMiddelen":414702,"klCrediteuren":16771,"klGroep":166214,"klVPB":6425,"klOverig":194926,"evKapitaal":93,"evWinstreserve":1151493},"nettowinst":81752,"fte":6},
    2024: {"van":"2024-01-01","tot":"2024-12-31","soort":"filleted","balans":{"mvaMachines":83538,"voorraden":352091,"debiteuren":216634,"vordGroepKort":273307,"vordOverig":55926,"liquideMiddelen":622639,"klCrediteuren":53245,"klGroep":83144,"klVPB":7864,"klOverig":257167,"evKapitaal":93,"evWinstreserve":1202622},"nettowinst":51129,"fte":6},
    2025: {"van":"2025-01-01","tot":"2025-12-31","soort":"filleted","balans":{"mvaMachines":60039,"voorraden":389511,"debiteuren":411846,"vordGroepKort":273307,"vordOverig":42434,"liquideMiddelen":315827,"klCrediteuren":49373,"klGroep":35514,"klVPB":24927,"klOverig":123163,"evKapitaal":93,"evWinstreserve":1259894},"nettowinst":57272,"fte":6},
  },
  idf: {
    2022: {"van":"2022-01-01","tot":"2022-12-31","soort":"filleted","balans":{"mvaMachines":90805,"voorraden":190085,"debiteuren":242914,"liquideMiddelen":307049,"klCrediteuren":254181,"klOverig":98750,"evKapitaal":4,"evWinstreserve":477918},"fte":6},
    2023: {"van":"2023-01-01","tot":"2023-12-31","soort":"filleted","balans":{"mvaMachines":85115,"voorraden":253731,"debiteuren":351182,"vordOverig":32511,"liquideMiddelen":456949,"klCrediteuren":214541,"klVPB":89473,"klLoonheffing":53389,"klOverig":150912,"vzLatenteBelasting":21180,"evKapitaal":4,"evWinstreserve":649989},"nettowinst":262071,"fte":6,"dividend":90000},
    2024: {"van":"2024-01-01","tot":"2024-10-20","soort":"filleted","balans":{"mvaMachines":152696,"voorraden":233288,"debiteuren":435389,"vordOverig":39939,"liquideMiddelen":600346,"klCrediteuren":308771,"klVPB":75365,"klLoonheffing":27446,"klOverig":97275,"vzLatenteBelasting":38093,"evKapitaal":4,"evWinstreserve":914704},"nettowinst":264715,"fte":10},
    2025: {"van":"2024-10-21","tot":"2025-12-31","soort":"filleted","balans":{"mvaMachines":105517,"voorraden":222959,"debiteuren":843033,"vordOverig":62762,"liquideMiddelen":955600,"klCrediteuren":90562,"klGroep":11300,"klVPB":199402,"klLoonheffing":127255,"klOverig":264778,"vzLatenteBelasting":25601,"evKapitaal":4,"evWinstreserve":1470969},"nettowinst":556265,"fte":11},
  },
  garland: {
    2022: {"van":"2022-01-01","tot":"2022-12-31","soort":"volledig","balans":{"mvaGebouwen":4041107,"mvaMachines":51628,"mvaOverig":37671,"fvaLatenteBelasting":6762284,"voorraden":3050830,"debiteuren":2589872,"vordGroepKort":11108525,"vordOverig":547747,"liquideMiddelen":8173672,"klCrediteuren":215431,"klVPB":1182847,"klLoonheffing":126359,"klOverig":28473295,"vzGarantie":81344,"evKapitaal":902035,"evWinstreserve":5382025},"vw":{"omzet":26711567,"inkoopwaarde":6232094,"verkoopkosten":14646964,"algemeneKosten":4875179,"overigeOpbrengsten":43056,"financieleLasten":2734,"vpb":-288354},"fte":51},
    2023: {"dividend":0,"van":"2023-01-01","tot":"2023-12-31","soort":"volledig","balans":{"mvaGebouwen":3932715,"mvaMachines":36291,"mvaOverig":24328,"fvaLatenteBelasting":8146281,"voorraden":3065336,"debiteuren":2197391,"vordGroepKort":15318027,"vordOverig":721677,"liquideMiddelen":10898338,"klCrediteuren":83864,"klVPB":152149,"klLoonheffing":370346,"klOverig":36671842,"vzGarantie":124817,"evKapitaal":902035,"evWinstreserve":6035331},"vw":{"omzet":24963438,"inkoopwaarde":4983756,"verkoopkosten":17482366,"algemeneKosten":1831324,"overigeOpbrengsten":140209,"financieleLasten":14978,"vpb":137917},"fte":52},
    2024: {"dividend":0,"van":"2024-01-01","tot":"2024-12-31","soort":"volledig","basis":"geconsolideerd","balans":{"ivaGoodwillNietEV":1584194,"mvaGebouwen":1111521,"mvaMachines":156943,"mvaOverig":21749,"fvaLatenteBelasting":8462780,"voorraden":2427407,"onderhandenWerk":60516,"debiteuren":3730045,"vordGroepKort":16340653,"vordOverig":770116,"liquideMiddelen":12895003,"klCrediteuren":435427,"klGroep":2526012,"klVPB":764364,"klLoonheffing":955467,"klOverig":35536283,"llLeningen":100000,"vzGarantie":133594,"vzLatenteBelasting":36060,"evKapitaal":902035,"evWinstreserve":6171685},"vw":{"omzet":27329584,"inkoopwaarde":4121073,"verkoopkosten":19499651,"algemeneKosten":3804432,"overigeOpbrengsten":277146,"financieleBaten":171448,"financieleLasten":155,"vpb":216512},"fte":67},
    2025: {"dividend":0,"van":"2025-01-01","tot":"2025-12-31","soort":"volledig","basis":"geconsolideerd","balans":{"ivaGoodwillNietEV":1511521,"ivaOverig":186475,"mvaGebouwen":1076432,"mvaMachines":171909,"mvaOverig":636386,"fvaLatenteBelasting":8037697,"voorraden":1796373,"onderhandenWerk":58516,"debiteuren":4275278,"vordGroepKort":23831182,"vordOverig":2249914,"liquideMiddelen":8269664,"klCrediteuren":441060,"klGroep":3056272,"klVPB":199402,"klLoonheffing":715129,"klOverig":40234604,"vzGarantie":137816,"vzLatenteBelasting":25601,"evKapitaal":902035,"evWinstreserve":6389428},"vw":{"omzet":32020678,"inkoopwaarde":12143216,"verkoopkosten":17733184,"algemeneKosten":1887863,"financieleBaten":184303,"financieleLasten":81119,"vpb":141856},"fte":70},
  },
  protecholdings: {
    2022: {"van":"2022-01-01","tot":"2022-12-31","soort":"volledig","basis":"geconsolideerd (Protec International met dochters)","balans":{"mvaGebouwen":6383584,"mvaMachines":3990256,"mvaOverig":163408,"voorraden":4383980,"debiteuren":4590729,"vordOverig":851304,"liquideMiddelen":3058028,"klKrediet":411876,"klCrediteuren":1609264,"klVPB":595626,"klLoonheffing":557412,"klAflossing":668060,"klOverig":2587620,"llKrediet":3600296,"llLeningen":1438732,"vzLatenteBelasting":745205,"evKapitaal":440528,"evAgio":308768,"evOverig":46500,"evWinstreserve":10411402},"vw":{"omzet":26296264,"inkoopwaarde":18905930,"algemeneKosten":4246390,"overigeOpbrengsten":44284,"financieleBaten":5613,"financieleLasten":333429,"vpb":223144},"fte":81,"dividend":773691},
    2023: {"van":"2023-01-01","tot":"2023-12-31","soort":"volledig","basis":"geconsolideerd (Protec International met dochters)","balans":{"mvaGebouwen":6253271,"mvaMachines":3481200,"mvaOverig":245858,"voorraden":4908880,"debiteuren":5130098,"vordOverig":361662,"liquideMiddelen":3360275,"klKrediet":411876,"klCrediteuren":1823698,"klVPB":276083,"klLoonheffing":636128,"klAflossing":635555,"klOverig":1622708,"llKrediet":3180391,"llLeningen":803815,"vzLatenteBelasting":704465,"evKapitaal":440528,"evAgio":308768,"evOverig":46500,"evWinstreserve":12850729},"vw":{"omzet":28274542,"inkoopwaarde":18734914,"algemeneKosten":4912447,"overigeOpbrengsten":28462,"financieleBaten":42095,"financieleLasten":432468,"vpb":668805},"fte":90,"dividend":1157138},
    2024: {"van":"2024-01-01","tot":"2024-12-31","soort":"volledig","basis":"geconsolideerd","balans":{"mvaGebouwen":7135013,"mvaMachines":2941367,"mvaOverig":271161,"voorraden":5024280,"debiteuren":5364916,"vordOverig":854798,"liquideMiddelen":3730936,"klKrediet":545726,"klCrediteuren":1203111,"klVPB":356843,"klLoonheffing":592556,"klAflossing":556475,"klOverig":1131227,"llKrediet":3030632,"llLeningen":334653,"vzLatenteBelasting":633226,"evKapitaal":440528,"evAgio":308768,"evOverig":46500,"evWinstreserve":16142226},"vw":{"omzet":29063466,"inkoopwaarde":18517333,"algemeneKosten":5615947,"overigeOpbrengsten":6360,"financieleBaten":104382,"financieleLasten":337368,"vpb":1212063},"fte":93,"dividend":200000},
    2025: {"van":"2025-01-01","tot":"2025-12-31","soort":"volledig","basis":"geconsolideerd","balans":{"ivaOverig":18420,"mvaMachines":2502912,"mvaOverig":943071,"voorraden":5486174,"debiteuren":6125614,"vordGroepKort":125777,"vordOverig":1419869,"liquideMiddelen":5819109,"klCrediteuren":1280554,"klLoonheffing":397720,"klAflossing":335343,"klOverig":1230971,"llLeningen":144927,"vzLatenteBelasting":660775,"evKapitaal":440528,"evAgio":308768,"evOverig":46500,"evWinstreserve":17594860},"vw":{"omzet":32712006,"inkoopwaarde":20630096,"algemeneKosten":6239622,"overigeOpbrengsten":50,"financieleBaten":93356,"financieleLasten":142001,"vpb":279734},"fte":96,"dividend":350000},
  },
  protec: {
    2022: {"van":"2022-01-01","tot":"2022-12-31","soort":"filleted","basis":"enkelvoudig","balans":{"mvaGebouwen":6383585,"mvaMachines":372002,"mvaOverig":124099,"fvaDeelnemingen":101,"voorraden":3534994,"debiteuren":4441908,"vordGroepKort":1438333,"vordOverig":764753,"liquideMiddelen":2168595,"klKrediet":411876,"klCrediteuren":649005,"klVPB":595626,"klLoonheffing":351937,"klAflossing":117366,"klOverig":2414383,"llKrediet":3600296,"llLeningen":221987,"vzLatenteBelasting":109770,"evKapitaal":440528,"evAgio":308768,"evOverig":46500,"evWinstreserve":9960328},"nettowinst":2880347},
    2023: {"van":"2023-01-01","tot":"2023-12-31","soort":"filleted","basis":"enkelvoudig","balans":{"mvaGebouwen":6253271,"mvaMachines":343490,"mvaOverig":215449,"fvaDeelnemingen":101,"voorraden":3822938,"debiteuren":5036439,"vordGroepKort":1593743,"vordOverig":273111,"liquideMiddelen":2117507,"klKrediet":411876,"klCrediteuren":931507,"klGroep":882945,"klLoonheffing":346285,"klAflossing":93258,"klOverig":1434851,"llKrediet":3180391,"llLeningen":128979,"vzLatenteBelasting":141179,"evKapitaal":440528,"evAgio":308768,"evOverig":46500,"evWinstreserve":11308982},"nettowinst":2505792},
    2024: {"van":"2024-01-01","tot":"2024-12-31","soort":"volledig","basis":"enkelvoudig","balans":{"mvaGebouwen":7135015,"mvaMachines":368249,"mvaOverig":251879,"fvaDeelnemingen":101,"voorraden":3780935,"debiteuren":5324244,"vordGroepKort":1683090,"vordOverig":766816,"liquideMiddelen":2000693,"klKrediet":545726,"klCrediteuren":626018,"klGroep":1389071,"klLoonheffing":214952,"klAflossing":98128,"klOverig":999347,"llKrediet":3030632,"llLeningen":118165,"vzLatenteBelasting":172695,"evKapitaal":440528,"evAgio":308768,"evOverig":46500,"evWinstreserve":13320492},"vw":{"omzet":28872741,"inkoopwaarde":21539093,"algemeneKosten":4368984,"financieleBaten":239312,"financieleLasten":259386,"vpb":733080},"fte":38},
    2025: {"van":"2025-01-01","tot":"2025-12-31","soort":"volledig","basis":"enkelvoudig","balans":{"ivaOverig":18420,"mvaMachines":446733,"mvaOverig":577407,"fvaDeelnemingen":101,"voorraden":4320157,"debiteuren":6096602,"vordGroepKort":1931594,"vordOverig":930871,"liquideMiddelen":3689116,"klCrediteuren":584730,"klGroep":2706562,"klLoonheffing":180999,"klAflossing":119105,"klOverig":1041207,"llLeningen":144927,"vzLatenteBelasting":209121,"evKapitaal":440528,"evAgio":308768,"evOverig":46500,"evWinstreserve":12228554},"vw":{"omzet":32462980,"inkoopwaarde":23923536,"algemeneKosten":4992335,"financieleBaten":54772,"financieleLasten":80983,"vpb":551511},"fte":41,"dividend":7770000},
  },
};

/** Neemt de bronbedragen één op één over in het oefendossier. */
function jaar(b) {
  const j = { status: 'definitief', balans: { ...b.balans } };
  const kalender = b.van === `${b.tot.slice(0, 4)}-01-01` && b.tot.endsWith('-12-31');
  if (!kalender) { j.van = b.van; j.tot = b.tot; }
  if (b.vw || b.fte !== undefined) j.vw = { ...b.vw, ...(b.fte !== undefined ? { fte: b.fte } : {}) };
  if (b.nettowinst !== undefined) {
    j.bzi = { nettowinst: b.nettowinst };
    if (b.vpb !== undefined) {
      j.bzi.vpb = b.vpb;
      j.bzi.resultaatVoorBelasting = b.nettowinst + b.vpb;
    }
  }
  if (b.dividend !== undefined) j.div = { dividenduitkering: b.dividend };
  if (b.correcties) j.winstCorrecties = b.correcties.map((c) => ({ ...c }));
  return j;
}
const jaren = (key) => Object.fromEntries(Object.entries(BRON[key] || {}).map(([y, b]) => [y, jaar(b)]));

const ONDERNEMINGEN = [
  { id: "ond_icon_emea", naam: "Icon Protection Emea Ltd", rechtsvorm: "BV", kvk: "00441508", sbi: "46.73 – Groothandel in hout, sanitair en overige bouwmaterialen.", activiteit: "Groothandel in hout, sanitair en overige bouwmaterialen.", startdatum: "2013-01-30", aandeelPct: 100, direct: true, land: "NL", belastingplichtig: "NL", actief: true, meenemen: true, beroepsgroep: "overig", zeggenschap: true, medewerkers: 24, jaren: jaren('icon') },
  { id: "ond_garland", naam: "The Garland Company UK Ltd", rechtsvorm: "BV", kvk: "04339745", sbi: "46.13 – Handelsbemiddeling in hout en bouwmaterialen.", activiteit: "Handelsbemiddeling in hout en bouwmaterialen.", startdatum: "2001-12-13", aandeelPct: 50, direct: true, land: "NL", belastingplichtig: "NL", actief: true, meenemen: true, beroepsgroep: "overig", jaren: jaren('garland') },
  { id: "ond_viking", naam: "The Viking Products Group UK Ltd", rechtsvorm: "BV", kvk: "11079793", sbi: "46.13 – Handelsbemiddeling in hout en bouwmaterialen.", activiteit: "Handelsbemiddeling in hout en bouwmaterialen.", startdatum: "2017-11-23", aandeelPct: 50, direct: true, land: "NL", belastingplichtig: "NL", actief: true, meenemen: true, beroepsgroep: "overig", jaren: jaren('viking') },
  { id: "ond_ramboard", naam: "RAM Board UK Ltd", rechtsvorm: "BV", kvk: "09328439", sbi: "", activiteit: "Holding", startdatum: "2014-11-16", aandeelPct: 50, direct: true, land: "NL", belastingplichtig: "NL", actief: false, meenemen: false, beroepsgroep: "overig", jaren: jaren('ram') },
  { id: "ond_idf", naam: "Insulation, Design and Fabrications Ltd", rechtsvorm: "BV", kvk: "10931254", sbi: "43.91 – Dakdekken en bouwen van dakconstructies", activiteit: "43.91 – Dakdekken en bouwen van dakconstructies", startdatum: "", startActiviteiten: "2017-08-24", aandeelPct: 100, direct: false, parentId: "ond_garland", land: "NL", belastingplichtig: "NL", actief: true, meenemen: true, beroepsgroep: "overig", geconsolideerd: true, jaren: jaren('idf') },
  { id: "ond_hardbanding", naam: "Hardbanding Solutions (Europe) Ltd", rechtsvorm: "BV", kvk: "00404792", sbi: "SBI 82.99 – Overige zakelijke dienstverlening", activiteit: "Overige zakelijke dienstverlening", startdatum: "2011-08-04", aandeelPct: 50, direct: true, land: "NL", belastingplichtig: "NL", actief: true, meenemen: true, beroepsgroep: "overig", jaren: jaren('hardbanding') },
  { id: "ond_protec_groep", naam: "Protec Group Holding Company Ltd", rechtsvorm: "BV", kvk: "17411338", sbi: "64.20 - Financiële holdings\n74.90 - Overige specialistische zakelijke dienstverlening", activiteit: "Financiële holdings", startdatum: "2026-08-20", aandeelPct: 50, direct: true, land: "NL", belastingplichtig: "NL", actief: true, meenemen: true, beroepsgroep: "overig", startActiviteiten: "1998-12-21", jaren: {} },
  { id: "ond_protec_holdings", naam: "Protec International Holdings Ltd.", rechtsvorm: "BV", kvk: "16137515", sbi: "SBI 64.30 – Beleggingsinstellingen in financiële activa", activiteit: "Beleggingsinstellingen in financiële activa", startdatum: "2024-12-16", aandeelPct: 100, direct: false, parentId: "ond_protec_groep", land: "NL", belastingplichtig: "NL", actief: true, meenemen: true, beroepsgroep: "overig", startActiviteiten: "1998-12-21", jaren: jaren('protecholdings') },
  { id: "ond_protec", naam: "Protec International Ltd", rechtsvorm: "BV", kvk: "03686287", sbi: "46.13 Handelsbemiddeling in hout en bouwmaterialen.\n46.18 Handelsbemiddeling gespecialiseerd in andere goederen.", activiteit: "Handelsbemiddeling", startdatum: "1998-12-21", aandeelPct: 100, direct: false, parentId: "ond_protec_holdings", land: "NL", belastingplichtig: "NL", actief: true, meenemen: true, beroepsgroep: "overig", geconsolideerd: true, jaren: jaren('protec') },
  { id: "ond_fendwrap", naam: "Fendwrap Global Ltd", rechtsvorm: "BV", kvk: "15287659", sbi: "46.76 – Groothandel in overige intermediaire producten", activiteit: "Groothandel in overige intermediaire producten", startdatum: "2023-11-15", aandeelPct: 100, direct: false, parentId: "ond_icon_emea", land: "NL", belastingplichtig: "NL", actief: false, meenemen: false, beroepsgroep: "overig", jaren: jaren('fendwrap') },
];

/** Benodigde stukken: de aanvrager heeft de privéstukken en de kwartaalstukken uitgezet (Britse vennootschappen). */
const DOCUMENTCONTROLE = {"prive:ib_aangifte:2025":{"benodigd":false},"prive:ib_aangifte:2024":{"benodigd":false},"prive:ib_aangifte:2023":{"benodigd":false},"prive:ib_aanslag:2025":{"benodigd":false},"prive:ib_aanslag:2024":{"benodigd":false},"prive:vgi:2024":{"benodigd":false},"prive:vgi:2023":{"benodigd":false},"prive:loonstrook":{"benodigd":false},"prive:loonstrook_dec":{"benodigd":false},"prive:uwv":{"benodigd":false},"prive:organogram":{"benodigd":false},"ond:ond_icon_emea:tussentijds:2026-09-30":{"benodigd":false},"ond:ond_icon_emea:kvk":{"benodigd":false},"ond:ond_garland:tussentijds:2026-09-30":{"benodigd":false},"ond:ond_garland:kvk":{"benodigd":false},"ond:ond_viking:tussentijds:2026-09-30":{"benodigd":false},"ond:ond_viking:ob_aangifte:2026-Q1":{"benodigd":false},"ond:ond_viking:ob_aangifte:2026-Q2":{"benodigd":false},"ond:ond_viking:ob_aangifte:2026-Q3":{"benodigd":false},"ond:ond_viking:kvk":{"benodigd":false},"ond:ond_ramboard:tussentijds:2026-09-30":{"benodigd":false},"ond:ond_ramboard:ob_aangifte:2026-Q1":{"benodigd":false},"ond:ond_ramboard:ob_aangifte:2026-Q2":{"benodigd":false},"ond:ond_ramboard:ob_aangifte:2026-Q3":{"benodigd":false},"ond:ond_ramboard:kvk":{"benodigd":false},"ond:ond_idf:tussentijds:2026-09-30":{"benodigd":false},"ond:ond_idf:ob_aangifte:2026-Q1":{"benodigd":false},"ond:ond_idf:ob_aangifte:2026-Q2":{"benodigd":false},"ond:ond_idf:ob_aangifte:2026-Q3":{"benodigd":false},"ond:ond_idf:kvk":{"benodigd":false},"ond:ond_hardbanding:tussentijds:2026-09-30":{"benodigd":false},"ond:ond_hardbanding:ob_aangifte:2026-Q1":{"benodigd":false},"ond:ond_hardbanding:ob_aangifte:2026-Q2":{"benodigd":false},"ond:ond_hardbanding:ob_aangifte:2026-Q3":{"benodigd":false},"ond:ond_hardbanding:kvk":{"benodigd":false},"ond:ond_protec_groep:kvk":{"benodigd":false},"ond:ond_protec_holdings:kvk":{"benodigd":false},"ond:ond_protec:tussentijds:2026-09-30":{"benodigd":false},"ond:ond_protec:ob_aangifte:2026-Q1":{"benodigd":false},"ond:ond_protec:ob_aangifte:2026-Q2":{"benodigd":false},"ond:ond_protec:ob_aangifte:2026-Q3":{"benodigd":false},"ond:ond_protec:kvk":{"benodigd":false},"ond:ond_fendwrap:tussentijds:2026-09-30":{"benodigd":false},"ond:ond_fendwrap:ob_aangifte:2026-Q1":{"benodigd":false},"ond:ond_fendwrap:ob_aangifte:2026-Q2":{"benodigd":false},"ond:ond_fendwrap:ob_aangifte:2026-Q3":{"benodigd":false},"ond:ond_fendwrap:kvk":{"benodigd":false},"ond:ond_protec_groep:tussentijds:2026-09-30":{"benodigd":false},"ond:ond_protec_holdings:jaarrekening:2024":{"benodigd":false},"ond:ond_protec_holdings:tussentijds:2026-09-30":{"benodigd":false},"ond:ond_fendwrap:jaarrekening:2023":{"benodigd":false}};
const DOCUMENTREGELS = [{"id":"regel_demo_icon_jaarrekening_2022","sectie":"ond:ond_icon_emea","categorie":"overig","naam":"Jaarrekening 2022 (definitief)"}];

export function iconRecords() {
  return [{
    id: ID, type: 'dossier', nummer: 'ZIB-2026-0156', soort: 'ANALYSE', kader: 'NHG', metNhg: true,
    demo: true, groepsvoorbeeld: true, status: 'beoordeling_1', statusDatum: NU, niveau: 'Top', weergave: 'viiz',
    behandelaar: 'A. de Groot', advieskantoorId: 'adv_demo_vandijk', datumAanvraag: '2026-11-27', berekeningsdatum: '2026-12-04',
    label: 'Groep Britse vennootschappen (Companies House)', leningnummer: '', uitersteDatum: '', spoed: false,
    aanvrager: { voorletters: 'I.', tussenvoegsel: '', achternaam: 'Con', geslacht: 'M',
      geboorteplaats: 'Voorbeeldstad', straat: 'Voorbeeldstraat', huisnummer: '1', postcode: '1000 AA', woonplaats: 'Amsterdam' },
    instellingen: { controlejaar: true, box2Route: 'route1' },
    loondienst: {},
    ondernemingen: ONDERNEMINGEN.map((o) => structuredClone(o)),
    ib: {
      2023: { perOnd: { ond_garland: { dividend: 0 } } },
      2024: { perOnd: { ond_garland: { dividend: 0 } } },
      2025: { perOnd: { ond_garland: { dividend: 0 }, ond_icon_emea: { dividend: 0 } } },
    },
    broncontrole: { specificaties: [{
      ondId: 'ond_garland', tab: 'ib', titel: 'Privédividend uit gewone aandelen',
      bron: { bestand: 'The Garland Company UK Limited, Annual Reports 2023, 2024 en 2025',
        locatie: 'pdf-p. 5 van elk verslag. Aandelenklassen en mutaties van de winstreserve op pdf-p. 24, 33 en 34 respectievelijk.' },
      toelichting: 'De vennootschap had uitsluitend gewone aandelen. Het bestuur vermeldt voor elk kalenderjaar dat daarop geen dividend is betaald. Daarmee is ook de uitkering aan de aanvrager uit deze vennootschap nihil.',
      posten: [2023, 2024, 2025].map(jaar => ({ post: 'Bruto ontvangen dividend', periode: String(jaar), bedrag: 0 })),
    }, {
      ondId: 'ond_icon_emea', tab: 'ib', titel: 'Privédividend uit gewone aandelen',
      bron: { bestand: 'Icon Protection EMEA Limited, jaarrekening 2025, Companies House SC441508',
        locatie: 'pdf-p. 5 en 23, bestuursverslag en noot 20. Ondertekend op 30 november en gedeponeerd op 1 december 2026.' },
      toelichting: 'Het bestuur bevestigt dat de vennootschap in kalenderjaar 2025 geen gewoon dividend heeft betaald. De kapitaaltoelichting vermeldt uitsluitend gewone aandelen.',
      posten: [{ post: 'Bruto ontvangen dividend', periode: '2025', bedrag: 0 }],
    }] },
    notities: {
      algemeen: "Oefendossier: inkomensanalyse van een groep van tien Britse vennootschappen met echte jaarcijfers en een fictieve aanvrager. De cijfers komen uit de jaarrekeningen bij Companies House (openbare bron). Voor deze oefening behandelt InCoyle alle tien ondernemingen als Nederlandse BV’s met Nederlandse vestiging en belastingplicht. De land- en rechtsvormcontroles tonen daardoor de uitkomst van die fictieve aanname. De aanvrager, zijn belangen en de aanvraag zijn verzonnen; de structuur is een testopzet en geeft niet de werkelijke eigendom weer.\n\nStructuur (testopzet)\n- 100% Icon Protection EMEA Ltd (met zeggenschap), met daaronder 100% Fendwrap Global Ltd\n- 50% The Garland Company UK Ltd, met daaronder 100% Insulation, Design and Fabrications Ltd (IDF)\n- 50% The Viking Products Group UK Ltd\n- 50% RAM Board UK Ltd\n- 50% Hardbanding Solutions (Europe) Ltd\n- 50% Protec Group Holding Company Ltd (opgericht 20-08-2026), met daaronder 100% Protec International Holdings Ltd en 100% Protec International Ltd\n\nCijfers\n- In deze oefening nemen we de bedragen uit de Britse jaarrekeningen één op één over als eurobedragen. Een bronbedrag van £ 100 staat in InCoyle als € 100.\n- Een volledige winst-en-verliesrekening is er van Garland, de Protec-groep en Icon Protection EMEA (2025 met vergelijkende cijfers over 2024). Voor de overige vennootschappen en eerdere jaren van Icon bevat het dossier alleen een balans (\"filleted accounts\"). Hun resultaat na belasting is afgeleid uit de mutatie van de winstreserve plus het uitgekeerde dividend, en staat als totaalpost in InCoyle.\n- Garland: 2022 en 2023 enkelvoudig; 2024 en 2025 geconsolideerd, met IDF vanaf de overname op 21-10-2024. IDF staat daarom op geconsolideerd en telt niet apart mee.\n- Protec: één groep (Protec International met haar productie- en recyclingdochters). 2022 en 2023 komen uit de geconsolideerde jaarrekening van Protec International, 2024 en 2025 uit die van Protec International Holdings (merger accounting na de reorganisatie van 9-4-2025). Protec International staat op geconsolideerd.\n- Icon Protection EMEA heeft de enkelvoudige jaarrekening over 2025 op 1 december 2026 gedeponeerd. In de herberekening van 4 december zijn ook de vergelijkende cijfers voor 2024 verwerkt.\n- RAM Board (per 1-1-2024) en Fendwrap (per 30-10-2024) hebben hun activiteiten overgedragen aan Icon en zijn daarna slapend. Ze tellen niet mee; hun activiteiten zitten in de cijfers van Icon.\n- Protec Group Holding is in 2026 opgericht boven een bestaande groep. De startdatum van de activiteiten is die van Protec International (1998).\n\nWaar let je op?\n- Voor Garland is het uitbetaalde gewone dividend over 2023, 2024 en 2025 nihil. Voor Icon geldt dit voor 2025. De persoonlijke loonopgaven en IB-aangiften ontbreken. De loon- en dividendroutes blijven open waar het kader bedragen van de aanvrager nodig heeft.\n- Bij de belangen van 50% heeft de aanvrager geen zeggenschap, dus niet-uitgekeerde winst (box 2, route 2) telt niet mee. Bij Icon (100%) bedraagt de nettowinst over 2025 € 1.001.657. Het persoonlijk ontvangen inkomen moet afzonderlijk worden onderbouwd.\n- Garland (NHG): de current ratio over 2025 is 0,40 (norm 1,00) en de solvabiliteit na correcties -125,14%; daarmee is het inkomen volgens NHG niet bestendig. Het eigen vermogen bestaat vooral uit een latente belastingvordering en goodwill; daartegenover staan pensioen- en LTIP-verplichtingen van € 37,8 mln (2025) onder de kortlopende schulden.\n- De definitieve jaarrekening 2025 van Icon Protection EMEA staat bij Documenten. De groepsmaatschappijen en bestuurders in de jaarrekening zijn de werkelijke partijen bij de deponering.\n- Veel beleidsprofielen eisen een minimale inschrijvingsduur per vennootschap; de holdings van 2024 en 2026 voldoen daar niet aan. Venn accepteert maximaal één holding en één werkmaatschappij.\n- Wil je de inkomensroutes testen, vul dan bij IB-aangifte het loon of dividend van de aanvrager in, of zet zeggenschap aan bij een belang waar de aanvrager die aantoonbaar heeft.\n\nWerkwijze: de cijfers zijn afgelezen van de gescande jaarrekeningen en door een tweede lezer nagerekend. Alle balansen sluiten, en de volledige winst-en-verliesrekeningen sluiten aan op het gepubliceerde resultaat.",
      financieelOnderneming: {
    ond_icon_emea: "Companies House, SC441508. De enkelvoudige jaarrekening 2025 met vergelijkende cijfers 2024 is op 30 november 2026 geautoriseerd en namens de directie getekend door S. Sibits. De verklaring van Azets Audit Services van dezelfde datum is ondertekend door Claire Clift. Depot op 1 december 2026. De W&V op p. 7 sluit in 2024 op £ 284.328 en in 2025 op £ 1.001.657. De eenmalige kwijtschelding van een groepsvordering in 2024 bedraagt £ 164.341 (noten 4 en 24). Deze bijzondere last staat eenmaal in de W&V. De bron onderbouwt geen fiscale terugtelling. Voor de InCoyle-indeling zijn lonen, sociale lasten, pensioen en afschrijvingen afzonderlijk getoond. De resterende bedrijfskosten sluiten de op p. 7 vermelde brutowinst aan op de operationele winst. Gemiddeld 23 medewerkers in 2024 en 24 in 2025 (noot 6, personen). De directie vermeldt op p. 2 dat in 2025 geen gewoon dividend is betaald. Noot 7 vermeldt geen directiebeloning. Voor de fictieve aanvrager is geen persoonlijke loon- of dividendopgave beschikbaar. De balans op p. 8 en noten 11–21 sluiten in 2025 op £ 10.052.110, met £ 2.254.845 eigen vermogen. Voor 2022 en 2023 is de winst afgeleid uit de eerder gedeponeerde verkorte jaarstukken.",
    ond_garland: "Volledige gecontroleerde jaarrekening. 2022 en 2023 enkelvoudig; 2024 en 2025 geconsolideerd met IDF, overgenomen op 21-10-2024 voor € 2.530.330 (goodwill in de groep € 1.615.621). Resultaat na belasting: 2022 € 1.286.006, 2023 € 653.306, 2024 € 136.355, 2025 € 217.743. Grote koersresultaten in de bedrijfskosten: 2022 verlies € 2.265.374, 2023 winst € 1.359.068, 2024 verlies € 462.472, 2025 winst € 2.252.027. De overige schulden bevatten pensioentoezeggingen en LTIP-verplichtingen; daartegenover staat een latente belastingvordering. Het bedrijfspand is in 2024 verkocht.",
    ond_idf: "Geconsolideerd in Garland vanaf de overname op 21-10-2024; telt niet apart mee. Filleted accounts; het boekjaar 2024 loopt tot en met 20-10-2024 en het boekjaar 2025 van 21-10-2024 tot en met 31-12-2025 (ruim 14 maanden). Afgeleid resultaat na belasting: 2023 € 262.071, 2024 € 264.715, 2025 € 556.265; in 2023 is € 90.000 dividend betaald.",
    ond_viking: "Filleted accounts, gecontroleerd. Afgeleid resultaat na belasting: 2022 € 537.604, 2023 € 588.021, 2024 € 706.085, 2025 € 608.800. De belastinglast over 2022 en 2023 staat in de toelichting. De schuld aan groepsmaatschappijen is renteloos en direct opeisbaar.",
    ond_ramboard: "Negatief eigen vermogen tot en met 2023, met een steunverklaring van de moedermaatschappij. De activiteiten zijn per 1-1-2024 overgedragen aan Icon; daarna is de vennootschap slapend en telt zij niet mee. De stijging van de winstreserve in 2024 komt uit de overdracht van de netto schulden en staat als incidentele bate gecorrigeerd.",
    ond_hardbanding: "Filleted accounts, gecontroleerd. Afgeleid resultaat na belasting: 2023 € 81.752, 2024 € 51.129, 2025 € 57.272. Over 2022 alleen de balans (vergelijkende cijfers).",
    ond_protec_groep: "Kopholding, opgericht op 20-08-2026; er is nog geen jaarrekening. De startdatum van de activiteiten is die van Protec International (1998).",
    ond_protec_holdings: "Geconsolideerde cijfers van de Protec-groep: Protec International met haar productie- en recyclingdochters. Reorganisatie op 9-4-2025 door aandelenruil, verwerkt als merger accounting. In 2025 is het bedrijfspand via een kapitaalvermindering afgesplitst naar een zustervennootschap (de herwaardering liep via het overig totaalresultaat, niet via de winst); de groep huurt het pand sindsdien. Resultaat na belasting: 2022 € 2.637.268, 2023 € 3.596.465, 2024 € 3.491.497, 2025 € 5.513.959. Uitgekeerd dividend: 2022 € 773.691, 2023 € 1.157.138, 2024 € 200.000, 2025 € 350.000.",
    ond_protec: "Geconsolideerd in Protec International Holdings; telt niet apart mee. Enkelvoudige cijfers ter informatie, resultaat na belasting: 2022 € 2.880.347, 2023 € 2.505.792, 2024 € 2.211.510, 2025 € 2.969.387. In 2025 is € 7.770.000 dividend aan de holding uitgekeerd.",
    ond_fendwrap: "Eerste boekjaar 15-11-2023 t/m 29-10-2024: goodwill (€ 100.000) en merken (€ 500.000) verworven, afgeleid resultaat € 52.354. Per 30-10-2024 zijn alle bezittingen, schulden en activiteiten overgedragen aan Icon; daarna slapend (boekjaar tot en met 31-12-2025). Telt niet mee.",
      },
    },
    documentcontrole: structuredClone(DOCUMENTCONTROLE),
    documentregels: structuredClone(DOCUMENTREGELS),
    historie: [
      { at: HERCONTROLE, door: 'Broncontrole', actie: 'Herberekening per 4 december na het depot op 1 december van de enkelvoudige jaarrekening 2025 van Icon Protection EMEA Limited, inclusief vergelijkende cijfers over 2024.' },
      { at: NU, door: 'A. de Groot', actie: 'Oefendossier aangemaakt met de jaarcijfers uit Companies House. Oorspronkelijke peildatum 27 november 2026.' },
    ],
    aangemaakt: NU, gewijzigd: HERCONTROLE,
  }, {
    id: 'doc_demo_icon_emea_2025', type: 'document', dossierId: ID, ondId: 'ond_icon_emea',
    categorie: 'jaarrekening', jaar: '2025', regel: 'ond:ond_icon_emea:jaarrekening:2025',
    naam: 'Icon Protection EMEA Limited – Annual Report and Financial Statements 2025.pdf',
    companiesHouse: { bedrijf: 'SC441508', deponering: 'MzU1ODgwMDI2NGFkaXF6a2N4' }, grootte: 533597,
    mime: 'application/pdf', door: 'Companies House', aangemaakt: HERCONTROLE,
  }];
}
