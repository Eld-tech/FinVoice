import { pipeline } from "@huggingface/transformers";

const MODEL = "Horizon-Labs/multilingual-zeroshot-small";

const labels = [
  "une recette provenant d'une vente",
  "un achat de stock ou de marchandises",
  "une dépense de transport ou de livraison",
  "un paiement de salaire à un employé",
  "une dépense de loyer du local commercial",
  "une facture d'eau ou d'électricité",
  "un retrait personnel du commerçant",
  "une autre opération financière"
];

const examples = [
  {
    expected: "Vente",
    text: "J'ai vendu 3 sacs de riz à 15 000 FCFA chacun."
  },
  {
    expected: "Achat",
    text: "J'ai acheté 4 sacs de riz pour mon commerce."
  },
  {
    expected: "Transport",
    text: "J'ai payé 2 000 FCFA pour transporter mes marchandises."
  },
  {
    expected: "Salaire",
    text: "J'ai payé 50 000 FCFA à mon employé comme salaire."
  },
  {
    expected: "Loyer",
    text: "J'ai payé 75 000 FCFA pour le loyer de ma boutique."
  },
  {
    expected: "Facture",
    text: "J'ai payé la facture d'électricité de 12 000 FCFA."
  },
  {
    expected: "Retrait personnel",
    text: "J'ai retiré 20 000 FCFA dans la caisse pour mes besoins personnels."
  }
];

try {
  console.log("Chargement du modèle...");

  const classifier = await pipeline(
    "zero-shot-classification",
    MODEL,
    { dtype: "q8", device: "cpu" }
  );

  console.log("\n===== BENCHMARK FINVOICE =====");

  for (const example of examples) {
    const result = await classifier(
      example.text,
      labels,
      {
        hypothesis_template: "Cette opération correspond à {}."
      }
    );

    console.log("\n--------------------------------");
    console.log("Attendu :", example.expected);
    console.log("Phrase :", example.text);
    console.log("Prédiction :", result.labels[0]);
    console.log("Score :", (result.scores[0] * 100).toFixed(1) + "%");
    console.log("Deuxième choix :", result.labels[1]);
    console.log("Score :", (result.scores[1] * 100).toFixed(1) + "%");
  }

  console.log("\n===== BENCHMARK TERMINE =====");
} catch (error) {
  console.error("Erreur :", error);
  process.exitCode = 1;
}
