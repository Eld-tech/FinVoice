import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SerwistProvider } from "./serwist";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://finvoice-app.vercel.app"),
  applicationName: "FinVoice",
  title: "FinVoice - Assistant financier intelligent",
  description:
    "Gérez vos ventes, vos dépenses et votre activité commerciale grâce à l'intelligence artificielle.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "FinVoice",
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "FinVoice",
    title: "FinVoice - Assistant financier intelligent",
    description:
      "Gérez vos finances, vos ventes et vos dépenses simplement, même hors ligne.",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "FinVoice - Gérez, Analysez, Progressez",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "FinVoice - Assistant financier intelligent",
    description:
      "Gérez vos finances, vos ventes et vos dépenses simplement, même hors ligne.",
    images: ["/opengraph-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#020617",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SerwistProvider
          swUrl="/sw.js"
          disable={process.env.NODE_ENV === "development"}
        >
          {children}
        </SerwistProvider>
      </body>
    </html>
  );
}
