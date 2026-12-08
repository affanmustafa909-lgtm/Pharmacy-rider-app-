import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { useTheme } from '../context/ThemeContext';
import { loadRiderDashboard, loadRiderEarnings, loadSystemCurrency } from '../lib/api';
import { setAppCurrency, useCurrencyConfig } from '../lib/currency';
import { formatMoney } from '../lib/orderStatus';
import { radii, shadows, spacing, typography } from '../theme';

export function DailySummaryScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { t } = useI18n();
  const { colors } = useTheme();
  useCurrencyConfig();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [delivered, setDelivered] = useState(0);
  const [pending, setPending] = useState(0);
  const [fees, setFees] = useState(0);
  const [cod, setCod] = useState(0);
  const [trips, setTrips] = useState(0);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError('');
    try {
      const [dash, earnings, systemCurrency] = await Promise.all([
        loadRiderDashboard(),
        loadRiderEarnings({ range: 'today' }),
        loadSystemCurrency().catch(() => null),
      ]);
      setAppCurrency(
        systemCurrency ??
          earnings.currencyConfig ??
          earnings.currencyCode ??
          earnings.currency ??
          dash.currencyConfig ??
          dash.currencyCode ??
          dash.currency ??
          'PKR',
      );
      setDelivered(dash.today.deliveredCount || 0);
      setPending(dash.today.pendingCount || 0);
      setFees(dash.today.associatedDeliveryFees || 0);
      setCod(dash.cod.heldAmount || 0);
      setTrips(earnings.deliveries?.length || dash.today.deliveredCount || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setRefreshing(false);
    }
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + 8,
        paddingBottom: 40,
        paddingHorizontal: spacing.xl,
      }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
    >
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>←</Text>
        </Pressable>
        <Text style={[typography.title, { color: colors.text, flex: 1, textAlign: 'center' }]}>
          {t('summary.title')}
        </Text>
        <View style={{ width: 20 }} />
      </View>
      <Text style={{ color: colors.textSecondary, marginBottom: 16, lineHeight: 20 }}>
        {t('summary.subtitle')}
      </Text>
      {error ? <Text style={{ color: colors.danger, marginBottom: 12 }}>{error}</Text> : null}

      <View style={styles.grid}>
        <Metric colors={colors} label={t('summary.delivered')} value={String(delivered)} />
        <Metric colors={colors} label={t('summary.pending')} value={String(pending)} />
        <Metric colors={colors} label={t('summary.fees')} value={formatMoney(fees)} />
        <Metric colors={colors} label={t('summary.cod')} value={formatMoney(cod)} />
      </View>

      <Card style={{ marginTop: 12, backgroundColor: colors.surface }}>
        <Text style={{ color: colors.text, fontWeight: '800' }}>Trips logged today</Text>
        <Text style={{ color: colors.textSecondary, marginTop: 6 }}>
          {trips} completed delivery record{trips === 1 ? '' : 's'} in today’s earnings range.
        </Text>
      </Card>
    </ScrollView>
  );
}

function Metric({
  colors,
  label,
  value,
}: {
  colors: { surface: string; text: string; textSecondary: string };
  label: string;
  value: string;
}) {
  return (
    <View style={[styles.metric, shadows.card, { backgroundColor: colors.surface }]}>
      <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>{value}</Text>
      <Text style={{ marginTop: 4, color: colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: {
    width: '48%',
    flexGrow: 1,
    borderRadius: radii.md,
    padding: 14,
  },
});
