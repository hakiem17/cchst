import Link from "next/link";
import { siteConfig } from "@/config/site";

interface BrandMarkProps {
  href?: string;
  hideTextOnMobile?: boolean;
}

export function BrandMark({
  href = "/",
  hideTextOnMobile = false,
}: BrandMarkProps) {
  return (
    <Link
      href={href}
      className="hst-logo"
      aria-label={`${siteConfig.name}, ke beranda`}
    >
      {/* GANTI: ganti blok badge HST ini dengan <Image src={siteConfig.logo.src} ... /> saat logo resmi siap */}
      <b className="hst-logo-badge" aria-hidden="true">
        {siteConfig.regionCode}
      </b>
      <span className={hideTextOnMobile ? "hst-logo-text" : undefined}>
        {siteConfig.shortName}
      </span>
    </Link>
  );
}
