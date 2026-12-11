import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Polices choisies par Isaac (option A) : voir DECISIONS.md
const bangers = localFont({
  src: "./fonts/Bangers-Regular.ttf",
  variable: "--police-titre",
  display: "swap",
});

const greatVibes = localFont({
  src: "./fonts/GreatVibes-Regular.ttf",
  variable: "--police-accroche",
  display: "swap",
});

const pinyon = localFont({
  src: "./fonts/PinyonScript-Regular.ttf",
  variable: "--police-citation",
  display: "swap",
});

const cormorant = localFont({
  src: [
    { path: "./fonts/CormorantSC-Medium.ttf", weight: "500" },
    { path: "./fonts/CormorantSC-SemiBold.ttf", weight: "600" },
    { path: "./fonts/CormorantSC-Bold.ttf", weight: "700" },
  ],
  variable: "--police-etiquette",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AGRI VISION · Surveillez, analysez, cultivez mieux",
    template: "%s · AGRI VISION",
  },
  description:
    "Photographiez une plante, obtenez une analyse par IA et suivez l'évolution de vos parcelles.",
};

export const viewport: Viewport = {
  themeColor: "#0B6623",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${bangers.variable} ${greatVibes.variable} ${pinyon.variable} ${cormorant.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
