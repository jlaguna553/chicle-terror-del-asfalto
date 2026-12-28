import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "@fontsource/titan-one";
import "./globals.css";
import { PwaRegister } from "@/components/PwaRegister";

function resolveSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL;
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "http://localhost:3007";
}

const siteUrl = resolveSiteUrl();
const title = "Chicle: Terror del Asfalto";
const description =
  "Juego arcade mobile-first e instalable como PWA: estira un chicle gigante, absorbe todo lo que quepa en tu cuerpo y sobrevive a tenis, espátulas y charcos de agua caliente.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: "%s · Chicle",
  },
  description,
  applicationName: title,
  manifest: "/manifest.json",
  keywords: [
    "Chicle",
    "Terror del Asfalto",
    "juego web",
    "PWA",
    "Next.js",
    "arcade",
    "mobile-first",
  ],
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Chicle",
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
    shortcut: [{ url: "/icons/icon-192.png", type: "image/png" }],
  },
  openGraph: {
    title,
    description,
    type: "website",
    locale: "es_MX",
    siteName: title,
    url: "/",
    images: [
      {
        url: "/screenshots/menu-mobile.png",
        width: 780,
        height: 1688,
        alt: "Menú de Chicle: Terror del Asfalto",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/screenshots/menu-mobile.png"],
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  themeColor: "#f2b44c",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-MX">
      <body className="font-body">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
