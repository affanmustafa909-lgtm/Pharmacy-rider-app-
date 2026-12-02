import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { PrimaryButton } from '../components/ui';
import { loadRiderOrders } from '../lib/api';
import { ensureLocationPermission, getCurrentPosition } from '../lib/location';
import { isInProgress, statusBadge } from '../lib/orderStatus';
import type { RiderOrder } from '../types';
import { colors, spacing, typography } from '../theme';
import type { AppStackParamList } from '../navigation/types';

function mapHtml(lat: number, lng: number, label: string) {
  return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>html,body,#map{margin:0;height:100%;background:#E8F7F3} .pin{background:#0F8A6A;color:#fff;border-radius:12px;padding:4px 8px;font:12px sans-serif}</style>
</head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
const map = L.map('map').setView([${lat}, ${lng}], 14);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19}).addTo(map);
L.marker([${lat}, ${lng}]).addTo(map).bindPopup(${JSON.stringify(label)});
</script></body></html>`;
}

export function MapScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const [order, setOrder] = useState<RiderOrder | null>(null);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setError('');
    try {
      const rows = await loadRiderOrders();
      const active =
        rows.find((row) => row.status === 'out_for_delivery') ||
        rows.find(isInProgress) ||
        rows[0] ||
        null;
      setOrder(active);
      const allowed = await ensureLocationPermission();
      if (allowed) {
        const pos = await getCurrentPosition();
        setCoords(pos);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load map');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const badge = order ? statusBadge(order.status) : null;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Live Tracking</Text>
        {badge ? (
          <View style={[styles.pill, { backgroundColor: badge.background }]}>
            <Text style={{ color: badge.color, fontWeight: '800', fontSize: 11 }}>{badge.label}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.mapWrap}>
        {coords ? (
          <WebView
            originWhitelist={['*']}
            source={{
              html: mapHtml(coords.latitude, coords.longitude, order?.number || 'You'),
            }}
            style={styles.map}
          />
        ) : (
          <View style={styles.mapPlaceholder}>
            <Text style={styles.placeholderText}>
              {error || 'Enable location to show the live map.'}
            </Text>
          </View>
        )}

        {order ? (
          <View style={styles.overlay}>
            <Text style={styles.onWay}>
              {order.status === 'out_for_delivery' ? 'On the way' : badge?.label || 'Assigned'}
            </Text>
            <Text style={styles.eta}>{order.addressLine || order.storeAddress || 'Delivery address'}</Text>
            <PrimaryButton
              label="Open order tracking"
              onPress={() => navigation.navigate('LiveTracking', { number: order.number })}
            />
          </View>
        ) : (
          <View style={styles.overlay}>
            <Text style={styles.onWay}>No active delivery</Text>
            <Text style={styles.eta}>Assigned in-progress orders will appear here.</Text>
          </View>
        )}
      </View>

      <View style={[styles.stepper, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {['Assigned', 'Picked Up', 'On the Way', 'Delivered'].map((label, index) => {
          const activeIndex =
            order?.status === 'placed'
              ? 0
              : order?.status === 'preparing'
                ? 1
                : order?.status === 'out_for_delivery'
                  ? 2
                  : order?.status === 'delivered'
                    ? 3
                    : -1;
          const on = index <= activeIndex;
          return (
            <View key={label} style={styles.step}>
              <View style={[styles.dot, on && styles.dotOn]} />
              <Text style={[styles.stepLabel, on && styles.stepLabelOn]}>{label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { ...typography.title },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  mapWrap: { flex: 1, marginHorizontal: spacing.lg, borderRadius: 20, overflow: 'hidden' },
  map: { flex: 1 },
  mapPlaceholder: {
    flex: 1,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  placeholderText: { color: colors.textSecondary, textAlign: 'center' },
  overlay: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  onWay: { fontWeight: '800', fontSize: 16, color: colors.text },
  eta: { color: colors.textSecondary, fontSize: 12, marginBottom: 4 },
  stepper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    backgroundColor: colors.surface,
  },
  step: { alignItems: 'center', flex: 1 },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.border,
    marginBottom: 6,
  },
  dotOn: { backgroundColor: colors.primary },
  stepLabel: { fontSize: 10, color: colors.textMuted, fontWeight: '600' },
  stepLabelOn: { color: colors.primary },
});
