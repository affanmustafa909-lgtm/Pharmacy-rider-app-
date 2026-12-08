import React, { useCallback, useMemo, useState } from 'react';
import {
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

import { Card } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { useTheme } from '../context/ThemeContext';
import { loadRiderHistory } from '../lib/api';
import { useCurrencyConfig } from '../lib/currency';
import { formatMoney } from '../lib/orderStatus';
import type { RiderHistoryItem } from '../types';
import type { AppStackParamList } from '../navigation/types';
import type { AppColors } from '../theme';
import { radii, shadows, spacing, typography } from '../theme';
import type { TranslationKey } from '../i18n/translations';

const FILTERS: { id: string; labelKey: TranslationKey }[] = [
  { id: 'all', labelKey: 'history.all' },
  { id: 'delivered', labelKey: 'history.delivered' },
  { id: 'cancelled', labelKey: 'history.cancelled' },
  { id: 'rejected', labelKey: 'history.rejected' },
  { id: 'active', labelKey: 'history.active' },
];

export function DeliveryHistoryScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { t } = useI18n();
  const { colors } = useTheme();
  useCurrencyConfig();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [status, setStatus] = useState('all');
  const [items, setItems] = useState<RiderHistoryItem[]>([]);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError('');
    try {
      const next = await loadRiderHistory({ status });
      setItems(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setRefreshing(false);
    }
  }, [status, t]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          style={styles.backBtn}
        >
          <Text style={styles.backArrow}>←</Text>
        </Pressable>
        <Text style={styles.title}>{t('history.title')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.chipBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroll}
          contentContainerStyle={styles.chips}
        >
          {FILTERS.map((filter) => {
            const on = status === filter.id;
            return (
              <Pressable
                key={filter.id}
                style={[styles.chip, on && styles.chipOn]}
                onPress={() => setStatus(filter.id)}
              >
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{t(filter.labelKey)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
      >
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {items.length === 0 ? (
          <Card style={{ backgroundColor: colors.surface }}>
            <Text style={styles.empty}>{t('history.empty')}</Text>
          </Card>
        ) : (
          items.map((item) => (
            <Pressable
              key={`${item.orderNumber}-${item.status}-${item.updatedAt}`}
              onPress={() => {
                if (item.status !== 'rejected') {
                  navigation.navigate('OrderDetail', { number: item.orderNumber });
                }
              }}
            >
              <Card style={[styles.card, { backgroundColor: colors.surface }]}>
                <View style={styles.rowTop}>
                  <Text style={styles.orderId}>{item.orderNumber}</Text>
                  <View style={styles.statusPill}>
                    <Text style={styles.status}>{item.status.replace(/_/g, ' ')}</Text>
                  </View>
                </View>
                <Text style={styles.customer}>{item.customerName}</Text>
                <Text style={styles.meta} numberOfLines={2}>
                  {item.addressLine || '—'}
                </Text>
                <View style={styles.footerRow}>
                  <Text style={styles.meta}>
                    {item.deliveredAt
                      ? new Date(item.deliveredAt).toLocaleString()
                      : new Date(item.createdAt).toLocaleString()}
                  </Text>
                  <Text style={styles.fee}>
                    {t('history.fee')} {formatMoney(item.deliveryFee)}
                  </Text>
                </View>
                {item.reason ? <Text style={styles.reason}>{item.reason}</Text> : null}
              </Card>
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );
}

function createStyles(colors: AppColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingHorizontal: spacing.xl,
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: spacing.sm,
    },
    backBtn: { paddingVertical: 4, paddingRight: 8, width: 40 },
    backArrow: { color: colors.primary, fontWeight: '700', fontSize: 18 },
    title: { ...typography.title, fontSize: 18, color: colors.text, flex: 1, textAlign: 'center' },
    headerSpacer: { width: 40 },
    chipBar: {
      flexGrow: 0,
      flexShrink: 0,
      marginBottom: spacing.sm,
    },
    chipScroll: {
      flexGrow: 0,
    },
    chips: {
      paddingHorizontal: spacing.xl,
      alignItems: 'center',
      gap: 8,
      paddingVertical: 2,
    },
    chip: {
      height: 34,
      paddingHorizontal: 14,
      borderRadius: radii.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontWeight: '700', color: colors.textSecondary, fontSize: 12 },
    chipTextOn: { color: '#fff' },
    list: { flex: 1 },
    listContent: { paddingHorizontal: spacing.xl, paddingBottom: 40 },
    error: { color: colors.danger, marginBottom: 8, fontWeight: '600' },
    empty: { color: colors.textSecondary },
    card: { marginBottom: 10, ...shadows.card },
    rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
    orderId: { fontWeight: '800', color: colors.text, fontSize: 15 },
    statusPill: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: radii.pill,
      backgroundColor: colors.primarySoft || 'rgba(16,185,129,0.12)',
    },
    status: { color: colors.primary, fontWeight: '700', textTransform: 'capitalize', fontSize: 11 },
    customer: { marginTop: 8, color: colors.text, fontWeight: '600', fontSize: 14 },
    meta: { marginTop: 4, color: colors.textSecondary, fontSize: 13 },
    footerRow: {
      marginTop: 10,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
    },
    fee: { color: colors.text, fontWeight: '700', fontSize: 13 },
    reason: { marginTop: 8, color: colors.warning, fontWeight: '600', fontSize: 12 },
  });
}
