/** Rough ETA from road distance (city delivery heuristic). */
export function estimateEtaMinutes(distanceKm: number | null | undefined): number | null {
  if (distanceKm == null || !Number.isFinite(distanceKm) || distanceKm < 0) return null;
  // ~22 km/h average urban + 3 min fixed buffer
  return Math.max(5, Math.round(distanceKm * (60 / 22) + 3));
}

export function formatEtaLabel(distanceKm: number | null | undefined): string {
  const mins = estimateEtaMinutes(distanceKm);
  if (mins == null) return '';
  if (distanceKm != null) return `~${mins} min · ${distanceKm.toFixed(1)} km`;
  return `~${mins} min`;
}
