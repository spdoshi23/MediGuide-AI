export function validCoords(f: { lat: number; lng: number }) {
  return Number.isFinite(f.lat) && Number.isFinite(f.lng) && Math.abs(f.lat) <= 90 && Math.abs(f.lng) <= 180 && !(f.lat === 0 && f.lng === 0);
}
export function directionsUrl(f: { lat: number; lng: number }) {
  return `https://www.google.com/maps/dir/?api=1&destination=${f.lat.toFixed(6)},${f.lng.toFixed(6)}`;
}
export function searchUrl(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
export function doctorSearchUrl(speciality: string) {
  return searchUrl(`${speciality} doctors Bengaluru`);
}
/** Exact-coordinate directions when coordinates are valid; otherwise a name + city search (never a guessed address). */
export function mapsLinkFor(f: { lat: number; lng: number; name: string }): { kind: "directions" | "search" | "none"; href: string } {
  if (validCoords(f)) return { kind: "directions", href: directionsUrl(f) };
  if (f.name?.trim()) return { kind: "search", href: searchUrl(`${f.name.trim()} Bengaluru`) };
  return { kind: "none", href: "" };
}
