// Fictieve tussentijdse afsluiting en grootboekgegevens bij het verlengde eerste boekjaar.
// Deze specificatie wordt meegeleverd als bewijsstuk en staat bij opening los van de ZIB-invoer.
export const licentieSpecificatie = {
  onderneming: 'ond_weide_licenties',
  jaar: 2025,
  titel: 'Administratieve specificatie verlengd boekjaar 2024-2025',
  perioden: [
    {
      van: '2024-07-01', tot: '2024-12-31',
      balans: { debiteuren: 4700, liquideMiddelen: 23420, evKapitaal: 15000, evWinstreserve: 10060, klCrediteuren: 2200, klVPB: 860 },
      vw: { omzet: 32500, uitbesteedWerk: 15800, kantoorkosten: 2380, algemeneKosten: 1900, vpb: 2360 },
      div: { dividenduitkering: 0 },
    },
    {
      van: '2025-01-01', tot: '2025-12-31',
      balans: { debiteuren: 8600, liquideMiddelen: 50091, evKapitaal: 15000, evWinstreserve: 38491, klCrediteuren: 2900, klVPB: 2300 },
      vw: { omzet: 79100, uitbesteedWerk: 34600, kantoorkosten: 5720, algemeneKosten: 3680, vpb: 6669 },
      div: { dividenduitkering: 0 },
    },
  ],
};
