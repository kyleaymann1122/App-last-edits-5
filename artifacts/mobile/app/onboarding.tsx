import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AREAS } from '@/constants/data';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';

type Step = 'role' | 'customer-info' | 'otp';

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login } = useApp();
  const { lang, setLang, t, isRTL } = useLanguage();

  const [step, setStep] = useState<Step>('role');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [showAreas, setShowAreas] = useState(false);
  const [otp, setOtp] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [otpError, setOtpError] = useState(false);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  async function handleSendOtp() {
    if (!name.trim() || phone.length !== 11) return;
    setSendingOtp(true);
    await new Promise(r => setTimeout(r, 1000));
    setSendingOtp(false);
    setStep('otp');
  }

  async function handleVerifyOtp() {
    if (otp.length !== 4) return;
    setVerifying(true);
    setOtpError(false);
    await new Promise(r => setTimeout(r, 800));
    setVerifying(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await login({
      id: `u${Date.now()}`,
      name: name.trim(),
      phone: phone.trim(),
      role: 'customer',
      area: area || undefined,
    });
    router.replace('/(tabs)');
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={[styles.content, { paddingTop: topPad + 16, paddingBottom: 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <Pressable
            onPress={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            style={[styles.langBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Feather name="globe" size={14} color={colors.primary} />
            <Text style={[styles.langText, { color: colors.primary }]}>{lang === 'ar' ? 'EN' : 'عر'}</Text>
          </Pressable>
        </View>

        <View style={styles.logoSection}>
          <Image
            source={require('../assets/images/icon.png')}
            style={styles.logo}
            contentFit="cover"
          />
          <Text style={[styles.appName, { color: colors.primary }]}>{t.appName}</Text>
          <Text style={[styles.tagline, { color: colors.mutedForeground }]}>{t.tagline}</Text>
        </View>

        {step === 'role' && (
          <View style={styles.roleSection}>
            <Text style={[styles.roleTitle, { color: colors.foreground }]}>{t.whoAreYou}</Text>

            <Pressable
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setStep('customer-info'); }}
              style={({ pressed }) => [
                styles.roleCard,
                { backgroundColor: colors.card, borderColor: colors.primary, opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
              ]}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: colors.primary + '18' }]}>
                <Feather name="home" size={28} color={colors.primary} />
              </View>
              <View style={styles.roleTextWrap}>
                <Text style={[styles.roleName, { color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}>{t.iAmCustomer}</Text>
                <Text style={[styles.roleDesc, { color: colors.mutedForeground, textAlign: isRTL ? 'right' : 'left' }]}>{t.customerDesc}</Text>
              </View>
              <Feather name={isRTL ? 'chevron-left' : 'chevron-right'} size={20} color={colors.mutedForeground} />
            </Pressable>

            <Pressable
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); router.push('/worker-signup'); }}
              style={({ pressed }) => [
                styles.roleCard,
                { backgroundColor: colors.primary, borderColor: colors.primary, opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
              ]}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                <Feather name="tool" size={28} color="#fff" />
              </View>
              <View style={styles.roleTextWrap}>
                <Text style={[styles.roleName, { color: '#fff', textAlign: isRTL ? 'right' : 'left' }]}>{t.iAmWorker}</Text>
                <Text style={[styles.roleDesc, { color: 'rgba(255,255,255,0.75)', textAlign: isRTL ? 'right' : 'left' }]}>{t.workerDesc}</Text>
              </View>
              <Feather name={isRTL ? 'chevron-left' : 'chevron-right'} size={20} color="rgba(255,255,255,0.7)" />
            </Pressable>

            <Pressable onPress={() => router.push('/sign-in')} style={styles.signInLink}>
              <Text style={[styles.signInText, { color: colors.primary }]}>{t.alreadyHaveAccount}</Text>
            </Pressable>
          </View>
        )}

        {step === 'customer-info' && (
          <View style={styles.formSection}>
            <Pressable onPress={() => setStep('role')} style={[styles.backBtn, { alignSelf: isRTL ? 'flex-end' : 'flex-start' }]}>
              <Feather name={isRTL ? 'chevron-right' : 'chevron-left'} size={20} color={colors.mutedForeground} />
              <Text style={[styles.backText, { color: colors.mutedForeground }]}>{t.back}</Text>
            </Pressable>

            <Text style={[styles.formTitle, { color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}>{t.myData}</Text>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}>{t.yourName}</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={isRTL ? 'مثال: محمد أحمد' : 'e.g. Ahmed Mohamed'}
                placeholderTextColor={colors.mutedForeground}
                style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}>{t.yourPhone}</Text>
              <TextInput
                value={phone}
                onChangeText={v => setPhone(v.replace(/\D/g, '').slice(0, 11))}
                placeholder="01XXXXXXXXX"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="phone-pad"
                maxLength={11}
                style={[styles.input, { backgroundColor: colors.card, borderColor: phone.length === 11 ? colors.primary : colors.border, color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}
              />
              <Text style={[styles.hint, { color: colors.mutedForeground, textAlign: isRTL ? 'right' : 'left' }]}>{phone.length}/11</Text>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}>{t.yourArea}</Text>
              <Pressable
                onPress={() => setShowAreas(!showAreas)}
                style={[styles.input, styles.selectInput, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <Feather name="chevron-down" size={16} color={colors.mutedForeground} />
                <Text style={[styles.selectText, { color: area ? colors.foreground : colors.mutedForeground }]}>
                  {area || t.chooseArea}
                </Text>
              </Pressable>
              {showAreas && (
                <View style={[styles.areaDropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled>
                    {AREAS.map(a => (
                      <Pressable
                        key={a}
                        onPress={() => { setArea(a); setShowAreas(false); }}
                        style={[styles.areaOption, { borderBottomColor: colors.border }]}
                      >
                        <Text style={[styles.areaOptionText, { color: area === a ? colors.primary : colors.foreground }]}>{a}</Text>
                        {area === a && <Feather name="check" size={14} color={colors.primary} />}
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>

            <Pressable
              onPress={handleSendOtp}
              disabled={!name.trim() || phone.length !== 11 || sendingOtp}
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: name.trim() && phone.length === 11 && !sendingOtp ? colors.primary : colors.muted, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              {sendingOtp ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Feather name="send" size={18} color="#fff" />
                  <Text style={styles.submitText}>{t.sendCode}</Text>
                </>
              )}
            </Pressable>
          </View>
        )}

        {step === 'otp' && (
          <View style={styles.formSection}>
            <Pressable onPress={() => setStep('customer-info')} style={[styles.backBtn, { alignSelf: isRTL ? 'flex-end' : 'flex-start' }]}>
              <Feather name={isRTL ? 'chevron-right' : 'chevron-left'} size={20} color={colors.mutedForeground} />
              <Text style={[styles.backText, { color: colors.mutedForeground }]}>{t.back}</Text>
            </Pressable>

            <Text style={[styles.formTitle, { color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}>{t.otpTitle}</Text>
            <Text style={[styles.formSub, { color: colors.mutedForeground, textAlign: isRTL ? 'right' : 'left' }]}>
              {t.otpDesc} {phone}
            </Text>

            <View style={styles.fieldGroup}>
              <TextInput
                value={otp}
                onChangeText={v => { setOtp(v.replace(/\D/g, '').slice(0, 4)); setOtpError(false); }}
                placeholder="- - - -"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="number-pad"
                maxLength={4}
                style={[styles.otpInput, { backgroundColor: colors.card, borderColor: otpError ? '#E53935' : otp.length === 4 ? colors.primary : colors.border, color: colors.foreground }]}
                autoFocus
              />
              <View style={[styles.demoBox, { backgroundColor: colors.primary + '12', borderColor: colors.primary + '30' }]}>
                <Feather name="info" size={13} color={colors.primary} />
                <Text style={[styles.demoText, { color: colors.primary }]}>
                  {isRTL ? 'كود التجربة: 1234' : 'Demo code: 1234'}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={handleVerifyOtp}
              disabled={otp.length !== 4 || verifying}
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: otp.length === 4 && !verifying ? colors.primary : colors.muted, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              {verifying ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Feather name="check-circle" size={18} color="#fff" />
                  <Text style={styles.submitText}>{t.verify}</Text>
                </>
              )}
            </Pressable>
          </View>
        )}

        <Pressable onPress={() => router.push('/admin-login')} style={styles.adminLink}>
          <Feather name="shield" size={12} color={colors.mutedForeground} />
          <Text style={[styles.adminText, { color: colors.mutedForeground }]}>
            {isRTL ? 'دخول الإدارة' : 'Admin Login'}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 28 },
  topRow: { flexDirection: 'row', justifyContent: 'flex-start' },
  langBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 5,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  langText: { fontSize: 13, fontFamily: 'Cairo_700Bold' },
  logoSection: { alignItems: 'center', gap: 8 },
  logo: { width: 80, height: 80, borderRadius: 20 },
  appName: { fontSize: 34, fontFamily: 'Cairo_700Bold' },
  tagline: { fontSize: 15, fontFamily: 'Cairo_400Regular', textAlign: 'center' },
  roleSection: { gap: 14 },
  roleTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', textAlign: 'center', marginBottom: 4 },
  roleCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 14,
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 18,
  },
  roleIconWrap: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  roleTextWrap: { flex: 1, gap: 4 },
  roleName: { fontSize: 17, fontFamily: 'Cairo_700Bold' },
  roleDesc: { fontSize: 13, fontFamily: 'Cairo_400Regular', lineHeight: 20 },
  signInLink: { alignItems: 'center', paddingVertical: 6 },
  signInText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold' },
  formSection: { gap: 16 },
  backBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  backText: { fontSize: 14, fontFamily: 'Cairo_400Regular' },
  formTitle: { fontSize: 22, fontFamily: 'Cairo_700Bold' },
  formSub: { fontSize: 14, fontFamily: 'Cairo_400Regular', lineHeight: 22, marginTop: -8 },
  fieldGroup: { gap: 6 },
  label: { fontSize: 14, fontFamily: 'Cairo_600SemiBold' },
  hint: { fontSize: 12, fontFamily: 'Cairo_400Regular' },
  input: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: 'Cairo_400Regular',
  },
  otpInput: {
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 28,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'center',
    letterSpacing: 8,
  },
  demoBox: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignSelf: 'flex-end',
  },
  demoText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  selectInput: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  selectText: { flex: 1, fontSize: 15, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  areaDropdown: { borderWidth: 1, borderRadius: 12, marginTop: 4, overflow: 'hidden' },
  areaOption: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  areaOptionText: { fontSize: 14, fontFamily: 'Cairo_400Regular' },
  submitBtn: {
    flexDirection: 'row-reverse',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  submitText: { color: '#fff', fontSize: 17, fontFamily: 'Cairo_700Bold' },
  adminLink: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  adminText: { fontSize: 11, fontFamily: 'Cairo_400Regular' },
});
