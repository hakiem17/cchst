"use client";

import { useSyncExternalStore } from "react";
import { Clock } from "lucide-react";

let cachedLabel = "";
let cachedSecond = -1;

function getWitaSnapshot(): string {
  const nowSec = Math.floor(Date.now() / 1000);
  if (nowSec === cachedSecond && cachedLabel) {
    return cachedLabel;
  }
  const now = new Date(nowSec * 1000);
  const dateText = new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Makassar",
  }).format(now);

  const timeText = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: "Asia/Makassar",
  }).format(now);

  cachedSecond = nowSec;
  cachedLabel = `${dateText} · ${timeText} WITA`;
  return cachedLabel;
}

function subscribeWitaClock(callback: () => void) {
  const id = window.setInterval(callback, 1000);
  return () => window.clearInterval(id);
}

const getServerSnapshot = () => null;

export function LiveWitaClock() {
  const label = useSyncExternalStore(
    subscribeWitaClock,
    getWitaSnapshot,
    getServerSnapshot,
  );

  return (
    <div
      className="hidden items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-1.5 font-mono text-[11px] tracking-[0.04em] text-[var(--mid)] lg:inline-flex"
      aria-label="Waktu operasional WITA saat ini"
    >
      <Clock
        className="h-3.5 w-3.5 shrink-0 text-[var(--ink)]"
        aria-hidden="true"
      />
      <span className="tabular-nums">
        {label ?? "Memuat waktu WITA..."}
      </span>
    </div>
  );
}
