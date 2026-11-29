
"use client";

import type React from "react";
import Image from "next/image";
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
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="flex min-h-screen">
        {mobileMenuOpen && (
          <button
            aria-label="Fermer le menu"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 bg-slate-950/30 lg:hidden"
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-800 bg-[#101c36] transition-transform duration-300 lg:static lg:translate-x-0 ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-24 items-center gap-3 border-b border-white/10 px-6">
            <Image
              src="/icon.png"
              alt="Logo FinVoice"
              width={46}
              height={46}
              priority
              className="rounded-2xl shadow-lg shadow-emerald-950/30"
            />

            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                FinVoice<span className="text-emerald-400">.</span>
              </h1>
              <p className="mt-0.5 text-[11px] font-medium tracking-wide text-slate-400">
                FINANCE INTELLIGENTE
              </p>
            </div>
          </div>

          <div className="px-4 py-7">
            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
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
                        ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-400/20"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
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
            <div className="rounded-2xl border border-emerald-400/15 bg-gradient-to-br from-emerald-500/15 to-cyan-500/5 p-4">
              <div className="mb-2 flex items-center gap-2 text-emerald-300">
                <Sparkles size={17} />
                <span className="text-sm font-semibold">
                  FinVoice AI
                </span>
              </div>

              <p className="text-xs leading-5 text-slate-300">
                Votre assistant financier pour mieux comprendre votre activité.
              </p>

              <a
                href="#assistant"
                className="mt-3 flex items-center text-xs font-semibold text-emerald-300 transition hover:text-emerald-200"
              >
                Découvrir <ChevronRight size={14} />
              </a>
            </div>

            <button className="mt-5 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white">
              <Settings size={19} />
              Paramètres
            </button>

            <div className="mt-4 border-t border-white/10 pt-4">
              <p className="text-xs font-semibold text-slate-200">
                FinVoice
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Prototype · Version 0.1
              </p>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200/80 bg-white/85 px-5 shadow-sm shadow-slate-900/[0.02] backdrop-blur-xl sm:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
                aria-label="Ouvrir le menu"
              >
                <Menu size={21} />
              </button>

              <div>
                <p className="text-sm font-bold tracking-tight text-slate-800">Bonjour !</p>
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

          <div className="dashboard-grid mx-auto max-w-[1500px] space-y-8 p-5 sm:p-8 lg:p-10">
            <section
              id="overview"
              className="flex flex-wrap items-end justify-between gap-4"
            >
              <div>
                <p className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">
                  Tableau de bord
                </p>

                <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#101c36] sm:text-4xl">
                  Vue d&apos;ensemble
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Suivez les performances de votre commerce.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-white/90 px-4 py-2.5 text-xs shadow-sm text-slate-500">
                <span className="font-medium text-slate-700">
                  Novembre 2026
                </span>
              </div>
            </section>

            <div className="rounded-2xl border border-amber-200/70 bg-amber-50/90 px-5 py-4 text-xs leading-6 text-amber-900 shadow-sm">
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
                <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm">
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
              <div className="surface-card rounded-3xl p-6 xl:col-span-2">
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

                <div className="dashboard-grid mt-8 flex h-48 items-end justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 px-4 pt-4">
                  {[42, 65, 48, 82, 58, 92, 70].map(
                    (height, index) => (
                      <div
                        key={index}
                        className="flex h-full flex-1 flex-col justify-end gap-2"
                      >
                        <div className="flex h-full items-end justify-center">
                          <div
                            className="w-full max-w-12 rounded-t-xl bg-gradient-to-t from-emerald-600 to-teal-400 shadow-sm shadow-emerald-500/20 transition-all duration-300 hover:brightness-110"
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

              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101c36] via-[#172b4d] to-emerald-950 p-6 text-white shadow-xl shadow-slate-900/10">
                <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-400/10 blur-2xl" />
                <div className="relative">
                <div className="flex items-center gap-2">
                  <Sparkles size={17} className="text-emerald-300" />
                  <h3 className="font-bold">Conseil FinVoice</h3>
                </div>

                <div className="mt-6 flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-300/20 bg-emerald-400/10 text-emerald-300">
                  <Sparkles size={22} />
                </div>

                <p className="mt-4 text-sm font-bold text-white">
                  Gardez un œil sur vos dépenses.
                </p>

                <p className="mt-2 text-xs leading-6 text-slate-300">
                  Suivez régulièrement vos achats, transports et autres charges
                  pour mieux comprendre votre bénéfice.
                </p>

                <p className="mt-4 border-t border-white/10 pt-3 text-[10px] leading-5 text-slate-400">
                  Conseil général de démonstration, non généré par une IA.
                </p>
                </div>
              </div>
            </section>

            <section
              id="transactions"
              className="surface-card overflow-hidden rounded-3xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-white/70 p-5 sm:px-6">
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
                      className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-slate-50/80 sm:px-6"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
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
                          <p className="truncate text-sm font-bold text-slate-800">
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
                        className={`shrink-0 text-sm font-extrabold tracking-tight ${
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
    <div className="surface-card group relative overflow-hidden rounded-3xl p-5 sm:p-6">
      <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-slate-100/70 transition-transform duration-500 group-hover:scale-125" />

      <div className="relative flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
          {title}
        </p>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-2xl ${colors[color]} transition-transform duration-300 group-hover:scale-110`}
        >
          {icon}
        </div>
      </div>

      <p className="relative mt-6 break-words text-2xl font-extrabold tracking-tight text-[#101c36] sm:text-[28px]">
        {isCount ? amount : formatMoney(amount)}
      </p>

      <div className="relative mt-3 flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        <p className="text-[11px] font-medium text-slate-400">
          {subtitle}
        </p>
      </div>
    </div>
  );
}
