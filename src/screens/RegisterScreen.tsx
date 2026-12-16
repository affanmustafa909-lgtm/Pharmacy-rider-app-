import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Icon } from '../components/Icon';
import { PrimaryButton } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { useTheme } from '../context/ThemeContext';
import { loadRiderApplyStores, registerRider } from '../lib/api';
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
  const [storesLoading, setStoresLoading] = useState(true);
  const [storesError, setStoresError] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicle, setVehicle] = useState('Bike');
  const [storeId, setStoreId] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [idDoc, setIdDoc] = useState<DocAsset>(null);
  const [licenseDoc, setLicenseDoc] = useState<DocAsset>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const selectedStore = stores.find((store) => store.id === storeId) ?? null;

  const refreshStores = useCallback(async () => {
    setStoresLoading(true);
    setStoresError('');
    try {
      const rows = await loadRiderApplyStores();
      setStores(rows);
      setStoreId((prev) => {
        if (prev && rows.some((row) => row.id === prev)) return prev;
        return rows[0]?.id ?? '';
      });
      if (!rows.length) {
        setStoresError(
          'No pharmacies are available for registration right now. Ask an admin to activate a pharmacy, then try again.',
        );
      }
    } catch (err) {
      setStores([]);
      setStoreId('');
      setStoresError(
        err instanceof Error
          ? err.message
          : 'Could not load pharmacies. Check your connection and try again.',
      );
    } finally {
      setStoresLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStores();
  }, [refreshStores]);

  const onSubmit = async () => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      if (!name.trim()) throw new Error('Enter your full name');
      if (!email.trim()) throw new Error('Enter your email');
      if (!phone.trim()) throw new Error('Enter your phone number');
      if (password.length < 6) throw new Error('Password must be at least 6 characters');
      if (!idDoc || !licenseDoc) {
        throw new Error(t('register.uploadId'));
      }
      if (!storeId) {
        throw new Error(
          stores.length
            ? 'Select a preferred pharmacy'
            : 'No pharmacy is available to select. Try again later.',
        );
      }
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
      setMessage(
        result.message ||
          'Application submitted. An admin must approve your documents before you can sign in.',
      );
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
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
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
      <Text style={styles.hint}>
        Preference only — an admin assigns your working pharmacy after approval.
      </Text>

      {storesLoading ? (
        <View style={styles.storeState}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.storeStateText}>Loading pharmacies…</Text>
        </View>
      ) : storesError && !stores.length ? (
        <View style={styles.storeState}>
          <Text style={styles.error}>{storesError}</Text>
          <Pressable onPress={() => void refreshStores()} style={styles.retryBtn}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <Pressable
            style={[styles.dropdown, pickerOpen && styles.dropdownOpen]}
            onPress={() => setPickerOpen((open) => !open)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.dropdownValue}>
                {selectedStore
                  ? selectedStore.name
                  : 'Select preferred pharmacy'}
              </Text>
              {selectedStore?.address || selectedStore?.city ? (
                <Text style={styles.storeMeta}>
                  {[selectedStore.city, selectedStore.address].filter(Boolean).join(' · ')}
                </Text>
              ) : null}
            </View>
            <Icon
              name={pickerOpen ? 'chevron-up' : 'chevron-down'}
              size="md"
              color={colors.textMuted}
            />
          </Pressable>

          {pickerOpen ? (
            <View style={styles.dropdownList}>
              {stores.map((store) => {
                const selected = store.id === storeId;
                return (
                  <Pressable
                    key={store.id}
                    onPress={() => {
                      setStoreId(store.id);
                      setPickerOpen(false);
                    }}
                    style={[styles.store, selected && styles.storeOn]}
                  >
                    <Text style={styles.storeText}>{store.name}</Text>
                    {store.city || store.address ? (
                      <Text style={styles.storeMeta}>
                        {[store.city, store.address].filter(Boolean).join(' · ')}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </>
      )}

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
        disabled={storesLoading || (!stores.length && !message)}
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
    hint: { color: colors.textMuted, fontSize: 12, marginBottom: 8, lineHeight: 16 },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.md,
      paddingHorizontal: 12,
      paddingVertical: 12,
      color: colors.text,
    },
    dropdown: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.md,
      paddingHorizontal: 12,
      paddingVertical: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 8,
    },
    dropdownOpen: { borderColor: colors.primary },
    dropdownValue: { fontWeight: '700', color: colors.text },
    dropdownList: { marginBottom: 8 },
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
    storeState: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.md,
      padding: 14,
      backgroundColor: colors.surface,
      marginBottom: 8,
      gap: 8,
      alignItems: 'flex-start',
    },
    storeStateText: { color: colors.textSecondary, fontWeight: '600' },
    retryBtn: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: radii.md,
      backgroundColor: colors.primarySoft,
    },
    retryText: { color: colors.primary, fontWeight: '700' },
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
