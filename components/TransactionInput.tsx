"use client";

import React, { useState, useRef } from "react";
import { Mic, MicOff, Send, Sparkles, Loader2 } from "lucide-react";

interface TransactionInputProps {
  onProcessInput: (text: string) => Promise<boolean>;
  isProcessing: boolean;
}

const QUICK_EXAMPLES = [
  "Vendu 3 sacs de riz à 15 000 FCFA",
  "Payé 2 500 FCFA transport marché",
  "5 bidons d'huile à 6 500f et 1 000f de sachets",
];

export default function TransactionInput({ onProcessInput, isProcessing }: TransactionInputProps) {
  const [text, setText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  const toggleVoiceRecording = () => {
    setVoiceError(null);

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError("La dictée vocale n'est pas supportée sur ce navigateur. Saisissez votre texte ci-dessous.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "fr-FR";
    recognition.interimResults = true;
    recognition.continuous = false;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((result: any) => result[0].transcript)
        .join("");
      setText(transcript);
    };

    recognition.onerror = () => {
      setIsListening(false);
      setVoiceError("Micro indisponible ou permission refusée. Utilisez la saisie texte.");
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || isProcessing) return;
    const currentText = text;

    try {
      const success = await onProcessInput(currentText);

      if (success) {
        setText("");
      }
    } catch (error) {
      console.error("Erreur pendant le traitement de la saisie :", error);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-600" />
          Enregistrer une vente ou dépense (Voix / Texte)
        </h2>
        <span className="text-xs text-slate-500">Devise : FCFA (XOF)</span>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ex: J'ai vendu 2 cartons de savon à 12 000 FCFA..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 pr-12 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
            disabled={isProcessing}
          />
          <button
            type="button"
            onClick={toggleVoiceRecording}
            title="Dicter au micro"
            className={`absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg transition-colors ${
              isListening
                ? "bg-red-100 text-red-600 animate-pulse"
                : "text-slate-500 hover:bg-slate-200 hover:text-slate-800"
            }`}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
        </div>

        <button
          type="submit"
          disabled={!text.trim() || isProcessing}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 transition-all cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Extraction IA...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Ajouter
            </>
          )}
        </button>
      </form>

      {voiceError && <p className="mt-2 text-xs text-amber-600">{voiceError}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-400">Exemples rapides :</span>
        {QUICK_EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setText(example)}
            className="text-xs bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-600 px-2.5 py-1 rounded-full transition-colors cursor-pointer"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}
