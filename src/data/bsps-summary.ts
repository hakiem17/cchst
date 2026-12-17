/**
 * Modul BSPS yang aman dipakai di klien (tidak mengimpor GeoJSON mentah 317 titik):
 * tipe data, ringkasan snapshot siap pakai, serta pengurai/pembangun bundel.
 *
 * - BSPS_SUMMARY / BSPS_PER_KECAMATAN / BSPS_FLAGGED_UNITS adalah SNAPSHOT tertanam
 *   agar halaman langsung tampil tanpa menunggu GeoJSON. Kecocokannya dengan
 *   bsps-hst-2026.json diperiksa otomatis saat development oleh bsps-rumah.ts.
 * - Sisi server (bsps-rumah.ts) membangun bundel penuh dari GeoJSON mentah.
 */
import { KECAMATAN_HST } from "@/data/kecamatan";

export type BspsStatus =
  | "Selesai"
  | "Dalam Proses"
  | "Belum Mulai"
  | "Belum Dilaporkan";

export interface BspsUnitRecord {
  id: string;
  progresFisik: number | null;
  status: BspsStatus;
  kecamatanKode: string;
  kecamatanNama: string;
  tahun: number;
  lng: number;
  lat: number;
  plotLat: number;
  coordinateFlagged: boolean;
  catatanKoordinat: string;
}

export interface BspsKecamatanSummary {
  kode: string;
  nama: string;
  ibuKota: string;
  total: number;
  selesai: number;
  proses: number;
  belumMulai: number;
  kosong: number;
  flaggedCoords: number;
  rataRataProgres: number | null;
}

export interface BspsDatasetSummary {
  datasetName: string;
  sumberUrl: string;
  apiMarkersUrl: string;
  tahun: number;
  provinsiId: number;
  kabkotaId: number;
  targetTahunan: number;
  totalUnit: number;
  selesaiCount: number;
  prosesCount: number;
  belumMulaiCount: number;
  belumDilaporkanCount: number;
  flaggedCoordCount: number;
  tanpaKecamatanCount: number;
  kecamatanAktifCount: number;
  rataRataProgresFisik: number;
  rataRataProgresTerlapor: number;
  persenSelesaiDariUnit: number;
  persenSelesaiDariTarget1000: number;
  persenTerdataDariTarget1000: number;
}

export interface BspsNormalizedBundle {
  summary: BspsDatasetSummary;
  perKecamatan: BspsKecamatanSummary[];
  units: BspsUnitRecord[];
  flaggedUnits: BspsUnitRecord[];
}

export const BSPS_SOURCE = {
  sumberUrl: "https://pkp.go.id/cek-penerima-bsps",
  apiMarkersUrl:
    "https://pkp.go.id/cek-penerima-bsps/markers?tahun=2026&provinsi_id=63&kabkota_id=6307",
  geojsonUrl: "/data/bsps-hst-2026.geojson",
  tahun: 2026,
  provinsiId: 63,
  kabkotaId: 6307,
} as const;

export const BSPS_SUMMARY: BspsDatasetSummary = {
  datasetName: "BSPS Hulu Sungai Tengah 2026",
  sumberUrl: BSPS_SOURCE.sumberUrl,
  apiMarkersUrl: BSPS_SOURCE.apiMarkersUrl,
  tahun: 2026,
  provinsiId: 63,
  kabkotaId: 6307,
  targetTahunan: 1000,
  totalUnit: 317,
  selesaiCount: 207,
  prosesCount: 9,
  belumMulaiCount: 96,
  belumDilaporkanCount: 5,
  flaggedCoordCount: 4,
  tanpaKecamatanCount: 0,
  kecamatanAktifCount: 10,
  rataRataProgresFisik: 66.15,
  rataRataProgresTerlapor: 67.21,
  persenSelesaiDariUnit: 65.3,
  persenSelesaiDariTarget1000: 20.7,
  persenTerdataDariTarget1000: 31.7,
};

export const BSPS_PER_KECAMATAN: BspsKecamatanSummary[] = [
  { kode: "630706", nama: "Barabai", ibuKota: "Barabai Timur", total: 27, selesai: 13, proses: 0, belumMulai: 11, kosong: 3, flaggedCoords: 0, rataRataProgres: 48.15 },
  { kode: "630702", nama: "Batu Benawa", ibuKota: "Pagat", total: 17, selesai: 0, proses: 0, belumMulai: 17, kosong: 0, flaggedCoords: 2, rataRataProgres: 0 },
  { kode: "630707", nama: "Batang Alai Selatan", ibuKota: "Birayang", total: 175, selesai: 169, proses: 4, belumMulai: 2, kosong: 0, flaggedCoords: 0, rataRataProgres: 97.26 },
  { kode: "630710", nama: "Batang Alai Timur", ibuKota: "Tandilang", total: 25, selesai: 20, proses: 3, belumMulai: 2, kosong: 0, flaggedCoords: 1, rataRataProgres: 83.6 },
  { kode: "630708", nama: "Batang Alai Utara", ibuKota: "Ilung", total: 5, selesai: 0, proses: 0, belumMulai: 5, kosong: 0, flaggedCoords: 0, rataRataProgres: 0 },
  { kode: "630709", nama: "Hantakan", ibuKota: "Hantakan", total: 0, selesai: 0, proses: 0, belumMulai: 0, kosong: 0, flaggedCoords: 0, rataRataProgres: null },
  { kode: "630701", nama: "Haruyan", ibuKota: "Haruyan", total: 9, selesai: 3, proses: 0, belumMulai: 5, kosong: 1, flaggedCoords: 0, rataRataProgres: 33.33 },
  { kode: "630703", nama: "Labuan Amas Selatan", ibuKota: "Pantai Hambawang Timur", total: 7, selesai: 0, proses: 0, belumMulai: 7, kosong: 0, flaggedCoords: 0, rataRataProgres: 0 },
  { kode: "630704", nama: "Labuan Amas Utara", ibuKota: "Kasarangan", total: 3, selesai: 0, proses: 0, belumMulai: 3, kosong: 0, flaggedCoords: 0, rataRataProgres: 0 },
  { kode: "630711", nama: "Limpasu", ibuKota: "Limpasu", total: 13, selesai: 2, proses: 2, belumMulai: 9, kosong: 0, flaggedCoords: 1, rataRataProgres: 20 },
  { kode: "630705", nama: "Pandawan", ibuKota: "Pandawan", total: 36, selesai: 0, proses: 0, belumMulai: 35, kosong: 1, flaggedCoords: 0, rataRataProgres: 0 },
];

export const BSPS_FLAGGED_UNITS: BspsUnitRecord[] = [
  {
    id: "a49e14f3-6ddb-413c-814d-8cf1964ee6d7",
    progresFisik: 0,
    status: "Belum Mulai",
    kecamatanKode: "630710",
    kecamatanNama: "Batang Alai Timur",
    tahun: 2026,
    lng: 115.515555,
    lat: 2.518999,
    plotLat: -2.518999,
    coordinateFlagged: true,
    catatanKoordinat: "lat positif (kemungkinan tanda minus hilang)",
  },
  {
    id: "38902e8b-c353-41b8-84eb-565d9154b7fb",
    progresFisik: 0,
    status: "Belum Mulai",
    kecamatanKode: "630702",
    kecamatanNama: "Batu Benawa",
    tahun: 2026,
    lng: 115.429388,
    lat: 2.581202,
    plotLat: -2.581202,
    coordinateFlagged: true,
    catatanKoordinat: "lat positif (kemungkinan tanda minus hilang)",
  },
  {
    id: "dfbfcbed-1689-4aca-ace7-8e074eaa4a24",
    progresFisik: 0,
    status: "Belum Mulai",
    kecamatanKode: "630702",
    kecamatanNama: "Batu Benawa",
    tahun: 2026,
    lng: 115.420176,
    lat: 2.621762,
    plotLat: -2.621762,
    coordinateFlagged: true,
    catatanKoordinat: "lat positif (kemungkinan tanda minus hilang)",
  },
  {
    id: "109375ba-f4fd-4f6e-83ab-3807af48aaca",
    progresFisik: 30,
    status: "Dalam Proses",
    kecamatanKode: "630711",
    kecamatanNama: "Limpasu",
    tahun: 2026,
    lng: 115.485222,
    lat: 2.474666,
    plotLat: -2.474666,
    coordinateFlagged: true,
    catatanKoordinat: "lat positif (kemungkinan tanda minus hilang)",
  },
];

const KEC_BY_CODE = new Map(KECAMATAN_HST.map((k) => [k.kode, k]));

function parseProgress(raw: unknown): number | null {
  if (raw === "" || raw === null || raw === undefined) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : null;
}

function classifyStatus(progres: number | null): BspsStatus {
  if (progres === null) return "Belum Dilaporkan";
  if (progres >= 100) return "Selesai";
  if (progres > 0) return "Dalam Proses";
  return "Belum Mulai";
}

export function getBspsPerKecamatanMap(): Record<string, number> {
  const map: Record<string, number> = {};
  for (const row of BSPS_PER_KECAMATAN) {
    map[row.kode] = row.rataRataProgres ?? 0;
  }
  return map;
}

export function parseBspsGeoJsonFeatures(geojson: unknown): BspsUnitRecord[] {
  if (!geojson || typeof geojson !== "object" || !("features" in geojson)) {
    return [];
  }
  const features = (geojson as { features?: unknown[] }).features;
  if (!Array.isArray(features)) return [];

  const result: BspsUnitRecord[] = [];
  for (const item of features) {
    if (!item || typeof item !== "object") continue;
    const f = item as {
      geometry?: { coordinates?: [number, number] };
      properties?: Record<string, unknown>;
    };
    const coords = f.geometry?.coordinates;
    const props = f.properties;
    if (!coords || coords.length < 2 || !props) continue;

    const [lng, lat] = coords;
    const kode = String(props.kecamatan_id ?? "");
    const kecInfo = KEC_BY_CODE.get(kode);
    const progresFisik = parseProgress(props.progres_fisik);
    const catatanKoordinat = String(props.catatan_koordinat ?? "").trim();
    const coordinateFlagged = Boolean(catatanKoordinat) || lat > 0;

    result.push({
      id: String(props.id ?? `${lat}-${lng}`),
      progresFisik,
      status: classifyStatus(progresFisik),
      kecamatanKode: kode,
      kecamatanNama: kecInfo?.nama ?? String(props.kecamatan ?? ""),
      tahun: Number(props.tahun ?? 2026),
      lng,
      lat,
      plotLat: lat > 0 ? -Math.abs(lat) : lat,
      coordinateFlagged,
      catatanKoordinat,
    });
  }
  return result;
}

export function buildBspsBundle(
  units: BspsUnitRecord[],
  tahun: number = BSPS_SOURCE.tahun,
): BspsNormalizedBundle {
  const perKecamatan: BspsKecamatanSummary[] = KECAMATAN_HST.map((kec) => {
    const items = units.filter((u) => u.kecamatanKode === kec.kode);
    const selesai = items.filter((u) => u.status === "Selesai").length;
    const proses = items.filter((u) => u.status === "Dalam Proses").length;
    const belumMulai = items.filter((u) => u.status === "Belum Mulai").length;
    const kosong = items.filter((u) => u.status === "Belum Dilaporkan").length;
    const flaggedCoords = items.filter((u) => u.coordinateFlagged).length;
    const sumProg = items.reduce((acc, u) => acc + (u.progresFisik ?? 0), 0);

    return {
      kode: kec.kode,
      nama: kec.nama,
      ibuKota: kec.ibuKota,
      total: items.length,
      selesai,
      proses,
      belumMulai,
      kosong,
      flaggedCoords,
      rataRataProgres:
        items.length > 0 ? Number((sumProg / items.length).toFixed(2)) : null,
    };
  });

  const totalUnit = units.length;
  const selesaiCount = units.filter((u) => u.status === "Selesai").length;
  const prosesCount = units.filter((u) => u.status === "Dalam Proses").length;
  const belumMulaiCount = units.filter((u) => u.status === "Belum Mulai").length;
  const belumDilaporkanCount = units.filter(
    (u) => u.status === "Belum Dilaporkan",
  ).length;
  const flaggedUnits = units.filter((u) => u.coordinateFlagged);
  const tanpaKecamatanCount = units.filter(
    (u) => !KEC_BY_CODE.has(u.kecamatanKode),
  ).length;
  const sumAllProgress = units.reduce(
    (acc, u) => acc + (u.progresFisik ?? 0),
    0,
  );
  const reportedCount = totalUnit - belumDilaporkanCount;
  const TARGET_TAHUNAN = 1000;

  const summary: BspsDatasetSummary = {
    datasetName: `BSPS Hulu Sungai Tengah ${tahun}`,
    sumberUrl: BSPS_SOURCE.sumberUrl,
    apiMarkersUrl: `https://pkp.go.id/cek-penerima-bsps/markers?tahun=${tahun}&provinsi_id=${BSPS_SOURCE.provinsiId}&kabkota_id=${BSPS_SOURCE.kabkotaId}`,
    tahun,
    provinsiId: BSPS_SOURCE.provinsiId,
    kabkotaId: BSPS_SOURCE.kabkotaId,
    targetTahunan: TARGET_TAHUNAN,
    totalUnit,
    selesaiCount,
    prosesCount,
    belumMulaiCount,
    belumDilaporkanCount,
    flaggedCoordCount: flaggedUnits.length,
    tanpaKecamatanCount,
    kecamatanAktifCount: perKecamatan.filter((k) => k.total > 0).length,
    rataRataProgresFisik:
      totalUnit > 0 ? Number((sumAllProgress / totalUnit).toFixed(2)) : 0,
    rataRataProgresTerlapor:
      reportedCount > 0
        ? Number((sumAllProgress / reportedCount).toFixed(2))
        : 0,
    persenSelesaiDariUnit:
      totalUnit > 0 ? Number(((selesaiCount / totalUnit) * 100).toFixed(2)) : 0,
    persenSelesaiDariTarget1000: Number(
      ((selesaiCount / TARGET_TAHUNAN) * 100).toFixed(2),
    ),
    persenTerdataDariTarget1000: Number(
      ((totalUnit / TARGET_TAHUNAN) * 100).toFixed(2),
    ),
  };

  return {
    summary,
    perKecamatan,
    units,
    flaggedUnits,
  };
}

/* ---------- Sinkronisasi live dari API marker PKP ---------- */

/** Nilai filter `progres_fisik` yang dikenal API marker PKP */
export const PKP_PROGRESS_FILTERS = [0, 30, 100] as const;
export type PkpProgressFilter = (typeof PKP_PROGRESS_FILTERS)[number];

/**
 * Endpoint marker PKP hanya mengembalikan `id`, `lat`, `long`. Progres dan kecamatan
 * dipulihkan dari filter server PKP sendiri (`progres_fisik`, `kecamatan_id`) dan dari
 * snapshot lokal untuk id yang sudah dikenal.
 */
export interface PkpLiveSources {
  /** Payload marker tanpa filter progres/kecamatan */
  all: unknown;
  /**
   * Payload marker per filter progres. Null bila filter gagal diambil: progres id yang
   * dikenal lalu diambil dari snapshot, dan id baru dianggap belum dilaporkan.
   */
  progress: Record<PkpProgressFilter, unknown> | null;
  /** Payload marker per kode kecamatan; hanya diperlukan bila ada id baru di luar snapshot */
  kecamatan?: Record<string, unknown>;
}

export interface BspsLiveDiff {
  /** Id ada di PKP tetapi belum ada di snapshot */
  baru: number;
  /** Id ada di snapshot tetapi sudah tidak ada di PKP */
  hilang: number;
  /** Id yang koordinatnya berbeda dari snapshot */
  bergeser: number;
  /** Id baru yang kecamatannya tidak dapat ditentukan */
  tanpaKecamatan: number;
}

export interface BspsLiveMergeResult {
  bundle: BspsNormalizedBundle;
  diff: BspsLiveDiff;
}

interface RawMarker {
  id: string;
  lat: number;
  lng: number;
}

const COORD_EPSILON = 1e-6;

/** Mengambil daftar marker dari payload `{ data: [...] }` atau array langsung. */
export function extractPkpMarkers(payload: unknown): RawMarker[] {
  const list = Array.isArray(payload)
    ? payload
    : payload &&
        typeof payload === "object" &&
        "data" in payload &&
        Array.isArray((payload as { data: unknown[] }).data)
      ? (payload as { data: unknown[] }).data
      : [];

  const markers: RawMarker[] = [];
  for (const rawItem of list) {
    if (!rawItem || typeof rawItem !== "object") continue;
    const item = rawItem as Record<string, unknown>;
    const lat = Number(item.lat ?? item.latitude);
    const lng = Number(item.long ?? item.lng ?? item.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    markers.push({ id: String(item.id ?? `${lat}-${lng}`), lat, lng });
  }
  return markers;
}

const idSet = (payload: unknown): Set<string> =>
  new Set(extractPkpMarkers(payload).map((m) => m.id));

/**
 * Menggabungkan marker live PKP dengan snapshot lokal menjadi bundel lengkap.
 * Mengembalikan null bila payload `all` kosong/tidak dikenali.
 */
export function mergeLiveMarkers(
  sources: PkpLiveSources,
  baseUnits: BspsUnitRecord[],
  tahun: number = BSPS_SOURCE.tahun,
): BspsLiveMergeResult | null {
  const live = extractPkpMarkers(sources.all);
  if (live.length === 0) return null;

  const base = new Map(baseUnits.map((u) => [u.id, u]));

  const progressById = new Map<string, PkpProgressFilter>();
  if (sources.progress) {
    for (const level of PKP_PROGRESS_FILTERS) {
      for (const id of idSet(sources.progress[level])) {
        progressById.set(id, level);
      }
    }
  }

  const kecamatanByNewId = new Map<string, string>();
  for (const [kode, payload] of Object.entries(sources.kecamatan ?? {})) {
    for (const id of idSet(payload)) kecamatanByNewId.set(id, kode);
  }

  const diff: BspsLiveDiff = { baru: 0, hilang: 0, bergeser: 0, tanpaKecamatan: 0 };
  const liveIds = new Set<string>();
  const units: BspsUnitRecord[] = [];

  for (const marker of live) {
    if (liveIds.has(marker.id)) continue;
    liveIds.add(marker.id);

    const known = base.get(marker.id);
    if (!known) diff.baru += 1;
    else if (
      Math.abs(known.lat - marker.lat) > COORD_EPSILON ||
      Math.abs(known.lng - marker.lng) > COORD_EPSILON
    ) {
      diff.bergeser += 1;
    }

    const progresFisik: number | null = sources.progress
      ? (progressById.get(marker.id) ?? null)
      : (known?.progresFisik ?? null);

    const kecamatanKode =
      known?.kecamatanKode ?? kecamatanByNewId.get(marker.id) ?? "";
    const kecInfo = KEC_BY_CODE.get(kecamatanKode);
    if (!known && !kecInfo) diff.tanpaKecamatan += 1;

    const lat = marker.lat;
    const coordinateFlagged = lat > 0 || Boolean(known?.catatanKoordinat);

    units.push({
      id: marker.id,
      progresFisik,
      status: classifyStatus(progresFisik),
      kecamatanKode,
      kecamatanNama: kecInfo?.nama ?? known?.kecamatanNama ?? "Tidak diketahui",
      tahun,
      lng: marker.lng,
      lat,
      plotLat: lat > 0 ? -Math.abs(lat) : lat,
      coordinateFlagged,
      catatanKoordinat: coordinateFlagged
        ? known?.catatanKoordinat ||
          "lat positif (kemungkinan tanda minus hilang)"
        : "",
    });
  }

  diff.hilang = baseUnits.filter((u) => !liveIds.has(u.id)).length;

  return { bundle: buildBspsBundle(units, tahun), diff };
}
