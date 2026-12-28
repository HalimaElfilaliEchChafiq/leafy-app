import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { CartProvider } from "@/components/cart";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { loadPolicies } from "@/server/content";
import { env } from "@/server/env";
import "./globals.css";

/* Prices, stock and the guide can change at any time in the admin area. */
export const dynamic = "force-dynamic";

const DESCRIPTION =
  "Oils and custom blends from Fès, with an advisor that answers from our own guide and checks every recommendation.";

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(env().SITE_URL),
    title: { default: "LEAFY, cold-pressed oils from Fès", template: "%s | LEAFY" },
    description: DESCRIPTION,
    openGraph: { type: "website", siteName: "LEAFY", locale: "en_GB" },
  };
}
export const viewport: Viewport = {
  themeColor: "rgb(1, 46, 47)",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <link rel="preload" href="/fonts/bodoni.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link
          rel="preload"
          href="/fonts/lato-400.woff2"
          as="font"
          type="font/woff2"
          crossOrigin=""
        />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only z-50 bg-gold px-4 py-2 text-forest focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to the content
        </a>
        <CartProvider>
          <Header demo={env().STORE_MODE === "demo"} />
          <main id="main" className="flex flex-1 flex-col">
            {children}
          </main>
          <Footer instagram={loadPolicies().contact.instagram} />
        </CartProvider>
      </body>
    </html>
  );
}
