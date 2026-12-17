export type CkgStatus = "Tercapai" | "Belum Tercapai";

export interface PuskesmasCkgRecord {
  no: number;
  nama: string;
  kecamatanKode: string;
  kecamatanNama: string;
  totalSasaran: number;
  targetDesember: number;
  totalPelayanan: number;
  persen: number;
  status: CkgStatus;
}

export interface KesehatanCkgDataset {
  judul: string;
  instansi: string;
  sumber: string;
  terakhirDiperbarui: string;
  targetPersenDesember: number;
  totalSasaran: number;
  totalTargetDesember: number;
  totalPelayanan: number;
  persenCapaian: number;
  status: CkgStatus;
  puskesmas: PuskesmasCkgRecord[];
}

/**
 * DATA RESMI: Capaian Pelaksanaan Cek Kesehatan Gratis (CKG)
 * Sumber: Dinas Kesehatan Kabupaten Hulu Sungai Tengah (Sehat IndonesiaKu)
 * Update Terakhir: 03 Desember 2026 pukul 22.00
 */
export const DATA_CKG_HST: KesehatanCkgDataset = {
  judul: "Data Capaian Pelaksanaan Cek Kesehatan Gratis",
  instansi: "Dinas Kesehatan Kabupaten Hulu Sungai Tengah",
  sumber: "Sehat IndonesiaKu",
  terakhirDiperbarui: "03 Desember 2026 pukul 22.00",
  targetPersenDesember: 46,
  totalSasaran: 276154,
  totalTargetDesember: 127031,
  totalPelayanan: 101031,
  persenCapaian: 36.59,
  status: "Belum Tercapai",
  puskesmas: [
    {
      no: 1,
      nama: "Puskesmas Awang Besar",
      kecamatanKode: "630706",
      kecamatanNama: "Barabai",
      totalSasaran: 10566,
      targetDesember: 4860,
      totalPelayanan: 7634,
      persen: 72.3,
      status: "Tercapai",
    },
    {
      no: 2,
      nama: "Puskesmas Haruyan",
      kecamatanKode: "630701",
      kecamatanNama: "Haruyan",
      totalSasaran: 15533,
      targetDesember: 7145,
      totalPelayanan: 9457,
      persen: 60.9,
      status: "Tercapai",
    },
    {
      no: 3,
      nama: "Puskesmas Sungai Buluh",
      kecamatanKode: "630704",
      kecamatanNama: "Labuan Amas Utara",
      totalSasaran: 13287,
      targetDesember: 6112,
      totalPelayanan: 6921,
      persen: 52.1,
      status: "Tercapai",
    },
    {
      no: 4,
      nama: "Puskesmas Kalibaru",
      kecamatanKode: "630702",
      kecamatanNama: "Batu Benawa",
      totalSasaran: 9775,
      targetDesember: 4497,
      totalPelayanan: 4569,
      persen: 46.7,
      status: "Tercapai",
    },
    {
      no: 5,
      nama: "Puskesmas Batu Tangga",
      kecamatanKode: "630710",
      kecamatanNama: "Batang Alai Timur",
      totalSasaran: 4586,
      targetDesember: 2110,
      totalPelayanan: 2122,
      persen: 46.3,
      status: "Tercapai",
    },
    {
      no: 6,
      nama: "Puskesmas Pantai Hambawang",
      kecamatanKode: "630703",
      kecamatanNama: "Labuan Amas Selatan",
      totalSasaran: 17839,
      targetDesember: 8206,
      totalPelayanan: 7363,
      persen: 41.3,
      status: "Belum Tercapai",
    },
    {
      no: 7,
      nama: "Puskesmas Birayang",
      kecamatanKode: "630707",
      kecamatanNama: "Batang Alai Selatan",
      totalSasaran: 14443,
      targetDesember: 6644,
      totalPelayanan: 5914,
      persen: 40.9,
      status: "Belum Tercapai",
    },
    {
      no: 8,
      nama: "Puskesmas Pagat",
      kecamatanKode: "630702",
      kecamatanNama: "Batu Benawa",
      totalSasaran: 11416,
      targetDesember: 5251,
      totalPelayanan: 4379,
      persen: 38.4,
      status: "Belum Tercapai",
    },
    {
      no: 9,
      nama: "Puskesmas Kambat Utara",
      kecamatanKode: "630705",
      kecamatanNama: "Pandawan",
      totalSasaran: 15076,
      targetDesember: 6935,
      totalPelayanan: 5715,
      persen: 37.9,
      status: "Belum Tercapai",
    },
    {
      no: 10,
      nama: "Puskesmas Barikin",
      kecamatanKode: "630701",
      kecamatanNama: "Haruyan",
      totalSasaran: 7443,
      targetDesember: 3424,
      totalPelayanan: 2598,
      persen: 34.9,
      status: "Belum Tercapai",
    },
    {
      no: 11,
      nama: "Puskesmas Limpasu",
      kecamatanKode: "630711",
      kecamatanNama: "Limpasu",
      totalSasaran: 11603,
      targetDesember: 5337,
      totalPelayanan: 3884,
      persen: 33.5,
      status: "Belum Tercapai",
    },
    {
      no: 12,
      nama: "Puskesmas Kubur Jawa",
      kecamatanKode: "630707",
      kecamatanNama: "Batang Alai Selatan",
      totalSasaran: 10592,
      targetDesember: 4872,
      totalPelayanan: 3375,
      persen: 31.9,
      status: "Belum Tercapai",
    },
    {
      no: 13,
      nama: "Puskesmas Barabai",
      kecamatanKode: "630706",
      kecamatanNama: "Barabai",
      totalSasaran: 46589,
      targetDesember: 21431,
      totalPelayanan: 13807,
      persen: 29.6,
      status: "Belum Tercapai",
    },
    {
      no: 14,
      nama: "Puskesmas Tandilang",
      kecamatanKode: "630710",
      kecamatanNama: "Batang Alai Timur",
      totalSasaran: 3045,
      targetDesember: 1401,
      totalPelayanan: 881,
      persen: 28.9,
      status: "Belum Tercapai",
    },
    {
      no: 15,
      nama: "Puskesmas Durian Gantang",
      kecamatanKode: "630703",
      kecamatanNama: "Labuan Amas Selatan",
      totalSasaran: 13255,
      targetDesember: 6097,
      totalPelayanan: 3814,
      persen: 28.8,
      status: "Belum Tercapai",
    },
    {
      no: 16,
      nama: "Puskesmas Ilung",
      kecamatanKode: "630708",
      kecamatanNama: "Batang Alai Utara",
      totalSasaran: 19668,
      targetDesember: 9047,
      totalPelayanan: 5554,
      persen: 28.2,
      status: "Belum Tercapai",
    },
    {
      no: 17,
      nama: "Puskesmas Kasarangan",
      kecamatanKode: "630704",
      kecamatanNama: "Labuan Amas Utara",
      totalSasaran: 16309,
      targetDesember: 7502,
      totalPelayanan: 4588,
      persen: 28.1,
      status: "Belum Tercapai",
    },
    {
      no: 18,
      nama: "Puskesmas Hantakan",
      kecamatanKode: "630709",
      kecamatanNama: "Hantakan",
      totalSasaran: 13487,
      targetDesember: 6204,
      totalPelayanan: 3283,
      persen: 24.3,
      status: "Belum Tercapai",
    },
    {
      no: 19,
      nama: "Puskesmas Pandawan",
      kecamatanKode: "630705",
      kecamatanNama: "Pandawan",
      totalSasaran: 21642,
      targetDesember: 9955,
      totalPelayanan: 5173,
      persen: 23.9,
      status: "Belum Tercapai",
    },
  ],
};

/**
 * Menghitung agregasi resmi capaian CKG (%) per kecamatan (tertimbang berdasarkan total sasaran & pelayanan Puskesmas).
 */
export function getCkgPerKecamatanMap(): Record<string, number> {
  const agg = new Map<string, { sasaran: number; pelayanan: number }>();

  for (const row of DATA_CKG_HST.puskesmas) {
    const prev = agg.get(row.kecamatanKode) ?? { sasaran: 0, pelayanan: 0 };
    agg.set(row.kecamatanKode, {
      sasaran: prev.sasaran + row.totalSasaran,
      pelayanan: prev.pelayanan + row.totalPelayanan,
    });
  }

  const result: Record<string, number> = {};
  for (const [kode, { sasaran, pelayanan }] of agg.entries()) {
    result[kode] =
      sasaran > 0 ? Number(((pelayanan / sasaran) * 100).toFixed(2)) : 0;
  }
  return result;
}
