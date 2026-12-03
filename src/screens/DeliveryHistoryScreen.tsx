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
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.back}>{t('common.back')}</Text>
        </Pressable>
        <Text style={styles.title}>{t('history.title')}</Text>
        <View style={{ width: 48 }} />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {FILTERS.map((filter) => (
          <Pressable
            key={filter.id}
            style={[styles.chip, status === filter.id && styles.chipOn]}
            onPress={() => setStatus(filter.id)}
          >
            <Text style={[styles.chipText, status === filter.id && styles.chipTextOn]}>
              {t(filter.labelKey)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: 40 }}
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
                  <Text style={styles.status}>{item.status.replace(/_/g, ' ')}</Text>
                </View>
                <Text style={styles.meta}>{item.customerName}</Text>
                <Text style={styles.meta} numberOfLines={2}>
                  {item.addressLine || '—'}
                </Text>
                <Text style={styles.meta}>
                  {item.deliveredAt
                    ? new Date(item.deliveredAt).toLocaleString()
                    : new Date(item.createdAt).toLocaleString()}
                  {' · '}
                  {t('history.fee')} {formatMoney(item.deliveryFee)}
                </Text>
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
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    back: { color: colors.primary, fontWeight: '800', width: 48 },
    title: { ...typography.title, fontSize: 18, color: colors.text },
    chips: { paddingHorizontal: spacing.xl, gap: 8, paddingBottom: 10 },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: radii.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      marginRight: 8,
    },
    chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontWeight: '700', color: colors.textSecondary, fontSize: 12 },
    chipTextOn: { color: '#fff' },
    error: { color: colors.danger, marginBottom: 8, fontWeight: '600' },
    empty: { color: colors.textSecondary },
    card: { marginBottom: 10, ...shadows.card },
    rowTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
    orderId: { fontWeight: '800', color: colors.text },
    status: { color: colors.primary, fontWeight: '700', textTransform: 'capitalize' },
    meta: { marginTop: 4, color: colors.textSecondary, fontSize: 13 },
    reason: { marginTop: 8, color: colors.warning, fontWeight: '600', fontSize: 12 },
  });
}
