import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Icon } from '../components/Icon';
import { PrimaryButton } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { useTheme } from '../context/ThemeContext';
import { loadRiderStores, registerRider } from '../lib/api';
import type { PharmacyOption } from '../types';
import type { AppColors } from '../theme';
import { radii, spacing } from '../theme';
import type { AuthStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;
type DocAsset = { uri: string; name: string; type: string } | null;

async function pickDoc(label: string): Promise<DocAsset> {
  const result = await launchImageLibrary({
    mediaType: 'photo',
    selectionLimit: 1,
    quality: 0.8,
    includeBase64: false,
  });
  if (result.didCancel) return null;
  if (result.errorCode) {
    throw new Error(result.errorMessage || `Could not open gallery for ${label}`);
  }
  const asset = result.assets?.[0];
  if (!asset?.uri) throw new Error(`Could not read ${label} image`);
  return {
    uri: asset.uri,
    name: asset.fileName || `${label}.jpg`,
    type: asset.type || 'image/jpeg',
  };
}

export function RegisterScreen({ navigation }: Props) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [stores, setStores] = useState<PharmacyOption[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicle, setVehicle] = useState('Bike');
  const [storeId, setStoreId] = useState('');
  const [idDoc, setIdDoc] = useState<DocAsset>(null);
  const [licenseDoc, setLicenseDoc] = useState<DocAsset>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    void loadRiderStores()
      .then((rows) => {
        setStores(rows);
        if (rows[0]) setStoreId(rows[0].id);
      })
      .catch((err) => setError(err instanceof Error ? err.message : t('common.error')));
  }, [t]);

  const onSubmit = async () => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      if (!idDoc || !licenseDoc) {
        throw new Error(t('register.uploadId'));
      }
      if (!storeId) throw new Error(t('register.pharmacy'));
      const result = await registerRider({
        name,
        email,
        password,
        phone,
        vehicle,
        preferredStoreId: storeId,
        idDocument: idDoc,
        licenseDocument: licenseDoc,
      });
      setMessage(result.message || t('register.submit'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    [t('register.fullName'), name, setName, false],
    [t('register.email'), email, setEmail, false],
    [t('register.password'), password, setPassword, true],
    [t('register.phone'), phone, setPhone, false],
    [t('register.vehicle'), vehicle, setVehicle, false],
  ] as const;

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.title}>{t('register.title')}</Text>
      <Text style={styles.sub}>{t('register.sub')}</Text>

      {fields.map(([label, value, setter, secure]) => (
        <View key={label} style={{ marginBottom: 10 }}>
          <Text style={styles.label}>{label}</Text>
          <TextInput
            style={styles.input}
            secureTextEntry={secure}
            autoCapitalize="none"
            placeholderTextColor={colors.textMuted}
            value={value}
            onChangeText={setter}
          />
        </View>
      ))}

      <Text style={styles.label}>{t('register.pharmacy')}</Text>
      {stores.map((store) => (
        <Pressable
          key={store.id}
          onPress={() => setStoreId(store.id)}
          style={[styles.store, storeId === store.id && styles.storeOn]}
        >
          <Text style={styles.storeText}>{store.name}</Text>
          {store.address ? <Text style={styles.storeMeta}>{store.address}</Text> : null}
        </Pressable>
      ))}

      <Pressable
        style={styles.docBtn}
        onPress={() =>
          void pickDoc('id')
            .then((doc) => doc && setIdDoc(doc))
            .catch((err) => setError(err instanceof Error ? err.message : t('common.error')))
        }
      >
        <View style={styles.docRow}>
          <Icon
            name={idDoc ? 'check-circle' : 'id-card'}
            size="md"
            color={idDoc ? colors.primary : colors.textMuted}
          />
          <Text style={styles.docText}>
            {idDoc ? `ID: ${idDoc.name}` : t('register.uploadId')}
          </Text>
        </View>
      </Pressable>
      <Pressable
        style={styles.docBtn}
        onPress={() =>
          void pickDoc('license')
            .then((doc) => doc && setLicenseDoc(doc))
            .catch((err) => setError(err instanceof Error ? err.message : t('common.error')))
        }
      >
        <View style={styles.docRow}>
          <Icon
            name={licenseDoc ? 'check-circle' : 'file-image'}
            size="md"
            color={licenseDoc ? colors.primary : colors.textMuted}
          />
          <Text style={styles.docText}>
            {licenseDoc ? `License: ${licenseDoc.name}` : t('register.uploadLicense')}
          </Text>
        </View>
      </Pressable>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {message ? <Text style={styles.ok}>{message}</Text> : null}

      <PrimaryButton
        label={loading ? t('register.submitting') : t('register.submit')}
        loading={loading}
        onPress={() => void onSubmit()}
        style={{ marginTop: 12 }}
      />
      <Pressable onPress={() => navigation.goBack()} style={{ marginTop: 14 }}>
        <Text style={styles.link}>{t('register.backSignIn')}</Text>
      </Pressable>
    </ScrollView>
  );
}

function createStyles(colors: AppColors) {
  return StyleSheet.create({
    screen: { padding: spacing.xl, backgroundColor: colors.background, flexGrow: 1 },
    title: { fontSize: 24, fontWeight: '800', color: colors.text },
    sub: { color: colors.textSecondary, marginVertical: 10, lineHeight: 20 },
    label: { fontWeight: '700', color: colors.textSecondary, marginBottom: 4, fontSize: 12 },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.md,
      paddingHorizontal: 12,
      paddingVertical: 12,
      color: colors.text,
    },
    store: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.md,
      padding: 12,
      marginBottom: 8,
    },
    storeOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    storeText: { fontWeight: '700', color: colors.text },
    storeMeta: { color: colors.textMuted, marginTop: 2, fontSize: 12 },
    docBtn: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.md,
      padding: 12,
      backgroundColor: colors.surface,
      marginTop: 8,
    },
    docRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    docText: { color: colors.text, fontWeight: '600', flex: 1 },
    error: { color: colors.danger, marginTop: 8, fontWeight: '600' },
    ok: { color: colors.primary, marginTop: 8, fontWeight: '600' },
    link: { color: colors.primary, textAlign: 'center', fontWeight: '700' },
  });
}
