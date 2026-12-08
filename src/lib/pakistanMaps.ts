/** Pakistan map defaults for Hera Rider (Google Maps). */

export const PAKISTAN_MAP_CENTER = {
  latitude: 24.8607,
  longitude: 67.0011,
} as const;

/** Approx Pakistan bounding box (lat/lng). */
export const PAKISTAN_BOUNDS = {
  south: 23.6,
  west: 60.85,
  north: 37.2,
  east: 77.15,
} as const;

export function isPakistanCoordinate(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= PAKISTAN_BOUNDS.south &&
    lat <= PAKISTAN_BOUNDS.north &&
    lng >= PAKISTAN_BOUNDS.west &&
    lng <= PAKISTAN_BOUNDS.east
  );
}

/** Ensure free-text destinations resolve inside Pakistan on Google Maps. */
export function pakistanBiasedQuery(address?: string | null): string {
  const raw = String(address || '').trim();
  if (!raw) return 'Pakistan';
  if (/pakistan|\bpk\b/i.test(raw)) return raw;
  return `${raw}, Pakistan`;
}

/**
 * Leaflet tile layer snippet — Google Maps roadmap tiles, locked to Pakistan.
 * Used inside WebView HTML map shells.
 */
export function leafletGooglePakistanTilesJs(): string {
  return `
var pkSW=L.latLng(${PAKISTAN_BOUNDS.south},${PAKISTAN_BOUNDS.west});
var pkNE=L.latLng(${PAKISTAN_BOUNDS.north},${PAKISTAN_BOUNDS.east});
map.setMaxBounds(L.latLngBounds(pkSW,pkNE));
map.options.maxBoundsViscosity=1.0;
L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',{
  maxZoom:20,
  attribution:'&copy; Google Maps (Pakistan)'
}).addTo(map);
`;
}

export function googleMapsSearchUrl(input: {
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
}): string {
  const hasCoords =
    typeof input.lat === 'number' &&
    typeof input.lng === 'number' &&
    Number.isFinite(input.lat) &&
    Number.isFinite(input.lng);
  const query = hasCoords
    ? `${input.lat},${input.lng}`
    : pakistanBiasedQuery(input.address);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}&hl=en&gl=pk`;
}

export function googleMapsDirectionsUrl(input: {
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
}): string {
  const hasCoords =
    typeof input.lat === 'number' &&
    typeof input.lng === 'number' &&
    Number.isFinite(input.lat) &&
    Number.isFinite(input.lng);
  const destination = hasCoords
    ? `${input.lat},${input.lng}`
    : pakistanBiasedQuery(input.address);
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&travelmode=driving&hl=en&gl=pk`;
}
