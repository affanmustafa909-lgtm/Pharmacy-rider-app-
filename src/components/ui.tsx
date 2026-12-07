import React from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '../context/ThemeContext';
import { radii, shadows, spacing, typography } from '../theme';

/** Branded confirm/cancel dialog used for destructive or important actions. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive,
  busy,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.dialogBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={busy ? undefined : onCancel} />
        <View style={[styles.dialogCard, shadows.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.dialogTitle, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.dialogMessage, { color: colors.textSecondary }]}>{message}</Text>
          <View style={styles.dialogActions}>
            <Pressable
              style={[
                styles.dialogBtn,
                {
                  backgroundColor: colors.background,
                  borderWidth: 1,
                  borderColor: colors.border,
                },
              ]}
              disabled={busy}
              onPress={onCancel}
            >
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>{cancelLabel}</Text>
            </Pressable>
            <Pressable
              style={[
                styles.dialogBtn,
                { backgroundColor: destructive ? colors.danger : colors.primary },
                busy && { opacity: 0.65 },
              ]}
              disabled={busy}
              onPress={onConfirm}
            >
              {busy ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.dialogConfirmText}>{confirmLabel}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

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
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.primaryBtn,
        { backgroundColor: colors.primary },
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
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.field,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      {icon ? <View style={styles.fieldIcon}>{icon}</View> : null}
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={[styles.fieldInput, { color: colors.text }]}
        {...props}
      />
      {right}
    </View>
  );
}

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, shadows.card, { backgroundColor: colors.surface }, style]}>
      {children}
    </View>
  );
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
  mode,
  onModePress,
  labels,
}: {
  online: boolean;
  onChange: (value: boolean) => void;
  mode?: 'online' | 'offline' | 'break';
  onModePress?: (mode: 'online' | 'offline' | 'break') => void;
  labels?: { online: string; offline: string; break: string };
}) {
  const { colors } = useTheme();
  const current = mode || (online ? 'online' : 'offline');
  const title =
    current === 'break'
      ? labels?.break || 'On break'
      : current === 'online'
        ? labels?.online || 'You are Online'
        : labels?.offline || 'You are Offline';
  const subtitle =
    current === 'break'
      ? 'On break · auto-assignments skipped'
      : current === 'online'
        ? 'Available for assignments · live GPS runs during active deliveries'
        : 'Offline · auto-assignments paused';

  return (
    <Card
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.primarySoft,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontWeight: '800', color: colors.text, fontSize: 15 }}>{title}</Text>
        <Text style={{ marginTop: 2, color: colors.textSecondary, fontSize: 12 }}>{subtitle}</Text>
        {onModePress ? (
          <View style={styles.modeRow}>
            {(['online', 'break', 'offline'] as const).map((item) => {
              const active = current === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => onModePress(item)}
                  style={[
                    styles.modeChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: active ? '#fff' : colors.textSecondary,
                    }}
                  >
                    {item === 'online'
                      ? labels?.online || 'Online'
                      : item === 'break'
                        ? labels?.break || 'Break'
                        : labels?.offline || 'Offline'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
      {!onModePress ? (
        <Switch
          value={online}
          onValueChange={onChange}
          trackColor={{ false: '#D1D5DB', true: colors.primaryBright }}
          thumbColor="#fff"
        />
      ) : null}
    </Card>
  );
}

export function Avatar({
  name,
  uri,
  size = 44,
}: {
  name: string;
  uri?: string;
  size?: number;
}) {
  const { colors } = useTheme();
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.primarySoft,
        }}
      />
    );
  }
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.primarySoft,
        },
      ]}
    >
      <Text style={{ color: colors.primary, fontWeight: '800' }}>{initials || 'R'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  primaryBtn: {
    borderRadius: radii.md,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    minHeight: 52,
  },
  fieldIcon: { marginRight: 10, alignItems: 'center', justifyContent: 'center' },
  fieldInput: { flex: 1, fontSize: 15, paddingVertical: 12 },
  card: {
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  badge: {
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  modeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radii.xl,
    padding: spacing.xl,
  },
  dialogTitle: { fontSize: 18, fontWeight: '800' },
  dialogMessage: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
  },
  dialogActions: { flexDirection: 'row', gap: 10, marginTop: spacing.xl },
  dialogBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  dialogConfirmText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
