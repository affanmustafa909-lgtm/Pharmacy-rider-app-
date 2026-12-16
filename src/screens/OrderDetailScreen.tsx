import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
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
import { PickupBarcodeScanner } from '../components/PickupBarcodeScanner';
import { Card, PrimaryButton, StatusBadge } from '../components/ui';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';

import {
  confirmRiderOrder,
  deliverRiderOrder,
  downloadDeliveryProof,
  isTransportFailure,
  loadOrderMessages,
  loadRiderOrder,
  pickupRiderOrder,
  postOrderMessage,
  rejectRiderOrder,
  verifyRiderPickup,
  markRiderArrived,
  reportDeliveryException,
  requestDeliveryOtp,
  resendDeliveryOtp,
  failDelivery,
  uploadDeliveryProof,
  verifyDeliveryOtp,
  type ApiError,
  type DeliveryExceptionReason,
} from '../lib/api';
import { getGpsSnapshot, pingRiderGpsNow } from '../lib/riderGps';
import {
  formatEtaLabel,
  openGoogleMapsNavigation,
  openWazeNavigation,
} from '../lib/navigationLinks';
import { useCurrencyConfig } from '../lib/currency';
import {
  formatMoney,
  formatPlacedAt,
  primaryActionLabel,
  statusBadge,
  withNextAction,
} from '../lib/orderStatus';
import { verifyPickupCodeAgainstOrder } from '../lib/pickupVerify';
import type { OrderMessage, RiderOrder } from '../types';
import { useI18n } from '../context/I18nContext';
import { useTheme } from '../context/ThemeContext';
import type { AppColors } from '../theme';
import { radii, spacing, typography } from '../theme';
import type { AppStackParamList } from '../navigation/types';
import type { TranslationKey } from '../i18n/translations';

const MAX_PROOF_BYTES = 5 * 1024 * 1024;

function formatProofWhen(iso?: string) {
  if (!iso) return 'Unknown time';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown time';
  return date.toLocaleString();
}

function otpErrorMessage(err: unknown): string {
  const apiError = err as ApiError;
  if (apiError?.code === 'OTP_COOLDOWN') {
    return apiError.message || 'Wait before requesting another delivery OTP';
  }
  if (apiError?.code === 'OTP_EXPIRED') {
    return apiError.message || 'Delivery OTP has expired. Request a new code.';
  }
  if (apiError?.code === 'OTP_INVALID') {
    return apiError.message || 'Incorrect delivery OTP';
  }
  if (apiError?.code === 'OTP_LOCKED') {
    return apiError.message || 'Too many incorrect OTP attempts';
  }
  if (apiError?.code === 'OTP_ALREADY_VERIFIED') {
    return apiError.message || 'Delivery OTP was already verified';
  }
  if (apiError?.code === 'OTP_EMAIL_REQUIRED' || apiError?.code === 'SMTP_NOT_CONFIGURED') {
    return apiError.message || 'Delivery OTP email is not ready. Resend the code first.';
  }
  if (
    apiError?.code === 'SMTP_SEND_FAILED' ||
    apiError?.code === 'SMTP_AUTH_FAILED' ||
    apiError?.code === 'SMTP_CONNECTION_FAILED'
  ) {
    return apiError.message || 'Could not email the delivery OTP. Try again.';
  }
  if (apiError?.code === 'INVALID_EMAIL') {
    return apiError.message || 'Customer email is missing or invalid';
  }
  return err instanceof Error ? err.message : 'OTP action failed';
}

const EXCEPTION_OPTIONS: { value: DeliveryExceptionReason; labelKey: TranslationKey }[] = [
  { value: 'customer_unavailable', labelKey: 'order.ex.customer_unavailable' },
  { value: 'incorrect_address', labelKey: 'order.ex.incorrect_address' },
  { value: 'customer_not_answering', labelKey: 'order.ex.customer_not_answering' },
  { value: 'customer_refused', labelKey: 'order.ex.customer_refused' },
  { value: 'order_damaged', labelKey: 'order.ex.order_damaged' },
  { value: 'cannot_reach_destination', labelKey: 'order.ex.cannot_reach_destination' },
  { value: 'other', labelKey: 'order.ex.other' },
];

type Props = NativeStackScreenProps<AppStackParamList, 'OrderDetail'>;

export function OrderDetailScreen({ route, navigation }: Props) {
  const { number } = route.params;
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { colors } = useTheme();
  useCurrencyConfig();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [order, setOrder] = useState<RiderOrder | null>(null);
  const [messages, setMessages] = useState<OrderMessage[]>([]);
  const [messageDraft, setMessageDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [codAmount, setCodAmount] = useState('');
  const [codNote, setCodNote] = useState('');
  const [exceptionReason, setExceptionReason] =
    useState<DeliveryExceptionReason>('customer_unavailable');
  const [exceptionNote, setExceptionNote] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpHint, setOtpHint] = useState('');
  const [otpCooldownSec, setOtpCooldownSec] = useState(0);
  const [proofBusy, setProofBusy] = useState(false);
  const [proofMessage, setProofMessage] = useState('');
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [previewLabel, setPreviewLabel] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [previewBusyId, setPreviewBusyId] = useState<string | null>(null);
  const [pickupCode, setPickupCode] = useState('');
  const [pickupVerified, setPickupVerified] = useState(false);
  const [pickupVerifyMsg, setPickupVerifyMsg] = useState('');
  const [showPickupScanner, setShowPickupScanner] = useState(false);
  const [pickupScanBusy, setPickupScanBusy] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const detail = withNextAction(await loadRiderOrder(number));
      setOrder(detail);
      if (detail.pickupVerification?.verified) {
        setPickupVerified(true);
        setPickupVerifyMsg(
          detail.pickupVerification.verifiedAt
            ? `Already verified on server at ${detail.pickupVerification.verifiedAt}`
            : 'Already verified on server',
        );
      }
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

  useEffect(() => {
    const fromOrder = order?.deliveryVerification?.otpResendAvailableInSec ?? 0;
    if (fromOrder > 0) setOtpCooldownSec(fromOrder);
  }, [order?.deliveryVerification?.otpResendAvailableInSec, order?.id]);

  useEffect(() => {
    if (otpCooldownSec <= 0) return undefined;
    const timer = setInterval(() => {
      setOtpCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCooldownSec]);

  const pushGps = async () => {
    await pingRiderGpsNow(true).catch(() => undefined);
  };

  const submitPickupVerify = useCallback(
    async (rawCode: string, options?: { fromScanner?: boolean }) => {
      const code = rawCode.trim();
      if (!code || acting || pickupScanBusy) return;
      setPickupCode(code);
      setPickupScanBusy(true);
      setActing(true);
      setError('');
      setPickupVerifyMsg('');
      try {
        // Server authority — always verify with backend (client match is UX only).
        const result = await verifyRiderPickup(number, code);
        const check = verifyPickupCodeAgainstOrder(code, order);
        setPickupVerified(true);
        setPickupVerifyMsg(
          result.alreadyVerified
            ? `${check.ok ? check.reason : 'Pickup verified'} (already verified on server)`
            : `${check.ok ? check.reason : `Matched ${result.matched || 'code'}`} (server verified)`,
        );
        const detail = withNextAction(await loadRiderOrder(number));
        setOrder(detail);
        if (options?.fromScanner) setShowPickupScanner(false);
      } catch (err) {
        setPickupVerified(false);
        const apiErr = err as ApiError;
        const message =
          apiErr?.status === 403
            ? apiErr.message || 'Not authorized to verify this order'
            : apiErr?.status === 409
              ? apiErr.message || 'Pickup already verified or order not ready'
              : err instanceof Error
                ? err.message
                : 'Pickup verification failed';
        setError(message);
        setPickupVerifyMsg(message);
      } finally {
        setPickupScanBusy(false);
        setActing(false);
      }
    },
    [acting, number, order, pickupScanBusy],
  );

  const runAction = async (action: 'confirm' | 'pickup' | 'deliver') => {
    if (acting) return;
    if (action === 'deliver') {
      const verification = order?.deliveryVerification;
      if (verification?.otpRequired && !verification.otpVerified) {
        setError('Verify the customer delivery OTP before completing delivery');
        return;
      }
      if (verification?.proofRequired && (verification.proofCount ?? 0) < 1) {
        setError('Upload proof of delivery before completing the order');
        return;
      }
    }
    setActing(true);
    setError('');
    try {
      await pingRiderGpsNow(true).catch(() => undefined);
      if (action === 'deliver' && order?.cod?.isCod) {
        const collected = Number(codAmount);
        if (!Number.isFinite(collected)) {
          throw new Error('Enter the COD amount collected from the customer');
        }
        await deliverRiderOrder(number, {
          collectedAmount: collected,
          note: codNote.trim() || undefined,
        });
        Alert.alert('Delivered', 'COD collection recorded and order marked delivered.');
      } else if (action === 'confirm') {
        await confirmRiderOrder(number);
      } else if (action === 'pickup') {
        if (!pickupVerified) {
          throw new Error('Verify the pickup barcode with the server before marking pickup');
        }
        // Server re-checks verify-pickup gate inside pickup endpoint.
        await pickupRiderOrder(number);
      } else {
        await deliverRiderOrder(number);
      }
      // Always re-read from backend so OTP/POD/nextAction stay authoritative.
      const detail = withNextAction(await loadRiderOrder(number));
      setOrder(detail);
    } catch (err) {
      if (isTransportFailure(err)) {
        setError('Network unavailable. Check connection and retry — status was not changed.');
      } else {
        setError(err instanceof Error ? err.message : 'Action failed');
      }
    } finally {
      setActing(false);
    }
  };

  const runReject = async () => {
    if (acting) return;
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
      if (isTransportFailure(err)) {
        setError('Network unavailable. Check connection and retry — status was not changed.');
      } else {
        setError(err instanceof Error ? err.message : 'Could not decline order');
      }
    } finally {
      setActing(false);
    }
  };

  const runException = async () => {
    if (exceptionReason === 'other' && exceptionNote.trim().length < 3) {
      setError('Describe the issue (at least 3 characters)');
      return;
    }
    setActing(true);
    setError('');
    try {
      const updated = withNextAction(
        await reportDeliveryException(number, exceptionReason, exceptionNote.trim() || undefined),
      );
      setOrder(updated);
      setExceptionNote('');
      Alert.alert(
        'Issue reported',
        'Admin has been notified. The order is not marked delivered — wait for further instructions.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not report issue');
    } finally {
      setActing(false);
    }
  };

  const applyOtpSendResult = async (result: {
    channel: string;
    expiresAt?: string;
    reused?: boolean;
    customerEmailMasked?: string;
    resendAvailableInSec?: number;
    order?: RiderOrder;
  }) => {
    const expires = result.expiresAt
      ? new Date(result.expiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      : '';
    setOtpHint(
      result.reused
        ? `OTP already emailed${result.customerEmailMasked ? ` to ${result.customerEmailMasked}` : ''}${
            expires ? ` · expires ${expires}` : ''
          }. Ask the customer for the code.`
        : `Code emailed${result.customerEmailMasked ? ` to ${result.customerEmailMasked}` : ''} via ${
            result.channel
          }${expires ? ` · expires ${expires}` : ''}. Ask the customer for the code — it is never shown here.`,
    );
    setOtpCooldownSec(result.resendAvailableInSec ?? 60);
    if (result.order) {
      setOrder(withNextAction(result.order));
    } else {
      setOrder(withNextAction(await loadRiderOrder(number)));
    }
  };

  const runArrivedOtp = async () => {
    setActing(true);
    setError('');
    setOtpHint('');
    try {
      await pushGps();
      const result = await markRiderArrived(number);
      await applyOtpSendResult(result);
    } catch (err) {
      setError(otpErrorMessage(err));
    } finally {
      setActing(false);
    }
  };

  const runRequestOtp = async (resend = false) => {
    setActing(true);
    setError('');
    setOtpHint('');
    try {
      const result = resend
        ? await resendDeliveryOtp(number)
        : await requestDeliveryOtp(number, { resend: false });
      // Never display or store an OTP value from this response — none is returned.
      await applyOtpSendResult(result);
    } catch (err) {
      setError(otpErrorMessage(err));
    } finally {
      setActing(false);
    }
  };

  const runVerifyOtp = async () => {
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError('Enter the 6-digit delivery OTP from the customer');
      return;
    }
    setActing(true);
    setError('');
    try {
      const result = await verifyDeliveryOtp(number, otpCode.trim());
      setOrder(withNextAction(result.order));
      setOtpCode('');
      setOtpHint('OTP verified for this order.');
      Alert.alert('OTP verified', 'You can complete delivery when COD/proof requirements are met.');
    } catch (err) {
      setError(otpErrorMessage(err));
    } finally {
      setActing(false);
    }
  };

  const uploadProofAsset = async (
    asset: {
      uri?: string;
      type?: string | null;
      fileName?: string | null;
      fileSize?: number | null;
    },
    kind: 'photo' | 'signature' | 'failed_evidence' = 'photo',
  ) => {
    if (!asset.uri) throw new Error('Could not read the selected photo');
    if (asset.fileSize != null && asset.fileSize > MAX_PROOF_BYTES) {
      throw new Error('Proof image must be 5 MB or smaller');
    }
    const mime = asset.type || 'image/jpeg';
    if (!mime.startsWith('image/')) {
      throw new Error('Proof must be a JPEG, PNG, or WebP image');
    }
    setProofBusy(true);
    setProofMessage('');
    setError('');
    try {
      const snap = getGpsSnapshot();
      const result = await uploadDeliveryProof(
        number,
        {
          uri: asset.uri,
          type: mime,
          fileName: asset.fileName || `${kind}.jpg`,
        },
        {
          kind,
          lat: snap.latitude,
          lng: snap.longitude,
        },
      );
      setOrder(withNextAction(result.order));
      setProofMessage(
        kind === 'signature'
          ? 'Customer signature captured.'
          : kind === 'failed_evidence'
            ? 'Failed-delivery evidence uploaded.'
            : 'Proof of delivery uploaded.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload proof');
    } finally {
      setProofBusy(false);
    }
  };

  const runPickProof = () => {
    Alert.alert('Proof of delivery', 'Choose a photo source', [
      {
        text: 'Camera',
        onPress: () => {
          void (async () => {
            const result = await launchCamera({
              mediaType: 'photo',
              cameraType: 'back',
              quality: 0.8,
              includeBase64: false,
              saveToPhotos: false,
            });
            if (result.didCancel) return;
            if (result.errorCode) {
              setError(result.errorMessage || 'Could not open the camera');
              return;
            }
            const asset = result.assets?.[0];
            if (asset) await uploadProofAsset(asset);
          })();
        },
      },
      {
        text: 'Gallery',
        onPress: () => {
          void (async () => {
            const result = await launchImageLibrary({
              mediaType: 'photo',
              selectionLimit: 1,
              quality: 0.8,
              includeBase64: false,
            });
            if (result.didCancel) return;
            if (result.errorCode) {
              setError(result.errorMessage || 'Could not open the gallery');
              return;
            }
            const asset = result.assets?.[0];
            if (asset) await uploadProofAsset(asset);
          })();
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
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

  const badge = statusBadge(order.status, colors, t);
  const next = order.nextAction;
  const items = order.items || [];
  const isCod = Boolean(order.cod?.isCod);
  const verification = order.deliveryVerification;
  const photoCount =
    verification?.photoCount ??
    (order.deliveryProofs || []).filter((p) => !p.kind || p.kind === 'photo').length;
  const signatureCount =
    verification?.signatureCount ??
    (order.deliveryProofs || []).filter((p) => p.kind === 'signature').length;
  const deliverBlocked =
    next === 'deliver' &&
    Boolean(
      (verification?.otpRequired && !verification.otpVerified) ||
        (verification?.proofRequired && photoCount < 1) ||
        (verification?.signatureRequired !== false && signatureCount < 1) ||
        (verification?.gpsRequired !== false && !verification?.gpsVerified),
    );
  const pickupBlocked = next === 'pickup' && !pickupVerified;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <Text style={styles.topTitle}>{t('order.title')}</Text>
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
          <Text style={styles.blockTitle}>{t('order.customer')}</Text>
          <Text style={styles.customerName}>{order.customerName || 'Customer'}</Text>
          <View style={styles.phoneRow}>
            <Text style={styles.meta}>{order.customerPhone || t('order.noPhone')}</Text>
            {order.customerPhone ? (
              <Pressable
                style={styles.callBtn}
                onPress={() => void Linking.openURL(`tel:${order.customerPhone}`)}
              >
                <Icon name="phone" size="sm" color={colors.primary} />
                <Text style={styles.callText}>{t('order.call')}</Text>
              </Pressable>
            ) : null}
          </View>
        </Card>

        <Card style={styles.block}>
          <Text style={styles.blockTitle}>{t('order.address')}</Text>
          <Text style={styles.meta}>{order.addressLine || '—'}</Text>
          {formatEtaLabel(order.deliveryDistanceKm) ? (
            <Text style={[styles.meta, { marginTop: 6, fontWeight: '700', color: colors.primary }]}>
              {t('nav.eta')} {formatEtaLabel(order.deliveryDistanceKm)}
            </Text>
          ) : null}
          <View style={styles.navRow}>
            <Pressable
              style={styles.navBtn}
              onPress={() =>
                void openGoogleMapsNavigation({ address: order.addressLine }).catch((err) =>
                  setError(err instanceof Error ? err.message : 'Could not open Maps'),
                )
              }
            >
              <Icon name="map-marked-alt" size="sm" color={colors.primary} />
              <Text style={styles.navBtnText}>{t('nav.maps')}</Text>
            </Pressable>
            <Pressable
              style={styles.navBtn}
              onPress={() =>
                void openWazeNavigation({ address: order.addressLine }).catch((err) =>
                  setError(err instanceof Error ? err.message : 'Could not open Waze'),
                )
              }
            >
              <Icon name="location-arrow" size="sm" color={colors.primary} />
              <Text style={styles.navBtnText}>{t('nav.waze')}</Text>
            </Pressable>
          </View>
          <Pressable
            style={styles.mapThumb}
            onPress={() => navigation.navigate('LiveTracking', { number: order.number })}
          >
            <Icon name="map" size="sm" color={colors.primary} />
            <Text style={styles.mapThumbText}>{t('order.liveTracking')}</Text>
          </Pressable>
        </Card>

        <Card style={styles.block}>
          <Text style={styles.blockTitle}>{t('order.summary')}</Text>
          {items.length ? (
            items.map((item) => (
              <View key={`${item.sku}-${item.name}`} style={styles.itemBlock}>
                <View style={styles.itemRow}>
                  <Text style={styles.itemName}>
                    {item.name} × {item.quantity}
                  </Text>
                  <Text style={styles.itemPrice}>{formatMoney(item.lineTotal)}</Text>
                </View>
                {item.sku ? <Text style={styles.meta}>SKU {item.sku}</Text> : null}
                {item.rackLocation ? (
                  <View style={styles.rackBox}>
                    <Text style={styles.rackLabel}>Pickup location</Text>
                    <Text style={styles.rackValue}>{item.rackLocation}</Text>
                  </View>
                ) : null}
              </View>
            ))
          ) : (
            <Text style={styles.meta}>
              Medicines ({order.itemCount ?? 0} items)
            </Text>
          )}
          {items.some((item) => item.rackLocation) ? null : next === 'pickup' ||
            order.status === 'preparing' ? (
            <Text style={[styles.meta, { marginTop: 8 }]}>
              Rack/shelf/bin instructions appear here when the pharmacy has set a real location on
              the product. Nothing is invented when missing.
            </Text>
          ) : null}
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
              {t('order.payment')}: {isCod ? t('order.paymentCod') : order.paymentLabel}
              {order.paymentStatus ? ` · ${order.paymentStatus}` : ''}
            </Text>
          </View>
        </Card>

        {messages.length ? (
          <Card style={styles.block}>
            <Text style={styles.blockTitle}>{t('order.messages')}</Text>
            {messages.slice(0, 5).map((msg) => (
              <Text key={msg.id} style={styles.meta}>
                {msg.senderName}: {msg.body}
              </Text>
            ))}
          </Card>
        ) : null}

        <Card style={styles.block}>
          <Text style={styles.blockTitle}>{t('order.messageThread')}</Text>
          <TextInput
            style={styles.input}
            placeholder={t('order.messagePlaceholder')}
            placeholderTextColor={colors.textMuted}
            value={messageDraft}
            onChangeText={setMessageDraft}
          />
          <PrimaryButton
            label={t('order.sendMessage')}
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

        {next === 'pickup' ? (
          <Card style={styles.block}>
            <Text style={styles.blockTitle}>Pickup barcode / QR check</Text>
            <Text style={[styles.meta, { marginBottom: 8 }]}>
              Scan or enter this order number or a medicine barcode/SKU from the bag. Unrelated
              codes are rejected. OTP, COD and proof-of-delivery stay unchanged.
            </Text>
            <PrimaryButton
              label="Scan with camera"
              disabled={acting || pickupScanBusy}
              onPress={() => setShowPickupScanner(true)}
              style={{ marginBottom: 10 }}
            />
            <TextInput
              style={styles.input}
              placeholder={`Order ${order.number} or item barcode/SKU`}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              value={pickupCode}
              onChangeText={(value) => {
                setPickupCode(value);
                setPickupVerified(false);
                setPickupVerifyMsg('');
              }}
            />
            <PrimaryButton
              label="Verify for this order"
              disabled={!pickupCode.trim() || acting || pickupScanBusy}
              loading={pickupScanBusy && !showPickupScanner}
              onPress={() => {
                void submitPickupVerify(pickupCode);
              }}
            />
            {pickupVerifyMsg ? (
              <Text
                style={[
                  styles.meta,
                  { marginTop: 8, color: pickupVerified ? colors.primary : colors.danger },
                ]}
              >
                {pickupVerifyMsg}
              </Text>
            ) : null}
            <Text style={[styles.meta, { marginTop: 8 }]}>
              Server verifies this assigned order only. Unrelated barcodes are rejected.
            </Text>
          </Card>
        ) : null}

        <PickupBarcodeScanner
          visible={showPickupScanner}
          colors={colors}
          busy={pickupScanBusy}
          onClose={() => {
            if (!pickupScanBusy) setShowPickupScanner(false);
          }}
          onScanned={(value) => {
            void submitPickupVerify(value, { fromScanner: true });
          }}
        />

        {next === 'confirm' ? (
          <>
            <TextInput
              style={styles.input}
              placeholder={t('order.rejectReason')}
              placeholderTextColor={colors.textMuted}
              value={rejectReason}
              onChangeText={setRejectReason}
            />
            <PrimaryButton
              label={t('order.decline')}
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
              placeholder={t('order.codNote')}
              placeholderTextColor={colors.textMuted}
              value={codNote}
              onChangeText={setCodNote}
            />
          </>
        ) : null}

        {order.status === 'preparing' ||
        order.status === 'out_for_delivery' ||
        order.status === 'delivered' ? (
          <Card style={styles.block}>
            <Text style={styles.blockTitle}>Delivery progress</Text>
            <Text style={[styles.meta, styles.progressRow]}>
              {order.status === 'preparing' ||
              order.status === 'out_for_delivery' ||
              order.status === 'delivered'
                ? '✓ Accept Order'
                : '○ Accept Order'}
            </Text>
            <Text style={[styles.meta, styles.progressRow]}>
              {order.status === 'out_for_delivery' || order.status === 'delivered'
                ? '✓ Pickup Order'
                : '○ Pickup Order'}
            </Text>
            <Text style={[styles.meta, styles.progressRow]}>
              {verification?.otpVerified
                ? '✓ Delivery OTP verified'
                : verification?.otpRequired
                  ? '○ Verify Delivery OTP'
                  : '○ Delivery OTP (optional)'}
            </Text>
            <Text style={[styles.meta, styles.progressRow]}>
              {(verification?.proofCount ?? 0) > 0
                ? `✓ Proof of delivery (${verification?.proofCount})`
                : verification?.proofRequired
                  ? '○ Upload Proof of Delivery'
                  : '○ Proof of delivery (optional)'}
            </Text>
            <Text style={[styles.meta, styles.progressRow]}>
              {isCod
                ? order.cod?.collectedAmount != null
                  ? `✓ COD collected (${formatMoney(order.cod.collectedAmount)})`
                  : `○ Complete COD (${formatMoney(order.cod?.expectedAmount ?? order.total)})`
                : order.status === 'delivered'
                  ? '✓ Delivery complete'
                  : '○ Complete Delivery'}
            </Text>
          </Card>
        ) : null}

        {order.status === 'out_for_delivery' ? (
          <Card style={styles.block}>
            <Text style={styles.blockTitle}>{t('order.otpTitle')}</Text>
            <Text style={[styles.meta, { marginBottom: 8 }]}>
              {order.deliveryVerification?.otpVerified
                ? t('order.otpVerified')
                : order.deliveryVerification?.otpRequired
                  ? t('order.otpRequired')
                  : t('order.otpOptional')}
            </Text>
            {order.deliveryVerification?.emailStatus ? (
              <Text style={[styles.meta, { marginBottom: 8 }]}>
                Email status: {order.deliveryVerification.emailStatus}
                {order.deliveryVerification.emailError
                  ? ` — ${order.deliveryVerification.emailError}`
                  : ''}
              </Text>
            ) : null}
            {otpHint ? <Text style={[styles.meta, { marginBottom: 8 }]}>{otpHint}</Text> : null}
            {!order.deliveryVerification?.otpVerified ? (
              <>
                <PrimaryButton
                  label={acting ? t('order.working') : t('order.arrived')}
                  disabled={acting || proofBusy}
                  onPress={() => void runArrivedOtp()}
                />
                <PrimaryButton
                  label={
                    acting
                      ? t('order.working')
                      : otpCooldownSec > 0
                        ? `${t('order.resendOtp')} (${otpCooldownSec}s)`
                        : order.deliveryVerification?.emailStatus === 'sent'
                          ? t('order.resendOtp')
                          : t('order.sendOtp')
                  }
                  disabled={acting || proofBusy || otpCooldownSec > 0}
                  onPress={() =>
                    void runRequestOtp(order.deliveryVerification?.emailStatus === 'sent')
                  }
                />
                <TextInput
                  style={styles.input}
                  placeholder={t('order.enterOtp')}
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  value={otpCode}
                  onChangeText={(value) => setOtpCode(value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                />
                <PrimaryButton
                  label={acting ? t('order.working') : t('order.verifyOtp')}
                  disabled={acting || proofBusy || otpCode.trim().length !== 6}
                  onPress={() => void runVerifyOtp()}
                />
              </>
            ) : null}
          </Card>
        ) : null}

        {order.status === 'out_for_delivery' ||
        order.status === 'preparing' ||
        (order.deliveryProofs && order.deliveryProofs.length > 0) ? (
          <Card style={styles.block}>
            <Text style={styles.blockTitle}>{t('order.proofTitle')}</Text>
            <Text style={[styles.meta, { marginBottom: 8 }]}>
              {(order.deliveryProofs?.length ?? order.deliveryVerification?.proofCount ?? 0) > 0
                ? `${order.deliveryProofs?.length ?? order.deliveryVerification?.proofCount} photo(s) uploaded for this order.`
                : order.deliveryVerification?.proofRequired
                  ? t('order.proofRequired')
                  : t('order.proofOptional')}
            </Text>
            {proofMessage ? (
              <Text style={[styles.meta, { marginBottom: 8, color: colors.primary }]}>
                {proofMessage}
              </Text>
            ) : null}
            {(order.deliveryProofs?.length ?? 0) === 0 ? (
              <Text style={[styles.meta, { marginBottom: 8 }]}>{t('order.proofNone')}</Text>
            ) : (
              order.deliveryProofs!.map((proof) => (
                <View key={proof.id} style={styles.proofRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.meta}>
                      Uploaded {formatProofWhen(proof.createdAt)}
                    </Text>
                    <Text style={styles.meta}>
                      {proof.mimeType || 'image'}
                      {proof.byteSize ? ` · ${Math.max(1, Math.round(proof.byteSize / 1024))} KB` : ''}
                    </Text>
                  </View>
                  <PrimaryButton
                    label={previewBusyId === proof.id ? t('common.loading') : t('order.preview')}
                    disabled={acting || proofBusy || previewBusyId === proof.id}
                    onPress={() => {
                      setPreviewBusyId(proof.id);
                      setPreviewError('');
                      void downloadDeliveryProof(order.number, proof.id)
                        .then((uri) => {
                          setPreviewUri(uri);
                          setPreviewLabel(`Uploaded ${formatProofWhen(proof.createdAt)}`);
                        })
                        .catch((err) => {
                          // Preview/download failure must not look like an upload failure.
                          setPreviewError(
                            err instanceof Error ? err.message : 'Could not open proof preview',
                          );
                        })
                        .finally(() => setPreviewBusyId(null));
                    }}
                  />
                </View>
              ))
            )}
            {previewError ? (
              <View style={{ marginBottom: 8 }}>
                <Text style={[styles.meta, { color: colors.danger }]}>
                  Preview error: {previewError}
                </Text>
                <PrimaryButton
                  label={t('order.retryPreview')}
                  disabled={!order.deliveryProofs?.length || Boolean(previewBusyId)}
                  onPress={() => {
                    const first = order.deliveryProofs?.[0];
                    if (!first) return;
                    setPreviewBusyId(first.id);
                    setPreviewError('');
                    void downloadDeliveryProof(order.number, first.id)
                      .then((uri) => {
                        setPreviewUri(uri);
                        setPreviewLabel(`Uploaded ${formatProofWhen(first.createdAt)}`);
                      })
                      .catch((err) => {
                        setPreviewError(
                          err instanceof Error ? err.message : 'Could not open proof preview',
                        );
                      })
                      .finally(() => setPreviewBusyId(null));
                  }}
                />
              </View>
            ) : null}
            {previewUri ? (
              <View style={{ marginBottom: 12 }}>
                <Text style={[styles.meta, { marginBottom: 6 }]}>{previewLabel}</Text>
                <Image source={{ uri: previewUri }} style={styles.proofPreview} resizeMode="contain" />
                <PrimaryButton
                  label={t('order.closePreview')}
                  onPress={() => {
                    setPreviewUri(null);
                    setPreviewLabel('');
                  }}
                />
              </View>
            ) : null}
            {order.status === 'out_for_delivery' || order.status === 'preparing' ? (
              <>
                <PrimaryButton
                  label={proofBusy ? t('common.loading') : t('order.addPhoto')}
                  disabled={acting || proofBusy}
                  onPress={runPickProof}
                />
                <PrimaryButton
                  label={proofBusy ? t('common.loading') : 'Capture customer signature'}
                  disabled={acting || proofBusy}
                  onPress={() => {
                    void (async () => {
                      const result = await launchImageLibrary({
                        mediaType: 'photo',
                        quality: 0.8,
                        includeBase64: false,
                        selectionLimit: 1,
                      });
                      if (result.didCancel) return;
                      if (result.errorCode) {
                        setError(result.errorMessage || 'Could not open gallery');
                        return;
                      }
                      const asset = result.assets?.[0];
                      if (asset) await uploadProofAsset(asset, 'signature');
                    })();
                  }}
                />
                <Text style={[styles.meta, { marginTop: 8 }]}>
                  GPS at capture uses the shared rider location ping.
                  {order.deliveryVerification?.gpsVerified
                    ? ' ✓ Delivery GPS verified.'
                    : order.deliveryVerification?.gpsRequired
                      ? ' ○ Verified GPS still required to complete delivery.'
                      : ''}
                </Text>
              </>
            ) : null}
          </Card>
        ) : null}

        {order.status === 'out_for_delivery' || order.status === 'preparing' ? (
          <Card style={styles.block}>
            <Text style={styles.blockTitle}>{t('order.exceptionTitle')}</Text>
            <Text style={[styles.meta, { marginBottom: 8 }]}>
              {t('order.exceptionHint')}
            </Text>
            <View style={styles.exceptionRow}>
              {EXCEPTION_OPTIONS.map((opt) => (
                <Pressable
                  key={opt.value}
                  style={[
                    styles.exceptionChip,
                    exceptionReason === opt.value && styles.exceptionChipActive,
                  ]}
                  onPress={() => setExceptionReason(opt.value)}
                >
                  <Text
                    style={[
                      styles.exceptionChipText,
                      exceptionReason === opt.value && styles.exceptionChipTextActive,
                    ]}
                  >
                    {t(opt.labelKey)}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={styles.input}
              placeholder={t('order.exceptionNote')}
              placeholderTextColor={colors.textMuted}
              value={exceptionNote}
              onChangeText={setExceptionNote}
            />
            <PrimaryButton
              label={acting ? t('order.working') : t('order.exceptionSubmit')}
              style={{ backgroundColor: colors.warning }}
              disabled={acting}
              onPress={() => void runException()}
            />
            <PrimaryButton
              label={proofBusy || acting ? t('common.loading') : 'Mark delivery failed + evidence'}
              style={{ backgroundColor: colors.danger, marginTop: 8 }}
              disabled={acting || proofBusy}
              onPress={() => {
                Alert.alert(
                  'Failed delivery',
                  'This closes the order as delivery_failed and requires a photo. Continue?',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Continue',
                      style: 'destructive',
                      onPress: () => {
                        void (async () => {
                          const result = await launchCamera({
                            mediaType: 'photo',
                            cameraType: 'back',
                            quality: 0.8,
                            includeBase64: false,
                            saveToPhotos: false,
                          });
                          if (result.didCancel) return;
                          if (result.errorCode) {
                            setError(result.errorMessage || 'Could not open camera');
                            return;
                          }
                          const asset = result.assets?.[0];
                          if (!asset?.uri) {
                            setError('Could not read evidence photo');
                            return;
                          }
                          setProofBusy(true);
                          setError('');
                          try {
                            await pingRiderGpsNow(true);
                            const snap = getGpsSnapshot();
                            const failed = await failDelivery(number, {
                              reason: exceptionReason,
                              note: exceptionNote.trim() || undefined,
                              photo: {
                                uri: asset.uri,
                                type: asset.type || 'image/jpeg',
                                fileName: asset.fileName || 'failed-delivery.jpg',
                              },
                              lat: snap.latitude,
                              lng: snap.longitude,
                            });
                            setOrder(withNextAction(failed.order));
                            setProofMessage('Delivery marked failed with evidence.');
                          } catch (err) {
                            setError(err instanceof Error ? err.message : 'Failed delivery rejected');
                          } finally {
                            setProofBusy(false);
                          }
                        })();
                      },
                    },
                  ],
                );
              }}
            />
          </Card>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {next ? (
          <>
            <PrimaryButton
              label={
                acting
                  ? t('order.working')
                  : deliverBlocked
                    ? verification?.otpRequired && !verification.otpVerified
                      ? t('order.verifyToDeliver')
                      : t('order.proofToDeliver')
                    : pickupBlocked
                      ? 'Verify barcode to pickup'
                      : primaryActionLabel(next, t)
              }
              loading={acting}
              disabled={acting || proofBusy || deliverBlocked || pickupBlocked}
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
          <Text style={styles.meta}>{t('order.noActions')}</Text>
        )}
      </View>
    </View>
  );
}

function createStyles(colors: AppColors) {
  return StyleSheet.create({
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
  topTitle: { ...typography.title, fontSize: 18, color: colors.text },
  idRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.lg },
  orderId: { fontSize: 22, fontWeight: '800', color: colors.text },
  placed: { marginTop: 4, color: colors.textSecondary, fontSize: 12 },
  block: { marginBottom: spacing.md },
  blockTitle: { ...typography.label, marginBottom: 8, color: colors.textSecondary },
  customerName: { fontWeight: '800', fontSize: 16, color: colors.text },
  phoneRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  meta: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  progressRow: { marginBottom: 6, fontWeight: '600', color: colors.text },
  proofRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  proofPreview: {
    width: '100%',
    height: 220,
    borderRadius: radii.md,
    backgroundColor: '#F3F4F6',
    marginBottom: 8,
  },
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
  navRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  navBtn: {
    flexGrow: 1,
    minWidth: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderRadius: radii.md,
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  navBtnText: { color: colors.primaryDark, fontWeight: '800', fontSize: 13 },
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
  itemBlock: { marginTop: 8, gap: 2 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  rackBox: {
    marginTop: 4,
    backgroundColor: colors.primarySoft,
    borderRadius: radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  rackLabel: { fontSize: 11, fontWeight: '700', color: colors.primary, textTransform: 'uppercase' },
  rackValue: { marginTop: 2, fontWeight: '700', color: colors.text },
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
  exceptionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  exceptionChip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  exceptionChipActive: {
    borderColor: colors.warning,
    backgroundColor: colors.warningSoft,
  },
  exceptionChipText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  exceptionChipTextActive: {
    color: colors.warning,
  },
});
}
