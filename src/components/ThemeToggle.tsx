"use client";

import { useSyncExternalStore } from "react";

type Theme = "dark" | "light";

const THEME_EVENT = "hst-theme-change";

function applyThemeToDocument(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", theme);
  }
}

function getThemeSnapshot(): Theme {
  const current = document.documentElement.dataset.theme;
  return current === "light" ? "light" : "dark";
}

function getServerThemeSnapshot(): Theme {
  return "dark";
}

function subscribeTheme(callback: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === "hst-theme" &&
      (event.newValue === "light" || event.newValue === "dark")
    ) {
      applyThemeToDocument(event.newValue);
      callback();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

export function ThemeToggle({ className = "hst-pill" }: { className?: string }) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );

  const isLight = theme === "light";

  function handleToggle() {
    const next: Theme = isLight ? "dark" : "light";
    applyThemeToDocument(next);
    try {
      localStorage.setItem("hst-theme", next);
    } catch {
      // Abaikan jika penyimpanan browser diblokir
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      className={className}
      aria-pressed={isLight}
      aria-label={
        isLight
          ? "Mode terang aktif. Ganti ke gelap"
          : "Mode gelap aktif. Ganti ke terang"
      }
    >
      <span>{isLight ? "TERANG" : "GELAP"}</span>
    </button>
  );
}
