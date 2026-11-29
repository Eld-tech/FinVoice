import assert from "node:assert/strict";
import { parseTransaction } from "./lib/transaction-parser.ts";

const tests = [
  {
    input: "J'ai payé 2 500 FCFA transport marché",
    type: "expense", amount: 2500, category: "Transport",
  },
  {
    input: "J'ai acheté 4 sacs de riz pour 60 000 FCFA",
    type: "expense", amount: 60000, category: "Achats",
  },
  {
    input: "J'ai payé 50 000 FCFA de loyer",
    type: "expense", amount: 50000, category: "Loyer",
  },
  {
    input: "J'ai payé 15 000 FCFA de salaire",
    type: "expense", amount: 15000, category: "Personnel",
  },
  {
    input: "J'ai retiré 10 000 FCFA pour mes besoins personnels",
    type: "expense", amount: 10000, category: "Retraits",
  },
  {
    input: "Vendu 3 sacs de riz à 15 000 FCFA chacun",
    type: "income", amount: 45000, category: "Ventes",
  },
  {
    input: "J'ai vendu 2 bidons d'huile à 6 500 FCFA l'unité",
    type: "income", amount: 13000, category: "Ventes",
  },
  {
    input: "J'ai payé 8 000 FCFA d'électricité",
    type: "expense", amount: 8000, category: "Factures",
  },
  {
    input: "J'ai vendu 10 cartons de savon pour 75 000 FCFA",
    type: "income", amount: 75000, category: "Ventes",
  },
  {
    input: "J'ai payé 3 000 FCFA de livraison",
    type: "expense", amount: 3000, category: "Transport",
  },
  {
    input: "J'ai acheté 5 bidons d'huile à 6 500 FCFA chacun",
    type: "expense", amount: 32500, category: "Achats",
  },
  {
    input: "J'ai reçu 25 000 FCFA de recettes",
    type: "income", amount: 25000, category: "Ventes",
  },
];

const rejectedInputs = [
  "",
  "J'ai payé le transport",
  "J'ai payé 0 FCFA",
  "J'ai payé 2 000 FCFA et vendu 5 000 FCFA",
  "J'ai acheté et vendu 5 000 FCFA",
  "Une belle journée au marché",
];

let passed = 0;
let failed = 0;

console.log("\n===== TESTS DES TRANSACTIONS =====");

for (const test of tests) {
  try {
    const result = parseTransaction(test.input);

    assert.ok(result, "Une transaction était attendue");
    assert.equal(result.type, test.type);
    assert.equal(result.amount, test.amount);
    assert.equal(result.category, test.category);

    passed++;
    console.log(`✅ ${test.input}`);
  } catch (error) {
    failed++;
    console.log(`❌ ${test.input}`);
    console.log(`   ${error.message}`);
  }
}

console.log("\n===== TESTS DES SAISIES À REJETER =====");

for (const input of rejectedInputs) {
  try {
    assert.equal(parseTransaction(input), null);
    passed++;
    console.log(`✅ Rejet correct : "${input}"`);
  } catch {
    failed++;
    console.log(`❌ Cette saisie aurait dû être rejetée : "${input}"`);
  }
}

console.log("\n===== BILAN =====");
console.log(`Réussis : ${passed}`);
console.log(`Échoués : ${failed}`);
console.log(`Total : ${passed + failed}`);

if (failed > 0) process.exitCode = 1;
