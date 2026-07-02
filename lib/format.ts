export function truncateHex(v: string, lead = 6, tail = 4): string {
  if (!v) return "";
  return v.length <= lead + tail + 1 ? v : `${v.slice(0, lead)}…${v.slice(-tail)}`;
}

export function isHttpUrl(v: string): boolean {
  const s = v.trim();
  if (!/^https?:\/\//i.test(s)) return false;
  try { new URL(s); return true; } catch { return false; }
}

export function hostOf(u: string): string {
  try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; }
}

const EX = (process.env.NEXT_PUBLIC_GENLAYER_EXPLORER ?? "https://explorer-studio.genlayer.com").replace(/\/$/, "");
export const explorerTx = (h: string) => `${EX}/tx/${h}`;
export const explorerAddr = (a: string) => `${EX}/address/${a}`;
export const explorerContract = (a: string) => `${EX}/contracts/${a}`;

/** Parse a "lat,lng,label" waypoint string. Returns null if malformed. */
export interface Waypoint { lat: number; lng: number; label: string; raw: string }
export function parseWaypoint(raw: string): Waypoint | null {
  const parts = String(raw).split(",");
  if (parts.length < 2) return null;
  const lat = Number(parts[0]);
  const lng = Number(parts[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  const label = parts.slice(2).join(",").trim() || `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
  return { lat, lng, label, raw };
}
export function parseWaypoints(raws: string[]): Waypoint[] {
  return (raws || []).map(parseWaypoint).filter((w): w is Waypoint => w !== null);
}

export function relTime(clock: number, now: number): string {
  const d = Math.max(0, now - clock);
  if (d === 0) return "just now";
  if (d === 1) return "1 tick ago";
  return `${d} ticks ago`;
}
