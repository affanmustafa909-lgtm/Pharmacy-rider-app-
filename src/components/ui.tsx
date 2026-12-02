import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { colors, radii, shadows, spacing, typography } from '../theme';

export function PrimaryButton({
  label,
  onPress,
  disabled,
  loading,
  style,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.primaryBtn,
        (disabled || loading) && { opacity: 0.6 },
        pressed && { transform: [{ scale: 0.98 }] },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={typography.button}>{label}</Text>
      )}
    </Pressable>
  );
}

export function Field({
  icon,
  right,
  ...props
}: TextInputProps & { icon?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={styles.field}>
      {icon ? <View style={styles.fieldIcon}>{icon}</View> : null}
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={styles.fieldInput}
        {...props}
      />
      {right}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, shadows.card, style]}>{children}</View>;
}

export function StatusBadge({ label, color, background }: { label: string; color: string; background: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

export function OnlineToggle({
  online,
  onChange,
}: {
  online: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <Card style={styles.onlineCard}>
      <View>
        <Text style={styles.onlineTitle}>{online ? 'You are Online' : 'You are Offline'}</Text>
        <Text style={styles.onlineSub}>
          {online ? 'GPS updates are active for customer tracking' : 'GPS updates paused'}
        </Text>
      </View>
      <Switch
        value={online}
        onValueChange={onChange}
        trackColor={{ false: '#D1D5DB', true: colors.primaryBright }}
        thumbColor="#fff"
      />
    </Card>
  );
}

export function Avatar({ name }: { name: string }) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <View style={styles.avatar}>
      <Text style={styles.avatarText}>{initials || 'R'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    minHeight: 52,
  },
  fieldIcon: { marginRight: 10, alignItems: 'center', justifyContent: 'center' },
  fieldInput: { flex: 1, color: colors.text, fontSize: 15, paddingVertical: 12 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  badge: {
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  onlineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: '#C6EDE3',
  },
  onlineTitle: { fontWeight: '800', color: colors.text, fontSize: 15 },
  onlineSub: { marginTop: 2, color: colors.textSecondary, fontSize: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.primary, fontWeight: '800' },
});
