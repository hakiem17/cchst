import { siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--bg)] py-8 pb-10 text-sm leading-relaxed text-[var(--mid)]">
      <div className="hst-wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <p>
          Dikelola {siteConfig.managingAgency} · © {siteConfig.copyrightYear}
        </p>
        <p className="inline-flex items-center gap-2">
          <i className="hst-live-dot" aria-hidden="true" />
          <span>Sistem aktif</span>
        </p>
      </div>
    </footer>
  );
}
