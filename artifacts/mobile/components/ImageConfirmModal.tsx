import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';

interface Props {
  visible: boolean;
  imageUri: string | null;
  label?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onRetake?: () => void;
  onCancel: () => void;
}

export function ImageConfirmModal({ visible, imageUri, label, confirmLabel, onConfirm, onRetake, onCancel }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  if (!imageUri) return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancel} statusBarTranslucent>
      <View style={[styles.root, { backgroundColor: '#000' }]}>
        <View style={[styles.header, { paddingTop: Platform.OS === 'ios' ? insets.top : 20 }]}>
          <Pressable onPress={onCancel} style={styles.headerBtn} hitSlop={10}>
            <Feather name="x" size={24} color="#fff" />
          </Pressable>
          <Text style={styles.headerTitle}>{label || 'تأكيد الصورة'}</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.imageContainer}>
          <Image source={{ uri: imageUri }} style={styles.image} contentFit="contain" />
        </View>

        <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          {onRetake && (
            <Pressable
              onPress={onRetake}
              style={({ pressed }) => [styles.retakeBtn, { opacity: pressed ? 0.7 : 1 }]}
            >
              <Feather name="refresh-ccw" size={18} color="#fff" />
              <Text style={styles.retakeText}>اختر صورة أخرى</Text>
            </Pressable>
          )}
          <Pressable
            onPress={onConfirm}
            style={({ pressed }) => [styles.confirmBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
          >
            <Feather name="check" size={22} color="#fff" />
            <Text style={styles.confirmText}>{confirmLabel || 'استخدم هذه الصورة'}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#fff', fontSize: 17, fontFamily: 'Cairo_700Bold' },
  imageContainer: { flex: 1 },
  image: { width: '100%', height: '100%' },
  actions: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
  },
  retakeBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    borderRadius: 14,
    paddingVertical: 13,
  },
  retakeText: { color: '#fff', fontSize: 15, fontFamily: 'Cairo_600SemiBold' },
  confirmBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 16,
    paddingVertical: 16,
  },
  confirmText: { color: '#fff', fontSize: 17, fontFamily: 'Cairo_700Bold' },
});
