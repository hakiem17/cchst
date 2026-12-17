export const siteConfig = {
  name: "Command Center Kabupaten Hulu Sungai Tengah",
  shortName: "COMMAND CENTER",
  regionCode: "HST",
  regionFull: "Kabupaten Hulu Sungai Tengah",
  tagline: "Menyala untuk Hulu Sungai Tengah",
  description:
    "Command Center Kabupaten Hulu Sungai Tengah: pantau tujuh program kerja prioritas pemerintah daerah dalam satu halaman.",
  managingAgency:
    "Dinas Komunikasi, Informatika, Statistik dan Persandian Kabupaten Hulu Sungai Tengah",
  copyrightYear: 2026,
  sectors: ["PENDIDIKAN", "KESEHATAN", "INFRASTRUKTUR", "PERTANIAN"] as const,
  links: {
    /**
     * Tautan Dashboard utama.
     * Default mengarah ke rute bawaan "/dashboard?tab=tab1".
     * Dapat diarahkan ke URL eksternal melalui NEXT_PUBLIC_DASHBOARD_URL.
     */
    dashboard: process.env.NEXT_PUBLIC_DASHBOARD_URL || "/dashboard?tab=tab1",
    /**
     * Tautan SSO Pegawai.
     * Default mengarah ke halaman gerbang "/login".
     * Dapat diarahkan langsung ke Identity Provider melalui NEXT_PUBLIC_SSO_LOGIN_URL.
     */
    sso: process.env.NEXT_PUBLIC_SSO_LOGIN_URL || "/login",
    ssoProviderName:
      process.env.NEXT_PUBLIC_SSO_PROVIDER_NAME || "SSO Pemkab HST",
  },
  logo: {
    /**
     * GANTI: ganti berkas di public/brand/hst-emblem.svg atau ubah src ini
     * ke logo resmi Kabupaten Hulu Sungai Tengah (SVG/PNG).
     */
    src: "/brand/hst-emblem.svg",
    alt: "Logo Kabupaten Hulu Sungai Tengah",
  },
} as const;
