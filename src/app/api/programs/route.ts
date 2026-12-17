import { NextResponse } from "next/server";
import {
  PRIORITY_PROGRAMS,
  computeProgramSummary,
} from "@/data/programs";
import {
  KECAMATAN_HST,
  TOTAL_DESA_KELURAHAN_HST,
} from "@/data/kecamatan";
import { DATA_CKG_HST } from "@/data/kesehatan-ckg";
import { BSPS_LOCAL_BUNDLE } from "@/data/bsps-rumah";

export const dynamic = "force-dynamic";

/**
 * GET /api/programs
 * Mengembalikan daftar 7 program kerja prioritas beserta ringkasan capaian resmi
 * dan daftar 11 kecamatan Kabupaten Hulu Sungai Tengah.
 */
export async function GET() {
  const summary = computeProgramSummary(PRIORITY_PROGRAMS);

  const officialPrograms = PRIORITY_PROGRAMS.map(
    ({ simulasiPratinjau: _sim, ...official }) => {
      void _sim;
      return official;
    },
  );

  return NextResponse.json(
    {
      status: "ok",
      source: process.env.DATA_API_BASE_URL ? "external-api" : "local-registry",
      updatedAt: new Date().toISOString(),
      wilayah: {
        kabupaten: "Kabupaten Hulu Sungai Tengah",
        jumlahKecamatan: KECAMATAN_HST.length,
        jumlahDesaKelurahan: TOTAL_DESA_KELURAHAN_HST,
        kecamatan: KECAMATAN_HST,
      },
      summary,
      data: officialPrograms,
      bspsRumah2026: {
        summary: BSPS_LOCAL_BUNDLE.summary,
        perKecamatan: BSPS_LOCAL_BUNDLE.perKecamatan,
        geojsonUrl: "/data/bsps-hst-2026.geojson",
      },
      kesehatanCkg: DATA_CKG_HST,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
