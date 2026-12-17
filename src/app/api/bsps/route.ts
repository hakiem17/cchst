import { NextRequest, NextResponse } from "next/server";
import { BSPS_LOCAL_BUNDLE, BSPS_UNITS } from "@/data/bsps-rumah";
import {
  BSPS_SOURCE,
  PKP_PROGRESS_FILTERS,
  extractPkpMarkers,
  mergeLiveMarkers,
  type PkpLiveSources,
} from "@/data/bsps-summary";
import { KECAMATAN_HST } from "@/data/kecamatan";

export const dynamic = "force-dynamic";

const PKP_MARKERS_URL = "https://pkp.go.id/cek-penerima-bsps/markers";
const UPSTREAM_TIMEOUT_MS = 8000;

type MarkerQuery = Record<string, string | number>;

/** Satu permintaan marker ke PKP; null bila gagal, timeout, atau bukan JSON. */
async function fetchPkpMarkers(query: MarkerQuery): Promise<unknown | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const url = new URL(PKP_MARKERS_URL);
    for (const [key, value] of Object.entries(query)) {
      url.searchParams.set(key, String(value));
    }
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "CommandCenterHST/1.0",
      },
      cache: "no-store",
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Mengumpulkan sumber live dari PKP. Marker PKP hanya berisi id + koordinat, jadi progres
 * dipulihkan dari filter `progres_fisik` (0/30/100; sisanya belum dilaporkan), dan kecamatan
 * id baru dari filter `kecamatan_id` — yang terakhir hanya diminta bila ada id di luar snapshot.
 */
async function collectLiveSources(
  tahun: number,
): Promise<{ sources: PkpLiveSources; notices: string[] } | null> {
  const base: MarkerQuery = {
    tahun,
    provinsi_id: BSPS_SOURCE.provinsiId,
    kabkota_id: BSPS_SOURCE.kabkotaId,
  };

  const [all, ...progressPayloads] = await Promise.all([
    fetchPkpMarkers(base),
    ...PKP_PROGRESS_FILTERS.map((level) =>
      fetchPkpMarkers({ ...base, progres_fisik: level }),
    ),
  ]);

  const liveMarkers = extractPkpMarkers(all);
  if (liveMarkers.length === 0) return null;

  const notices: string[] = [];

  const progressComplete = progressPayloads.every((p) => p !== null);
  const progress = progressComplete
    ? ({
        0: progressPayloads[0],
        30: progressPayloads[1],
        100: progressPayloads[2],
      } as const)
    : null;
  if (!progress) {
    notices.push(
      "Filter progres PKP tidak dapat diambil; progres memakai snapshot.",
    );
  }

  const knownIds = new Set(BSPS_UNITS.map((u) => u.id));
  let kecamatan: Record<string, unknown> | undefined;
  if (liveMarkers.some((m) => !knownIds.has(m.id))) {
    const entries = await Promise.all(
      KECAMATAN_HST.map(
        async (kec) =>
          [kec.kode, await fetchPkpMarkers({ ...base, kecamatan_id: kec.kode })] as const,
      ),
    );
    kecamatan = Object.fromEntries(entries.filter(([, p]) => p !== null));
    if (Object.keys(kecamatan).length < KECAMATAN_HST.length) {
      notices.push("Sebagian kecamatan unit baru tidak dapat ditentukan.");
    }
  }

  return { sources: { all, progress, kecamatan }, notices };
}

/**
 * GET /api/bsps?tahun=2026&live=1
 * Mengambil data spasial BSPS Kabupaten Hulu Sungai Tengah.
 * - Default: snapshot terverifikasi dari bsps-hst-2026.json.
 * - ?live=1: menarik data terbaru dari API resmi PKP (marker + filter progres/kecamatan),
 *   digabung dengan snapshot, lalu melaporkan selisihnya (`diff`: baru/hilang/bergeser).
 *   Bila PKP tidak terjangkau, kembali ke snapshot lokal.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const live = searchParams.get("live") === "1";
  const tahunParam = Number(searchParams.get("tahun") || BSPS_SOURCE.tahun);
  const tahun = Number.isFinite(tahunParam) ? tahunParam : BSPS_SOURCE.tahun;
  const noStore = { headers: { "Cache-Control": "no-store" } };

  if (live) {
    const collected = await collectLiveSources(tahun);
    const merged = collected
      ? mergeLiveMarkers(collected.sources, BSPS_UNITS, tahun)
      : null;

    if (collected && merged) {
      return NextResponse.json(
        {
          status: "ok",
          mode: "live-pkp",
          fetchedAt: new Date().toISOString(),
          diff: merged.diff,
          ...(collected.notices.length > 0
            ? { notice: collected.notices.join(" ") }
            : {}),
          ...merged.bundle,
        },
        noStore,
      );
    }

    return NextResponse.json(
      {
        status: "ok",
        mode: "fallback-snapshot",
        notice:
          "API pkp.go.id tidak merespons atau dibatasi jaringan saat ini; menampilkan snapshot terverifikasi bsps-hst-2026.json.",
        fetchedAt: new Date().toISOString(),
        ...BSPS_LOCAL_BUNDLE,
      },
      noStore,
    );
  }

  return NextResponse.json(
    {
      status: "ok",
      mode: "snapshot",
      fetchedAt: new Date().toISOString(),
      ...BSPS_LOCAL_BUNDLE,
    },
    noStore,
  );
}
