import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { ImageViewerModal } from '@/components/ImageViewerModal';
import { ServiceRequest } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';

interface LeadCardProps {
  request: ServiceRequest;
  unlocked: boolean;
  isPaidPlan: boolean;
  onUnlock: () => Promise<void>;
  offerCount?: number;
  alreadyOffered?: boolean;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  return `منذ ${Math.floor(hours / 24)} يوم`;
}

export function LeadCard({ request, unlocked, isPaidPlan, onUnlock, offerCount = 0, alreadyOffered = false }: LeadCardProps) {
  const colors = useColors();
  const { isRTL } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const urgencyColor = request.urgency === 'urgent' ? '#E53935' : request.urgency === 'today' ? '#F59E0B' : '#27AE60';

  async function handleUnlock() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    await onUnlock();
    setLoading(false);
  }

  const showDetails = isPaidPlan || unlocked;

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: showDetails ? colors.primary + '40' : colors.border }]}>
      <View style={styles.topRow}>
        <View style={styles.topLeft}>
          <Text style={[styles.time, { color: colors.mutedForeground }]}>{timeAgo(request.createdAt)}</Text>
          {offerCount > 0 && (
            <View style={[styles.offerCountBadge, { backgroundColor: '#6366F115', borderColor: '#6366F140' }]}>
              <Feather name="users" size={10} color="#6366F1" />
              <Text style={styles.offerCountText}>
                {isRTL ? `${offerCount} عروض مرسلة` : `${offerCount} offers`}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.topRight}>
          <View style={[styles.urgencyBadge, { backgroundColor: urgencyColor + '15' }]}>
            <Feather name="clock" size={11} color={urgencyColor} />
            <Text style={[styles.urgencyText, { color: urgencyColor }]}>{request.urgencyName}</Text>
          </View>
          <Text style={[styles.service, { color: colors.foreground }]}>{request.serviceName}</Text>
        </View>
      </View>

      <View style={styles.areaRow}>
        <Feather name="map-pin" size={13} color={colors.primary} />
        <Text style={[styles.area, { color: colors.primary }]}>{request.area}</Text>
      </View>

      <Text style={[styles.description, { color: colors.foreground }]} numberOfLines={showDetails ? undefined : 2}>
        {request.description}
      </Text>

      {showDetails && request.photoUri ? (
        <Pressable style={styles.photoWrap} onPress={() => setViewerOpen(true)}>
          <Image source={{ uri: request.photoUri }} style={styles.photo} contentFit="cover" />
          <View style={styles.photoBadge}>
            <Feather name="maximize-2" size={11} color="#fff" />
            <Text style={styles.photoBadgeText}>اضغط للتكبير</Text>
          </View>
        </Pressable>
      ) : null}

      {showDetails ? (
        <View style={[styles.unlockedBox, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '30' }]}>
          {isPaidPlan && !unlocked && (
            <View style={styles.paidBadge}>
              <Feather name="star" size={11} color="#F59E0B" />
              <Text style={[styles.paidBadgeText, { color: '#92400E' }]}>خطة مدفوعة</Text>
            </View>
          )}
          <View style={styles.contactRow}>
            <Feather name="user" size={14} color={colors.primary} />
            <Text style={[styles.customerNameStrong, { color: colors.primary }]}>{request.customerName}</Text>
          </View>
          <View style={styles.contactRow}>
            <Feather name="message-circle" size={13} color={colors.mutedForeground} />
            <Text style={[styles.contactHint, { color: colors.mutedForeground }]}>
              تواصل مع العميل من خلال الدردشة بعد قبول عرضك
            </Text>
          </View>
          <Text style={[styles.requestDate, { color: colors.mutedForeground }]}>
            تاريخ الطلب: {new Date(request.createdAt).toLocaleDateString('ar-EG')}
          </Text>
        </View>
      ) : isPaidPlan ? null : (
        <Pressable
          onPress={handleUnlock}
          style={({ pressed }) => [
            styles.unlockBtn,
            { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Feather name="unlock" size={15} color="#fff" />
              <Text style={styles.unlockText}>اكشف البيانات – 5 جنيه</Text>
            </>
          )}
        </Pressable>
      )}

      {!isPaidPlan && !unlocked && (
        <Pressable
          onPress={() => router.push('/(tabs)/profile')}
          style={[styles.upgradeHint, { backgroundColor: colors.muted + '80', borderColor: colors.border }]}
        >
          <Feather name="lock" size={12} color={colors.mutedForeground} />
          <Text style={[styles.upgradeText, { color: colors.mutedForeground }]}>
            اشترك في الخطة المدفوعة لكشف بيانات العميل مجاناً
          </Text>
          <Feather name="chevron-left" size={12} color={colors.mutedForeground} />
        </Pressable>
      )}

      <ImageViewerModal uri={request.photoUri || null} visible={viewerOpen} onClose={() => setViewerOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 14, borderWidth: 1.5, padding: 14, marginBottom: 10, gap: 8 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  topLeft: { gap: 4, alignItems: 'flex-start' },
  topRight: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  service: { fontSize: 15, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  urgencyBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  urgencyText: { fontSize: 11, fontFamily: 'Cairo_600SemiBold' },
  time: { fontSize: 11, fontFamily: 'Cairo_400Regular' },
  offerCountBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8, borderWidth: 1 },
  offerCountText: { fontSize: 10, fontFamily: 'Cairo_600SemiBold', color: '#6366F1' },
  areaRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  area: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', textAlign: 'right' },
  description: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'right', lineHeight: 20 },
  photoWrap: { borderRadius: 10, overflow: 'hidden', position: 'relative' },
  photo: { width: '100%', height: 160, borderRadius: 10 },
  photoBadge: { position: 'absolute', bottom: 8, right: 8, flexDirection: 'row-reverse', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  photoBadgeText: { color: '#fff', fontSize: 10, fontFamily: 'Cairo_600SemiBold' },
  unlockedBox: { borderRadius: 10, borderWidth: 1, padding: 10, gap: 4 },
  paidBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, alignSelf: 'flex-end', marginBottom: 4 },
  paidBadgeText: { fontSize: 11, fontFamily: 'Cairo_600SemiBold' },
  contactRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  customerNameStrong: { fontSize: 14, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  contactHint: { flex: 1, fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  requestDate: { fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  unlockBtn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 10, paddingVertical: 10 },
  unlockText: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_700Bold' },
  upgradeHint: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, borderRadius: 8, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 7 },
  upgradeText: { flex: 1, fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
});
