import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { IBM_Plex_Mono, Inter_Tight } from "next/font/google";
import { siteConfig } from "@/config/site";
import "./globals.css";

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter-tight",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.managingAgency }],
  keywords: [
    "Command Center",
    "Kabupaten Hulu Sungai Tengah",
    "HST",
    "Program Kerja Prioritas",
    "Diskominfo HST",
    "Dashboard Pemerintah Daerah",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark light",
};

/**
 * Inline FOUC-prevention script:
 * Memasang tema tersimpan sebelum halaman pertama kali digambar,
 * sekaligus menyinkronkan <meta name="color-scheme"> agar UI native browser ikut menyesuaikan.
 */
const themeInitScript = `
(function(){
  try {
    var t = localStorage.getItem('hst-theme');
    var theme = (t === 'light' || t === 'dark') ? t : 'dark';
    document.documentElement.dataset.theme = theme;
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', theme);
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      data-theme="dark"
      className={`${interTight.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="dark light" />
      </head>
      <body suppressHydrationWarning>
        <Script id="hst-theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
        {children}
      </body>
    </html>
  );
}
