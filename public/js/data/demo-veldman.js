// Anonieme detailcijfers op dezelfde schaal als het bestaande oefendossier.
// Bron: historische inkomenstoets, blad DGA en bladen Deelneming 1–4 (2021–2023).
// Alleen de daadwerkelijk ingevulde boekjaren en onderliggende posten zijn opgenomen.
const jaarcijfers = {
  ond_prk_veldman: {
    2021: {
      balans: {
        fvaDeelnemingen: 60600, fvaOverig: 183994, vordGroepKort: 116298, vordDGAKort: 30726, vordOverig: 4836,
        liquideMiddelen: 162328, evKapitaal: 60100, evWinstreserve: 400954, klOverig: 87474, klGroep: 10254,
      },
      vw: {
        omzet: 240000, overigePersoneelskosten: 163254, overigeKosten: 3888, financieleBaten: 2208,
        financieleLasten: 852, vpb: 11130,
      },
    },
    2022: {
      balans: {
        mvaOverig: 9314, fvaDeelnemingen: 868978, fvaOverig: 179060, vordGroepKort: 343184, vordDGAKort: 128428,
        vordOverig: 4934, liquideMiddelen: 151830, evKapitaal: 60100, evAgio: 807378, evWinstreserve: 658878,
        klOverig: 102756, klGroep: 56616,
      },
      vw: {
        omzet: 462220, overigePersoneelskosten: 147676, overigeKosten: 11604, afschrijvingMVA: 1432,
        financieleBaten: 5308, financieleLasten: 3910, vpb: 44982,
      },
    },
    2023: {
      balans: {
        mvaOverig: 7164, fvaDeelnemingen: 868878, fvaOverig: 174026, vordGroepKort: 412558, vordDGAKort: 238420,
        vordOverig: 5034, liquideMiddelen: 228808, evKapitaal: 60100, evAgio: 807378, evWinstreserve: 955902,
        klOverig: 111508,
      },
      vw: {
        omzet: 490000, overigePersoneelskosten: 170316, overigeKosten: 14628, afschrijvingMVA: 2150,
        financieleBaten: 10186, financieleLasten: 4798, resultaatDeelnemingen: 47304, vpb: 58574,
      },
    },
  },
  ond_prk_verano: {
    2022: {
      balans: {
        fvaDeelnemingen: 7878936, vordGroepKort: 4000, evKapitaal: 4016, evAgio: 3471496, evWinstreserve: 1347410,
        vzOverig: 50216, llLeningen: 1736050, klOverig: 1267598, klGroep: 6150,
      },
      vw: {
        overigeKosten: 9650, financieleLasten: 108916, resultaatDeelnemingen: 1443448, vpb: -22528,
      },
    },
    2023: {
      balans: {
        fvaDeelnemingen: 10643642, vordGroepKort: 4000, vordOverig: 2400, evKapitaal: 4016, evAgio: 3471496,
        evWinstreserve: 4000832, vzOverig: 25144, llLeningen: 1151044, klKrediet: 290, klDGA: 677000,
        klGroep: 1320220,
      },
      vw: {
        overigeKosten: 9722, financieleLasten: 122234, resultaatDeelnemingen: 2760306, vpb: -25072,
      },
    },
  },
  ond_prk_verano_retail: {
    2021: {
      balans: {
        ivaOverig: 146250, mvaOverig: 228524, fvaOverig: 248, voorraden: 2421112, vordGroepKort: 307636,
        vordOverig: 1046932, liquideMiddelen: 2330656, evKapitaal: 2000, evAgio: 240000, evWinstreserve: 3127892,
        llLeningen: 87612, klCrediteuren: 594356, klOverig: 279266, klGroep: 2150232,
      },
      vw: {
        omzet: 1720038, overigeOpbrengsten: 1114736, overigePersoneelskosten: 806052, afschrijvingIVA: 32000,
        afschrijvingMVA: 63830, financieleLasten: 14430, vpb: 39266,
      },
    },
    2022: {
      balans: {
        ivaOverig: 234414, mvaOverig: 369860, voorraden: 6863528, debiteuren: 26488, vordGroepKort: 165818,
        vordOverig: 629060, liquideMiddelen: 3098674, evKapitaal: 2000, evAgio: 240000, evOverig: 225226,
        evWinstreserve: 3345268, llLeningen: 41264, klCrediteuren: 660346, klOverig: 1950094, klGroep: 4923644,
      },
      balansDetail: { evOverig: { wettelijk: 225226 } },
      vw: {
        omzet: 3410440, overigePersoneelskosten: 1826970, overigeKosten: 889102, afschrijvingIVA: 36754,
        afschrijvingMVA: 76148, financieleBaten: 2308, financieleLasten: 66200, vpb: 74972,
      },
    },
    2023: {
      balans: {
        ivaOverig: 326056, mvaOverig: 328674, voorraden: 8282278, debiteuren: 18700, vordGroepKort: 1442210,
        vordOverig: 322028, liquideMiddelen: 4287606, evKapitaal: 2000, evAgio: 240000, evOverig: 322348,
        evWinstreserve: 4474646, llLeningen: 4032, klCrediteuren: 1463126, klOverig: 2787130, klGroep: 5714270,
      },
      balansDetail: { evOverig: { wettelijk: 322348 } },
      vw: {
        omzet: 5289080, overigePersoneelskosten: 2115886, overigeKosten: 1449682, afschrijvingIVA: 62504,
        afschrijvingMVA: 74042, financieleBaten: 22232, financieleLasten: 1546, vpb: 381152,
      },
    },
  },
  ond_prk_verano_europe: {
    2021: {
      balans: {
        voorraden: 424664, evKapitaal: 2000, evAgio: 32588, evWinstreserve: 67030, klOverig: 17326, klGroep: 305720,
      },
      vw: {
        omzet: 489586, overigePersoneelskosten: 262362, overigeKosten: 145010, financieleLasten: 3358, vpb: 11826,
      },
    },
    2022: {
      balans: {
        voorraden: 829458, vordGroepKort: 14950, vordOverig: 396, evKapitaal: 2000, evAgio: 32588,
        evWinstreserve: 326422, klCrediteuren: 191764, klOverig: 161166, klGroep: 130864,
      },
      vw: {
        omzet: 1420056, overigePersoneelskosten: 705000, overigeKosten: 407582, financieleLasten: 2308, vpb: 45774,
      },
    },
    2023: {
      balans: {
        voorraden: 861750, vordGroepKort: 1096366, vordOverig: 9772, liquideMiddelen: 381028, evKapitaal: 2000,
        evAgio: 32588, evWinstreserve: 638566, klCrediteuren: 1215800, klOverig: 329098, klGroep: 130864,
      },
      vw: {
        omzet: 1553296, overigePersoneelskosten: 744678, overigeKosten: 423256, vpb: 73218,
      },
    },
  },
  ond_prk_verano_online: {
    2022: {
      balans: {
        ivaOverig: 566530, mvaOverig: 698896, fvaOverig: 115878, voorraden: 3079482, debiteuren: 180802,
        vordGroepKort: 3536556, vordOverig: 289954, liquideMiddelen: 202906, evKapitaal: 126000, evAgio: 2005244,
        evOverig: 566530, evWinstreserve: 1007656, llLeningen: 1287644, klCrediteuren: 1003508, klOverig: 1914044,
        klGroep: 760378,
      },
      balansDetail: { evOverig: { wettelijk: 566530 } },
      vw: {
        omzet: 3737952, overigePersoneelskosten: 1959512, overigeKosten: 1682144, afschrijvingIVA: 238810,
        afschrijvingMVA: 186820, financieleBaten: 36710, financieleLasten: 18046, vpb: -24678,
      },
    },
    2023: {
      balans: {
        ivaOverig: 341872, mvaOverig: 453120, fvaOverig: 661542, voorraden: 4051880, debiteuren: 205932,
        vordGroepKort: 3426832, vordOverig: 415396, liquideMiddelen: 533758, evKapitaal: 126000, evAgio: 2005244,
        evOverig: 341872, evWinstreserve: 2249228, vzOverig: 285170, llLeningen: 956612, klCrediteuren: 1303386,
        klOverig: 1957158, klGroep: 865662,
      },
      balansDetail: { evOverig: { wettelijk: 341872 } },
      vw: {
        omzet: 4164280, overigePersoneelskosten: 2007848, overigeKosten: 1031632, afschrijvingIVA: 235186,
        afschrijvingMVA: 70442, financieleLasten: 49410, bijzondereBaten: 69520, vpb: -177632,
      },
    },
  },
};

export function vulVeldmanBronnen(dossier) {
  for (const onderneming of dossier.ondernemingen) {
    for (const [jaar, posten] of Object.entries(jaarcijfers[onderneming.id])) {
      const periode = onderneming.jaren[jaar];
      Object.assign(periode, structuredClone(posten));
      delete periode.bzi;
    }
  }
  dossier.broncontrole.controlepunten.push(
    'Broninvoer uit de historische inkomenstoets. Voor de holding staan balans en resultaten op DGA, rijen 15–36 en 41–59. De vier deelnemingen staan op de gelijknamige genummerde bladen, rijen 11–32 en 37–55. Kolommen D–F en I–K volgen de jaren 2021–2023.',
    'De werkmap specificeert voor de holding het persoonlijke jaarsalaris 2023. De overige personeelskosten zijn alleen op ondernemingsniveau bekend. In de tussenholding en de online-onderneming komen belastingbaten voor. Bij de online-onderneming is de buitengewone bate 2023 verwerkt in het resultaat vóór belasting.',
    'Het privédividend is nog te onderbouwen voor 2021–2023. Zowel de dividendregel op het DGA-blad als die op de vier deelnemingsbladen is leeg.',
  );
}
