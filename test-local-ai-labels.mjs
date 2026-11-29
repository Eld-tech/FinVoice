import { pipeline } from "@huggingface/transformers";

const MODEL = "Horizon-Labs/multilingual-zeroshot-small";

const labels = [
  "une vente",
  "un achat de marchandises",
  "une dépense de transport",
  "un paiement de salaire",
  "un paiement de loyer",
  "une facture",
  "un retrait personnel",
  "une autre opération"
];

const examples = [
  ["Vente", "J'ai vendu 3 sacs de riz à 15 000 FCFA chacun."],
  ["Achat", "J'ai acheté 4 sacs de riz pour mon commerce."],
  ["Transport", "J'ai payé 2 000 FCFA pour transporter mes marchandises."],
  ["Salaire", "J'ai payé 50 000 FCFA à mon employé comme salaire."],
  ["Loyer", "J'ai payé 75 000 FCFA pour le loyer de ma boutique."],
  ["Facture", "J'ai payé la facture d'électricité de 12 000 FCFA."],
  ["Retrait personnel", "J'ai retiré 20 000 FCFA dans la caisse pour mes besoins personnels."]
];

const templates = [
  "Cette opération concerne {}.",
  "Il s'agit de {}."
];

try {
  console.log("Chargement du modèle...");

  const classifier = await pipeline(
    "zero-shot-classification",
    MODEL,
    { dtype: "q8", device: "cpu" }
  );

  for (const template of templates) {
    console.log("\n===== TEMPLATE :", template, "=====");

    for (const [expected, text] of examples) {
      const result = await classifier(text, labels, {
        hypothesis_template: template
      });

      console.log(
        `${expected} | Prévu: ${result.labels[0]} | Score: ${(result.scores[0] * 100).toFixed(1)}%`
      );
    }
  }

  console.log("\n===== TEST TERMINE =====");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
