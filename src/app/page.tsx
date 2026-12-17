import { PRIORITY_PROGRAMS } from "@/data/programs";
import { HeroScene3D } from "@/components/landing/HeroScene3D";
import { ProgramSection } from "@/components/landing/ProgramSection";
import { DashboardCta } from "@/components/landing/DashboardCta";
import { SiteFooter } from "@/components/SiteFooter";

export default function HomePage() {
  return (
    <>
      <a className="skip" href="#program">
        Lewati ke program prioritas
      </a>

      <HeroScene3D programs={PRIORITY_PROGRAMS} />
      <ProgramSection programs={PRIORITY_PROGRAMS} />
      <DashboardCta />
      <SiteFooter />
    </>
  );
}
