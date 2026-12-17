/**
 * Detail per titik penerima BSPS dari API resmi PKP:
 * https://pkp.go.id/cek-penerima-bsps/detail/{id}
 *
 * Catatan privasi: PKP sudah menyamarkan nama, NIK, dan No. KK di sumbernya
 * (mis. "MU*****", "6307**********76"). Nilai tersebut diteruskan apa adanya
 * dan TIDAK boleh dibuka kembali atau dilengkapi dari sumber lain.
 */

export const PKP_DETAIL_BASE =
  "https://pkp.go.id/cek-penerima-bsps/detail" as const;

/** Host foto yang diizinkan — selain ini diabaikan agar API tidak meneruskan URL sembarang. */
const ALLOWED_PHOTO_HOSTS = new Set(["storage.pkp.go.id"]);

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type BspsPhotoStage = "verifikasi" | "30%" | "100%";

export interface BspsPhoto {
  key: string;
  label: string;
  stage: BspsPhotoStage;
  url: string;
}

export interface BspsUnitDetail {
  id: string;
  /** Sudah disamarkan oleh PKP */
  nama: string | null;
  statusLabel: string | null;
  nik: string | null;
  noKk: string | null;
  alamat: string | null;
  desa: string | null;
  kecamatan: string | null;
  kabkota: string | null;
  provinsi: string | null;
  progresFisik: string | null;
  photos: BspsPhoto[];
}

export const isValidBspsId = (value: string): boolean =>
  UUID_PATTERN.test(value);

const asText = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
};

const asStage = (value: unknown): BspsPhotoStage | null =>
  value === "verifikasi" || value === "30%" || value === "100%"
    ? value
    : null;

const asAllowedPhotoUrl = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    if (!ALLOWED_PHOTO_HOSTS.has(url.hostname)) return null;
    return url.href;
  } catch {
    return null;
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Menormalkan payload `{ success, data }` dari PKP menjadi bentuk yang stabil.
 * Mengembalikan null bila payload tidak sesuai harapan.
 */
export function normalizePkpDetailPayload(
  payload: unknown,
): BspsUnitDetail | null {
  if (!isRecord(payload) || payload.success !== true) return null;
  const data = payload.data;
  if (!isRecord(data)) return null;

  const id = asText(data.id);
  if (!id || !isValidBspsId(id)) return null;

  const rawPhotos = Array.isArray(data.photos) ? data.photos : [];
  const photos: BspsPhoto[] = [];
  for (const raw of rawPhotos) {
    if (!isRecord(raw)) continue;
    const url = asAllowedPhotoUrl(raw.url);
    const stage = asStage(raw.stage);
    const key = asText(raw.key);
    if (!url || !stage || !key) continue;
    photos.push({ key, label: asText(raw.label) ?? key, stage, url });
  }

  return {
    id,
    nama: asText(data.nama),
    statusLabel: asText(data.status_label),
    nik: asText(data.nik),
    noKk: asText(data.no_kk),
    alamat: asText(data.alamat),
    desa: asText(data.desa),
    kecamatan: asText(data.kecamatan),
    kabkota: asText(data.kabkota),
    provinsi: asText(data.provinsi),
    progresFisik: asText(data.progres_fisik),
    photos,
  };
}
