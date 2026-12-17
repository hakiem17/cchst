/**
 * Bundel BSPS lengkap yang dibangun dari GeoJSON mentah (bsps-hst-2026.json).
 * HANYA untuk sisi server (route handler): mengimpor file ±7.000 baris ini dari
 * komponen klien akan membengkakkan bundel JS. Klien memakai "@/data/bsps-summary".
 */
import rawGeoJson from "@/data/bsps-hst-2026.json";
import {
  BSPS_FLAGGED_UNITS,
  BSPS_PER_KECAMATAN,
  BSPS_SOURCE,
  BSPS_SUMMARY,
  buildBspsBundle,
  parseBspsGeoJsonFeatures,
  type BspsDatasetSummary,
} from "@/data/bsps-summary";

export const BSPS_LOCAL_BUNDLE = buildBspsBundle(
  parseBspsGeoJsonFeatures(rawGeoJson),
  BSPS_SOURCE.tahun,
);

export const BSPS_UNITS = BSPS_LOCAL_BUNDLE.units;

const SNAPSHOT_FIELDS: (keyof BspsDatasetSummary)[] = [
  "totalUnit",
  "selesaiCount",
  "prosesCount",
  "belumMulaiCount",
  "belumDilaporkanCount",
  "flaggedCoordCount",
  "kecamatanAktifCount",
  "rataRataProgresFisik",
  "rataRataProgresTerlapor",
];

/**
 * Peringatan saat development bila snapshot tertanam di bsps-summary.ts tidak lagi
 * sama dengan hasil hitung dari GeoJSON (mis. GeoJSON diperbarui tetapi snapshot belum).
 */
function warnIfSnapshotDrifted(): void {
  if (process.env.NODE_ENV === "production") return;

  const drifted = SNAPSHOT_FIELDS.filter(
    (field) => BSPS_LOCAL_BUNDLE.summary[field] !== BSPS_SUMMARY[field],
  );
  const perKecamatanDrifted = BSPS_LOCAL_BUNDLE.perKecamatan.some((row) => {
    const snapshot = BSPS_PER_KECAMATAN.find((s) => s.kode === row.kode);
    return (
      !snapshot ||
      snapshot.total !== row.total ||
      snapshot.rataRataProgres !== row.rataRataProgres
    );
  });
  const flaggedDrifted =
    BSPS_LOCAL_BUNDLE.flaggedUnits.length !== BSPS_FLAGGED_UNITS.length;

  if (drifted.length > 0 || perKecamatanDrifted || flaggedDrifted) {
    console.warn(
      "[bsps] Snapshot di src/data/bsps-summary.ts berbeda dari bsps-hst-2026.json" +
        (drifted.length > 0 ? ` (kolom: ${drifted.join(", ")})` : "") +
        ". Perbarui BSPS_SUMMARY / BSPS_PER_KECAMATAN / BSPS_FLAGGED_UNITS.",
    );
  }
}

warnIfSnapshotDrifted();
