import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Pressable, StyleSheet, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import NavigationMapView from '@/components/NavigationMapView';
import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';

function getDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function NavigationScreen() {
  const { requestId } = useLocalSearchParams<{ requestId: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { requests, user, workers, conversations, updateJobStage, sendMessage } = useApp();

  const [workerLat, setWorkerLat] = useState<number | undefined>();
  const [workerLng, setWorkerLng] = useState<number | undefined>();
  const [updatingStage, setUpdatingStage] = useState(false);

  const locationSubRef = useRef<Location.LocationSubscription | null>(null);

  const req = requests.find(r => r.id === requestId);
  const conv = conversations.find(c => c.requestId === requestId);
  const myWorker = user ? workers.find(w => w.userId === user.id) : undefined;

  const customerLat = req?.customerLat;
  const customerLng = req?.customerLng;
  const customerName = req?.customerName || 'العميل';

  const distance = (workerLat != null && workerLng != null && customerLat != null && customerLng != null)
    ? getDistance(workerLat, workerLng, customerLat, customerLng)
    : undefined;

  const etaMin = distance != null ? Math.round((distance / 30) * 60) : undefined;

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setWorkerLat(loc.coords.latitude);
      setWorkerLng(loc.coords.longitude);
      locationSubRef.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, distanceInterval: 20 },
        (pos) => {
          setWorkerLat(pos.coords.latitude);
          setWorkerLng(pos.coords.longitude);
        }
      );
    })();
    return () => { locationSubRef.current?.remove(); };
  }, []);

  if (!req || customerLat == null || customerLng == null) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Feather name="alert-circle" size={48} color={colors.mutedForeground} />
        <Text style={[styles.errorText, { color: colors.mutedForeground }]}>
          لا يوجد موقع مشارك لهذا الطلب
        </Text>
        <Pressable onPress={() => router.back()} style={[styles.backBtnLarge, { backgroundColor: colors.primary }]}>
          <Text style={styles.backBtnLargeText}>رجوع</Text>
        </Pressable>
      </View>
    );
  }

  const jobStage = req.jobStage;
  const canStartTrip = jobStage === 'hired';
  const canMarkArrived = jobStage === 'on_the_way';
  const isCompleted = jobStage === 'done' || jobStage === 'review' || jobStage === 'started';

  async function handleStartTrip() {
    if (!req || updatingStage) return;
    setUpdatingStage(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await updateJobStage(req.id, 'on_the_way');
    if (conv && user) await sendMessage(conv.id, user.id, user.name, '🚗 أنا في الطريق إليك');
    setUpdatingStage(false);
  }

  async function handleMarkArrived() {
    if (!req || updatingStage) return;
    setUpdatingStage(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await updateJobStage(req.id, 'arrived');
    if (conv && user) await sendMessage(conv.id, user.id, user.name, '📍 وصلت موقعك');
    setUpdatingStage(false);
    router.back();
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8, backgroundColor: colors.primary }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Feather name="chevron-right" size={24} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>الملاحة إلى العميل</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Map fills remaining space */}
      <View style={styles.mapContainer}>
        <NavigationMapView
          customerLat={customerLat}
          customerLng={customerLng}
          workerLat={workerLat}
          workerLng={workerLng}
          distance={distance}
          customerName={customerName}
        />
      </View>

      {/* Bottom info sheet */}
      <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border, paddingBottom: insets.bottom + 12 }]}>
        {/* Customer info */}
        <View style={styles.sheetRow}>
          <View style={[styles.destDot, { backgroundColor: colors.primary }]} />
          <View style={styles.sheetTextBlock}>
            <Text style={[styles.sheetLabel, { color: colors.mutedForeground }]}>وجهتك</Text>
            <Text style={[styles.sheetValue, { color: colors.foreground }]}>{customerName}</Text>
          </View>
        </View>

        {/* Distance + ETA */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: colors.background }]}>
            <Feather name="map-pin" size={18} color={colors.primary} />
            <Text style={[styles.statValue, { color: colors.foreground }]}>
              {distance != null
                ? (distance < 1 ? `${Math.round(distance * 1000)} م` : `${distance.toFixed(1)} كم`)
                : '—'}
            </Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>المسافة</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.background }]}>
            <Feather name="clock" size={18} color={colors.accent} />
            <Text style={[styles.statValue, { color: colors.foreground }]}>
              {etaMin != null ? `${etaMin} د` : '—'}
            </Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>الوقت المتوقع</Text>
          </View>
        </View>

        {/* Location loading indicator */}
        {workerLat == null && (
          <View style={styles.locatingRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.locatingText, { color: colors.mutedForeground }]}>جاري تحديد موقعك...</Text>
          </View>
        )}

        {/* Action buttons */}
        {canStartTrip && (
          <Pressable
            onPress={handleStartTrip}
            disabled={updatingStage}
            style={[styles.actionBtn, { backgroundColor: colors.primary, opacity: updatingStage ? 0.6 : 1 }]}
          >
            {updatingStage
              ? <ActivityIndicator size="small" color="#fff" />
              : <Feather name="navigation" size={20} color="#fff" />}
            <Text style={styles.actionBtnText}>ابدأ الطريق</Text>
          </Pressable>
        )}

        {canMarkArrived && (
          <Pressable
            onPress={handleMarkArrived}
            disabled={updatingStage}
            style={[styles.actionBtn, { backgroundColor: '#22C55E', opacity: updatingStage ? 0.6 : 1 }]}
          >
            {updatingStage
              ? <ActivityIndicator size="small" color="#fff" />
              : <Feather name="map-pin" size={20} color="#fff" />}
            <Text style={styles.actionBtnText}>وصلت الموقع</Text>
          </Pressable>
        )}

        {isCompleted && (
          <View style={[styles.completedBanner, { backgroundColor: '#F0FDF4', borderColor: '#22C55E' }]}>
            <Feather name="check-circle" size={18} color="#22C55E" />
            <Text style={[styles.completedText, { color: '#22C55E' }]}>
              {jobStage === 'review' ? 'انتهيت من الشغل' : jobStage === 'started' ? 'بدأت الشغل' : 'تم الإنجاز'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  errorText: { fontSize: 15, fontFamily: 'Cairo_400Regular', textAlign: 'center' },
  backBtnLarge: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  backBtnLargeText: { color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 15 },
  header: {
    flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 14, gap: 10,
  },
  backBtn: { padding: 4 },
  headerTitle: { flex: 1, color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 16, textAlign: 'center' },
  headerRight: { width: 32 },
  mapContainer: { flex: 1 },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    padding: 16,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  sheetRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
  destDot: { width: 12, height: 12, borderRadius: 6 },
  sheetTextBlock: { flex: 1, alignItems: 'flex-end' },
  sheetLabel: { fontSize: 11, fontFamily: 'Cairo_400Regular' },
  sheetValue: { fontSize: 16, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  statsRow: { flexDirection: 'row-reverse', gap: 10 },
  statCard: { flex: 1, borderRadius: 12, padding: 12, alignItems: 'center', gap: 4 },
  statValue: { fontSize: 18, fontFamily: 'Cairo_700Bold' },
  statLabel: { fontSize: 11, fontFamily: 'Cairo_400Regular' },
  locatingRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, justifyContent: 'center' },
  locatingText: { fontSize: 13, fontFamily: 'Cairo_400Regular' },
  actionBtn: {
    flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 10,
    borderRadius: 14, paddingVertical: 15, paddingHorizontal: 20,
  },
  actionBtnText: { color: '#fff', fontSize: 16, fontFamily: 'Cairo_700Bold' },
  completedBanner: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 8,
    borderRadius: 12, borderWidth: 1, padding: 12, justifyContent: 'center',
  },
  completedText: { fontSize: 14, fontFamily: 'Cairo_700Bold' },
});
