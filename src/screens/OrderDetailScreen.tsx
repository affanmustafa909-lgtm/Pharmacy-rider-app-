import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { Card, PrimaryButton, StatusBadge } from '../components/ui';
import {
  confirmRiderOrder,
  deliverRiderOrder,
  loadOrderMessages,
  loadRiderOrder,
  pickupRiderOrder,
  postOrderMessage,
  postRiderLocation,
  rejectRiderOrder,
} from '../lib/api';
import { ensureLocationPermission, getCurrentPosition } from '../lib/location';
import {
  formatMoney,
  formatPlacedAt,
  primaryActionLabel,
  statusBadge,
  withNextAction,
} from '../lib/orderStatus';
import type { OrderMessage, RiderOrder } from '../types';
import { colors, radii, spacing, typography } from '../theme';
import type { AppStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'OrderDetail'>;

export function OrderDetailScreen({ route, navigation }: Props) {
  const { number } = route.params;
  const insets = useSafeAreaInsets();
  const [order, setOrder] = useState<RiderOrder | null>(null);
  const [messages, setMessages] = useState<OrderMessage[]>([]);
  const [messageDraft, setMessageDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [codAmount, setCodAmount] = useState('');
  const [codNote, setCodNote] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const detail = withNextAction(await loadRiderOrder(number));
      setOrder(detail);
      if (detail.cod?.isCod && detail.cod.expectedAmount != null) {
        setCodAmount(String(detail.cod.expectedAmount));
      }
      const chat = await loadOrderMessages(number).catch(() => [] as OrderMessage[]);
      setMessages(chat);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load order');
    } finally {
      setLoading(false);
    }
  }, [number]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const pushGps = async () => {
    try {
      const allowed = await ensureLocationPermission();
      if (!allowed) return;
      const pos = await getCurrentPosition();
      await postRiderLocation(pos.latitude, pos.longitude);
    } catch {
      /* GPS optional for status updates */
    }
  };

  const runAction = async (action: 'confirm' | 'pickup' | 'deliver') => {
    setActing(true);
    setError('');
    try {
      await pushGps();
      let updated: RiderOrder;
      if (action === 'deliver' && order?.cod?.isCod) {
        const collected = Number(codAmount);
        if (!Number.isFinite(collected)) {
          throw new Error('Enter the COD amount collected from the customer');
        }
        updated = withNextAction(
          await deliverRiderOrder(number, {
            collectedAmount: collected,
            note: codNote.trim() || undefined,
          }),
        );
        Alert.alert('Delivered', 'COD collection recorded and order marked delivered.');
      } else if (action === 'confirm') {
        updated = withNextAction(await confirmRiderOrder(number));
      } else if (action === 'pickup') {
        updated = withNextAction(await pickupRiderOrder(number));
      } else {
        updated = withNextAction(await deliverRiderOrder(number));
      }
      setOrder(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setActing(false);
    }
  };

  const runReject = async () => {
    const reason = rejectReason.trim();
    if (reason.length < 3) {
      setError('Enter a meaningful rejection reason (at least 3 characters)');
      return;
    }
    setActing(true);
    setError('');
    try {
      await rejectRiderOrder(number, reason);
      Alert.alert('Order declined', 'The order is unassigned. Admin can assign another rider.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not decline order');
    } finally {
      setActing(false);
    }
  };

  if (loading && !order) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error || 'Order not found'}</Text>
      </View>
    );
  }

  const badge = statusBadge(order.status);
  const next = order.nextAction;
  const items = order.items || [];
  const isCod = Boolean(order.cod?.isCod);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <Text style={styles.topTitle}>Order Details</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: 140 }}>
        <View style={styles.idRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.orderId}>{order.number}</Text>
            <Text style={styles.placed}>{formatPlacedAt(order.createdAt)}</Text>
          </View>
          <StatusBadge {...badge} />
        </View>

        <Card style={styles.block}>
          <Text style={styles.blockTitle}>Customer</Text>
          <Text style={styles.customerName}>{order.customerName || 'Customer'}</Text>
          <View style={styles.phoneRow}>
            <Text style={styles.meta}>{order.customerPhone || 'No phone on file'}</Text>
            {order.customerPhone ? (
              <Pressable
                style={styles.callBtn}
                onPress={() => void Linking.openURL(`tel:${order.customerPhone}`)}
              >
                <Icon name="phone" size="sm" color={colors.primary} />
                <Text style={styles.callText}>Call</Text>
              </Pressable>
            ) : null}
          </View>
        </Card>

        <Card style={styles.block}>
          <Text style={styles.blockTitle}>Delivery Address</Text>
          <Text style={styles.meta}>{order.addressLine || '—'}</Text>
          <Pressable
            style={styles.mapThumb}
            onPress={() => navigation.navigate('LiveTracking', { number: order.number })}
          >
            <Icon name="map" size="sm" color={colors.primary} />
            <Text style={styles.mapThumbText}>Open live tracking</Text>
          </Pressable>
        </Card>

        <Card style={styles.block}>
          <Text style={styles.blockTitle}>Order Summary</Text>
          {items.length ? (
            items.map((item) => (
              <View key={`${item.sku}-${item.name}`} style={styles.itemRow}>
                <Text style={styles.itemName}>
                  {item.name} × {item.quantity}
                </Text>
                <Text style={styles.itemPrice}>{formatMoney(item.lineTotal)}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.meta}>
              Medicines ({order.itemCount ?? 0} items)
            </Text>
          )}
          {order.deliveryCharge != null ? (
            <View style={styles.itemRow}>
              <Text style={styles.meta}>Delivery Fee</Text>
              <Text style={styles.meta}>{formatMoney(order.deliveryCharge)}</Text>
            </View>
          ) : null}
          <View style={[styles.itemRow, { marginTop: 8 }]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatMoney(order.total)}</Text>
          </View>
          <View style={[styles.payBadge, isCod && styles.payCod]}>
            <Text style={styles.payText}>
              Payment Method: {isCod ? 'Cash (COD)' : order.paymentLabel}
              {order.paymentStatus ? ` · ${order.paymentStatus}` : ''}
            </Text>
          </View>
        </Card>

        {messages.length ? (
          <Card style={styles.block}>
            <Text style={styles.blockTitle}>Messages</Text>
            {messages.slice(0, 5).map((msg) => (
              <Text key={msg.id} style={styles.meta}>
                {msg.senderName}: {msg.body}
              </Text>
            ))}
          </Card>
        ) : null}

        <Card style={styles.block}>
          <Text style={styles.blockTitle}>Message customer / pharmacy thread</Text>
          <TextInput
            style={styles.input}
            placeholder="Send a short update"
            placeholderTextColor={colors.textMuted}
            value={messageDraft}
            onChangeText={setMessageDraft}
          />
          <PrimaryButton
            label="Send message"
            disabled={!messageDraft.trim() || acting}
            onPress={() => {
              void (async () => {
                setActing(true);
                try {
                  await postOrderMessage(number, messageDraft.trim());
                  setMessageDraft('');
                  const chat = await loadOrderMessages(number);
                  setMessages(chat);
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Could not send message');
                } finally {
                  setActing(false);
                }
              })();
            }}
          />
        </Card>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {next === 'confirm' ? (
          <>
            <TextInput
              style={styles.input}
              placeholder="Rejection reason"
              placeholderTextColor={colors.textMuted}
              value={rejectReason}
              onChangeText={setRejectReason}
            />
            <PrimaryButton
              label="Decline assignment"
              style={{ backgroundColor: colors.danger, marginBottom: 10 }}
              disabled={acting}
              onPress={() => void runReject()}
            />
          </>
        ) : null}

        {next === 'deliver' && isCod ? (
          <>
            <TextInput
              style={styles.input}
              placeholder={`COD amount (expected ${formatMoney(order.cod?.expectedAmount ?? order.total)})`}
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              value={codAmount}
              onChangeText={setCodAmount}
            />
            <TextInput
              style={styles.input}
              placeholder="Collection note (optional)"
              placeholderTextColor={colors.textMuted}
              value={codNote}
              onChangeText={setCodNote}
            />
          </>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {next ? (
          <>
            <PrimaryButton
              label={acting ? 'Working…' : primaryActionLabel(next)}
              loading={acting}
              style={{ flex: 1 }}
              onPress={() => void runAction(next)}
            />
            {order.customerPhone ? (
              <Pressable
                style={styles.footerCall}
                onPress={() => void Linking.openURL(`tel:${order.customerPhone}`)}
              >
                <Icon name="phone" size="lg" color={colors.primary} />
              </Pressable>
            ) : null}
          </>
        ) : (
          <Text style={styles.meta}>No further rider actions for this status.</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontSize: 18, color: colors.text },
  topTitle: { ...typography.title, fontSize: 18 },
  idRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.lg },
  orderId: { fontSize: 22, fontWeight: '800', color: colors.text },
  placed: { marginTop: 4, color: colors.textSecondary, fontSize: 12 },
  block: { marginBottom: spacing.md },
  blockTitle: { ...typography.label, marginBottom: 8 },
  customerName: { fontWeight: '800', fontSize: 16, color: colors.text },
  phoneRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  meta: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  callText: { color: colors.primary, fontWeight: '700', fontSize: 12 },
  mapThumb: {
    marginTop: 12,
    height: 88,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  mapThumbText: { color: colors.primaryDark, fontWeight: '700' },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  itemName: { flex: 1, color: colors.text, fontWeight: '600', paddingRight: 8 },
  itemPrice: { color: colors.text, fontWeight: '700' },
  totalLabel: { fontWeight: '800', color: colors.text },
  totalValue: { fontWeight: '800', color: colors.text, fontSize: 16 },
  payBadge: {
    marginTop: 12,
    backgroundColor: colors.primarySoft,
    borderRadius: radii.sm,
    padding: 10,
  },
  payCod: { backgroundColor: colors.warningSoft },
  payText: { fontWeight: '700', color: colors.text, fontSize: 12 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 10,
    color: colors.text,
  },
  error: { color: colors.danger, marginBottom: 10, fontWeight: '600' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: spacing.xl,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'center',
  },
  footerCall: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
