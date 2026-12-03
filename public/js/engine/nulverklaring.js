import { num, rond, isIngevuld } from '../util.js';
import { g, r, p } from './trace.js';
import { analyseerOnderneming, slechtste } from './onderneming.js';
import { kaderVoor, solvNorm } from './kaders.js';

// 0-verklaring: het zakelijk inkomen wordt op € 0 gesteld. Beoordeeld wordt of de onderneming
// aantoonbaar aan haar korte- en langetermijnverplichtingen kan voldoen, of er beperkende
// zekerheden/verplichtingen zijn en of de operationele kasstroom de verplichtingen draagt
// (ABN AMRO Woonbeleid 3.109). Het NHG-toetskader kent geen nul-verklaring; bij NHG wordt
// dezelfde beoordeling gedaan, getoetst aan de NHG-normen voor liquiditeit en solvabiliteit.

export const ZK_SOORTEN = {
  krediet: 'Zakelijk krediet / rekening-courantkrediet',
  lening: 'Zakelijke lening',
  lease: 'Leaseverplichting',
  borg: 'Borgstelling / garantie',
  overig: 'Overig',
};

/**
 * Lijst zakelijke kredieten en leaseverplichtingen (BKR) van het dossier.
 * Ondersteunt ook het oude formaat met één krediet onder dossier.nul.zk.
 */
export function zkLijst(dossier = {}) {
  if (Array.isArray(dossier.zk)) {
    return dossier.zk.filter((x) => x && typeof x === 'object').map((x) => ({
      id: x.id || '',
      soort: ZK_SOORTEN[x.soort] ? x.soort : 'krediet',
      kredietgever: x.kredietgever || '',
      omschrijving: x.omschrijving || '',
      ondId: x.ondId || '',
      maandlast: num(x.maandlast),
      saldo: isIngevuld(x.saldo) ? num(x.saldo) : null,
      gedragenDoor: x.gedragenDoor === 'prive' ? 'prive' : 'onderneming',
      status: x.status === 'afgelost' ? 'afgelost' : 'lopend',
      afgelostIn: x.afgelostIn || '',
      toelichting: x.toelichting || '',
    }));
  }
  const z = dossier.nul?.zk;
  if (z?.ja) {
    return [{ id: 'zk_legacy', soort: 'krediet', kredietgever: '', omschrijving: 'Zakelijk krediet', ondId: '',
      maandlast: num(z.maandlast), saldo: null, gedragenDoor: z.prive ? 'prive' : 'onderneming', status: 'lopend',
      afgelostIn: '', toelichting: '' }];
  }
  return [];
}

export function zkTekst(x) {
  const naam = [x.kredietgever, x.omschrijving].filter(Boolean).join(', ') || ZK_SOORTEN[x.soort] || 'Krediet';
  if (x.status === 'afgelost') return `${naam}: volledig afgelost${x.afgelostIn ? ` in ${x.afgelostIn}` : ''}`;
  return `${naam}: maandlast ${g(x.maandlast)}${x.saldo !== null ? `, saldo ${g(x.saldo)}` : ''}, gedragen ${x.gedragenDoor === 'prive' ? 'in privé' : 'door de onderneming'}`;
}

export function beoordeelNul(dossier, analyses, ctx) {
  const { T, C } = ctx;
  // ABN §3.67 en ASN §4 schrijven de bankbeoordeling ook bij een NHG-aanvraag voor.
  const kader = ctx.kader.id === 'NHG' && ['ABN', 'ASN'].includes(dossier.kader)
    ? kaderVoor(dossier.kader, dossier.instellingen) : ctx.kader;
  const T3 = T[2];
  const nul = dossier.nul || {};
  const box3Prive = num(dossier.ib?.[T3]?.box3 ?? dossier.ib?.[String(T3)]?.box3);
  let maandlastCorrectie = 0;
  const toelichtingCorrectie = [];
  const openVerlieslasten = [];
  const box1Beoordelingen = [];
  const ids = new Set(analyses.map((a) => a.id));
  const zk = zkLijst(dossier).filter((x) => !x.ondId || ids.has(x.ondId));
  const eersteId = analyses[0]?.id;
  // Lasten van lopende kredieten die de onderneming draagt, per onderneming (zonder koppeling: de eerste).
  const zkJaarVoor = (id) => zk
    .filter((x) => x.status === 'lopend' && x.gedragenDoor === 'onderneming' && (x.ondId ? x.ondId === id : id === eersteId))
    .reduce((s, x) => s + x.maandlast * 12, 0);

  const perOnd = analyses.map((analyse) => {
    const ond = (dossier.ondernemingen || []).find((o) => o.id === analyse.id) || {};
    const a = kader === ctx.kader ? analyse : analyseerOnderneming(ond, { ...ctx, kader, kaderId: kader.id, familie: kader.familie });
    const abn = kader.id === 'ABN';
    const verlieslast = ond.nulVerlies || {};
    const bronVerlieslast = String(verlieslast.onderbouwing || '').trim();
    const lastVastgelegd = isIngevuld(verlieslast.maandlast) && Number.isFinite(Number(verlieslast.maandlast))
      && Number(verlieslast.maandlast) >= 0 && !!bronVerlieslast;
    const J = a.jaren;
    const L = J[T3];
    const Cj = C ? J[C] : null;
    const checks = [];
    const add = (key, label, status, tekst) => checks.push({ key, label, status, tekst });
    const actief = ond.actief !== false;

    add('activiteit', 'Status onderneming', 'akkoord', actief ? 'Actieve onderneming.' : 'Niet-actieve onderneming.');

    // 1. Korte termijn
    const bj = Cj?.heeftBalans ? Cj : L;
    if (!bj?.heeftBalans) {
      add('kort', 'Kortetermijnverplichtingen', abn ? 'attentie' : 'akkoord', abn ? 'Balans ontbreekt. Onderbouw dat de onderneming aan haar kortetermijnverplichtingen kan voldoen.' : 'Geen balansposten: geen kortlopende schulden vastgesteld.');
    } else {
      const ok = bj.CR === null || bj.CR >= kader.liquiditeitMin || bj.WK >= 0;
      add('kort', 'Kortetermijnverplichtingen', ok ? 'akkoord' : 'niet_akkoord',
        `${bj.y}: current ratio ${bj.CR === null ? 'n.v.t.' : r(bj.CR)}, werkkapitaal ${g(bj.WK)}.`);
    }

    // 2. Lange termijn
    if (!bj?.heeftBalans) {
      add('lang', 'Langetermijnverplichtingen', abn ? 'attentie' : 'akkoord', abn ? 'Balans ontbreekt. Onderbouw dat de onderneming aan haar langetermijnverplichtingen kan voldoen.' : 'Geen langlopende schulden vastgesteld.');
    } else {
      const svNorm = solvNorm(kader, a.soort);
      if (bj.EVcor < 0) {
        const gedekt = box3Prive >= -bj.EVcor;
        add('lang', 'Langetermijnverplichtingen', gedekt ? 'attentie' : 'niet_akkoord',
          `Negatief eigen vermogen na correcties (${g(bj.EVcor)})${gedekt ? '; gedekt door vrij vermogen in privé, motiveren.' : '.'}`);
      } else {
        add('lang', 'Langetermijnverplichtingen', bj.SV === null || bj.SV >= svNorm ? 'akkoord' : 'attentie',
          `Eigen vermogen na correcties ${g(bj.EVcor)}, solvabiliteit ${bj.SV === null ? 'n.v.t.' : p(bj.SV)} (norm ${p(svNorm)}).`);
      }
    }

    // 3. Resultaat en verlies
    const nw = L?.winst.NWcor ?? 0;
    const nwC = Cj?.heeftVW ? Cj.winst.NWcorExtr : null;
    const verlies = Math.max(0, -nw, nwC !== null ? -nwC : 0);
    if (kader.id === 'ASN') {
      const verliesLaatsteJaar = Math.max(0, -nw);
      const ibOnd = dossier.ib?.[T3]?.perOnd?.[a.id];
      let box1 = null;
      if (!L?.heeftVW || !L.heeftBalans || !ibOnd || !Object.values(ibOnd).some(isIngevuld)) {
        add('resultaat', 'Resultaat en beoordeling box 1', 'attentie', `ASN §4 vereist de jaarrekening en IB-aangifte over ${T3}. Controleer de ontbrekende brongegevens.`);
      } else if (verliesLaatsteJaar >= 720) {
        const bedrag = Number(verlieslast.box1Correctie);
        const gemengd = dossier.soort !== 'NUL' && bedrag > 0;
        const inIkv = gemengd ? Number(verlieslast.box1InIKV) : 0;
        const onderbouwd = isIngevuld(verlieslast.box1Correctie) && Number.isFinite(bedrag) && bedrag >= 0 && !!bronVerlieslast
          && (!gemengd || (isIngevuld(verlieslast.box1InIKV) && Number.isFinite(inIkv) && inIkv >= 0 && inIkv <= bedrag));
        if (onderbouwd) {
          box1 = { bedrag, inIkv };
          add('resultaat', 'Resultaat en beoordeling box 1', 'akkoord', `Beoordeling box 1-inkomen: € ${g(bedrag)} correctie per jaar, waarvan € ${g(inIkv)} binnen de IKV en € ${g(bedrag - inIkv)} daarbuiten. ${bronVerlieslast}`);
        } else {
          add('resultaat', 'Resultaat en beoordeling box 1', 'attentie', `Verlies ${T3} van ${g(verliesLaatsteJaar)} bereikt de franchise van € 720. Laat CTZI of de aangewezen partij vastleggen of en met welk jaarbedrag het bestendige box 1-inkomen wordt verlaagd (ASN §4).`);
        }
      } else {
        box1 = { bedrag: 0, inIkv: 0 };
        add('resultaat', 'Resultaat en beoordeling box 1', 'akkoord', `Resultaat ${T3}: ${g(nw)}. ${verliesLaatsteJaar ? 'Het verlies ligt onder de franchise van € 720.' : 'Geen verlies in het laatste jaar.'}`);
      }
      box1Beoordelingen.push({ ondId: a.id, naam: a.naam, ...box1, open: box1 === null, tekst: checks.at(-1).tekst });
    } else if (verlies === 0) {
      add('resultaat', 'Resultaat', 'akkoord', `Nettowinst ${T3}: ${g(nw)}${nwC !== null ? `; lopend jaar (geëxtrapoleerd) ${g(nwC)}` : ''}.`);
    } else if (abn) {
      if (!lastVastgelegd) {
        openVerlieslasten.push(a.naam);
        add('resultaat', 'Financiële verplichting bij verlies', 'attentie', `Verlies van ${g(verlies)}. Leg de dekking uit zakelijk of privévermogen vast, of onderbouw de werkelijke maandverplichting die gedurende de looptijd op de toegestane financieringslast moet worden gekort (Woonbeleid §3.109).`);
      } else {
        const maandlast = Number(verlieslast.maandlast);
        maandlastCorrectie += maandlast;
        const reden = maandlast > 0
          ? `Onderbouwde correctie op de toegestane financieringslast: € ${g(maandlast)} per maand.`
          : 'Geen aanvullende maandverplichting volgens de onderbouwing.';
        toelichtingCorrectie.push(`${a.naam}: ${reden} ${bronVerlieslast}`);
        add('resultaat', 'Financiële verplichting bij verlies', maandlast ? 'attentie' : 'akkoord', `${reden} ${bronVerlieslast}`);
      }
    } else if (nul.hobbymatig) {
      add('resultaat', 'Resultaat', 'akkoord', `Verlies van ${g(verlies)}; hobbymatige onderneming met beperkt verlies (eigen inschatting, motiveren).`);
    } else {
      const gedektOnd = (bj?.EVcor ?? 0) >= verlies;
      const gedektPrive = nul.verliesGedektPrive === true || box3Prive >= verlies;
      if (gedektOnd || gedektPrive) {
        add('resultaat', 'Resultaat', 'akkoord',
          `Verlies van ${g(verlies)} kan worden gedragen uit ${gedektOnd ? 'het vermogen van de onderneming' : 'vermogen in privé'}.`);
      } else {
        const ml = rond(verlies / 12);
        maandlastCorrectie += ml;
        toelichtingCorrectie.push(`${a.naam}: verlies ${g(verlies)} / 12 = ${g(ml)} per maand`);
        add('resultaat', 'Resultaat', 'attentie',
          `Verlies van ${g(verlies)} is niet aantoonbaar gedekt: ${g(ml)} per maand in mindering brengen op de toegestane financieringslast.`);
      }
    }

    // 4. Operationele kasstroom
    if (L?.heeftVW) {
      const kasstroom = nw + L.vw.AFSCHRIJVINGEN - num(L.div?.aflossingenLVV);
      const zkJaar = zkJaarVoor(a.id);
      const saldo = kasstroom - zkJaar;
      const tekort = Math.max(0, -saldo);
      const gedekt = tekort > 0 && !abn && ((bj?.EVcor ?? 0) >= tekort || nul.verliesGedektPrive === true || box3Prive >= tekort || nul.hobbymatig);
      const status = saldo >= 0 || gedekt ? 'akkoord' : (zkJaar ? 'niet_akkoord' : 'attentie');
      add('kasstroom', 'Operationele kasstroom', status,
        `Nettowinst ${g(nw)} + afschrijvingen ${g(L.vw.AFSCHRIJVINGEN)} - aflossingen ${g(num(L.div?.aflossingenLVV))}${zkJaar ? ` - lasten zakelijk krediet ${g(zkJaar)}` : ''} = ${g(saldo)}${gedekt ? '; het tekort wordt gedragen uit vermogen.' : '.'}`);
    } else {
      add('kasstroom', 'Operationele kasstroom', abn ? 'attentie' : 'akkoord',
        abn ? 'De winst- en verliesrekening ontbreekt. Onderbouw of de operationele kasstroom de zakelijke verplichtingen draagt.' : 'Geen winst- en verliesrekening: geen exploitatie van betekenis.');
    }
    return { id: a.id, naam: a.naam, rechtsvorm: a.rechtsvormLabel, checks, status: slechtste(checks.map((c) => c.status)) };
  });

  // Dossierbrede zekerheden en verplichtingen
  const zek = [];
  const addZ = (key, label, status, tekst) => zek.push({ key, label, status, tekst });
  addZ('borg', 'Borgstellingen / persoonlijke zekerheden', nul.borgstelling?.ja ? 'attentie' : 'akkoord',
    nul.borgstelling?.ja ? `Borgstelling van ${g(num(nul.borgstelling.bedrag))}: weeg mee in de beoordeling van de hypotheek.` : 'Geen borgstellingen of persoonlijke zekerheden bekend.');
  const heeftHoofdelijk = (dossier.ondernemingen || []).some((o) => ['VOF', 'MTS', 'CV'].includes(o.rechtsvorm));
  if (heeftHoofdelijk) {
    addZ('hoofdelijk', 'Hoofdelijke aansprakelijkheid', nul.hoofdelijkBeoordeeld ? 'akkoord' : 'attentie',
      nul.hoofdelijkBeoordeeld ? 'Hoofdelijke aansprakelijkheid (vof/maatschap) beoordeeld.' : 'Vennoten zijn hoofdelijk aansprakelijk: beoordeel de schulden van de samenwerking.');
  }
  const zkLopend = zk.filter((x) => x.status === 'lopend');
  const zkAfgelost = zk.filter((x) => x.status === 'afgelost');
  if (zkLopend.length) {
    addZ('zk', 'Zakelijke kredieten en lease (BKR)', 'attentie',
      `${zkLopend.map(zkTekst).join('; ')}. Lasten in privé meenemen als financiële verplichting; lasten van de onderneming zijn getoetst in de kasstroom.${zkAfgelost.length ? ` Afgelost: ${zkAfgelost.map(zkTekst).join('; ')}.` : ''}`);
  } else if (zkAfgelost.length) {
    addZ('zk', 'Zakelijke kredieten en lease (BKR)', 'akkoord', `Alle bekende kredieten zijn afgelost (${zkAfgelost.map(zkTekst).join('; ')}).`);
  } else {
    addZ('zk', 'Zakelijke kredieten en lease (BKR)', 'akkoord', 'Geen zakelijk krediet bekend.');
  }
  addZ('fiscus', 'Belastingschulden / achterstanden', nul.belastingachterstand ? 'niet_akkoord' : 'akkoord',
    nul.belastingachterstand ? 'Er zijn achterstanden bij de Belastingdienst.' : 'Geen achterstanden bekend.');
  if (nul.medeaanvragerLoondienst) {
    addZ('medeaanvrager', 'Medeaanvrager in loondienst bij de onderneming', 'attentie',
      'De medeaanvrager ontvangt loon uit de onderneming van de aanvrager: motiveer of dit verantwoord is.');
  }

  const alle = [...perOnd.flatMap((o) => o.checks), ...zek];
  const status = slechtste(alle.map((c) => c.status));
  const rc = ctx.rc;
  let conclusie;
  if (status === 'niet_akkoord') {
    conclusie = 'Geen 0-verklaring: de onderneming vormt een risico voor de betaalbaarheid van de hypotheek in privé. Leg vast op basis van welke risico\'s de hypotheek niet op het loondienstinkomen kan worden verstrekt.';
  } else if (openVerlieslasten.length) {
    conclusie = `0-verklaring onder voorbehoud. Onderbouw de financiële verplichting bij verlies voor ${openVerlieslasten.join(', ')}.${maandlastCorrectie > 0 ? ` Voor de overige ondernemingen is € ${g(maandlastCorrectie)} per maand onderbouwd.` : ''} Zakelijk inkomen € 0.`;
  } else if (kader.id === 'ABN' && maandlastCorrectie > 0 && alle.some(c => c.status === 'attentie' && c.key !== 'resultaat')) {
    conclusie = `0-verklaring onder voorbehoud. De onderbouwde correctie op de toegestane financieringslast bedraagt € ${g(maandlastCorrectie)} per maand. Beoordeel daarnaast de overige aandachtspunten. Zakelijk inkomen € 0.`;
  } else if (maandlastCorrectie > 0) {
    conclusie = `0-verklaring akkoord met correctie: neem € ${g(maandlastCorrectie)} per maand in mindering op de toegestane financieringslast. Zakelijk inkomen € 0.`;
  } else if (status === 'attentie') {
    conclusie = '0-verklaring onder voorbehoud: motiveer de aandachtspunten. Zakelijk inkomen € 0.';
  } else {
    conclusie = 'De onderneming vormt geen belemmering voor de betaalbaarheid van de hypotheek in privé en kan buiten beschouwing worden gelaten. Zakelijk inkomen € 0.';
  }
  return {
    kader: kader.id,
    status,
    perOnderneming: perOnd,
    zekerheden: zek,
    maandlastCorrectie,
    toelichtingCorrectie,
    openVerlieslasten,
    box1Beoordelingen,
    rcMaandlast: rc?.maandlast || 0,
    conclusie,
    nhgOpmerking: kader.familie === 'NHG'
      ? 'Het NHG-toetskader beschrijft de Inkomensverklaring Ondernemer. Deze nulbeoordeling is een intern hulpmiddel met NHG-ratio’s. Controleer bij de geldverstrekker welke beoordelingsverklaring nodig is. ABN AMRO volgt voor de nulbeoordeling ook bij NHG het Woonbeleid (§3.67 en §3.109).'
      : '',
  };
}
