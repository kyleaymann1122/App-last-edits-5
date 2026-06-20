import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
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
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';

type Step = 'phone' | 'otp';

export default function SignInScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signIn } = useApp();
  const { t, isRTL } = useLanguage();

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const otpRef = useRef<TextInput>(null);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  async function handleSendCode() {
    if (phone.length !== 11) return;
    setLoading(true);
    setError('');
    await new Promise(r => setTimeout(r, 1200));
    setLoading(false);
    setStep('otp');
    setTimeout(() => otpRef.current?.focus(), 300);
  }

  async function handleVerify() {
    if (otp.length !== 4) return;
    setLoading(true);
    setError('');
    await new Promise(r => setTimeout(r, 800));
    const foundUser = await signIn(phone);
    setLoading(false);
    if (foundUser) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (foundUser.role === 'admin') {
        router.replace('/admin');
      } else {
        router.replace('/(tabs)');
      }
    } else {
      setError(t.noPhone);
      setStep('phone');
      setOtp('');
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={[styles.content, { paddingTop: topPad + 20, paddingBottom: 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => (step === 'otp' ? setStep('phone') : router.back())}
          style={[styles.backBtn, { alignSelf: isRTL ? 'flex-end' : 'flex-start' }]}
        >
          <Feather name={isRTL ? 'chevron-right' : 'chevron-left'} size={22} color={colors.mutedForeground} />
          <Text style={[styles.backText, { color: colors.mutedForeground }]}>{t.back}</Text>
        </Pressable>

        <View style={styles.iconWrap}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primary + '15' }]}>
            <Feather name="smartphone" size={36} color={colors.primary} />
          </View>
        </View>

        <Text style={[styles.title, { color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}>
          {step === 'phone' ? t.signInTitle : t.otpTitle}
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground, textAlign: isRTL ? 'right' : 'left' }]}>
          {step === 'phone' ? t.signInDesc : t.otpDesc}
        </Text>

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: '#FEE2E2', borderColor: '#FECACA' }]}>
            <Text style={[styles.errorText, { textAlign: isRTL ? 'right' : 'left' }]}>{error}</Text>
          </View>
        ) : null}

        {step === 'phone' ? (
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}>
              {t.yourPhone}
            </Text>
            <TextInput
              value={phone}
              onChangeText={v => setPhone(v.replace(/\D/g, '').slice(0, 11))}
              placeholder="01XXXXXXXXX"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="phone-pad"
              maxLength={11}
              style={[styles.input, { backgroundColor: colors.card, borderColor: phone.length === 11 ? colors.primary : colors.border, color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}
            />
            <Text style={[styles.hint, { color: colors.mutedForeground, textAlign: isRTL ? 'right' : 'left' }]}>
              {phone.length}/11
            </Text>
          </View>
        ) : (
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}>
              {t.enterOtp}
            </Text>
            <TextInput
              ref={otpRef}
              value={otp}
              onChangeText={v => setOtp(v.replace(/\D/g, '').slice(0, 4))}
              placeholder="- - - -"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="number-pad"
              maxLength={4}
              style={[styles.otpInput, { backgroundColor: colors.card, borderColor: otp.length === 4 ? colors.primary : colors.border, color: colors.foreground }]}
            />
            <View style={[styles.demoBox, { backgroundColor: colors.primary + '12', borderColor: colors.primary + '30' }]}>
              <Feather name="info" size={13} color={colors.primary} />
              <Text style={[styles.demoText, { color: colors.primary }]}>
                {isRTL ? 'كود التجربة: 1234' : 'Demo code: 1234'}
              </Text>
            </View>
          </View>
        )}

        <Pressable
          onPress={step === 'phone' ? handleSendCode : handleVerify}
          disabled={loading || (step === 'phone' ? phone.length !== 11 : otp.length !== 4)}
          style={({ pressed }) => [
            styles.btn,
            {
              backgroundColor: (step === 'phone' ? phone.length === 11 : otp.length === 4) && !loading
                ? colors.primary
                : colors.muted,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Feather name={step === 'phone' ? 'send' : 'check-circle'} size={18} color="#fff" />
              <Text style={styles.btnText}>{step === 'phone' ? t.sendCode : t.verify}</Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 24, gap: 20 },
  backBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  backText: { fontSize: 14, fontFamily: 'Cairo_400Regular' },
  iconWrap: { alignItems: 'center', paddingVertical: 12 },
  iconCircle: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontFamily: 'Cairo_700Bold' },
  subtitle: { fontSize: 14, fontFamily: 'Cairo_400Regular', lineHeight: 22, marginTop: -8 },
  errorBox: { borderRadius: 12, borderWidth: 1, padding: 12 },
  errorText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: '#DC2626' },
  fieldGroup: { gap: 8 },
  label: { fontSize: 14, fontFamily: 'Cairo_600SemiBold' },
  input: {
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
    fontFamily: 'Cairo_400Regular',
    letterSpacing: 1,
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
  hint: { fontSize: 12, fontFamily: 'Cairo_400Regular' },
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
  btn: {
    flexDirection: 'row-reverse',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  btnText: { color: '#fff', fontSize: 17, fontFamily: 'Cairo_700Bold' },
});
