import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '../context/I18nContext';
import { useTheme } from '../context/ThemeContext';
import { loadRiderNotifications, markRiderNotificationsRead } from '../lib/api';
import type { AppStackParamList } from '../navigation/types';
import type { RiderNotification } from '../types';
import { radii, shadows, spacing, typography } from '../theme';

function orderNumberFromItem(item: RiderNotification): string {
  const data = item.data || {};
  if (typeof data.orderNumber === 'string' && data.orderNumber.trim()) return data.orderNumber.trim();
  if (typeof data.number === 'string' && data.number.trim()) return data.number.trim();
  return '';
}

export function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { t } = useI18n();
  const { colors } = useTheme();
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
      setError(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const openItem = async (item: RiderNotification) => {
    if (!item.read) {
      try {
        await markRiderNotificationsRead(false, [item.id]);
      } catch {
        /* still allow refresh */
      }
    }
    const orderNumber = orderNumberFromItem(item);
    if (orderNumber && item.orderAccessible === true) {
      navigation.navigate('OrderDetail', { number: orderNumber });
      return;
    }
    void refresh();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 8 }}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          style={styles.backBtn}
        >
          <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 18 }}>←</Text>
        </Pressable>
        <Text style={[typography.title, { color: colors.text, fontSize: 20, flex: 1 }]}>
          {t('notifications.title')}
        </Text>
        <Pressable
          onPress={() =>
            void markRiderNotificationsRead(true)
              .then(() => refresh())
              .catch((err) => setError(err instanceof Error ? err.message : t('common.error')))
          }
        >
          <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>
            {t('notifications.markAll')} ({unread})
          </Text>
        </Pressable>
      </View>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.xl, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void refresh()} />}
        ListEmptyComponent={
          <Text style={{ textAlign: 'center', color: colors.textMuted, marginTop: 48 }}>
            {error || t('notifications.empty')}
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            style={[
              styles.card,
              shadows.card,
              { backgroundColor: colors.surface },
              !item.read && { borderWidth: 1, borderColor: colors.primary },
            ]}
            onPress={() => void openItem(item)}
          >
            <Text style={{ fontWeight: '800', color: colors.text }}>{item.title}</Text>
            <Text style={{ marginTop: 4, color: colors.textSecondary, lineHeight: 18 }}>{item.body}</Text>
            <Text style={{ marginTop: 8, color: colors.textMuted, fontSize: 11 }}>
              {new Date(item.createdAt).toLocaleString()}
            </Text>
            {orderNumberFromItem(item) && item.orderAccessible === true ? (
              <Text style={{ marginTop: 8, color: colors.primary, fontWeight: '700', fontSize: 12 }}>
                {t('notifications.openOrder')} {orderNumberFromItem(item)}
              </Text>
            ) : orderNumberFromItem(item) ? (
              <Text style={{ marginTop: 8, color: colors.textMuted, fontSize: 11 }}>
                {t('notifications.notAssigned')}
              </Text>
            ) : null}
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  backBtn: {
    paddingVertical: 4,
    paddingRight: 4,
  },
  card: {
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
});
