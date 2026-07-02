"use client";

import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSatelliteDish, faLocationDot } from "@fortawesome/free-solid-svg-icons";
import { parseWaypoints, type Waypoint } from "@/lib/format";

const CESIUM_VERSION = "1.118";
const CESIUM_BASE = `https://cdn.jsdelivr.net/npm/cesium@${CESIUM_VERSION}/Build/Cesium/`;

declare global { interface Window { Cesium?: any; __cesiumLoading?: Promise<any> } }

function loadCesium(): Promise<any> {
  if (typeof window === "undefined") return Promise.reject(new Error("ssr"));
  if (window.Cesium) return Promise.resolve(window.Cesium);
  if (window.__cesiumLoading) return window.__cesiumLoading;
  window.__cesiumLoading = new Promise((resolve, reject) => {
    (window as any).CESIUM_BASE_URL = CESIUM_BASE;
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = `${CESIUM_BASE}Widgets/widgets.css`;
    document.head.appendChild(css);
    const s = document.createElement("script");
    s.src = `${CESIUM_BASE}Cesium.js`;
    s.async = true;
    s.onload = () => (window.Cesium ? resolve(window.Cesium) : reject(new Error("cesium_missing")));
    s.onerror = () => reject(new Error("cesium_cdn_failed"));
    document.head.appendChild(s);
    setTimeout(() => { if (!window.Cesium) reject(new Error("cesium_timeout")); }, 12000);
  });
  return window.__cesiumLoading;
}

/** Equirectangular SVG fallback used when Cesium cannot initialize (offline, CDN blocked). */
function FallbackMap({ pts }: { pts: Waypoint[] }) {
  const W = 760, H = 320, pad = 26;
  const project = (lng: number, lat: number) => ({
    x: pad + ((lng + 180) / 360) * (W - 2 * pad),
    y: pad + ((90 - lat) / 180) * (H - 2 * pad),
  });
  const screen = pts.map((p) => project(p.lng, p.lat));
  const path = screen.map((s, i) => `${i === 0 ? "M" : "L"}${s.x.toFixed(1)},${s.y.toFixed(1)}`).join(" ");
  return (
    <div className="relative h-full w-full overflow-hidden rounded-md border border-line bg-[#0a1519]">
      <div className="absolute left-3 top-3 z-10 chip border-line bg-surface/80 text-muted">
        <FontAwesomeIcon icon={faSatelliteDish} className="h-3 w-3 text-primary" /> Schematic view
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" fill="none" stroke="#16323b" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#grid)" />
        {screen.length > 1 && <path d={path} fill="none" stroke="#2DD4BF" strokeWidth="2" strokeDasharray="5 4" opacity="0.85" />}
        {screen.map((s, i) => (
          <g key={i}>
            <circle cx={s.x} cy={s.y} r={5} fill="#071013" stroke="#2DD4BF" strokeWidth="2" />
            <text x={s.x + 9} y={s.y + 4} fill="#EAF2F1" fontSize="11" fontFamily="ui-monospace, monospace">{pts[i].label}</text>
          </g>
        ))}
        {screen.length === 0 && <text x={W / 2} y={H / 2} fill="#8FA3A0" fontSize="13" textAnchor="middle">No route waypoints</text>}
      </svg>
    </div>
  );
}

export function RouteMap({ waypoints, height = 340 }: { waypoints: string[]; height?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<any>(null);
  const [mode, setMode] = useState<"loading" | "cesium" | "fallback">("loading");
  const pts = parseWaypoints(waypoints);

  useEffect(() => {
    let cancelled = false;
    let viewer: any = null;
    (async () => {
      try {
        const C = await loadCesium();
        if (cancelled || !ref.current) return;
        viewer = new C.Viewer(ref.current, {
          baseLayer: false,
          baseLayerPicker: false, geocoder: false, homeButton: false, sceneModePicker: false,
          navigationHelpButton: false, animation: false, timeline: false, fullscreenButton: false,
          infoBox: false, selectionIndicator: false, requestRenderMode: true,
          creditContainer: document.createElement("div"),
        });
        viewerRef.current = viewer;
        viewer.imageryLayers.addImageryProvider(new C.OpenStreetMapImageryProvider({ url: "https://tile.openstreetmap.org/" }));
        viewer.scene.backgroundColor = C.Color.fromCssColorString("#071013");
        viewer.scene.globe.baseColor = C.Color.fromCssColorString("#0a1519");

        const carto = pts.map((p) => C.Cartesian3.fromDegrees(p.lng, p.lat));
        pts.forEach((p) => {
          viewer.entities.add({
            position: C.Cartesian3.fromDegrees(p.lng, p.lat),
            point: { pixelSize: 11, color: C.Color.fromCssColorString("#071013"), outlineColor: C.Color.fromCssColorString("#2DD4BF"), outlineWidth: 3, disableDepthTestDistance: Number.POSITIVE_INFINITY },
            label: { text: p.label, font: "12px ui-monospace, monospace", fillColor: C.Color.fromCssColorString("#EAF2F1"), showBackground: true, backgroundColor: C.Color.fromCssColorString("#101A1F").withAlpha(0.85), pixelOffset: new C.Cartesian2(0, -22), disableDepthTestDistance: Number.POSITIVE_INFINITY },
          });
        });
        if (carto.length > 1) {
          viewer.entities.add({ polyline: { positions: carto, width: 3, material: C.Color.fromCssColorString("#2DD4BF").withAlpha(0.9), clampToGround: false } });
        }
        if (carto.length === 1) viewer.camera.flyTo({ destination: C.Cartesian3.fromDegrees(pts[0].lng, pts[0].lat, 600000), duration: 0 });
        else if (carto.length > 1) viewer.flyTo(viewer.entities, { duration: 0 }).catch(() => {});
        else viewer.camera.flyHome(0);
        if (!cancelled) setMode("cesium");
      } catch {
        if (!cancelled) setMode("fallback");
      }
    })();
    return () => {
      cancelled = true;
      try { if (viewer && !viewer.isDestroyed?.()) viewer.destroy(); } catch {}
      viewerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waypoints.join("|")]);

  return (
    <div className="relative" style={{ height }}>
      {mode === "fallback" ? (
        <FallbackMap pts={pts} />
      ) : (
        <>
          <div ref={ref} className="h-full w-full overflow-hidden rounded-md border border-line bg-[#0a1519]" />
          {mode === "loading" && (
            <div className="absolute inset-0 grid place-items-center rounded-md border border-line bg-[#0a1519]">
              <div className="flex items-center gap-2 text-sm text-muted">
                <FontAwesomeIcon icon={faLocationDot} className="h-4 w-4 animate-pulse2 text-primary" /> Loading map…
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
