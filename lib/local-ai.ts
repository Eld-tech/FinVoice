type ProgressCallback = (message: string) => void;

export type LocalAIClassification = {
  label: string;
  score: number;
};

type WorkerResponse =
  | { type: "progress"; message: string }
  | { type: "ready" }
  | { type: "result"; label: string; score: number }
  | { type: "error"; message: string };

let worker: Worker | null = null;
let initialized = false;
let initializePromise: Promise<void> | null = null;

let progressCallback: ProgressCallback | undefined;
let initializeResolve: (() => void) | null = null;
let initializeReject: ((error: Error) => void) | null = null;

let classifyResolve:
  | ((result: LocalAIClassification) => void)
  | null = null;

let classifyReject: ((error: Error) => void) | null = null;

function getWorker(): Worker {
  if (worker) return worker;

  worker = new Worker(
    new URL("./local-ai.worker.ts", import.meta.url),
    { type: "module" }
  );

  worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
    const message = event.data;

    if (message.type === "progress") {
      progressCallback?.(message.message);
      return;
    }

    if (message.type === "ready") {
      initialized = true;
      initializeResolve?.();
      initializeResolve = null;
      initializeReject = null;
      return;
    }

    if (message.type === "result") {
      classifyResolve?.({
        label: message.label,
        score: message.score,
      });

      classifyResolve = null;
      classifyReject = null;
      return;
    }

    const error = new Error(message.message);

    initializeReject?.(error);
    initializeResolve = null;
    initializeReject = null;
    initializePromise = null;

    classifyReject?.(error);
    classifyResolve = null;
    classifyReject = null;
  };

  worker.onerror = (event) => {
    const error = new Error(
      event.message || "Le worker IA a rencontré une erreur."
    );

    initializeReject?.(error);
    classifyReject?.(error);

    initializeResolve = null;
    initializeReject = null;
    classifyResolve = null;
    classifyReject = null;

    initialized = false;
    initializePromise = null;

    worker?.terminate();
    worker = null;
  };

  return worker;
}

export function initializeLocalAI(
  onProgress?: ProgressCallback
): Promise<void> {
  progressCallback = onProgress;

  if (initialized) return Promise.resolve();
  if (initializePromise) return initializePromise;

  const activeWorker = getWorker();

  initializePromise = new Promise<void>((resolve, reject) => {
    initializeResolve = resolve;
    initializeReject = reject;

    activeWorker.postMessage({ type: "initialize" });
  }).catch((error) => {
    initializePromise = null;
    throw error;
  });

  return initializePromise;
}

export async function classifyLocalAI(
  question: string
): Promise<LocalAIClassification> {
  const text = question.trim();

  if (!text) {
    throw new Error("Saisis une opération à classifier.");
  }

  await initializeLocalAI();

  if (classifyResolve) {
    throw new Error("Une classification est déjà en cours.");
  }

  return new Promise<LocalAIClassification>((resolve, reject) => {
    classifyResolve = resolve;
    classifyReject = reject;

    getWorker().postMessage({
      type: "classify",
      text,
    });
  });
}

// Compatibilité avec la page de test existante.
export async function askLocalAI(question: string): Promise<string> {
  const result = await classifyLocalAI(question);

  return (
    `Catégorie proposée : ${result.label}\n` +
    `Score du modèle : ${Math.round(result.score * 100)} %\n` +
    "Attention : ce score est indicatif, ce n'est pas une probabilité calibrée."
  );
}
