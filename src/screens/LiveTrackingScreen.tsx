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

function buildMapHtml(input: {
  riderLat: number | null;
  riderLng: number | null;
  storeLat: number | null;
  storeLng: number | null;
  label: string;
  destinationText: string;
  hasLiveGps: boolean;
}) {
  const hasRider = input.riderLat != null && input.riderLng != null && input.hasLiveGps;
  const hasStore = input.storeLat != null && input.storeLng != null;
  const centerLat = hasRider
    ? (input.riderLat as number)
    : hasStore
      ? (input.storeLat as number)
      : PAKISTAN_MAP_CENTER.latitude;
  const centerLng = hasRider
    ? (input.riderLng as number)
    : hasStore
      ? (input.storeLng as number)
      : PAKISTAN_MAP_CENTER.longitude;

  return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>
html,body,#map{margin:0;height:100%;}
.note{position:absolute;left:10px;right:10px;bottom:12px;z-index:500;background:rgba(15,30,28,.88);color:#fff;padding:10px 12px;border-radius:12px;font:600 12px/1.35 sans-serif}
</style>
</head><body><div id="map"></div>
<div id="destNote" class="note" style="display:none"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
(function(){
  const note=${JSON.stringify(input.destinationText || '')};
  const noteEl=document.getElementById('destNote');
  if (note && noteEl) { noteEl.style.display='block'; noteEl.textContent=note; }
  const map=L.map('map').setView([${centerLat},${centerLng}],${hasRider || hasStore ? 15 : 11});
  ${leafletGooglePakistanTilesJs()}
  const bounds=[];
  ${
    hasStore
      ? `const store=[${input.storeLat},${input.storeLng}];
  L.marker(store).addTo(map).bindPopup('Pharmacy pickup');
  bounds.push(store);`
      : ''
  }
  ${
    hasRider
      ? `const rider=[${input.riderLat},${input.riderLng}];
  L.circleMarker(rider,{radius:10,color:'#0F8A6A',fillColor:'#17A589',fillOpacity:1}).addTo(map)
    .bindPopup(${JSON.stringify(input.label)});
  bounds.push(rider);`
      : ''
  }
  if (bounds.length > 1) map.fitBounds(L.latLngBounds(bounds).pad(0.3));
  else if (bounds.length === 1) map.setView(bounds[0], 15);
})();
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

  const hasLiveGps =
    gps.latitude != null &&
    gps.longitude != null &&
    (gps.status === 'active' || gps.status === 'network_error');
  const storeLat =
    typeof order?.storeLatitude === 'number' && Number.isFinite(order.storeLatitude)
      ? order.storeLatitude
      : null;
  const storeLng =
    typeof order?.storeLongitude === 'number' && Number.isFinite(order.storeLongitude)
      ? order.storeLongitude
      : null;

  const mapHtml = buildMapHtml({
    riderLat: hasLiveGps ? gps.latitude : null,
    riderLng: hasLiveGps ? gps.longitude : null,
    storeLat,
    storeLng,
    label: number,
    destinationText: order?.addressLine
      ? `Deliver to: ${order.addressLine}${hasLiveGps ? '' : ' · waiting for live GPS'}`
      : hasLiveGps
        ? 'Live rider location'
        : 'Waiting for live GPS — destination has no invented coordinates',
    hasLiveGps,
  });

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

  const gpsLabel = hasLiveGps
    ? `Live GPS · ${gps.latitude?.toFixed(5)}, ${gps.longitude?.toFixed(5)}${
        gps.lastSentAt ? ` · sent ${new Date(gps.lastSentAt).toLocaleTimeString()}` : ''
      }`
    : gps.status === 'no_active_delivery'
      ? t('map.noActive')
      : error || gps.message || t('tracking.waitingGps');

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
        <WebView
          key={`rider-map-${hasLiveGps}-${gps.latitude}-${gps.longitude}-${storeLat}-${storeLng}`}
          originWhitelist={['*']}
          source={{ html: mapHtml }}
          style={{ flex: 1 }}
        />
        <View style={styles.card}>
          <View style={styles.cardRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.onWay}>
                {order?.status === 'out_for_delivery'
                  ? t('map.onWay')
                  : badge?.label || t('tracking.title')}
              </Text>
              <Text style={styles.eta}>{order?.addressLine || t('tracking.destination')}</Text>
              <Text style={styles.gpsMeta}>{gpsLabel}</Text>
              {storeLat == null || storeLng == null ? (
                <Text style={styles.gpsMeta}>
                  Pharmacy map pin unavailable until Backend includes store coordinates.
                </Text>
              ) : null}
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
    card: {
      position: 'absolute',
      left: 12,
      right: 12,
      top: 12,
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 12,
    },
    cardRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
    onWay: { fontWeight: '800', color: colors.text, fontSize: 15 },
    eta: { marginTop: 4, color: colors.textSecondary, lineHeight: 18 },
    gpsMeta: { marginTop: 6, color: colors.textMuted, fontSize: 11, lineHeight: 15 },
    pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
    stepper: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      gap: 6,
    },
    step: { flex: 1, alignItems: 'center', gap: 6 },
    dot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: colors.border,
    },
    dotOn: { backgroundColor: colors.primary },
    stepLabel: { fontSize: 10, color: colors.textMuted, textAlign: 'center' },
    stepLabelOn: { color: colors.text, fontWeight: '700' },
  });
}
