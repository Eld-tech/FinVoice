
import { openDB, type DBSchema, type IDBPDatabase } from "idb";

export type Transaction = {
  id: string;
  description: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  date: string;
};

interface FinVoiceDB extends DBSchema {
  transactions: {
    key: string;
    value: Transaction;
  };
}

const DB_NAME = "finvoice-database";
const DB_VERSION = 1;
const STORE_NAME = "transactions";
const LEGACY_STORAGE_KEY = "finvoice-transactions";

export const initialTransactions: Transaction[] = [
  {
    id: "demo-1",
    description: "Vente de sacs de riz",
    amount: 45000,
    type: "income",
    category: "Ventes",
    date: "2026-11-25T09:30:00",
  },
  {
    id: "demo-2",
    description: "Transport du marché",
    amount: 2500,
    type: "expense",
    category: "Transport",
    date: "2026-11-25T08:15:00",
  },
  {
    id: "demo-3",
    description: "Vente de bidons d'huile",
    amount: 65000,
    type: "income",
    category: "Ventes",
    date: "2026-11-24T15:20:00",
  },
  {
    id: "demo-4",
    description: "Approvisionnement marchandises",
    amount: 18000,
    type: "expense",
    category: "Achats",
    date: "2026-11-24T10:00:00",
  },
  {
    id: "demo-5",
    description: "Vente de savon",
    amount: 35000,
    type: "income",
    category: "Ventes",
    date: "2026-11-23T11:45:00",
  },
];

let databasePromise: Promise<IDBPDatabase<FinVoiceDB>> | null = null;
let initializationPromise: Promise<void> | null = null;

let transactionSnapshot: Transaction[] = initialTransactions;

const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

function isValidTransaction(value: unknown): value is Transaction {
  if (!value || typeof value !== "object") return false;

  const item = value as Record<string, unknown>;

  return (
    typeof item.id === "string" &&
    typeof item.description === "string" &&
    typeof item.amount === "number" &&
    Number.isFinite(item.amount) &&
    (item.type === "income" || item.type === "expense") &&
    typeof item.category === "string" &&
    typeof item.date === "string"
  );
}

function openDatabase() {
  if (!databasePromise) {
    databasePromise = openDB<FinVoiceDB>(DB_NAME, DB_VERSION, {
      upgrade(database) {
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME, {
            keyPath: "id",
          });
        }
      },
    }).catch((error) => {
      databasePromise = null;
      throw error;
    });
  }

  return databasePromise;
}

export function getTransactionsSnapshot(): Transaction[] {
  return transactionSnapshot;
}

export function getTransactionsServerSnapshot(): Transaction[] {
  return initialTransactions;
}

export function subscribeTransactions(callback: () => void) {
  listeners.add(callback);

  return () => {
    listeners.delete(callback);
  };
}

export async function initializeDatabase(): Promise<void> {
  if (initializationPromise) {
    return initializationPromise;
  }

  initializationPromise = (async () => {
    const database = await openDatabase();

    const existingTransactions = await database.getAll(STORE_NAME);

    if (existingTransactions.length > 0) {
      transactionSnapshot = existingTransactions;
      notifyListeners();
      return;
    }

    let transactionsToImport: Transaction[] = initialTransactions;

    const legacyData = localStorage.getItem(LEGACY_STORAGE_KEY);

    if (legacyData !== null) {
      try {
        const parsed: unknown = JSON.parse(legacyData);

        if (
          Array.isArray(parsed) &&
          parsed.every(isValidTransaction)
        ) {
          transactionsToImport = parsed;
        } else {
          console.error("Anciennes transactions invalides.");
        }
      } catch {
        console.error("Impossible de lire les anciennes transactions.");
      }
    }

    const transaction = database.transaction(STORE_NAME, "readwrite");

    for (const item of transactionsToImport) {
      await transaction.store.put(item);
    }

    await transaction.done;

    transactionSnapshot = transactionsToImport;
    notifyListeners();
  })().catch((error) => {
    initializationPromise = null;
    throw error;
  });

  return initializationPromise;
}

export async function addTransaction(
  transaction: Transaction
): Promise<void> {
  await initializeDatabase();

  const database = await openDatabase();

  await database.put(STORE_NAME, transaction);

  transactionSnapshot = await database.getAll(STORE_NAME);

  notifyListeners();
}
