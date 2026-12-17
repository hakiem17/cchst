import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    status: "active",
    service: siteConfig.name,
    region: siteConfig.regionFull,
    ssoConfigured: Boolean(
      process.env.SSO_OIDC_ISSUER && process.env.SSO_OIDC_CLIENT_ID,
    ),
    timestamp: new Date().toISOString(),
  });
}
