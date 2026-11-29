import assert from "node:assert/strict";
import { parseTransaction } from "./lib/transaction-parser.ts";

const tests = [
  {
    input: "J'ai vendu 5 sacs de riz à 12 000 FCFA chacun",
    amount: 60000,
    type: "income",
    category: "Ventes",
  },
  {
    input: "J'ai acheté 3 cartons à 8 500 FCFA chacun",
    amount: 25500,
    type: "expense",
    category: "Achats",
  },
  {
    input: "J'ai payé 2 500 F transport marché",
    amount: 2500,
    type: "expense",
    category: "Transport",
  },
  {
    input: "J'ai payé 1 500 CFA de courant",
    amount: 1500,
    type: "expense",
    category: "Factures",
  },
  {
    input: "J'ai payé 4 000 FCFA de livraison",
    amount: 4000,
    type: "expense",
    category: "Transport",
  },
  {
    input: "J'ai retiré 5 000 FCFA",
    amount: 5000,
    type: "expense",
    category: "Retraits",
  },
  {
    input: "J'ai reçu 35 000 FCFA",
    amount: 35000,
    type: "income",
    category: "Ventes",
  },
  {
    input: "J'ai acheté 2 bouteilles pour 3 000 FCFA",
    amount: 3000,
    type: "expense",
    category: "Achats",
  },
  {
    input: "J'ai payé 2 500 FCFA",
    amount: 2500,
    type: "expense",
    category: "Autres",
  },
  {
    input: "J'ai acheté 5 bidons à 6 500 FCFA",
    amount: 6500,
    type: "expense",
    category: "Achats",
  },
];

const rejected = [
  "J'ai payé 2 000 FCFA de transport et 1 000 FCFA d'eau",
  "J'ai vendu et acheté 5 000 FCFA",
];

let passed = 0;
let failed = 0;

console.log("\n===== TESTS COMMERCIAUX COMPLÉMENTAIRES =====");

for (const test of tests) {
  try {
    const result = parseTransaction(test.input);

    assert.ok(result, "Transaction attendue");
    assert.equal(result.amount, test.amount);
    assert.equal(result.type, test.type);
    assert.equal(result.category, test.category);

    passed++;
    console.log(`✅ ${test.input}`);
  } catch (error) {
    failed++;
    console.log(`❌ ${test.input}`);
    console.log(`   ${error.message}`);
  }
}

console.log("\n===== TESTS DE REJET =====");

for (const input of rejected) {
  try {
    assert.equal(parseTransaction(input), null);
    passed++;
    console.log(`✅ Rejet correct : ${input}`);
  } catch {
    failed++;
    console.log(`❌ Rejet attendu : ${input}`);
  }
}

console.log("\n===== BILAN =====");
console.log(`Réussis : ${passed}`);
console.log(`Échoués : ${failed}`);
console.log(`Total : ${passed + failed}`);

if (failed > 0) process.exitCode = 1;
