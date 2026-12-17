import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { siteConfig } from "@/config/site";
import { AppHeader } from "@/components/AppHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SsoLoginForm } from "@/components/auth/SsoLoginForm";

export const metadata: Metadata = {
  title: "Login SSO Pegawai",
  description:
    "Gerbang autentikasi Single Sign-On Pegawai Pemerintah Kabupaten Hulu Sungai Tengah untuk Command Center.",
};

export default function LoginPage() {
  const oidcIssuer = process.env.SSO_OIDC_ISSUER || undefined;
  const ssoConfigured = Boolean(
    process.env.SSO_OIDC_ISSUER && process.env.SSO_OIDC_CLIENT_ID,
  );

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--ink)]">
      <a className="skip" href="#login-main">
        Lewati ke formulir login
      </a>
      <AppHeader />

      <main
        id="login-main"
        className="flex flex-1 items-center justify-center py-12 sm:py-16"
      >
        <div className="hst-wrap w-full max-w-xl">
          <div className="mb-8 space-y-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.06em] text-[var(--mid)] transition-colors hover:text-[var(--ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kembali ke Command Center</span>
            </Link>
            <p className="hst-eyebrow pt-2">Gerbang Pegawai · Pemkab HST</p>
            <h1 className="text-3xl font-medium tracking-[-0.03em] sm:text-4xl">
              Login SSO Pegawai
            </h1>
            <p className="text-base leading-relaxed text-[var(--mid)]">
              Akses khusus pegawai dan operator OPD Kabupaten Hulu Sungai Tengah
              untuk pembaruan data program prioritas.
            </p>
          </div>

          <SsoLoginForm
            providerName={siteConfig.links.ssoProviderName}
            ssoConfigured={ssoConfigured}
            oidcIssuer={oidcIssuer}
          />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
