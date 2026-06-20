import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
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
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';

const ADMIN_EMAIL = 'abd@wedodo.net';
const ADMIN_PASSWORD = 'a1234';

export default function AdminLoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login } = useApp();
  const { t, isRTL } = useLanguage();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const canSubmit = email.trim() && password.trim();

  async function handleLogin() {
    if (!canSubmit) return;
    setLoading(true);
    setError('');
    await new Promise(r => setTimeout(r, 900));
    if (email.trim().toLowerCase() === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await login({ id: 'admin', name: 'مدير النظام', phone: '01000000000', role: 'admin' });
      router.replace('/admin');
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(isRTL ? 'البريد الإلكتروني أو كلمة المرور غلط' : 'Invalid email or password');
    }
    setLoading(false);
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
          onPress={() => router.back()}
          style={[styles.backBtn, { alignSelf: isRTL ? 'flex-end' : 'flex-start' }]}
        >
          <Feather name={isRTL ? 'chevron-right' : 'chevron-left'} size={22} color={colors.mutedForeground} />
          <Text style={[styles.backText, { color: colors.mutedForeground }]}>{t.back}</Text>
        </Pressable>

        <View style={styles.iconWrap}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primary }]}>
            <Feather name="shield" size={36} color="#fff" />
          </View>
        </View>

        <Text style={[styles.title, { color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}>
          {t.adminLoginTitle}
        </Text>

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: '#FEE2E2', borderColor: '#FECACA' }]}>
            <Text style={[styles.errorText, { textAlign: isRTL ? 'right' : 'left' }]}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}>
            {t.adminEmailLabel}
          </Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder=""
            placeholderTextColor={colors.mutedForeground}
            keyboardType="email-address"
            autoCapitalize="none"
            style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}>
            {t.adminPasswordLabel}
          </Text>
          <View style={[styles.passWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Pressable onPress={() => setShowPass(p => !p)} style={styles.eyeBtn}>
              <Feather name={showPass ? 'eye-off' : 'eye'} size={18} color={colors.mutedForeground} />
            </Pressable>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder=""
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry={!showPass}
              style={[styles.passInput, { color: colors.foreground, textAlign: isRTL ? 'right' : 'left' }]}
            />
          </View>
        </View>

        <Pressable
          onPress={handleLogin}
          disabled={!canSubmit || loading}
          style={({ pressed }) => [
            styles.btn,
            { backgroundColor: canSubmit && !loading ? colors.primary : colors.muted, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Feather name="log-in" size={18} color="#fff" />
              <Text style={styles.btnText}>{t.adminLoginBtn}</Text>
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
  errorBox: { borderRadius: 12, borderWidth: 1, padding: 12 },
  errorText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: '#DC2626' },
  fieldGroup: { gap: 6 },
  label: { fontSize: 14, fontFamily: 'Cairo_600SemiBold' },
  input: {
    borderWidth: 1.5, borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, fontFamily: 'Cairo_400Regular',
  },
  passWrap: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 16,
  },
  passInput: { flex: 1, paddingVertical: 14, fontSize: 15, fontFamily: 'Cairo_400Regular' },
  eyeBtn: { padding: 4 },
  btn: {
    flexDirection: 'row-reverse', borderRadius: 14,
    paddingVertical: 15, alignItems: 'center',
    justifyContent: 'center', gap: 8, marginTop: 4,
  },
  btnText: { color: '#fff', fontSize: 17, fontFamily: 'Cairo_700Bold' },
});
