import React, { useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card, PrimaryButton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { useTheme } from '../context/ThemeContext';
import { sendRiderSupport } from '../lib/api';
import { radii, spacing, typography } from '../theme';

export function SupportScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { rider } = useAuth();
  const { t } = useI18n();
  const { colors } = useTheme();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const storePhone = rider?.storePhone || '';

  const submit = async () => {
    setBusy(true);
    setError('');
    setOk('');
    try {
      const result = await sendRiderSupport({ subject, message });
      setOk(result.message || t('support.sent'));
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + 8,
        paddingBottom: 40,
        paddingHorizontal: spacing.xl,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>←</Text>
        </Pressable>
        <Text style={[typography.title, { color: colors.text, flex: 1, textAlign: 'center' }]}>
          {t('support.title')}
        </Text>
        <View style={{ width: 20 }} />
      </View>
      <Text style={{ color: colors.textSecondary, marginBottom: 16, lineHeight: 20 }}>
        {t('support.subtitle')}
      </Text>

      {storePhone ? (
        <PrimaryButton
          label={t('profile.callPharmacy')}
          onPress={() => void Linking.openURL(`tel:${storePhone.replace(/\s+/g, '')}`)}
          style={{ marginBottom: 12 }}
        />
      ) : null}

      <Card style={{ backgroundColor: colors.surface, gap: 8 }}>
        <Text style={{ color: colors.textMuted, fontWeight: '700', fontSize: 12 }}>
          {t('support.subject')}
        </Text>
        <TextInput
          value={subject}
          onChangeText={setSubject}
          placeholder="Assignment / COD / app issue"
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
          ]}
        />
        <Text style={{ color: colors.textMuted, fontWeight: '700', fontSize: 12, marginTop: 8 }}>
          {t('support.message')}
        </Text>
        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder="Describe what you need help with"
          placeholderTextColor={colors.textMuted}
          multiline
          style={[
            styles.input,
            styles.area,
            { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
          ]}
        />
        {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        {ok ? <Text style={{ color: colors.primary, fontWeight: '700' }}>{ok}</Text> : null}
        <PrimaryButton
          label={t('support.send')}
          loading={busy}
          disabled={subject.trim().length < 3 || message.trim().length < 5}
          onPress={() => void submit()}
          style={{ marginTop: 8 }}
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  input: {
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
  },
  area: { minHeight: 120, textAlignVertical: 'top' },
});
