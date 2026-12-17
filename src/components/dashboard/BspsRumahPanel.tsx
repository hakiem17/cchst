"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Download,
  ExternalLink,
  HelpCircle,
  MapPin,
  RefreshCw,
  XCircle,
} from "lucide-react";
import {
  BSPS_FLAGGED_UNITS,
  BSPS_PER_KECAMATAN,
  BSPS_SOURCE,
  BSPS_SUMMARY,
  parseBspsGeoJsonFeatures,
  type BspsDatasetSummary,
  type BspsLiveDiff,
  type BspsKecamatanSummary,
  type BspsStatus,
  type BspsUnitRecord,
} from "@/data/bsps-summary";

const BspsMapCanvas = dynamic(
  () =>
    import("@/components/dashboard/BspsMapCanvas").then(
      (mod) => mod.BspsMapCanvas,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-[460px] w-full place-items-center rounded-2xl border border-[var(--line)] bg-[var(--bg)] font-mono text-xs text-[var(--mid)]">
        Memuat peta spasial Kabupaten Hulu Sungai Tengah...
      </div>
    ),
  },
);

interface BspsRumahPanelProps {
  selectedKecamatan?: string;
  onSelectKecamatan?: (kode: string) => void;
}

type StatusFilter = "semua" | BspsStatus | "flagged";

const fmt = (n: number) => n.toLocaleString("id-ID");

/** Kalimat hasil sinkronisasi live: jumlah unit + selisih terhadap snapshot lokal */
function describeLiveSync(
  totalUnit: number,
  diff: BspsLiveDiff | undefined,
  notice: string | undefined,
): string {
  const parts = [`Sinkronisasi live berhasil dari pkp.go.id (${fmt(totalUnit)} unit).`];

  if (diff) {
    const changes = [
      diff.baru > 0 ? `${fmt(diff.baru)} unit baru` : null,
      diff.hilang > 0 ? `${fmt(diff.hilang)} unit tidak lagi terdaftar` : null,
      diff.bergeser > 0 ? `${fmt(diff.bergeser)} koordinat bergeser` : null,
      diff.tanpaKecamatan > 0
        ? `${fmt(diff.tanpaKecamatan)} unit baru belum diketahui kecamatannya`
        : null,
    ].filter((item): item is string => item !== null);

    parts.push(
      changes.length > 0
        ? `Dibanding snapshot: ${changes.join(", ")}.`
        : "Identik dengan snapshot.",
    );
  }

  if (notice) parts.push(notice);
  return parts.join(" ");
}

export function BspsRumahPanel({
  selectedKecamatan = "all",
  onSelectKecamatan,
}: BspsRumahPanelProps) {
  const [summary, setSummary] = useState<BspsDatasetSummary>(BSPS_SUMMARY);
  const [perKecamatan, setPerKecamatan] =
    useState<BspsKecamatanSummary[]>(BSPS_PER_KECAMATAN);
  const [units, setUnits] = useState<BspsUnitRecord[]>([]);
  const [flaggedUnits, setFlaggedUnits] =
    useState<BspsUnitRecord[]>(BSPS_FLAGGED_UNITS);
  const [syncMode, setSyncMode] = useState<
    "snapshot" | "live-pkp" | "fallback-snapshot"
  >("snapshot");
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("semua");

  /* Muat 317 titik GeoJSON secara ringan dari /data/bsps-hst-2026.geojson tanpa memberatkan bundle JS */
  useEffect(() => {
    let active = true;
    fetch(BSPS_SOURCE.geojsonUrl)
      .then((res) => (res.ok ? res.json() : null))
      .then((geo) => {
        if (!active || !geo) return;
        const parsed = parseBspsGeoJsonFeatures(geo);
        if (parsed.length > 0) {
          setUnits(parsed);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleLiveSync() {
    setSyncing(true);
    setSyncNotice(null);
    try {
      const res = await fetch("/api/bsps?tahun=2026&live=1", {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Gagal mengambil data /api/bsps");
      const json = (await res.json()) as {
        summary?: BspsDatasetSummary;
        perKecamatan?: BspsKecamatanSummary[];
        units?: BspsUnitRecord[];
        flaggedUnits?: BspsUnitRecord[];
        mode?: "snapshot" | "live-pkp" | "fallback-snapshot";
        notice?: string;
        diff?: BspsLiveDiff;
      };
      if (json.summary && json.perKecamatan && json.units) {
        setSummary(json.summary);
        setPerKecamatan(json.perKecamatan);
        setUnits(json.units);
        if (json.flaggedUnits) setFlaggedUnits(json.flaggedUnits);
        setSyncMode(json.mode ?? "snapshot");
        setSyncNotice(
          json.mode === "live-pkp"
            ? describeLiveSync(json.summary.totalUnit, json.diff, json.notice)
            : json.notice ?? null,
        );
      }
    } catch {
      setSyncNotice(
        "Sinkronisasi live gagal; tetap menggunakan snapshot terverifikasi bsps-hst-2026.geojson.",
      );
    } finally {
      setSyncing(false);
    }
  }

  const scopedUnits = useMemo(() => {
    if (selectedKecamatan === "all") return units;
    return units.filter((u) => u.kecamatanKode === selectedKecamatan);
  }, [selectedKecamatan, units]);

  const counts = useMemo(() => {
    if (selectedKecamatan === "all") {
      return {
        total: summary.totalUnit,
        selesai: summary.selesaiCount,
        proses: summary.prosesCount,
        belumMulai: summary.belumMulaiCount,
        kosong: summary.belumDilaporkanCount,
        flagged: summary.flaggedCoordCount,
      };
    }
    const row = perKecamatan.find((k) => k.kode === selectedKecamatan);
    if (!row) {
      return {
        total: 0,
        selesai: 0,
        proses: 0,
        belumMulai: 0,
        kosong: 0,
        flagged: 0,
      };
    }
    return {
      total: row.total,
      selesai: row.selesai,
      proses: row.proses,
      belumMulai: row.belumMulai,
      kosong: row.kosong,
      flagged: row.flaggedCoords,
    };
  }, [perKecamatan, selectedKecamatan, summary]);

  const mapUnits = useMemo(() => {
    if (statusFilter === "semua") return scopedUnits;
    if (statusFilter === "flagged") {
      return scopedUnits.filter((u) => u.coordinateFlagged);
    }
    return scopedUnits.filter((u) => u.status === statusFilter);
  }, [scopedUnits, statusFilter]);

  const scopedFlaggedUnits = useMemo(() => {
    if (selectedKecamatan === "all") return flaggedUnits;
    return flaggedUnits.filter((u) => u.kecamatanKode === selectedKecamatan);
  }, [flaggedUnits, selectedKecamatan]);

  const kecRows = useMemo(() => {
    if (selectedKecamatan === "all") return perKecamatan;
    return perKecamatan.filter((k) => k.kode === selectedKecamatan);
  }, [perKecamatan, selectedKecamatan]);

  return (
    <section
      aria-labelledby="bsps-rumah-h"
      className="space-y-5 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6"
    >
      {/* Header Dataset GeoJSON BSPS 2026 + Sumber Resmi PKP */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--mid)]">
              Dinas Perkim · {summary.datasetName}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5B800]/50 bg-[#F5B800]/15 px-2.5 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.05em] text-[#F5B800]">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              <span>
                {syncMode === "live-pkp" ? "Live PKP" : "Data Resmi PKP"} ·{" "}
                {fmt(summary.totalUnit)} Titik
              </span>
            </span>
          </div>

          <h3
            id="bsps-rumah-h"
            className="text-xl font-semibold tracking-[-0.02em] sm:text-2xl"
          >
            Peta &amp; Progres Fisik Bantuan Rumah (BSPS {summary.tahun})
          </h3>

          <p className="font-mono text-xs text-[var(--mid)]">
            Sumber:{" "}
            <a
              href={summary.sumberUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4 hover:decoration-[var(--ink)]"
            >
              <span>pkp.go.id/cek-penerima-bsps</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>{" "}
            · Kode Wilayah: {summary.provinsiId}/{summary.kabkotaId} · Rata-rata
            fisik:{" "}
            <strong className="text-[var(--ink)]">
              {summary.rataRataProgresFisik.toLocaleString("id-ID")}%
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLiveSync}
            disabled={syncing}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--bg)] px-4 font-mono text-xs uppercase tracking-[0.05em] text-[var(--ink)] transition-colors hover:border-[var(--ink)] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{syncing ? "Menyinkronkan..." : "Sinkronisasi PKP"}</span>
          </button>

          <a
            href={BSPS_SOURCE.geojsonUrl}
            download="bsps-hst-2026.geojson"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--bg)] px-4 font-mono text-xs uppercase tracking-[0.05em] text-[var(--mid)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>GeoJSON</span>
          </a>
        </div>
      </div>

      {syncNotice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-4 py-2.5 font-mono text-xs text-[var(--mid)]"
        >
          {syncNotice}
        </div>
      )}

      {/* 4 Kartu Ringkasan Status Progres Fisik */}
      <div
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        role="group"
        aria-label="Ringkasan status progres fisik BSPS"
      >
        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === "Selesai" ? "semua" : "Selesai"))
          }
          aria-pressed={statusFilter === "Selesai"}
          className={`rounded-2xl border p-4 text-left transition-all ${
            statusFilter === "Selesai"
              ? "border-[#2e9e5b] bg-[#2e9e5b]/12"
              : "border-[var(--line)] bg-[var(--bg)] hover:border-[#2e9e5b]/60"
          }`}
        >
          <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-[#2e9e5b]">
            <span>Selesai 100%</span>
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {fmt(counts.selesai)}
            <span className="ml-1.5 text-xs font-normal text-[var(--mid)]">
              unit
            </span>
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "Dalam Proses" ? "semua" : "Dalam Proses",
            )
          }
          aria-pressed={statusFilter === "Dalam Proses"}
          className={`rounded-2xl border p-4 text-left transition-all ${
            statusFilter === "Dalam Proses"
              ? "border-[#F5B800] bg-[#F5B800]/12"
              : "border-[var(--line)] bg-[var(--bg)] hover:border-[#F5B800]/60"
          }`}
        >
          <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-[#F5B800]">
            <span>Proses 30%</span>
            <Clock3 className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {fmt(counts.proses)}
            <span className="ml-1.5 text-xs font-normal text-[var(--mid)]">
              unit
            </span>
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "Belum Mulai" ? "semua" : "Belum Mulai",
            )
          }
          aria-pressed={statusFilter === "Belum Mulai"}
          className={`rounded-2xl border p-4 text-left transition-all ${
            statusFilter === "Belum Mulai"
              ? "border-[#e05252] bg-[#e05252]/12"
              : "border-[var(--line)] bg-[var(--bg)] hover:border-[#e05252]/60"
          }`}
        >
          <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-[#e05252]">
            <span>Belum Mulai 0%</span>
            <XCircle className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {fmt(counts.belumMulai)}
            <span className="ml-1.5 text-xs font-normal text-[var(--mid)]">
              unit
            </span>
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "Belum Dilaporkan" ? "semua" : "Belum Dilaporkan",
            )
          }
          aria-pressed={statusFilter === "Belum Dilaporkan"}
          className={`rounded-2xl border p-4 text-left transition-all ${
            statusFilter === "Belum Dilaporkan"
              ? "border-[var(--ink)] bg-[var(--surface-elevated)]"
              : "border-[var(--line)] bg-[var(--bg)] hover:border-[var(--ink)]/50"
          }`}
        >
          <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--mid)]">
            <span>Belum Dilaporkan</span>
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {fmt(counts.kosong)}
            <span className="ml-1.5 text-xs font-normal text-[var(--mid)]">
              unit
            </span>
          </p>
        </button>
      </div>

      {/* Filter Cepat Peta & Catatan Anomali Koordinat */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs text-[var(--mid)]">
          Menampilkan{" "}
          <strong className="text-[var(--ink)]">{fmt(mapUnits.length)}</strong>{" "}
          dari {fmt(counts.total)} titik bantuan rumah pada peta.
          {statusFilter !== "semua" && (
            <button
              type="button"
              onClick={() => setStatusFilter("semua")}
              className="ml-2 underline underline-offset-4 hover:text-[var(--ink)]"
            >
              Tampilkan semua
            </button>
          )}
        </p>

        {counts.flagged > 0 && (
          <button
            type="button"
            onClick={() =>
              setStatusFilter((prev) =>
                prev === "flagged" ? "semua" : "flagged",
              )
            }
            aria-pressed={statusFilter === "flagged"}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
              statusFilter === "flagged"
                ? "border-[#F5B800] bg-[#F5B800] text-[#0b1d3a] font-medium"
                : "border-[#F5B800]/50 bg-[#F5B800]/10 text-[#F5B800] hover:border-[#F5B800]"
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {counts.flagged} titik koordinat bermasalah (lat positif)
            </span>
          </button>
        )}
      </div>

      {/* Peta Interaktif Leaflet */}
      <BspsMapCanvas units={mapUnits} />

      {/* Rincian Titik Koordinat Bermasalah */}
      {statusFilter === "flagged" && scopedFlaggedUnits.length > 0 && (
        <div className="rounded-2xl border border-[#F5B800]/40 bg-[#F5B800]/5 p-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-[#F5B800]">
              Daftar Koordinat Bermasalah ({scopedFlaggedUnits.length} Titik)
            </h4>
            <span className="font-mono text-[11px] text-[var(--mid)]">
              Ditampilkan pada peta dengan normalisasi -lat
            </span>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-[var(--line)] text-[10.5px] uppercase text-[var(--mid)]">
                  <th className="py-2 pr-3">ID Unit</th>
                  <th className="py-2 pr-3">Kecamatan</th>
                  <th className="py-2 pr-3">Progres</th>
                  <th className="py-2 pr-3">Koordinat Asli (Lat, Long)</th>
                  <th className="py-2">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {scopedFlaggedUnits.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2 pr-3 text-[var(--ink)]">{u.id}</td>
                    <td className="py-2 pr-3">{u.kecamatanNama}</td>
                    <td className="py-2 pr-3 tabular-nums">
                      {u.progresFisik === null ? "Kosong" : `${u.progresFisik}%`}
                    </td>
                    <td className="py-2 pr-3 tabular-nums text-[#F5B800]">
                      +{u.lat.toFixed(6)}, {u.lng.toFixed(6)}
                    </td>
                    <td className="py-2 text-[var(--mid)]">
                      {u.catatanKoordinat}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tabel Rekapitulasi BSPS per Kecamatan */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--bg)]">
        <table className="w-full min-w-[740px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--line)] font-mono text-[11px] uppercase tracking-[0.07em] text-[var(--mid)]">
              <th scope="col" className="px-4 py-3 font-medium">
                Kecamatan
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Total Unit
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Selesai (100%)
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Proses (30%)
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Belum Mulai (0%)
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Kosong
              </th>
              <th scope="col" className="w-44 px-4 py-3 font-medium">
                Progres Fisik
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--line)]">
            {kecRows.map((row) => {
              const isSelected = selectedKecamatan === row.kode;
              const pct = row.rataRataProgres ?? 0;

              return (
                <tr
                  key={row.kode}
                  className={`transition-colors ${
                    isSelected
                      ? "bg-[var(--surface-elevated)]/80"
                      : "hover:bg-[var(--surface)]/70"
                  }`}
                >
                  <td className="px-4 py-3 font-medium text-[var(--ink)]">
                    {onSelectKecamatan ? (
                      <button
                        type="button"
                        onClick={() =>
                          onSelectKecamatan(isSelected ? "all" : row.kode)
                        }
                        className="text-left hover:underline"
                      >
                        {row.nama}
                      </button>
                    ) : (
                      row.nama
                    )}
                    {row.flaggedCoords > 0 && (
                      <span
                        className="ml-2 inline-block rounded-full bg-[#F5B800]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#F5B800]"
                        title="Terdapat koordinat lat positif pada data PKP"
                      >
                        {row.flaggedCoords} lat+
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                    {fmt(row.total)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#2e9e5b]">
                    {fmt(row.selesai)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#F5B800]">
                    {fmt(row.proses)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#e05252]">
                    {fmt(row.belumMulai)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[var(--mid)]">
                    {fmt(row.kosong)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                      <span className="text-[var(--ink)]">
                        {row.rataRataProgres === null
                          ? "Belum ada unit"
                          : `${pct.toLocaleString("id-ID")}%`}
                      </span>
                    </div>
                    <div
                      className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--line)]"
                      aria-hidden="true"
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, pct)}%`,
                          backgroundColor: "#F5B800",
                        }}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>

          <tfoot>
            <tr className="border-t-2 border-[var(--line)] bg-[var(--surface-elevated)]/70 font-semibold">
              <td className="px-4 py-3.5 text-sm text-[var(--ink)]">
                Total Hulu Sungai Tengah
              </td>
              <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                {fmt(summary.totalUnit)}
              </td>
              <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#2e9e5b]">
                {fmt(summary.selesaiCount)}
              </td>
              <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#F5B800]">
                {fmt(summary.prosesCount)}
              </td>
              <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#e05252]">
                {fmt(summary.belumMulaiCount)}
              </td>
              <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[var(--mid)]">
                {fmt(summary.belumDilaporkanCount)}
              </td>
              <td className="px-4 py-3.5 font-mono text-xs tabular-nums">
                <span className="inline-block rounded-md bg-[#F5B800]/20 px-2 py-0.5 text-[var(--ink)]">
                  {summary.rataRataProgresFisik.toLocaleString("id-ID")}%
                </span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
