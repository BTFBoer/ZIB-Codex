// Verhaalteksten per voorbeeld voor de PDF-documenten: bestuur, activiteiten, continuïteit, niet in de balans opgenomen
// verplichtingen, gebeurtenissen na balansdatum en de geconsolideerde jaarrekening (cons).
// Bedragen komen altijd uit het model: uit ctx (de periode, de vorige of de volgende periode) of uit de teksten die in
// model.json zelf staan (v.gebeurtenissen). Deze teksten noemen zelf geen bedragen.
// Velden per onderneming (alle optioneel; tekst, lijst of functie):
//   bestuur (per => tekst), salarisLabel (per => tekst), activiteiten, structuur, continuiteit, leningenUG, rcDGA,
//   voorzieningen, leningen, nietInBalans, bijzonder, personeel, transacties (ctx => [[label, bedrag]]),
//   naBalansdatum: { [jaar]: ... }, tussentijds, tussentijdsBalans
// cons: activiteiten, continuiteit, nietInBalans, personeel, salarisLabel, balans, naBalansdatum: { [jaar]: ... }
import { euro, datum, pct } from './pdf-basis.mjs';

const n = (x) => Number(x) || 0;
const som = (lijst) => lijst.reduce((t, x) => t + n(x), 0);
const ond = (ctx, id) => ctx.v.ondernemingen.find((o) => o.id === id);
const perVan = (ctx, id, y = ctx.per.sleutel) => ond(ctx, id)?.perioden.find((p) => p.sleutel === y) || null;
const jaarTekst = (per) => (per.van.slice(0, 4) === per.tot.slice(0, 4) ? per.tot.slice(0, 4) : `${per.van.slice(0, 4)}/${per.tot.slice(0, 4)}`);
const pctTekst = (x) => `${String(Math.round(x * 10) / 10).replace('.', ',')}%`;

// Bedrag uit een zin in model.json (v.gebeurtenissen); stopt als de zin of het bedrag ontbreekt.
function uitModel(ctx, patroon) {
  for (const zin of ctx.v.gebeurtenissen || []) {
    const m = zin.match(patroon);
    if (m) return Number(m[1].replace(/\./g, ''));
  }
  throw new Error(`${ctx.v.nummer}: bedrag niet gevonden in de gebeurtenissen (${patroon})`);
}

export const TEKSTEN = {
  getijwerk: {
    ond: {
      ond_weide_ontwerp_ez: {
        naBalansdatum: { 2024: ['Per 1 juli 2024 zijn alle bezittingen en schulden tegen boekwaarde ingebracht in Weidekroon Ontwerp B.V. in oprichting. De eindbalans van deze eenmanszaak sluit aan op de openingsbalans van de B.V.'] },
      },
      ond_weide_ontwerp_bv: {
        activiteiten: ({ per }) => per.sleutel === 2024 ? ['De activiteiten zijn vanaf 1 juli 2024 voor rekening van de B.V. i.o. uitgeoefend. De notariële oprichting vond plaats op 1 oktober 2024. De ondernemer ontving € 9.000 voor de werkzaamheden in de voorperiode en vervolgens € 5.400 loon over oktober tot en met december.'] : [],
        transacties: ({ per }) => per.sleutel === 2024 ? [['Voorbeloning bestuurder juli tot en met september (overige bedrijfskosten)', -per.vw.overigeKosten]] : [],
      },
      ond_weide_beheer: {
        naBalansdatum: { 2024: ['Op 1 januari 2025 is 60% van Getijwerk Planning B.V. verkocht. Er resteert een belang van 40%.'] },
        bijzonder: ({ per }) => per.sleutel === 2025 ? ['Het resultaat op de verkoop van 60% van Getijwerk Planning B.V. volgt uit de bruto-opbrengst van € 600.000, de kosten van € 12.000 en de boekwaarde van de verkochte aandelen.'] : [],
      },
      ond_weide_licenties: {
        activiteiten: ({ per }) => per.sleutel === 2025 ? ['Het eerste boekjaar loopt van de oprichting op 1 juli 2024 tot en met 31 december 2025. De omzet komt uit softwarelicenties voor externe machinebouwers. De aanvullende administratieve specificatie toont de gerealiseerde baten en lasten in de twee kalenderjaren.'] : [],
      },
    },
  },
  // -------------------------------------------------------------------------------------------------------------
  // 1. Inbreng eenmanszaak in een nieuwe B.V. onder een nieuwe holding (1 juli 2024)
  // -------------------------------------------------------------------------------------------------------------
  inbreng: {
    ond: {
      ond_kuip_ez: {
        activiteiten: (ctx) => (ctx.per.sleutel === 2024
          ? ['Deze jaarrekening gaat over de laatste zes maanden van de eenmanszaak. Per 1 juli 2024 is de onderneming ingebracht in Kuipers Klimaattechniek B.V.']
          : []),
        continuiteit: (ctx) => (ctx.per.sleutel === 2024
          ? ['De eenmanszaak is per 1 juli 2024 gestopt, omdat de onderneming is ingebracht in Kuipers Klimaattechniek B.V. De activiteiten gaan daar ongewijzigd door, met dezelfde medewerkers, klanten en leveranciers. Alle bezittingen en schulden zijn tegen boekwaarde overgegaan. De waardering in deze jaarrekening is daarom gebaseerd op continuïteit.']
          : []),
        naBalansdatum: {
          2023: ['De ondernemer is van plan de onderneming per 1 juli 2024 geruisloos in te brengen in een nieuw op te richten besloten vennootschap, Kuipers Klimaattechniek B.V. Dat heeft geen gevolgen voor deze jaarrekening.'],
          2024: (ctx) => [`Per 1 juli 2024 is de onderneming geruisloos ingebracht in Kuipers Klimaattechniek B.V., tegen uitreiking van aandelen (artikel 3.65 Wet IB 2001). Alle bezittingen en schulden zijn tegen boekwaarde overgegaan. Het ondernemingsvermogen op 30 juni 2024 was ${euro(ctx.per.eigenVermogen.eind)}.`, 'Direct daarna zijn de aandelen Kuipers Klimaattechniek B.V. via een aandelenfusie ingebracht in Kuipers Beheer B.V. Vanaf 1 juli 2024 ontvangt S. Kuipers loon van Kuipers Klimaattechniek B.V.'],
        },
      },
      ond_kuip_bv: {
        activiteiten: (ctx) => (ctx.per.sleutel === 2024
          ? ['De onderneming van de eenmanszaak is per 1 juli 2024 tegen boekwaarde ingebracht. De vennootschap zet de activiteiten ongewijzigd voort, met dezelfde medewerkers, klanten en leveranciers.']
          : []),
        personeel: (ctx) => [`S. Kuipers is sinds 1 juli 2024 in dienst van de vennootschap. Het salaris over ${ctx.per.maanden === 12 ? jaarTekst(ctx.per) : `de periode ${datum(ctx.per.van)} tot en met ${datum(ctx.per.tot)}`} is ${euro(ctx.per.vw.salarisDGA)}.`],
      },
      ond_kuip_beheer: {
        activiteiten: (ctx) => (ctx.per.sleutel === 2024
          ? ['Kuipers Beheer B.V. is op 1 juli 2024 opgericht als persoonlijke holding van S. Kuipers. Direct na de inbreng van de eenmanszaak in Kuipers Klimaattechniek B.V. zijn de aandelen van die vennootschap via een aandelenfusie ingebracht in Kuipers Beheer B.V.']
          : ['De vennootschap is de persoonlijke holding van S. Kuipers en houdt alle aandelen van Kuipers Klimaattechniek B.V.']),
      },
    },
  },

  // -------------------------------------------------------------------------------------------------------------
  // 2. Prioriteitsaandelen: 30% van de gewone aandelen en alle prioriteitsaandelen in een kaasgroep
  // -------------------------------------------------------------------------------------------------------------
  prioriteit: (() => {
    const feeHolding = (ctx) => n(perVan(ctx, 'ond_rv_groep')?.geldstromen?.feeBetaald?.ond_rv_holding);
    const feeBroer = (ctx) => n(perVan(ctx, 'ond_rv_groep')?.vw?.salarisDGA) - feeHolding(ctx);
    const prio = (ctx) => ctx.v.gebeurtenissen[0];
    const feeTekst = (ctx) => [`De bestuurders zijn niet in dienst van de vennootschap. Hun holdings factureren een management fee: E.M. Rietveld Holding B.V. ${euro(feeHolding(ctx))} en K. Rietveld Holding B.V. ${euro(feeBroer(ctx))}. Samen is dat ${euro(feeHolding(ctx) + feeBroer(ctx))}.`];
    const bestuurGroep = 'E.M. Rietveld Holding B.V. (bestuurder, voorgedragen door de houder van de prioriteitsaandelen), vertegenwoordigd door E.M. Rietveld, en K. Rietveld Holding B.V. (bestuurder), vertegenwoordigd door K. Rietveld';
    return {
      ond: {
        ond_rv_groep: {
          bestuur: bestuurGroep,
          salarisLabel: 'Management fees bestuurders',
          activiteiten: (ctx) => [prio(ctx)],
          personeel: feeTekst,
          transacties: (ctx) => [[`Management fee betaald aan K. Rietveld Holding B.V.`, -feeBroer(ctx)]],
        },
        ond_rv_holding: {
          activiteiten: (ctx) => ['De holding is bestuurder van Rietveld Kaasgroep B.V. en factureert daarvoor een management fee. E.M. Rietveld is in dienst van de holding.', `De holding heeft 30% van de gewone aandelen en alle prioriteitsaandelen van Rietveld Kaasgroep B.V. ${prio(ctx).replace(/^Het geplaatst kapitaal van Rietveld Kaasgroep B\.V\. bestaat uit gewone aandelen en prioriteitsaandelen\. /, '')}`],
        },
        ond_rv_makerij: { bestuur: 'Rietveld Kaasgroep B.V. (bestuurder), vertegenwoordigd door E.M. Rietveld en K. Rietveld' },
        ond_rv_handel: { bestuur: 'Rietveld Kaasgroep B.V. (bestuurder), vertegenwoordigd door E.M. Rietveld en K. Rietveld' },
      },
      cons: {
        salarisLabel: 'Management fees bestuurders',
        activiteiten: (ctx) => [prio(ctx), ctx.v.gebeurtenissen[2]],
        personeel: feeTekst,
      },
    };
  })(),

  // -------------------------------------------------------------------------------------------------------------
  // 3. Verkoop van 60% van de werkmaatschappij aan een investeringsfonds (1 januari 2025)
  // -------------------------------------------------------------------------------------------------------------
  verkoop: (() => {
    const verkoop = (ctx) => (perVan(ctx, 'ond_lvr_holding', 2025)?.deelnemingen || []).find((d) => n(d.verkocht));
    const earnOut = (ctx) => n(perVan(ctx, 'ond_lvr_holding', 2026)?.vw?.bijzondereBaten);
    const maxEarnOut = (ctx) => uitModel(ctx, /earn-out van maximaal € ([\d.]+)/);
    const lening = (ctx) => (perVan(ctx, 'ond_lvr_helioz', 2025)?.leningen || []).find((l) => /convenant/i.test(l.naam));
    return {
      structuurLabels: {},
      ond: {
        ond_lvr_holding: {
          activiteiten: (ctx) => (ctx.per.sleutel >= 2025
            ? [`Per 1 januari 2025 heeft de holding 60% van de aandelen Helioz Zonne-energie B.V. verkocht aan Zonnekracht Participaties II B.V., een (fictief) investeringsfonds. De holding houdt nu 40%. Vanaf 2025 is L. van Rijswijk in dienst van de holding. De holding factureert een management fee aan Helioz Zonne-energie B.V.`]
            : ['De vennootschap is de persoonlijke holding van L. van Rijswijk en houdt alle aandelen van Helioz Zonne-energie B.V.']),
          personeel: (ctx) => [`L. van Rijswijk is sinds 1 januari 2025 in dienst van de vennootschap. Het salaris over ${jaarTekst(ctx.per)} is ${euro(ctx.per.vw.salarisDGA)}.`],
          bijzonder: (ctx) => {
            const d = verkoop(ctx);
            if (ctx.per.sleutel !== 2025 || !d) return [];
            return [`De bijzondere baten zijn de verkoopwinst op 60% van de aandelen Helioz Zonne-energie B.V. De opbrengst na aftrek van de transactiekosten was ${euro(n(d.verkocht) + n(d.verkoopResultaat))}. De boekwaarde van het verkochte deel was ${euro(d.verkocht)}. De winst van ${euro(d.verkoopResultaat)} valt onder de deelnemingsvrijstelling en is dus niet belast.`, 'Dit is een eenmalige winst. Hij hoort niet bij het duurzame resultaat van de holding.'];
          },
          nietInBalans: (ctx) => (ctx.per.sleutel === 2025
            ? [`Uit de verkoop van de aandelen Helioz Zonne-energie B.V. heeft de vennootschap recht op een earn-out van maximaal ${euro(maxEarnOut(ctx))}. De hoogte hangt af van de EBITDA van Helioz over 2025. Op de balansdatum was het bedrag nog niet betrouwbaar te bepalen; de earn-out staat daarom niet in de balans.`]
            : []),
          naBalansdatum: {
            2024: () => ['Per 1 januari 2025 heeft de vennootschap 60% van de aandelen Helioz Zonne-energie B.V. verkocht aan Zonnekracht Participaties II B.V. (fictief investeringsfonds). De verkoopwinst valt onder de deelnemingsvrijstelling en komt in de jaarrekening over 2025. Vanaf 1 januari 2025 is L. van Rijswijk in dienst van de vennootschap.'],
            2025: (ctx) => [`In mei 2026 is de earn-out uit de verkoop vastgesteld op ${euro(earnOut(ctx))} en ontvangen. Dat bedrag is niet in deze jaarrekening verwerkt. Het komt in de cijfers over 2026 en valt ook onder de deelnemingsvrijstelling.`],
          },
          tussentijds: (ctx) => [`De bijzondere baten (${euro(ctx.per.vw.bijzondereBaten)}) zijn de earn-out uit de verkoop van 60% van de aandelen Helioz Zonne-energie B.V. Het bedrag is in mei 2026 vastgesteld en ontvangen. Het is eenmalig en valt onder de deelnemingsvrijstelling.`, 'Helioz Zonne-energie B.V. keert tot en met boekjaar 2026 geen dividend uit, vanwege het convenant bij haar groeifinanciering.'],
        },
        ond_lvr_helioz: {
          activiteiten: (ctx) => (ctx.per.sleutel >= 2025
            ? ['Per 1 januari 2025 heeft LvR Holding B.V. 60% van de aandelen verkocht aan Zonnekracht Participaties II B.V. (fictief investeringsfonds). Sindsdien is L. van Rijswijk niet meer in dienst van de vennootschap. LvR Holding B.V. factureert een management fee.']
            : []),
          leningen: (ctx) => (lening(ctx) && (ctx.per.leningen || []).some((l) => l.id === lening(ctx).id)
            ? ['Bij de groeifinanciering hoort een convenant: de vennootschap keert tot en met boekjaar 2026 geen dividend uit.']
            : []),
          nietInBalans: (ctx) => (ctx.per.sleutel >= 2025 ? ['Het convenant bij de groeifinanciering van de huisbank staat geen dividenduitkering toe tot en met boekjaar 2026.'] : []),
          naBalansdatum: {
            2024: (ctx) => [`Per 1 januari 2025 heeft LvR Holding B.V. 60% van de aandelen verkocht aan Zonnekracht Participaties II B.V. Vanaf 2025 is L. van Rijswijk niet meer in dienst van de vennootschap; LvR Holding B.V. factureert een management fee. In het voorjaar van 2025 is een groeifinanciering van ${euro(lening(ctx)?.opname)} afgesloten.`],
            2025: () => ['Over 2025 wordt geen dividend uitgekeerd, vanwege het convenant bij de groeifinanciering.'],
          },
          tussentijds: () => ['Vanwege het convenant bij de groeifinanciering is in 2026 geen dividend uitgekeerd.'],
        },
      },
    };
  })(),

  // -------------------------------------------------------------------------------------------------------------
  // 4. Fiscale eenheid: holding met drie dochters (vastgoed, transport en uitzendbureau)
  // -------------------------------------------------------------------------------------------------------------
  'fiscale-eenheid': (() => {
    const huur = (ctx) => som((ctx.v.stromen[String(ctx.per.sleutel)] || []).filter((f) => f.soort === 'huur').map((f) => f.bedrag));
    const fe = 'De vennootschap maakt deel uit van een fiscale eenheid voor de vennootschapsbelasting met Westerbeek Holding B.V. als moedermaatschappij. De vennootschapsbelasting wordt via de rekening-courant met de holding afgerekend.';
    return {
      ond: {
        ond_wb_holding: {
          activiteiten: () => ['De holding is moedermaatschappij van de fiscale eenheid voor de vennootschapsbelasting en doet één aangifte voor de hele groep. Elke dochter betaalt haar aandeel via de rekening-courant met de holding.', 'De holding voert de directie over de groep en factureert daarvoor management fees aan Westerbeek Transport B.V. en Westerbeek Flex B.V.'],
          leningenUG: (ctx) => {
            const l = (ctx.v.leningenGroep || []).find((x) => x.van === 'ond_wb_holding');
            return l ? [`De lening aan Westerbeek Vastgoed B.V. is in 2024 verstrekt voor zonnepanelen en laadpalen op het depot. De rente is ${pct(l.rentePct)}. Vanaf 2025 wordt ${euro(l.aflossingPerJaar)} per jaar afgelost.`] : [];
          },
        },
        ond_wb_vastgoed: {
          activiteiten: (ctx) => [`${fe}`, `De vennootschap verhuurt het depot aan de Transportweg aan Westerbeek Transport B.V. De huur over ${jaarTekst(ctx.per)} is ${euro(huur(ctx))}.`],
          nietInBalans: (ctx) => [`Het depot is verhuurd aan Westerbeek Transport B.V. De huur is ${euro(huur(ctx))} per jaar.`],
          leningen: (ctx) => ((ctx.per.leningen || []).some((l) => l.key === 'llGroep') ? ['De lening van Westerbeek Holding B.V. is gebruikt voor zonnepanelen en laadpalen op het depot.'] : []),
        },
        ond_wb_transport: {
          activiteiten: () => [fe, 'De vennootschap huurt het depot van Westerbeek Vastgoed B.V. en huurt chauffeurs in bij Westerbeek Flex B.V.'],
          nietInBalans: (ctx) => [`De vennootschap huurt het depot aan de Transportweg van Westerbeek Vastgoed B.V. De huur is ${euro(huur(ctx))} per jaar.`],
        },
        ond_wb_flex: {
          activiteiten: () => [fe, 'Westerbeek Flex B.V. levert ook chauffeurs aan Westerbeek Transport B.V.'],
        },
      },
      cons: {
        activiteiten: (ctx) => ['Westerbeek Holding B.V. vormt met haar drie dochters een fiscale eenheid voor de vennootschapsbelasting.', ctx.v.gebeurtenissen[1]],
        nietInBalans: (ctx) => [`Westerbeek Transport B.V. huurt het depot van Westerbeek Vastgoed B.V. (${euro(huur(ctx))} per jaar). Omdat beide vennootschappen in de consolidatie zitten, valt deze huur in de geconsolideerde jaarrekening weg.`],
      },
    };
  })(),

  // -------------------------------------------------------------------------------------------------------------
  // 5. Gebroken boekjaar (1 juli t/m 30 juni) met een Belgische en een Deense dochter
  // -------------------------------------------------------------------------------------------------------------
  'gebroken-boekjaar': (() => {
    const dkLening = (ctx, y = ctx.per.sleutel) => (perVan(ctx, 'ond_zm_danmark', y)?.leningen || []).find((l) => l.key === 'llGroep');
    const dkEV = (ctx, y = ctx.per.sleutel) => n(perVan(ctx, 'ond_zm_danmark', y)?.totalen?.balans?.EV);
    const steun = (ctx) => (dkEV(ctx) < 0
      ? [`Noordzee Seafood Trading B.V. heeft een steunverklaring afgegeven voor Noordzee Seafood Danmark ApS: zij zorgt ervoor dat de Deense dochter aan haar verplichtingen kan voldoen. Het eigen vermogen van de Deense dochter is ${euro(dkEV(ctx))}.`]
      : []);
    return {
      ond: {
        ond_zm_danmark: {
          bestuur: 'L. Mortensen (directeur) en Noordzee Seafood Trading B.V. (bestuurder), vertegenwoordigd door M.A. Zeeman',
          continuiteit: (ctx) => (dkEV(ctx) < 0
            ? [`Het eigen vermogen is negatief: ${euro(dkEV(ctx))}. Noordzee Seafood Trading B.V. heeft een achtergestelde lening verstrekt (stand ${euro(dkLening(ctx)?.eind)}) en een steunverklaring afgegeven. Daarin staat dat zij ervoor zorgt dat de vennootschap aan haar verplichtingen kan voldoen. Daarom is de jaarrekening opgesteld uitgaande van continuïteit.`]
            : []),
          leningen: (ctx) => (dkLening(ctx) ? ['De lening van Noordzee Seafood Trading B.V. is achtergesteld bij alle andere schulden. Er zijn geen zekerheden gesteld en er wordt niet afgelost zolang het eigen vermogen negatief is.'] : []),
        },
        ond_zm_belgie: { bestuur: 'Noordzee Seafood Trading B.V. (bestuurder), vertegenwoordigd door M.A. Zeeman' },
        ond_zm_trading: {
          activiteiten: () => ['Alle vennootschappen in de groep hebben een boekjaar van 1 juli tot en met 30 juni.'],
          nietInBalans: steun,
          leningenUG: (ctx) => (dkLening(ctx) ? ['De lening aan Noordzee Seafood Danmark ApS is achtergesteld bij de andere schulden van de Deense dochter.'] : []),
        },
        ond_zm_beheer: {
          activiteiten: () => ['De vennootschap is de persoonlijke holding van M.A. Zeeman. Het boekjaar loopt van 1 juli tot en met 30 juni, net als bij de dochters.'],
        },
      },
      cons: {
        activiteiten: () => ['Alle vennootschappen in de groep hebben een boekjaar van 1 juli tot en met 30 juni. Noordzee Seafood Trading B.V. levert vis aan haar Belgische en Deense dochter.'],
        nietInBalans: steun,
      },
    };
  })(),

  // -------------------------------------------------------------------------------------------------------------
  // 6. Medisch specialist: praktijk-B.V. als lid van een coöperatie (winstaandeel 1/6)
  // -------------------------------------------------------------------------------------------------------------
  maatschap: (() => {
    const rcRente = (ctx) => n(ctx.per.vwDetail?.financieleBaten?.rente) - som((ctx.per.vorderingen || []).map((l) => l.rente));
    return {
      structuurLabels: {
        k_coop: 'lid met een winstaandeel van 1/6: Coöperatie Orthopedie Lindewaarde U.A. (zes leden; buiten deze jaarrekening)',
      },
      ond: {
        ond_hs_praktijk: {
          activiteiten: (ctx) => [ctx.v.gebeurtenissen[0], `De netto-omzet is het winstaandeel in de coöperatie: ${euro(ctx.per.vw.omzet)} over ${ctx.soort === 'tussentijds' ? 'de eerste negen maanden van 2026' : jaarTekst(ctx.per)}. De coöperatie betaalt maandelijks voorschotten; de afrekening volgt na afloop van het jaar.`],
          voorzieningen: (ctx) => {
            const vz = ctx.per.voorzieningen || {};
            const begin = n(vz.begin?.vzODV);
            const op = n(vz.eind?.vzODV) - begin;
            return begin ? [`De oudedagsverplichting (ODV) is in 2017 ontstaan door omzetting van het pensioen in eigen beheer. De verplichting rent jaarlijks op; de oprenting over ${jaarTekst(ctx.per)} is ${euro(op)} (${pctTekst((op / begin) * 100)} van de stand aan het begin van het jaar). Er zijn nog geen uitkeringen.`] : [];
          },
          leningenUG: (ctx) => {
            const l = (ctx.per.vorderingen || []).find((x) => x.key === 'fvaDGA');
            return l ? [`De lening aan J.M. Hofstede is in 2019 verstrekt voor haar eigen woning, met een eerste hypotheek als zekerheid. De rente is ${pct(l.rentePct)} en zij lost ${euro(l.aflossing)} per jaar af.`] : [];
          },
          rcDGA: (ctx) => {
            const r = rcRente(ctx);
            const b = n(ctx.per.rekeningCourantDGA?.begin);
            return r && b ? [`Over de rekening-courant wordt rente berekend: ${euro(r)} over ${jaarTekst(ctx.per)} (${pctTekst((r / b) * 100)} over de stand aan het begin van het jaar). Er zijn geen zekerheden gesteld en er is geen aflossingsschema.`] : [];
          },
          nietInBalans: () => ['De coöperatie is een coöperatie met uitgesloten aansprakelijkheid (U.A.). De leden zijn niet aansprakelijk voor tekorten van de coöperatie.'],
        },
        ond_hs_holding: {
          activiteiten: () => ['De vennootschap is de persoonlijke holding van J.M. Hofstede. Zij houdt alle aandelen van Hofstede Orthopedie B.V. en belegt de overtollige middelen.'],
        },
      },
    };
  })(),
};

export function tekstenVoor(sleutel) {
  const t = TEKSTEN[sleutel] || {};
  return { ond: {}, cons: {}, structuurLabels: {}, ...t };
}
export { euro, datum, n };
