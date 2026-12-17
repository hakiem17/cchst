export interface KecamatanHST {
  kode: string;
  nama: string;
  ibuKota: string;
  jumlahDesaKelurahan: number;
}

/**
 * Daftar 11 Kecamatan di Kabupaten Hulu Sungai Tengah, Kalimantan Selatan.
 * Digunakan untuk filter wilayah dan grafik sebaran capaian pada Dashboard Command Center.
 */
export const KECAMATAN_HST: KecamatanHST[] = [
  { kode: "630706", nama: "Barabai", ibuKota: "Barabai Timur", jumlahDesaKelurahan: 18 },
  { kode: "630702", nama: "Batu Benawa", ibuKota: "Pagat", jumlahDesaKelurahan: 14 },
  { kode: "630707", nama: "Batang Alai Selatan", ibuKota: "Birayang", jumlahDesaKelurahan: 19 },
  { kode: "630710", nama: "Batang Alai Timur", ibuKota: "Tandilang", jumlahDesaKelurahan: 11 },
  { kode: "630708", nama: "Batang Alai Utara", ibuKota: "Ilung", jumlahDesaKelurahan: 14 },
  { kode: "630709", nama: "Hantakan", ibuKota: "Hantakan", jumlahDesaKelurahan: 12 },
  { kode: "630701", nama: "Haruyan", ibuKota: "Haruyan", jumlahDesaKelurahan: 17 },
  { kode: "630703", nama: "Labuan Amas Selatan", ibuKota: "Pantai Hambawang Timur", jumlahDesaKelurahan: 18 },
  { kode: "630704", nama: "Labuan Amas Utara", ibuKota: "Kasarangan", jumlahDesaKelurahan: 16 },
  { kode: "630711", nama: "Limpasu", ibuKota: "Limpasu", jumlahDesaKelurahan: 9 },
  { kode: "630705", nama: "Pandawan", ibuKota: "Pandawan", jumlahDesaKelurahan: 21 },
];

export const TOTAL_DESA_KELURAHAN_HST = KECAMATAN_HST.reduce(
  (sum, item) => sum + item.jumlahDesaKelurahan,
  0,
);
