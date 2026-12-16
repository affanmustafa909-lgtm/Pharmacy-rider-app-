import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Camera, useCameraDevice, useCodeScanner } from 'react-native-vision-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from './ui';
import type { AppColors } from '../theme';

type Props = {
  visible: boolean;
  colors: AppColors;
  busy?: boolean;
  onClose: () => void;
  onScanned: (value: string) => void;
};

/**
 * Full-screen camera barcode/QR scanner for pharmacy pickup verification.
 * Formats match backend verify-pickup: EAN/UPC product barcodes + QR order codes.
 */
export function PickupBarcodeScanner({ visible, colors, busy, onClose, onScanned }: Props) {
  const insets = useSafeAreaInsets();
  const device = useCameraDevice('back');
  const [permission, setPermission] = useState<'loading' | 'granted' | 'denied'>('loading');
  const [cameraError, setCameraError] = useState('');
  const lastCodeRef = useRef('');
  const lastAtRef = useRef(0);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!visible) {
      submittingRef.current = false;
      lastCodeRef.current = '';
      setCameraError('');
      return;
    }
    const status = Camera.getCameraPermissionStatus();
    if (status === 'granted') {
      setPermission('granted');
      return;
    }
    void Camera.requestCameraPermission().then((next) => {
      setPermission(next === 'granted' ? 'granted' : 'denied');
    });
  }, [visible]);

  const emitCode = useCallback(
    (raw: string) => {
      const value = raw.trim();
      if (!value || busy || submittingRef.current) return;
      const now = Date.now();
      if (value === lastCodeRef.current && now - lastAtRef.current < 3500) return;
      lastCodeRef.current = value;
      lastAtRef.current = now;
      submittingRef.current = true;
      onScanned(value);
    },
    [busy, onScanned],
  );

  useEffect(() => {
    if (!busy) submittingRef.current = false;
  }, [busy]);

  const codeScanner = useCodeScanner({
    codeTypes: ['ean-13', 'ean-8', 'upc-a', 'upc-e', 'qr', 'code-128', 'code-39'],
    onCodeScanned: (codes) => {
      const value = codes[0]?.value;
      if (!value) return;
      emitCode(value);
    },
  });

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: '#0B1220', paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.title}>Scan pickup barcode</Text>
          <Pressable onPress={onClose} hitSlop={12} disabled={busy}>
            <Text style={[styles.close, { color: colors.primary }]}>Close</Text>
          </Pressable>
        </View>
        <Text style={styles.hint}>
          Point at the order QR or medicine barcode on the bag. Manual entry stays available after
          closing.
        </Text>

        {permission === 'loading' ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : permission === 'denied' ? (
          <View style={styles.center}>
            <Text style={styles.message}>
              Camera permission is required to scan barcodes. You can still enter the code manually.
            </Text>
            <PrimaryButton label="Open Settings" onPress={() => void Linking.openSettings()} />
            <PrimaryButton
              label="Use manual entry"
              onPress={onClose}
              style={{ backgroundColor: '#374151' }}
            />
          </View>
        ) : !device ? (
          <View style={styles.center}>
            <Text style={styles.message}>
              Camera is unavailable on this device. Use manual barcode entry instead.
            </Text>
            <PrimaryButton label="Use manual entry" onPress={onClose} />
          </View>
        ) : (
          <View style={styles.previewWrap}>
            <Camera
              style={StyleSheet.absoluteFill}
              device={device}
              isActive={visible && !busy}
              codeScanner={codeScanner}
              onError={(err) => setCameraError(err.message || 'Camera preview error')}
            />
            <View style={styles.frame} pointerEvents="none" />
            {busy ? (
              <View style={styles.busyOverlay}>
                <ActivityIndicator color="#fff" />
                <Text style={styles.busyText}>Verifying with server…</Text>
              </View>
            ) : null}
          </View>
        )}

        {cameraError ? <Text style={styles.error}>{cameraError}</Text> : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 16, gap: 12 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { color: '#fff', fontSize: 18, fontWeight: '700' },
  close: { fontSize: 16, fontWeight: '600' },
  hint: { color: 'rgba(255,255,255,0.72)', fontSize: 13, lineHeight: 18 },
  previewWrap: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#111827',
    marginBottom: 16,
  },
  frame: {
    position: 'absolute',
    left: '12%',
    right: '12%',
    top: '28%',
    bottom: '28%',
    borderWidth: 2,
    borderColor: 'rgba(20,184,166,0.9)',
    borderRadius: 12,
  },
  busyOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  busyText: { color: '#fff', fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 12 },
  message: { color: 'rgba(255,255,255,0.85)', textAlign: 'center', lineHeight: 20 },
  error: { color: '#FCA5A5', marginBottom: 12, textAlign: 'center' },
});
