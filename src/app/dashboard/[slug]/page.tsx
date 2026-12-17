import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, Target } from "lucide-react";
import {
  PRIORITY_PROGRAMS,
  formatCapaian,
  getProgramBySlug,
} from "@/data/programs";
import { AppHeader } from "@/components/AppHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProgramProgress } from "@/components/ProgramProgress";
import { KesehatanCkgPanel } from "@/components/dashboard/KesehatanCkgPanel";
import { BspsRumahPanel } from "@/components/dashboard/BspsRumahPanel";

interface ProgramDetailPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return PRIORITY_PROGRAMS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: ProgramDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const program = getProgramBySlug(slug);
  if (!program) {
    return { title: "Program tidak ditemukan" };
  }
  return {
    title: `Program ${program.no}: ${program.judul}`,
    description: program.deskripsi,
  };
}

export default async function ProgramDetailPage({
  params,
}: ProgramDetailPageProps) {
  const { slug } = await params;
  const program = getProgramBySlug(slug);
  if (!program) {
    notFound();
  }

  const index = PRIORITY_PROGRAMS.findIndex((p) => p.slug === program.slug);
  const prevProgram = index > 0 ? PRIORITY_PROGRAMS[index - 1] : null;
  const nextProgram =
    index < PRIORITY_PROGRAMS.length - 1 ? PRIORITY_PROGRAMS[index + 1] : null;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--ink)]">
      <a className="skip" href="#detail-main">
        Lewati ke rincian program
      </a>
      <AppHeader />

      <main id="detail-main" className="flex-1 py-10 sm:py-14">
        <div className="hst-wrap space-y-10">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb">
            <Link
              href={`/dashboard?tab=${program.tabKey}`}
              className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.06em] text-[var(--mid)] transition-colors hover:text-[var(--ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kembali ke Dashboard (Tab 0{program.no})</span>
            </Link>
          </nav>

          {/* Header Program */}
          <section
            className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-10"
            style={{ borderTopWidth: "5px", borderTopColor: program.warna }}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <span
                  className="grid h-14 w-14 place-items-center rounded-2xl text-2xl font-semibold"
                  style={{ backgroundColor: program.warna, color: program.teks }}
                >
                  {program.no}
                </span>
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--mid)]">
                    Program Prioritas 0{program.no} · {program.sektor}
                  </p>
                  <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em] sm:text-4xl">
                    {program.judul}
                  </h1>
                </div>
              </div>

              <div className="rounded-full border border-[var(--line)] bg-[var(--bg)] px-4 py-1.5 font-mono text-xs uppercase tracking-[0.06em] text-[var(--mid)]">
                Status: {formatCapaian(program.capaian)}
              </div>
            </div>

            {program.isPlaceholderTitle && (
              <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-4 py-3 font-mono text-xs text-[var(--mid)]">
                Catatan draf: Judul program 7 menunggu penetapan final dari
                infografis resmi Pemerintah Kabupaten Hulu Sungai Tengah.
              </div>
            )}

            <p className="mt-6 max-w-3xl text-lg leading-relaxed text-[var(--mid)]">
              {program.deskripsi}
            </p>

            <div className="mt-8 grid grid-cols-1 gap-4 border-t border-[var(--line)] pt-6 md:grid-cols-2">
              <div className="flex items-start gap-3">
                <Target
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mid)]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--mid)]">
                    Target Utama
                  </p>
                  <p className="mt-1 text-sm font-medium">
                    {program.targetUtama}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Building2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mid)]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--mid)]">
                    Perangkat Daerah (OPD) Pengampu
                  </p>
                  <p className="mt-1 text-sm font-medium">
                    {program.opdPengampu}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 max-w-xl">
              <ProgramProgress
                capaian={program.capaian}
                warna={program.warna}
                label="Capaian Keseluruhan"
                programTitle={program.judul}
              />
            </div>
          </section>

          {/* Indikator Kinerja */}
          <section aria-labelledby="indikator-h" className="space-y-4">
            <div>
              <p className="hst-eyebrow">Rincian Pemantauan</p>
              <h2
                id="indikator-h"
                className="mt-1.5 text-2xl font-medium tracking-[-0.025em]"
              >
                Indikator Kinerja Program
              </h2>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)]">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--mid)]">
                    <th scope="col" className="px-5 py-3.5 font-medium">
                      Indikator
                    </th>
                    <th scope="col" className="px-5 py-3.5 font-medium">
                      Target
                    </th>
                    <th scope="col" className="px-5 py-3.5 font-medium">
                      Realisasi Resmi
                    </th>
                    <th scope="col" className="px-5 py-3.5 font-medium">
                      Satuan
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {program.indikator.map((ind) => (
                    <tr key={ind.id}>
                      <td className="px-5 py-4 font-medium">{ind.label}</td>
                      <td className="px-5 py-4 font-mono text-xs tabular-nums text-[var(--mid)]">
                        {ind.target}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs tabular-nums text-[var(--mid)]">
                        {ind.realisasi ?? "Belum diisi"}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-[var(--mid)]">
                        {ind.satuan}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Peta & Tabel Resmi 317 Unit BSPS untuk Program 1 */}
          {program.tabKey === "tab1" && <BspsRumahPanel />}

          {/* Tabel Resmi 19 Puskesmas untuk Program 4 */}
          {program.tabKey === "tab4" && <KesehatanCkgPanel />}

          {/* Navigasi Antar Program */}
          <nav
            aria-label="Navigasi program sebelumnya dan berikutnya"
            className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-6"
          >
            {prevProgram ? (
              <Link
                href={`/dashboard/${prevProgram.slug}`}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] px-4 py-2 text-sm transition-colors hover:border-[var(--ink)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>
                  0{prevProgram.no}. {prevProgram.judul}
                </span>
              </Link>
            ) : (
              <span />
            )}

            {nextProgram && (
              <Link
                href={`/dashboard/${nextProgram.slug}`}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] px-4 py-2 text-sm transition-colors hover:border-[var(--ink)]"
              >
                <span>
                  0{nextProgram.no}. {nextProgram.judul}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </nav>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
