import { pipeline } from "@huggingface/transformers";

const MODEL = "Horizon-Labs/multilingual-zeroshot-small";

const labels = [
  "une vente et une recette",
  "un achat de marchandises",
  "une dépense de transport",
  "un paiement de salaire",
  "une autre dépense"
];

try {
  console.log("===== CHARGEMENT DU MODELE Q8 =====");

  const classifier = await pipeline(
    "zero-shot-classification",
    MODEL,
    {
      dtype: "q8",
      device: "cpu",
      progress_callback: (info) => {
        if (info.status === "progress") {
          console.log(
            `${info.file}: ${info.progress.toFixed(1)}%`
          );
        }
      }
    }
  );

  console.log("\n===== TEST 1 : ACHAT =====");

  const result1 = await classifier(
    "J'ai acheté 4 sacs de riz pour mon commerce.",
    labels,
    {
      hypothesis_template: "Cette opération concerne {}."
    }
  );

  console.log(result1);

  console.log("\n===== TEST 2 : TRANSPORT =====");

  const result2 = await classifier(
    "J'ai payé 2000 FCFA pour le transport des marchandises.",
    labels,
    {
      hypothesis_template: "Cette opération concerne {}."
    }
  );

  console.log(result2);

  console.log("\n===== TEST TERMINE =====");

} catch (error) {
  console.error("\nECHEC DU TEST :");
  console.error(error);
  process.exitCode = 1;
}
