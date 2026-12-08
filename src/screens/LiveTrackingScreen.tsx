import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { useI18n } from '../context/I18nContext';
import { useTheme } from '../context/ThemeContext';
import { loadRiderOrder } from '../lib/api';
import {
  getGpsSnapshot,
  pingRiderGpsNow,
  subscribeGps,
  type GpsSnapshot,
} from '../lib/riderGps';
import { leafletGooglePakistanTilesJs, PAKISTAN_MAP_CENTER } from '../lib/pakistanMaps';
import { statusBadge } from '../lib/orderStatus';
import type { RiderOrder } from '../types';
import type { AppColors } from '../theme';
import { spacing, typography } from '../theme';
import type { AppStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'LiveTracking'>;

function mapHtml(lat: number, lng: number, label: string) {
  return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>html,body,#map{margin:0;height:100%;} .badge{background:#0F8A6A;color:#fff;padding:6px 10px;border-radius:12px;font:600 12px sans-serif}</style>
</head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
const map=L.map('map').setView([${lat},${lng}],15);
${leafletGooglePakistanTilesJs()}
L.circleMarker([${lat},${lng}],{radius:10,color:'#0F8A6A',fillColor:'#17A589',fillOpacity:1}).addTo(map)
  .bindPopup(${JSON.stringify(label)});
</script></body></html>`;
}

export function LiveTrackingScreen({ route, navigation }: Props) {
  const { number } = route.params;
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [order, setOrder] = useState<RiderOrder | null>(null);
  const [gps, setGps] = useState<GpsSnapshot>(getGpsSnapshot());
  const [error, setError] = useState('');

  useEffect(() => subscribeGps(setGps), []);

  const refresh = useCallback(async () => {
    try {
      const detail = await loadRiderOrder(number);
      setOrder(detail);
      await pingRiderGpsNow(false);
      const snap = getGpsSnapshot();
      if (snap.status === 'permission_denied') {
        setError(t('map.enableLocation'));
      } else if (snap.status === 'gps_disabled') {
        setError(t('gps.disabled'));
      } else if (snap.status === 'network_error') {
        setError(t('gps.network'));
      } else if (snap.status === 'no_active_delivery') {
        setError(t('map.noActive'));
      } else {
        setError(snap.status === 'error' ? snap.message : '');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'));
    }
  }, [number, t]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      // Map UI refresh only — GPS posts go through the shared riderGps loop.
      const id = setInterval(() => void refresh(), 20000);
      return () => clearInterval(id);
    }, [refresh]),
  );

  const coords =
    gps.latitude != null && gps.longitude != null
      ? { latitude: gps.latitude, longitude: gps.longitude }
      : { ...PAKISTAN_MAP_CENTER };

  const badge = order ? statusBadge(order.status, colors, t) : null;
  const activeIndex =
    order?.status === 'placed'
      ? 0
      : order?.status === 'preparing'
        ? 1
        : order?.status === 'out_for_delivery'
          ? 2
          : order?.status === 'delivered'
            ? 3
            : 0;

  const steps = [
    t('map.stepAssigned'),
    t('map.stepPicked'),
    t('map.stepOnWay'),
    t('map.stepDelivered'),
  ];

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={[styles.backText, { color: colors.text }]}>←</Text>
        </Pressable>
        <Text style={styles.title}>{t('tracking.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.mapWrap}>
        {coords ? (
          <WebView
            originWhitelist={['*']}
            source={{ html: mapHtml(coords.latitude, coords.longitude, number) }}
            style={{ flex: 1 }}
          />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>{error || t('tracking.waitingGps')}</Text>
          </View>
        )}
        <View style={styles.card}>
          <View style={styles.cardRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.onWay}>
                {order?.status === 'out_for_delivery'
                  ? t('map.onWay')
                  : badge?.label || t('tracking.title')}
              </Text>
              <Text style={styles.eta}>
                {order?.addressLine || t('tracking.destination')}
              </Text>
            </View>
            {badge ? (
              <View style={[styles.pill, { backgroundColor: badge.background }]}>
                <Text style={{ color: badge.color, fontWeight: '800', fontSize: 11 }}>
                  {t('tracking.inProgress')}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      <View style={[styles.stepper, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {steps.map((label, index) => {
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

function createStyles(colors: AppColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.sm,
    },
    back: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backText: { fontSize: 18 },
    title: { ...typography.title, fontSize: 18, color: colors.text },
    mapWrap: { flex: 1, marginHorizontal: spacing.lg, borderRadius: 20, overflow: 'hidden' },
    placeholder: {
      flex: 1,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    placeholderText: { color: colors.textSecondary, textAlign: 'center' },
    card: {
      position: 'absolute',
      left: 12,
      right: 12,
      bottom: 12,
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 14,
    },
    cardRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    onWay: { fontWeight: '800', fontSize: 16, color: colors.text },
    eta: { marginTop: 4, color: colors.textSecondary, fontSize: 12 },
    pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
    stepper: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
      backgroundColor: colors.surface,
    },
    step: { alignItems: 'center', flex: 1 },
    dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.border, marginBottom: 6 },
    dotOn: { backgroundColor: colors.primary },
    stepLabel: { fontSize: 10, color: colors.textMuted, fontWeight: '600' },
    stepLabelOn: { color: colors.primary },
  });
}
