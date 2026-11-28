import boundary from "./data/bengaluru_urban.json";
import placeData from "./data/bengaluru_places.json";

/** Geographic scope: OpenStreetMap relation 2020589 (Bengaluru Urban district). (c) OpenStreetMap contributors, ODbL. */
const rings = boundary.rings as [number, number][][];
const bbox = rings.reduce(
  (b, r) => r.reduce((a, [x, y]) => ({ minX: Math.min(a.minX, x), maxX: Math.max(a.maxX, x), minY: Math.min(a.minY, y), maxY: Math.max(a.maxY, y) }), b),
  { minX: 180, maxX: -180, minY: 90, maxY: -90 },
);

export function inBengaluruUrban(lat: number | null | undefined, lng: number | null | undefined): boolean {
  if (typeof lat !== "number" || typeof lng !== "number" || !Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lng < bbox.minX || lng > bbox.maxX || lat < bbox.minY || lat > bbox.maxY) return false;
  let inside = false; // even-odd ray casting over all outer rings
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

/** Postcodes outside the 560-562 range (Bengaluru + immediate surroundings) contradict a Bengaluru position. */
export function postcodeConflicts(postcode: string | null | undefined): boolean {
  if (!postcode) return false;
  const p = postcode.replace(/\s/g, "");
  return /^\d{6}$/.test(p) ? !/^56[0-2]/.test(p) : false;
}

const places = (placeData as unknown as { places: Record<string, [number, number][]> }).places;
function km(aLat: number, aLng: number, bLat: number, bLng: number) {
  const dy = (aLat - bLat) * 111.2, dx = (aLng - bLng) * 111.2 * Math.cos((aLat * Math.PI) / 180);
  return Math.hypot(dx, dy);
}
/**
 * A locality label is kept only if an OpenStreetMap place node of that name exists INSIDE the Bengaluru Urban
 * boundary and within 6 km of the listing's own coordinates. Name text alone is never trusted.
 */
export function validLocality(name: string | null | undefined, lat: number, lng: number): boolean {
  if (!name) return false;
  const base = name.trim().toLowerCase();
  const cands = new Set([base, base.split(",")[0].trim(), base.replace(/\s+\d+(st|nd|rd|th)\s+(stage|block|phase|main|cross|sector)\b.*$/, "").trim()]);
  for (const c of cands) for (const [pl, pg] of places[c] ?? []) if (km(lat, lng, pl, pg) <= 6) return true;
  return false;
}

/** Centre of a named OpenStreetMap place inside Bengaluru Urban (exact name, else unique prefix), or null. */
export function findPlaces(name: string): { lat: number; lng: number } | null {
  const k = name.trim().toLowerCase();
  let pts = places[k];
  if (!pts) { const m = Object.keys(places).filter((x) => x.startsWith(k)); if (k.length >= 4 && m.length) pts = places[m.sort((a, b) => a.length - b.length)[0]]; }
  if (!pts?.length) return null;
  return { lat: pts[0][0], lng: pts[0][1] };
}
