import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { Field, PrimaryButton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, typography } from '../theme';
import type { AuthStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'SignIn'>;

export function SignInScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { signIn, error: authError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      await signIn(email.trim(), password, rememberMe);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.hero}>
        <View style={styles.scooter}>
          <Icon name="motorcycle" size="hero" color={colors.primary} />
        </View>
        <Text style={styles.logo}>Hera Pharmacy</Text>
      </View>

      <Text style={styles.welcome}>Welcome Rider</Text>
      <Text style={styles.sub}>Sign in to continue delivering orders.</Text>

      <Field
        icon={<Icon name="user" size="md" color={colors.textMuted} />}
        placeholder="Email / Phone"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <Field
        icon={<Icon name="lock" size="md" color={colors.textMuted} />}
        placeholder="Password"
        secureTextEntry={!showPassword}
        value={password}
        onChangeText={setPassword}
        right={
          <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
            <Icon
              name={showPassword ? 'eye-slash' : 'eye'}
              size="md"
              color={colors.textMuted}
            />
          </Pressable>
        }
      />

      <View style={styles.row}>
        <Pressable style={styles.remember} onPress={() => setRememberMe((v) => !v)}>
          <View style={[styles.checkbox, rememberMe && styles.checkboxOn]}>
            {rememberMe ? <Icon name="check" size="sm" color="#fff" /> : null}
          </View>
          <Text style={styles.rememberText}>Remember me</Text>
        </Pressable>
        <Text style={styles.forgot}>Contact admin for password help</Text>
      </View>

      {error || authError ? <Text style={styles.error}>{error || authError}</Text> : null}

      <PrimaryButton
        label="Sign In"
        loading={loading}
        disabled={!email || !password}
        onPress={() => void onSubmit()}
      />

      <Pressable onPress={() => navigation.navigate('Register')} style={styles.join}>
        <Text style={styles.joinText}>
          New rider? <Text style={styles.joinLink}>Join as Rider</Text>
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.xl },
  hero: { alignItems: 'center', marginBottom: spacing.xl },
  scooter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  logo: { ...typography.title, color: colors.primary, fontSize: 20 },
  welcome: { ...typography.hero, fontSize: 26 },
  sub: { ...typography.subtitle, marginTop: 6, marginBottom: spacing.xl },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
    gap: 8,
  },
  remember: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  rememberText: { color: colors.textSecondary, fontSize: 13 },
  forgot: { color: colors.textMuted, fontSize: 11, flexShrink: 1, textAlign: 'right' },
  error: { color: colors.danger, marginBottom: spacing.md, fontWeight: '600' },
  join: { marginTop: spacing.xl, alignItems: 'center' },
  joinText: { color: colors.textSecondary },
  joinLink: { color: colors.primary, fontWeight: '700' },
});
