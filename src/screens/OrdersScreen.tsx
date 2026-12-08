import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRoute, type RouteProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { PrimaryButton, StatusBadge } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { useTheme } from '../context/ThemeContext';
import { loadRiderOrders } from '../lib/api';
import { useCurrencyConfig } from '../lib/currency';
import {
  formatMoney,
  isActiveOrder,
  isCompleted,
  isInProgress,
  statusBadge,
} from '../lib/orderStatus';
import type { RiderOrder } from '../types';
import { radii, shadows, spacing, typography } from '../theme';
import type { AppStackParamList, MainTabParamList } from '../navigation/types';

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Orders'>,
  NativeStackNavigationProp<AppStackParamList>
>;

type Filter = 'all' | 'progress' | 'completed';

export function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<MainTabParamList, 'Orders'>>();
  const { t } = useI18n();
  const { colors } = useTheme();
  useCurrencyConfig(); // re-render money labels when admin changes currency
  const [orders, setOrders] = useState<RiderOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>(route.params?.filter || 'all');

  const refresh = useCallback(async (soft = false) => {
    if (soft) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const rows = await loadRiderOrders({ includeCompleted: true });
      setOrders(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      if (route.params?.filter) setFilter(route.params.filter);
      void refresh();
    }, [refresh, route.params?.filter]),
  );

  const counts = useMemo(
    () => ({
      // All = open assigned work only. Delivered orders belong under Completed.
      all: orders.filter(isActiveOrder).length,
      progress: orders.filter(isInProgress).length,
      completed: orders.filter(isCompleted).length,
    }),
    [orders],
  );

  const visible = useMemo(() => {
    if (filter === 'progress') return orders.filter(isInProgress);
    if (filter === 'completed') return orders.filter(isCompleted);
    return orders.filter(isActiveOrder);
  }, [orders, filter]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 8 }}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.navigate('Home')}
          style={[
            styles.backBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          accessibilityRole="button"
          accessibilityLabel={t('orders.backHome')}
          hitSlop={8}
        >
          <Text style={{ fontSize: 18, color: colors.text, fontWeight: '600' }}>←</Text>
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('orders.title')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Fixed-height strip prevents pill stretch inside nested ScrollView */}
      <View style={styles.tabsWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabsScroll}
          contentContainerStyle={styles.tabsContent}
        >
          <Tab
            colors={colors}
            label={`${t('orders.all')} (${counts.all})`}
            active={filter === 'all'}
            onPress={() => setFilter('all')}
          />
          <Tab
            colors={colors}
            label={`${t('orders.inProgress')} (${counts.progress})`}
            active={filter === 'progress'}
            onPress={() => setFilter('progress')}
          />
          <Tab
            colors={colors}
            label={`${t('orders.completed')} (${counts.completed})`}
            active={filter === 'completed'}
            onPress={() => setFilter('completed')}
          />
        </ScrollView>
      </View>

      <FlatList
        data={visible}
        keyExtractor={(item) => item.number}
        contentContainerStyle={{ padding: spacing.xl, paddingBottom: 120 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void refresh(true)} />
        }
        ListEmptyComponent={
          <Text style={{ textAlign: 'center', color: colors.textMuted, marginTop: 48, paddingHorizontal: 20 }}>
            {loading ? t('common.loading') : error || t('orders.empty')}
          </Text>
        }
        renderItem={({ item }) => {
          const badge = statusBadge(item.status, colors, t);
          return (
            <Pressable
              style={[styles.card, shadows.card, { backgroundColor: colors.surface }]}
              onPress={() => navigation.navigate('OrderDetail', { number: item.number })}
            >
              <View style={styles.idRow}>
                <Text style={[styles.orderId, { color: colors.text }]} numberOfLines={1}>
                  {item.number}
                </Text>
                <StatusBadge {...badge} />
              </View>
              <View style={styles.addrRow}>
                <Icon name="map-marker" size="sm" color={colors.textMuted} />
                <Text style={[styles.meta, { flex: 1, color: colors.textSecondary }]} numberOfLines={2}>
                  {item.addressLine || item.storeAddress || t('orders.addressPending')}
                </Text>
              </View>
              {item.deliveryDistanceKm != null ? (
                <Text style={[styles.meta, { color: colors.textSecondary }]}>
                  {t('orders.distance')} · {item.deliveryDistanceKm.toFixed(1)} km
                </Text>
              ) : null}
              <View style={styles.cardFooter}>
                <Text style={[styles.price, { color: colors.text }]}>{formatMoney(item.total)}</Text>
                <PrimaryButton
                  label={t('orders.viewDetails')}
                  style={styles.detailsBtn}
                  onPress={() => navigation.navigate('OrderDetail', { number: item.number })}
                />
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

function Tab({
  colors,
  label,
  active,
  onPress,
}: {
  colors: {
    surface: string;
    border: string;
    primary: string;
    primarySoft: string;
    textSecondary: string;
  };
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.tab,
        {
          backgroundColor: active ? colors.primarySoft : colors.surface,
          borderColor: active ? colors.primary : colors.border,
        },
      ]}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: active ? '800' : '600',
          color: active ? colors.primary : colors.textSecondary,
        }}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  headerSpacer: { width: 40 },
  title: { ...typography.title, flex: 1, textAlign: 'center', fontSize: 20 },
  tabsWrap: {
    height: 44,
    marginBottom: spacing.sm,
  },
  tabsScroll: {
    flexGrow: 0,
  },
  tabsContent: {
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    height: 44,
  },
  tab: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  card: {
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  orderId: { flex: 1, fontWeight: '800', fontSize: 16 },
  meta: { fontSize: 12, marginTop: 2 },
  addrRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 2 },
  cardFooter: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  price: { fontWeight: '800', fontSize: 16 },
  detailsBtn: { paddingVertical: 10, paddingHorizontal: 14, minWidth: 120, flexGrow: 1, maxWidth: '100%' },
});
