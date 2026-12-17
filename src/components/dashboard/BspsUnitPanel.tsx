"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ExternalLink, ImageOff, X } from "lucide-react";
import type { BspsUnitRecord } from "@/data/bsps-summary";
import type {
  BspsPhoto,
  BspsPhotoStage,
  BspsUnitDetail,
} from "@/data/bsps-detail";
import type { UnitLocation } from "@/data/hst-boundaries";

interface BspsUnitPanelProps {
  unit: BspsUnitRecord;
  /** Hasil pencocokan titik dengan batas resmi; null selama batas belum termuat */
  location: UnitLocation | null;
  statusColor: string;
  onClose: () => void;
}

type DetailState =
  | { status: "loading" }
  | { status: "ready"; detail: BspsUnitDetail }
  | { status: "error"; message: string };

const STAGE_ORDER: BspsPhotoStage[] = ["verifikasi", "30%", "100%"];
const STAGE_LABEL: Record<BspsPhotoStage, string> = {
  verifikasi: "Verifikasi",
  "30%": "Progres 30%",
  "100%": "Progres 100%",
};

const detailCache = new Map<string, BspsUnitDetail>();

async function fetchUnitDetail(
  id: string,
  signal: AbortSignal,
): Promise<BspsUnitDetail> {
  const cached = detailCache.get(id);
  if (cached) return cached;

  const res = await fetch(`/api/bsps/${encodeURIComponent(id)}`, { signal });
  const body = (await res.json().catch(() => null)) as {
    status?: string;
    message?: string;
    data?: BspsUnitDetail;
  } | null;

  if (!res.ok || !body || body.status !== "ok" || !body.data) {
    throw new Error(body?.message ?? `Gagal memuat detail (${res.status}).`);
  }
  detailCache.set(id, body.data);
  return body.data;
}

const stagesWithPhotos = (detail: BspsUnitDetail): BspsPhotoStage[] =>
  STAGE_ORDER.filter((stage) => detail.photos.some((p) => p.stage === stage));

function pickDefaultStage(detail: BspsUnitDetail): BspsPhotoStage | null {
  const available = stagesWithPhotos(detail);
  if (available.length === 0) return null;
  const preferred = STAGE_ORDER.find((stage) => stage === detail.progresFisik);
  if (preferred && available.includes(preferred)) return preferred;
  return available[available.length - 1];
}

function InfoRow({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="flex gap-3 text-[12px] leading-relaxed">
      <dt className="w-12 shrink-0 pt-px font-mono text-[10px] uppercase text-[var(--mid)]">
        {label}
      </dt>
      <dd className="min-w-0 flex-1 break-words">{value}</dd>
    </div>
  );
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-lg bg-[#F5B800]/15 px-2.5 py-1.5 text-[11.5px] leading-snug text-[#F5B800]">
      <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

/** Foto dilayani storage PKP yang kadang membatasi laju (HTTP 503): tampilkan keterangan, bukan ikon rusak */
function PhotoCell({ photo }: { photo: BspsPhoto }) {
  const [failed, setFailed] = useState(false);
  const caption = photo.label.split(" — ")[0] ?? photo.label;

  return (
    <figure className="min-w-0">
      {failed ? (
        <div
          role="img"
          aria-label={photo.label}
          className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-md bg-[var(--line)]/60 p-1 text-center text-[10px] leading-tight text-[var(--mid)]"
        >
          <ImageOff className="h-4 w-4" aria-hidden="true" />
          Foto belum dapat dimuat
        </div>
      ) : (
        <a
          href={photo.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block"
        >
          {/* Foto eksternal dari storage PKP: <img> biasa, tanpa optimasi next/image */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo.url}
            alt={photo.label}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="aspect-[4/3] w-full rounded-md bg-[var(--line)]/60 object-cover"
          />
        </a>
      )}
      <figcaption className="mt-1 text-center text-[10px] text-[var(--mid)]">
        {caption}
      </figcaption>
    </figure>
  );
}

function DetailSection({ detail }: { detail: BspsUnitDetail }) {
  const stages = stagesWithPhotos(detail);
  const [chosenStage, setChosenStage] = useState<BspsPhotoStage | null>(null);
  const activeStage = chosenStage ?? pickDefaultStage(detail);

  return (
    <>
      <dl className="space-y-1">
        <InfoRow label="Nama" value={detail.nama} />
        <InfoRow label="NIK" value={detail.nik} />
        <InfoRow label="KK" value={detail.noKk} />
        <InfoRow label="Alamat" value={detail.alamat} />
        <InfoRow label="Desa" value={detail.desa} />
      </dl>

      {activeStage ? (
        <div className="space-y-2">
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Tahap foto"
          >
            {stages.map((stage) => (
              <button
                key={stage}
                type="button"
                aria-pressed={stage === activeStage}
                onClick={() => setChosenStage(stage)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] transition-colors ${
                  stage === activeStage
                    ? "border-[var(--ink)] bg-[var(--ink)] font-semibold text-[var(--bg)]"
                    : "border-[var(--line)] text-[var(--mid)] hover:text-[var(--ink)]"
                }`}
              >
                {STAGE_LABEL[stage]}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {detail.photos
              .filter((photo) => photo.stage === activeStage)
              .map((photo) => (
                <PhotoCell key={photo.key} photo={photo} />
              ))}
          </div>
        </div>
      ) : (
        <p className="text-[11.5px] text-[var(--mid)]">
          Belum ada foto yang diunggah.
        </p>
      )}

      <p className="text-[10px] text-[var(--mid)]">
        Nama, NIK, dan KK disamarkan oleh PKP.
      </p>
    </>
  );
}

/**
 * Panel detail satu titik BSPS. Tampil di dalam peta (samping kanan di layar lebar,
 * lembar bawah di layar sempit) dan bisa di-scroll sendiri, sehingga tidak
 * terpotong seperti popup Leaflet saat peta dikunci ke batas wilayah.
 * Gunakan `key={unit.id}` agar status muat direset untuk tiap titik.
 */
export function BspsUnitPanel({
  unit,
  location,
  statusColor,
  onClose,
}: BspsUnitPanelProps) {
  const [state, setState] = useState<DetailState>(() => {
    const cached = detailCache.get(unit.id);
    return cached
      ? { status: "ready", detail: cached }
      : { status: "loading" };
  });

  useEffect(() => {
    const controller = new AbortController();
    fetchUnitDetail(unit.id, controller.signal)
      .then((detail) => setState({ status: "ready", detail }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          message:
            error instanceof Error
              ? error.message
              : "Detail tidak dapat dimuat.",
        });
      });
    return () => controller.abort();
  }, [unit.id]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const progressText =
    unit.progresFisik === null ? "Belum dilaporkan" : `${unit.progresFisik}%`;
  const isOutsideHst = location !== null && location.kecamatan === null;
  const isKecamatanMismatch =
    location?.kecamatan != null && location.kecamatan.kode !== unit.kecamatanKode;

  return (
    <aside
      aria-label={`Detail titik BSPS di Kecamatan ${unit.kecamatanNama}`}
      className="absolute inset-x-2 bottom-2 z-[600] flex max-h-[72%] flex-col overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] shadow-2xl sm:inset-y-2 sm:right-2 sm:left-auto sm:max-h-none sm:w-[330px]"
    >
      <header className="flex items-start justify-between gap-3 border-b border-[var(--line)] px-4 py-3">
        <div className="min-w-0 space-y-1.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--mid)]">
            BSPS HST {unit.tahun} · Kec. {unit.kecamatanNama}
          </p>
          <p className="text-[15px] font-semibold leading-tight">
            Progres Fisik: {progressText}
          </p>
          <span
            className="inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold"
            style={{ backgroundColor: `${statusColor}22`, color: statusColor }}
          >
            {unit.status}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail titik"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[var(--line)] text-[var(--mid)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </header>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {location?.desa && (
          <p className="text-[12px]">
            {location.desa.tipe} {location.desa.nama}
            <span className="text-[var(--mid)]"> · batas resmi</span>
          </p>
        )}

        {unit.coordinateFlagged && (
          <Warning>
            {unit.catatanKoordinat || "Koordinat perlu verifikasi"} (ditampilkan
            di -lat)
          </Warning>
        )}
        {isOutsideHst && (
          <Warning>
            Titik berada di luar batas Kabupaten Hulu Sungai Tengah.
          </Warning>
        )}
        {isKecamatanMismatch && location?.kecamatan && (
          <Warning>
            PKP mencatat Kec. {unit.kecamatanNama}, tetapi titik berada di batas
            Kec. {location.kecamatan.nama}.
          </Warning>
        )}

        <div className="space-y-3 border-t border-[var(--line)] pt-3">
          <p className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--mid)]">
            <span>Informasi penerima · pkp.go.id</span>
            <a
              href="https://pkp.go.id/cek-penerima-bsps"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Buka halaman Cek Penerima BSPS di pkp.go.id"
              className="text-[var(--mid)] hover:text-[var(--ink)]"
            >
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </p>

          {state.status === "loading" && (
            <p className="text-[12px] text-[var(--mid)]" role="status">
              Memuat detail penerima dari PKP…
            </p>
          )}
          {state.status === "error" && (
            <p className="text-[12px] text-[var(--mid)]" role="status">
              {state.message}
            </p>
          )}
          {state.status === "ready" && <DetailSection detail={state.detail} />}
        </div>

        <p className="border-t border-[var(--line)] pt-3 font-mono text-[10.5px] leading-relaxed text-[var(--mid)]">
          ID: {unit.id.slice(0, 8)}…
          <br />
          Koordinat: {unit.lat.toFixed(6)}, {unit.lng.toFixed(6)}
        </p>
      </div>
    </aside>
  );
}
