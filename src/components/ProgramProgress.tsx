import type { CSSProperties } from "react";
import { clampCapaian, formatCapaian } from "@/data/programs";

interface ProgramProgressProps {
  capaian: number | null;
  warna: string;
  label?: string;
  programTitle: string;
}

export function ProgramProgress({
  capaian,
  warna,
  label = "Capaian",
  programTitle,
}: ProgramProgressProps) {
  const value = clampCapaian(capaian);
  const formatted = formatCapaian(capaian);

  return (
    <div className="mt-auto pt-2.5">
      <div className="flex items-center justify-between gap-3 font-mono text-[13px] font-medium tabular-nums text-[var(--mid)]">
        <span>{label}</span>
        <span>{formatted}</span>
      </div>
      <progress
        className="hst-progress mt-2.5"
        style={{ "--c": warna } as CSSProperties}
        value={value ?? 0}
        max={100}
        aria-label={`Capaian ${programTitle}: ${formatted}`}
      />
    </div>
  );
}
