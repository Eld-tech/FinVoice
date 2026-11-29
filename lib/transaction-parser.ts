import type { Transaction } from "./database";

export type ParseResult =
  | { status: "success"; transaction: Transaction }
  | {
      status: "clarification";
      question: string;
      originalText: string;
    }
  | { status: "invalid"; reason: string };

function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function getCategory(
  description: string,
  type: "income" | "expense"
): string {
  const text = normalizeText(description);

  if (type === "income") return "Ventes";

  if (
    /\bretrait\b|\bretire\b|prelevement personnel|besoins personnels/.test(text)
  ) {
    return "Retraits";
  }

  if (/transport|taxi|carburant|essence|livraison/.test(text)) {
    return "Transport";
  }

  if (/achat|achete|achetee|acheter|approvisionnement|stock|marchandise/.test(text)) {
    return "Achats";
  }

  if (/loyer|location du local/.test(text)) {
    return "Loyer";
  }

  if (/salaire|employe|personnel|ouvrier/.test(text)) {
    return "Personnel";
  }

  if (/eau|electricite|courant|facture|coupure/.test(text)) {
    return "Factures";
  }

  return "Autres";
}

export function parseTransaction(text: string): ParseResult {
  const description = text.trim();

  if (!description) {
    return {
      status: "invalid",
      reason: "Saisis une opération avant de continuer.",
    };
  }

  const normalized = normalizeText(description);

  const amountRegex =
    /(\d[\d\s]*(?:[.,]\d{1,2})?)\s*(?:FCFA|F\s*CFA|CFA|F)\b/gi;

  const amounts = [...description.matchAll(amountRegex)];

  if (amounts.length === 0) {
    return {
      status: "invalid",
      reason: "Aucun montant en FCFA n'a été détecté.",
    };
  }

  if (amounts.length > 1) {
    return {
      status: "invalid",
      reason:
        "Plusieurs montants ont été détectés. Saisis chaque opération séparément.",
    };
  }

  const amountText = amounts[0][1];

  const amount = Number(
    amountText.replace(/\s/g, "").replace(",", ".")
  );

  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      status: "invalid",
      reason: "Le montant indiqué n'est pas valide.",
    };
  }

  const isIncome =
    /\b(vendu|vendue|vendre|vente|vends|vend|encaisse|encaissee|recu|recette)\b/.test(
      normalized
    );

  const isExpense =
    /\b(achete|achetee|acheter|achat|approvisionnement|paye|payee|payer|depense|depensee|depenser|regle|reglee|commande|commandee|retire|retrait)\b/.test(
      normalized
    );

  if (isIncome === isExpense) {
    return {
      status: "invalid",
      reason:
        "Précise clairement s'il s'agit d'une vente ou d'une dépense.",
    };
  }

  const type = isIncome ? "income" : "expense";

  const quantityMatch = description.match(
    /\b(\d+)\s+(?:sacs?|bidons?|cartons?|bouteilles?|boites?|unités?|pieces?|kilos?|kg|litres?|l)\b/i
  );

  const quantity = quantityMatch ? Number(quantityMatch[1]) : 0;

  const hasExplicitUnitPrice =
    /\b(chacun|chacune|par unite|par piece|l['’]unite)\b/i.test(
      normalized
    );

  const hasExplicitTotalPrice =
    /\b(au total|en tout|pour un total de|montant total)\b/i.test(
      normalized
    );

  const hasPriceIntroducedByA =
    quantity > 0 && /\ba\s+\d/.test(normalized);

  if (
    hasPriceIntroducedByA &&
    !hasExplicitUnitPrice &&
    !hasExplicitTotalPrice
  ) {
    return {
      status: "clarification",
      originalText: description,
      question:
        "Les " +
        quantity +
        " articles coûtent-ils " +
        amount.toLocaleString("fr-FR") +
        " FCFA au total, ou est-ce le prix d'un seul article ? Ajoute « au total » ou « chacun » à ta saisie.",
    };
  }

  const finalAmount =
    hasExplicitUnitPrice && quantity > 0
      ? amount * quantity
      : amount;

  const transaction: Transaction = {
    id: crypto.randomUUID(),
    description,
    amount: finalAmount,
    type,
    category: getCategory(description, type),
    date: new Date().toISOString(),
  };

  return {
    status: "success",
    transaction,
  };
}
