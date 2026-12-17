"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";

interface SsoLoginFormProps {
  providerName: string;
  ssoConfigured: boolean;
  oidcIssuer?: string;
}

export function SsoLoginForm({
  providerName,
  ssoConfigured,
  oidcIssuer,
}: SsoLoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSsoRedirect() {
    if (ssoConfigured && oidcIssuer) {
      window.location.href = oidcIssuer;
      return;
    }
    setStatusMessage(
      `Konfigurasi ${providerName} (SSO_OIDC_ISSUER & SSO_OIDC_CLIENT_ID) belum diisi di berkas .env.local. Hubungi Diskominfo SP HST untuk mengaktifkan autentikasi OIDC.`,
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim() || !password) return;
    setStatusMessage(
      "Permintaan masuk telah divalidasi secara lokal. Sambungkan endpoint autentikasi pegawai / OIDC di .env.local untuk mengaktifkan sesi produksi.",
    );
  }

  return (
    <div className="space-y-6">
      {/* Aksi Utama: SSO OIDC Pemkab HST */}
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--mid)]">
              Autentikasi Terpadu
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em]">
              Masuk dengan {providerName}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--mid)]">
            <i
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: ssoConfigured ? "#2e9e5b" : "#F5B800",
              }}
              aria-hidden="true"
            />
            {ssoConfigured ? "Terkonfigurasi" : "Siap Integrasi"}
          </span>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-[var(--mid)]">
          Gunakan akun Single Sign-On ASN / Pegawai Pemerintah Kabupaten Hulu
          Sungai Tengah untuk mengakses pembaruan data capaian OPD.
        </p>

        <button
          type="button"
          onClick={handleSsoRedirect}
          className="hst-btn mt-5 w-full"
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Lanjutkan dengan {providerName}</span>
        </button>
      </div>

      {/* Pemisah */}
      <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--mid)]">
        <span className="h-px flex-1 bg-[var(--line)]" />
        <span>atau kredensial pegawai</span>
        <span className="h-px flex-1 bg-[var(--line)]" />
      </div>

      {/* Form Kredensial Pegawai (mengikuti Modern Web Guidance untuk autofill & aksesibilitas) */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6"
      >
        <div className="space-y-1.5">
          <label
            htmlFor="sso-email"
            className="block font-mono text-xs uppercase tracking-[0.06em] text-[var(--mid)]"
          >
            Email Dinas Pegawai
          </label>
          <input
            id="sso-email"
            name="email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            autoCapitalize="none"
            enterKeyHint="next"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama.pegawai@hulusungaitengahkab.go.id"
            className="h-12 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-4 text-sm text-[var(--ink)] placeholder:text-[var(--mid)]/70 focus:border-[var(--ink)] focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="current-password"
              className="block font-mono text-xs uppercase tracking-[0.06em] text-[var(--mid)]"
            >
              Kata Sandi
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-pressed={showPassword}
              className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--mid)] transition-colors hover:text-[var(--ink)]"
            >
              {showPassword ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sembunyikan</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tampilkan</span>
                </>
              )}
            </button>
          </div>
          <input
            id="current-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            enterKeyHint="done"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan kata sandi SSO"
            className="h-12 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-4 text-sm text-[var(--ink)] placeholder:text-[var(--mid)]/70 focus:border-[var(--ink)] focus:outline-none"
          />
        </div>

        <button type="submit" className="hst-btn ghost mt-2 w-full">
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          <span>Masuk ke Command Center</span>
        </button>
      </form>

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] px-4 py-3 text-sm leading-relaxed text-[var(--ink)]"
        >
          {statusMessage}
        </div>
      )}
    </div>
  );
}
