"use client";

import "leaflet/dist/leaflet.css";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type LType from "leaflet";
import { Layers, LocateFixed, SquareDashed } from "lucide-react";
import type { BspsStatus, BspsUnitRecord } from "@/data/bsps-summary";
import { BspsUnitPanel } from "@/components/dashboard/BspsUnitPanel";
import {
  HST_DESA_GEOJSON_URL,
  HST_BOUNDS,
  HST_KECAMATAN_GEOJSON_URL,
  buildHstLocator,
  type BoundaryCollection,
  type DesaBoundaryProps,
  type KecamatanBoundaryProps,
} from "@/data/hst-boundaries";

type GeoJsonInput = Parameters<typeof LType.geoJSON>[0];

interface HstBoundaries {
  kecamatan: BoundaryCollection<KecamatanBoundaryProps>;
  desa: BoundaryCollection<DesaBoundaryProps>;
}

/** Ruang gerak ekstra di luar batas HST (10% dari ukuran wilayah) agar tepi wilayah tidak menempel ke pinggir peta */
const HST_VIEW_PADDING = 0.1;

const BOUNDARY_PANE_DESA = "hst-batas-desa";
const BOUNDARY_PANE_KECAMATAN = "hst-batas-kecamatan";

interface BspsMapCanvasProps {
  units: BspsUnitRecord[];
}

type BasemapId = "auto" | "dark" | "light" | "osm" | "satellite";

const BASEMAPS: Record<
  Exclude<BasemapId, "auto">,
  {
    url: string;
    fallbackUrl: string;
    attribution: string;
    maxZoom: number;
    isDarkTile?: boolean;
  }
> = {
  dark: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    fallbackUrl: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "Tiles © Esri — OpenStreetMap contributors",
    maxZoom: 19,
    isDarkTile: true,
  },
  light: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    fallbackUrl: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "Tiles © Esri — OpenStreetMap contributors",
    maxZoom: 19,
    isDarkTile: false,
  },
  osm: {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    fallbackUrl:
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: "© OpenStreetMap contributors",
    maxZoom: 19,
    isDarkTile: false,
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    fallbackUrl:
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles © Esri — Maxar, Earthstar Geographics",
    maxZoom: 19,
    isDarkTile: false,
  },
};

const STATUS_COLORS: Record<BspsStatus, string> = {
  Selesai: "#2e9e5b",
  "Dalam Proses": "#F5B800",
  "Belum Mulai": "#e05252",
  "Belum Dilaporkan": "#8b92a1",
};

const HST_CENTER: [number, number] = [-2.575, 115.415];

function subscribeAppTheme(callback: () => void) {
  window.addEventListener("hst-theme-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("hst-theme-change", callback);
    window.removeEventListener("storage", callback);
  };
}

function getAppThemeSnapshot(): "dark" | "light" {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

const getAppThemeServerSnapshot = (): "dark" | "light" => "dark";

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function BspsMapCanvas({ units }: BspsMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const leafletRef = useRef<typeof LType | null>(null);
  const tileLayerRef = useRef<LType.TileLayer | null>(null);
  const markersLayerRef = useRef<LType.LayerGroup | null>(null);
  const labelsLayerRef = useRef<LType.LayerGroup | null>(null);
  const selectionLayerRef = useRef<LType.LayerGroup | null>(null);
  const kecamatanLayerRef = useRef<LType.GeoJSON | null>(null);
  const desaLayerRef = useRef<LType.GeoJSON | null>(null);

  const [boundaries, setBoundaries] = useState<HstBoundaries | null>(null);
  const [showKecamatan, setShowKecamatan] = useState(true);
  const [showDesa, setShowDesa] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedId) ?? null,
    [units, selectedId],
  );

  const locator = useMemo(
    () =>
      boundaries
        ? buildHstLocator(boundaries.kecamatan, boundaries.desa)
        : null,
    [boundaries],
  );

  /* Posisi tiap titik terhadap batas resmi: desa, kecamatan, dan titik di luar Kab. HST */
  const unitLocations = useMemo(() => {
    if (!locator) return null;
    return new Map(units.map((u) => [u.id, locator(u.lng, u.plotLat)]));
  }, [locator, units]);

  const outsideCount = useMemo(() => {
    if (!unitLocations) return 0;
    let count = 0;
    for (const loc of unitLocations.values()) {
      if (!loc.kecamatan) count += 1;
    }
    return count;
  }, [unitLocations]);

  const appTheme = useSyncExternalStore(
    subscribeAppTheme,
    getAppThemeSnapshot,
    getAppThemeServerSnapshot,
  );
  const [basemap, setBasemap] = useState<BasemapId>("auto");
  const [mapVersion, setMapVersion] = useState(0);
  const [tileStatus, setTileStatus] = useState<"loading" | "ready" | "fallback">(
    "loading",
  );

  const activeBasemapKey: Exclude<BasemapId, "auto"> =
    basemap === "auto" ? (appTheme === "light" ? "light" : "dark") : basemap;
  const useDarkTileFilter = Boolean(BASEMAPS[activeBasemapKey].isDarkTile);

  /* Inisialisasi Leaflet — menggunakan SVG renderer bawaan yang 100% stabil */
  useEffect(() => {
    let cancelled = false;

    async function init() {
      const container = containerRef.current;
      if (!container) return;

      const mod = await import("leaflet");
      if (cancelled || !containerRef.current) return;

      const L = (
        "default" in mod && mod.default ? mod.default : mod
      ) as typeof LType;

      const el = containerRef.current as HTMLDivElement & {
        _leaflet_id?: number;
      };
      if (el._leaflet_id) {
        delete el._leaflet_id;
      }

      /* Kamera dikunci di sekitar Kab. HST: tidak bisa digeser/di-zoom-out keluar wilayah */
      const map = L.map(el, {
        center: HST_CENTER,
        zoom: 11,
        zoomControl: true,
        preferCanvas: false,
        maxBounds: L.latLngBounds(HST_BOUNDS).pad(HST_VIEW_PADDING),
        maxBoundsViscosity: 1,
        /* Zoom bertahap 0,25 agar seluruh HST pas mengisi peta, bukan loncat ke zoom bulat yang kejauhan */
        zoomSnap: 0.25,
      });

      /* Pane batas wilayah berada di bawah titik BSPS (overlayPane = 400) agar klik titik tetap bekerja */
      map.createPane(BOUNDARY_PANE_KECAMATAN).style.zIndex = "350";
      map.createPane(BOUNDARY_PANE_DESA).style.zIndex = "360";

      const markersGroup = L.layerGroup().addTo(map);
      const labelsGroup = L.layerGroup().addTo(map);
      const selectionGroup = L.layerGroup().addTo(map);
      map.on("click", () => setSelectedId(null));

      leafletRef.current = L;
      mapRef.current = map;
      markersLayerRef.current = markersGroup;
      labelsLayerRef.current = labelsGroup;
      selectionLayerRef.current = selectionGroup;

      setMapVersion((v) => v + 1);

      window.setTimeout(() => {
        if (!cancelled && mapRef.current) {
          mapRef.current.invalidateSize();
        }
      }, 150);
    }

    init();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      tileLayerRef.current = null;
      markersLayerRef.current = null;
      labelsLayerRef.current = null;
      selectionLayerRef.current = null;
      kecamatanLayerRef.current = null;
      desaLayerRef.current = null;
      leafletRef.current = null;
    };
  }, []);

  /* Muat batas kecamatan & desa resmi (berkas statis, tidak masuk bundel JS) */
  useEffect(() => {
    const controller = new AbortController();

    async function loadBoundaries() {
      try {
        const [kecRes, desaRes] = await Promise.all([
          fetch(HST_KECAMATAN_GEOJSON_URL, { signal: controller.signal }),
          fetch(HST_DESA_GEOJSON_URL, { signal: controller.signal }),
        ]);
        if (!kecRes.ok || !desaRes.ok) return;
        const [kecamatan, desa] = (await Promise.all([
          kecRes.json(),
          desaRes.json(),
        ])) as [
          BoundaryCollection<KecamatanBoundaryProps>,
          BoundaryCollection<DesaBoundaryProps>,
        ];
        setBoundaries({ kecamatan, desa });
      } catch {
        /* Peta tetap berfungsi tanpa lapisan batas */
      }
    }

    void loadBoundaries();
    return () => controller.abort();
  }, []);

  /* Pasang & sinkronisasi tile layer (Esri / OSM — tanpa API key + auto-fallback) */
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (mapVersion === 0 || !map || !L) return;

    const cfg = BASEMAPS[activeBasemapKey];
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }

    let fallbackTriggered = false;
    const layer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    });

    layer.on("load", () => {
      if (!fallbackTriggered) setTileStatus("ready");
    });

    layer.on("tileerror", () => {
      if (fallbackTriggered || !mapRef.current || !leafletRef.current) return;
      fallbackTriggered = true;
      setTileStatus("fallback");
      const curMap = mapRef.current;
      const curL = leafletRef.current;
      if (tileLayerRef.current === layer) {
        curMap.removeLayer(layer);
        const fb = curL
          .tileLayer(cfg.fallbackUrl, {
            attribution: "© OpenStreetMap / Esri",
            maxZoom: 19,
          })
          .addTo(curMap);
        fb.on("load", () => setTileStatus("ready"));
        tileLayerRef.current = fb;
      }
    });

    tileLayerRef.current = layer.addTo(map);
  }, [activeBasemapKey, mapVersion]);

  /* Render 317 titik BSPS (SVG) */
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    const group = markersLayerRef.current;
    if (mapVersion === 0 || !map || !L || !group) return;

    group.clearLayers();

    for (const u of units) {
      const color = STATUS_COLORS[u.status];
      const coords: [number, number] = [u.plotLat, u.lng];

      /* Pemeriksaan terhadap batas resmi (aktif setelah GeoJSON batas termuat) */
      const location = unitLocations?.get(u.id) ?? null;
      const isOutsideHst = location !== null && location.kecamatan === null;
      const isKecamatanMismatch =
        location?.kecamatan != null &&
        location.kecamatan.kode !== u.kecamatanKode;
      const needsAttention =
        u.coordinateFlagged || isOutsideHst || isKecamatanMismatch;

      const marker = L.circleMarker(coords, {
        radius: needsAttention ? 7.5 : 5.5,
        fillColor: color,
        color: needsAttention ? "#ffffff" : "#0a0a0b",
        weight: needsAttention ? 2 : 1.2,
        opacity: 0.95,
        fillOpacity: 0.92,
        bubblingMouseEvents: false,
      });

      marker.on("click", () => setSelectedId(u.id));

      marker.addTo(group);
    }

    map.invalidateSize();
  }, [units, mapVersion, unitLocations]);

  /* Cincin penanda titik terpilih + geser sedikit agar titik tidak tertutup panel */
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    const layer = selectionLayerRef.current;
    if (mapVersion === 0 || !map || !L || !layer) return;

    layer.clearLayers();
    if (!selectedUnit) return;

    const at: [number, number] = [selectedUnit.plotLat, selectedUnit.lng];
    L.circleMarker(at, {
      radius: 12,
      color: "#F5B800",
      weight: 2.5,
      fill: false,
      interactive: false,
    }).addTo(layer);

    const panelWidth = map.getSize().x >= 640 ? 330 : 0;
    map.panInside(at, {
      paddingTopLeft: [24, 24],
      paddingBottomRight: [panelWidth + 24, panelWidth === 0 ? 260 : 24],
    });
  }, [selectedUnit, mapVersion]);

  /* Fokus kamera selalu ke seluruh Kab. HST (titik di luar wilayah tidak menggeser kamera) */
  const focusMap = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.fitBounds(HST_BOUNDS, { padding: [24, 24], maxZoom: 14 });
  }, []);

  /* Kunci zoom-out: tidak bisa lebih jauh dari tampilan seluruh HST, ikut menyesuaikan saat ukuran peta berubah */
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (mapVersion === 0 || !map || !L) return;

    const view = L.latLngBounds(HST_BOUNDS).pad(HST_VIEW_PADDING);
    const lockMinZoom = () => map.setMinZoom(map.getBoundsZoom(view));

    map.invalidateSize();
    lockMinZoom();
    focusMap();
    map.on("resize", lockMinZoom);
    return () => {
      map.off("resize", lockMinZoom);
    };
  }, [focusMap, mapVersion]);

  /* Kelas zoom jauh: label kecamatan menyingkat diri agar tidak bertumpuk */
  useEffect(() => {
    const map = mapRef.current;
    if (mapVersion === 0 || !map) return;
    const container = map.getContainer();
    const sync = () =>
      container.classList.toggle("hst-zoom-far", map.getZoom() < 11);
    sync();
    map.on("zoomend", sync);
    return () => {
      map.off("zoomend", sync);
    };
  }, [mapVersion]);

  /* Label kecamatan: di tengah poligon batas resmi (cadangan: rata-rata titik) agar tidak bertumpuk */
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    const labelsGroup = labelsLayerRef.current;
    if (mapVersion === 0 || !map || !L || !labelsGroup) return;

    labelsGroup.clearLayers();

    const countByKode = new Map<string, number>();
    const fallback = new Map<
      string,
      { nama: string; latSum: number; lngSum: number }
    >();
    for (const u of units) {
      countByKode.set(u.kecamatanKode, (countByKode.get(u.kecamatanKode) ?? 0) + 1);
      const prev = fallback.get(u.kecamatanKode) ?? {
        nama: u.kecamatanNama,
        latSum: 0,
        lngSum: 0,
      };
      prev.latSum += u.plotLat;
      prev.lngSum += u.lng;
      fallback.set(u.kecamatanKode, prev);
    }

    const addLabel = (nama: string, count: number, at: [number, number]) => {
      const icon = L.divIcon({
        className: "",
        html: `<span class="hst-kec-label"><span class="hst-kec-name">${escapeHtml(nama)} </span>(${count})</span>`,
        iconSize: [0, 0],
        iconAnchor: [-6, 12],
      });
      L.marker(at, { icon, interactive: false }).addTo(labelsGroup);
    };

    if (boundaries) {
      for (const feature of boundaries.kecamatan.features) {
        const { kode, nama } = feature.properties;
        const center = L.geoJSON(feature as unknown as GeoJsonInput)
          .getBounds()
          .getCenter();
        addLabel(nama, countByKode.get(kode) ?? 0, [center.lat, center.lng]);
      }
      return;
    }

    for (const [kode, info] of fallback) {
      const count = countByKode.get(kode) ?? 0;
      addLabel(info.nama, count, [info.latSum / count, info.lngSum / count]);
    }
  }, [units, boundaries, mapVersion]);

  /* Lapisan batas kecamatan & desa resmi */
  const useLightBoundary =
    activeBasemapKey === "dark" || activeBasemapKey === "satellite";

  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (mapVersion === 0 || !map || !L) return;

    for (const ref of [kecamatanLayerRef, desaLayerRef]) {
      if (ref.current) {
        map.removeLayer(ref.current);
        ref.current = null;
      }
    }
    if (!boundaries) return;

    const stroke = useLightBoundary ? "#f1f4fa" : "#17325c";

    const countByDesa = new Map<string, number>();
    if (unitLocations) {
      for (const loc of unitLocations.values()) {
        if (loc.desa) {
          countByDesa.set(loc.desa.kode, (countByDesa.get(loc.desa.kode) ?? 0) + 1);
        }
      }
    }
    const countByKecamatan = new Map<string, number>();
    for (const u of units) {
      countByKecamatan.set(
        u.kecamatanKode,
        (countByKecamatan.get(u.kecamatanKode) ?? 0) + 1,
      );
    }

    if (showKecamatan) {
      const layer = L.geoJSON(boundaries.kecamatan as unknown as GeoJsonInput, {
        pane: BOUNDARY_PANE_KECAMATAN,
        style: () => ({
          color: stroke,
          weight: 2.2,
          opacity: 0.85,
          dashArray: "6 4",
          fillColor: stroke,
          fillOpacity: 0,
        }),
        onEachFeature: (feature, sub) => {
          const { nama, kode } = feature.properties as KecamatanBoundaryProps;
          const count = countByKecamatan.get(kode) ?? 0;
          sub.bindTooltip(
            `<strong>Kec. ${escapeHtml(nama)}</strong><br/>${count} titik BSPS`,
            { sticky: true, direction: "top" },
          );
          sub.on("mouseover", () =>
            (sub as LType.Path).setStyle({ fillOpacity: 0.1, weight: 3 }),
          );
          sub.on("mouseout", () => layer.resetStyle(sub));
        },
      }).addTo(map);
      kecamatanLayerRef.current = layer;
    }

    if (showDesa) {
      const layer = L.geoJSON(boundaries.desa as unknown as GeoJsonInput, {
        pane: BOUNDARY_PANE_DESA,
        style: () => ({
          color: stroke,
          weight: 1,
          opacity: 0.6,
          fillColor: stroke,
          fillOpacity: 0,
        }),
        onEachFeature: (feature, sub) => {
          const p = feature.properties as DesaBoundaryProps;
          const count = countByDesa.get(p.kode) ?? 0;
          sub.bindTooltip(
            `<strong>${escapeHtml(p.tipe)} ${escapeHtml(p.nama)}</strong><br/>Kec. ${escapeHtml(p.kecamatan)}<br/>${count} titik BSPS`,
            { sticky: true, direction: "top" },
          );
          sub.on("mouseover", () =>
            (sub as LType.Path).setStyle({ fillOpacity: 0.16, weight: 2 }),
          );
          sub.on("mouseout", () => layer.resetStyle(sub));
        },
      }).addTo(map);
      desaLayerRef.current = layer;
    }
  }, [
    boundaries,
    showKecamatan,
    showDesa,
    useLightBoundary,
    unitLocations,
    units,
    mapVersion,
  ]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--bg)]">
      {/* Toolbar Peta */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--surface)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[var(--mid)]">
          <span className="inline-flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full bg-[#2e9e5b]" />
            Selesai 100%
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full bg-[#F5B800]" />
            Proses 30%
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full bg-[#e05252]" />
            Belum Mulai 0%
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full bg-[#8b92a1]" />
            Kosong
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div
            className="inline-flex items-center rounded-full border border-[var(--line)] bg-[var(--bg)] p-0.5"
            role="group"
            aria-label="Tampilkan batas wilayah"
          >
            <SquareDashed
              className="mx-1.5 h-3 w-3 text-[var(--mid)]"
              aria-hidden="true"
            />
            {(
              [
                {
                  id: "kecamatan",
                  label: "Kec.",
                  active: showKecamatan,
                  toggle: () => setShowKecamatan((v) => !v),
                },
                {
                  id: "desa",
                  label: "Desa",
                  active: showDesa,
                  toggle: () => setShowDesa((v) => !v),
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={opt.toggle}
                disabled={!boundaries}
                aria-pressed={opt.active}
                aria-label={`Batas ${opt.id}`}
                className={`rounded-full px-2.5 py-0.5 font-mono text-[10.5px] uppercase transition-colors disabled:cursor-wait disabled:opacity-50 ${
                  opt.active
                    ? "bg-[var(--ink)] text-[var(--bg)]"
                    : "text-[var(--mid)] hover:text-[var(--ink)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div
            className="inline-flex items-center rounded-full border border-[var(--line)] bg-[var(--bg)] p-0.5"
            role="group"
            aria-label="Pilih gaya peta dasar"
          >
            <Layers
              className="mx-1.5 h-3 w-3 text-[var(--mid)]"
              aria-hidden="true"
            />
            {(
              [
                { id: "auto", label: "Auto" },
                { id: "dark", label: "Gelap" },
                { id: "light", label: "Terang" },
                { id: "osm", label: "OSM" },
                { id: "satellite", label: "Satelit" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBasemap(opt.id)}
                aria-pressed={basemap === opt.id}
                className={`rounded-full px-2.5 py-0.5 font-mono text-[10.5px] uppercase transition-colors ${
                  basemap === opt.id
                    ? "bg-[var(--ink)] text-[var(--bg)]"
                    : "text-[var(--mid)] hover:text-[var(--ink)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={focusMap}
            className="inline-flex h-7 items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--bg)] px-2.5 font-mono text-[10.5px] uppercase text-[var(--mid)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)]"
            aria-label="Fokuskan ulang peta ke titik BSPS"
          >
            <LocateFixed className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">Fokus</span>
          </button>
        </div>
      </div>

      {/* Kanvas Peta */}
      <div
        className={`relative w-full overflow-hidden isolate ${
          useDarkTileFilter ? "hst-map-dark" : ""
        }`}
        style={{ height: 460 }}
      >
        <div
          ref={containerRef}
          style={{ height: 460, width: "100%" }}
          aria-label={`Peta sebaran ${units.length} titik BSPS Hulu Sungai Tengah 2026`}
        />

        {selectedUnit && (
          <BspsUnitPanel
            key={selectedUnit.id}
            unit={selectedUnit}
            location={unitLocations?.get(selectedUnit.id) ?? null}
            statusColor={STATUS_COLORS[selectedUnit.status]}
            onClose={() => setSelectedId(null)}
          />
        )}

        {/* Lencana status di pojok kiri bawah */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-[450] rounded-full border border-[var(--line)] bg-[var(--bg)]/85 px-3 py-1 font-mono text-[10.5px] text-[var(--mid)] backdrop-blur-sm">
          {units.length} titik BSPS
          {outsideCount > 0 ? ` · ${outsideCount} di luar batas HST` : ""} ·{" "}
          {tileStatus === "ready"
            ? "Peta aktif"
            : tileStatus === "fallback"
              ? "Beralih ke peta cadangan..."
              : "Memuat latar peta..."}
        </div>

        {mapVersion === 0 && (
          <div className="pointer-events-none absolute inset-0 z-[500] grid place-items-center bg-[var(--bg)]/80 font-mono text-xs text-[var(--mid)]">
            Memuat peta spasial Kabupaten Hulu Sungai Tengah...
          </div>
        )}
      </div>
    </div>
  );
}
