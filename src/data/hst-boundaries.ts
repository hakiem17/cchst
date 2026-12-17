/**
 * Batas wilayah administrasi Kabupaten Hulu Sungai Tengah.
 * Sumber: berkas GeoJSON Bidang Data dan Statistik Diskominfo SP HST
 * (desa_hst.geojson — 169 desa/kelurahan; map.json — 11 kecamatan), diringkas
 * ke public/data/hst-desa.geojson dan public/data/hst-kecamatan.geojson
 * (koordinat dibulatkan 5 desimal ≈ 1 m, properti dipangkas).
 */

export const HST_KECAMATAN_GEOJSON_URL = "/data/hst-kecamatan.geojson";
export const HST_DESA_GEOJSON_URL = "/data/hst-desa.geojson";

/**
 * Kotak pembatas seluruh Kab. HST [[lat selatan, lng barat], [lat utara, lng timur]],
 * dihitung dari batas desa resmi lalu dibulatkan keluar. Dipakai untuk mengunci
 * kamera peta agar tetap berfokus di Hulu Sungai Tengah.
 */
export const HST_BOUNDS: [[number, number], [number, number]] = [
  [-2.783, 115.154],
  [-2.452, 115.822],
];

export interface KecamatanBoundaryProps {
  /** Kode sama dengan KECAMATAN_HST.kode (mis. "630706") */
  kode: string;
  nama: string;
}

export interface DesaBoundaryProps {
  kode: string;
  nama: string;
  kecamatan: string;
  kecamatanKode: string;
  tipe: "Desa" | "Kelurahan";
}

type Position = [number, number];
type Ring = Position[];

export type BoundaryGeometry =
  | { type: "Polygon"; coordinates: Ring[] }
  | { type: "MultiPolygon"; coordinates: Ring[][] };

export interface BoundaryFeature<P> {
  type: "Feature";
  properties: P;
  geometry: BoundaryGeometry;
}

export interface BoundaryCollection<P> {
  type: "FeatureCollection";
  features: BoundaryFeature<P>[];
}

export interface UnitLocation {
  /** Kecamatan yang memuat titik menurut batas resmi; null bila di luar Kab. HST */
  kecamatan: KecamatanBoundaryProps | null;
  /** Desa/kelurahan yang memuat titik menurut batas resmi */
  desa: DesaBoundaryProps | null;
}

export type HstLocator = (lng: number, lat: number) => UnitLocation;

const polygonsOf = (geometry: BoundaryGeometry): Ring[][] =>
  geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;

const isInsideRing = (lng: number, lat: number, ring: Ring): boolean => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const crosses =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
};

const isInsidePolygon = (lng: number, lat: number, rings: Ring[]): boolean => {
  const [outer, ...holes] = rings;
  if (!outer || !isInsideRing(lng, lat, outer)) return false;
  return !holes.some((hole) => isInsideRing(lng, lat, hole));
};

interface IndexedFeature<P> {
  props: P;
  polygons: Ring[][];
  bbox: [number, number, number, number];
}

const indexFeatures = <P>(
  collection: BoundaryCollection<P>,
): IndexedFeature<P>[] =>
  collection.features.map((feature) => {
    const polygons = polygonsOf(feature.geometry);
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const polygon of polygons) {
      for (const [x, y] of polygon[0] ?? []) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    return { props: feature.properties, polygons, bbox: [minX, minY, maxX, maxY] };
  });

const findContaining = <P>(
  index: IndexedFeature<P>[],
  lng: number,
  lat: number,
): P | null => {
  for (const item of index) {
    const [minX, minY, maxX, maxY] = item.bbox;
    if (lng < minX || lng > maxX || lat < minY || lat > maxY) continue;
    if (item.polygons.some((rings) => isInsidePolygon(lng, lat, rings))) {
      return item.props;
    }
  }
  return null;
};

/** Membuat fungsi pencari kecamatan & desa dari sebuah koordinat (lng, lat). */
export const buildHstLocator = (
  kecamatan: BoundaryCollection<KecamatanBoundaryProps>,
  desa: BoundaryCollection<DesaBoundaryProps>,
): HstLocator => {
  const kecamatanIndex = indexFeatures(kecamatan);
  const desaIndex = indexFeatures(desa);
  return (lng, lat) => ({
    kecamatan: findContaining(kecamatanIndex, lng, lat),
    desa: findContaining(desaIndex, lng, lat),
  });
};
