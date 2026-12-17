"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/config/site";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LiveWitaClock } from "@/components/LiveWitaClock";

const NAV_ITEMS = [
  { href: "/", label: "Beranda 3D" },
  { href: "/dashboard?tab=tab1", matchPrefix: "/dashboard", label: "Dashboard" },
];

export function AppHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur-md">
      <div className="hst-wrap flex h-[72px] items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          <BrandMark href="/" hideTextOnMobile />
          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 sm:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = item.matchPrefix
                ? pathname.startsWith(item.matchPrefix)
                : pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.06em] transition-colors ${
                    active
                      ? "bg-[var(--surface-elevated)] text-[var(--ink)]"
                      : "text-[var(--mid)] hover:text-[var(--ink)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <LiveWitaClock />
          {pathname !== "/login" && (
            <Link href={siteConfig.links.sso} className="hst-pill">
              <i className="hst-pill-dot" aria-hidden="true" />
              <span>LOGIN SSO</span>
            </Link>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
