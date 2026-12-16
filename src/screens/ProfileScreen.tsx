import React, { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type FaName } from '../components/Icon';
import { Avatar, Card, ConfirmDialog, OnlineToggle, PrimaryButton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { useOnline, type AvailabilityMode } from '../context/OnlineContext';
import { useTheme } from '../context/ThemeContext';
import { resolveMediaUrl, setRiderAvailability } from '../lib/api';
import { getPushSetupStatus } from '../lib/pushNotifications';
import {
  getGpsSnapshot,
  pingRiderGpsNow,
  subscribeGps,
  type GpsSnapshot,
} from '../lib/riderGps';
import type { AppStackParamList } from '../navigation/types';
import { radii, spacing, typography } from '../theme';

export function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { rider, user, refreshProfile, signOut } = useAuth();
  const { t, language, setLanguage } = useI18n();
  const { colors, themeMode, setThemeMode, isDark } = useTheme();
  const { online, mode, setMode, setOnline } = useOnline();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [breakOpen, setBreakOpen] = useState(false);
  const [pendingMode, setPendingMode] = useState<AvailabilityMode | null>(null);
  const [gps, setGps] = useState<GpsSnapshot>(getGpsSnapshot());
  const pushStatus = getPushSetupStatus();
  const photo = resolveMediaUrl(rider?.profilePhoto);
  const storePhone = rider?.storePhone || '';

  useEffect(() => {
    void refreshProfile().catch(() => undefined);
  }, [refreshProfile]);

  useEffect(() => subscribeGps(setGps), []);

  const pingGps = async () => {
    setBusy(true);
    setMsg('');
    try {
      // Manual ping uses the shared GPS loop (same POST /rider/location contract).
      await pingRiderGpsNow(true);
      const snap = getGpsSnapshot();
      if (snap.lastSentAt) {
        setMsg(`Location updated at ${new Date(snap.lastSentAt).toLocaleTimeString()}`);
      } else {
        setMsg(snap.message || 'GPS update failed');
      }
      // Do not flip availability — a manual GPS ping must not make an offline rider assignable.
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'GPS update failed');
    } finally {
      setBusy(false);
    }
  };

  const confirmLogout = async () => {
    setLoggingOut(true);
    try {
      // Go offline before token clear so auto-assign stops seeing this rider.
      try {
        await setRiderAvailability({ online: false, onBreak: false });
      } catch {
        /* still sign out locally */
      }
      await signOut();
      setLogoutOpen(false);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not log out');
      setLoggingOut(false);
    }
  };

  const requestMode = (next: AvailabilityMode) => {
    if (next === 'offline' && mode !== 'offline') {
      setPendingMode('offline');
      setOfflineOpen(true);
      return;
    }
    if (next === 'break' && mode !== 'break') {
      setPendingMode('break');
      setBreakOpen(true);
      return;
    }
    setMode(next);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + 8,
        paddingBottom: 48,
        paddingHorizontal: spacing.xl,
      }}
    >
      <Text style={[styles.title, { color: colors.text }]}>{t('profile.title')}</Text>
      <Card style={[styles.hero, { backgroundColor: colors.surface }]}>
        <Avatar name={rider?.name || 'Rider'} uri={photo || undefined} size={64} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
            {rider?.name || 'Rider'}
          </Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={1}>
            {user?.email || rider?.email || '—'}
          </Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={2}>
            {(rider?.approvalStatus || 'pending').replace(/_/g, ' ')} ·{' '}
            {rider?.active ? 'Active' : 'Inactive'} ·{' '}
            {mode === 'break'
              ? t('availability.break')
              : online
                ? t('availability.online')
                : t('availability.offline')}
          </Text>
        </View>
      </Card>

      <OnlineToggle
        online={online}
        onChange={setOnline}
        mode={mode}
        onModePress={requestMode}
        labels={{
          online: t('availability.online'),
          offline: t('availability.offline'),
          break: t('availability.break'),
        }}
      />

      <Card style={[styles.block, { backgroundColor: colors.surface, marginTop: spacing.md }]}>
        <Row colors={colors} label="Phone" value={rider?.phone || '—'} />
        <Row colors={colors} label="Email" value={rider?.email || user?.email || '—'} />
        <Row colors={colors} label="Address" value={rider?.address || '—'} />
        <Row colors={colors} label="Vehicle" value={rider?.vehicle || '—'} />
        <Row colors={colors} label="Registration" value={rider?.vehicleRegistration || '—'} />
        <Row colors={colors} label="Emergency" value={rider?.emergencyContact || '—'} />
        <Row colors={colors} label="Emergency phone" value={rider?.emergencyPhone || '—'} />
        <Row colors={colors} label="Pharmacy" value={rider?.storeName || '—'} />
        <Row colors={colors} label="Store address" value={rider?.storeAddress || '—'} />
        {storePhone ? <Row colors={colors} label="Store phone" value={storePhone} /> : null}
        <Row
          colors={colors}
          label="Documents"
          value={(rider?.documents?.status || 'incomplete').replace(/_/g, ' ')}
        />
        <Row
          colors={colors}
          label="Joined"
          value={rider?.joinedAt ? new Date(rider.joinedAt).toLocaleDateString() : '—'}
        />
        <Row
          colors={colors}
          label="Notifications"
          value={`Channel ${pushStatus.channelId}${
            pushStatus.permissionDenied ? ' · permission denied' : ''
          }`}
        />
        {pushStatus.fcmUnavailableReason ? (
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            FCM not active: {pushStatus.fcmUnavailableReason}. In-app inbox still works.
          </Text>
        ) : pushStatus.tokenRegistered ? (
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            Remote FCM token registration is active.
          </Text>
        ) : (
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            Firebase Messaging is installed. Sign in to register this device for push.
          </Text>
        )}
        <Row
          colors={colors}
          label="Live GPS"
          value={
            gps.status === 'active'
              ? `Sharing · ${gps.activeOrderNumbers.length} active`
              : gps.status === 'no_active_delivery'
                ? 'Paused (no active delivery)'
                : gps.status.replace(/_/g, ' ')
          }
        />
        <Text style={[styles.meta, { color: colors.textSecondary }]}>{gps.message}</Text>
      </Card>

      <Text style={[styles.section, { color: colors.textSecondary }]}>{t('profile.account')}</Text>
      <Card style={[styles.menuCard, { backgroundColor: colors.surface }]}>
        <MenuRow
          colors={colors}
          icon="user"
          label={t('profile.edit')}
          onPress={() => navigation.navigate('EditProfile')}
        />
        <MenuRow
          colors={colors}
          icon="business-time"
          label="Duty shift"
          onPress={() => navigation.navigate('Shift')}
        />
        <MenuRow
          colors={colors}
          icon="route"
          label="Smart route"
          onPress={() => navigation.navigate('RouteOptimize')}
        />
        <MenuRow
          colors={colors}
          icon="clock"
          label={t('profile.history')}
          onPress={() => navigation.navigate('DeliveryHistory')}
        />
        <MenuRow
          colors={colors}
          icon="coins"
          label={t('profile.cod')}
          onPress={() => navigation.navigate('CodCash')}
        />
        <MenuRow
          colors={colors}
          icon="chart-bar"
          label={t('profile.dailySummary')}
          onPress={() => navigation.navigate('DailySummary')}
        />
        <MenuRow
          colors={colors}
          icon="bell"
          label={t('profile.notifications')}
          onPress={() => navigation.navigate('Notifications')}
        />
        <MenuRow
          colors={colors}
          icon="life-ring"
          label={t('profile.support')}
          onPress={() => navigation.navigate('Support')}
        />
        {storePhone ? (
          <MenuRow
            colors={colors}
            icon="phone"
            label={t('profile.callPharmacy')}
            onPress={() => void Linking.openURL(`tel:${storePhone.replace(/\s+/g, '')}`)}
          />
        ) : null}
      </Card>

      <Text style={[styles.section, { color: colors.textSecondary }]}>{t('profile.settings')}</Text>
      <Card style={[styles.menuCard, { backgroundColor: colors.surface }]}>
        <Text style={[styles.settingLabel, { color: colors.textMuted }]}>{t('profile.language')}</Text>
        <View style={styles.chipRow}>
          <Chip
            colors={colors}
            label="English"
            active={language === 'en'}
            onPress={() => setLanguage('en')}
          />
          <Chip
            colors={colors}
            label="اردو"
            active={language === 'ur'}
            onPress={() => setLanguage('ur')}
          />
        </View>
        <Text style={[styles.settingLabel, { color: colors.textMuted, marginTop: 12 }]}>
          {t('profile.theme')}
        </Text>
        <View style={styles.chipRow}>
          <Chip
            colors={colors}
            label={t('profile.themeLight')}
            active={themeMode === 'light'}
            onPress={() => setThemeMode('light')}
          />
          <Chip
            colors={colors}
            label={t('profile.themeDark')}
            active={themeMode === 'dark' || (themeMode === 'system' && isDark)}
            onPress={() => setThemeMode('dark')}
          />
        </View>
      </Card>

      <PrimaryButton
        label={busy ? t('common.loading') : t('profile.gpsPing')}
        loading={busy}
        onPress={() => void pingGps()}
        style={{ marginTop: spacing.lg }}
      />
      {msg ? <Text style={[styles.msg, { color: colors.textSecondary }]}>{msg}</Text> : null}

      <Pressable
        style={[styles.logout, { borderColor: isDark ? '#7F1D1D' : '#FECACA', backgroundColor: isDark ? '#3F1D1D' : '#FEF2F2' }]}
        onPress={() => setLogoutOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={t('profile.logout')}
      >
        <Icon name="sign-out-alt" size="md" color={colors.danger} />
        <Text style={[styles.logoutText, { color: colors.danger }]}>{t('profile.logout')}</Text>
      </Pressable>

      <ConfirmDialog
        visible={logoutOpen}
        title={t('profile.logoutTitle')}
        message={t('profile.logoutBody')}
        confirmLabel={t('profile.logout')}
        cancelLabel={t('profile.cancel')}
        destructive
        busy={loggingOut}
        onCancel={() => {
          if (!loggingOut) setLogoutOpen(false);
        }}
        onConfirm={() => void confirmLogout()}
      />
      <ConfirmDialog
        visible={offlineOpen}
        title={t('home.goOfflineTitle')}
        message={t('home.goOfflineBody')}
        confirmLabel={t('home.goOfflineConfirm')}
        cancelLabel={t('home.stayOnline')}
        onCancel={() => {
          setOfflineOpen(false);
          setPendingMode(null);
        }}
        onConfirm={() => {
          setOfflineOpen(false);
          setMode(pendingMode || 'offline');
          setPendingMode(null);
        }}
      />
      <ConfirmDialog
        visible={breakOpen}
        title={t('availability.onBreakTitle')}
        message={t('availability.onBreakBody')}
        confirmLabel={t('availability.break')}
        cancelLabel={t('profile.cancel')}
        onCancel={() => {
          setBreakOpen(false);
          setPendingMode(null);
        }}
        onConfirm={() => {
          setBreakOpen(false);
          setMode(pendingMode || 'break');
          setPendingMode(null);
        }}
      />
    </ScrollView>
  );
}

function Row({
  colors,
  label,
  value,
}: {
  colors: { textMuted: string; text: string };
  label: string;
  value: string;
}) {
  return (
    <View>
      <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

function MenuRow({
  colors,
  icon,
  label,
  onPress,
}: {
  colors: { primary: string; primarySoft: string; text: string; textMuted: string; border: string };
  icon: FaName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={[styles.menuRow, { borderBottomColor: colors.border }]}
      onPress={onPress}
    >
      <View style={[styles.menuIcon, { backgroundColor: colors.primarySoft }]}>
        <Icon name={icon} size="md" color={colors.primary} />
      </View>
      <Text style={[styles.menuLabel, { color: colors.text }]}>{label}</Text>
      <Text style={{ color: colors.textMuted, fontSize: 22, fontWeight: '300' }}>›</Text>
    </Pressable>
  );
}

function Chip({
  colors,
  label,
  active,
  onPress,
}: {
  colors: { primary: string; surface: string; border: string; text: string; textSecondary: string; background: string };
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active ? colors.primary : colors.background,
          borderColor: active ? colors.primary : colors.border,
        },
      ]}
    >
      <Text style={{ fontWeight: '700', color: active ? '#fff' : colors.textSecondary, fontSize: 13 }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.title, marginBottom: spacing.lg },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: spacing.md },
  name: { fontWeight: '800', fontSize: 18 },
  meta: { marginTop: 2, fontSize: 12 },
  block: { gap: 4 },
  section: { ...typography.subtitle, marginTop: spacing.xl, marginBottom: spacing.sm },
  menuCard: { paddingVertical: 4, paddingHorizontal: 4 },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: { flex: 1, fontWeight: '700', fontSize: 15 },
  settingLabel: { fontSize: 11, fontWeight: '700', paddingHorizontal: 12, paddingTop: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 12, paddingBottom: 12 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  label: { marginTop: 8, fontSize: 11, fontWeight: '700' },
  value: { fontWeight: '600' },
  msg: { marginTop: 10 },
  logout: {
    marginTop: 28,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  logoutText: { fontWeight: '800' },
});
