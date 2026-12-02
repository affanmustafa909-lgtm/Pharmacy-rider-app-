import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { Avatar, Card, PrimaryButton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useOnline } from '../context/OnlineContext';
import { postRiderLocation } from '../lib/api';
import { ensureLocationPermission, getCurrentPosition } from '../lib/location';
import { colors, spacing, typography } from '../theme';

export function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { rider, user, refreshProfile, signOut } = useAuth();
  const { online, setOnline } = useOnline();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void refreshProfile().catch(() => undefined);
  }, [refreshProfile]);

  const pingGps = async () => {
    setBusy(true);
    setMsg('');
    try {
      const ok = await ensureLocationPermission();
      if (!ok) throw new Error('Location permission denied');
      const pos = await getCurrentPosition();
      const result = await postRiderLocation(pos.latitude, pos.longitude);
      setMsg(`Location updated at ${new Date(result.recordedAt).toLocaleTimeString()}`);
      if (!online) setOnline(true);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'GPS update failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <Text style={styles.title}>Profile</Text>
      <Card style={styles.hero}>
        <Avatar name={rider?.name || 'Rider'} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{rider?.name || 'Rider'}</Text>
          <Text style={styles.meta}>{user?.email || rider?.phone || ''}</Text>
          <Text style={styles.meta}>Role: RIDER</Text>
        </View>
      </Card>

      <Card style={styles.block}>
        <Text style={styles.label}>Phone</Text>
        <Text style={styles.value}>{rider?.phone || '—'}</Text>
        <Text style={styles.label}>Vehicle</Text>
        <Text style={styles.value}>{rider?.vehicle || '—'}</Text>
        <Text style={styles.label}>Pharmacy</Text>
        <Text style={styles.value}>{rider?.storeName || '—'}</Text>
        <Text style={styles.label}>Store address</Text>
        <Text style={styles.value}>{rider?.storeAddress || '—'}</Text>
      </Card>

      <PrimaryButton
        label={busy ? 'Sending…' : 'Send GPS ping now'}
        loading={busy}
        onPress={() => void pingGps()}
        style={{ marginTop: spacing.lg }}
      />
      {msg ? <Text style={styles.msg}>{msg}</Text> : null}

      <Pressable style={styles.logout} onPress={() => void signOut()}>
        <Icon name="sign-out-alt" size="md" color={colors.danger} />
        <Text style={styles.logoutText}>Log out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.xl },
  title: { ...typography.title, marginBottom: spacing.lg },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: spacing.md },
  name: { fontWeight: '800', fontSize: 18, color: colors.text },
  meta: { color: colors.textSecondary, marginTop: 2, fontSize: 12 },
  block: { gap: 4 },
  label: { marginTop: 8, color: colors.textMuted, fontSize: 11, fontWeight: '700' },
  value: { color: colors.text, fontWeight: '600' },
  msg: { marginTop: 10, color: colors.textSecondary },
  logout: {
    marginTop: 28,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { color: colors.danger, fontWeight: '800' },
});
