import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  distanceToRouteMeters,
  evaluateRouteDeviation,
  haversineMeters,
} from './routeDeviation'

describe('routeDeviation', () => {
  it('measures near-zero for identical points', () => {
    assert.ok(haversineMeters({ lat: 33.68, lng: 73.04 }, { lat: 33.68, lng: 73.04 }) < 1)
  })

  it('finds small distance to a straight polyline', () => {
    const d = distanceToRouteMeters(
      { lat: 33.6845, lng: 73.0479 },
      [
        [73.0479, 33.684],
        [73.0479, 33.685],
      ],
    )
    assert.ok(d != null && d < 80)
  })

  it('ignores GPS jitter below minMoveMeters', () => {
    const r = evaluateRouteDeviation({
      lat: 33.6844,
      lng: 73.0479,
      lastSample: { lat: 33.68441, lng: 73.04791 },
      geometry: [
        [73.0479, 33.684],
        [73.05, 33.69],
      ],
      lastRecalcAtMs: 0,
      consecutiveOffRoute: 0,
    })
    assert.equal(r.reason, 'ignored_jitter')
    assert.equal(r.shouldRecalculate, false)
  })

  it('requires consecutive off-route samples and cooldown before recalc', () => {
    const geometry: Array<[number, number]> = [
      [73.0479, 33.684],
      [73.048, 33.6841],
    ]
    // Far from the tiny segment (~>1km)
    const far = { lat: 33.7, lng: 73.08 }
    let consecutive = 0
    let should = false
    for (let i = 0; i < 3; i += 1) {
      const r = evaluateRouteDeviation({
        ...far,
        lat: far.lat + i * 0.001,
        lng: far.lng + i * 0.001,
        geometry,
        lastRecalcAtMs: Date.now(), // still cooling down
        consecutiveOffRoute: consecutive,
        lastSample: null,
        nowMs: Date.now(),
      })
      consecutive = r.consecutiveOffRoute
      should = r.shouldRecalculate
    }
    assert.equal(should, false)
    assert.ok(consecutive >= 3)

    const ready = evaluateRouteDeviation({
      ...far,
      lat: far.lat + 0.004,
      lng: far.lng + 0.004,
      geometry,
      lastRecalcAtMs: Date.now() - 120_000,
      consecutiveOffRoute: consecutive,
      lastSample: null,
      nowMs: Date.now(),
    })
    assert.equal(ready.shouldRecalculate, true)
    assert.equal(ready.offRoute, true)
  })
})
