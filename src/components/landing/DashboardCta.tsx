import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/config/site";

export function DashboardCta() {
  return (
    <section className="hst-sec alt" id="dashboard" aria-labelledby="dash-h">
      <div className="hst-wrap">
        <p className="hst-eyebrow">Dashboard</p>
        <h2 className="hst-h2" id="dash-h">
          Lihat data selengkapnya
        </h2>
        <p className="hst-lead">
          Dashboard memuat data program secara rinci, pengelompokan sektor,
          indikator per OPD, serta kesiapan sinkronisasi data. Pegawai masuk
          lewat SSO.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={siteConfig.links.dashboard} className="hst-btn">
            <span>Buka Dashboard</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <Link href={siteConfig.links.sso} className="hst-btn ghost">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Login SSO pegawai</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
