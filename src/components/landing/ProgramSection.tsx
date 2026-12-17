import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { PriorityProgram } from "@/data/programs";
import { ProgramProgress } from "@/components/ProgramProgress";

interface ProgramSectionProps {
  programs: PriorityProgram[];
}

export function ProgramSection({ programs }: ProgramSectionProps) {
  return (
    <section className="hst-sec" id="program" aria-labelledby="program-h">
      <div className="hst-wrap">
        <p className="hst-eyebrow">Program kerja prioritas</p>
        <h2 className="hst-h2" id="program-h">
          Tujuh program untuk Hulu Sungai Tengah
        </h2>
        <p className="hst-lead">
          Target tiap program dan capaiannya. Angka capaian diisi dari data
          resmi; yang belum terisi ditandai sebagai belum diisi.
        </p>

        <ol className="hst-prog-grid">
          {programs.map((item) => (
            <li
              key={item.id}
              id={item.id}
              className="hst-prog"
              style={
                {
                  "--c": item.warna,
                  "--on": item.teks,
                } as CSSProperties
              }
            >
              <div className="flex items-start justify-between gap-3">
                <span className="hst-prog-no" aria-hidden="true">
                  {item.no}
                </span>
                <span className="rounded-full border border-[var(--line)] px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--mid)]">
                  {item.sektor}
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-[22px] font-semibold leading-[1.2] tracking-[-0.02em]">
                  {item.judul}
                </h3>
                {item.isPlaceholderTitle && (
                  <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--mid)]">
                    Draf judul · menunggu infografis resmi
                  </p>
                )}
              </div>

              <p className="text-base leading-relaxed text-[var(--mid)]">
                {item.deskripsi}
              </p>

              <ProgramProgress
                capaian={item.capaian}
                warna={item.warna}
                programTitle={item.judul}
              />

              <div className="border-t border-[var(--line)] pt-3">
                <Link
                  href={`/dashboard/${item.slug}`}
                  className="inline-flex items-center gap-1.5 font-mono text-xs tracking-[0.04em] text-[var(--mid)] transition-colors hover:text-[var(--ink)]"
                >
                  <span>Rincian indikator &amp; OPD</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
