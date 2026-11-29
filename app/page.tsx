
"use client";

import type React from "react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  ChartNoAxesCombined,
  ChevronRight,
  LayoutDashboard,
  Menu,
  ReceiptText,
  Settings,
  Sparkles,
  Wallet,
  Wifi,
  WifiOff,
} from "lucide-react";
import TransactionInput from "@/components/TransactionInput";
import { parseTransaction } from "@/lib/transaction-parser";
import {
  addTransaction,
  getTransactionsSnapshot,
  getTransactionsServerSnapshot,
  initializeDatabase,
  subscribeTransactions,
  type Transaction,
} from "@/lib/database";
import { classifyLocalAI } from "@/lib/local-ai";

// Gestion de l'état de connexion Internet
function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);

  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function getOnlineServerSnapshot() {
  return true;
}

const formatMoney = (amount: number) =>
  new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 0,
  }).format(amount) + " FCFA";

export default function Home() {
  const transactions = useSyncExternalStore(
    subscribeTransactions,
    getTransactionsSnapshot,
    getTransactionsServerSnapshot
  );

  const isOnline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getOnlineServerSnapshot
  );

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [isClassifyingAI, setIsClassifyingAI] = useState(false);
  const [isSavingAI, setIsSavingAI] = useState(false);
  const savingAIRef = useRef(false);
  const [pendingAI, setPendingAI] = useState<{
    transaction: Transaction;
    proposedCategory: string;
    score: number;
    modelAvailable: boolean;
  } | null>(null);

  useEffect(() => {
    initializeDatabase().catch((error) => {
      console.error(
        "Erreur d'initialisation de la base locale :",
        error
      );
      setNotice("Impossible d'initialiser le stockage local.");
    });
  }, []);

  const totals = useMemo(() => {
    const income = transactions
      .filter((item) => item.type === "income")
      .reduce((sum, item) => sum + item.amount, 0);

    const expenses = transactions
      .filter((item) => item.type === "expense")
      .reduce((sum, item) => sum + item.amount, 0);

    return {
      income,
      expenses,
      profit: income - expenses,
      count: transactions.length,
    };
  }, [transactions]);

  const recentTransactions = [...transactions]
    .sort(
      (a, b) =>
        new Date(b.date).getTime() - new Date(a.date).getTime()
    )
    .slice(0, 6);

  const saveTransaction = async (transaction: Transaction) => {
    if (savingAIRef.current) return false;

    savingAIRef.current = true;
    setIsSavingAI(true);

    try {
      await addTransaction(transaction);
      setPendingAI(null);
      setNotice("Transaction ajoutée sur cet appareil.");
      return true;
    } catch (error) {
      console.error("Erreur d'enregistrement de la transaction :", error);
      setNotice("Impossible d'enregistrer la transaction localement.");
      return false;
    } finally {
      savingAIRef.current = false;
      setIsSavingAI(false);
    }
  };

  const handleProcessInput = async (text: string): Promise<boolean> => {
    setPendingAI(null);

    const result = parseTransaction(text);
    console.log("[FinVoice] Résultat du parseur :", result);

    if (result.status === "clarification") {
      setNotice(result.question);
      return false;
    }

    if (result.status === "invalid") {
      setNotice(result.reason);
      return false;
    }

    console.log("[FinVoice] Catégorie détectée :", result.transaction.category);

    if (result.transaction.category !== "Autres") {
      console.log("[FinVoice] Enregistrement direct via le parseur.");
      return saveTransaction(result.transaction);
    }

    console.log("[FinVoice] Déclenchement du modèle IA local.");
    setIsClassifyingAI(true);
    setNotice("Analyse de la catégorie par le modèle IA local...");

    try {
      const classification = await classifyLocalAI(text);
      console.log("[FinVoice] Résultat du modèle local :", classification);
      const label = classification.label.toLowerCase();

      const categoryMap: Record<string, string> = {
        "une recette provenant d'une vente": "Ventes",
        "un achat de stock ou de marchandises": "Achats",
        "une dépense de transport ou de livraison": "Transport",
        "un paiement de salaire à un employé": "Personnel",
        "une dépense de loyer du local commercial": "Loyer",
        "une facture d'eau ou d'électricité": "Factures",
        "un retrait personnel du commerçant": "Retraits",
        "une autre opération financière": "Autres",
      };

      const proposedCategory = categoryMap[label] ?? "Autres";


      setPendingAI({
        transaction: result.transaction,
        proposedCategory,
        score: classification.score,
        modelAvailable: true,
      });

      setNotice("Le modèle local a terminé son analyse. Vérifiez sa proposition.");
      return true;
    } catch (error) {
      console.error("[FinVoice] Erreur de classification locale :", error);

      setPendingAI({
        transaction: result.transaction,
        proposedCategory: "Autres",
        score: 0,
        modelAvailable: false,
      });

      setNotice("Le modèle IA local est indisponible. Vous pouvez enregistrer la transaction sans classification.");
      return true;
    } finally {
      setIsClassifyingAI(false);
    }
  };

  const confirmAICategory = async () => {
    if (!pendingAI) return;

    await saveTransaction({
      ...pendingAI.transaction,
      category: pendingAI.proposedCategory,
    });
  };

  const keepOtherCategory = async () => {
    if (!pendingAI) return;

    await saveTransaction({
      ...pendingAI.transaction,
      category: "Autres",
    });
  };

  const navItems = [
    {
      label: "Vue d'ensemble",
      icon: LayoutDashboard,
      href: "#overview",
    },
    {
      label: "Transactions",
      icon: ReceiptText,
      href: "#transactions",
    },
    {
      label: "Analyses",
      icon: ChartNoAxesCombined,
      href: "#analytics",
    },
    {
      label: "Assistant IA",
      icon: Sparkles,
      href: "#assistant",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f7f9fc] text-slate-900">
      <div className="flex min-h-screen">
        {mobileMenuOpen && (
          <button
            aria-label="Fermer le menu"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 bg-slate-950/30 lg:hidden"
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-20 items-center gap-3 border-b border-slate-100 px-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Wallet size={22} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight">
                FinVoice
              </h1>
              <p className="text-xs text-slate-400">
                Finance intelligente
              </p>
            </div>
          </div>

          <div className="px-4 py-7">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Espace de travail
            </p>

            <nav className="space-y-1">
              {navItems.map((item, index) => {
                const Icon = item.icon;

                return (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                      index === 0
                        ? "bg-emerald-50 text-emerald-700"
                        : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <Icon size={19} />
                    {item.label}

                    {index === 0 && (
                      <span className="ml-auto h-2 w-2 rounded-full bg-emerald-500" />
                    )}
                  </a>
                );
              })}
            </nav>
          </div>

          <div className="mt-auto p-4">
            <div className="rounded-2xl bg-emerald-50 p-4">
              <div className="mb-2 flex items-center gap-2 text-emerald-700">
                <Sparkles size={17} />
                <span className="text-sm font-semibold">
                  FinVoice AI
                </span>
              </div>

              <p className="text-xs leading-5 text-slate-600">
                Votre assistant financier pour mieux comprendre votre activité.
              </p>

              <a
                href="#assistant"
                className="mt-3 flex items-center text-xs font-semibold text-emerald-700"
              >
                Découvrir <ChevronRight size={14} />
              </a>
            </div>

            <button className="mt-5 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-500 hover:bg-slate-50">
              <Settings size={19} />
              Paramètres
            </button>

            <div className="mt-4 border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-700">
                FinVoice
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Prototype · Version 0.1
              </p>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur-md sm:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
                aria-label="Ouvrir le menu"
              >
                <Menu size={21} />
              </button>

              <div>
                <p className="text-sm font-semibold">Bonjour !</p>
                <p className="text-xs text-slate-400">
                  Voici la situation de votre activité.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div
                className={`hidden items-center gap-2 rounded-full px-3 py-2 text-xs font-medium sm:flex ${
                  isOnline
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {isOnline ? <Wifi size={14} /> : <WifiOff size={14} />}
                {isOnline ? "En ligne" : "Hors ligne"}
              </div>

              <button
                aria-label="Notifications"
                className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"
              >
                <Bell size={19} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-emerald-500" />
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-7xl space-y-7 p-5 sm:p-8">
            <section
              id="overview"
              className="flex flex-wrap items-end justify-between gap-4"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                  Tableau de bord
                </p>

                <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                  Vue d&apos;ensemble
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Suivez les performances de votre commerce.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500">
                <span className="font-medium text-slate-700">
                  Novembre 2026
                </span>
              </div>
            </section>

            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
              <strong>Mode démonstration :</strong> les transactions initiales sont
              fictives. Les nouvelles saisies sont conservées sur cet appareil.
              Le parseur traite les opérations reconnues et le modèle IA local propose une catégorie pour les opérations non reconnues.
            </div>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Revenus totaux"
                amount={totals.income}
                icon={<ArrowDownLeft size={19} />}
                color="emerald"
                subtitle="Total des ventes"
              />

              <StatCard
                title="Dépenses totales"
                amount={totals.expenses}
                icon={<ArrowUpRight size={19} />}
                color="rose"
                subtitle="Total des sorties"
              />

              <StatCard
                title="Bénéfice net"
                amount={totals.profit}
                icon={<Wallet size={19} />}
                color="blue"
                subtitle="Revenus - dépenses"
              />

              <StatCard
                title="Transactions"
                amount={totals.count}
                icon={<ReceiptText size={19} />}
                color="violet"
                subtitle="Opérations enregistrées"
                isCount
              />
            </section>

            <section id="assistant" className="space-y-3">
              <div>
                <h3 className="text-lg font-bold">
                  Assistant financier
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Enregistrez une vente ou une dépense en langage naturel.
                </p>
              </div>

              <TransactionInput
                onProcessInput={handleProcessInput}
                isProcessing={isClassifyingAI}
              />

              {notice && (
                <p role="status" className="text-sm text-slate-600">
                  {notice}
                </p>
              )}

              {pendingAI && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="font-semibold text-slate-900">
                    Vérification de la catégorie
                  </p>

                  <p className="mt-2 text-sm text-slate-700">
                    Transaction : {pendingAI.transaction.description}
                  </p>

                  <p className="mt-1 text-sm text-slate-700">
                    Catégorie proposée : <strong>{pendingAI.proposedCategory}</strong>
                  </p>

                  {pendingAI.modelAvailable && (
                    <p className="mt-1 text-xs text-slate-500">
                      Score indicatif du modèle : {Math.round(pendingAI.score * 100)} %.
                      Ce score n&apos;est pas une probabilité calibrée.
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    {pendingAI.modelAvailable && pendingAI.proposedCategory !== "Autres" && (
                      <button
                        type="button"
                        onClick={confirmAICategory}
                        disabled={isSavingAI}
                        className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                      >
                        {isSavingAI ? "Enregistrement..." : "Confirmer la catégorie"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={keepOtherCategory}
                      disabled={isSavingAI}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {isSavingAI ? "Enregistrement..." : "Enregistrer comme Autres"}
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section
              id="analytics"
              className="grid gap-5 xl:grid-cols-3"
            >
              <div className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold">
                      Activité financière
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Aperçu illustratif des performances
                    </p>
                  </div>

                  <ChartNoAxesCombined
                    className="text-emerald-600"
                    size={21}
                  />
                </div>

                <div className="mt-8 flex h-44 items-end justify-between gap-3">
                  {[42, 65, 48, 82, 58, 92, 70].map(
                    (height, index) => (
                      <div
                        key={index}
                        className="flex h-full flex-1 flex-col justify-end gap-2"
                      >
                        <div className="flex h-full items-end justify-center">
                          <div
                            className="w-full max-w-12 rounded-t-lg bg-emerald-500/80"
                            style={{ height: `${height}%` }}
                          />
                        </div>

                        <span className="text-center text-[10px] text-slate-400">
                          {["L", "M", "M", "J", "V", "S", "D"][index]}
                        </span>
                      </div>
                    )
                  )}
                </div>

                <p className="mt-4 text-[11px] text-slate-400">
                  Graphique fictif : les données réelles seront intégrées dans
                  une prochaine version.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="font-bold">Conseil FinVoice</h3>

                <div className="mt-5 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Sparkles size={22} />
                </div>

                <p className="mt-4 text-sm font-semibold">
                  Gardez un œil sur vos dépenses.
                </p>

                <p className="mt-2 text-xs leading-6 text-slate-500">
                  Suivez régulièrement vos achats, transports et autres charges
                  pour mieux comprendre votre bénéfice.
                </p>

                <p className="mt-4 text-[10px] text-slate-400">
                  Conseil général de démonstration, non généré par une IA.
                </p>
              </div>
            </section>

            <section
              id="transactions"
              className="rounded-2xl border border-slate-200 bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                <div>
                  <h3 className="font-bold">
                    Transactions récentes
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Vos dernières opérations enregistrées
                  </p>
                </div>

                <span className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-500">
                  {transactions.length} opérations
                </span>
              </div>

              {recentTransactions.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-400">
                  Aucune transaction enregistrée.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentTransactions.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="flex items-center justify-between gap-3 px-5 py-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            transaction.type === "income"
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-rose-50 text-rose-600"
                          }`}
                        >
                          {transaction.type === "income" ? (
                            <ArrowDownLeft size={19} />
                          ) : (
                            <ArrowUpRight size={19} />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {transaction.description}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {transaction.category} ·{" "}
                            {new Date(transaction.date).toLocaleDateString(
                              "fr-FR"
                            )}
                          </p>
                        </div>
                      </div>

                      <p
                        className={`shrink-0 text-sm font-bold ${
                          transaction.type === "income"
                            ? "text-emerald-600"
                            : "text-rose-600"
                        }`}
                      >
                        {transaction.type === "income" ? "+" : "−"}
                        {formatMoney(transaction.amount)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <footer className="pb-5 text-center text-xs text-slate-400">
              FinVoice · Assistant financier intelligent · Prototype 0.1
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}

function StatCard({
  title,
  amount,
  icon,
  color,
  subtitle,
  isCount = false,
}: {
  title: string;
  amount: number;
  icon: React.ReactNode;
  color: "emerald" | "rose" | "blue" | "violet";
  subtitle: string;
  isCount?: boolean;
}) {
  const colors = {
    emerald: "bg-emerald-50 text-emerald-600",
    rose: "bg-rose-50 text-rose-600",
    blue: "bg-blue-50 text-blue-600",
    violet: "bg-violet-50 text-violet-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-500">
          {title}
        </p>

        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${colors[color]}`}
        >
          {icon}
        </div>
      </div>

      <p className="mt-4 text-xl font-bold tracking-tight sm:text-2xl">
        {isCount ? amount : formatMoney(amount)}
      </p>

      <p className="mt-2 text-[11px] text-slate-400">
        {subtitle}
      </p>
    </div>
  );
}
