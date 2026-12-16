import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '../components/ui';
import { useTheme } from '../context/ThemeContext';
import { optimizeRiderRoute } from '../lib/api';
import { getGpsSnapshot, subscribeGps, type GpsSnapshot } from '../lib/riderGps';
import { openGoogleMapsNavigation, openWazeNavigation } from '../lib/navigationLinks';
import {
  evaluateRouteDeviation,
  type LatLng,
} from '../lib/routeDeviation';
import type { AppStackParamList } from '../navigation/types';
import { spacing, typography } from '../theme';

type RoutePayload = Awaited<ReturnType<typeof optimizeRiderRoute>>['route'];

export function RouteOptimizeScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [route, setRoute] = useState<RoutePayload | null>(null);
  const [monitorNote, setMonitorNote] = useState('');
  const [monitoring, setMonitoring] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<GpsSnapshot>(getGpsSnapshot());

  const lastRecalcAtMs = useRef(0);
  const consecutiveOffRoute = useRef(0);
  const lastSample = useRef<LatLng | null>(null);
  const recalcInFlight = useRef(false);
  const routeRef = useRef<RoutePayload | null>(null);
  const focusedRef = useRef(true);

  useEffect(() => {
    routeRef.current = route;
  }, [route]);

  const refresh = useCallback(async (reason: 'manual' | 'deviation' | 'resume' = 'manual') => {
    if (recalcInFlight.current) return;
    recalcInFlight.current = true;
    setBusy(true);
    if (reason === 'manual') setError('');
    try {
      const snap = getGpsSnapshot();
      if (snap.status === 'permission_denied' || snap.status === 'gps_disabled') {
        setMonitorNote(snap.message);
      }
      const payload = await optimizeRiderRoute({
        originLat: snap.latitude ?? undefined,
        originLng: snap.longitude ?? undefined,
      });
      setRoute(payload.route);
      routeRef.current = payload.route;
      lastRecalcAtMs.current = Date.now();
      consecutiveOffRoute.current = 0;
      if (snap.latitude != null && snap.longitude != null) {
        lastSample.current = { lat: snap.latitude, lng: snap.longitude };
      }
      setMonitoring(payload.route.stops.length > 0);
      setMonitorNote(
        reason === 'deviation'
          ? `Route recalculated after deviation · ${payload.route.distanceKm.toFixed(1)} km · ~${Math.round(payload.route.durationSec / 60)} min (not traffic-aware)`
          : payload.route.stops.length
            ? 'Monitoring GPS for meaningful route deviation…'
            : 'No active stops — monitoring stopped.',
      );
      if (!payload.route.stops.length) {
        setMonitoring(false);
      }
    } catch (err) {
      if (reason === 'manual') {
        setRoute(null);
        routeRef.current = null;
        setMonitoring(false);
      }
      setError(err instanceof Error ? err.message : 'Could not optimize route');
      setMonitorNote(
        reason === 'deviation'
          ? 'Deviation detected but recalculation failed — will retry after cooldown.'
          : '',
      );
    } finally {
      setBusy(false);
      recalcInFlight.current = false;
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      return () => {
        focusedRef.current = false;
        setMonitoring(false);
      };
    }, []),
  );

  useEffect(() => {
    const unsub = subscribeGps((snap) => {
      setGpsStatus(snap);
      if (!focusedRef.current || !monitoring) return;

      if (snap.status === 'no_active_delivery') {
        setMonitoring(false);
        setRoute(null);
        routeRef.current = null;
        setMonitorNote('Trip ended — deviation monitoring stopped.');
        return;
      }

      if (
        snap.status === 'permission_denied' ||
        snap.status === 'gps_disabled' ||
        snap.status === 'network_error' ||
        snap.status === 'error'
      ) {
        setMonitorNote(`GPS: ${snap.message}`);
        return;
      }

      if (snap.latitude == null || snap.longitude == null) return;
      const current = routeRef.current;
      if (!current?.stops?.length) {
        setMonitoring(false);
        return;
      }

      const geometry = current.geometry?.coordinates ?? null;
      const stopPath: LatLng[] = current.stops.map((s) => ({ lat: s.lat, lng: s.lng }));
      const decision = evaluateRouteDeviation({
        lat: snap.latitude,
        lng: snap.longitude,
        geometry,
        stopPath,
        lastRecalcAtMs: lastRecalcAtMs.current,
        consecutiveOffRoute: consecutiveOffRoute.current,
        lastSample: lastSample.current,
      });
      lastSample.current = { lat: snap.latitude, lng: snap.longitude };
      consecutiveOffRoute.current = decision.consecutiveOffRoute;

      if (decision.reason === 'ignored_jitter') return;

      if (decision.shouldRecalculate) {
        setMonitorNote(
          `Off route by ~${decision.distanceM} m — recalculating (not traffic-aware)…`,
        );
        void refresh('deviation');
        return;
      }

      if (decision.offRoute) {
        setMonitorNote(
          `Off route by ~${decision.distanceM} m (${decision.consecutiveOffRoute}/3 samples) — waiting to confirm…`,
        );
      } else if (decision.distanceM != null) {
        setMonitorNote(`On route · ~${decision.distanceM} m from path · monitoring…`);
      }
    });
    return unsub;
  }, [monitoring, refresh]);

  return (
    <ScrollView
      contentContainerStyle={[styles.screen, { paddingTop: insets.top + 12, backgroundColor: colors.background }]}
      refreshControl={<RefreshControl refreshing={busy} onRefresh={() => void refresh('manual')} />}
    >
      <Text style={[typography.title, { color: colors.text }]}>Smart route</Text>
      <Text style={[styles.sub, { color: colors.textMuted }]}>
        Optimizes active delivery stops via backend OSRM. Not traffic-aware. After optimize, GPS is monitored for
        meaningful deviation (drift filtered; cooldown between recalcs). Monitoring stops when the trip ends.
      </Text>

      <PrimaryButton
        label={busy ? 'Optimizing…' : 'Optimize active deliveries'}
        disabled={busy}
        onPress={() => void refresh('manual')}
      />

      {error ? <Text style={{ color: colors.danger, marginTop: 10 }}>{error}</Text> : null}
      {busy && !route ? <ActivityIndicator style={{ marginTop: 16 }} color={colors.primary} /> : null}

      <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface, marginTop: 12 }]}>
        <Text style={{ color: colors.text, fontWeight: '800' }}>
          Auto-recalc: {monitoring ? 'ON' : 'OFF'}
        </Text>
        <Text style={{ color: colors.textMuted, marginTop: 4 }}>
          GPS: {gpsStatus.status}
          {gpsStatus.latitude != null
            ? ` · ${gpsStatus.latitude.toFixed(5)}, ${gpsStatus.longitude?.toFixed(5)}`
            : ''}
        </Text>
        {monitorNote ? (
          <Text style={{ color: colors.text, marginTop: 8 }}>{monitorNote}</Text>
        ) : null}
        {monitoring ? (
          <PrimaryButton
            label="Stop monitoring"
            disabled={busy}
            onPress={() => {
              setMonitoring(false);
              setMonitorNote('Monitoring stopped.');
            }}
          />
        ) : null}
      </View>

      {route ? (
        <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Text style={{ color: colors.text, fontWeight: '800' }}>
            {route.distanceKm.toFixed(1)} km · ~{Math.round(route.durationSec / 60)} min
          </Text>
          <Text style={{ color: colors.textMuted, marginTop: 4 }}>
            Provider: {route.provider}
            {route.trafficAware ? ' · traffic-aware' : ' · no live traffic'}
          </Text>
          {route.warning ? (
            <Text style={{ color: colors.danger, marginTop: 8 }}>{route.warning}</Text>
          ) : null}

          {route.stops.map((stop) => (
            <View key={stop.orderNumber} style={[styles.stop, { borderColor: colors.border }]}>
              <Text style={{ color: colors.text, fontWeight: '800' }}>
                {stop.sequence}. {stop.orderNumber}
              </Text>
              <Text style={{ color: colors.textMuted }}>{stop.addressLine || 'Delivery stop'}</Text>
              <View style={styles.row}>
                <Pressable onPress={() => navigation.navigate('OrderDetail', { number: stop.orderNumber })}>
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>Open order</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    openGoogleMapsNavigation({
                      lat: stop.lat,
                      lng: stop.lng,
                      address: stop.orderNumber,
                    })
                  }
                >
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>Maps</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    openWazeNavigation({
                      lat: stop.lat,
                      lng: stop.lng,
                    })
                  }
                >
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>Waze</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: spacing.lg, paddingBottom: 40, gap: 10 },
  sub: { lineHeight: 20, marginBottom: 8 },
  card: { marginTop: 12, borderWidth: 1, borderRadius: 14, padding: 14 },
  stop: { borderTopWidth: 1, marginTop: 12, paddingTop: 12, gap: 4 },
  row: { flexDirection: 'row', gap: 16, marginTop: 8 },
});
