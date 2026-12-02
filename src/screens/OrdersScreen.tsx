import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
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
import { loadRiderOrders } from '../lib/api';
import {
  formatMoney,
  isActiveOrder,
  isCompleted,
  isInProgress,
  statusBadge,
} from '../lib/orderStatus';
import type { RiderOrder } from '../types';
import { colors, radii, shadows, spacing, typography } from '../theme';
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
      setError(err instanceof Error ? err.message : 'Could not load orders');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (route.params?.filter) setFilter(route.params.filter);
      void refresh();
    }, [refresh, route.params?.filter]),
  );

  const counts = useMemo(
    () => ({
      all: orders.filter((o) => isActiveOrder(o) || isCompleted(o)).length,
      progress: orders.filter(isInProgress).length,
      completed: orders.filter(isCompleted).length,
    }),
    [orders],
  );

  const visible = useMemo(() => {
    if (filter === 'progress') return orders.filter(isInProgress);
    if (filter === 'completed') return orders.filter(isCompleted);
    return orders.filter((o) => isActiveOrder(o) || isCompleted(o));
  }, [orders, filter]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Assigned Orders</Text>
      </View>

      <View style={styles.tabs}>
        <Tab label={`All (${counts.all})`} active={filter === 'all'} onPress={() => setFilter('all')} />
        <Tab
          label={`In Progress (${counts.progress})`}
          active={filter === 'progress'}
          onPress={() => setFilter('progress')}
        />
        <Tab
          label={`Completed (${counts.completed})`}
          active={filter === 'completed'}
          onPress={() => setFilter('completed')}
        />
      </View>

      <FlatList
        data={visible}
        keyExtractor={(item) => item.number}
        contentContainerStyle={{ padding: spacing.xl, paddingBottom: 120 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void refresh(true)} />
        }
        ListEmptyComponent={
          <Text style={styles.empty}>
            {loading
              ? 'Loading…'
              : error || 'No assigned orders. Admin assigns deliveries from the portal.'}
          </Text>
        }
        renderItem={({ item }) => {
          const badge = statusBadge(item.status);
          return (
            <View style={[styles.card, shadows.card]}>
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <View style={styles.idRow}>
                    <Text style={styles.orderId}>{item.number}</Text>
                    <StatusBadge {...badge} />
                  </View>
                  <View style={styles.addrRow}>
                    <Icon name="map-marker" size="sm" color={colors.textMuted} />
                    <Text style={[styles.meta, { flex: 1 }]} numberOfLines={2}>
                      {item.addressLine || item.storeAddress || 'Address pending'}
                    </Text>
                  </View>
                  {item.deliveryDistanceKm != null ? (
                    <Text style={styles.meta}>Distance · {item.deliveryDistanceKm.toFixed(1)} km</Text>
                  ) : null}
                  <Text style={styles.price}>{formatMoney(item.total)}</Text>
                </View>
                <PrimaryButton
                  label="View Details"
                  style={styles.detailsBtn}
                  onPress={() => navigation.navigate('OrderDetail', { number: item.number })}
                />
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

function Tab({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.tab, active && styles.tabActive]}>
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
    </Pressable>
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
  tabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.sm,
  },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  tabText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  tabTextActive: { color: colors.primary, fontWeight: '800' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  cardTop: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  idRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  orderId: { fontWeight: '800', fontSize: 16, color: colors.text },
  meta: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  addrRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 2 },
  price: { marginTop: 8, fontWeight: '800', color: colors.text, fontSize: 16 },
  detailsBtn: { paddingVertical: 10, paddingHorizontal: 12, minWidth: 110 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 48, paddingHorizontal: 20 },
});
