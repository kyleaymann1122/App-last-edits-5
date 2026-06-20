import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PAYMENT_METHODS } from '@/constants/data';
import { useColors } from '@/hooks/useColors';

interface PaymentModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  amount?: number;
  title?: string;
}

export function PaymentModal({ visible, onClose, onSuccess, amount = 49.99, title = 'تفعيل الاشتراك الشهري' }: PaymentModalProps) {
  const colors = useColors();
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  function selectMethod(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelected(id);
  }

  async function handlePay() {
    if (!selected) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    await new Promise(res => setTimeout(res, 1800));
    setLoading(false);
    setDone(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => {
      setDone(false);
      setSelected(null);
      onSuccess();
    }, 1500);
  }

  const method = PAYMENT_METHODS.find(m => m.id === selected);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Feather name="x" size={22} color={colors.foreground} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>{title}</Text>
          <View style={styles.closeBtn} />
        </View>

        {done ? (
          <View style={styles.successContainer}>
            <View style={[styles.successIcon, { backgroundColor: '#22C55E' + '20' }]}>
              <Feather name="check-circle" size={56} color="#22C55E" />
            </View>
            <Text style={[styles.successTitle, { color: colors.foreground }]}>تم الدفع بنجاح!</Text>
            <Text style={[styles.successSub, { color: colors.mutedForeground }]}>تم تفعيل اشتراكك</Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <View style={[styles.amountBox, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '30' }]}>
              <Text style={[styles.amountLabel, { color: colors.mutedForeground }]}>المبلغ المطلوب</Text>
              <Text style={[styles.amount, { color: colors.primary }]}>{amount} جنيه / شهر</Text>
            </View>

            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>اختر طريقة الدفع</Text>

            {PAYMENT_METHODS.map(pm => (
              <Pressable
                key={pm.id}
                onPress={() => selectMethod(pm.id)}
                style={({ pressed }) => [
                  styles.methodRow,
                  {
                    backgroundColor: selected === pm.id ? pm.color + '10' : colors.card,
                    borderColor: selected === pm.id ? pm.color : colors.border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <View style={[styles.methodDot, { backgroundColor: selected === pm.id ? pm.color : 'transparent', borderColor: selected === pm.id ? pm.color : colors.mutedForeground }]}>
                  {selected === pm.id && <View style={styles.methodDotInner} />}
                </View>
                <View style={styles.methodInfo}>
                  {pm.number ? (
                    <Text style={[styles.methodNum, { color: colors.mutedForeground }]}>{pm.number}</Text>
                  ) : null}
                  <Text style={[styles.methodName, { color: colors.foreground }]}>{pm.name}</Text>
                </View>
                <View style={[styles.methodIcon, { backgroundColor: pm.color + '15' }]}>
                  <Feather name="credit-card" size={18} color={pm.color} />
                </View>
              </Pressable>
            ))}

            {method && (
              <View style={[styles.instructionBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.instructionTitle, { color: colors.foreground }]}>تعليمات الدفع</Text>
                {method.id === 'vodafone' && (
                  <Text style={[styles.instruction, { color: colors.mutedForeground }]}>
                    ابعت {amount} جنيه على رقم فودافون كاش:{'\n'}{method.number}{'\n'}اكتب اسمك في الرسالة
                  </Text>
                )}
                {method.id === 'instapay' && (
                  <Text style={[styles.instruction, { color: colors.mutedForeground }]}>
                    حوّل {amount} جنيه على إنستا باي:{'\n'}{method.number}
                  </Text>
                )}
                {method.id === 'fawry' && (
                  <Text style={[styles.instruction, { color: colors.mutedForeground }]}>
                    ادفع عند أقرب فوري بكود:{'\n'}{method.number}{'\n'}المبلغ: {amount} جنيه
                  </Text>
                )}
                {method.id === 'card' && (
                  <Text style={[styles.instruction, { color: colors.mutedForeground }]}>
                    ستنتقل لصفحة دفع آمنة لإدخال بيانات بطاقتك
                  </Text>
                )}
                {method.id === 'link' && (
                  <Text style={[styles.instruction, { color: colors.mutedForeground }]}>
                    رابط الدفع:{'\n'}{method.number}
                  </Text>
                )}
              </View>
            )}

            <Pressable
              onPress={handlePay}
              disabled={!selected || loading}
              style={({ pressed }) => [
                styles.payBtn,
                {
                  backgroundColor: selected ? colors.primary : colors.muted,
                  opacity: pressed || !selected ? 0.8 : 1,
                },
              ]}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.payBtnText}>ادفع {amount} جنيه</Text>
              )}
            </Pressable>
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 17, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  closeBtn: { width: 36, alignItems: 'center' },
  body: { padding: 16, gap: 12, paddingBottom: 40 },
  amountBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    gap: 4,
  },
  amountLabel: { fontSize: 13, fontFamily: 'Cairo_400Regular' },
  amount: { fontSize: 28, fontFamily: 'Cairo_700Bold' },
  sectionTitle: { fontSize: 15, fontFamily: 'Cairo_700Bold', textAlign: 'right', marginTop: 4 },
  methodRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 14,
  },
  methodIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  methodInfo: { flex: 1, gap: 2 },
  methodName: { fontSize: 15, fontFamily: 'Cairo_600SemiBold', textAlign: 'right' },
  methodNum: { fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  methodDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  methodDotInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#fff' },
  instructionBox: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 6 },
  instructionTitle: { fontSize: 14, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  instruction: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'right', lineHeight: 22 },
  payBtn: { borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  payBtnText: { color: '#fff', fontSize: 16, fontFamily: 'Cairo_700Bold' },
  successContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  successIcon: { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center' },
  successTitle: { fontSize: 22, fontFamily: 'Cairo_700Bold' },
  successSub: { fontSize: 15, fontFamily: 'Cairo_400Regular' },
});
