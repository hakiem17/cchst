import { NextResponse, type NextRequest } from "next/server";
import {
  PKP_DETAIL_BASE,
  isValidBspsId,
  normalizePkpDetailPayload,
} from "@/data/bsps-detail";

export const dynamic = "force-dynamic";

const UPSTREAM_TIMEOUT_MS = 8000;

/**
 * GET /api/bsps/{id}
 * Detail satu titik penerima BSPS dari API resmi PKP (data sudah disamarkan
 * oleh PKP). Proxy sisi server dipakai agar browser tidak terkena CORS dan
 * agar hanya kolom yang dikenal yang diteruskan ke klien.
 */
export async function GET(
  _request: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;

  if (!isValidBspsId(id)) {
    return NextResponse.json(
      { status: "error", message: "ID titik BSPS tidak valid." },
      { status: 400 },
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const res = await fetch(`${PKP_DETAIL_BASE}/${id}`, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "CommandCenterHST/1.0",
      },
      cache: "no-store",
    });

    if (res.status === 404) {
      return NextResponse.json(
        { status: "error", message: "Titik BSPS tidak ditemukan di PKP." },
        { status: 404 },
      );
    }
    if (!res.ok) {
      return NextResponse.json(
        {
          status: "error",
          message: `API PKP merespons ${res.status}.`,
        },
        { status: 502 },
      );
    }

    const detail = normalizePkpDetailPayload(await res.json());
    if (!detail) {
      return NextResponse.json(
        { status: "error", message: "Format respons PKP tidak dikenali." },
        { status: 502 },
      );
    }

    return NextResponse.json(
      { status: "ok", source: "pkp.go.id", data: detail },
      { headers: { "Cache-Control": "private, max-age=300" } },
    );
  } catch {
    return NextResponse.json(
      {
        status: "error",
        message: "API pkp.go.id tidak terjangkau saat ini. Coba lagi nanti.",
      },
      { status: 504 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
