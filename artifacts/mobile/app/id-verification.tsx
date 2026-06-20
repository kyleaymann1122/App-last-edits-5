import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';
import { assetToPersistableUri } from '@/utils/media';

export default function IdVerificationScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, workers, submitIdVerification } = useApp();
  const { t, isRTL } = useLanguage();

  const [frontUri, setFrontUri] = useState('');
  const [backUri, setBackUri] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const myWorker = user ? workers.find(w => w.userId === user.id) : null;

  async function pickImage(side: 'front' | 'back') {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.5,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const uri = assetToPersistableUri(result.assets[0]);
      if (side === 'front') setFrontUri(uri);
      else setBackUri(uri);
    }
  }

  async function handleSubmit() {
    if (!frontUri || !backUri || !myWorker) return;
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 1200));
    // Pass photo URIs so admin can review them
    await submitIdVerification(myWorker.id, frontUri, backUri);
    setSubmitting(false);
    setDone(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  if (myWorker?.idSubmitted || done) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.primary }]}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Feather name={isRTL ? 'chevron-right' : 'chevron-left'} size={24} color="#fff" />
          </Pressable>
          <Text style={styles.headerTitle}>{t.idVerification}</Text>
          <View style={styles.backBtn} />
        </View>
        <View style={styles.centerWrap}>
          {myWorker?.idVerified ? (
            <>
              <View style={[styles.doneIcon, { backgroundColor: '#D1FAE5' }]}>
                <Feather name="shield" size={48} color="#22C55E" />
              </View>
              <Text style={[styles.doneTitle, { color: colors.foreground }]}>✅ تم التحقق من هويتك</Text>
              <Text style={[styles.doneSub, { color: colors.mutedForeground }]}>
                حسابك موثق بالهوية الرسمية. تظهر شارة "هوية موثقة" في ملفك الشخصي.
              </Text>
            </>
          ) : (
            <>
              <View style={[styles.doneIcon, { backgroundColor: '#FEF3C7' }]}>
                <Feather name="clock" size={48} color="#F59E0B" />
              </View>
              <Text style={[styles.doneTitle, { color: colors.foreground }]}>
                {isRTL ? 'في انتظار المراجعة' : 'Pending Review'}
              </Text>
              <Text style={[styles.doneSub, { color: colors.mutedForeground }]}>
                {isRTL
                  ? 'تم استلام طلبك للتحقق من الهوية. هنراجعه خلال 24-48 ساعة وهيجيلك إشعار.'
                  : 'Your ID verification request has been received. We\'ll review it within 24-48 hours and notify you.'}
              </Text>
            </>
          )}
          <Pressable onPress={() => router.back()} style={[styles.doneBtn, { backgroundColor: colors.primary }]}>
            <Text style={styles.doneBtnText}>{isRTL ? 'عودة للحساب' : 'Back to Profile'}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.primary }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name={isRTL ? 'chevron-right' : 'chevron-left'} size={24} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>{t.idVerification}</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.body, { paddingBottom: 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.infoBanner, { backgroundColor: '#D1FAE5', borderColor: '#6EE7B7' }]}>
          <Feather name="shield" size={22} color="#065F46" />
          <Text style={[styles.infoText, { color: '#065F46', textAlign: 'right' }]}>
            {t.idVerificationDesc}
            {'\n\n'}بعد الموافقة ستظهر شارة <Text style={{ fontFamily: 'Cairo_700Bold' }}>🛡️ هوية موثقة</Text> في ملفك الشخصي — وهتزيد ثقة العملاء بيك!
          </Text>
        </View>

        {(['front', 'back'] as const).map(side => {
          const uri = side === 'front' ? frontUri : backUri;
          const label = side === 'front' ? t.uploadFront : t.uploadBack;
          return (
            <View key={side} style={styles.uploadSection}>
              <Text style={[styles.uploadLabel, { color: colors.foreground, textAlign: 'right' }]}>
                {label}
              </Text>
              <Pressable
                onPress={() => pickImage(side)}
                style={({ pressed }) => [
                  styles.uploadBox,
                  { backgroundColor: colors.card, borderColor: uri ? colors.primary : colors.border, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                {uri ? (
                  <Image source={{ uri }} style={styles.uploadedImage} contentFit="cover" />
                ) : (
                  <View style={styles.uploadPlaceholder}>
                    <View style={[styles.uploadIconCircle, { backgroundColor: colors.primary + '15' }]}>
                      <Feather name="upload" size={28} color={colors.primary} />
                    </View>
                    <Text style={[styles.uploadHint, { color: colors.mutedForeground }]}>
                      {isRTL ? 'اضغط لاختيار صورة' : 'Tap to choose image'}
                    </Text>
                  </View>
                )}
                {uri ? (
                  <View style={styles.changeOverlay}>
                    <Feather name="edit-2" size={16} color="#fff" />
                  </View>
                ) : null}
              </Pressable>
            </View>
          );
        })}

        <Pressable
          onPress={handleSubmit}
          disabled={!frontUri || !backUri || submitting}
          style={({ pressed }) => [
            styles.submitBtn,
            { backgroundColor: frontUri && backUri && !submitting ? colors.primary : colors.muted, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Feather name="send" size={18} color="#fff" />
              <Text style={styles.submitText}>{t.submitVerification}</Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14 },
  backBtn: { width: 36, alignItems: 'center' },
  headerTitle: { color: '#fff', fontSize: 18, fontFamily: 'Cairo_700Bold' },
  body: { padding: 16, gap: 20 },
  infoBanner: { flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 10, borderRadius: 14, borderWidth: 1, padding: 14 },
  infoText: { flex: 1, fontSize: 13, fontFamily: 'Cairo_400Regular', lineHeight: 22 },
  uploadSection: { gap: 8 },
  uploadLabel: { fontSize: 15, fontFamily: 'Cairo_700Bold' },
  uploadBox: { borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', height: 160, overflow: 'hidden', position: 'relative' },
  uploadPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  uploadIconCircle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  uploadHint: { fontSize: 13, fontFamily: 'Cairo_400Regular' },
  uploadedImage: { width: '100%', height: '100%' },
  changeOverlay: { position: 'absolute', bottom: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 8, padding: 6 },
  submitBtn: { flexDirection: 'row-reverse', borderRadius: 14, paddingVertical: 15, alignItems: 'center', justifyContent: 'center', gap: 8 },
  submitText: { color: '#fff', fontSize: 16, fontFamily: 'Cairo_700Bold' },
  centerWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  doneIcon: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  doneTitle: { fontSize: 22, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  doneSub: { fontSize: 14, fontFamily: 'Cairo_400Regular', textAlign: 'center', lineHeight: 24 },
  doneBtn: { borderRadius: 12, paddingHorizontal: 28, paddingVertical: 13, marginTop: 8 },
  doneBtnText: { color: '#fff', fontSize: 15, fontFamily: 'Cairo_700Bold' },
});
