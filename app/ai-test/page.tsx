
"use client";

import { useState } from "react";
import {
  initializeLocalAI,
  askLocalAI,
} from "@/lib/local-ai";

export default function AITestPage() {
  const [status, setStatus] = useState("Moteur non chargé");
  const [progress, setProgress] = useState("");
  const [loading, setLoading] = useState(false);
  const [question, setQuestion] = useState(
    "J'ai acheté 4 sacs de riz à 12 500 FCFA chacun et payé 2 000 FCFA de transport. Identifie les deux dépenses."
  );
  const [response, setResponse] = useState("");

  async function handleLoadModel() {
    try {
      setLoading(true);
      setStatus("Initialisation de WebGPU...");

      await initializeLocalAI((message) => {
        setProgress(message);
        setStatus("Chargement du modèle...");
      });

      setStatus("Modèle local prêt");
      setProgress("Chargement terminé.");
    } catch (error) {
      console.error(error);
      setStatus("Échec du chargement");
      setProgress(
        error instanceof Error
          ? error.message
          : "Une erreur inconnue est survenue."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleAskAI() {
    try {
      setLoading(true);
      setResponse("");
      setStatus("L'IA réfléchit...");

      const result = await askLocalAI(question);

      setResponse(result);
      setStatus("Réponse générée localement");
    } catch (error) {
      console.error(error);
      setStatus("Erreur pendant l'inférence");
      setResponse(
        error instanceof Error
          ? error.message
          : "Une erreur inconnue est survenue."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-slate-900">
      <div className="mx-auto max-w-3xl space-y-6">
        <header>
          <p className="text-sm font-semibold text-emerald-600">
            FINVOICE · LABORATOIRE IA
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Test de l&apos;intelligence locale
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Test indépendant du moteur WebLLM et de Qwen2.5.
          </p>
        </header>

        <section className="rounded-2xl border bg-white p-5">
          <h2 className="font-bold">État du moteur</h2>

          <p className="mt-3 text-sm font-medium">
            {status}
          </p>

          <p className="mt-2 break-words text-xs text-slate-500">
            {progress}
          </p>

          <button
            onClick={handleLoadModel}
            disabled={loading}
            className="mt-5 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {loading ? "Chargement..." : "Charger le modèle IA"}
          </button>
        </section>

        <section className="rounded-2xl border bg-white p-5">
          <h2 className="font-bold">Tester une transaction</h2>

          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            rows={5}
            className="mt-4 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500"
          />

          <button
            onClick={handleAskAI}
            disabled={loading}
            className="mt-4 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            Envoyer au modèle local
          </button>
        </section>

        {response && (
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <h2 className="font-bold text-emerald-800">
              Réponse de l&apos;IA
            </h2>

            <p className="mt-4 whitespace-pre-wrap text-sm leading-7">
              {response}
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
