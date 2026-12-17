"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, AlertCircle, Search } from "lucide-react";
import { DATA_CKG_HST, type CkgStatus } from "@/data/kesehatan-ckg";

interface KesehatanCkgPanelProps {
  selectedKecamatan?: string;
}

type StatusFilter = "semua" | CkgStatus;

const fmt = (n: number) => n.toLocaleString("id-ID");

export function KesehatanCkgPanel({
  selectedKecamatan = "all",
}: KesehatanCkgPanelProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("semua");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const base =
      selectedKecamatan === "all"
        ? DATA_CKG_HST.puskesmas
        : DATA_CKG_HST.puskesmas.filter(
            (r) => r.kecamatanKode === selectedKecamatan,
          );
    const tercapai = base.filter((r) => r.status === "Tercapai").length;
    return {
      total: base.length,
      tercapai,
      belum: base.length - tercapai,
    };
  }, [selectedKecamatan]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DATA_CKG_HST.puskesmas.filter((row) => {
      if (
        selectedKecamatan !== "all" &&
        row.kecamatanKode !== selectedKecamatan
      ) {
        return false;
      }
      if (statusFilter !== "semua" && row.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        row.nama.toLowerCase().includes(q) ||
        row.kecamatanNama.toLowerCase().includes(q)
      );
    });
  }, [query, selectedKecamatan, statusFilter]);

  const subtotal = useMemo(() => {
    const sasaran = rows.reduce((a, r) => a + r.totalSasaran, 0);
    const target = rows.reduce((a, r) => a + r.targetDesember, 0);
    const pelayanan = rows.reduce((a, r) => a + r.totalPelayanan, 0);
    const persen =
      sasaran > 0 ? Number(((pelayanan / sasaran) * 100).toFixed(2)) : 0;
    const isFull =
      selectedKecamatan === "all" && statusFilter === "semua" && !query.trim();

    return {
      sasaran: isFull ? DATA_CKG_HST.totalSasaran : sasaran,
      target: isFull ? DATA_CKG_HST.totalTargetDesember : target,
      pelayanan: isFull ? DATA_CKG_HST.totalPelayanan : pelayanan,
      persen: isFull ? DATA_CKG_HST.persenCapaian : persen,
      status:
        (isFull
          ? DATA_CKG_HST.status
          : persen >= DATA_CKG_HST.targetPersenDesember
            ? "Tercapai"
            : "Belum Tercapai") as CkgStatus,
      label: isFull ? "Hulu Sungai Tengah" : `Subtotal (${rows.length} Puskesmas)`,
    };
  }, [query, rows, selectedKecamatan, statusFilter]);

  return (
    <section
      aria-labelledby="ckg-puskesmas-h"
      className="space-y-5 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6"
    >
      {/* Header Resmi Dinas Kesehatan HST */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--mid)]">
              {DATA_CKG_HST.instansi}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2E7D32]/40 bg-[#2E7D32]/15 px-2.5 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.05em] text-[#4caf50]">
              <i className="hst-live-dot" aria-hidden="true" />
              <span>Data Resmi · {DATA_CKG_HST.sumber}</span>
            </span>
          </div>
          <h3
            id="ckg-puskesmas-h"
            className="text-xl font-semibold tracking-[-0.02em] sm:text-2xl"
          >
            Capaian Cek Kesehatan Gratis — 19 Puskesmas
          </h3>
          <p className="font-mono text-xs text-[var(--mid)]">
            Update Terakhir {DATA_CKG_HST.sumber}:{" "}
            <span className="text-[var(--ink)]">
              {DATA_CKG_HST.terakhirDiperbarui}
            </span>{" "}
            · Target s.d. Desember:{" "}
            <span className="text-[var(--ink)]">
              {DATA_CKG_HST.targetPersenDesember}% ({fmt(DATA_CKG_HST.totalTargetDesember)} jiwa)
            </span>
          </p>
        </div>

        {/* Pencarian Puskesmas */}
        <div className="relative w-full lg:w-64">
          <label htmlFor="ckg-search" className="sr-only">
            Cari nama puskesmas atau kecamatan
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mid)]"
            aria-hidden="true"
          />
          <input
            id="ckg-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            enterKeyHint="search"
            placeholder="Cari puskesmas..."
            className="h-10 w-full rounded-full border border-[var(--line)] bg-[var(--bg)] pl-10 pr-4 text-xs text-[var(--ink)] placeholder:text-[var(--mid)] focus:border-[var(--ink)] focus:outline-none"
          />
        </div>
      </div>

      {/* Filter Status Tercapai / Belum Tercapai */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter status capaian puskesmas"
        >
          <button
            type="button"
            onClick={() => setStatusFilter("semua")}
            aria-pressed={statusFilter === "semua"}
            className={`rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors ${
              statusFilter === "semua"
                ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]"
                : "border-[var(--line)] text-[var(--mid)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
            }`}
          >
            Semua ({counts.total})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("Tercapai")}
            aria-pressed={statusFilter === "Tercapai"}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors ${
              statusFilter === "Tercapai"
                ? "border-[#2E7D32] bg-[#2E7D32] text-white"
                : "border-[var(--line)] text-[var(--mid)] hover:border-[#2E7D32] hover:text-[var(--ink)]"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tercapai ≥ 46% ({counts.tercapai})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("Belum Tercapai")}
            aria-pressed={statusFilter === "Belum Tercapai"}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors ${
              statusFilter === "Belum Tercapai"
                ? "border-[#C62828] bg-[#C62828] text-white"
                : "border-[var(--line)] text-[var(--mid)] hover:border-[#C62828] hover:text-[var(--ink)]"
            }`}
          >
            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Belum Tercapai ({counts.belum})</span>
          </button>
        </div>

        <p className="font-mono text-[11px] text-[var(--mid)]">
          Garis target Desember: <strong className="text-[var(--ink)]">46%</strong>
        </p>
      </div>

      {/* Tabel 19 Puskesmas */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--bg)]">
        <table className="w-full min-w-[780px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--line)] font-mono text-[11px] uppercase tracking-[0.07em] text-[var(--mid)]">
              <th scope="col" className="px-4 py-3 font-medium">
                No
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Puskesmas
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Kecamatan
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Total Sasaran (Jiwa)
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Target Des 46% (Jiwa)
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Total Pelayanan (Jiwa)
              </th>
              <th scope="col" className="w-44 px-4 py-3 font-medium">
                Capaian (%)
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Keterangan
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--line)]">
            {rows.map((row) => {
              const achieved = row.status === "Tercapai";
              const barColor = achieved ? "#2E7D32" : "#C62828";

              return (
                <tr
                  key={row.no}
                  className="transition-colors hover:bg-[var(--surface)]/70"
                >
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--mid)]">
                    {row.no}
                  </td>
                  <td className="px-4 py-3 font-medium text-[var(--ink)]">
                    {row.nama}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--mid)]">
                    {row.kecamatanNama}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                    {fmt(row.totalSasaran)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[var(--mid)]">
                    {fmt(row.targetDesember)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-medium tabular-nums">
                    {fmt(row.totalPelayanan)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-between gap-2 font-mono text-xs font-semibold tabular-nums">
                      <span
                        style={{
                          color: achieved ? "#2e9e5b" : "#e05252",
                        }}
                      >
                        {row.persen.toLocaleString("id-ID", {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 1,
                        })}
                        %
                      </span>
                    </div>
                    <div
                      className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--line)]"
                      aria-hidden="true"
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, row.persen)}%`,
                          backgroundColor: barColor,
                        }}
                      />
                      {/* Penanda garis target 46% */}
                      <span
                        className="absolute top-0 bottom-0 w-px bg-[var(--ink)]/55"
                        style={{ left: `${DATA_CKG_HST.targetPersenDesember}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                        achieved
                          ? "bg-[#2E7D32]/15 text-[#2e9e5b]"
                          : "bg-[#C62828]/15 text-[#e05252]"
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>

          <tfoot>
            <tr className="border-t-2 border-[var(--line)] bg-[var(--surface-elevated)]/70 font-semibold">
              <td colSpan={3} className="px-4 py-3.5 text-sm text-[var(--ink)]">
                {subtotal.label}
              </td>
              <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                {fmt(subtotal.sasaran)}
              </td>
              <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                {fmt(subtotal.target)}
              </td>
              <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#e05252]">
                {fmt(subtotal.pelayanan)}
              </td>
              <td className="px-4 py-3.5 font-mono text-xs tabular-nums">
                <span className="inline-block rounded-md bg-[#F5B800]/20 px-2 py-0.5 text-[var(--ink)]">
                  {subtotal.persen.toLocaleString("id-ID", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                  %
                </span>
              </td>
              <td className="px-4 py-3.5 text-right">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                    subtotal.status === "Tercapai"
                      ? "bg-[#2E7D32]/20 text-[#2e9e5b]"
                      : "bg-[#C62828]/20 text-[#e05252]"
                  }`}
                >
                  {subtotal.status}
                </span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
