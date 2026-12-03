import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { Field, PrimaryButton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography } from '../theme';
import type { AuthStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'SignIn'>;

export function SignInScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { signIn, error: authError } = useAuth();
  const { t } = useI18n();
  const { colors } = useTheme();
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
      setError(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 16,
        },
      ]}
    >
      <View style={styles.hero}>
        <View style={[styles.scooter, { backgroundColor: colors.primarySoft }]}>
          <Icon name="motorcycle" size="hero" color={colors.primary} />
        </View>
        <Text style={[styles.logo, { color: colors.primary }]}>{t('signin.brand')}</Text>
      </View>

      <Text style={[styles.welcome, { color: colors.text }]}>{t('signin.welcome')}</Text>
      <Text style={[styles.sub, { color: colors.textSecondary }]}>{t('signin.sub')}</Text>

      <Field
        icon={<Icon name="user" size="md" color={colors.textMuted} />}
        placeholder={t('signin.email')}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <Field
        icon={<Icon name="lock" size="md" color={colors.textMuted} />}
        placeholder={t('signin.password')}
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
          <View
            style={[
              styles.checkbox,
              { borderColor: colors.border },
              rememberMe && { backgroundColor: colors.primary, borderColor: colors.primary },
            ]}
          >
            {rememberMe ? <Icon name="check" size="sm" color="#fff" /> : null}
          </View>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{t('signin.remember')}</Text>
        </Pressable>
        <Text style={{ color: colors.textMuted, fontSize: 11, flexShrink: 1, textAlign: 'right' }}>
          {t('signin.forgot')}
        </Text>
      </View>

      {error || authError ? (
        <Text style={{ color: colors.danger, marginBottom: spacing.md, fontWeight: '600' }}>
          {error || authError}
        </Text>
      ) : null}

      <PrimaryButton
        label={t('signin.button')}
        loading={loading}
        disabled={!email || !password}
        onPress={() => void onSubmit()}
      />

      <Pressable onPress={() => navigation.navigate('Register')} style={styles.join}>
        <Text style={{ color: colors.textSecondary }}>
          {t('signin.join')}? <Text style={{ color: colors.primary, fontWeight: '700' }}>{t('signin.join')}</Text>
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: spacing.xl },
  hero: { alignItems: 'center', marginBottom: spacing.xl },
  scooter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  logo: { ...typography.title, fontSize: 20 },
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  join: { marginTop: spacing.xl, alignItems: 'center' },
});
