import { Suspense } from "react";
import type { Metadata } from "next";
import { PRIORITY_PROGRAMS } from "@/data/programs";
import { AppHeader } from "@/components/AppHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const metadata: Metadata = {
  title: "Dashboard Program Prioritas",
  description:
    "Dashboard Command Center Kabupaten Hulu Sungai Tengah: pantau 7 program kerja prioritas berbasis tab (?tab=tab1–tab7), sebaran 11 kecamatan, dan capaian OPD.",
};

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-hidden="true">
      <div className="h-24 rounded-2xl bg-[var(--surface)]" />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-7">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-[var(--surface)]" />
        ))}
      </div>
      <div className="h-72 rounded-3xl bg-[var(--surface)]" />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--ink)]">
      <a className="skip" href="#dashboard-main">
        Lewati ke konten dashboard
      </a>
      <AppHeader />

      <main id="dashboard-main" className="flex-1 py-8 sm:py-12">
        <div className="hst-wrap">
          <Suspense fallback={<DashboardSkeleton />}>
            <DashboardClient programs={PRIORITY_PROGRAMS} />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
