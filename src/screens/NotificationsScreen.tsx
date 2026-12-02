import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { loadRiderNotifications, markRiderNotificationsRead } from '../lib/api';
import type { RiderNotification } from '../types';
import { colors, radii, shadows, spacing, typography } from '../theme';

export function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<RiderNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await loadRiderNotifications();
      setItems(payload.notifications || []);
      setUnread(payload.unreadCount || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Notifications</Text>
        <Pressable
          onPress={() =>
            void markRiderNotificationsRead(true)
              .then(() => refresh())
              .catch((err) => setError(err instanceof Error ? err.message : 'Mark read failed'))
          }
        >
          <Text style={styles.link}>Mark all read ({unread})</Text>
        </Pressable>
      </View>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.xl, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void refresh()} />}
        ListEmptyComponent={
          <Text style={styles.empty}>{error || 'No notifications yet.'}</Text>
        }
        renderItem={({ item }) => (
          <View style={[styles.card, shadows.card, !item.read && styles.unread]}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardBody}>{item.body}</Text>
            <Text style={styles.cardMeta}>{new Date(item.createdAt).toLocaleString()}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  title: { ...typography.title, fontSize: 20 },
  link: { color: colors.primary, fontWeight: '700', fontSize: 12 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  unread: { borderWidth: 1, borderColor: colors.primary },
  cardTitle: { fontWeight: '800', color: colors.text },
  cardBody: { marginTop: 4, color: colors.textSecondary, lineHeight: 18 },
  cardMeta: { marginTop: 8, color: colors.textMuted, fontSize: 11 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 48 },
});
