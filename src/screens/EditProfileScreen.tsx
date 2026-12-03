import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Card, Field, PrimaryButton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { useTheme } from '../context/ThemeContext';
import {
  changeRiderPassword,
  resolveMediaUrl,
  updateRiderProfile,
  uploadRiderDocuments,
  uploadRiderPhoto,
} from '../lib/api';
import type { AppStackParamList } from '../navigation/types';
import type { AppColors } from '../theme';
import { spacing, typography } from '../theme';

export function EditProfileScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { rider, refreshProfile } = useAuth();
  const { t } = useI18n();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [name, setName] = useState(rider?.name || '');
  const [email, setEmail] = useState(rider?.email || '');
  const [address, setAddress] = useState(rider?.address || '');
  const [vehicle, setVehicle] = useState(rider?.vehicle || '');
  const [vehicleRegistration, setVehicleRegistration] = useState(rider?.vehicleRegistration || '');
  const [emergencyContact, setEmergencyContact] = useState(rider?.emergencyContact || '');
  const [emergencyPhone, setEmergencyPhone] = useState(rider?.emergencyPhone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const photo = useMemo(() => resolveMediaUrl(rider?.profilePhoto), [rider?.profilePhoto]);

  const saveProfile = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (name.trim().length < 2) throw new Error(t('edit.fullName'));
      await updateRiderProfile({
        name: name.trim(),
        email: email.trim() || undefined,
        address: address.trim(),
        vehicle: vehicle.trim(),
        vehicleRegistration: vehicleRegistration.trim(),
        emergencyContact: emergencyContact.trim(),
        emergencyPhone: emergencyPhone.trim(),
      });
      await refreshProfile();
      setMessage(t('edit.updated'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  const savePassword = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (newPassword.length < 8) throw new Error(t('edit.newPassword'));
      const result = await changeRiderPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setMessage(result.message || t('edit.updated'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  const pickPhoto = async () => {
    const result = await launchImageLibrary({ mediaType: 'photo', quality: 0.8, selectionLimit: 1 });
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    setBusy(true);
    setError('');
    try {
      await uploadRiderPhoto(asset.uri, asset.fileName || 'photo.jpg', asset.type || 'image/jpeg');
      await refreshProfile();
      setMessage(t('edit.updated'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  const pickDocument = async (kind: 'idDocument' | 'licenseDocument' | 'vehicleDocument') => {
    const result = await launchImageLibrary({ mediaType: 'photo', quality: 0.8, selectionLimit: 1 });
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    setBusy(true);
    setError('');
    try {
      const file = {
        uri: asset.uri,
        name: asset.fileName || `${kind}.jpg`,
        type: asset.type || 'image/jpeg',
      };
      const payload = await uploadRiderDocuments({ [kind]: file });
      await refreshProfile();
      setMessage(payload.message || t('edit.updated'));
      Alert.alert(t('edit.documents'), payload.message || t('edit.updated'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 40, paddingHorizontal: spacing.xl }}
    >
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.back}>{t('common.back')}</Text>
        </Pressable>
        <Text style={styles.title}>{t('edit.title')}</Text>
        <View style={{ width: 48 }} />
      </View>

      <Card style={[styles.hero, { backgroundColor: colors.surface }]}>
        <Avatar name={name || 'Rider'} uri={photo || undefined} size={64} />
        <PrimaryButton label={t('edit.changePhoto')} onPress={() => void pickPhoto()} loading={busy} />
      </Card>

      <Text style={styles.section}>{t('edit.allowed')}</Text>
      <Field placeholder={t('edit.fullName')} value={name} onChangeText={setName} />
      <Field
        placeholder={t('edit.email')}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <Field placeholder={t('edit.address')} value={address} onChangeText={setAddress} />
      <Field placeholder={t('edit.vehicle')} value={vehicle} onChangeText={setVehicle} />
      <Field
        placeholder={t('edit.vehicleReg')}
        value={vehicleRegistration}
        onChangeText={setVehicleRegistration}
      />
      <Field
        placeholder={t('edit.emergencyName')}
        value={emergencyContact}
        onChangeText={setEmergencyContact}
      />
      <Field
        placeholder={t('edit.emergencyPhone')}
        keyboardType="phone-pad"
        value={emergencyPhone}
        onChangeText={setEmergencyPhone}
      />
      <Text style={styles.hint}>{t('edit.phoneHint')}</Text>
      <PrimaryButton
        label={busy ? t('edit.saving') : t('edit.save')}
        loading={busy}
        onPress={() => void saveProfile()}
      />

      <Text style={styles.section}>{t('edit.password')}</Text>
      <Field
        placeholder={t('edit.currentPassword')}
        secureTextEntry
        value={currentPassword}
        onChangeText={setCurrentPassword}
      />
      <Field
        placeholder={t('edit.newPassword')}
        secureTextEntry
        value={newPassword}
        onChangeText={setNewPassword}
      />
      <PrimaryButton label={t('edit.updatePassword')} loading={busy} onPress={() => void savePassword()} />

      <Text style={styles.section}>{t('edit.documents')}</Text>
      <Text style={styles.hint}>
        Status: {rider?.documents?.status?.replace(/_/g, ' ') || '—'} · ID{' '}
        {rider?.documents?.id ? 'on file' : 'missing'} · License{' '}
        {rider?.documents?.license ? 'on file' : 'missing'} · Vehicle{' '}
        {rider?.documents?.vehicle ? 'on file' : 'missing'}
      </Text>
      <PrimaryButton
        label={t('edit.uploadId')}
        loading={busy}
        onPress={() => void pickDocument('idDocument')}
      />
      <PrimaryButton
        label={t('edit.uploadLicense')}
        loading={busy}
        onPress={() => void pickDocument('licenseDocument')}
        style={{ marginTop: 8 }}
      />
      <PrimaryButton
        label={t('edit.uploadVehicle')}
        loading={busy}
        onPress={() => void pickDocument('vehicleDocument')}
        style={{ marginTop: 8 }}
      />

      {message ? <Text style={styles.ok}>{message}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

function createStyles(colors: AppColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    back: { color: colors.primary, fontWeight: '800', width: 48 },
    title: { ...typography.title, fontSize: 18, color: colors.text },
    hero: { alignItems: 'center', gap: 12, marginBottom: 12 },
    section: { ...typography.subtitle, marginTop: 18, marginBottom: 8, color: colors.text },
    hint: { color: colors.textSecondary, fontSize: 12, marginBottom: 10, lineHeight: 17 },
    ok: { marginTop: 12, color: colors.primary, fontWeight: '700' },
    error: { marginTop: 12, color: colors.danger, fontWeight: '700' },
  });
}
