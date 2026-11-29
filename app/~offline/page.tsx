import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 text-center text-white">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/15 text-3xl">
        !
      </div>

      <h1 className="mb-3 text-2xl font-bold">Vous êtes hors ligne</h1>

      <p className="mb-6 max-w-md text-slate-300">
        FinVoice n&apos;arrive pas à charger cette page. Vérifiez votre connexion
        Internet. Vos transactions déjà enregistrées sur cet appareil restent
        accessibles lorsque l&apos;application est disponible.
      </p>

      <Link
        href="/"
        className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-500"
      >
        Retour à FinVoice
      </Link>
    </main>
  );
}
