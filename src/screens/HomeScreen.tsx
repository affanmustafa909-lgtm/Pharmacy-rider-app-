import React, { useCallback, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type FaName } from '../components/Icon';
import { Avatar, Card, OnlineToggle } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useOnline } from '../context/OnlineContext';
import { loadRiderNotifications, loadRiderOrders } from '../lib/api';
import { formatMoney, isActiveOrder, isCompleted, isInProgress } from '../lib/orderStatus';
import type { RiderOrder } from '../types';
import { colors, radii, shadows, spacing, typography } from '../theme';
import type { AppStackParamList, MainTabParamList } from '../navigation/types';

type HomeNav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<AppStackParamList>
>;

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<HomeNav>();
  const { rider } = useAuth();
  const { online, setOnline } = useOnline();
  const [orders, setOrders] = useState<RiderOrder[]>([]);
  const [unread, setUnread] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const [active, history, notes] = await Promise.all([
        loadRiderOrders(),
        loadRiderOrders({ includeCompleted: true }),
        loadRiderNotifications().catch(() => ({ unreadCount: 0, notifications: [] })),
      ]);
      const delivered = history.filter(isCompleted);
      setOrders([...active, ...delivered.filter((d) => !active.some((a) => a.number === d.number))]);
      setUnread(notes.unreadCount || 0);
    } catch {
      /* screens show empty stats */
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const assigned = orders.filter(isActiveOrder);
  const inProgress = orders.filter(isInProgress);
  const deliveredToday = orders.filter((order) => {
    if (!isCompleted(order) || !order.createdAt) return isCompleted(order);
    const created = new Date(order.createdAt);
    const now = new Date();
    return (
      created.getFullYear() === now.getFullYear() &&
      created.getMonth() === now.getMonth() &&
      created.getDate() === now.getDate()
    );
  });
  // No earnings API — show real delivered order value for today only.
  const todayValue = deliveredToday.reduce((sum, order) => sum + Number(order.total || 0), 0);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 120 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Avatar name={rider?.name || 'Rider'} />
          <View>
            <Text style={styles.hello}>Hello, {rider?.name?.split(' ')[0] || 'Rider'}</Text>
            <Text style={styles.riderId}>Rider ID: {rider?.id ? rider.id.slice(-7).toUpperCase() : '—'}</Text>
          </View>
        </View>
        <Pressable style={styles.bell} onPress={() => navigation.navigate('Notifications')}>
          <Icon name="bell" size="md" color={colors.text} />
          {unread > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <View style={styles.body}>
        <OnlineToggle online={online} onChange={setOnline} />

        <Card style={styles.earnings}>
          <Text style={styles.earningsLabel}>Today&apos;s delivered value</Text>
          <Text style={styles.earningsValue}>{formatMoney(todayValue)}</Text>
          <Text style={styles.earningsTrend}>
            {deliveredToday.length} completed today · from assigned orders only
          </Text>
        </Card>

        <View style={styles.statsRow}>
          <Stat label="Assigned" value={assigned.length} />
          <Stat label="In Progress" value={inProgress.length} />
          <Stat label="Delivered" value={orders.filter(isCompleted).length} />
        </View>

        <Text style={styles.section}>Quick Actions</Text>
        <View style={styles.actions}>
          <Quick icon="cube" label="Orders" onPress={() => navigation.navigate('Orders')} />
          <Quick icon="compass" label="Navigation" onPress={() => navigation.navigate('Map')} />
          <Quick
            icon="history"
            label="History"
            onPress={() => navigation.navigate('Orders', { filter: 'completed' })}
          />
        </View>
      </View>
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={[styles.stat, shadows.card]}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Quick({ icon, label, onPress }: { icon: FaName; label: string; onPress: () => void }) {
  return (
    <Pressable style={[styles.quick, shadows.card]} onPress={onPress}>
      <Icon name={icon} size="lg" color={colors.primary} />
      <Text style={styles.quickLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hello: { ...typography.title, fontSize: 18 },
  riderId: { ...typography.caption, marginTop: 2 },
  bell: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  body: { paddingHorizontal: spacing.xl, marginTop: spacing.lg, gap: spacing.lg },
  earnings: { backgroundColor: colors.primary },
  earningsLabel: { color: 'rgba(255,255,255,0.85)', fontWeight: '600' },
  earningsValue: { color: '#fff', fontSize: 32, fontWeight: '800', marginTop: 6 },
  earningsTrend: { color: 'rgba(255,255,255,0.9)', marginTop: 8, fontSize: 12 },
  statsRow: { flexDirection: 'row', gap: 10 },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    paddingVertical: 14,
    alignItems: 'center',
  },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.text },
  statLabel: { marginTop: 4, color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
  section: { ...typography.label, color: colors.text },
  actions: { flexDirection: 'row', gap: 10 },
  quick: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    paddingVertical: 16,
    alignItems: 'center',
  },
  quickLabel: { marginTop: 8, fontWeight: '700', color: colors.text, fontSize: 12 },
});
