"use client";

import {
  useMemo,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  Building2,
  Calendar,
  Database,
  Eye,
  Filter,
  MapPin,
  Sparkles,
  Target,
} from "lucide-react";
import {
  clampCapaian,
  formatCapaian,
  getProgramByTabKey,
  type PriorityProgram,
} from "@/data/programs";
import {
  KECAMATAN_HST,
  TOTAL_DESA_KELURAHAN_HST,
} from "@/data/kecamatan";
import { ProgramProgress } from "@/components/ProgramProgress";
import { ProgressRing } from "@/components/dashboard/ProgressRing";
import { KesehatanCkgPanel } from "@/components/dashboard/KesehatanCkgPanel";
import { BspsRumahPanel } from "@/components/dashboard/BspsRumahPanel";

interface DashboardClientProps {
  programs: PriorityProgram[];
}

type SortMode = "nama" | "tertinggi";

export function DashboardClient({ programs }: DashboardClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  const activeProgram = useMemo(
    () => getProgramByTabKey(tabParam),
    [tabParam],
  );

  const [tahun, setTahun] = useState<"2026" | "2025">("2026");
  const [selectedKecamatan, setSelectedKecamatan] = useState<string>("all");
  const [sortMode, setSortMode] = useState<SortMode>("nama");
  const [previewSimulation, setPreviewSimulation] = useState(false);

  function selectTab(tabKey: PriorityProgram["tabKey"]) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tabKey);
    router.replace(`/dashboard?${params.toString()}`, { scroll: false });
  }

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % programs.length;
    if (event.key === "ArrowLeft")
      nextIndex = (index - 1 + programs.length) % programs.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = programs.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      selectTab(programs[nextIndex].tabKey);
    }
  }

  const getEffectiveCapaian = (p: PriorityProgram): number | null => {
    const official = clampCapaian(p.capaian);
    if (official !== null) return official;
    if (previewSimulation) return p.simulasiPratinjau.capaian;
    return null;
  };

  const getEffectiveRealisasi = (p: PriorityProgram): string => {
    if (p.realisasiRingkas) return p.realisasiRingkas;
    if (previewSimulation) return p.simulasiPratinjau.realisasiRingkas;
    return "Menunggu sinkronisasi angka resmi OPD";
  };

  const selectedKecObj = useMemo(
    () => KECAMATAN_HST.find((k) => k.kode === selectedKecamatan) ?? null,
    [selectedKecamatan],
  );

  const kecamatanRows = useMemo(() => {
    const rows = KECAMATAN_HST.map((kec) => {
      const officialVal = activeProgram.perKecamatanResmi?.[kec.kode];
      const value =
        typeof officialVal === "number"
          ? officialVal
          : previewSimulation
            ? activeProgram.simulasiPratinjau.perKecamatan[kec.kode] ?? 0
            : null;
      return {
        ...kec,
        capaian: value,
      };
    });

    if (sortMode === "tertinggi") {
      return [...rows].sort((a, b) => (b.capaian ?? -1) - (a.capaian ?? -1));
    }
    return rows;
  }, [activeProgram, previewSimulation, sortMode]);

  const activeDisplayedCapaian = useMemo(() => {
    if (selectedKecObj) {
      const row = kecamatanRows.find((r) => r.kode === selectedKecObj.kode);
      return row?.capaian ?? null;
    }
    return getEffectiveCapaian(activeProgram);
  }, [activeProgram, kecamatanRows, selectedKecObj, previewSimulation]); // eslint-disable-line react-hooks/exhaustive-deps

  const globalSummary = useMemo(() => {
    const vals = programs
      .map((p) => getEffectiveCapaian(p))
      .filter((v): v is number => v !== null);
    const avg =
      vals.length > 0
        ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1))
        : null;
    return {
      filledCount: vals.length,
      average: avg,
    };
  }, [programs, previewSimulation]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-8">
      {/* Baris Judul & Kontrol Command Center */}
      <section className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="hst-eyebrow">
              Command Center · Kabupaten Hulu Sungai Tengah
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[var(--mid)]">
              <i className="hst-live-dot" aria-hidden="true" />
              <span>7 Program Prioritas</span>
            </span>
          </div>
          <h1 className="text-3xl font-medium leading-[1.08] tracking-[-0.035em] sm:text-4xl lg:text-[44px]">
            Dashboard Capaian Program Daerah
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[var(--mid)]">
            Pilih salah satu tab program prioritas di bawah untuk meninjau
            target, realisasi indikator OPD, dan sebaran wilayah 11 kecamatan.
          </p>
        </div>

        {/* Kontrol Tahun, Mode Pratinjau Simulasi, & API */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 h-10">
            <Calendar
              className="h-3.5 w-3.5 text-[var(--mid)]"
              aria-hidden="true"
            />
            <label htmlFor="tahun-select" className="sr-only">
              Tahun anggaran
            </label>
            <select
              id="tahun-select"
              value={tahun}
              onChange={(e) => setTahun(e.target.value as "2026" | "2025")}
              className="bg-transparent font-mono text-xs text-[var(--ink)] focus:outline-none"
            >
              <option value="2026" className="bg-[var(--surface)]">
                TA 2026
              </option>
              <option value="2025" className="bg-[var(--surface)]">
                TA 2025
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setPreviewSimulation((prev) => !prev)}
            aria-pressed={previewSimulation}
            className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 font-mono text-xs uppercase tracking-[0.05em] transition-colors ${
              previewSimulation
                ? "border-[#F5B800] bg-[#F5B800] text-[#0b1d3a] font-medium"
                : "border-[var(--line)] bg-[var(--surface)] text-[var(--mid)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
            }`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {previewSimulation ? "Simulasi: Aktif" : "Pratinjau Grafik"}
            </span>
          </button>

          <a
            href="/api/programs"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 font-mono text-xs uppercase tracking-[0.05em] text-[var(--mid)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)]"
          >
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            <span>API</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Banner peringatan saat Mode Pratinjau Simulasi dinyalakan */}
      {previewSimulation && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F5B800]/50 bg-[#F5B800]/10 px-4 py-3 text-sm"
        >
          <div className="flex items-center gap-2.5">
            <Sparkles
              className="h-4 w-4 shrink-0 text-[#F5B800]"
              aria-hidden="true"
            />
            <p className="leading-snug">
              <strong className="font-semibold">
                Mode Pratinjau Simulasi aktif
              </strong>{" "}
              — angka yang tampil hanyalah contoh visualisasi grafik &amp; peta
              kecamatan, <strong>bukan data resmi OPD</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPreviewSimulation(false)}
            className="rounded-full border border-[var(--line)] bg-[var(--bg)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.05em] hover:border-[var(--ink)]"
          >
            Kembali ke Data Resmi
          </button>
        </div>
      )}

      {/* Strip Navigasi 7 Tab Program Prioritas (?tab=tab1 s.d. ?tab=tab7) */}
      <section aria-label="Pilih tab program kerja prioritas">
        <div
          role="tablist"
          aria-label="Tujuh program kerja prioritas"
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-7"
        >
          {programs.map((program, idx) => {
            const isActive = program.tabKey === activeProgram.tabKey;
            const cap = getEffectiveCapaian(program);

            return (
              <button
                key={program.tabKey}
                type="button"
                role="tab"
                id={`tab-btn-${program.tabKey}`}
                aria-selected={isActive}
                aria-controls={`tab-panel-${program.tabKey}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => selectTab(program.tabKey)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                style={
                  {
                    "--c": program.warna,
                    "--on": program.teks,
                  } as CSSProperties
                }
                className={`group relative flex flex-col gap-2.5 overflow-hidden rounded-2xl border p-3.5 text-left transition-all ${
                  isActive
                    ? "border-[var(--c)] bg-[var(--surface-elevated)] shadow-[0_0_0_1px_var(--c)]"
                    : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink)]/40"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[3px]"
                  style={{ backgroundColor: program.warna }}
                />

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span
                    className="inline-grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs font-semibold tabular-nums"
                    style={{
                      backgroundColor: program.warna,
                      color: program.teks,
                    }}
                  >
                    0{program.no}
                  </span>
                  <span className="font-mono text-[11px] font-medium tabular-nums text-[var(--mid)]">
                    {formatCapaian(cap)}
                  </span>
                </div>

                <div className="min-w-0">
                  <p className="truncate font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--mid)]">
                    {program.sektor}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[13px] font-semibold leading-tight text-[var(--ink)]">
                    {program.judul}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--mid)]">
                    {program.labelSingkat}
                  </p>
                </div>

                {/* Bar tipis capaian pada tab */}
                <div
                  className="mt-auto h-1 w-full overflow-hidden rounded-full bg-[var(--line)]"
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${cap ?? 0}%`,
                      backgroundColor: program.warna,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Panel Aktif (?tab=tab1 .. ?tab=tab7) */}
      <section
        role="tabpanel"
        id={`tab-panel-${activeProgram.tabKey}`}
        aria-labelledby={`tab-btn-${activeProgram.tabKey}`}
        className="space-y-6"
      >
        {/* Header Program Aktif + Filter 11 Kecamatan */}
        <div
          className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7"
          style={{
            borderTopWidth: "4px",
            borderTopColor: activeProgram.warna,
          }}
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <span
                className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-2xl font-semibold"
                style={{
                  backgroundColor: activeProgram.warna,
                  color: activeProgram.teks,
                }}
              >
                {activeProgram.no}
              </span>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--mid)]">
                    Tab 0{activeProgram.no} · {activeProgram.sektor}
                  </span>
                  {activeProgram.isPlaceholderTitle && (
                    <span className="rounded-full border border-[var(--line)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--mid)]">
                      Draf judul
                    </span>
                  )}
                </div>
                <h2 className="text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
                  {activeProgram.judul}
                </h2>
                <p className="max-w-2xl text-[15px] leading-relaxed text-[var(--mid)]">
                  {activeProgram.deskripsi}
                </p>
              </div>
            </div>

            {/* Filter 11 Kecamatan + Link Detail Penuh */}
            <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
              <div className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--bg)] px-3.5">
                <Filter
                  className="h-3.5 w-3.5 shrink-0 text-[var(--mid)]"
                  aria-hidden="true"
                />
                <label htmlFor="kecamatan-filter" className="sr-only">
                  Filter kecamatan Kabupaten Hulu Sungai Tengah
                </label>
                <select
                  id="kecamatan-filter"
                  value={selectedKecamatan}
                  onChange={(e) => setSelectedKecamatan(e.target.value)}
                  className="bg-transparent font-mono text-xs text-[var(--ink)] focus:outline-none"
                >
                  <option value="all" className="bg-[var(--surface)]">
                    Semua Kecamatan (11)
                  </option>
                  {KECAMATAN_HST.map((kec) => (
                    <option
                      key={kec.kode}
                      value={kec.kode}
                      className="bg-[var(--surface)]"
                    >
                      Kec. {kec.nama}
                    </option>
                  ))}
                </select>
              </div>

              <Link
                href={`/dashboard/${activeProgram.slug}`}
                className="hst-pill"
              >
                <span>DETAIL PENUH</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* 4 Kartu KPI Program Aktif */}
          <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-4">
              <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--mid)]">
                <span>
                  {selectedKecObj
                    ? `Capaian Kec. ${selectedKecObj.nama}`
                    : "Capaian Program"}
                </span>
                <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <p className="mt-2.5 text-3xl font-semibold tabular-nums tracking-[-0.03em]">
                {formatCapaian(activeDisplayedCapaian)}
              </p>
              <ProgramProgress
                capaian={activeDisplayedCapaian}
                warna={activeProgram.warna}
                label=""
                programTitle={activeProgram.judul}
              />
            </div>

            <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-4">
              <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--mid)]">
                <span>Target Utama ({tahun})</span>
                <Target className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <p className="mt-2.5 text-base font-semibold leading-snug">
                {activeProgram.targetUtama}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--mid)]">
                {getEffectiveRealisasi(activeProgram)}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-4">
              <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--mid)]">
                <span>Cakupan Wilayah</span>
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <p className="mt-2.5 text-2xl font-semibold tabular-nums tracking-[-0.02em]">
                {selectedKecObj ? `Kec. ${selectedKecObj.nama}` : "11 Kecamatan"}
              </p>
              <p className="mt-1.5 text-xs text-[var(--mid)]">
                {selectedKecObj
                  ? `Ibu kota: ${selectedKecObj.ibuKota} · ${selectedKecObj.jumlahDesaKelurahan} desa/kel.`
                  : `${TOTAL_DESA_KELURAHAN_HST} desa & kelurahan se-Kabupaten HST`}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-4">
              <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--mid)]">
                <span>OPD Pengampu</span>
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <p className="mt-2.5 text-sm font-semibold leading-snug">
                {activeProgram.opdPengampu}
              </p>
              <p className="mt-2 font-mono text-[11px] text-[var(--mid)]">
                {activeProgram.indikator.length} indikator utama ·{" "}
                {activeProgram.terakhirDiperbarui
                  ? `Update ${activeProgram.terakhirDiperbarui}`
                  : previewSimulation
                    ? "Pratinjau simulasi"
                    : "Menunggu data OPD"}
              </p>
            </div>
          </div>
        </div>

        {/* Grid Analitik 2 Kolom: Sebaran 11 Kecamatan (7/12) + Radial & Indikator (5/12) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Kiri: Grafik Batang Sebaran 11 Kecamatan HST */}
          <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--mid)]">
                  Sebaran Wilayah · Kabupaten HST
                </p>
                <h3 className="mt-1 text-lg font-semibold tracking-[-0.02em]">
                  Progres per Kecamatan (11 Wilayah)
                </h3>
                <p className="mt-0.5 text-xs text-[var(--mid)]">
                  Klik baris kecamatan untuk memfokuskan atau melepas filter
                  wilayah.
                </p>
              </div>

              <div
                className="inline-flex rounded-full border border-[var(--line)] bg-[var(--bg)] p-0.5"
                role="group"
                aria-label="Urutan kecamatan"
              >
                <button
                  type="button"
                  onClick={() => setSortMode("nama")}
                  aria-pressed={sortMode === "nama"}
                  className={`rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-[0.04em] transition-colors ${
                    sortMode === "nama"
                      ? "bg-[var(--ink)] text-[var(--bg)]"
                      : "text-[var(--mid)] hover:text-[var(--ink)]"
                  }`}
                >
                  A–Z
                </button>
                <button
                  type="button"
                  onClick={() => setSortMode("tertinggi")}
                  aria-pressed={sortMode === "tertinggi"}
                  className={`rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-[0.04em] transition-colors ${
                    sortMode === "tertinggi"
                      ? "bg-[var(--ink)] text-[var(--bg)]"
                      : "text-[var(--mid)] hover:text-[var(--ink)]"
                  }`}
                >
                  Tertinggi
                </button>
              </div>
            </div>

            <ul className="mt-5 space-y-2">
              {kecamatanRows.map((kec) => {
                const isSelected = selectedKecamatan === kec.kode;
                const isDimmed =
                  selectedKecamatan !== "all" && !isSelected;

                return (
                  <li key={kec.kode}>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedKecamatan((prev) =>
                          prev === kec.kode ? "all" : kec.kode,
                        )
                      }
                      aria-pressed={isSelected}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                        isSelected
                          ? "border-[var(--ink)] bg-[var(--surface-elevated)]"
                          : "border-transparent bg-[var(--bg)]/60 hover:border-[var(--line)]"
                      } ${isDimmed ? "opacity-55" : "opacity-100"}`}
                    >
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <div className="flex items-baseline gap-2 min-w-0">
                          <span className="truncate font-medium text-[var(--ink)]">
                            {kec.nama}
                          </span>
                          <span className="hidden shrink-0 font-mono text-[10.5px] text-[var(--mid)] sm:inline">
                            {kec.jumlahDesaKelurahan} desa/kel
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-[var(--mid)]">
                          {formatCapaian(kec.capaian)}
                        </span>
                      </div>
                      <div
                        className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--line)]"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${kec.capaian ?? 0}%`,
                            backgroundColor: activeProgram.warna,
                          }}
                        />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Kanan: Radial Ring Capaian + Rincian Indikator OPD */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            {/* Kartu Radial Capaian */}
            <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--mid)]">
                Ringkasan Capaian
              </p>
              <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
                <ProgressRing
                  value={activeDisplayedCapaian}
                  color={activeProgram.warna}
                  caption={
                    selectedKecObj ? selectedKecObj.nama : `Program 0${activeProgram.no}`
                  }
                />

                <div className="flex-1 space-y-3 text-center sm:text-left">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--mid)]">
                      Rata-rata 7 Program
                    </p>
                    <p className="mt-0.5 text-2xl font-semibold tabular-nums">
                      {formatCapaian(globalSummary.average)}
                    </p>
                  </div>
                  <div className="h-px bg-[var(--line)]" />
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--mid)]">
                      Program Terisi Data
                    </p>
                    <p className="mt-0.5 font-mono text-sm tabular-nums text-[var(--ink)]">
                      {globalSummary.filledCount} / {programs.length} program
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Kartu Indikator Kinerja Program Aktif */}
            <div className="flex-1 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--mid)]">
                    Indikator Kinerja
                  </p>
                  <h3 className="mt-1 text-lg font-semibold tracking-[-0.02em]">
                    Target &amp; Realisasi OPD
                  </h3>
                </div>
                <span className="rounded-full border border-[var(--line)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--mid)]">
                  {activeProgram.indikator.length} item
                </span>
              </div>

              <ul className="mt-4 space-y-3">
                {activeProgram.indikator.map((ind, index) => {
                  const realisasiDisplay =
                    ind.realisasi ??
                    (previewSimulation
                      ? activeProgram.simulasiPratinjau.indikatorRealisasi[
                          index
                        ] ?? "Belum diisi"
                      : "Belum diisi");

                  return (
                    <li
                      key={ind.id}
                      className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-4"
                    >
                      <p className="text-sm font-medium leading-snug text-[var(--ink)]">
                        {ind.label}
                      </p>
                      <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-2.5 font-mono text-xs">
                        <div>
                          <span className="block text-[10px] uppercase tracking-[0.06em] text-[var(--mid)]">
                            Target
                          </span>
                          <span className="mt-0.5 block tabular-nums text-[var(--ink)]">
                            {ind.target} {ind.satuan}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase tracking-[0.06em] text-[var(--mid)]">
                            Realisasi
                          </span>
                          <span className="mt-0.5 block tabular-nums text-[var(--ink)]">
                            {realisasiDisplay}
                            {realisasiDisplay !== "Belum diisi" &&
                            !realisasiDisplay.includes(ind.satuan)
                              ? ` ${ind.satuan}`
                              : ""}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        {/* Peta Spasial & Rincian Resmi 317 Unit BSPS untuk Program 1 (Bantuan Rumah) */}
        {activeProgram.tabKey === "tab1" && (
          <BspsRumahPanel
            selectedKecamatan={selectedKecamatan}
            onSelectKecamatan={setSelectedKecamatan}
          />
        )}

        {/* Rincian Resmi 19 Puskesmas untuk Program 4 (Cek Kesehatan Gratis) */}
        {activeProgram.tabKey === "tab4" && (
          <KesehatanCkgPanel selectedKecamatan={selectedKecamatan} />
        )}
      </section>
    </div>
  );
}
