import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AREAS, SERVICES } from '@/constants/data';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';
import { PaymentModal } from '@/components/PaymentModal';

const STEPS = ['معلوماتك', 'خدمتك', 'خبرتك', 'خطتك'];

export default function WorkerSignupScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addWorker, login } = useApp();
  const { t, isRTL } = useLanguage();

  const [step, setStep] = useState(0);
  const [showPayment, setShowPayment] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [service, setService] = useState('');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [experience, setExperience] = useState('');
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [bio, setBio] = useState('');

  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);

  const [selectedPlan, setSelectedPlan] = useState<'free' | 'paid' | ''>('');

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  function toggleArea(area: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedAreas(prev => prev.includes(area) ? prev.filter(a => a !== area) : [...prev, area]);
  }

  function canProceed() {
    if (step === 0) return name.trim() && phone.length === 11 && phoneVerified;
    if (step === 1) return service && selectedAreas.length > 0;
    if (step === 2) return experience && priceMin && priceMax && bio.trim();
    if (step === 3) return selectedPlan !== '';
    return true;
  }

  async function handleSendOtp() {
    if (phone.length !== 11) return;
    setSendingOtp(true);
    await new Promise(r => setTimeout(r, 1000));
    setSendingOtp(false);
    setOtpStep(true);
  }

  async function handleVerifyOtp() {
    if (otp.length !== 4) return;
    setVerifyingOtp(true);
    await new Promise(r => setTimeout(r, 700));
    setVerifyingOtp(false);
    setPhoneVerified(true);
    setOtpStep(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function nextStep() {
    if (!canProceed()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (step === 3) {
      if (selectedPlan === 'paid') setShowPayment(true);
      else handleFreeSignup();
    } else {
      setStep(s => s + 1);
    }
  }

  async function handleFreeSignup() {
    const userId = `w${Date.now()}`;
    const serviceName = SERVICES.find(s => s.id === service)?.name || '';
    await login({ id: userId, name: name.trim(), phone: phone.trim(), role: 'worker' });
    await addWorker({
      userId,
      name: name.trim(),
      phone: phone.trim(),
      whatsapp: whatsapp || phone.trim().replace('0', '2'),
      service,
      serviceName,
      areas: selectedAreas,
      experience: parseInt(experience) || 1,
      priceMin: parseInt(priceMin) || 50,
      priceMax: parseInt(priceMax) || 500,
      bio: bio.trim(),
      isSubscribed: false,
      plan: 'free',
    });
    router.replace('/(tabs)');
  }

  async function handlePaymentSuccess() {
    const userId = `w${Date.now()}`;
    const serviceName = SERVICES.find(s => s.id === service)?.name || '';
    await login({ id: userId, name: name.trim(), phone: phone.trim(), role: 'worker' });
    await addWorker({
      userId,
      name: name.trim(),
      phone: phone.trim(),
      whatsapp: whatsapp || phone.trim().replace('0', '2'),
      service,
      serviceName,
      areas: selectedAreas,
      experience: parseInt(experience) || 1,
      priceMin: parseInt(priceMin) || 50,
      priceMax: parseInt(priceMax) || 500,
      bio: bio.trim(),
      isSubscribed: true,
      plan: 'paid',
      subscriptionExpiry: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    });
    setShowPayment(false);
    router.replace('/(tabs)');
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <Pressable onPress={() => step > 0 ? setStep(s => s - 1) : router.back()} style={styles.backBtn}>
            <Feather name={isRTL ? 'chevron-right' : 'chevron-left'} size={22} color={colors.foreground} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>سجّل كحرفي</Text>
          <View style={styles.backBtn} />
        </View>

        <View style={[styles.progressRow, { backgroundColor: colors.card }]}>
          {STEPS.map((s, i) => (
            <View key={i} style={styles.stepItem}>
              <View style={[
                styles.stepCircle,
                { backgroundColor: i <= step ? colors.primary : colors.muted, borderColor: i <= step ? colors.primary : colors.border },
              ]}>
                {i < step ? (
                  <Feather name="check" size={13} color="#fff" />
                ) : (
                  <Text style={[styles.stepNum, { color: i <= step ? '#fff' : colors.mutedForeground }]}>{i + 1}</Text>
                )}
              </View>
              <Text style={[styles.stepLabel, { color: i <= step ? colors.primary : colors.mutedForeground }]}>{s}</Text>
            </View>
          ))}
        </View>

        <ScrollView
          contentContainerStyle={[styles.body, { paddingBottom: 100 + bottomPad }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {step === 0 && (
            <View style={styles.formGroup}>
              <Text style={[styles.stepTitle, { color: colors.foreground }]}>بياناتك الشخصية</Text>

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.foreground }]}>اسمك الكامل</Text>
                <TextInput value={name} onChangeText={setName} placeholder="محمد أحمد" placeholderTextColor={colors.mutedForeground}
                  style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]} textAlign="right" />
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.foreground }]}>رقم الموبايل</Text>
                <View style={styles.phoneRow}>
                  <TextInput
                    value={phone}
                    onChangeText={v => { setPhone(v.replace(/\D/g, '').slice(0, 11)); setPhoneVerified(false); setOtpStep(false); setOtp(''); }}
                    placeholder="01XXXXXXXXX"
                    placeholderTextColor={colors.mutedForeground}
                    keyboardType="phone-pad"
                    maxLength={11}
                    editable={!phoneVerified}
                    style={[styles.input, styles.phoneInput, { backgroundColor: colors.card, borderColor: phoneVerified ? '#22C55E' : phone.length === 11 ? colors.primary : colors.border, color: colors.foreground }]}
                    textAlign="right"
                  />
                  {phoneVerified ? (
                    <View style={[styles.verifiedTag, { backgroundColor: '#D1FAE5' }]}>
                      <Feather name="check-circle" size={14} color="#22C55E" />
                      <Text style={styles.verifiedText}>موثق</Text>
                    </View>
                  ) : (
                    <Pressable
                      onPress={handleSendOtp}
                      disabled={phone.length !== 11 || sendingOtp}
                      style={[styles.sendOtpBtn, { backgroundColor: phone.length === 11 ? colors.primary : colors.muted }]}
                    >
                      {sendingOtp ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.sendOtpText}>تحقق</Text>}
                    </Pressable>
                  )}
                </View>
                <Text style={[styles.hint, { color: colors.mutedForeground }]}>{phone.length}/11</Text>
              </View>

              {otpStep && !phoneVerified && (
                <View style={[styles.otpBox, { backgroundColor: colors.card, borderColor: colors.primary + '40' }]}>
                  <Text style={[styles.otpLabel, { color: colors.foreground }]}>كود التحقق المرسل على رقمك</Text>
                  <View style={[styles.demoBox, { backgroundColor: colors.primary + '12', borderColor: colors.primary + '30' }]}>
                    <Feather name="info" size={12} color={colors.primary} />
                    <Text style={[styles.demoText, { color: colors.primary }]}>كود التجربة: 1234</Text>
                  </View>
                  <View style={styles.otpRow}>
                    <Pressable
                      onPress={handleVerifyOtp}
                      disabled={otp.length !== 4 || verifyingOtp}
                      style={[styles.verifyOtpBtn, { backgroundColor: otp.length === 4 ? colors.primary : colors.muted }]}
                    >
                      {verifyingOtp ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.verifyOtpText}>{t.verify}</Text>}
                    </Pressable>
                    <TextInput
                      value={otp}
                      onChangeText={v => setOtp(v.replace(/\D/g, '').slice(0, 4))}
                      placeholder="- - - -"
                      placeholderTextColor={colors.mutedForeground}
                      keyboardType="number-pad"
                      maxLength={4}
                      autoFocus
                      style={[styles.otpInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                    />
                  </View>
                </View>
              )}

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.foreground }]}>رقم واتساب (اختياري)</Text>
                <TextInput value={whatsapp} onChangeText={setWhatsapp} placeholder="01XXXXXXXXX" placeholderTextColor={colors.mutedForeground}
                  keyboardType="phone-pad"
                  style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]} textAlign="right" />
              </View>
            </View>
          )}

          {step === 1 && (
            <View style={styles.formGroup}>
              <Text style={[styles.stepTitle, { color: colors.foreground }]}>تخصصك والمناطق</Text>
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.foreground }]}>نوع الخدمة</Text>
                <View style={styles.serviceGrid}>
                  {SERVICES.map(s => (
                    <Pressable
                      key={s.id}
                      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setService(s.id); }}
                      style={({ pressed }) => [
                        styles.serviceChip,
                        { backgroundColor: service === s.id ? s.color : colors.card, borderColor: service === s.id ? s.color : colors.border, opacity: pressed ? 0.85 : 1 },
                      ]}
                    >
                      <Feather name={s.icon as any} size={16} color={service === s.id ? '#fff' : s.color} />
                      <Text style={[styles.serviceText, { color: service === s.id ? '#fff' : colors.foreground }]}>{s.name}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.foreground }]}>المناطق اللي بتشتغل فيها ({selectedAreas.length} مختارة)</Text>
                <View style={styles.areasGrid}>
                  {AREAS.map(a => (
                    <Pressable key={a} onPress={() => toggleArea(a)} style={[styles.areaChip, { backgroundColor: selectedAreas.includes(a) ? colors.primary : colors.card, borderColor: selectedAreas.includes(a) ? colors.primary : colors.border }]}>
                      <Text style={[styles.areaText, { color: selectedAreas.includes(a) ? '#fff' : colors.foreground }]}>{a}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          )}

          {step === 2 && (
            <View style={styles.formGroup}>
              <Text style={[styles.stepTitle, { color: colors.foreground }]}>خبرتك وأسعارك</Text>
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.foreground }]}>سنوات الخبرة</Text>
                <TextInput value={experience} onChangeText={setExperience} placeholder="مثال: 5" placeholderTextColor={colors.mutedForeground}
                  keyboardType="number-pad"
                  style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]} textAlign="right" />
              </View>
              <View style={styles.priceRow}>
                <View style={[styles.field, { flex: 1 }]}>
                  <Text style={[styles.label, { color: colors.foreground }]}>أقل سعر (جنيه)</Text>
                  <TextInput value={priceMin} onChangeText={setPriceMin} placeholder="100" placeholderTextColor={colors.mutedForeground}
                    keyboardType="number-pad"
                    style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]} textAlign="right" />
                </View>
                <View style={[styles.field, { flex: 1 }]}>
                  <Text style={[styles.label, { color: colors.foreground }]}>أعلى سعر (جنيه)</Text>
                  <TextInput value={priceMax} onChangeText={setPriceMax} placeholder="500" placeholderTextColor={colors.mutedForeground}
                    keyboardType="number-pad"
                    style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]} textAlign="right" />
                </View>
              </View>
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.foreground }]}>عرّف نفسك (وصف مختصر)</Text>
                <TextInput value={bio} onChangeText={setBio} placeholder="اكتب عن نفسك وخبرتك وأسلوب شغلك..." placeholderTextColor={colors.mutedForeground}
                  multiline numberOfLines={4} textAlign="right" textAlignVertical="top"
                  style={[styles.textarea, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]} />
              </View>
            </View>
          )}

          {step === 3 && (
            <View style={styles.formGroup}>
              <Text style={[styles.stepTitle, { color: colors.foreground }]}>{t.chooseYourPlan}</Text>
              <Text style={[styles.planSub, { color: colors.mutedForeground }]}>
                اختر الخطة المناسبة ليك. تقدر تترقى في أي وقت.
              </Text>

              <Pressable
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSelectedPlan('free'); }}
                style={[styles.planCard, { borderColor: selectedPlan === 'free' ? colors.mutedForeground : colors.border, backgroundColor: selectedPlan === 'free' ? colors.muted + '30' : colors.card }]}
              >
                <View style={styles.planHeader}>
                  <View style={[styles.planSelect, { borderColor: selectedPlan === 'free' ? colors.foreground : colors.border, backgroundColor: selectedPlan === 'free' ? colors.foreground : 'transparent' }]}>
                    {selectedPlan === 'free' && <View style={styles.planSelectInner} />}
                  </View>
                  <View style={styles.planTitleWrap}>
                    <Text style={[styles.planName, { color: colors.foreground }]}>{t.freePlan}</Text>
                    <Text style={[styles.planPrice, { color: colors.mutedForeground }]}>{t.freePlanDesc}</Text>
                  </View>
                </View>
                <View style={[styles.planDivider, { backgroundColor: colors.border }]} />
                {['ظهورك في نتائج البحث', 'ملفك الشخصي ظاهر للعملاء', 'بيانات الطلبات مخفية (يحتاج اشتراك)'].map((f, i) => (
                  <View key={i} style={styles.featureRow}>
                    <Feather name={i === 2 ? 'lock' : 'check-circle'} size={16} color={i === 2 ? '#9CA3AF' : '#22C55E'} />
                    <Text style={[styles.featureText, { color: i === 2 ? colors.mutedForeground : colors.foreground }]}>{f}</Text>
                  </View>
                ))}
              </Pressable>

              <Pressable
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSelectedPlan('paid'); }}
                style={[styles.planCard, { borderColor: selectedPlan === 'paid' ? colors.primary : colors.border, backgroundColor: selectedPlan === 'paid' ? colors.primary + '08' : colors.card }]}
              >
                <View style={[styles.recommendBadge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.recommendText}>الأفضل</Text>
                </View>
                <View style={styles.planHeader}>
                  <View style={[styles.planSelect, { borderColor: selectedPlan === 'paid' ? colors.primary : colors.border, backgroundColor: selectedPlan === 'paid' ? colors.primary : 'transparent' }]}>
                    {selectedPlan === 'paid' && <View style={styles.planSelectInner} />}
                  </View>
                  <View style={styles.planTitleWrap}>
                    <Text style={[styles.planName, { color: colors.foreground }]}>{t.paidPlan}</Text>
                    <Text style={[styles.planPrice, { color: colors.primary, fontFamily: 'Cairo_700Bold' }]}>{t.paidPlanDesc}</Text>
                  </View>
                </View>
                <View style={[styles.planDivider, { backgroundColor: colors.primary + '30' }]} />
                {['ظهورك في نتائج البحث', 'استقبال طلبات مباشرة', 'شارة "حرفي موثوق"', 'دعم على مدار اليوم'].map((f, i) => (
                  <View key={i} style={styles.featureRow}>
                    <Feather name="check-circle" size={16} color={colors.primary} />
                    <Text style={[styles.featureText, { color: colors.foreground }]}>{f}</Text>
                  </View>
                ))}
              </Pressable>
            </View>
          )}
        </ScrollView>

        <View style={[styles.footer, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: bottomPad + 8 }]}>
          <Pressable
            onPress={nextStep}
            disabled={!canProceed()}
            style={({ pressed }) => [
              styles.nextBtn,
              { backgroundColor: canProceed() ? colors.primary : colors.muted, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Feather name={step === 3 ? (selectedPlan === 'paid' ? 'credit-card' : 'check-circle') : 'arrow-left'} size={18} color="#fff" />
            <Text style={styles.nextBtnText}>
              {step === 3 ? (selectedPlan === 'paid' ? 'ادفع وفعّل الحساب' : 'سجّل مجاناً') : 'التالي'}
            </Text>
          </Pressable>
        </View>

        <PaymentModal
          visible={showPayment}
          onClose={() => setShowPayment(false)}
          onSuccess={handlePaymentSuccess}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  backBtn: { width: 36, alignItems: 'center' },
  headerTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  progressRow: { flexDirection: 'row-reverse', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 16, gap: 4 },
  stepItem: { alignItems: 'center', gap: 4, flex: 1 },
  stepCircle: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  stepNum: { fontSize: 12, fontFamily: 'Cairo_700Bold' },
  stepLabel: { fontSize: 10, fontFamily: 'Cairo_600SemiBold', textAlign: 'center' },
  body: { padding: 16 },
  formGroup: { gap: 16 },
  stepTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  planSub: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'right', marginTop: -8 },
  field: { gap: 6 },
  label: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', textAlign: 'right' },
  hint: { fontSize: 12, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  input: { borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: 'Cairo_400Regular' },
  textarea: { borderWidth: 1.5, borderRadius: 12, padding: 14, fontSize: 14, fontFamily: 'Cairo_400Regular', minHeight: 100 },
  phoneRow: { flexDirection: 'row-reverse', gap: 8, alignItems: 'center' },
  phoneInput: { flex: 1 },
  sendOtpBtn: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, alignItems: 'center', justifyContent: 'center', minWidth: 64 },
  sendOtpText: { color: '#fff', fontSize: 13, fontFamily: 'Cairo_700Bold' },
  verifiedTag: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 10, borderRadius: 10 },
  verifiedText: { color: '#22C55E', fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  otpBox: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  otpLabel: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', textAlign: 'right' },
  demoBox: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, borderRadius: 8, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 5, alignSelf: 'flex-end' },
  demoText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  otpRow: { flexDirection: 'row-reverse', gap: 8, alignItems: 'center' },
  otpInput: { flex: 1, borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 20, fontFamily: 'Cairo_700Bold', textAlign: 'center', letterSpacing: 6 },
  verifyOtpBtn: { borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center' },
  verifyOtpText: { color: '#fff', fontSize: 13, fontFamily: 'Cairo_700Bold' },
  serviceGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  serviceChip: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1.5 },
  serviceText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  areasGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  areaChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1.5 },
  areaText: { fontSize: 13, fontFamily: 'Cairo_400Regular' },
  priceRow: { flexDirection: 'row-reverse', gap: 12 },
  planCard: { borderRadius: 16, borderWidth: 1.5, padding: 18, gap: 12, position: 'relative', overflow: 'hidden' },
  recommendBadge: { position: 'absolute', top: 0, left: 0, paddingHorizontal: 12, paddingVertical: 4, borderBottomRightRadius: 12 },
  recommendText: { color: '#fff', fontSize: 11, fontFamily: 'Cairo_700Bold' },
  planHeader: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
  planSelect: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  planSelectInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#fff' },
  planTitleWrap: { flex: 1 },
  planName: { fontSize: 16, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  planPrice: { fontSize: 14, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  planDivider: { height: 1 },
  featureRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  featureText: { fontSize: 13, fontFamily: 'Cairo_400Regular', flex: 1, textAlign: 'right' },
  footer: { padding: 16, paddingTop: 12, borderTopWidth: 1 },
  nextBtn: { flexDirection: 'row-reverse', borderRadius: 14, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', gap: 8 },
  nextBtnText: { color: '#fff', fontSize: 16, fontFamily: 'Cairo_700Bold' },
});
