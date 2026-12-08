import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { useTheme } from '../context/ThemeContext';
import { loadRiderEarnings, loadSystemCurrency } from '../lib/api';
import { setAppCurrency, useCurrencyConfig } from '../lib/currency';
import { formatMoney } from '../lib/orderStatus';
import type { RiderEarnings } from '../types';
import { radii, shadows, spacing, typography } from '../theme';

export function EarningsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { colors } = useTheme();
  const currency = useCurrencyConfig();
  const [range, setRange] = useState('month');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState<RiderEarnings | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const ranges = useMemo(
    () => [
      { id: 'today', label: t('earnings.today') },
      { id: 'yesterday', label: t('earnings.yesterday') },
      { id: 'week', label: t('earnings.week') },
      { id: 'month', label: t('earnings.month') },
      { id: 'lifetime', label: t('earnings.lifetime') },
      { id: 'custom', label: t('earnings.custom') },
    ],
    [t],
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError('');
    try {
      const [next, systemCurrency] = await Promise.all([
        loadRiderEarnings({
          range,
          from: range === 'custom' ? from : undefined,
          to: range === 'custom' ? to : undefined,
        }),
        loadSystemCurrency().catch(() => null),
      ]);
      setAppCurrency(
        systemCurrency ??
          next.currencyConfig ??
          next.currencyCode ??
          next.currency ??
          'PKR',
      );
      setData(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setRefreshing(false);
    }
  }, [range, from, to, t]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const summary = useMemo(
    () => [
      { label: t('earnings.fees'), value: formatMoney(data?.associatedDeliveryFees ?? 0) },
      { label: t('earnings.bonuses'), value: data?.bonusesSupported ? formatMoney(data.bonuses) : 'N/A' },
      {
        label: t('earnings.deductions'),
        value: data?.deductionsSupported ? formatMoney(data.deductions) : 'N/A',
      },
      {
        label: t('earnings.net'),
        value: data?.netEarnings == null ? t('earnings.notConfigured') : formatMoney(data.netEarnings),
      },
      {
        label: t('earnings.pendingPayout'),
        value: data?.pendingPayout == null ? t('earnings.notConfigured') : formatMoney(data.pendingPayout),
      },
      {
        label: t('earnings.paid'),
        value: data?.paidAmount == null ? t('earnings.notConfigured') : formatMoney(data.paidAmount),
      },
      { label: t('earnings.cod'), value: formatMoney(data?.codCollectedOnTrips ?? 0) },
    ],
    [data, t, currency.code],
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + 8,
        paddingBottom: 120,
        paddingHorizontal: spacing.xl,
      }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
    >
      <Text style={[typography.title, { color: colors.text }]}>{t('earnings.title')}</Text>
      <Text style={{ color: colors.textMuted, marginTop: 6, lineHeight: 18, fontSize: 12 }}>
        {t('earnings.sub')}
      </Text>
      <Text style={{ color: colors.textMuted, marginTop: 4, lineHeight: 18, fontSize: 12 }}>
        {t('earnings.deliveryFeesNote')}
      </Text>
      <Text style={{ color: colors.textMuted, marginTop: 4, lineHeight: 18, fontSize: 12 }}>
        {data?.codNote || t('earnings.codNote')}
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }}>
        <View style={styles.chips}>
          {ranges.map((item) => {
            const on = range === item.id;
            return (
              <Pressable
                key={item.id}
                style={[
                  styles.chip,
                  {
                    backgroundColor: on ? colors.primary : colors.surface,
                    borderColor: on ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setRange(item.id)}
              >
                <Text style={{ fontWeight: '700', fontSize: 12, color: on ? '#fff' : colors.textSecondary }}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {range === 'custom' ? (
        <Card style={{ marginBottom: 12, gap: 8, backgroundColor: colors.surface }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textMuted }}>From (YYYY-MM-DD)</Text>
          <TextInput
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
            ]}
            value={from}
            onChangeText={setFrom}
            placeholder="2026-12-01"
            placeholderTextColor={colors.textMuted}
          />
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textMuted }}>To (YYYY-MM-DD)</Text>
          <TextInput
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
            ]}
            value={to}
            onChangeText={setTo}
            placeholder="2026-12-03"
            placeholderTextColor={colors.textMuted}
          />
          <Pressable
            style={[styles.apply, { backgroundColor: colors.primary }]}
            onPress={() => void refresh()}
          >
            <Text style={styles.applyText}>{t('earnings.apply')}</Text>
          </Pressable>
        </Card>
      ) : null}

      {error ? <Text style={{ color: colors.danger, fontWeight: '600', marginBottom: 8 }}>{error}</Text> : null}

      <View style={styles.grid}>
        {summary.map((row) => (
          <View
            key={row.label}
            style={[styles.metric, shadows.card, { backgroundColor: colors.surface }]}
          >
            <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: '700' }}>{row.label}</Text>
            <Text style={{ marginTop: 6, fontSize: 16, fontWeight: '800', color: colors.text }}>{row.value}</Text>
          </View>
        ))}
      </View>

      {data?.missingRequirements?.length ? (
        <Card style={{ marginTop: 12, backgroundColor: colors.surface }}>
          <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>{t('earnings.missing')}</Text>
          {data.missingRequirements.map((item) => (
            <Text key={item} style={{ color: colors.textSecondary, marginTop: 4, fontSize: 13 }}>
              · {item}
            </Text>
          ))}
        </Card>
      ) : null}

      <Text style={[typography.subtitle, { color: colors.textSecondary, marginTop: 16, marginBottom: 8 }]}>
        {t('earnings.breakdown')}
      </Text>
      {(data?.deliveries || []).length === 0 ? (
        <Card style={{ backgroundColor: colors.surface }}>
          <Text style={{ color: colors.textSecondary }}>{t('earnings.empty')}</Text>
        </Card>
      ) : (
        data?.deliveries.map((row) => (
          <Card
            key={`${row.orderNumber}-${row.deliveredAt}`}
            style={{ marginBottom: 8, backgroundColor: colors.surface }}
          >
            <View style={styles.rowTop}>
              <Text style={{ fontWeight: '800', color: colors.text }}>{row.orderNumber}</Text>
              <Text style={{ fontWeight: '800', color: colors.primary }}>{formatMoney(row.deliveryFee)}</Text>
            </View>
            <Text style={{ marginTop: 4, color: colors.textSecondary, fontSize: 12 }}>
              {row.customerName}
              {row.deliveredAt ? ` · ${new Date(row.deliveredAt).toLocaleString()}` : ''}
            </Text>
            <Text style={{ marginTop: 4, color: colors.textSecondary, fontSize: 12 }}>
              Fee status: {row.paymentStatus.replace(/_/g, ' ')} · COD {formatMoney(row.codCollected)}
            </Text>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  apply: {
    marginTop: 4,
    borderRadius: radii.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  applyText: { color: '#fff', fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: {
    width: '48%',
    flexGrow: 1,
    borderRadius: radii.md,
    padding: 12,
  },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between' },
});
