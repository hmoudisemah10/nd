import type { Metadata } from "next";
import {
  Baloo_2,
  Bangers,
  Barlow,
  Barlow_Condensed,
  Exo_2,
  IBM_Plex_Mono,
  Inter,
  JetBrains_Mono,
  Kalam,
  Lato,
  Lora,
  Manrope,
  Montserrat,
  Nunito,
  Open_Sans,
  Orbitron,
  Outfit,
  Pixelify_Sans,
  Poppins,
  Press_Start_2P,
  Quicksand,
  Rajdhani,
  Roboto,
  Source_Sans_3,
  Space_Grotesk,
  VT323,
  Varela_Round,
} from "next/font/google";
import "./globals.css";

const inter = Inter({
  weight: ["300", "400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const pressStart2P = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-press-start",
  display: "swap",
});

const lato = Lato({
  weight: ["300", "400", "700"],
  subsets: ["latin"],
  variable: "--font-lato",
  display: "swap",
});

const varelaRound = Varela_Round({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-varela-round",
  display: "swap",
});

const pixelifySans = Pixelify_Sans({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-pixelify-sans",
  display: "swap",
});

const lora = Lora({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
});

const kalam = Kalam({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-kalam",
  display: "swap",
});

const quicksand = Quicksand({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-quicksand",
  display: "swap",
});

const openSans = Open_Sans({
  weight: ["300", "400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-open-sans",
  display: "swap",
});

const roboto = Roboto({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-roboto",
  display: "swap",
});

const rajdhani = Rajdhani({
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-rajdhani",
  display: "swap",
});

const montserrat = Montserrat({
  weight: ["400", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-montserrat",
  display: "swap",
});

const bangers = Bangers({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bangers",
  display: "swap",
});

const nunito = Nunito({
  weight: ["400", "700", "800"],
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
});

const sourceSans3 = Source_Sans_3({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-source-sans-3",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const poppins = Poppins({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-poppins",
  display: "swap",
});

const exo2 = Exo_2({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-exo-2",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  weight: ["500", "700"],
  subsets: ["latin"],
  variable: "--font-barlow-condensed",
  display: "swap",
});

const barlow = Barlow({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-barlow",
  display: "swap",
});

const outfit = Outfit({
  weight: ["300", "400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const manrope = Manrope({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const orbitron = Orbitron({
  weight: ["500", "700", "900"],
  subsets: ["latin"],
  variable: "--font-orbitron",
  display: "swap",
});

const vt323 = VT323({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-vt323",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-ibm-mono",
  display: "swap",
});

const baloo2 = Baloo_2({
  subsets: ["latin"],
  variable: "--font-baloo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nuit de l'Info — Innovations 2006–2026 & Casse-Site",
  description:
    "Explorez vingt ans d'innovations technologiques et sociétales (2006–2026) et relevez le défi Casse-Site : 2006 → 2027.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const fontVars = [
    inter.variable,
    pressStart2P.variable,
    lato.variable,
    varelaRound.variable,
    pixelifySans.variable,
    lora.variable,
    kalam.variable,
    quicksand.variable,
    openSans.variable,
    roboto.variable,
    rajdhani.variable,
    montserrat.variable,
    bangers.variable,
    nunito.variable,
    sourceSans3.variable,
    spaceGrotesk.variable,
    poppins.variable,
    exo2.variable,
    jetbrainsMono.variable,
    barlowCondensed.variable,
    barlow.variable,
    outfit.variable,
    manrope.variable,
    orbitron.variable,
    vt323.variable,
    ibmPlexMono.variable,
    baloo2.variable,
  ].join(" ");

  return (
    <html lang="fr" className={fontVars}>
      <body className="antialiased bg-slate-950 text-slate-100 selection:bg-indigo-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
