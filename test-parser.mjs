const amountRegex =
  /(\d[\d\s]*(?:[.,]\d{1,2})?)\s*(?:FCFA|F\s*CFA|CFA|F)\b/gi;

const tests = [
  "Vendu 3 sacs de riz à 15 000 FCFA",
  "J'ai payé 2 500 FCFA transport marché",
  "J'ai acheté 4 sacs de riz pour 60 000 FCFA",
  "J'ai payé 50 000 FCFA de loyer",
  "J'ai payé 15 000 FCFA de salaire",
  "J'ai retiré 10 000 FCFA pour mes besoins personnels"
];

for (const text of tests) {
  const amounts = [...text.matchAll(amountRegex)];
  const isIncome =
    /\b(vendu|vendue|vendre|vente|vends|vend|encaissé|encaissée|reçu|recette)\b/i.test(text);

  const isExpense =
    /\b(acheté|achetée|acheter|achat|approvisionnement|payé|payée|payer|dépensé|dépensée|dépenser|réglé|réglée|commandé|commandée|retiré|retrait)\b/i.test(text);

  console.log("\nSaisie :", text);
  console.log("Montants détectés :", amounts.length);
  console.log("Vente :", isIncome);
  console.log("Dépense :", isExpense);
  console.log("Acceptée :", amounts.length === 1 && isIncome !== isExpense);
}
