import { pipeline } from "@huggingface/transformers";

type WorkerRequest =
  | { type: "initialize" }
  | { type: "classify"; text: string };

type WorkerResponse =
  | { type: "progress"; message: string }
  | { type: "ready" }
  | { type: "result"; label: string; score: number }
  | { type: "error"; message: string };

type ZeroShotClassifier = (
  text: string,
  labels: string[],
  options: { hypothesis_template: string }
) => Promise<{ labels: string[]; scores: number[] }>;

const workerScope = self as unknown as {
  postMessage: (message: WorkerResponse) => void;
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<WorkerRequest>) => void
  ) => void;
};

const MODEL_ID = "Horizon-Labs/multilingual-zeroshot-small";

const LABELS = [
  "une recette provenant d'une vente",
  "un achat de stock ou de marchandises",
  "une dépense de transport ou de livraison",
  "un paiement de salaire à un employé",
  "une dépense de loyer du local commercial",
  "une facture d'eau ou d'électricité",
  "un retrait personnel du commerçant",
  "une autre opération financière",
];

let classifierPromise: Promise<ZeroShotClassifier> | null = null;

function loadClassifier(): Promise<ZeroShotClassifier> {
  if (!classifierPromise) {
    const loading = pipeline("zero-shot-classification", MODEL_ID, {
      dtype: "q8",
      device: "wasm",
      progress_callback: (progress) => {
        const info = progress as {
          status?: string;
          file?: string;
          progress?: number;
        };

        const message =
          typeof info.progress === "number"
            ? `${info.file ?? "Modèle"} : ${Math.round(info.progress)} %`
            : info.status ?? "Préparation du modèle...";

        workerScope.postMessage({ type: "progress", message });
      },
    }) as unknown as Promise<ZeroShotClassifier>;

    classifierPromise = loading.catch((error) => {
      classifierPromise = null;
      throw error;
    });
  }

  return classifierPromise;
}

workerScope.addEventListener("message", async (event) => {
  try {
    if (event.data.type === "initialize") {
      await loadClassifier();
      workerScope.postMessage({ type: "ready" });
      return;
    }

    const classifier = await loadClassifier();

    const result = await classifier(
      event.data.text,
      LABELS,
      {
        hypothesis_template: "Cette opération concerne {}.",
      }
    );

    workerScope.postMessage({
      type: "result",
      label: result.labels[0] ?? "Catégorie inconnue",
      score: result.scores[0] ?? 0,
    });
  } catch (error) {
    workerScope.postMessage({
      type: "error",
      message:
        error instanceof Error
          ? error.message
          : "Erreur inconnue pendant l'inférence locale.",
    });
  }
});
