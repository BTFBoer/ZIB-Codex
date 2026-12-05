// Fictieve bijzondere groepsvoorbeelden (ZIB-2026-0150 en verder) met volledige jaarcijfers per onderneming.
// GEGENEREERD door scripts/voorbeelden/bouw.mjs uit het rekenmodel in scripts/voorbeelden/. Niet met de hand wijzigen:
// pas het model aan en draai "node scripts/voorbeelden/bouw.mjs". Namen, adressen, KvK-nummers en bedragen zijn verzonnen.

const DOSSIERS = [
  {
    id: "dos_demo_bijzonder_inbreng",
    type: "dossier",
    nummer: "ZIB-2026-0150",
    soort: "IKV",
    kader: "NHG",
    metNhg: true,
    demo: true,
    groepsvoorbeeld: true,
    status: "beoordeling_1",
    statusDatum: "2026-11-16T09:00:00.000Z",
    niveau: "Top",
    behandelaar: "A. de Groot",
    advieskantoorId: "adv_demo_vandijk",
    aangemaakt: "2026-11-16T09:00:00.000Z",
    gewijzigd: "2026-11-16T09:00:00.000Z",
    berekeningsdatum: "2026-11-16",
    datumAanvraag: "2026-11-16",
    label: "",
    leningnummer: "DEMO-0150",
    via: "Adviseur",
    aanvrager: { voorletters: "S.", achternaam: "Kuipers", geslacht: "M", geboortedatum: "1986-04-17", woonplaats: "Zutphen" },
    instellingen: { laatsteToetsjaar: 2025, controlejaar: true, initieelAantalOndernemingen: 3, box2Route: "route1" },
    loondienst: { meenemen: false, voorStartMeenemen: true },
    ondernemingen: [
      {
        id: "ond_kuip_ez",
        naam: "Kuipers Klimaattechniek",
        rechtsvorm: "EZ",
        kvk: "00001501",
        activiteit: "Warmtepompen, ventilatie en cv-installaties",
        startdatum: "2015-03-01",
        aandeelPct: 100,
        direct: true,
        land: "NL",
        belastingplichtig: "NL",
        actief: false,
        meenemen: true,
        beroepsgroep: "overig",
        medewerkers: 4,
        sbi: "43.22 Loodgieters- en fitterswerk; installatie van sanitair en verwarming",
        einddatum: "2024-06-30",
        jaren: {
          "2022": {
            status: "definitief",
            balans: {
              mvaMachines: 19800,
              mvaOverig: 83800,
              voorraden: 29100,
              onderhandenWerk: 14000,
              debiteuren: 56100,
              vordOverig: 3800,
              liquideMiddelen: 39695,
              evKapitaal: 127895,
              vzGarantie: 10500,
              llKrediet: 30000,
              klAflossing: 15000,
              klCrediteuren: 25900,
              klLoonheffing: 7600,
              klOB: 20200,
              klOverig: 9200
            },
            vw: {
              omzet: 640000,
              inkoopwaarde: 236000,
              uitbesteedWerk: 26000,
              lonen: 134000,
              socialeLasten: 29000,
              pensioenlasten: 7500,
              huisvesting: 15600,
              autokosten: 23500,
              verkoopkosten: 4200,
              kantoorkosten: 4800,
              algemeneKosten: 12400,
              afschrijvingMVA: 20400,
              financieleLasten: 2205,
              overigeKosten: 1500
            },
            div: { investeringsaftrek: 12320, beperktAftrekbaar: 1500, aflossingenLVV: 15000 }
          },
          "2023": {
            status: "definitief",
            balans: {
              mvaMachines: 23900,
              mvaOverig: 104800,
              voorraden: 33500,
              onderhandenWerk: 16300,
              debiteuren: 65300,
              vordOverig: 4100,
              liquideMiddelen: 43220,
              evKapitaal: 176120,
              vzGarantie: 12000,
              llKrediet: 15000,
              klAflossing: 15000,
              klCrediteuren: 29800,
              klLoonheffing: 9400,
              klOB: 23700,
              klOverig: 10100
            },
            vw: {
              omzet: 745000,
              inkoopwaarde: 272000,
              uitbesteedWerk: 31000,
              lonen: 158000,
              socialeLasten: 34000,
              pensioenlasten: 8900,
              huisvesting: 16200,
              autokosten: 27800,
              verkoopkosten: 5100,
              kantoorkosten: 5200,
              algemeneKosten: 13600,
              afschrijvingMVA: 25900,
              financieleLasten: 1575,
              overigeKosten: 1500
            },
            div: { investeringsaftrek: 14280, beperktAftrekbaar: 1600, aflossingenLVV: 15000 }
          },
          "2024": {
            status: "definitief",
            van: "2024-01-01",
            tot: "2024-06-30",
            balans: {
              mvaMachines: 21500,
              mvaOverig: 94300,
              voorraden: 36200,
              onderhandenWerk: 17400,
              debiteuren: 69800,
              vordOverig: 4300,
              liquideMiddelen: 65969,
              evKapitaal: 196469,
              vzGarantie: 13000,
              llKrediet: 7500,
              klAflossing: 15000,
              klCrediteuren: 32200,
              klLoonheffing: 9800,
              klOB: 25100,
              klOverig: 10400
            },
            vw: {
              omzet: 398000,
              inkoopwaarde: 147000,
              uitbesteedWerk: 15000,
              lonen: 86000,
              socialeLasten: 18500,
              pensioenlasten: 4900,
              huisvesting: 8400,
              autokosten: 14600,
              verkoopkosten: 2600,
              kantoorkosten: 2800,
              algemeneKosten: 11400,
              afschrijvingMVA: 12900,
              financieleLasten: 551,
              overigeKosten: 1000
            },
            div: { beperktAftrekbaar: 800, aflossingenLVV: 7500 }
          }
        }
      },
      {
        id: "ond_kuip_bv",
        naam: "Kuipers Klimaattechniek B.V.",
        rechtsvorm: "BV",
        kvk: "00001502",
        activiteit: "Warmtepompen, ventilatie en cv-installaties (voortzetting van de eenmanszaak)",
        startdatum: "2024-07-01",
        startActiviteiten: "2015-03-01",
        aandeelPct: 100,
        direct: false,
        parentId: "ond_kuip_beheer",
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        medewerkers: 5,
        sbi: "43.22 Loodgieters- en fitterswerk; installatie van sanitair en verwarming",
        voortzetting: {
          soort: "rechtsvormwijziging",
          voorgangerId: "ond_kuip_ez",
          datum: "2024-07-01",
          onderbouwd: true,
          toelichting: "De slotbalans van de eenmanszaak per 30 juni sluit aan op de inbrengbalans van de werkmaatschappij per 1 juli 2024."
        },
        jaren: {
          "2024": {
            status: "definitief",
            van: "2024-07-01",
            tot: "2024-12-31",
            balans: {
              mvaMachines: 19300,
              mvaOverig: 84900,
              voorraden: 39500,
              onderhandenWerk: 18900,
              debiteuren: 75700,
              vordOverig: 4600,
              vordGroepKort: 2600,
              liquideMiddelen: 110512,
              evKapitaal: 100,
              evAgio: 196369,
              evWinstreserve: 40343,
              vzGarantie: 13500,
              klAflossing: 15000,
              klCrediteuren: 35100,
              klLoonheffing: 14800,
              klOB: 27200,
              klOverig: 11200,
              klVPB: 2400
            },
            vw: {
              omzet: 432000,
              inkoopwaarde: 160000,
              uitbesteedWerk: 17000,
              lonen: 92000,
              salarisDGA: 36000,
              socialeLasten: 22000,
              pensioenlasten: 5300,
              huisvesting: 8700,
              autokosten: 15200,
              verkoopkosten: 2900,
              kantoorkosten: 3000,
              algemeneKosten: 7600,
              afschrijvingMVA: 11600,
              financieleLasten: 394,
              overigeKosten: 500,
              vpb: 9463
            },
            div: { dividenduitkering: 0, aflossingenLVV: 7500 },
            bzi: { managementFee: 0, internDividend: 0 }
          },
          "2025": {
            status: "definitief",
            balans: {
              mvaMachines: 26200,
              mvaOverig: 111100,
              voorraden: 41700,
              onderhandenWerk: 19800,
              debiteuren: 79300,
              vordOverig: 5200,
              liquideMiddelen: 104826,
              evKapitaal: 100,
              evAgio: 196369,
              evWinstreserve: 76957,
              vzGarantie: 15500,
              klCrediteuren: 37000,
              klLoonheffing: 16900,
              klOB: 28400,
              klOverig: 12400,
              klVPB: 4500
            },
            vw: {
              omzet: 905000,
              inkoopwaarde: 338000,
              uitbesteedWerk: 34000,
              lonen: 196000,
              salarisDGA: 78000,
              socialeLasten: 47000,
              pensioenlasten: 11600,
              huisvesting: 18000,
              autokosten: 31500,
              verkoopkosten: 6200,
              kantoorkosten: 6100,
              algemeneKosten: 14800,
              afschrijvingMVA: 26900,
              financieleLasten: 315,
              overigeKosten: 2000,
              vpb: 17971
            },
            div: { dividenduitkering: 40000, aflossingenLVV: 15000 },
            bzi: { managementFee: 0, internDividend: 40000 }
          },
          "2026": {
            status: "tussentijds",
            van: "2026-01-01",
            tot: "2026-09-30",
            balans: {
              mvaMachines: 26000,
              mvaOverig: 94400,
              voorraden: 43600,
              onderhandenWerk: 20800,
              debiteuren: 83200,
              vordOverig: 5600,
              liquideMiddelen: 130052,
              evKapitaal: 100,
              evAgio: 196369,
              evWinstreserve: 87383,
              vzGarantie: 16500,
              klCrediteuren: 38700,
              klLoonheffing: 17400,
              klOB: 29800,
              klOverig: 13900,
              klVPB: 3500
            },
            vw: {
              omzet: 712000,
              inkoopwaarde: 265000,
              uitbesteedWerk: 26000,
              lonen: 156000,
              salarisDGA: 63000,
              socialeLasten: 37500,
              pensioenlasten: 9200,
              huisvesting: 13800,
              autokosten: 24200,
              verkoopkosten: 4700,
              kantoorkosten: 4700,
              algemeneKosten: 11400,
              afschrijvingMVA: 20900,
              overigeKosten: 1000,
              vpb: 14174
            },
            div: { dividenduitkering: 50000 },
            bzi: { managementFee: 0, internDividend: 50000 }
          }
        }
      },
      {
        id: "ond_kuip_beheer",
        naam: "Kuipers Beheer B.V.",
        rechtsvorm: "BV",
        kvk: "00001503",
        activiteit: "Persoonlijke holding",
        startdatum: "2024-07-01",
        aandeelPct: 100,
        direct: true,
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        sbi: "64.21 Financiële holdings",
        jaren: {
          "2024": {
            status: "definitief",
            van: "2024-07-01",
            tot: "2024-12-31",
            balans: { fvaDeelnemingen: 236812, klGroep: 2600, evKapitaal: 100, evAgio: 196369, evWinstreserve: 37743 },
            vw: { algemeneKosten: 2600, resultaatDeelnemingen: 40343 },
            div: { dividenduitkering: 0 }
          },
          "2025": {
            status: "definitief",
            balans: {
              fvaDeelnemingen: 273426,
              liquideMiddelen: 34500,
              evKapitaal: 100,
              evAgio: 196369,
              evWinstreserve: 111457
            },
            vw: { algemeneKosten: 2900, resultaatDeelnemingen: 76614 },
            div: { dividenduitkering: 0 },
            geldstromen: { ontvangenDividend: { ond_kuip_bv: 40000 } }
          },
          "2026": {
            status: "tussentijds",
            van: "2026-01-01",
            tot: "2026-09-30",
            balans: {
              fvaDeelnemingen: 283852,
              liquideMiddelen: 82788,
              evKapitaal: 100,
              evAgio: 196369,
              evWinstreserve: 170171
            },
            vw: { algemeneKosten: 2100, financieleBaten: 388, resultaatDeelnemingen: 60426 },
            div: { dividenduitkering: 0 },
            geldstromen: { ontvangenDividend: { ond_kuip_bv: 50000 } }
          }
        }
      }
    ],
    ib: {
      "2023": { perOnd: { ond_kuip_ez: { sfw: 136945, bijtelling: 5400 } }, box3: 28000 },
      "2024": {
        perOnd: {
          ond_kuip_ez: { sfw: 75949, bijtelling: 2800 },
          ond_kuip_bv: { loon: 36000, bijtelling: 4000, dividend: 0 },
          ond_kuip_beheer: { loon: 0, dividend: 0 }
        },
        box3: 31000
      },
      "2025": {
        perOnd: { ond_kuip_bv: { loon: 78000, bijtelling: 8100, dividend: 0 }, ond_kuip_beheer: { loon: 0, dividend: 0 } },
        box3: 35000
      },
      "2026": { perOnd: { ond_kuip_bv: { loon: 63000, bijtelling: 6075 }, ond_kuip_beheer: { loon: 0, dividend: 0 } } }
    },
    organogram: {
      knopen: [],
      lijnen: [],
      situaties: [
        {
          id: "s1",
          titel: "Situatie tot en met 30 juni 2024",
          tekst: "S. Kuipers\n    > Kuipers Klimaattechniek (eenmanszaak, sinds 1 maart 2015)"
        }
      ]
    },
    weergave: "viiz",
    notities: {
      algemeen: "Fictief voorbeeld: eenmanszaak ingebracht in een nieuwe B.V. onder een holding (1 juli 2024).\n\nStructuur\nS. Kuipers\n    > 100% Kuipers Beheer B.V. (opgericht 2024)\n        > 100% Kuipers Klimaattechniek B.V. (sinds 1 juli 2024; activiteiten sinds 2015)\n    > Kuipers Klimaattechniek (eenmanszaak tot en met 30 juni 2024)\n\nWaar let je op?\n- Per 1 juli 2024 is de eenmanszaak geruisloos ingebracht in Kuipers Klimaattechniek B.V. Bij de B.V. staat de start van de activiteiten op 1 maart 2015: InCoyle telt de jaren van de eenmanszaak mee voor de ondernemersduur en ziet de B.V. niet als starter.\n- 2024 bestaat uit twee halve jaren: de eenmanszaak tot en met 30 juni (€ 72.349 na correcties) en het loon uit de B.V. vanaf 1 juli (€ 36.000). InCoyle meldt bij alle drie de ondernemingen dat boekjaar 2024 korter is dan 12 maanden. Dat klopt: samen vormen de twee helften een volledig jaar van € 108.349.\n- Over 2025 heeft de eenmanszaak geen cijfers meer. InCoyle meldt dat, maar hier is dat juist: vanaf de inbreng komt het inkomen uit de B.V. De eenmanszaak staat daarom op niet actief.\n- Het inkomen per jaar is € 144.225 (2023), € 108.349 (2024) en € 69.900 (2025: loon € 78.000 min bijtelling € 8.100). Het laatste jaar is lager dan het gemiddelde (€ 107.491), dus rekent NHG met € 69.900. Het controlejaar 2026 (negen maanden, herleid naar een jaar € 75.900) bevestigt dat niveau.\n- De winst van de B.V. telt bij route 1 niet mee: er gaat geen dividend naar privé (het dividend van de B.V. blijft in Kuipers Beheer). Kies je bij de rekenkeuzes route 2 (overwinst), dan telt InCoyle € 0 overwinst mee en wordt het toetsinkomen € 69.900. Kuipers Beheer krijgt geen overwinst: korter dan 36 maanden actief.\n- Controleer de inbrengbalans in de jaarrekening 2024 van de B.V.: het ondernemingsvermogen van de eenmanszaak per 30 juni 2024 (€ 196.469) is gestort als aandelenkapitaal (€ 100) en agio (€ 196.369). Kuipers Beheer waardeert de B.V. tegen nettovermogenswaarde.",
      controles: { google: "Ja", kvk: "Ja", boekhouder: "Ja", aflos: "Ja", ubo: "Ja", big: "N.v.t.", lrk: "N.v.t." },
      boekhouder: { optie: "1", lijst: [{ naam: "Berkelland Accountants", kvk: "00009501", raAa: true }] }
    },
    historie: [{ at: "2026-11-16T09:00:00.000Z", door: "A. de Groot", actie: "Oefendossier aangemaakt" }]
  },
  {
    id: "dos_demo_bijzonder_prioriteit",
    type: "dossier",
    nummer: "ZIB-2026-0151",
    soort: "IKV",
    kader: "ABN",
    demo: true,
    groepsvoorbeeld: true,
    status: "beoordeling_1",
    statusDatum: "2026-11-16T09:00:00.000Z",
    niveau: "Top",
    behandelaar: "A. de Groot",
    advieskantoorId: "adv_demo_westland",
    aangemaakt: "2026-11-16T09:00:00.000Z",
    gewijzigd: "2026-11-16T09:00:00.000Z",
    berekeningsdatum: "2026-11-16",
    datumAanvraag: "2026-11-16",
    label: "ABN AMRO",
    leningnummer: "DEMO-0151",
    via: "Adviseur",
    aanvrager: { voorletters: "E.M.", achternaam: "Rietveld", geslacht: "V", geboortedatum: "1979-09-02", woonplaats: "Woerden" },
    instellingen: {
      laatsteToetsjaar: 2025,
      controlejaar: true,
      initieelAantalOndernemingen: 4,
      box2Route: "route1",
      abnDividend: { uitgekeerd: true, nietUitgekeerd: false, kasstroomBevestigd: false }
    },
    loondienst: { meenemen: false, voorStartMeenemen: true },
    ondernemingen: [
      {
        id: "ond_rv_makerij",
        naam: "Rietveld Kaasmakerij B.V.",
        rechtsvorm: "BV",
        kvk: "00001513",
        activiteit: "Productie van Goudse en boerenkaas",
        startdatum: "1987-04-01",
        aandeelPct: 100,
        direct: false,
        parentId: "ond_rv_groep",
        geconsolideerd: true,
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        medewerkers: 41,
        sbi: "10.51 Zuivelfabrieken",
        jaren: {
          "2022": {
            status: "definitief",
            balans: {
              mvaGebouwen: 4416000,
              mvaMachines: 2975000,
              mvaOverig: 240000,
              voorraden: 1479500,
              debiteuren: 1244900,
              vordOB: 120000,
              vordOverig: 85000,
              vordGroepKort: 410000,
              liquideMiddelen: 78324,
              evKapitaal: 45000,
              evWinstreserve: 5494624,
              llLeningen: 2800000,
              klAflossing: 420000,
              llKrediet: 660000,
              klCrediteuren: 1232900,
              klLoonheffing: 115000,
              klOverig: 260000,
              klVPB: 21200
            },
            balansDetail: { llLeningen: { hypothecair: 2800000 } },
            vw: {
              omzet: 14200000,
              inkoopwaarde: 9000000,
              lonen: 1780000,
              socialeLasten: 370000,
              pensioenlasten: 150000,
              huisvesting: 460000,
              autokosten: 110000,
              verkoopkosten: 210000,
              kantoorkosten: 50000,
              algemeneKosten: 230000,
              overigeKosten: 560000,
              afschrijvingMVA: 619000,
              financieleLasten: 166440,
              vpb: 84936,
              fte: 41
            },
            div: { dividenduitkering: 300000, aflossingenLVV: 420000 },
            bzi: { managementFee: 560000, internDividend: 300000 }
          },
          "2023": {
            status: "definitief",
            balans: {
              mvaGebouwen: 4239400,
              mvaMachines: 2975200,
              mvaOverig: 192000,
              voorraden: 1619200,
              debiteuren: 1367700,
              vordOB: 120000,
              vordOverig: 85000,
              vordGroepKort: 450000,
              liquideMiddelen: 5043,
              evKapitaal: 45000,
              evWinstreserve: 5774143,
              llLeningen: 2600000,
              klAflossing: 420000,
              llKrediet: 440000,
              klCrediteuren: 1349300,
              klLoonheffing: 115000,
              klOverig: 260000,
              klVPB: 50100
            },
            balansDetail: { llLeningen: { hypothecair: 2600000 } },
            vw: {
              omzet: 15600000,
              inkoopwaarde: 9850000,
              lonen: 1880000,
              socialeLasten: 395000,
              pensioenlasten: 160000,
              huisvesting: 520000,
              autokosten: 115000,
              verkoopkosten: 225000,
              kantoorkosten: 52000,
              algemeneKosten: 240000,
              overigeKosten: 580000,
              afschrijvingMVA: 604400,
              financieleLasten: 148520,
              vpb: 200561,
              fte: 41
            },
            div: { dividenduitkering: 350000, aflossingenLVV: 420000 },
            bzi: { managementFee: 580000, internDividend: 350000 }
          },
          "2024": {
            status: "definitief",
            balans: {
              mvaGebouwen: 4657800,
              mvaMachines: 2853200,
              mvaOverig: 153600,
              voorraden: 1528800,
              debiteuren: 1315100,
              vordOB: 120000,
              vordOverig: 85000,
              vordGroepKort: 430000,
              evKapitaal: 45000,
              evWinstreserve: 6020054,
              llLeningen: 2400000,
              klAflossing: 420000,
              llKrediet: 220000,
              klCrediteuren: 1274000,
              klLoonheffing: 115000,
              klOverig: 260000,
              klKrediet: 346546,
              klVPB: 42900
            },
            balansDetail: { llLeningen: { hypothecair: 2400000 } },
            vw: {
              omzet: 15000000,
              inkoopwaarde: 9300000,
              lonen: 1960000,
              socialeLasten: 410000,
              pensioenlasten: 168000,
              huisvesting: 480000,
              autokosten: 118000,
              verkoopkosten: 230000,
              kantoorkosten: 54000,
              algemeneKosten: 250000,
              overigeKosten: 590000,
              afschrijvingMVA: 592000,
              financieleLasten: 130600,
              vpb: 171489,
              fte: 41
            },
            div: { dividenduitkering: 300000, aflossingenLVV: 420000 },
            bzi: { managementFee: 590000, internDividend: 300000 }
          },
          "2025": {
            status: "definitief",
            balans: {
              mvaGebouwen: 4471500,
              mvaMachines: 2999600,
              mvaOverig: 203900,
              voorraden: 1652100,
              debiteuren: 1420300,
              vordOB: 120000,
              vordOverig: 85000,
              vordGroepKort: 470000,
              evKapitaal: 45000,
              evWinstreserve: 6375057,
              llLeningen: 2200000,
              klAflossing: 420000,
              klCrediteuren: 1376700,
              klLoonheffing: 115000,
              klOverig: 260000,
              klKrediet: 569643,
              klVPB: 61000
            },
            balansDetail: { llLeningen: { hypothecair: 2200000 } },
            vw: {
              omzet: 16200000,
              inkoopwaarde: 10050000,
              lonen: 2050000,
              socialeLasten: 430000,
              pensioenlasten: 176000,
              huisvesting: 470000,
              autokosten: 122000,
              verkoopkosten: 240000,
              kantoorkosten: 56000,
              algemeneKosten: 262000,
              overigeKosten: 610000,
              afschrijvingMVA: 599600,
              financieleLasten: 135205,
              vpb: 244192,
              fte: 41
            },
            div: { dividenduitkering: 400000, aflossingenLVV: 420000 },
            bzi: { managementFee: 610000, internDividend: 400000 }
          },
          "2026": {
            status: "tussentijds",
            van: "2026-01-01",
            tot: "2026-09-30",
            balans: {
              mvaGebouwen: 4337400,
              mvaMachines: 3016100,
              mvaOverig: 173300,
              voorraden: 1709600,
              debiteuren: 1461200,
              vordOB: 120000,
              vordOverig: 85000,
              vordGroepKort: 480000,
              evKapitaal: 45000,
              evWinstreserve: 6539739,
              llLeningen: 2050000,
              klAflossing: 255000,
              klCrediteuren: 1424700,
              klLoonheffing: 115000,
              klOverig: 260000,
              klKrediet: 647561,
              klVPB: 45600
            },
            balansDetail: { llLeningen: { hypothecair: 2050000 } },
            vw: {
              omzet: 12500000,
              inkoopwaarde: 7800000,
              lonen: 1590000,
              socialeLasten: 335000,
              pensioenlasten: 137000,
              huisvesting: 350000,
              autokosten: 94000,
              verkoopkosten: 185000,
              kantoorkosten: 43000,
              algemeneKosten: 200000,
              overigeKosten: 470000,
              afschrijvingMVA: 448200,
              financieleLasten: 100520,
              vpb: 182598,
              fte: 41
            },
            div: { dividenduitkering: 400000, aflossingenLVV: 315000 },
            bzi: { managementFee: 470000, internDividend: 400000 }
          }
        }
      },
      {
        id: "ond_rv_handel",
        naam: "Rietveld Kaashandel B.V.",
        rechtsvorm: "BV",
        kvk: "00001514",
        activiteit: "Rijping, verpakking en export van kaas",
        startdatum: "2001-01-01",
        aandeelPct: 100,
        direct: false,
        parentId: "ond_rv_groep",
        geconsolideerd: true,
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        medewerkers: 18,
        sbi: "46.33 Groothandel in zuivelproducten, eieren en spijsoliën en -vetten",
        jaren: {
          "2022": {
            status: "definitief",
            balans: {
              mvaOverig: 334000,
              voorraden: 4671900,
              debiteuren: 2827400,
              vordOB: 210000,
              vordOverig: 65000,
              klGroep: 410000,
              evKapitaal: 18000,
              evWinstreserve: 2572219,
              klCrediteuren: 1475300,
              klLoonheffing: 65000,
              klOverig: 190000,
              klKrediet: 3361681,
              klVPB: 16100
            },
            vw: {
              omzet: 21500000,
              inkoopwaarde: 17950000,
              uitbesteedWerk: 480000,
              lonen: 920000,
              socialeLasten: 190000,
              pensioenlasten: 70000,
              huisvesting: 380000,
              autokosten: 90000,
              verkoopkosten: 260000,
              kantoorkosten: 40000,
              algemeneKosten: 150000,
              overigeKosten: 340000,
              afschrijvingMVA: 76000,
              financieleLasten: 139500,
              vpb: 64281,
              fte: 18
            },
            div: { dividenduitkering: 150000 },
            bzi: { managementFee: 340000, internDividend: 150000 }
          },
          "2023": {
            status: "definitief",
            balans: {
              mvaOverig: 343700,
              voorraden: 5114400,
              debiteuren: 3077300,
              vordOB: 210000,
              vordOverig: 65000,
              klGroep: 450000,
              evKapitaal: 18000,
              evWinstreserve: 2700742,
              klCrediteuren: 1615100,
              klLoonheffing: 65000,
              klOverig: 190000,
              klKrediet: 3747558,
              klVPB: 24000
            },
            vw: {
              omzet: 23400000,
              inkoopwaarde: 19650000,
              uitbesteedWerk: 520000,
              lonen: 980000,
              socialeLasten: 205000,
              pensioenlasten: 74000,
              huisvesting: 395000,
              autokosten: 95000,
              verkoopkosten: 280000,
              kantoorkosten: 42000,
              algemeneKosten: 158000,
              overigeKosten: 350000,
              afschrijvingMVA: 75300,
              financieleLasten: 151276,
              vpb: 95901,
              fte: 18
            },
            div: { dividenduitkering: 200000 },
            bzi: { managementFee: 350000, internDividend: 200000 }
          },
          "2024": {
            status: "definitief",
            balans: {
              mvaOverig: 338000,
              voorraden: 4945200,
              debiteuren: 2972100,
              vordOB: 210000,
              vordOverig: 65000,
              klGroep: 430000,
              evKapitaal: 18000,
              evWinstreserve: 2723620,
              klCrediteuren: 1561600,
              klLoonheffing: 65000,
              klOverig: 190000,
              klKrediet: 3531680,
              klVPB: 10400
            },
            vw: {
              omzet: 22600000,
              inkoopwaarde: 19000000,
              uitbesteedWerk: 505000,
              lonen: 1010000,
              socialeLasten: 212000,
              pensioenlasten: 77000,
              huisvesting: 405000,
              autokosten: 97000,
              verkoopkosten: 275000,
              kantoorkosten: 43000,
              algemeneKosten: 162000,
              overigeKosten: 355000,
              afschrijvingMVA: 75700,
              financieleLasten: 168640,
              vpb: 41782,
              fte: 18
            },
            div: { dividenduitkering: 150000 },
            bzi: { managementFee: 355000, internDividend: 150000 }
          },
          "2025": {
            status: "definitief",
            balans: {
              mvaOverig: 355900,
              voorraden: 5400700,
              debiteuren: 3261400,
              vordOB: 210000,
              vordOverig: 65000,
              klGroep: 470000,
              evKapitaal: 18000,
              evWinstreserve: 2920073,
              klCrediteuren: 1705500,
              klLoonheffing: 65000,
              klOverig: 190000,
              klKrediet: 3894527,
              klVPB: 29900
            },
            vw: {
              omzet: 24800000,
              inkoopwaarde: 20750000,
              uitbesteedWerk: 545000,
              lonen: 1060000,
              socialeLasten: 223000,
              pensioenlasten: 81000,
              huisvesting: 415000,
              autokosten: 101000,
              verkoopkosten: 295000,
              kantoorkosten: 45000,
              algemeneKosten: 168000,
              overigeKosten: 365000,
              afschrijvingMVA: 77100,
              financieleLasten: 158926,
              vpb: 119521,
              fte: 18
            },
            div: { dividenduitkering: 200000 },
            bzi: { managementFee: 365000, internDividend: 200000 }
          },
          "2026": {
            status: "tussentijds",
            van: "2026-01-01",
            tot: "2026-09-30",
            balans: {
              mvaOverig: 339500,
              voorraden: 5569900,
              debiteuren: 3366600,
              vordOB: 210000,
              vordOverig: 65000,
              klGroep: 480000,
              evKapitaal: 18000,
              evWinstreserve: 3030902,
              klCrediteuren: 1758900,
              klLoonheffing: 65000,
              klOverig: 190000,
              klKrediet: 3984598,
              klVPB: 23600
            },
            vw: {
              omzet: 19200000,
              inkoopwaarde: 16050000,
              uitbesteedWerk: 420000,
              lonen: 830000,
              socialeLasten: 175000,
              pensioenlasten: 63000,
              huisvesting: 318000,
              autokosten: 78000,
              verkoopkosten: 228000,
              kantoorkosten: 35000,
              algemeneKosten: 130000,
              overigeKosten: 280000,
              afschrijvingMVA: 56400,
              financieleLasten: 131440,
              vpb: 94331,
              fte: 18
            },
            div: { dividenduitkering: 200000 },
            bzi: { managementFee: 280000, internDividend: 200000 }
          }
        }
      },
      {
        id: "ond_rv_groep",
        naam: "Rietveld Kaasgroep B.V.",
        rechtsvorm: "BV",
        kvk: "00001512",
        activiteit: "Groepsmaatschappij (management, financiën en kwaliteit); maakt een geconsolideerde jaarrekening",
        startdatum: "1998-07-01",
        aandeelPct: 30,
        direct: false,
        parentId: "ond_rv_holding",
        zeggenschap: true,
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        medewerkers: 3,
        sbi: "64.21 Financiële holdings",
        jaren: {
          "2022": {
            status: "definitief",
            balans: {
              liquideMiddelen: 369249,
              evKapitaal: 100000,
              evAgio: 400000,
              evWinstreserve: 7896968,
              klOverig: 470000,
              klVPB: 41100,
              mvaGebouwen: 4416000,
              mvaMachines: 2975000,
              mvaOverig: 574000,
              voorraden: 6151400,
              debiteuren: 4072300,
              vordOB: 330000,
              vordOverig: 150000,
              llLeningen: 2800000,
              klAflossing: 420000,
              llKrediet: 660000,
              klCrediteuren: 2708200,
              klLoonheffing: 180000,
              klKrediet: 3361681
            },
            balansDetail: { llLeningen: { hypothecair: 2800000 } },
            vw: {
              lonen: 2930000,
              salarisDGA: 420000,
              socialeLasten: 601000,
              pensioenlasten: 238000,
              algemeneKosten: 440000,
              huisvesting: 870000,
              omzet: 31500000,
              financieleBaten: 1500,
              vpb: 164592,
              inkoopwaarde: 22750000,
              autokosten: 200000,
              verkoopkosten: 470000,
              kantoorkosten: 90000,
              afschrijvingMVA: 695000,
              financieleLasten: 305940,
              uitbesteedWerk: 480000,
              fte: 62
            },
            div: { dividenduitkering: 400000, aflossingenLVV: 420000 },
            bzi: { managementFee: 240000, internDividend: 400000 },
            geldstromen: {
              ontvangenFee: { ond_rv_makerij: 560000, ond_rv_handel: 340000 },
              ontvangenDividend: { ond_rv_makerij: 300000, ond_rv_handel: 150000 }
            }
          },
          "2023": {
            status: "definitief",
            balans: {
              liquideMiddelen: 480424,
              evKapitaal: 100000,
              evAgio: 400000,
              evWinstreserve: 8488366,
              klOverig: 470000,
              klVPB: 79000,
              mvaGebouwen: 4239400,
              mvaMachines: 2975200,
              mvaOverig: 535700,
              voorraden: 6733600,
              debiteuren: 4445000,
              vordOB: 330000,
              vordOverig: 150000,
              llLeningen: 2600000,
              klAflossing: 420000,
              llKrediet: 440000,
              klCrediteuren: 2964400,
              klLoonheffing: 180000,
              klKrediet: 3747558
            },
            balansDetail: { llLeningen: { hypothecair: 2600000 } },
            vw: {
              lonen: 3100000,
              salarisDGA: 435000,
              socialeLasten: 643000,
              pensioenlasten: 253000,
              algemeneKosten: 460000,
              huisvesting: 946000,
              omzet: 34400000,
              financieleBaten: 2909,
              vpb: 316015,
              inkoopwaarde: 24900000,
              autokosten: 210000,
              verkoopkosten: 505000,
              kantoorkosten: 94000,
              afschrijvingMVA: 679700,
              financieleLasten: 299796,
              uitbesteedWerk: 520000,
              fte: 62
            },
            div: { dividenduitkering: 450000, aflossingenLVV: 420000 },
            bzi: { managementFee: 250000, internDividend: 450000 },
            geldstromen: {
              ontvangenFee: { ond_rv_makerij: 580000, ond_rv_handel: 350000 },
              ontvangenDividend: { ond_rv_makerij: 350000, ond_rv_handel: 200000 }
            }
          },
          "2024": {
            status: "definitief",
            balans: {
              liquideMiddelen: 546572,
              evKapitaal: 100000,
              evAgio: 400000,
              evWinstreserve: 8829046,
              klOverig: 470000,
              klVPB: 57500,
              mvaGebouwen: 4657800,
              mvaMachines: 2853200,
              mvaOverig: 491600,
              voorraden: 6474000,
              debiteuren: 4287200,
              vordOB: 330000,
              vordOverig: 150000,
              llLeningen: 2400000,
              klAflossing: 420000,
              llKrediet: 220000,
              klCrediteuren: 2835600,
              klLoonheffing: 180000,
              klKrediet: 3878226
            },
            balansDetail: { llLeningen: { hypothecair: 2400000 } },
            vw: {
              lonen: 3220000,
              salarisDGA: 450000,
              socialeLasten: 667000,
              pensioenlasten: 265000,
              algemeneKosten: 476000,
              huisvesting: 917000,
              omzet: 33200000,
              financieleBaten: 4754,
              vpb: 230134,
              inkoopwaarde: 23900000,
              autokosten: 215000,
              verkoopkosten: 505000,
              kantoorkosten: 97000,
              afschrijvingMVA: 667700,
              financieleLasten: 299240,
              uitbesteedWerk: 505000,
              fte: 62
            },
            div: { dividenduitkering: 450000, aflossingenLVV: 420000 },
            bzi: { managementFee: 260000, internDividend: 450000 },
            geldstromen: {
              ontvangenFee: { ond_rv_makerij: 590000, ond_rv_handel: 355000 },
              ontvangenDividend: { ond_rv_makerij: 300000, ond_rv_handel: 150000 }
            }
          },
          "2025": {
            status: "definitief",
            balans: {
              liquideMiddelen: 716509,
              evKapitaal: 100000,
              evAgio: 400000,
              evWinstreserve: 9550539,
              klOverig: 470000,
              klVPB: 95000,
              mvaGebouwen: 4471500,
              mvaMachines: 2999600,
              mvaOverig: 559800,
              voorraden: 7052800,
              debiteuren: 4681700,
              vordOB: 330000,
              vordOverig: 150000,
              llLeningen: 2200000,
              klAflossing: 420000,
              klCrediteuren: 3082200,
              klLoonheffing: 180000,
              klKrediet: 4464170
            },
            balansDetail: { llLeningen: { hypothecair: 2200000 } },
            vw: {
              lonen: 3372000,
              salarisDGA: 465000,
              socialeLasten: 700000,
              pensioenlasten: 278000,
              algemeneKosten: 496000,
              huisvesting: 918000,
              omzet: 36300000,
              financieleBaten: 5466,
              vpb: 380142,
              inkoopwaarde: 26100000,
              autokosten: 223000,
              verkoopkosten: 535000,
              kantoorkosten: 101000,
              afschrijvingMVA: 676700,
              financieleLasten: 294131,
              uitbesteedWerk: 545000,
              fte: 62
            },
            div: { dividenduitkering: 500000, aflossingenLVV: 420000 },
            bzi: { managementFee: 270000, internDividend: 500000 },
            geldstromen: {
              ontvangenFee: { ond_rv_makerij: 610000, ond_rv_handel: 365000 },
              ontvangenDividend: { ond_rv_makerij: 400000, ond_rv_handel: 200000 }
            }
          },
          "2026": {
            status: "tussentijds",
            van: "2026-01-01",
            tot: "2026-09-30",
            balans: {
              liquideMiddelen: 870182,
              evKapitaal: 100000,
              evAgio: 400000,
              evWinstreserve: 9980623,
              klOverig: 470000,
              klVPB: 72400,
              mvaGebouwen: 4337400,
              mvaMachines: 3016100,
              mvaOverig: 512800,
              voorraden: 7279500,
              debiteuren: 4827800,
              vordOB: 330000,
              vordOverig: 150000,
              llLeningen: 2050000,
              klAflossing: 255000,
              klCrediteuren: 3183600,
              klLoonheffing: 180000,
              klKrediet: 4632159
            },
            balansDetail: { llLeningen: { hypothecair: 2050000 } },
            vw: {
              lonen: 2623000,
              salarisDGA: 357000,
              socialeLasten: 547000,
              pensioenlasten: 216000,
              algemeneKosten: 380000,
              huisvesting: 693000,
              omzet: 28100000,
              financieleBaten: 5374,
              vpb: 289730,
              inkoopwaarde: 20250000,
              autokosten: 172000,
              verkoopkosten: 413000,
              kantoorkosten: 78000,
              afschrijvingMVA: 504600,
              financieleLasten: 231960,
              uitbesteedWerk: 420000,
              fte: 62
            },
            div: { dividenduitkering: 500000, aflossingenLVV: 315000 },
            bzi: { managementFee: 207000, internDividend: 500000 },
            geldstromen: {
              ontvangenFee: { ond_rv_makerij: 470000, ond_rv_handel: 280000 },
              ontvangenDividend: { ond_rv_makerij: 400000, ond_rv_handel: 200000 }
            }
          }
        }
      },
      {
        id: "ond_rv_holding",
        naam: "E.M. Rietveld Holding B.V.",
        rechtsvorm: "BV",
        kvk: "00001511",
        activiteit: "Persoonlijke holding; bestuurder van Rietveld Kaasgroep B.V.",
        startdatum: "2009-03-01",
        aandeelPct: 100,
        direct: true,
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        sbi: "64.21 Financiële holdings",
        jaren: {
          "2022": {
            status: "definitief",
            balans: {
              fvaDeelnemingen: 2519090,
              liquideMiddelen: 332795,
              evKapitaal: 18000,
              evWinstreserve: 2828185,
              klOverig: 3000,
              klVPB: 2700
            },
            vw: {
              salarisDGA: 132000,
              socialeLasten: 4400,
              pensioenlasten: 12000,
              autokosten: 16000,
              algemeneKosten: 7000,
              omzet: 240000,
              financieleBaten: 2100,
              resultaatDeelnemingen: 254090,
              vpb: 10605
            },
            vwDetail: { omzet: { managementFee: 240000 } },
            div: { dividenduitkering: 60000 },
            geldstromen: {
              ontvangenFee: { ond_rv_groep: 240000 },
              ontvangenDividend: { ond_rv_groep: 120000 },
              dividendDGA: 60000
            }
          },
          "2023": {
            status: "definitief",
            balans: {
              fvaDeelnemingen: 2696510,
              liquideMiddelen: 449468,
              evKapitaal: 18000,
              evWinstreserve: 3121378,
              klOverig: 3000,
              klVPB: 3600
            },
            vw: {
              salarisDGA: 138000,
              socialeLasten: 4600,
              pensioenlasten: 12000,
              autokosten: 16500,
              algemeneKosten: 7200,
              omzet: 250000,
              financieleBaten: 3328,
              resultaatDeelnemingen: 312420,
              vpb: 14255
            },
            vwDetail: { omzet: { managementFee: 250000 } },
            div: { dividenduitkering: 80000 },
            geldstromen: {
              ontvangenFee: { ond_rv_groep: 250000 },
              ontvangenDividend: { ond_rv_groep: 135000 },
              dividendDGA: 80000
            }
          },
          "2024": {
            status: "definitief",
            balans: {
              fvaDeelnemingen: 2798714,
              effecten: 200000,
              liquideMiddelen: 368392,
              evKapitaal: 18000,
              evWinstreserve: 3342406,
              klOverig: 3000,
              klVPB: 3700
            },
            vw: {
              salarisDGA: 144000,
              socialeLasten: 4800,
              pensioenlasten: 12500,
              autokosten: 17000,
              algemeneKosten: 7400,
              omzet: 260000,
              financieleBaten: 4495,
              resultaatDeelnemingen: 237204,
              vpb: 14971
            },
            vwDetail: { omzet: { managementFee: 260000 } },
            div: { dividenduitkering: 80000 },
            geldstromen: {
              ontvangenFee: { ond_rv_groep: 260000 },
              ontvangenDividend: { ond_rv_groep: 135000 },
              dividendDGA: 80000
            }
          },
          "2025": {
            status: "definitief",
            balans: {
              fvaDeelnemingen: 3015162,
              effecten: 200000,
              liquideMiddelen: 488115,
              evKapitaal: 18000,
              evWinstreserve: 3678177,
              klOverig: 3000,
              klVPB: 4100
            },
            vw: {
              salarisDGA: 150000,
              socialeLasten: 5000,
              pensioenlasten: 13000,
              autokosten: 17500,
              algemeneKosten: 7600,
              financieleBaten: 8684,
              omzet: 270000,
              resultaatDeelnemingen: 366448,
              vpb: 16261
            },
            vwDetail: { financieleBaten: { overig: 5000, rente: 3684 }, omzet: { managementFee: 270000 } },
            div: { dividenduitkering: 100000 },
            geldstromen: {
              ontvangenFee: { ond_rv_groep: 270000 },
              ontvangenDividend: { ond_rv_groep: 150000 },
              dividendDGA: 100000
            }
          },
          "2026": {
            status: "tussentijds",
            van: "2026-01-01",
            tot: "2026-09-30",
            balans: {
              fvaDeelnemingen: 3144187,
              effecten: 200000,
              liquideMiddelen: 589328,
              evKapitaal: 18000,
              evWinstreserve: 3909415,
              klOverig: 3000,
              klVPB: 3100
            },
            vw: {
              salarisDGA: 117000,
              socialeLasten: 3900,
              pensioenlasten: 9750,
              autokosten: 13500,
              algemeneKosten: 5800,
              financieleBaten: 7411,
              omzet: 207000,
              resultaatDeelnemingen: 279025,
              vpb: 12248
            },
            vwDetail: { financieleBaten: { overig: 3750, rente: 3661 }, omzet: { managementFee: 207000 } },
            div: { dividenduitkering: 100000 },
            geldstromen: {
              ontvangenFee: { ond_rv_groep: 207000 },
              ontvangenDividend: { ond_rv_groep: 150000 },
              dividendDGA: 100000
            }
          }
        }
      }
    ],
    ib: {
      "2023": {
        perOnd: { ond_rv_groep: { loon: 0 }, ond_rv_holding: { loon: 138000, bijtelling: 9400, dividend: 80000 } },
        box3: 85000
      },
      "2024": {
        perOnd: { ond_rv_groep: { loon: 0 }, ond_rv_holding: { loon: 144000, bijtelling: 9600, dividend: 80000 } },
        box3: 120000
      },
      "2025": {
        perOnd: { ond_rv_groep: { loon: 0 }, ond_rv_holding: { loon: 150000, bijtelling: 9800, dividend: 100000 } },
        box3: 165000
      },
      "2026": { perOnd: { ond_rv_groep: { loon: 0 }, ond_rv_holding: { loon: 117000, bijtelling: 7350, dividend: 100000 } } }
    },
    organogram: {
      knopen: [
        {
          id: "k_broer",
          soort: "bv",
          naam: "K. Rietveld Holding B.V.",
          toelichting: "Holding van de broer (productiedirecteur); 35% van de gewone aandelen; factureert een management fee aan de groep"
        },
        {
          id: "k_zus",
          soort: "bv",
          naam: "J. Rietveld Beheer B.V.",
          toelichting: "Holding van de zus (niet actief in het bedrijf); 35% van de gewone aandelen"
        }
      ],
      lijnen: [
        { id: "l1", van: "k_broer", naar: "ond_rv_groep", pct: 35, soort: "aandelen" },
        { id: "l2", van: "k_zus", naar: "ond_rv_groep", pct: 35, soort: "aandelen" }
      ]
    },
    afdeling: "IMV",
    weergave: "viiz",
    notities: {
      algemeen: "Fictief voorbeeld: 30% van de gewone aandelen en alle prioriteitsaandelen in een kaasgroep.\n\nStructuur\nE.M. Rietveld\n    > 100% E.M. Rietveld Holding B.V.\n        > 30% Rietveld Kaasgroep B.V. (gewone aandelen) en alle prioriteitsaandelen (zeggenschap)\n            > 100% Rietveld Kaasmakerij B.V. (geconsolideerd)\n            > 100% Rietveld Kaashandel B.V. (geconsolideerd)\n    35% K. Rietveld Holding B.V. en 35% J. Rietveld Beheer B.V. (gewone aandelen)\n\nWaar let je op?\n- E.M. Rietveld Holding heeft 30% van de gewone aandelen, maar ook alle prioriteitsaandelen. Die geven het recht om de bestuurders voor te dragen en de winstbestemming vast te stellen. Daarom staat bij Rietveld Kaasgroep \"zeggenschap\" aan: InCoyle behandelt de groep als beheerst (zeggenschap via de keten), met een economisch belang van 30%. Leg de statuten met de rechten van de prioriteitsaandelen in het dossier.\n- Rietveld Kaasgroep staat in InCoyle met de geconsolideerde cijfers: omzet 2025 € 36.300.000. De leveringen van de kaasmakerij aan de kaashandel (€ 4.700.000) en de management fees binnen de groep (€ 975.000) vallen weg. De kaasmakerij en de kaashandel staan op \"geconsolideerd\" en tellen niet nog een keer mee. Het geconsolideerde eigen vermogen is gelijk aan dat van de groep zelf: € 10.050.539 eind 2025.\n- Volg de geldstromen: de holding factureert de groep een management fee (€ 270.000 in 2025) en betaalt daaruit het loon van de DGA (€ 150.000). De groep keert elk jaar dividend uit; 30% gaat naar de holding (€ 150.000 van € 500.000 in 2025). Ook de holding van de broer factureert een management fee; die staat bij de groep onder salaris / management fee DGA.\n- ABN AMRO rekent met de BZI van de holding: gemiddeld DGA-inkomen € 134.400 (loon min bijtelling) plus gemiddeld uitgekeerd dividend € 86.667 = € 221.067. Het dividend aan de DGA (€ 80.000, € 80.000, € 100.000) is gedekt door het dividend dat de holding van de groep ontvangt (€ 135.000, € 135.000, € 150.000).\n- De kaashandel financiert de voorraad rijpende kaas met een rekening-courantkrediet van € 3.894.527 (eind 2025). Beoordeel de solvabiliteit en liquiditeit op de geconsolideerde balans (solvabiliteit 48%), niet alleen op de balans van de holding.",
      controles: { google: "Ja", kvk: "Ja", boekhouder: "Ja", aflos: "Ja", ubo: "Ja", big: "N.v.t.", lrk: "N.v.t." },
      boekhouder: { optie: "1", lijst: [{ naam: "Weidegang Accountants", kvk: "00009511", raAa: true }] }
    },
    historie: [{ at: "2026-11-16T09:00:00.000Z", door: "A. de Groot", actie: "Oefendossier aangemaakt" }]
  },
  {
    id: "dos_demo_bijzonder_verkoop",
    type: "dossier",
    nummer: "ZIB-2026-0152",
    soort: "IKV",
    kader: "ING",
    demo: true,
    groepsvoorbeeld: true,
    status: "beoordeling_1",
    statusDatum: "2026-11-16T09:00:00.000Z",
    niveau: "Top",
    behandelaar: "A. de Groot",
    advieskantoorId: "adv_demo_rijnmond",
    aangemaakt: "2026-11-16T09:00:00.000Z",
    gewijzigd: "2026-11-16T09:00:00.000Z",
    berekeningsdatum: "2026-11-16",
    datumAanvraag: "2026-11-16",
    label: "ING",
    leningnummer: "DEMO-0152",
    via: "Adviseur",
    aanvrager: {
      voorletters: "L.",
      tussenvoegsel: "van",
      achternaam: "Rijswijk",
      geslacht: "M",
      geboortedatum: "1981-12-05",
      woonplaats: "Breda"
    },
    instellingen: { laatsteToetsjaar: 2025, controlejaar: true, initieelAantalOndernemingen: 2, box2Route: "route1" },
    loondienst: { meenemen: false, voorStartMeenemen: true },
    ondernemingen: [
      {
        id: "ond_lvr_helioz",
        naam: "Helioz Zonne-energie B.V.",
        rechtsvorm: "BV",
        kvk: "00001522",
        activiteit: "Ontwerp en installatie van zonnepanelen en thuisbatterijen voor bedrijven en particulieren",
        startdatum: "2012-05-01",
        aandeelPct: 40,
        direct: false,
        parentId: "ond_lvr_holding",
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        medewerkers: 28,
        sbi: "43.21 Elektrotechnische bouwinstallatie",
        jaren: {
          "2022": {
            status: "definitief",
            aandeelPct: 100,
            balans: {
              mvaMachines: 48000,
              mvaOverig: 480000,
              voorraden: 792100,
              onderhandenWerk: 299200,
              debiteuren: 854800,
              vordOB: 40000,
              vordOverig: 45000,
              liquideMiddelen: 950214,
              evKapitaal: 18000,
              evWinstreserve: 2293114,
              vzGarantie: 200000,
              klCrediteuren: 509200,
              klLoonheffing: 105000,
              klOB: 130000,
              klOverig: 230000,
              klVPB: 24000
            },
            vw: {
              omzet: 7800000,
              inkoopwaarde: 4130000,
              uitbesteedWerk: 520000,
              lonen: 1280000,
              salarisDGA: 96000,
              socialeLasten: 290000,
              pensioenlasten: 70000,
              huisvesting: 140000,
              autokosten: 260000,
              verkoopkosten: 180000,
              kantoorkosten: 45000,
              algemeneKosten: 120000,
              afschrijvingMVA: 112000,
              overigeKosten: 20000,
              vpb: 95886,
              fte: 26
            },
            div: { dividenduitkering: 350000 },
            bzi: { managementFee: 0, internDividend: 350000 }
          },
          "2023": {
            status: "definitief",
            aandeelPct: 100,
            balans: {
              mvaMachines: 38400,
              mvaOverig: 582000,
              voorraden: 958900,
              onderhandenWerk: 360500,
              debiteuren: 1030100,
              vordOB: 40000,
              vordOverig: 45000,
              liquideMiddelen: 790589,
              evKapitaal: 18000,
              evWinstreserve: 2457289,
              vzGarantie: 240000,
              klCrediteuren: 616400,
              klLoonheffing: 105000,
              klOB: 130000,
              klOverig: 230000,
              klVPB: 48800
            },
            vw: {
              omzet: 9400000,
              inkoopwaarde: 5000000,
              uitbesteedWerk: 610000,
              lonen: 1460000,
              salarisDGA: 98000,
              socialeLasten: 330000,
              pensioenlasten: 80000,
              huisvesting: 150000,
              autokosten: 300000,
              verkoopkosten: 210000,
              kantoorkosten: 50000,
              algemeneKosten: 135000,
              afschrijvingMVA: 127600,
              overigeKosten: 40000,
              vpb: 195225,
              fte: 29
            },
            div: { dividenduitkering: 450000 },
            bzi: { managementFee: 0, internDividend: 450000 }
          },
          "2024": {
            status: "definitief",
            aandeelPct: 100,
            balans: {
              mvaMachines: 30700,
              mvaOverig: 546600,
              voorraden: 824700,
              onderhandenWerk: 310700,
              debiteuren: 887700,
              vordOB: 40000,
              vordOverig: 45000,
              liquideMiddelen: 395135,
              evKapitaal: 18000,
              evWinstreserve: 1800835,
              vzGarantie: 250000,
              klCrediteuren: 530100,
              klLoonheffing: 105000,
              klOB: 130000,
              klOverig: 230000,
              klVPB: 16600
            },
            vw: {
              omzet: 8100000,
              inkoopwaarde: 4300000,
              uitbesteedWerk: 430000,
              lonen: 1490000,
              salarisDGA: 100000,
              socialeLasten: 335000,
              pensioenlasten: 82000,
              huisvesting: 155000,
              autokosten: 295000,
              verkoopkosten: 240000,
              kantoorkosten: 52000,
              algemeneKosten: 168000,
              afschrijvingMVA: 133100,
              overigeKosten: 10000,
              vpb: 66354,
              fte: 28
            },
            div: { dividenduitkering: 900000 },
            bzi: { managementFee: 0, internDividend: 900000 }
          },
          "2025": {
            status: "definitief",
            aandeelPct: 40,
            balans: {
              mvaMachines: 429600,
              mvaOverig: 662300,
              voorraden: 891800,
              onderhandenWerk: 341400,
              debiteuren: 975300,
              vordOB: 40000,
              vordOverig: 45000,
              liquideMiddelen: 622947,
              evKapitaal: 18000,
              evWinstreserve: 2063747,
              vzGarantie: 270000,
              llKrediet: 480000,
              klAflossing: 120000,
              klCrediteuren: 573300,
              klLoonheffing: 105000,
              klOB: 130000,
              klOverig: 230000,
              klVPB: 18300
            },
            vw: {
              omzet: 8900000,
              inkoopwaarde: 4650000,
              uitbesteedWerk: 470000,
              lonen: 1620000,
              socialeLasten: 360000,
              pensioenlasten: 90000,
              huisvesting: 165000,
              autokosten: 310000,
              verkoopkosten: 260000,
              kantoorkosten: 58000,
              algemeneKosten: 210000,
              salarisDGA: 150000,
              afschrijvingMVA: 185400,
              financieleLasten: 15600,
              overigeKosten: 20000,
              vpb: 73088,
              fte: 30
            },
            div: { dividenduitkering: 0 },
            bzi: { managementFee: 150000, internDividend: 0 }
          },
          "2026": {
            status: "tussentijds",
            van: "2026-01-01",
            tot: "2026-09-30",
            aandeelPct: 40,
            balans: {
              mvaMachines: 365200,
              mvaOverig: 674000,
              voorraden: 920500,
              onderhandenWerk: 352900,
              debiteuren: 1008200,
              vordOB: 40000,
              vordOverig: 45000,
              liquideMiddelen: 747460,
              evKapitaal: 18000,
              evWinstreserve: 2273660,
              vzGarantie: 280000,
              llKrediet: 390000,
              klAflossing: 120000,
              klCrediteuren: 591800,
              klLoonheffing: 105000,
              klOB: 130000,
              klOverig: 230000,
              klVPB: 14800
            },
            vw: {
              omzet: 6900000,
              inkoopwaarde: 3600000,
              uitbesteedWerk: 360000,
              lonen: 1250000,
              socialeLasten: 280000,
              pensioenlasten: 70000,
              huisvesting: 126000,
              autokosten: 236000,
              verkoopkosten: 198000,
              kantoorkosten: 44000,
              algemeneKosten: 150000,
              salarisDGA: 112500,
              afschrijvingMVA: 172700,
              financieleLasten: 21645,
              overigeKosten: 10000,
              vpb: 59242,
              fte: 30
            },
            div: { dividenduitkering: 0, aflossingenLVV: 90000 },
            bzi: { managementFee: 112500, internDividend: 0 }
          }
        }
      },
      {
        id: "ond_lvr_holding",
        naam: "LvR Holding B.V.",
        rechtsvorm: "BV",
        kvk: "00001521",
        activiteit: "Persoonlijke holding; vanaf 2025 managementdiensten aan Helioz Zonne-energie B.V. en vermogensbeheer",
        startdatum: "2012-05-01",
        aandeelPct: 100,
        direct: true,
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        sbi: "64.21 Financiële holdings",
        jaren: {
          "2022": {
            status: "definitief",
            balans: {
              fvaDeelnemingen: 2311114,
              liquideMiddelen: 640510,
              evKapitaal: 18000,
              evWinstreserve: 2931624,
              klOverig: 2000
            },
            vw: { algemeneKosten: 4500, financieleBaten: 5100, resultaatDeelnemingen: 441114, vpb: 90 },
            div: { dividenduitkering: 50000 },
            geldstromen: { ontvangenDividend: { ond_lvr_helioz: 350000 }, dividendDGA: 50000 }
          },
          "2023": {
            status: "definitief",
            balans: {
              fvaDeelnemingen: 2475289,
              liquideMiddelen: 1044766,
              evKapitaal: 18000,
              evWinstreserve: 3499855,
              klOverig: 2000,
              klVPB: 200
            },
            vw: { algemeneKosten: 4600, financieleBaten: 9608, resultaatDeelnemingen: 614175, vpb: 952 },
            div: { dividenduitkering: 50000 },
            geldstromen: { ontvangenDividend: { ond_lvr_helioz: 450000 }, dividendDGA: 50000 }
          },
          "2024": {
            status: "definitief",
            balans: {
              fvaDeelnemingen: 1818835,
              liquideMiddelen: 1893872,
              evKapitaal: 18000,
              evWinstreserve: 3692207,
              klOverig: 2000,
              klVPB: 500
            },
            vw: { algemeneKosten: 4800, financieleBaten: 15671, resultaatDeelnemingen: 243546, vpb: 2065 },
            div: { dividenduitkering: 60000 },
            geldstromen: { ontvangenDividend: { ond_lvr_helioz: 900000 }, dividendDGA: 60000 }
          },
          "2025": {
            status: "definitief",
            balans: {
              fvaDeelnemingen: 832699,
              effecten: 1500000,
              liquideMiddelen: 3703941,
              evKapitaal: 18000,
              evWinstreserve: 6012740,
              klOverig: 2000,
              klVPB: 3900
            },
            balansDetail: { fvaDeelnemingen: { overig: 832699 } },
            vw: {
              salarisDGA: 110000,
              socialeLasten: 4600,
              autokosten: 14000,
              algemeneKosten: 12500,
              financieleBaten: 73408,
              omzet: 150000,
              resultaatDeelnemingen: 105165,
              bijzondereBaten: 2398699,
              vpb: 15639
            },
            vwDetail: {
              financieleBaten: { overig: 45000, rente: 28408 },
              omzet: { managementFee: 150000 },
              bijzondereBaten: { boekwinst: 2398699 }
            },
            div: { dividenduitkering: 250000 },
            geldstromen: { ontvangenFee: { ond_lvr_helioz: 150000 }, dividendDGA: 250000 }
          },
          "2026": {
            status: "tussentijds",
            van: "2026-01-01",
            tot: "2026-09-30",
            balans: {
              fvaDeelnemingen: 916664,
              effecten: 1500000,
              liquideMiddelen: 4170376,
              evKapitaal: 18000,
              evWinstreserve: 6563140,
              klOverig: 2000,
              klVPB: 3900
            },
            balansDetail: { fvaDeelnemingen: { overig: 916664 } },
            vw: {
              salarisDGA: 82500,
              socialeLasten: 3500,
              autokosten: 10500,
              algemeneKosten: 9400,
              financieleBaten: 75419,
              omzet: 112500,
              resultaatDeelnemingen: 83965,
              bijzondereBaten: 400000,
              vpb: 15584
            },
            vwDetail: {
              financieleBaten: { overig: 33750, rente: 41669 },
              omzet: { managementFee: 112500 },
              bijzondereBaten: { boekwinst: 400000 }
            },
            div: { dividenduitkering: 0 },
            geldstromen: { ontvangenFee: { ond_lvr_helioz: 112500 } }
          }
        }
      }
    ],
    ib: {
      "2023": {
        perOnd: {
          ond_lvr_helioz: { loon: 98000, bijtelling: 7800, dividend: 0 },
          ond_lvr_holding: { dividend: 50000, loon: 0 }
        },
        box3: 64000
      },
      "2024": {
        perOnd: {
          ond_lvr_helioz: { loon: 100000, bijtelling: 8000, dividend: 0 },
          ond_lvr_holding: { dividend: 60000, loon: 0 }
        },
        box3: 71000
      },
      "2025": {
        perOnd: { ond_lvr_helioz: { loon: 0 }, ond_lvr_holding: { loon: 110000, bijtelling: 8200, dividend: 250000 } },
        box3: 268000
      },
      "2026": { perOnd: { ond_lvr_helioz: { loon: 0 }, ond_lvr_holding: { loon: 82500, bijtelling: 6150, dividend: 0 } } }
    },
    organogram: {
      knopen: [
        {
          id: "k_fonds",
          soort: "bv",
          naam: "Zonnekracht Participaties II B.V.",
          toelichting: "Investeringsfonds (fictief); kocht per 1 januari 2025 60% van de aandelen"
        }
      ],
      lijnen: [{ id: "l1", van: "k_fonds", naar: "ond_lvr_helioz", pct: 60, soort: "aandelen" }],
      situaties: [
        {
          id: "s1",
          titel: "Situatie tot en met 31 december 2024",
          tekst: "L. van Rijswijk\n    > 100% LvR Holding B.V.\n        > 100% Helioz Zonne-energie B.V."
        }
      ]
    },
    beleidsinvoer: { ING: { ondernemersduur: "drie", arbeidsinkomenDga: 102667 } },
    weergave: "viiz",
    notities: {
      algemeen: "Fictief voorbeeld: holding verkocht 60% van de werkmaatschappij aan een investeringsfonds (1 januari 2025).\n\nStructuur\nL. van Rijswijk\n    > 100% LvR Holding B.V.\n        > 40% Helioz Zonne-energie B.V. (tot en met 2024: 100%; 60% bij Zonnekracht Participaties II B.V.)\n\nWaar let je op?\n- Tot en met 2024 had LvR Holding 100% van Helioz. Per 1 januari 2025 is 60% verkocht aan Zonnekracht Participaties II. In InCoyle staat het belang per jaar: 100% (2023), 100% (2024) en 40% (2025). Met 40% heeft de holding geen meerderheid meer in Helioz.\n- De verkoopwinst van € 2.398.699 (opbrengst € 3.600.000 min kosten € 110.000 min boekwaarde € 1.091.301) staat in 2025 bij de holding onder de bijzondere baten. Door de deelnemingsvrijstelling betaalt de holding daarover geen vennootschapsbelasting (vpb 2025: € 15.639). De earn-out van € 400.000 in 2026 is ook eenmalig. Beide tellen niet mee als bestendig inkomen.\n- Het loon van de DGA kwam tot en met 2024 uit Helioz (€ 98.000 en € 100.000) en komt vanaf 2025 uit de holding (€ 110.000). De holding factureert Helioz daarvoor een management fee (€ 150.000 in 2025). Omdat het loon van werkgever wisselt, staat het onderbouwde arbeidsinkomen bij de ING-invoer: € 102.667 (gemiddelde van de drie jaren, lager dan het laatste jaar). InCoyle vraagt toch om onderbouwing, omdat de holding in 2023 en 2024 geen loon betaalde: gebruik de IB-aangiften.\n- Helioz heeft in 2025 een groeifinanciering van € 600.000 aangetrokken. Het convenant van de bank staat geen dividend toe tot en met boekjaar 2026. Het resultaat van Helioz blijft dus in de vennootschap. ING telt alleen het arbeidsinkomen: € 102.667.\n- Let op eenmalige uitkeringen: vóór de verkoop keerde Helioz in 2024 € 900.000 dividend uit aan de holding, en in 2025 keerde de holding € 250.000 uit aan de DGA uit de verkoopopbrengst. In de jaren daarvoor was het dividend aan de DGA € 50.000, € 50.000, € 60.000.",
      controles: { google: "Ja", kvk: "Ja", boekhouder: "Ja", aflos: "Ja", ubo: "Ja", big: "N.v.t.", lrk: "N.v.t." },
      boekhouder: { optie: "1", lijst: [{ naam: "Singelpark Accountants", kvk: "00009521", raAa: true }] }
    },
    historie: [{ at: "2026-11-16T09:00:00.000Z", door: "A. de Groot", actie: "Oefendossier aangemaakt" }]
  },
  {
    id: "dos_demo_bijzonder_fiscale-eenheid",
    type: "dossier",
    nummer: "ZIB-2026-0153",
    soort: "IKV",
    kader: "NN",
    demo: true,
    groepsvoorbeeld: true,
    status: "beoordeling_1",
    statusDatum: "2026-11-16T09:00:00.000Z",
    niveau: "Top",
    behandelaar: "A. de Groot",
    advieskantoorId: "adv_demo_vandijk",
    aangemaakt: "2026-11-16T09:00:00.000Z",
    gewijzigd: "2026-11-16T09:00:00.000Z",
    berekeningsdatum: "2026-11-16",
    datumAanvraag: "2026-11-16",
    label: "Nationale-Nederlanden",
    leningnummer: "DEMO-0153",
    via: "Adviseur",
    aanvrager: {
      voorletters: "H.J.",
      achternaam: "Westerbeek",
      geslacht: "M",
      geboortedatum: "1971-03-14",
      woonplaats: "Almelo"
    },
    instellingen: { laatsteToetsjaar: 2025, controlejaar: true, initieelAantalOndernemingen: 4, box2Route: "route1" },
    loondienst: { meenemen: false, voorStartMeenemen: true },
    ondernemingen: [
      {
        id: "ond_wb_vastgoed",
        naam: "Westerbeek Vastgoed B.V.",
        rechtsvorm: "BV",
        kvk: "00001532",
        activiteit: "Eigenaar van het depot aan de Transportweg; verhuurt het aan Westerbeek Transport B.V.",
        startdatum: "2004-01-01",
        aandeelPct: 100,
        direct: false,
        parentId: "ond_wb_holding",
        geconsolideerd: true,
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        sbi: "68.20 Verhuur van eigen of geleasd onroerend goed",
        jaren: {
          "2022": {
            status: "definitief",
            balans: {
              mvaGebouwen: 1916250,
              liquideMiddelen: 118555,
              evKapitaal: 18000,
              evWinstreserve: 887805,
              llLeningen: 1060000,
              klAflossing: 60000,
              klOverig: 9000
            },
            balansDetail: { llLeningen: { hypothecair: 1060000 } },
            vw: {
              algemeneKosten: 21000,
              huisvesting: 14000,
              omzet: 175000,
              afschrijvingMVA: 33750,
              financieleLasten: 39100,
              vpb: 12345
            },
            vwDetail: { huisvesting: { onderhoud: 14000 } },
            div: { dividenduitkering: 30000, aflossingenLVV: 60000 },
            bzi: { managementFee: 0, internDividend: 30000 }
          },
          "2023": {
            status: "definitief",
            balans: {
              mvaGebouwen: 1882500,
              liquideMiddelen: 117986,
              evKapitaal: 18000,
              evWinstreserve: 913486,
              llLeningen: 1000000,
              klAflossing: 60000,
              klOverig: 9000
            },
            balansDetail: { llLeningen: { hypothecair: 1000000 } },
            vw: {
              algemeneKosten: 22000,
              huisvesting: 16000,
              omzet: 182000,
              afschrijvingMVA: 33750,
              financieleLasten: 37060,
              vpb: 17509
            },
            vwDetail: { huisvesting: { onderhoud: 16000 } },
            div: { dividenduitkering: 30000, aflossingenLVV: 60000 },
            bzi: { managementFee: 0, internDividend: 30000 }
          },
          "2024": {
            status: "definitief",
            balans: {
              mvaGebouwen: 1848750,
              mvaMachines: 156700,
              liquideMiddelen: 144629,
              evKapitaal: 18000,
              evWinstreserve: 973079,
              llLeningen: 940000,
              klAflossing: 60000,
              llGroep: 150000,
              klOverig: 9000
            },
            balansDetail: { llLeningen: { hypothecair: 940000 } },
            vw: {
              algemeneKosten: 23000,
              huisvesting: 12000,
              omzet: 189000,
              financieleLasten: 38020,
              afschrijvingMVA: 42050,
              vpb: 14337
            },
            vwDetail: { huisvesting: { onderhoud: 12000 } },
            div: { dividenduitkering: 0, aflossingenLVV: 60000 },
            bzi: { managementFee: 0, internDividend: 0 }
          },
          "2025": {
            status: "definitief",
            balans: {
              mvaGebouwen: 1815000,
              mvaMachines: 141000,
              liquideMiddelen: 148708,
              evKapitaal: 18000,
              evWinstreserve: 1002708,
              llLeningen: 880000,
              klAflossing: 60000,
              llGroep: 135000,
              klOverig: 9000
            },
            balansDetail: { llLeningen: { hypothecair: 880000 } },
            vw: {
              algemeneKosten: 24000,
              huisvesting: 18000,
              omzet: 195000,
              financieleLasten: 38680,
              afschrijvingMVA: 49450,
              vpb: 15241
            },
            vwDetail: { huisvesting: { onderhoud: 18000 } },
            div: { dividenduitkering: 20000, aflossingenLVV: 60000 },
            bzi: { managementFee: 0, internDividend: 20000 }
          },
          "2026": {
            status: "tussentijds",
            van: "2026-01-01",
            tot: "2026-09-30",
            balans: {
              mvaGebouwen: 1789700,
              mvaMachines: 130400,
              liquideMiddelen: 151992,
              evKapitaal: 18000,
              evWinstreserve: 1026342,
              llLeningen: 835000,
              klAflossing: 60000,
              llGroep: 123750,
              klOverig: 9000
            },
            balansDetail: { llLeningen: { hypothecair: 835000 } },
            vw: {
              algemeneKosten: 18500,
              huisvesting: 11000,
              omzet: 150000,
              financieleLasten: 27277,
              afschrijvingMVA: 35900,
              vpb: 13689
            },
            vwDetail: { huisvesting: { onderhoud: 11000 } },
            div: { dividenduitkering: 20000, aflossingenLVV: 45000 },
            bzi: { managementFee: 0, internDividend: 20000 }
          }
        }
      },
      {
        id: "ond_wb_transport",
        naam: "Westerbeek Transport B.V.",
        rechtsvorm: "BV",
        kvk: "00001533",
        activiteit: "Nationaal en internationaal wegtransport van gekoeld en verpakt stukgoed",
        startdatum: "2004-01-01",
        aandeelPct: 100,
        direct: false,
        parentId: "ond_wb_holding",
        geconsolideerd: true,
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        medewerkers: 50,
        sbi: "49.41 Goederenvervoer over de weg",
        jaren: {
          "2022": {
            status: "definitief",
            balans: {
              mvaMachines: 162000,
              mvaOverig: 2704400,
              debiteuren: 940300,
              vordOverig: 88000,
              klGroep: 60000,
              liquideMiddelen: 400489,
              evKapitaal: 18000,
              evWinstreserve: 1748789,
              llKrediet: 1210000,
              klAflossing: 420000,
              klCrediteuren: 257100,
              klLoonheffing: 203300,
              klOB: 98000,
              klOverig: 280000
            },
            vw: {
              omzet: 7800000,
              uitbesteedWerk: 1300000,
              lonen: 2260000,
              socialeLasten: 470000,
              pensioenlasten: 215000,
              autokosten: 1980000,
              huisvesting: 211000,
              verkoopkosten: 48000,
              kantoorkosten: 58000,
              algemeneKosten: 150000,
              salarisDGA: 220000,
              afschrijvingMVA: 483600,
              financieleLasten: 83640,
              vpb: 58971,
              fte: 46
            },
            vwDetail: { huisvesting: { overig: 36000, huur: 175000 } },
            div: { dividenduitkering: 150000, aflossingenLVV: 420000 },
            bzi: { managementFee: 220000, internDividend: 150000 }
          },
          "2023": {
            status: "definitief",
            balans: {
              mvaMachines: 183800,
              mvaOverig: 2786900,
              debiteuren: 1006600,
              vordOverig: 88000,
              klGroep: 80000,
              liquideMiddelen: 429084,
              evKapitaal: 18000,
              evWinstreserve: 1869384,
              llKrediet: 1240000,
              klAflossing: 420000,
              klCrediteuren: 275700,
              klLoonheffing: 213300,
              klOB: 98000,
              klOverig: 280000
            },
            vw: {
              omzet: 8350000,
              uitbesteedWerk: 1400000,
              lonen: 2380000,
              socialeLasten: 500000,
              pensioenlasten: 228000,
              autokosten: 2120000,
              huisvesting: 220000,
              verkoopkosten: 52000,
              kantoorkosten: 61000,
              algemeneKosten: 158000,
              salarisDGA: 230000,
              afschrijvingMVA: 495700,
              financieleLasten: 83895,
              vpb: 100810,
              fte: 48
            },
            vwDetail: { huisvesting: { overig: 38000, huur: 182000 } },
            div: { dividenduitkering: 200000, aflossingenLVV: 420000 },
            bzi: { managementFee: 230000, internDividend: 200000 }
          },
          "2024": {
            status: "definitief",
            balans: {
              mvaMachines: 165400,
              mvaOverig: 2736600,
              debiteuren: 978800,
              vordOverig: 88000,
              klGroep: 120000,
              liquideMiddelen: 583901,
              evKapitaal: 18000,
              evWinstreserve: 1959201,
              llKrediet: 1170000,
              klAflossing: 420000,
              klCrediteuren: 268300,
              klLoonheffing: 219200,
              klOB: 98000,
              klOverig: 280000
            },
            vw: {
              omzet: 8120000,
              uitbesteedWerk: 1390000,
              lonen: 2450000,
              socialeLasten: 515000,
              pensioenlasten: 236000,
              autokosten: 2090000,
              huisvesting: 229000,
              verkoopkosten: 54000,
              kantoorkosten: 63000,
              algemeneKosten: 165000,
              salarisDGA: 235000,
              afschrijvingMVA: 498700,
              financieleLasten: 82875,
              vpb: 21608,
              fte: 49
            },
            vwDetail: { huisvesting: { overig: 40000, huur: 189000 } },
            div: { dividenduitkering: 0, aflossingenLVV: 420000 },
            bzi: { managementFee: 235000, internDividend: 0 }
          },
          "2025": {
            status: "definitief",
            balans: {
              mvaMachines: 205900,
              mvaOverig: 2869100,
              debiteuren: 1048800,
              vordOverig: 88000,
              klGroep: 90000,
              liquideMiddelen: 515741,
              evKapitaal: 18000,
              evWinstreserve: 2060041,
              llKrediet: 1250000,
              klAflossing: 420000,
              klCrediteuren: 283200,
              klLoonheffing: 228300,
              klOB: 98000,
              klOverig: 280000
            },
            vw: {
              omzet: 8700000,
              uitbesteedWerk: 1480000,
              lonen: 2560000,
              socialeLasten: 540000,
              pensioenlasten: 246000,
              autokosten: 2180000,
              huisvesting: 236000,
              verkoopkosten: 57000,
              kantoorkosten: 66000,
              algemeneKosten: 172000,
              salarisDGA: 245000,
              afschrijvingMVA: 507000,
              financieleLasten: 83130,
              vpb: 77030,
              fte: 50
            },
            vwDetail: { huisvesting: { overig: 41000, huur: 195000 } },
            div: { dividenduitkering: 150000, aflossingenLVV: 420000 },
            bzi: { managementFee: 245000, internDividend: 150000 }
          },
          "2026": {
            status: "tussentijds",
            van: "2026-01-01",
            tot: "2026-09-30",
            balans: {
              mvaMachines: 190500,
              mvaOverig: 2882000,
              debiteuren: 1080100,
              vordOverig: 88000,
              klGroep: 140000,
              liquideMiddelen: 511664,
              evKapitaal: 18000,
              evWinstreserve: 2095564,
              llKrediet: 1235000,
              klAflossing: 420000,
              klCrediteuren: 285700,
              klLoonheffing: 180000,
              klOB: 98000,
              klOverig: 280000
            },
            vw: {
              omzet: 6720000,
              uitbesteedWerk: 1130000,
              lonen: 1980000,
              socialeLasten: 418000,
              pensioenlasten: 190000,
              autokosten: 1650000,
              huisvesting: 182000,
              verkoopkosten: 44000,
              kantoorkosten: 51000,
              algemeneKosten: 132000,
              salarisDGA: 187500,
              afschrijvingMVA: 382500,
              financieleLasten: 63591,
              vpb: 73886,
              fte: 51
            },
            vwDetail: { huisvesting: { overig: 32000, huur: 150000 } },
            div: { dividenduitkering: 200000, aflossingenLVV: 315000 },
            bzi: { managementFee: 187500, internDividend: 200000 }
          }
        }
      },
      {
        id: "ond_wb_flex",
        naam: "Westerbeek Flex B.V.",
        rechtsvorm: "BV",
        kvk: "00001534",
        activiteit: "Uitzenden van chauffeurs en logistiek personeel; levert ook chauffeurs aan Westerbeek Transport B.V.",
        startdatum: "2014-09-01",
        aandeelPct: 100,
        direct: false,
        parentId: "ond_wb_holding",
        geconsolideerd: true,
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        medewerkers: 6,
        sbi: "78.20 Uitzendbureaus",
        jaren: {
          "2022": {
            status: "definitief",
            balans: {
              mvaOverig: 20000,
              debiteuren: 296300,
              vordOverig: 22000,
              liquideMiddelen: 257773,
              liquideNietVrij: 75000,
              evKapitaal: 18000,
              evWinstreserve: 201373,
              klLoonheffing: 156700,
              klOB: 90000,
              klOverig: 130000
            },
            vw: {
              omzet: 2600000,
              lonen: 1880000,
              socialeLasten: 345000,
              pensioenlasten: 42000,
              huisvesting: 24000,
              autokosten: 19000,
              verkoopkosten: 46000,
              kantoorkosten: 22000,
              algemeneKosten: 72000,
              salarisDGA: 60000,
              afschrijvingMVA: 5000,
              vpb: 15627,
              fte: 6
            },
            div: { dividenduitkering: 60000 },
            bzi: { managementFee: 60000, internDividend: 60000 }
          },
          "2023": {
            status: "definitief",
            balans: {
              mvaOverig: 26800,
              debiteuren: 331900,
              vordOverig: 22000,
              liquideMiddelen: 243875,
              liquideNietVrij: 82000,
              evKapitaal: 18000,
              evWinstreserve: 213275,
              klLoonheffing: 173300,
              klOB: 90000,
              klOverig: 130000
            },
            vw: {
              omzet: 2890000,
              lonen: 2080000,
              socialeLasten: 382000,
              pensioenlasten: 46000,
              huisvesting: 25000,
              autokosten: 20000,
              verkoopkosten: 50000,
              kantoorkosten: 23000,
              algemeneKosten: 78000,
              salarisDGA: 60000,
              afschrijvingMVA: 5200,
              vpb: 28898,
              fte: 6
            },
            div: { dividenduitkering: 80000 },
            bzi: { managementFee: 60000, internDividend: 80000 }
          },
          "2024": {
            status: "definitief",
            balans: {
              mvaOverig: 21400,
              debiteuren: 245000,
              vordOverig: 22000,
              liquideMiddelen: 238236,
              liquideNietVrij: 64000,
              evKapitaal: 18000,
              evWinstreserve: 144436,
              klLoonheffing: 144200,
              klOB: 90000,
              klOverig: 130000
            },
            vw: {
              omzet: 2320000,
              lonen: 1730000,
              socialeLasten: 318000,
              pensioenlasten: 39000,
              huisvesting: 26000,
              autokosten: 20000,
              verkoopkosten: 55000,
              kantoorkosten: 24000,
              algemeneKosten: 128000,
              salarisDGA: 60000,
              afschrijvingMVA: 5400,
              vpb: -16561,
              fte: 6
            },
            div: { dividenduitkering: 0 },
            bzi: { managementFee: 60000, internDividend: 0 }
          },
          "2025": {
            status: "definitief",
            balans: {
              mvaOverig: 30600,
              debiteuren: 286400,
              vordOverig: 22000,
              liquideMiddelen: 263824,
              liquideNietVrij: 78000,
              evKapitaal: 18000,
              evWinstreserve: 207324,
              klLoonheffing: 157500,
              klOB: 90000,
              klOverig: 130000
            },
            vw: {
              omzet: 2630000,
              lonen: 1890000,
              socialeLasten: 347000,
              pensioenlasten: 42000,
              huisvesting: 26000,
              autokosten: 21000,
              verkoopkosten: 52000,
              kantoorkosten: 24000,
              algemeneKosten: 80000,
              salarisDGA: 60000,
              afschrijvingMVA: 5800,
              vpb: 19312,
              fte: 6
            },
            div: { dividenduitkering: 0 },
            bzi: { managementFee: 60000, internDividend: 0 }
          },
          "2026": {
            status: "tussentijds",
            van: "2026-01-01",
            tot: "2026-09-30",
            balans: {
              mvaOverig: 26000,
              debiteuren: 305800,
              vordOverig: 22000,
              liquideMiddelen: 235441,
              liquideNietVrij: 85000,
              evKapitaal: 18000,
              evWinstreserve: 226241,
              klLoonheffing: 125000,
              klOB: 90000,
              klOverig: 130000
            },
            vw: {
              omzet: 2090000,
              lonen: 1500000,
              socialeLasten: 276000,
              pensioenlasten: 33000,
              huisvesting: 20000,
              autokosten: 16000,
              verkoopkosten: 40000,
              kantoorkosten: 18000,
              algemeneKosten: 60000,
              salarisDGA: 45000,
              afschrijvingMVA: 4600,
              vpb: 18483,
              fte: 6
            },
            div: { dividenduitkering: 40000 },
            bzi: { managementFee: 45000, internDividend: 40000 }
          }
        }
      },
      {
        id: "ond_wb_holding",
        naam: "Westerbeek Holding B.V.",
        rechtsvorm: "BV",
        kvk: "00001531",
        activiteit: "Houdstermaatschappij en directie van de groep; moedermaatschappij van de fiscale eenheid; maakt een geconsolideerde jaarrekening",
        startdatum: "2004-01-01",
        aandeelPct: 100,
        direct: true,
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        sbi: "64.21 Financiële holdings",
        jaren: {
          "2022": {
            status: "definitief",
            balans: {
              liquideMiddelen: 1446790,
              evKapitaal: 45000,
              evWinstreserve: 3538540,
              klOverig: 431000,
              klVPB: 26400,
              mvaGebouwen: 1916250,
              llLeningen: 1060000,
              klAflossing: 480000,
              mvaMachines: 162000,
              mvaOverig: 2724400,
              debiteuren: 1236600,
              vordOverig: 110000,
              llKrediet: 1210000,
              klCrediteuren: 257100,
              klLoonheffing: 360000,
              klOB: 188000,
              liquideNietVrij: 75000
            },
            balansDetail: { llLeningen: { hypothecair: 1060000 } },
            vw: {
              salarisDGA: 120000,
              socialeLasten: 819800,
              pensioenlasten: 271000,
              autokosten: 2016000,
              algemeneKosten: 269000,
              omzet: 9880000,
              financieleBaten: 4200,
              vpb: 105770,
              huisvesting: 74000,
              afschrijvingMVA: 522350,
              financieleLasten: 122740,
              uitbesteedWerk: 780000,
              lonen: 4140000,
              verkoopkosten: 94000,
              kantoorkosten: 80000,
              fte: 52
            },
            vwDetail: { huisvesting: { onderhoud: 14000, overig: 60000 } },
            div: { dividenduitkering: 40000, aflossingenLVV: 480000 },
            geldstromen: {
              ontvangenFee: { ond_wb_transport: 220000, ond_wb_flex: 60000 },
              ontvangenDividend: { ond_wb_vastgoed: 30000, ond_wb_transport: 150000, ond_wb_flex: 60000 },
              dividendDGA: 40000
            }
          },
          "2023": {
            status: "definitief",
            balans: {
              liquideMiddelen: 1800667,
              evKapitaal: 45000,
              evWinstreserve: 4039567,
              klOverig: 431000,
              klVPB: 43300,
              mvaGebouwen: 1882500,
              llLeningen: 1000000,
              klAflossing: 480000,
              mvaMachines: 183800,
              mvaOverig: 2813700,
              debiteuren: 1338500,
              vordOverig: 110000,
              llKrediet: 1240000,
              klCrediteuren: 275700,
              klLoonheffing: 386600,
              klOB: 188000,
              liquideNietVrij: 82000
            },
            balansDetail: { llLeningen: { hypothecair: 1000000 } },
            vw: {
              salarisDGA: 126000,
              socialeLasten: 886800,
              pensioenlasten: 288000,
              autokosten: 2157000,
              algemeneKosten: 284000,
              omzet: 10680000,
              financieleBaten: 6700,
              vpb: 173268,
              huisvesting: 79000,
              afschrijvingMVA: 534650,
              financieleLasten: 120955,
              uitbesteedWerk: 840000,
              lonen: 4460000,
              verkoopkosten: 102000,
              kantoorkosten: 84000,
              fte: 54
            },
            vwDetail: { huisvesting: { onderhoud: 16000, overig: 63000 } },
            div: { dividenduitkering: 50000, aflossingenLVV: 480000 },
            geldstromen: {
              ontvangenFee: { ond_wb_transport: 230000, ond_wb_flex: 60000 },
              ontvangenDividend: { ond_wb_vastgoed: 30000, ond_wb_transport: 200000, ond_wb_flex: 80000 },
              dividendDGA: 50000
            }
          },
          "2024": {
            status: "definitief",
            balans: {
              liquideMiddelen: 1784008,
              evKapitaal: 45000,
              evWinstreserve: 4150658,
              klOverig: 431000,
              klVPB: 10300,
              mvaGebouwen: 1848750,
              mvaMachines: 322100,
              llLeningen: 940000,
              klAflossing: 480000,
              mvaOverig: 2758000,
              debiteuren: 1223800,
              vordOverig: 110000,
              llKrediet: 1170000,
              klCrediteuren: 268300,
              klLoonheffing: 363400,
              klOB: 188000,
              liquideNietVrij: 64000
            },
            balansDetail: { llLeningen: { hypothecair: 940000 } },
            vw: {
              salarisDGA: 132000,
              socialeLasten: 837800,
              pensioenlasten: 289500,
              autokosten: 2127500,
              algemeneKosten: 343000,
              omzet: 9840000,
              financieleBaten: 10097,
              vpb: 41161,
              huisvesting: 78000,
              financieleLasten: 117895,
              afschrijvingMVA: 546150,
              uitbesteedWerk: 790000,
              lonen: 4180000,
              verkoopkosten: 109000,
              kantoorkosten: 87000,
              fte: 55
            },
            vwDetail: { huisvesting: { onderhoud: 12000, overig: 66000 } },
            div: { dividenduitkering: 60000, aflossingenLVV: 480000 },
            geldstromen: { ontvangenFee: { ond_wb_transport: 235000, ond_wb_flex: 60000 }, dividendDGA: 60000 }
          },
          "2025": {
            status: "definitief",
            balans: {
              liquideMiddelen: 2012699,
              evKapitaal: 45000,
              evWinstreserve: 4541899,
              klOverig: 431000,
              klVPB: 34600,
              mvaGebouwen: 1815000,
              mvaMachines: 346900,
              llLeningen: 880000,
              klAflossing: 480000,
              mvaOverig: 2899700,
              debiteuren: 1335200,
              vordOverig: 110000,
              llKrediet: 1250000,
              klCrediteuren: 283200,
              klLoonheffing: 385800,
              klOB: 188000,
              liquideNietVrij: 78000
            },
            balansDetail: { llLeningen: { hypothecair: 880000 } },
            vw: {
              salarisDGA: 138000,
              socialeLasten: 892000,
              pensioenlasten: 303000,
              autokosten: 2219000,
              algemeneKosten: 304000,
              omzet: 10710000,
              financieleBaten: 8172,
              vpb: 138571,
              huisvesting: 85000,
              financieleLasten: 116110,
              afschrijvingMVA: 562250,
              uitbesteedWerk: 860000,
              lonen: 4450000,
              verkoopkosten: 109000,
              kantoorkosten: 90000,
              fte: 56
            },
            vwDetail: { huisvesting: { onderhoud: 18000, overig: 67000 } },
            div: { dividenduitkering: 60000, aflossingenLVV: 480000 },
            geldstromen: {
              ontvangenFee: { ond_wb_transport: 245000, ond_wb_flex: 60000 },
              ontvangenDividend: { ond_wb_vastgoed: 20000, ond_wb_transport: 150000 },
              dividendDGA: 60000
            }
          },
          "2026": {
            status: "tussentijds",
            van: "2026-01-01",
            tot: "2026-09-30",
            balans: {
              liquideMiddelen: 2198109,
              evKapitaal: 45000,
              evWinstreserve: 4876209,
              klOverig: 431000,
              klVPB: 31700,
              mvaGebouwen: 1789700,
              mvaMachines: 320900,
              llLeningen: 835000,
              klAflossing: 480000,
              mvaOverig: 2908000,
              debiteuren: 1385900,
              vordOverig: 110000,
              llKrediet: 1235000,
              klCrediteuren: 285700,
              klLoonheffing: 305000,
              klOB: 188000,
              liquideNietVrij: 85000
            },
            balansDetail: { llLeningen: { hypothecair: 835000 } },
            vw: {
              salarisDGA: 108000,
              socialeLasten: 697750,
              pensioenlasten: 234250,
              autokosten: 1679500,
              algemeneKosten: 231500,
              omzet: 8330000,
              financieleBaten: 8133,
              vpb: 126836,
              huisvesting: 63000,
              financieleLasten: 86987,
              afschrijvingMVA: 423000,
              uitbesteedWerk: 650000,
              lonen: 3480000,
              verkoopkosten: 84000,
              kantoorkosten: 69000,
              fte: 57
            },
            vwDetail: { huisvesting: { onderhoud: 11000, overig: 52000 } },
            div: { dividenduitkering: 70000, aflossingenLVV: 360000 },
            geldstromen: {
              ontvangenFee: { ond_wb_transport: 187500, ond_wb_flex: 45000 },
              ontvangenDividend: { ond_wb_vastgoed: 20000, ond_wb_transport: 200000, ond_wb_flex: 40000 },
              dividendDGA: 70000
            }
          }
        }
      }
    ],
    ib: {
      "2023": {
        perOnd: {
          ond_wb_transport: { loon: 0 },
          ond_wb_flex: { loon: 0 },
          ond_wb_holding: { loon: 126000, bijtelling: 8900, dividend: 50000 }
        },
        box3: 42000
      },
      "2024": {
        perOnd: {
          ond_wb_transport: { loon: 0 },
          ond_wb_flex: { loon: 0 },
          ond_wb_holding: { loon: 132000, bijtelling: 9100, dividend: 60000 }
        },
        box3: 48000
      },
      "2025": {
        perOnd: {
          ond_wb_transport: { loon: 0 },
          ond_wb_flex: { loon: 0 },
          ond_wb_holding: { loon: 138000, bijtelling: 9300, dividend: 60000 }
        },
        box3: 55000
      },
      "2026": {
        perOnd: {
          ond_wb_transport: { loon: 0 },
          ond_wb_flex: { loon: 0 },
          ond_wb_holding: { loon: 108000, bijtelling: 7050, dividend: 70000 }
        }
      }
    },
    weergave: "viiz",
    notities: {
      algemeen: "Fictief voorbeeld: holding met drie dochters (vastgoed, transport en uitzendbureau) in een fiscale eenheid.\n\nStructuur\nH.J. Westerbeek\n    > 100% Westerbeek Holding B.V. (moedermaatschappij fiscale eenheid; geconsolideerde jaarrekening)\n        > 100% Westerbeek Vastgoed B.V. (geconsolideerd)\n        > 100% Westerbeek Transport B.V. (geconsolideerd)\n        > 100% Westerbeek Flex B.V. (geconsolideerd)\n\nWaar let je op?\n- Westerbeek Holding vormt met haar drie dochters een fiscale eenheid voor de vennootschapsbelasting. De holding doet één aangifte over het totaal: belastbaar bedrag 2025 € 589.812, vpb € 138.571 (19% tot € 200.000 en 25,8% daarboven). De holding verdeelt die vpb naar rato van het belastbare bedrag (Westerbeek Vastgoed € 15.241, Westerbeek Transport € 77.030, Westerbeek Flex € 19.312, holding zelf € 26.988) en verrekent het via de rekening-courant. Alleen de holding heeft een schuld aan de Belastingdienst (€ 34.600 eind 2025). Elke dochter is wel hoofdelijk aansprakelijk voor de vpb van de hele fiscale eenheid.\n- Westerbeek Flex leed in 2024 een verlies van € 85.400 vóór belasting. Binnen de fiscale eenheid is dat verlies meteen verrekend met de winst van de andere vennootschappen: Flex kreeg een negatieve vpb van € 16.561 (een belastingvoordeel via de rekening-courant). Het nettoverlies is daardoor € 68.839. Kijk bij een fiscale eenheid dus naar de vpb per vennootschap, niet alleen naar het resultaat vóór belasting.\n- De holding staat in InCoyle met de geconsolideerde cijfers: omzet 2025 € 10.710.000, eigen vermogen € 4.586.899 (solvabiliteit 54%). Dat eigen vermogen is gelijk aan dat van de holding zelf (€ 4.586.899), omdat de holding haar dochters tegen nettovermogenswaarde waardeert. De huur van het depot (€ 195.000), de inhuur van chauffeurs (€ 620.000), de management fees (€ 305.000) en de rente op de lening aan Vastgoed (€ 5.700) vallen weg. De drie dochters staan op \"geconsolideerd\" en tellen niet nog een keer mee.\n- Westerbeek Flex is een uitzendbureau met een G-rekening: € 78.000 van de liquide middelen (eind 2025) is niet vrij beschikbaar. Dat bedrag staat in de balans onder \"waarvan niet ter vrije beschikking\". Tel het niet mee als vrije liquiditeit.\n- Nationale-Nederlanden rekent zelf alleen voor één IB-onderneming. Voor deze DGA-structuur stelt een rekenexpert het inkomen vast met een inkomensverklaring (IKV). Ter vergelijking toont InCoyle het NHG-referentiebedrag op basis van de jaarinkomens 2023-2025 (€ 126.000, € 132.000, € 128.700), met het plafond van het laatste jaar. De NHG-referentie bedraagt € 185.367. Die jaarinkomens zijn het loon van de DGA uit de holding (2025 na aftrek van de bijtelling van € 9.300); het dividend aan de DGA (€ 50.000, € 60.000, € 60.000) zit er niet in. De status blijft attentie tot de IKV met bedrag, datum en opsteller is geregistreerd.",
      controles: { google: "Ja", kvk: "Ja", boekhouder: "Ja", aflos: "Ja", ubo: "Ja", big: "N.v.t.", lrk: "N.v.t." },
      boekhouder: { optie: "1", lijst: [{ naam: "Kanaalzicht Accountants", kvk: "00009531", raAa: true }] }
    },
    historie: [{ at: "2026-11-16T09:00:00.000Z", door: "A. de Groot", actie: "Oefendossier aangemaakt" }]
  },
  {
    id: "dos_demo_bijzonder_gebroken-boekjaar",
    type: "dossier",
    nummer: "ZIB-2026-0154",
    soort: "IKV",
    kader: "LLOYDS",
    demo: true,
    groepsvoorbeeld: true,
    status: "beoordeling_1",
    statusDatum: "2026-11-16T09:00:00.000Z",
    niveau: "Top",
    behandelaar: "A. de Groot",
    advieskantoorId: "adv_demo_rijnmond",
    aangemaakt: "2026-11-16T09:00:00.000Z",
    gewijzigd: "2026-11-16T09:00:00.000Z",
    berekeningsdatum: "2026-11-16",
    datumAanvraag: "2026-11-16",
    label: "Lloyds Bank",
    leningnummer: "DEMO-0154",
    via: "Adviseur",
    aanvrager: { voorletters: "M.A.", achternaam: "Zeeman", geslacht: "M", geboortedatum: "1974-08-21", woonplaats: "IJmuiden" },
    instellingen: { laatsteToetsjaar: 2025, controlejaar: true, initieelAantalOndernemingen: 4, box2Route: "route1" },
    loondienst: { meenemen: false, voorStartMeenemen: true },
    ondernemingen: [
      {
        id: "ond_zm_belgie",
        naam: "Noordzee Seafood Belgium BV",
        rechtsvorm: "BV",
        kvk: "00001543",
        activiteit: "Groothandel in vis voor de Belgische horeca en retail (Belgische BV, ondernemingsnummer fictief)",
        startdatum: "2015-07-01",
        aandeelPct: 100,
        direct: false,
        parentId: "ond_zm_trading",
        geconsolideerd: true,
        land: "BE",
        belastingplichtig: "BE",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        medewerkers: 10,
        sbi: "46.38 Groothandel in vis, schaal- en weekdieren",
        jaren: {
          "2022": {
            status: "definitief",
            van: "2021-07-01",
            tot: "2022-06-30",
            balans: {
              mvaOverig: 112000,
              voorraden: 190400,
              debiteuren: 499700,
              vordOverig: 16000,
              klGroep: 232000,
              liquideMiddelen: 82800,
              evKapitaal: 18600,
              evWinstreserve: 534400,
              klCrediteuren: 31600,
              klLoonheffing: 32000,
              klOverig: 48000,
              klVPB: 4300
            },
            vw: {
              omzet: 4800000,
              inkoopwaarde: 3860000,
              lonen: 420000,
              socialeLasten: 115000,
              pensioenlasten: 14000,
              huisvesting: 88000,
              autokosten: 72000,
              verkoopkosten: 42000,
              kantoorkosten: 18000,
              algemeneKosten: 58000,
              afschrijvingMVA: 28000,
              vpb: 17000,
              fte: 9
            },
            div: { dividenduitkering: 0 },
            bzi: { managementFee: 0, internDividend: 0 }
          },
          "2023": {
            status: "definitief",
            van: "2022-07-01",
            tot: "2023-06-30",
            balans: {
              mvaOverig: 130100,
              voorraden: 203700,
              debiteuren: 536200,
              vordOverig: 16000,
              klGroep: 248000,
              liquideMiddelen: 58375,
              evKapitaal: 18600,
              evWinstreserve: 556975,
              klCrediteuren: 33900,
              klLoonheffing: 32000,
              klOverig: 48000,
              klVPB: 6900
            },
            vw: {
              omzet: 5150000,
              inkoopwaarde: 4130000,
              lonen: 440000,
              socialeLasten: 120000,
              pensioenlasten: 15000,
              huisvesting: 90000,
              autokosten: 75000,
              verkoopkosten: 44000,
              kantoorkosten: 19000,
              algemeneKosten: 60000,
              afschrijvingMVA: 26900,
              vpb: 27525,
              fte: 9
            },
            div: { dividenduitkering: 80000 },
            bzi: { managementFee: 0, internDividend: 80000 }
          },
          "2024": {
            status: "definitief",
            van: "2023-07-01",
            tot: "2024-06-30",
            balans: {
              mvaOverig: 104100,
              voorraden: 216000,
              debiteuren: 567400,
              vordOverig: 16000,
              klGroep: 264000,
              liquideMiddelen: 173975,
              evKapitaal: 18600,
              evWinstreserve: 671475,
              klCrediteuren: 35500,
              klLoonheffing: 32000,
              klOverig: 48000,
              klVPB: 7900
            },
            vw: {
              omzet: 5450000,
              inkoopwaarde: 4380000,
              lonen: 460000,
              socialeLasten: 126000,
              pensioenlasten: 15000,
              huisvesting: 92000,
              autokosten: 78000,
              verkoopkosten: 46000,
              kantoorkosten: 19000,
              algemeneKosten: 62000,
              afschrijvingMVA: 26000,
              vpb: 31500,
              fte: 10
            },
            div: { dividenduitkering: 0 },
            bzi: { managementFee: 0, internDividend: 0 }
          },
          "2025": {
            status: "definitief",
            van: "2024-07-01",
            tot: "2025-06-30",
            balans: {
              mvaOverig: 137300,
              voorraden: 229300,
              debiteuren: 603800,
              vordOverig: 16000,
              klGroep: 280000,
              liquideMiddelen: 135675,
              evKapitaal: 18600,
              evWinstreserve: 695375,
              klCrediteuren: 37800,
              klLoonheffing: 32000,
              klOverig: 48000,
              klVPB: 10300
            },
            vw: {
              omzet: 5800000,
              inkoopwaarde: 4650000,
              lonen: 482000,
              socialeLasten: 132000,
              pensioenlasten: 16000,
              huisvesting: 95000,
              autokosten: 81000,
              verkoopkosten: 48000,
              kantoorkosten: 20000,
              algemeneKosten: 64000,
              afschrijvingMVA: 26800,
              vpb: 41300,
              fte: 10
            },
            div: { dividenduitkering: 120000 },
            bzi: { managementFee: 0, internDividend: 120000 }
          },
          "2026": {
            status: "definitief",
            van: "2025-07-01",
            tot: "2026-06-30",
            balans: {
              mvaOverig: 109800,
              voorraden: 241600,
              debiteuren: 635100,
              vordOverig: 16000,
              klGroep: 296000,
              liquideMiddelen: 173650,
              evKapitaal: 18600,
              evWinstreserve: 730750,
              klCrediteuren: 39500,
              klLoonheffing: 32000,
              klOverig: 48000,
              klVPB: 11300
            },
            vw: {
              omzet: 6100000,
              inkoopwaarde: 4900000,
              lonen: 500000,
              socialeLasten: 137000,
              pensioenlasten: 16000,
              huisvesting: 98000,
              autokosten: 84000,
              verkoopkosten: 50000,
              kantoorkosten: 21000,
              algemeneKosten: 66000,
              afschrijvingMVA: 27500,
              vpb: 45125,
              fte: 10
            },
            div: { dividenduitkering: 120000 },
            bzi: { managementFee: 0, internDividend: 120000 }
          }
        }
      },
      {
        id: "ond_zm_danmark",
        naam: "Noordzee Seafood Danmark ApS",
        rechtsvorm: "BV",
        kvk: "00001544",
        activiteit: "Verkoopkantoor voor de Scandinavische retail (Deense ApS, CVR-nummer fictief)",
        startdatum: "2019-07-01",
        aandeelPct: 80,
        direct: false,
        parentId: "ond_zm_trading",
        geconsolideerd: true,
        land: "DK",
        belastingplichtig: "DK",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        medewerkers: 5,
        sbi: "46.38 Groothandel in vis, schaal- en weekdieren",
        jaren: {
          "2022": {
            status: "definitief",
            van: "2021-07-01",
            tot: "2022-06-30",
            balans: {
              mvaOverig: 24000,
              voorraden: 52600,
              debiteuren: 145300,
              vordOverig: 6000,
              klGroep: 88000,
              evKapitaal: 5400,
              evWinstreserve: 18600,
              klCrediteuren: 2700,
              klLoonheffing: 13000,
              klOverig: 20000,
              klKrediet: 80200
            },
            vw: {
              omzet: 1560000,
              inkoopwaarde: 1200000,
              lonen: 220000,
              socialeLasten: 16000,
              huisvesting: 44000,
              autokosten: 34000,
              verkoopkosten: 48000,
              kantoorkosten: 8000,
              algemeneKosten: 26000,
              afschrijvingMVA: 6000,
              fte: 4
            },
            div: { dividenduitkering: 0 },
            bzi: { managementFee: 0, internDividend: 0 }
          },
          "2023": {
            status: "definitief",
            van: "2022-07-01",
            tot: "2023-06-30",
            balans: {
              mvaOverig: 19200,
              voorraden: 59600,
              debiteuren: 162100,
              vordOverig: 6000,
              klGroep: 100000,
              evKapitaal: 5400,
              evWinstreserve: -80413,
              llGroep: 150000,
              klCrediteuren: 3000,
              klLoonheffing: 13000,
              klOverig: 20000,
              klKrediet: 35913
            },
            vw: {
              omzet: 1740000,
              inkoopwaarde: 1360000,
              lonen: 262000,
              socialeLasten: 19000,
              huisvesting: 50000,
              autokosten: 38000,
              verkoopkosten: 58000,
              kantoorkosten: 9000,
              algemeneKosten: 30000,
              financieleLasten: 8213,
              afschrijvingMVA: 4800,
              fte: 5
            },
            div: { dividenduitkering: 0 },
            bzi: { managementFee: 0, internDividend: 0 }
          },
          "2024": {
            status: "definitief",
            van: "2023-07-01",
            tot: "2024-06-30",
            balans: {
              mvaOverig: 15400,
              voorraden: 64400,
              debiteuren: 177000,
              vordOverig: 6000,
              klGroep: 108000,
              evKapitaal: 5400,
              evWinstreserve: -157547,
              llGroep: 250000,
              klCrediteuren: 3300,
              klLoonheffing: 13000,
              klOverig: 20000,
              klKrediet: 20647
            },
            vw: {
              omzet: 1900000,
              inkoopwaarde: 1470000,
              lonen: 280000,
              socialeLasten: 20000,
              huisvesting: 52000,
              autokosten: 40000,
              verkoopkosten: 60000,
              kantoorkosten: 9000,
              algemeneKosten: 32000,
              financieleLasten: 10334,
              afschrijvingMVA: 3800,
              fte: 5
            },
            div: { dividenduitkering: 0 },
            bzi: { managementFee: 0, internDividend: 0 }
          },
          "2025": {
            status: "definitief",
            van: "2024-07-01",
            tot: "2025-06-30",
            balans: {
              mvaOverig: 12300,
              voorraden: 69300,
              debiteuren: 193800,
              vordOverig: 6000,
              klGroep: 116000,
              evKapitaal: 5400,
              evWinstreserve: -192989,
              llGroep: 300000,
              klCrediteuren: 3600,
              klLoonheffing: 13000,
              klOverig: 20000,
              klKrediet: 16389
            },
            vw: {
              omzet: 2080000,
              inkoopwaarde: 1580000,
              lonen: 311000,
              socialeLasten: 21000,
              huisvesting: 53000,
              autokosten: 41000,
              verkoopkosten: 52000,
              kantoorkosten: 10000,
              algemeneKosten: 32000,
              financieleLasten: 12342,
              afschrijvingMVA: 3100,
              fte: 5
            },
            div: { dividenduitkering: 0 },
            bzi: { managementFee: 0, internDividend: 0 }
          },
          "2026": {
            status: "definitief",
            van: "2025-07-01",
            tot: "2026-06-30",
            balans: {
              mvaOverig: 9800,
              voorraden: 71700,
              debiteuren: 208700,
              vordOverig: 6000,
              klGroep: 120000,
              evKapitaal: 5400,
              evWinstreserve: -175554,
              llGroep: 300000,
              klCrediteuren: 3700,
              klLoonheffing: 13000,
              klOverig: 20000,
              klKrediet: 9654
            },
            vw: {
              omzet: 2240000,
              inkoopwaarde: 1635000,
              lonen: 345000,
              socialeLasten: 22000,
              huisvesting: 54000,
              autokosten: 42000,
              verkoopkosten: 66000,
              kantoorkosten: 10000,
              algemeneKosten: 33000,
              financieleLasten: 13065,
              afschrijvingMVA: 2500,
              fte: 5
            },
            div: { dividenduitkering: 0 },
            bzi: { managementFee: 0, internDividend: 0 }
          }
        }
      },
      {
        id: "ond_zm_trading",
        naam: "Noordzee Seafood Trading B.V.",
        rechtsvorm: "BV",
        kvk: "00001542",
        activiteit: "Import, verwerking en groothandel in verse en diepgevroren vis; maakt een geconsolideerde jaarrekening",
        startdatum: "2006-07-01",
        aandeelPct: 100,
        direct: false,
        parentId: "ond_zm_beheer",
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        medewerkers: 33,
        sbi: "46.38 Groothandel in vis, schaal- en weekdieren",
        jaren: {
          "2022": {
            status: "definitief",
            van: "2021-07-01",
            tot: "2022-06-30",
            balans: {
              mvaGebouwen: 2328000,
              mvaMachines: 928100,
              mvaOverig: 336000,
              voorraden: 1346000,
              debiteuren: 2010500,
              vordOB: 65000,
              vordOverig: 97000,
              evKapitaal: 45000,
              evWinstreserve: 3943545,
              llLeningen: 1260000,
              klAflossing: 70000,
              klCrediteuren: 986900,
              klLoonheffing: 145000,
              klOB: 45000,
              klOverig: 288000,
              klKrediet: 396355,
              klVPB: 8800,
              liquideMiddelen: 82800,
              vzOverig: 4800
            },
            balansDetail: { llLeningen: { hypothecair: 1260000 } },
            vw: {
              omzet: 24160000,
              inkoopwaarde: 19360000,
              lonen: 2040000,
              salarisDGA: 108000,
              socialeLasten: 423000,
              pensioenlasten: 120000,
              huisvesting: 394000,
              autokosten: 526000,
              verkoopkosten: 272000,
              kantoorkosten: 86000,
              algemeneKosten: 306000,
              afschrijvingMVA: 277900,
              financieleLasten: 84870,
              resultaatDeelnemingen: 8400,
              vpb: 34885,
              fte: 43
            },
            div: { dividenduitkering: 100000, aflossingenLVV: 70000 },
            bzi: { managementFee: 0, internDividend: 100000 }
          },
          "2023": {
            status: "definitief",
            van: "2022-07-01",
            tot: "2023-06-30",
            balans: {
              mvaGebouwen: 2258200,
              mvaMachines: 1018300,
              mvaOverig: 363300,
              voorraden: 1467000,
              debiteuren: 2194200,
              vordOB: 65000,
              vordOverig: 97000,
              evKapitaal: 45000,
              evWinstreserve: 4163238,
              llLeningen: 1190000,
              klAflossing: 70000,
              klCrediteuren: 1076400,
              klLoonheffing: 145000,
              klOB: 45000,
              klOverig: 288000,
              klKrediet: 477237,
              klVPB: 21500,
              liquideMiddelen: 58375
            },
            balansDetail: { llLeningen: { hypothecair: 1190000 } },
            vw: {
              omzet: 26390000,
              inkoopwaarde: 21110000,
              lonen: 2162000,
              salarisDGA: 114000,
              socialeLasten: 444000,
              pensioenlasten: 125000,
              huisvesting: 410000,
              autokosten: 553000,
              verkoopkosten: 292000,
              kantoorkosten: 90000,
              algemeneKosten: 320000,
              afschrijvingMVA: 277300,
              financieleLasten: 71812,
              resultaatDeelnemingen: 4800,
              vpb: 85995,
              fte: 45
            },
            div: { dividenduitkering: 120000, aflossingenLVV: 70000 },
            bzi: { managementFee: 0, internDividend: 120000 },
            geldstromen: { ontvangenDividend: { ond_zm_belgie: 80000 } }
          },
          "2024": {
            status: "definitief",
            van: "2023-07-01",
            tot: "2024-06-30",
            balans: {
              mvaGebouwen: 2190500,
              mvaMachines: 1059800,
              mvaOverig: 290700,
              voorraden: 1532900,
              debiteuren: 2286300,
              vordOB: 65000,
              vordOverig: 97000,
              evKapitaal: 45000,
              evWinstreserve: 4391067,
              llLeningen: 1120000,
              klAflossing: 70000,
              klCrediteuren: 1120500,
              klLoonheffing: 145000,
              klOB: 45000,
              klOverig: 288000,
              klKrediet: 444808,
              klVPB: 26800,
              liquideMiddelen: 173975
            },
            balansDetail: { llLeningen: { hypothecair: 1120000 } },
            vw: {
              omzet: 27450000,
              inkoopwaarde: 21980000,
              lonen: 2260000,
              salarisDGA: 120000,
              socialeLasten: 464000,
              pensioenlasten: 130000,
              huisvesting: 424000,
              autokosten: 573000,
              verkoopkosten: 306000,
              kantoorkosten: 92000,
              algemeneKosten: 334000,
              afschrijvingMVA: 278800,
              financieleLasten: 73157,
              vpb: 107214,
              fte: 47
            },
            div: { dividenduitkering: 80000, aflossingenLVV: 70000 },
            bzi: { managementFee: 0, internDividend: 80000 }
          },
          "2025": {
            status: "definitief",
            van: "2024-07-01",
            tot: "2025-06-30",
            balans: {
              mvaGebouwen: 2124800,
              mvaMachines: 1161700,
              mvaOverig: 358600,
              voorraden: 1626400,
              debiteuren: 2431600,
              vordOB: 65000,
              vordOverig: 97000,
              evKapitaal: 45000,
              evWinstreserve: 4699089,
              llLeningen: 1050000,
              klAflossing: 70000,
              klCrediteuren: 1188200,
              klLoonheffing: 145000,
              klOB: 45000,
              klOverig: 288000,
              klKrediet: 434386,
              klVPB: 36100,
              liquideMiddelen: 135675
            },
            balansDetail: { llLeningen: { hypothecair: 1050000 } },
            vw: {
              omzet: 29180000,
              inkoopwaarde: 23310000,
              lonen: 2383000,
              salarisDGA: 126000,
              socialeLasten: 486000,
              pensioenlasten: 136000,
              huisvesting: 438000,
              autokosten: 592000,
              verkoopkosten: 310000,
              kantoorkosten: 96000,
              algemeneKosten: 346000,
              afschrijvingMVA: 285900,
              financieleLasten: 68561,
              vpb: 144517,
              fte: 47
            },
            div: { dividenduitkering: 150000, aflossingenLVV: 70000 },
            bzi: { managementFee: 0, internDividend: 150000 },
            geldstromen: { ontvangenDividend: { ond_zm_belgie: 120000 } }
          },
          "2026": {
            status: "definitief",
            van: "2025-07-01",
            tot: "2026-06-30",
            balans: {
              mvaGebouwen: 2061100,
              mvaMachines: 1204000,
              mvaOverig: 286800,
              voorraden: 1699000,
              debiteuren: 2546800,
              vordOB: 65000,
              vordOverig: 97000,
              evKapitaal: 45000,
              evWinstreserve: 5112865,
              llLeningen: 980000,
              klAflossing: 70000,
              klCrediteuren: 1239900,
              klLoonheffing: 145000,
              klOB: 45000,
              klOverig: 288000,
              klKrediet: 166885,
              klVPB: 40700,
              liquideMiddelen: 173650
            },
            balansDetail: { llLeningen: { hypothecair: 980000 } },
            vw: {
              omzet: 30540000,
              inkoopwaarde: 24325000,
              lonen: 2495000,
              salarisDGA: 132000,
              socialeLasten: 505000,
              pensioenlasten: 141000,
              huisvesting: 452000,
              autokosten: 611000,
              verkoopkosten: 336000,
              kantoorkosten: 99000,
              algemeneKosten: 359000,
              afschrijvingMVA: 293200,
              financieleLasten: 65285,
              vpb: 162739,
              fte: 48
            },
            div: { dividenduitkering: 150000, aflossingenLVV: 70000 },
            bzi: { managementFee: 0, internDividend: 150000 },
            geldstromen: { ontvangenDividend: { ond_zm_belgie: 120000 } }
          }
        }
      },
      {
        id: "ond_zm_beheer",
        naam: "Zeeman Beheer B.V.",
        rechtsvorm: "BV",
        kvk: "00001541",
        activiteit: "Persoonlijke holding van M.A. Zeeman; boekjaar 1 juli t/m 30 juni",
        startdatum: "2006-07-01",
        aandeelPct: 100,
        direct: true,
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        sbi: "64.21 Financiële holdings",
        jaren: {
          "2022": {
            status: "definitief",
            van: "2021-07-01",
            tot: "2022-06-30",
            balans: {
              fvaDeelnemingen: 3988545,
              liquideMiddelen: 246600,
              evKapitaal: 18000,
              evWinstreserve: 4214645,
              klOverig: 2500
            },
            vw: { algemeneKosten: 5200, financieleBaten: 1800, resultaatDeelnemingen: 135745 },
            div: { dividenduitkering: 30000 },
            geldstromen: { ontvangenDividend: { ond_zm_trading: 100000 }, dividendDGA: 30000 }
          },
          "2023": {
            status: "definitief",
            van: "2022-07-01",
            tot: "2023-06-30",
            balans: {
              fvaDeelnemingen: 4208238,
              liquideMiddelen: 323666,
              evKapitaal: 18000,
              evWinstreserve: 4511404,
              klOverig: 2500
            },
            vw: { algemeneKosten: 5400, financieleBaten: 2466, resultaatDeelnemingen: 339693 },
            div: { dividenduitkering: 40000 },
            geldstromen: { ontvangenDividend: { ond_zm_trading: 120000 }, dividendDGA: 40000 }
          },
          "2024": {
            status: "definitief",
            van: "2023-07-01",
            tot: "2024-06-30",
            balans: {
              fvaDeelnemingen: 4436067,
              liquideMiddelen: 361303,
              evKapitaal: 18000,
              evWinstreserve: 4776870,
              klOverig: 2500
            },
            vw: { algemeneKosten: 5600, financieleBaten: 3237, resultaatDeelnemingen: 307829 },
            div: { dividenduitkering: 40000 },
            geldstromen: { ontvangenDividend: { ond_zm_trading: 80000 }, dividendDGA: 40000 }
          },
          "2025": {
            status: "definitief",
            van: "2024-07-01",
            tot: "2025-06-30",
            balans: {
              fvaDeelnemingen: 4744089,
              liquideMiddelen: 459116,
              evKapitaal: 18000,
              evWinstreserve: 5182705,
              klOverig: 2500
            },
            vw: { algemeneKosten: 5800, financieleBaten: 3613, resultaatDeelnemingen: 458022 },
            div: { dividenduitkering: 50000 },
            geldstromen: { ontvangenDividend: { ond_zm_trading: 150000 }, dividendDGA: 50000 }
          },
          "2026": {
            status: "definitief",
            van: "2025-07-01",
            tot: "2026-06-30",
            balans: {
              fvaDeelnemingen: 5157865,
              liquideMiddelen: 557707,
              evKapitaal: 18000,
              evWinstreserve: 5695072,
              klOverig: 2500
            },
            vw: { algemeneKosten: 6000, financieleBaten: 4591, resultaatDeelnemingen: 563776 },
            div: { dividenduitkering: 50000 },
            geldstromen: { ontvangenDividend: { ond_zm_trading: 150000 }, dividendDGA: 50000 }
          }
        }
      }
    ],
    ib: {
      "2023": {
        perOnd: {
          ond_zm_trading: { loon: 117000, bijtelling: 9800, dividend: 0 },
          ond_zm_beheer: { dividend: 40000, loon: 0 }
        },
        box3: 38000
      },
      "2024": {
        perOnd: {
          ond_zm_trading: { loon: 123000, bijtelling: 9800, dividend: 0 },
          ond_zm_beheer: { dividend: 40000, loon: 0 }
        },
        box3: 41000
      },
      "2025": {
        perOnd: {
          ond_zm_trading: { loon: 129000, bijtelling: 9800, dividend: 0 },
          ond_zm_beheer: { dividend: 50000, loon: 0 }
        },
        box3: 47000
      },
      "2026": { perOnd: { ond_zm_trading: { loon: 135000, bijtelling: 9800 }, ond_zm_beheer: { dividend: 50000, loon: 0 } } }
    },
    organogram: {
      knopen: [
        {
          id: "k_mortensen",
          soort: "persoon",
          naam: "L. Mortensen",
          toelichting: "Bedrijfsleider van Noordzee Seafood Danmark ApS; 20% van de aandelen"
        }
      ],
      lijnen: [{ id: "l1", van: "k_mortensen", naar: "ond_zm_danmark", pct: 20, soort: "aandelen" }]
    },
    beleidsinvoer: { LLOYDS: { sector: "toegestaan" } },
    weergave: "viiz",
    notities: {
      algemeen: "Fictief voorbeeld: boekjaar 1 juli t/m 30 juni; visgroothandel met een Belgische en een Deense dochter (80%, negatief vermogen).\n\nStructuur\nM.A. Zeeman\n    > 100% Zeeman Beheer B.V.\n        > 100% Noordzee Seafood Trading B.V. (geconsolideerde jaarrekening)\n            > 100% Noordzee Seafood Belgium BV (België, geconsolideerd)\n            > 80% Noordzee Seafood Danmark ApS (Denemarken, geconsolideerd; 20% bij L. Mortensen)\nBoekjaar van alle vennootschappen: 1 juli t/m 30 juni.\n\nWaar let je op?\n- Alle vennootschappen hebben een boekjaar van 1 juli tot en met 30 juni. In InCoyle hoort een boekjaar bij het jaar waarin het eindigt, met de echte begin- en einddatum ingevuld: jaar 2025 is het boekjaar 2024/2025 (1 juli 2024 tot en met 30 juni 2025). Het boekjaar 2025/2026 is al definitief en dient als controlejaar. Vraag de rekenexpert welke periode daarna nog met tussentijdse cijfers moet worden onderbouwd.\n- Het DGA-salaris gaat elk jaar per 1 juli omhoog. Daardoor wijkt het loon in de jaarrekening af van het loon in de IB-aangifte: in de jaarrekening 2024/2025 staat € 126.000, in de IB-aangifte 2025 € 129.000 (een half jaar € 126.000 en een half jaar € 132.000 per jaar).\n- Noordzee Seafood Danmark heeft sinds 2022/2023 een negatief eigen vermogen (-€ 187.589 op 30 juni 2025). Noordzee Seafood Trading heeft een achtergestelde lening van € 300.000 verstrekt en een steunverklaring afgegeven. Zij neemt het hele negatieve vermogen voor haar rekening, ook het deel van de bedrijfsleider (20%): in haar eigen balans staat een voorziening van € 187.589 onder de overige voorzieningen. In de geconsolideerde balans is het aandeel derden daarom nul (op 30 juni 2022 nog € 4.800).\n- Noordzee Seafood Trading staat in InCoyle met de geconsolideerde cijfers (omzet 2024/2025 € 29.180.000); de Belgische en de Deense dochter staan op \"geconsolideerd\". De leveringen aan de dochters (€ 4.950.000), de rekening-courantposities en de lening aan Denemarken vallen weg. Bij de buitenlandse dochters staan land en belastingplichtig ingevuld: België rekent 20% vennootschapsbelasting over de eerste € 100.000 en 25% daarboven (2024/2025: € 41.300 over € 185.200), Denemarken 22%. De Deense verliezen zijn in Denemarken verrekenbaar, niet in Nederland. Onder NHG keurt InCoyle de buitenlandse vennootschappen af (Buitenland: niet akkoord).\n- Lloyds hanteert voor deze productroute een maximum van vier geregistreerde ondernemingen, inclusief dochters. Dit dossier telt er vier. De inkomensanalyse geeft op basis van de zakelijke jaarinkomens een InCoyle-indicatie van € 123.000. Voor de aanvraag sluit een door Lloyds geaccepteerde rekenexpert het kalenderjaarloon uit de IB-aangifte aan op de gebroken boekjaren en beoordeelt deze de positie van de buitenlandse dochters.",
      controles: { google: "Ja", kvk: "Ja", boekhouder: "Ja", aflos: "Ja", ubo: "Ja", big: "N.v.t.", lrk: "N.v.t." },
      boekhouder: { optie: "1", lijst: [{ naam: "Pierkade Accountants", kvk: "00009541", raAa: true }] }
    },
    historie: [{ at: "2026-11-16T09:00:00.000Z", door: "A. de Groot", actie: "Oefendossier aangemaakt" }]
  },
  {
    id: "dos_demo_bijzonder_maatschap",
    type: "dossier",
    nummer: "ZIB-2026-0155",
    soort: "IKV",
    kader: "ASR",
    demo: true,
    groepsvoorbeeld: true,
    status: "beoordeling_1",
    statusDatum: "2026-11-16T09:00:00.000Z",
    niveau: "Top",
    behandelaar: "A. de Groot",
    advieskantoorId: "adv_demo_vandijk",
    aangemaakt: "2026-11-16T09:00:00.000Z",
    gewijzigd: "2026-11-16T09:00:00.000Z",
    berekeningsdatum: "2026-11-16",
    datumAanvraag: "2026-11-16",
    label: "a.s.r.",
    leningnummer: "DEMO-0155",
    via: "Adviseur",
    aanvrager: { voorletters: "J.M.", achternaam: "Hofstede", geslacht: "V", geboortedatum: "1979-02-17", woonplaats: "Arnhem" },
    instellingen: { laatsteToetsjaar: 2025, controlejaar: true, initieelAantalOndernemingen: 2, box2Route: "route1" },
    loondienst: { meenemen: false, voorStartMeenemen: true },
    ondernemingen: [
      {
        id: "ond_hs_praktijk",
        naam: "Hofstede Orthopedie B.V.",
        rechtsvorm: "BV",
        kvk: "00001552",
        activiteit: "Praktijk-B.V. van orthopedisch chirurg J.M. Hofstede; lid van Coöperatie Orthopedie Lindewaarde U.A. met een winstaandeel van 1/6",
        startdatum: "2015-01-01",
        aandeelPct: 100,
        direct: false,
        parentId: "ond_hs_holding",
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "medisch_juridisch",
        sbi: "86.22 Medisch-specialistische praktijken",
        jaren: {
          "2022": {
            status: "definitief",
            balans: {
              fvaDGA: 336000,
              vordOverig: 44600,
              vordDGAKort: 21300,
              liquideMiddelen: 229889,
              evKapitaal: 18000,
              evWinstreserve: 272489,
              vzODV: 319800,
              klLoonheffing: 5900,
              klOverig: 9200,
              klVPB: 6400
            },
            balansDetail: { fvaDGA: { hyp: 336000 } },
            vw: {
              omzet: 372000,
              salarisDGA: 150000,
              socialeLasten: 4100,
              kantoorkosten: 3800,
              autokosten: 15500,
              algemeneKosten: 33000,
              financieleBaten: 11952,
              pensioenlasten: 7800,
              vpb: 25463,
              fte: 1
            },
            vwDetail: { autokosten: { lease: 15500 }, algemeneKosten: { advies: 8500, verzekering: 13500, overig: 11000 } },
            div: { dividenduitkering: 110000 },
            bzi: { managementFee: 0, internDividend: 110000 }
          },
          "2023": {
            status: "definitief",
            balans: {
              fvaDGA: 324000,
              vordOverig: 46800,
              vordDGAKort: 26400,
              liquideMiddelen: 270758,
              evKapitaal: 18000,
              evWinstreserve: 298158,
              vzODV: 327800,
              klLoonheffing: 6100,
              klOverig: 9400,
              klVPB: 8500
            },
            balansDetail: { fvaDGA: { hyp: 324000 } },
            vw: {
              omzet: 390000,
              salarisDGA: 155000,
              socialeLasten: 4600,
              kantoorkosten: 3900,
              autokosten: 16000,
              algemeneKosten: 34500,
              financieleBaten: 11838,
              pensioenlasten: 8000,
              vpb: 34169,
              fte: 1
            },
            vwDetail: { autokosten: { lease: 16000 }, algemeneKosten: { advies: 8800, verzekering: 14000, overig: 11700 } },
            div: { dividenduitkering: 120000 },
            bzi: { managementFee: 0, internDividend: 120000 }
          },
          "2024": {
            status: "definitief",
            balans: {
              fvaDGA: 312000,
              vordOverig: 48600,
              vordDGAKort: 31900,
              liquideMiddelen: 306544,
              evKapitaal: 18000,
              evWinstreserve: 320244,
              vzODV: 336000,
              klLoonheffing: 6300,
              klOverig: 9600,
              klVPB: 8900
            },
            balansDetail: { fvaDGA: { hyp: 312000 } },
            vw: {
              omzet: 405000,
              salarisDGA: 160000,
              socialeLasten: 4800,
              kantoorkosten: 4000,
              autokosten: 16500,
              algemeneKosten: 35500,
              financieleBaten: 11760,
              pensioenlasten: 8200,
              vpb: 35674,
              fte: 1
            },
            vwDetail: { autokosten: { lease: 16500 }, algemeneKosten: { advies: 9100, verzekering: 14300, overig: 12100 } },
            div: { dividenduitkering: 130000 },
            bzi: { managementFee: 0, internDividend: 130000 }
          },
          "2025": {
            status: "definitief",
            balans: {
              fvaDGA: 300000,
              vordOverig: 51100,
              vordDGAKort: 38600,
              liquideMiddelen: 341813,
              evKapitaal: 18000,
              evWinstreserve: 343213,
              vzODV: 344400,
              klLoonheffing: 6500,
              klOverig: 9800,
              klVPB: 9600
            },
            balansDetail: { fvaDGA: { hyp: 300000 } },
            vw: {
              omzet: 426000,
              salarisDGA: 165000,
              socialeLasten: 4900,
              kantoorkosten: 4100,
              autokosten: 17000,
              algemeneKosten: 37000,
              financieleBaten: 11706,
              pensioenlasten: 8400,
              vpb: 38337,
              fte: 1
            },
            vwDetail: { autokosten: { lease: 17000 }, algemeneKosten: { advies: 9400, verzekering: 14800, overig: 12800 } },
            div: { dividenduitkering: 140000 },
            bzi: { managementFee: 0, internDividend: 140000 }
          },
          "2026": {
            status: "tussentijds",
            van: "2026-01-01",
            tot: "2026-09-30",
            balans: {
              fvaDGA: 291000,
              vordOverig: 66000,
              vordDGAKort: 42100,
              liquideMiddelen: 313420,
              evKapitaal: 18000,
              evWinstreserve: 319520,
              vzODV: 350900,
              klLoonheffing: 6700,
              klOverig: 9900,
              klVPB: 7500
            },
            balansDetail: { fvaDGA: { hyp: 291000 } },
            vw: {
              omzet: 330000,
              salarisDGA: 127500,
              socialeLasten: 3750,
              kantoorkosten: 3100,
              autokosten: 13000,
              algemeneKosten: 28500,
              financieleBaten: 8829,
              pensioenlasten: 6500,
              vpb: 30172,
              fte: 1
            },
            vwDetail: { autokosten: { lease: 13000 }, algemeneKosten: { advies: 7300, verzekering: 11400, overig: 9800 } },
            div: { dividenduitkering: 150000 },
            bzi: { managementFee: 0, internDividend: 150000 }
          }
        }
      },
      {
        id: "ond_hs_holding",
        naam: "J.M. Hofstede Holding B.V.",
        rechtsvorm: "BV",
        kvk: "00001551",
        activiteit: "Persoonlijke holding van J.M. Hofstede; houdt de aandelen van de praktijk-B.V. en belegt de overtollige middelen",
        startdatum: "2012-04-01",
        aandeelPct: 100,
        direct: true,
        land: "NL",
        belastingplichtig: "NL",
        actief: true,
        meenemen: true,
        beroepsgroep: "overig",
        sbi: "64.21 Financiële holdings",
        jaren: {
          "2022": {
            status: "definitief",
            balans: {
              fvaDeelnemingen: 290489,
              effecten: 260000,
              liquideMiddelen: 222650,
              evKapitaal: 18000,
              evWinstreserve: 752539,
              klOverig: 2500,
              klVPB: 100
            },
            vw: { algemeneKosten: 3600, financieleBaten: 6600, resultaatDeelnemingen: 144289, vpb: 450 },
            vwDetail: { financieleBaten: { dividend: 5200, rente: 1400 } },
            div: { dividenduitkering: 30000 },
            geldstromen: { ontvangenDividend: { ond_hs_praktijk: 110000 }, dividendDGA: 30000 }
          },
          "2023": {
            status: "definitief",
            balans: {
              fvaDeelnemingen: 316158,
              effecten: 320000,
              liquideMiddelen: 246822,
              evKapitaal: 18000,
              evWinstreserve: 862280,
              klOverig: 2500,
              klVPB: 200
            },
            vw: { algemeneKosten: 3700, financieleBaten: 8727, resultaatDeelnemingen: 145669, vpb: 955 },
            vwDetail: { financieleBaten: { dividend: 6500, rente: 2227 } },
            div: { dividenduitkering: 40000 },
            geldstromen: { ontvangenDividend: { ond_hs_praktijk: 120000 }, dividendDGA: 40000 }
          },
          "2024": {
            status: "definitief",
            balans: {
              fvaDeelnemingen: 338244,
              effecten: 400000,
              liquideMiddelen: 252161,
              evKapitaal: 18000,
              evWinstreserve: 969605,
              klOverig: 2500,
              klVPB: 300
            },
            vw: { algemeneKosten: 3800, financieleBaten: 10268, resultaatDeelnemingen: 152086, vpb: 1229 },
            vwDetail: { financieleBaten: { dividend: 7800, rente: 2468 } },
            div: { dividenduitkering: 50000 },
            geldstromen: { ontvangenDividend: { ond_hs_praktijk: 130000 }, dividendDGA: 50000 }
          },
          "2025": {
            status: "definitief",
            balans: {
              fvaDeelnemingen: 361213,
              effecten: 480000,
              liquideMiddelen: 258516,
              evKapitaal: 18000,
              evWinstreserve: 1078829,
              klOverig: 2500,
              klVPB: 400
            },
            vw: { algemeneKosten: 3900, financieleBaten: 11622, resultaatDeelnemingen: 162969, vpb: 1467 },
            vwDetail: { financieleBaten: { dividend: 9100, rente: 2522 } },
            div: { dividenduitkering: 60000 },
            geldstromen: { ontvangenDividend: { ond_hs_praktijk: 140000 }, dividendDGA: 60000 }
          },
          "2026": {
            status: "tussentijds",
            van: "2026-01-01",
            tot: "2026-09-30",
            balans: {
              fvaDeelnemingen: 337520,
              effecten: 540000,
              liquideMiddelen: 293632,
              evKapitaal: 18000,
              evWinstreserve: 1150352,
              klOverig: 2500,
              klVPB: 300
            },
            vw: { algemeneKosten: 3000, financieleBaten: 9439, resultaatDeelnemingen: 126307, vpb: 1223 },
            vwDetail: { financieleBaten: { dividend: 7500, rente: 1939 } },
            div: { dividenduitkering: 60000 },
            geldstromen: { ontvangenDividend: { ond_hs_praktijk: 150000 }, dividendDGA: 60000 }
          }
        }
      }
    ],
    ib: {
      "2023": {
        perOnd: {
          ond_hs_praktijk: { loon: 155000, bijtelling: 8900, dividend: 0 },
          ond_hs_holding: { dividend: 40000, loon: 0 }
        },
        box3: 85000
      },
      "2024": {
        perOnd: {
          ond_hs_praktijk: { loon: 160000, bijtelling: 9200, dividend: 0 },
          ond_hs_holding: { dividend: 50000, loon: 0 }
        },
        box3: 92000
      },
      "2025": {
        perOnd: {
          ond_hs_praktijk: { loon: 165000, bijtelling: 9500, dividend: 0 },
          ond_hs_holding: { dividend: 60000, loon: 0 }
        },
        box3: 98000
      },
      "2026": {
        perOnd: { ond_hs_praktijk: { loon: 127500, bijtelling: 7300 }, ond_hs_holding: { dividend: 60000, loon: 0 } }
      }
    },
    organogram: {
      knopen: [
        {
          id: "k_coop",
          soort: "overig",
          naam: "Coöperatie Orthopedie Lindewaarde U.A.",
          toelichting: "Medisch-specialistisch bedrijf (coöperatie) van zes orthopedisch chirurgen; elk lid heeft een winstaandeel van 1/6. Valt buiten de berekening."
        },
        {
          id: "k_leden",
          soort: "bv",
          naam: "Vijf andere praktijk-B.V.'s",
          toelichting: "De andere leden van de coöperatie, elk met een winstaandeel van 1/6"
        }
      ],
      lijnen: [
        { id: "l1", van: "ond_hs_praktijk", naar: "k_coop", pct: 16.67, soort: "aandelen" },
        { id: "l2", van: "k_leden", naar: "k_coop", pct: 83.33, soort: "aandelen" }
      ]
    },
    rc: { saldo: 42100, rente: 6, limiet: 50000 },
    leningDirectie: { hoofdsom: 291000, rente: 3.2, looptijdMnd: 291, termijn: 1776 },
    weergave: "viiz",
    notities: {
      algemeen: "Fictief voorbeeld: medisch specialist met een praktijk-B.V. die lid is van een coöperatie van zes specialisten (winstaandeel 1/6).\n\nStructuur\nJ.M. Hofstede\n    > 100% J.M. Hofstede Holding B.V.\n        > 100% Hofstede Orthopedie B.V. (praktijk-B.V.)\n            > lid met een winstaandeel van 1/6: Coöperatie Orthopedie Lindewaarde U.A. (buiten de berekening; zes leden)\n\nWaar let je op?\n- Hofstede Orthopedie B.V. is een van de zes leden van Coöperatie Orthopedie Lindewaarde U.A., het medisch-specialistisch bedrijf van de orthopedisch chirurgen. De coöperatie verdeelt haar winst in gelijke delen over de leden; het winstaandeel van 1/6 is de omzet van de praktijk-B.V. (€ 426.000 in 2025, bij een winst van de coöperatie van € 2.556.000). De coöperatie valt buiten de berekening, want de praktijk-B.V. heeft er geen zeggenschap over. Ze staat daarom als externe knoop in het organogram. Vraag de ledenovereenkomst op met de winstverdeling en de afspraken bij uittreden.\n- a.s.r. laat het inkomen vaststellen door een samenwerkende specialist, die bij een hypotheek met NHG de NHG-normen volgt. InCoyle toont daarom een indicatie volgens de NHG-rekenkern: € 205.500. Dat is het loon van de DGA uit de praktijk-B.V. (€ 155.000, € 160.000, € 155.500; 2025 na aftrek van de bijtelling van € 9.500), maximaal het laatste jaar, plus het gemiddelde dividend dat de holding aan haar uitkeert (€ 40.000, € 50.000, € 60.000; gemiddeld € 50.000). De status blijft attentie tot de inkomensverklaring van de specialist met bedrag, datum en opsteller is geregistreerd.\n- In het a.s.r.-kader rekent InCoyle alleen de indicatie; de specialist beoordeelt de balans. Zet je het kader op NHG, dan zie je de correcties die de NHG-normen voorschrijven. De rekening-courant met de DGA (€ 38.600 eind 2025, meer dan € 17.500) gaat dan af van de vlottende activa en het eigen vermogen. De oudedagsverplichting (€ 344.400) is een schuld aan de DGA zelf en telt InCoyle juist op bij het eigen vermogen. Na deze correcties is de solvabiliteit van de praktijk-B.V. eind 2025 96% (zonder correcties 49%). De oprenting van de oudedagsverplichting (€ 8.400 in 2025) staat onder de pensioenlasten, maar daar gaat geen geld voor de deur uit.\n- De praktijk-B.V. heeft de DGA een hypothecaire lening voor haar eigen woning verstrekt (€ 300.000 eind 2025, 3,2% rente). In de balans staat die onder \"vorderingen op DGA hypothecair\". Onder NHG ziet InCoyle dat deel als gedekt en corrigeert het niet. Het is wel een privéschuld van de aanvrager. Ga na of de lening bij de nieuwe hypotheek wordt afgelost of blijft bestaan. Blijft hij bestaan, dan hoort de maandlast van € 1.776 bij de financiële verplichtingen in privé (zo meldt InCoyle het onder NHG).\n- Over de rekening-courant betaalt de DGA 6% rente; die staat onder de financiële baten van de praktijk-B.V. Op 30 september 2026 staat de rekening-courant op € 42.100. Onder NHG neemt InCoyle daarvoor een maandlast van € 211 mee als financiële verplichting in privé. Vraag hoe en wanneer de DGA de rekening-courant aflost. Controleer bij een medisch specialist ook de BIG-registratie (in dit dossier staat die bij de controles in de notities op \"Ja\").",
      controles: { google: "Ja", kvk: "Ja", boekhouder: "Ja", aflos: "Ja", ubo: "Ja", big: "Ja", lrk: "N.v.t." },
      boekhouder: { optie: "1", lijst: [{ naam: "Lindehof Accountants", kvk: "00009551", raAa: true }] }
    },
    historie: [{ at: "2026-11-16T09:00:00.000Z", door: "A. de Groot", actie: "Oefendossier aangemaakt" }]
  }
];

export function bijzondereRecords() {
  return JSON.parse(JSON.stringify(DOSSIERS));
}
