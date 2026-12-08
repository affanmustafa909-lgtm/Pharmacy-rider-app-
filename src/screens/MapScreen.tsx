import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { PrimaryButton } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { useTheme } from '../context/ThemeContext';
import { loadRiderOrders } from '../lib/api';
import {
  getGpsSnapshot,
  pingRiderGpsNow,
  subscribeGps,
  type GpsSnapshot,
} from '../lib/riderGps';
import { isInProgress, statusBadge } from '../lib/orderStatus';
import type { RiderOrder } from '../types';
import type { AppColors } from '../theme';
import { spacing, typography } from '../theme';
import { leafletGooglePakistanTilesJs, PAKISTAN_MAP_CENTER } from '../lib/pakistanMaps';
import type { AppStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<AppStackParamList, 'Map'>;

function mapHtml(lat: number, lng: number, label: string, bg: string) {
  return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>html,body,#map{margin:0;height:100%;background:${bg}} .pin{background:#0F8A6A;color:#fff;border-radius:12px;padding:4px 8px;font:12px sans-serif}</style>
</head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
const map = L.map('map').setView([${lat}, ${lng}], 14);
${leafletGooglePakistanTilesJs()}
L.marker([${lat}, ${lng}]).addTo(map).bindPopup(${JSON.stringify(label)});
</script></body></html>`;
}

export function MapScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const { t } = useI18n();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [order, setOrder] = useState<RiderOrder | null>(null);
  const [gps, setGps] = useState<GpsSnapshot>(getGpsSnapshot());
  const [error, setError] = useState('');

  useEffect(() => subscribeGps(setGps), []);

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
      await pingRiderGpsNow(false);
      const snap = getGpsSnapshot();
      if (snap.status === 'permission_denied') setError(t('map.enableLocation'));
      else if (snap.status === 'gps_disabled') setError(t('gps.disabled'));
      else if (snap.status === 'network_error') setError(t('gps.network'));
      else if (!active) setError(t('map.noActive'));
      else setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'));
    }
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const coords =
    gps.latitude != null && gps.longitude != null
      ? { latitude: gps.latitude, longitude: gps.longitude }
      : { ...PAKISTAN_MAP_CENTER };

  const badge = order ? statusBadge(order.status, colors, t) : null;
  const steps = [
    t('map.stepAssigned'),
    t('map.stepPicked'),
    t('map.stepOnWay'),
    t('map.stepDelivered'),
  ];

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          hitSlop={8}
        >
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <Text style={styles.title}>{t('map.title')}</Text>
        {badge ? (
          <View style={[styles.pill, { backgroundColor: badge.background }]}>
            <Text style={{ color: badge.color, fontWeight: '800', fontSize: 11 }}>{badge.label}</Text>
          </View>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>

      <View style={styles.mapWrap}>
        <WebView
          originWhitelist={['*']}
          source={{
            html: mapHtml(
              coords.latitude,
              coords.longitude,
              order?.number || t('map.you'),
              colors.primarySoft,
            ),
          }}
          style={styles.map}
        />
        {error ? (
          <View style={styles.mapPlaceholder}>
            <Text style={styles.placeholderText}>{error}</Text>
          </View>
        ) : null}

        {order ? (
          <View style={styles.overlay}>
            <Text style={styles.onWay}>
              {order.status === 'out_for_delivery' ? t('map.onWay') : badge?.label || t('map.stepAssigned')}
            </Text>
            <Text style={styles.eta}>{order.addressLine || order.storeAddress || t('order.address')}</Text>
            <PrimaryButton
              label={t('map.openTracking')}
              onPress={() => navigation.navigate('LiveTracking', { number: order.number })}
            />
          </View>
        ) : (
          <View style={styles.overlay}>
            <Text style={styles.onWay}>{t('map.noActive')}</Text>
            <Text style={styles.eta}>{t('map.noActiveHint')}</Text>
          </View>
        )}
      </View>

      <View style={[styles.stepper, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {steps.map((label, index) => {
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

function createStyles(colors: AppColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.sm,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backText: { fontSize: 18, color: colors.text, fontWeight: '600' },
    headerSpacer: { width: 40 },
    title: { ...typography.title, flex: 1, color: colors.text },
    pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
    mapWrap: { flex: 1, marginHorizontal: spacing.lg, borderRadius: 20, overflow: 'hidden' },
    map: { flex: 1 },
    mapPlaceholder: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(255,255,255,0.88)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      zIndex: 2,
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
}
