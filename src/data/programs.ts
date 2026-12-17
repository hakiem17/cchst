import { DATA_CKG_HST, getCkgPerKecamatanMap } from "@/data/kesehatan-ckg";
import { BSPS_SUMMARY, getBspsPerKecamatanMap } from "@/data/bsps-summary";

export type ProgramSector =
  | "Kesejahteraan"
  | "Pendidikan"
  | "Tata Kelola"
  | "Kesehatan"
  | "Infrastruktur"
  | "Pertanian";

export interface ProgramIndicator {
  id: string;
  label: string;
  target: string;
  realisasi: string | null;
  satuan: string;
}

export interface ProgramKecamatanMetric {
  kecamatanKode: string;
  capaian: number | null;
  realisasiLabel: string | null;
}

export interface PriorityProgram {
  /** Nomor urut program (1–7) */
  no: number;
  /** Kunci tab URL (?tab=tab1 s.d. ?tab=tab7) */
  tabKey: `tab${1 | 2 | 3 | 4 | 5 | 6 | 7}`;
  /** ID jangkar halaman landing & slug URL dashboard */
  id: string;
  slug: string;
  /** Judul program kerja prioritas */
  judul: string;
  /** Label singkat untuk tab navigasi dashboard */
  labelSingkat: string;
  /** Penanda apabila judul masih placeholder dan perlu konfirmasi infografis resmi */
  isPlaceholderTitle?: boolean;
  /** Ringkasan target utama program */
  deskripsi: string;
  /** Sektor tematik untuk filter dashboard */
  sektor: ProgramSector;
  /** Perangkat Daerah (OPD) pengampu utama */
  opdPengampu: string;
  /** Target kuantitatif / kualitatif ringkas */
  targetUtama: string;
  /**
   * Angka capaian resmi 0–100 (contoh: 57.6).
   * Biarkan `null` bila data resmi belum diisi — UI akan menampilkan "Belum diisi".
   */
  capaian: number | null;
  /** Ringkasan realisasi teks resmi (mis. "576 dari 1.000 unit"), null jika belum diisi */
  realisasiRingkas: string | null;
  /** Tanggal pembaruan data resmi (ISO string atau null jika belum ada) */
  terakhirDiperbarui: string | null;
  /** Warna aksen resmi kartu program */
  warna: string;
  /** Warna teks kontras di atas warna aksen */
  teks: string;
  /** Rincian indikator kinerja untuk halaman detail dashboard */
  indikator: ProgramIndicator[];
  /** Data capaian resmi per kecamatan (jika sudah tersedia dari OPD) */
  perKecamatanResmi?: Record<string, number>;
  /**
   * Data simulasi pratinjau (HANYA aktif bila pengguna menyalakan sakelar "Mode Pratinjau Simulasi"
   * untuk kebutuhan presentasi UI — tidak pernah ditampilkan sebagai data resmi).
   */
  simulasiPratinjau: {
    capaian: number;
    realisasiRingkas: string;
    indikatorRealisasi: string[];
    perKecamatan: Record<string, number>;
  };
}

/**
 * SUMBER DATA TUNGGAL (Single Source of Truth)
 * Data ini dibaca secara seragam oleh:
 * 1. Adegan 3D WebGL (HeroScene3D)
 * 2. Grid 7 Program Prioritas di Landing Page
 * 3. Halaman Dashboard Interaktif & Detail Program
 * 4. Endpoint JSON /api/programs
 */
export const PRIORITY_PROGRAMS: PriorityProgram[] = [
  {
    no: 1,
    tabKey: "tab1",
    id: "program-1",
    slug: "menyala-warganya",
    judul: "Menyala Warganya!",
    labelSingkat: "Bedah Rumah (BSPS)",
    deskripsi: "Melakukan 1.000 bedah rumah / tahun.",
    sektor: "Kesejahteraan",
    opdPengampu: "Dinas Perumahan Rakyat dan Kawasan Permukiman",
    targetUtama: `1.000 unit / tahun · ${BSPS_SUMMARY.totalUnit} unit BSPS 2026 terdata di ${BSPS_SUMMARY.kecamatanAktifCount} kecamatan`,
    capaian: BSPS_SUMMARY.rataRataProgresFisik,
    realisasiRingkas: `${BSPS_SUMMARY.selesaiCount} selesai (100%), ${BSPS_SUMMARY.prosesCount} proses (30%), ${BSPS_SUMMARY.belumMulaiCount} belum mulai dari ${BSPS_SUMMARY.totalUnit} unit BSPS 2026`,
    terakhirDiperbarui: "pkp.go.id · Cek Penerima BSPS 2026 (317 unit)",
    warna: "#F5B800",
    teks: "#0b1d3a",
    indikator: [
      {
        id: "p1-verifikasi",
        label: "Unit BSPS 2026 terdata (titik koordinat spasial)",
        target: "1.000",
        realisasi: `${BSPS_SUMMARY.totalUnit} (${BSPS_SUMMARY.persenTerdataDariTarget1000.toLocaleString("id-ID")}%)`,
        satuan: "unit",
      },
      {
        id: "p1-selesai",
        label: "Unit BSPS selesai 100% fisik (dari 317 terdata / 1.000 target tahunan)",
        target: "1.000",
        realisasi: `${BSPS_SUMMARY.selesaiCount} (${BSPS_SUMMARY.persenSelesaiDariUnit.toLocaleString("id-ID")}% BSPS)`,
        satuan: "unit",
      },
      {
        id: "p1-proses",
        label: "Unit dalam proses (30% fisik) & belum mulai (0% fisik)",
        target: "0 tersisa",
        realisasi: `${BSPS_SUMMARY.prosesCount} proses · ${BSPS_SUMMARY.belumMulaiCount} belum mulai · ${BSPS_SUMMARY.belumDilaporkanCount} kosong`,
        satuan: "unit",
      },
    ],
    perKecamatanResmi: getBspsPerKecamatanMap(),
    simulasiPratinjau: {
      capaian: BSPS_SUMMARY.rataRataProgresFisik,
      realisasiRingkas: `${BSPS_SUMMARY.selesaiCount} selesai (100%) dari ${BSPS_SUMMARY.totalUnit} unit BSPS 2026 (data resmi GeoJSON)`,
      indikatorRealisasi: [
        `${BSPS_SUMMARY.totalUnit} (${BSPS_SUMMARY.persenTerdataDariTarget1000.toLocaleString("id-ID")}%)`,
        `${BSPS_SUMMARY.selesaiCount} (${BSPS_SUMMARY.persenSelesaiDariUnit.toLocaleString("id-ID")}% BSPS)`,
        `${BSPS_SUMMARY.prosesCount} proses · ${BSPS_SUMMARY.belumMulaiCount} belum mulai · ${BSPS_SUMMARY.belumDilaporkanCount} kosong`,
      ],
      perKecamatan: getBspsPerKecamatanMap(),
    },
  },
  {
    no: 2,
    tabKey: "tab2",
    id: "program-2",
    slug: "menyala-anak-mudanya",
    judul: "Menyala Anak Mudanya!",
    labelSingkat: "Beasiswa Santri",
    deskripsi: "Memberikan beasiswa 1.000 santri.",
    sektor: "Pendidikan",
    opdPengampu: "Dinas Pendidikan & Bagian Kesejahteraan Rakyat",
    targetUtama: "1.000 penerima beasiswa santri",
    capaian: null,
    realisasiRingkas: null,
    terakhirDiperbarui: null,
    warna: "#C62828",
    teks: "#ffffff",
    indikator: [
      {
        id: "p2-pendaftar",
        label: "Pendataan & seleksi calon penerima beasiswa",
        target: "1.000",
        realisasi: null,
        satuan: "santri",
      },
      {
        id: "p2-penyaluran",
        label: "Penyaluran beasiswa santri tersalurkan",
        target: "1.000",
        realisasi: null,
        satuan: "santri",
      },
    ],
    simulasiPratinjau: {
      capaian: 74.5,
      realisasiRingkas: "745 dari 1.000 santri (simulasi)",
      indikatorRealisasi: ["980", "745"],
      perKecamatan: {
        "630706": 91,
        "630702": 76,
        "630707": 73,
        "630709": 61,
        "630708": 75,
        "630710": 63,
        "630701": 79,
        "630703": 78,
        "630704": 71,
        "630711": 68,
        "630705": 84,
      },
    },
  },
  {
    no: 3,
    tabKey: "tab3",
    id: "program-3",
    slug: "menyala-kesejahteraannya",
    judul: "Menyala Kesejahteraannya!",
    labelSingkat: "Intervensi Kemiskinan",
    deskripsi:
      "Program intervensi penurunan dan penanggulangan kemiskinan secara terpadu di Kabupaten Hulu Sungai Tengah.",
    sektor: "Kesejahteraan",
    opdPengampu: "Dinas Sosial PPKB PPPA & Bappelitbangda HST",
    targetUtama: "Intervensi terpadu keluarga miskin & kemiskinan ekstrem Kab. HST",
    capaian: null,
    realisasiRingkas: null,
    terakhirDiperbarui: null,
    warna: "#0B6FB8",
    teks: "#ffffff",
    indikator: [
      {
        id: "p3-pendataan",
        label: "Verifikasi & pemutakhiran data keluarga sasaran (DTKS / P3KE)",
        target: "100",
        realisasi: null,
        satuan: "% sasaran",
      },
      {
        id: "p3-intervensi",
        label: "Keluarga miskin penerima paket bantuan & pemberdayaan terpadu",
        target: "Sesuai target tahunan",
        realisasi: null,
        satuan: "KK",
      },
      {
        id: "p3-ekstrem",
        label: "Penanganan kemiskinan ekstrem lintas OPD di 11 kecamatan",
        target: "100",
        realisasi: null,
        satuan: "% tertangani",
      },
    ],
    simulasiPratinjau: {
      capaian: 71.4,
      realisasiRingkas: "71,4% keluarga sasaran terintervensi terpadu (simulasi)",
      indikatorRealisasi: ["94,2", "4.280", "71,4"],
      perKecamatan: {
        "630706": 82,
        "630702": 75,
        "630707": 71,
        "630709": 61,
        "630708": 70,
        "630710": 63,
        "630701": 74,
        "630703": 76,
        "630704": 69,
        "630711": 66,
        "630705": 79,
      },
    },
  },
  {
    no: 4,
    tabKey: "tab4",
    id: "program-4",
    slug: "menyala-kesehatan-warganya",
    judul: "Menyala Kesehatan Warganya!",
    labelSingkat: "Cek Kesehatan Gratis",
    deskripsi:
      "Mengoptimalkan pelayanan pengobatan & Cek Kesehatan Gratis (CKG) untuk seluruh masyarakat Hulu Sungai Tengah.",
    sektor: "Kesehatan",
    opdPengampu: "Dinas Kesehatan Kabupaten Hulu Sungai Tengah",
    targetUtama: `Target s.d. Desember ${DATA_CKG_HST.targetPersenDesember}% (${DATA_CKG_HST.totalTargetDesember.toLocaleString("id-ID")} dari ${DATA_CKG_HST.totalSasaran.toLocaleString("id-ID")} jiwa)`,
    capaian: DATA_CKG_HST.persenCapaian,
    realisasiRingkas: `${DATA_CKG_HST.totalPelayanan.toLocaleString("id-ID")} dari ${DATA_CKG_HST.totalSasaran.toLocaleString("id-ID")} jiwa · 5/19 Puskesmas tercapai (${DATA_CKG_HST.sumber})`,
    terakhirDiperbarui: `${DATA_CKG_HST.terakhirDiperbarui} (${DATA_CKG_HST.sumber})`,
    warna: "#2E7D32",
    teks: "#ffffff",
    indikator: [
      {
        id: "p4-pelayanan",
        label: "Total Pelayanan Cek Kesehatan Gratis (CKG) s.d. Desember",
        target: `${DATA_CKG_HST.totalTargetDesember.toLocaleString("id-ID")} (46%)`,
        realisasi: `${DATA_CKG_HST.totalPelayanan.toLocaleString("id-ID")} (${DATA_CKG_HST.persenCapaian.toLocaleString("id-ID")}%)`,
        satuan: "jiwa",
      },
      {
        id: "p4-sasaran",
        label: "Total Sasaran Penduduk Layanan CKG Kabupaten HST",
        target: DATA_CKG_HST.totalSasaran.toLocaleString("id-ID"),
        realisasi: DATA_CKG_HST.totalPelayanan.toLocaleString("id-ID"),
        satuan: "jiwa",
      },
      {
        id: "p4-puskesmas",
        label: "Puskesmas Mencapai Target ≥ 46% (Awang Besar, Haruyan, Sungai Buluh, Kalibaru, Batu Tangga)",
        target: `${DATA_CKG_HST.puskesmas.length}`,
        realisasi: `${DATA_CKG_HST.puskesmas.filter((p) => p.status === "Tercapai").length}`,
        satuan: "puskesmas",
      },
    ],
    perKecamatanResmi: getCkgPerKecamatanMap(),
    simulasiPratinjau: {
      capaian: DATA_CKG_HST.persenCapaian,
      realisasiRingkas: `${DATA_CKG_HST.totalPelayanan.toLocaleString("id-ID")} dari ${DATA_CKG_HST.totalSasaran.toLocaleString("id-ID")} jiwa (data resmi ${DATA_CKG_HST.sumber})`,
      indikatorRealisasi: [
        `${DATA_CKG_HST.totalPelayanan.toLocaleString("id-ID")} (${DATA_CKG_HST.persenCapaian.toLocaleString("id-ID")}%)`,
        DATA_CKG_HST.totalPelayanan.toLocaleString("id-ID"),
        `${DATA_CKG_HST.puskesmas.filter((p) => p.status === "Tercapai").length}`,
      ],
      perKecamatan: getCkgPerKecamatanMap(),
    },
  },
  {
    no: 5,
    tabKey: "tab5",
    id: "program-5",
    slug: "menyala-infrastrukturnya",
    judul: "Menyala Infrastrukturnya!",
    labelSingkat: "Jalan & PJU Desa",
    deskripsi:
      "Pemerataan perbaikan jalan dan menyediakan penerangan jalan di setiap desa.",
    sektor: "Infrastruktur",
    opdPengampu: "Dinas Pekerjaan Umum dan Penataan Ruang (DPUPR)",
    targetUtama: "Pemerataan jalan & penerangan jalan umum desa",
    capaian: null,
    realisasiRingkas: null,
    terakhirDiperbarui: null,
    warna: "#B0225B",
    teks: "#ffffff",
    indikator: [
      {
        id: "p5-jalan",
        label: "Ruas jalan kabupaten & desa yang diperbaiki",
        target: "Pemerataan ruas prioritas",
        realisasi: null,
        satuan: "km",
      },
      {
        id: "p5-pju",
        label: "Pemasangan penerangan jalan umum (PJU) desa",
        target: "Seluruh desa",
        realisasi: null,
        satuan: "desa",
      },
    ],
    simulasiPratinjau: {
      capaian: 64.8,
      realisasiRingkas: "112 dari 169 desa terpasang PJU & ruas mantap (simulasi)",
      indikatorRealisasi: ["148,5", "112"],
      perKecamatan: {
        "630706": 86,
        "630702": 74,
        "630707": 62,
        "630709": 46,
        "630708": 61,
        "630710": 49,
        "630701": 68,
        "630703": 71,
        "630704": 63,
        "630711": 57,
        "630705": 75,
      },
    },
  },
  {
    no: 6,
    tabKey: "tab6",
    id: "program-6",
    slug: "menyala-para-petaninya",
    judul: "Menyala Para Petaninya!",
    labelSingkat: "Bendungan Tani",
    deskripsi: "Pembangunan bendungan untuk pengairan pertanian.",
    sektor: "Pertanian",
    opdPengampu: "Dinas Pertanian & DPUPR (Bidang Sumber Daya Air)",
    targetUtama: "Pembangunan bendungan & jaringan pengairan pertanian",
    capaian: null,
    realisasiRingkas: null,
    terakhirDiperbarui: null,
    warna: "#0B3C8C",
    teks: "#ffffff",
    indikator: [
      {
        id: "p6-konstruksi",
        label: "Progres fisik pembangunan bendungan pengairan",
        target: "100",
        realisasi: null,
        satuan: "%",
      },
      {
        id: "p6-irigasi",
        label: "Luas lahan pertanian terlayani jaringan irigasi",
        target: "Sesuai dokumen perencanaan",
        realisasi: null,
        satuan: "hektare",
      },
    ],
    simulasiPratinjau: {
      capaian: 53.2,
      realisasiRingkas: "53,2% progres fisik jaringan & bendungan (simulasi)",
      indikatorRealisasi: ["53,2", "2.450"],
      perKecamatan: {
        "630706": 58,
        "630702": 64,
        "630707": 69,
        "630709": 42,
        "630708": 59,
        "630710": 47,
        "630701": 61,
        "630703": 55,
        "630704": 52,
        "630711": 44,
        "630705": 63,
      },
    },
  },
  {
    no: 7,
    tabKey: "tab7",
    id: "program-7",
    slug: "program-prioritas-7",
    /* GANTI: judul program 7 belum ada di infografis resmi */
    judul: "Judul program 7",
    labelSingkat: "Lahan Produktif",
    isPlaceholderTitle: true,
    deskripsi:
      "Mengoptimalkan perbaikan lahan-lahan pertanian yang tidak produktif, untuk bisa difungsikan kembali secara lebih baik dan penuh manfaat.",
    sektor: "Pertanian",
    opdPengampu: "Dinas Pertanian Kabupaten Hulu Sungai Tengah",
    targetUtama: "Optimalisasi & pemulihan lahan pertanian tidak produktif",
    capaian: null,
    realisasiRingkas: null,
    terakhirDiperbarui: null,
    warna: "#A9C4DE",
    teks: "#0b1d3a",
    indikator: [
      {
        id: "p7-pemetaan",
        label: "Pemetaan lahan pertanian tidak produktif",
        target: "Seluruh kecamatan",
        realisasi: null,
        satuan: "hektare",
      },
      {
        id: "p7-rehabilitasi",
        label: "Lahan berhasil direhabilitasi & difungsikan kembali",
        target: "Sesuai target tahunan",
        realisasi: null,
        satuan: "hektare",
      },
    ],
    simulasiPratinjau: {
      capaian: 48.6,
      realisasiRingkas: "48,6% pemulihan lahan tidak produktif (simulasi)",
      indikatorRealisasi: ["1.820", "884"],
      perKecamatan: {
        "630706": 50,
        "630702": 54,
        "630707": 59,
        "630709": 39,
        "630708": 52,
        "630710": 41,
        "630701": 56,
        "630703": 51,
        "630704": 47,
        "630711": 43,
        "630705": 55,
      },
    },
  },
];

export interface ProgramSummary {
  totalPrograms: number;
  filledCount: number;
  unfilledCount: number;
  averageCapaian: number | null;
  sectors: ProgramSector[];
}

export function clampCapaian(value: number | null): number | null {
  if (value === null || !Number.isFinite(value)) return null;
  return Math.min(100, Math.max(0, value));
}

export function formatCapaian(value: number | null): string {
  const clamped = clampCapaian(value);
  if (clamped === null) return "Belum diisi";
  return `${clamped.toLocaleString("id-ID")}%`;
}

export function getProgramBySlug(slug: string): PriorityProgram | undefined {
  return PRIORITY_PROGRAMS.find((p) => p.slug === slug);
}

export function getProgramByTabKey(tabKey: string | null | undefined): PriorityProgram {
  return (
    PRIORITY_PROGRAMS.find((p) => p.tabKey === tabKey) ?? PRIORITY_PROGRAMS[0]
  );
}

export function computeProgramSummary(
  programs: PriorityProgram[] = PRIORITY_PROGRAMS,
): ProgramSummary {
  const filled = programs
    .map((p) => clampCapaian(p.capaian))
    .filter((v): v is number => v !== null);
  const averageCapaian =
    filled.length > 0
      ? Number(
          (filled.reduce((acc, v) => acc + v, 0) / filled.length).toFixed(1),
        )
      : null;

  const sectors = Array.from(new Set(programs.map((p) => p.sektor)));

  return {
    totalPrograms: programs.length,
    filledCount: filled.length,
    unfilledCount: programs.length - filled.length,
    averageCapaian,
    sectors,
  };
}
