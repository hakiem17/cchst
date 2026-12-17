"use client";

import { clampCapaian, formatCapaian } from "@/data/programs";

interface ProgressRingProps {
  value: number | null;
  color: string;
  size?: number;
  strokeWidth?: number;
  caption?: string;
}

export function ProgressRing({
  value,
  color,
  size = 156,
  strokeWidth = 12,
  caption = "Capaian",
}: ProgressRingProps) {
  const clamped = clampCapaian(value);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset =
    clamped === null
      ? circumference
      : circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${caption}: ${formatCapaian(value)}`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--line)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.45s ease" }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--mid)]">
          {caption}
        </span>
        <span
          className={`mt-1 font-semibold tabular-nums tracking-[-0.03em] ${
            clamped === null ? "text-base text-[var(--mid)]" : "text-3xl text-[var(--ink)]"
          }`}
        >
          {formatCapaian(value)}
        </span>
      </div>
    </div>
  );
}
