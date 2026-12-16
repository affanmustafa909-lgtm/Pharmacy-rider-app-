/** Straight-line meters — used only for deviation checks, never as invented traffic. */
export function haversineMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * 6371000 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export type LatLng = { lat: number; lng: number }

/** Distance from point to polyline (GeoJSON [lng,lat] pairs or LatLng[]). */
export function distanceToRouteMeters(
  point: LatLng,
  geometry: Array<[number, number]> | LatLng[] | null | undefined,
): number | null {
  if (!geometry || geometry.length < 2) return null
  const pts: LatLng[] = geometry.map((g) =>
    Array.isArray(g) ? { lat: g[1], lng: g[0] } : g,
  )
  let best = Number.POSITIVE_INFINITY
  for (let i = 0; i < pts.length - 1; i += 1) {
    const d = distanceToSegmentMeters(point, pts[i]!, pts[i + 1]!)
    if (d < best) best = d
  }
  return Number.isFinite(best) ? best : null
}

function distanceToSegmentMeters(p: LatLng, a: LatLng, b: LatLng): number {
  // Equirectangular projection around segment for short urban distances.
  const meanLat = toRad((a.lat + b.lat) / 2)
  const ax = (a.lng * Math.PI) / 180 * Math.cos(meanLat)
  const ay = (a.lat * Math.PI) / 180
  const bx = (b.lng * Math.PI) / 180 * Math.cos(meanLat)
  const by = (b.lat * Math.PI) / 180
  const px = (p.lng * Math.PI) / 180 * Math.cos(meanLat)
  const py = (p.lat * Math.PI) / 180
  const dx = bx - ax
  const dy = by - ay
  const len2 = dx * dx + dy * dy
  if (len2 < 1e-18) return haversineMeters(p, a)
  let t = ((px - ax) * dx + (py - ay) * dy) / len2
  t = Math.max(0, Math.min(1, t))
  const qx = ax + t * dx
  const qy = ay + t * dy
  const qLat = (qy * 180) / Math.PI
  const qLng = (qx * 180) / Math.PI / Math.cos(meanLat)
  return haversineMeters(p, { lat: qLat, lng: qLng })
}

function toRad(d: number) {
  return (d * Math.PI) / 180
}

/** Fallback when geometry is missing: distance to nearest stop polyline (origin→stops). */
export function distanceToStopPathMeters(point: LatLng, stops: LatLng[]): number | null {
  if (stops.length < 1) return null
  if (stops.length === 1) return haversineMeters(point, stops[0]!)
  return distanceToRouteMeters(point, stops)
}

export type DeviationMonitorConfig = {
  /** Meters off-route before counting a sample as deviant. */
  thresholdMeters: number
  /** Consecutive deviant samples required (filters GPS jitter). */
  consecutiveRequired: number
  /** Minimum ms between automatic recalculations. */
  cooldownMs: number
  /** Ignore tiny movements as noise. */
  minMoveMeters: number
}

export const DEFAULT_DEVIATION_CONFIG: DeviationMonitorConfig = {
  thresholdMeters: 180,
  consecutiveRequired: 3,
  cooldownMs: 90_000,
  minMoveMeters: 25,
}

export type DeviationSampleInput = {
  lat: number
  lng: number
  nowMs?: number
  geometry?: Array<[number, number]> | null
  stopPath?: LatLng[]
  lastRecalcAtMs: number
  consecutiveOffRoute: number
  lastSample?: LatLng | null
  config?: Partial<DeviationMonitorConfig>
}

export type DeviationSampleResult = {
  offRoute: boolean
  distanceM: number | null
  consecutiveOffRoute: number
  shouldRecalculate: boolean
  reason?: string
}

/**
 * Pure deviation decision — no network. Callers recalculate and then reset consecutiveOffRoute.
 */
export function evaluateRouteDeviation(input: DeviationSampleInput): DeviationSampleResult {
  const cfg = { ...DEFAULT_DEVIATION_CONFIG, ...input.config }
  const now = input.nowMs ?? Date.now()
  const point = { lat: input.lat, lng: input.lng }

  if (input.lastSample) {
    const moved = haversineMeters(point, input.lastSample)
    if (moved < cfg.minMoveMeters) {
      return {
        offRoute: false,
        distanceM: null,
        consecutiveOffRoute: input.consecutiveOffRoute,
        shouldRecalculate: false,
        reason: 'ignored_jitter',
      }
    }
  }

  let distanceM =
    distanceToRouteMeters(point, input.geometry) ??
    distanceToStopPathMeters(point, input.stopPath || [])

  if (distanceM == null) {
    return {
      offRoute: false,
      distanceM: null,
      consecutiveOffRoute: 0,
      shouldRecalculate: false,
      reason: 'no_geometry',
    }
  }

  const offRoute = distanceM > cfg.thresholdMeters
  const consecutiveOffRoute = offRoute ? input.consecutiveOffRoute + 1 : 0
  const cooledDown = now - input.lastRecalcAtMs >= cfg.cooldownMs
  const shouldRecalculate =
    offRoute && consecutiveOffRoute >= cfg.consecutiveRequired && cooledDown

  return {
    offRoute,
    distanceM: Math.round(distanceM),
    consecutiveOffRoute,
    shouldRecalculate,
    reason: shouldRecalculate
      ? 'deviated'
      : offRoute
        ? 'accumulating'
        : 'on_route',
  }
}
