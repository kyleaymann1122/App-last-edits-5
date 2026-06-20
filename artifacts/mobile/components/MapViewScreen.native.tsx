import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated, ActivityIndicator, Modal, PanResponder, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT, type Region } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SERVICES } from '@/constants/data';
import { ServiceRequest, Worker, useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';

const CAIRO = { latitude: 30.0444, longitude: 31.2357, latitudeDelta: 0.3, longitudeDelta: 0.3 };
const COMPACT = 180;
const EXPANDED = 420;

interface Sheet {
  type: 'worker' | 'request';
  data: Worker | ServiceRequest;
}

// Animated pulse ring for worker markers
function PulseMarker({ color, iconName }: { color: string; iconName: string }) {
  const scale1 = useRef(new Animated.Value(1)).current;
  const opacity1 = useRef(new Animated.Value(0.6)).current;
  const scale2 = useRef(new Animated.Value(1)).current;
  const opacity2 = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const pulse1 = Animated.loop(
      Animated.parallel([
        Animated.timing(scale1, { toValue: 1.8, duration: 1800, useNativeDriver: true }),
        Animated.timing(opacity1, { toValue: 0, duration: 1800, useNativeDriver: true }),
      ])
    );
    const pulse2 = Animated.loop(
      Animated.sequence([
        Animated.delay(600),
        Animated.parallel([
          Animated.timing(scale2, { toValue: 2.2, duration: 1800, useNativeDriver: true }),
          Animated.timing(opacity2, { toValue: 0, duration: 1800, useNativeDriver: true }),
        ]),
      ])
    );
    pulse1.start();
    pulse2.start();
    return () => { pulse1.stop(); pulse2.stop(); };
  }, []);

  return (
    <View style={markerStyles.wrap}>
      <Animated.View style={[markerStyles.ring, { borderColor: color, transform: [{ scale: scale1 }], opacity: opacity1 }]} />
      <Animated.View style={[markerStyles.ring2, { borderColor: color, transform: [{ scale: scale2 }], opacity: opacity2 }]} />
      <View style={[markerStyles.icon, { backgroundColor: color }]}>
        <Feather name={iconName as any} size={18} color="#fff" />
      </View>
      <View style={[markerStyles.tail, { backgroundColor: color }]} />
    </View>
  );
}

const markerStyles = StyleSheet.create({
  wrap: { width: 50, height: 58, alignItems: 'center' },
  ring: { position: 'absolute', top: 3, width: 44, height: 44, borderRadius: 22, borderWidth: 2 },
  ring2: { position: 'absolute', top: 3, width: 44, height: 44, borderRadius: 22, borderWidth: 1.5 },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 4 },
  tail: { width: 8, height: 8, borderRadius: 4, marginTop: 2 },
});

function Avatar({ name, bg }: { name: string; bg: string }) {
  const initials = name.split(' ').slice(0, 2).map(n => n[0]).join('');
  return (
    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 13 }}>{initials}</Text>
    </View>
  );
}

export default function MapViewScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { workers, requests, user, getOrCreateConversation, sendOffer, getWorkerAvatarUri } = useApp();
  const { t, isRTL } = useLanguage();
  const mapRef = useRef<MapView>(null);

  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const sheetHeight = useRef(new Animated.Value(COMPACT)).current;
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [region, setRegion] = useState<Region>(CAIRO);

  const [sendingOffer, setSendingOffer] = useState(false);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [offerLoading, setOfferLoading] = useState(false);

  const bottomPad = insets.bottom;

  const isCustomer = user?.role === 'customer';
  const isWorker = user?.role === 'worker';
  const isAdmin = user?.role === 'admin';
  const myWorker = isWorker ? workers.find(w => w.userId === user.id) : null;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dy) > 8 && Math.abs(gs.dy) > Math.abs(gs.dx),
      onPanResponderRelease: (_, gs) => {
        if (gs.dy < -40) {
          Animated.spring(sheetHeight, { toValue: EXPANDED, useNativeDriver: false, tension: 60, friction: 12 }).start();
          setSheetExpanded(true);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } else if (gs.dy > 40) {
          Animated.spring(sheetHeight, { toValue: COMPACT, useNativeDriver: false, tension: 60, friction: 12 }).start();
          setSheetExpanded(false);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      },
    })
  ).current;

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        setUserLocation({ lat: loc.coords.latitude, lng: loc.coords.longitude });
        mapRef.current?.animateToRegion(
          { latitude: loc.coords.latitude, longitude: loc.coords.longitude, latitudeDelta: 0.15, longitudeDelta: 0.15 },
          800,
        );
      }
    })();
  }, []);

  const visibleWorkers = (isCustomer || isAdmin || !user)
    ? workers.filter(w => w.approved && !w.blocked && w.isSubscribed && w.lat && w.lng)
    : [];

  const visibleRequests = (isWorker || isAdmin)
    ? requests.filter(r => r.status === 'pending' && r.lat && r.lng)
    : [];

  const workerClusters = useMemo(() => {
    const cell = Math.max(region.latitudeDelta / 8, 0.0002);
    const groups = new Map<string, Worker[]>();
    for (const w of visibleWorkers) {
      const key = `${Math.floor(w.lat! / cell)}_${Math.floor(w.lng! / cell)}`;
      const arr = groups.get(key);
      if (arr) arr.push(w);
      else groups.set(key, [w]);
    }
    return Array.from(groups.values()).map(group => ({
      id: group.map(w => w.id).join('-'),
      lat: group.reduce((s, w) => s + w.lat!, 0) / group.length,
      lng: group.reduce((s, w) => s + w.lng!, 0) / group.length,
      workers: group,
    }));
  }, [visibleWorkers, region.latitudeDelta]);

  function zoomToCluster(lat: number, lng: number) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    mapRef.current?.animateToRegion(
      { latitude: lat, longitude: lng, latitudeDelta: Math.max(region.latitudeDelta / 2.5, 0.01), longitudeDelta: Math.max(region.longitudeDelta / 2.5, 0.01) },
      400,
    );
  }

  function openWorker(worker: Worker) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSheet({ type: 'worker', data: worker });
    setSheetExpanded(false);
    sheetHeight.setValue(COMPACT);
  }

  function openRequest(req: ServiceRequest) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSheet({ type: 'request', data: req });
    setSheetExpanded(false);
    sheetHeight.setValue(COMPACT);
  }

  function closeSheet() { setSheet(null); setSheetExpanded(false); }

  function goToUserLocation() {
    if (!userLocation) return;
    mapRef.current?.animateToRegion(
      { latitude: userLocation.lat, longitude: userLocation.lng, latitudeDelta: 0.08, longitudeDelta: 0.08 },
      500,
    );
  }

  async function handleMessageWorker(worker: Worker) {
    if (!user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const conv = await getOrCreateConversation(user.id, user.name, worker.userId, worker.name);
    closeSheet();
    router.push(`/chat/${conv.id}` as any);
  }

  async function handleSendOffer() {
    if (!myWorker || !sheet || sheet.type !== 'request' || !offerPrice.trim()) return;
    const req = sheet.data as ServiceRequest;
    setOfferLoading(true);
    await sendOffer({
      requestId: req.id,
      workerId: myWorker.id,
      workerName: myWorker.name,
      workerRating: myWorker.rating,
      workerReviewCount: myWorker.reviewCount,
      price: parseFloat(offerPrice),
      message: offerMessage.trim() || `مرحباً، أقدر أساعدك في ${req.serviceName} بسعر ${offerPrice} جنيه.`,
    });
    setOfferLoading(false);
    setSendingOffer(false);
    setOfferPrice('');
    setOfferMessage('');
    closeSheet();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_DEFAULT}
        initialRegion={CAIRO}
        showsUserLocation
        showsMyLocationButton={false}
        onRegionChangeComplete={setRegion}
      >
        {/* Worker markers — service icon with animated pulse rings */}
        {workerClusters.map(cluster => {
          if (cluster.workers.length > 1) {
            return (
              <Marker
                key={cluster.id}
                coordinate={{ latitude: cluster.lat, longitude: cluster.lng }}
                onPress={() => zoomToCluster(cluster.lat, cluster.lng)}
                anchor={{ x: 0.5, y: 0.5 }}
                tracksViewChanges={false}
              >
                <View style={[styles.clusterBubble, { backgroundColor: colors.primary }]}>
                  <Feather name="users" size={14} color="#fff" />
                  <Text style={styles.clusterCount}>{cluster.workers.length}</Text>
                </View>
              </Marker>
            );
          }
          const worker = cluster.workers[0];
          const svc = SERVICES.find(s => s.id === worker.service);
          const iconName = (svc?.icon || 'tool') as string;
          const iconColor = svc?.color || colors.primary;
          return (
            <Marker
              key={worker.id}
              coordinate={{ latitude: worker.lat!, longitude: worker.lng! }}
              onPress={() => openWorker(worker)}
              anchor={{ x: 0.5, y: 0.85 }}
              tracksViewChanges
            >
              <PulseMarker color={iconColor} iconName={iconName} />
            </Marker>
          );
        })}

        {/* Customer request markers */}
        {visibleRequests.map(req => {
          const svc = SERVICES.find(s => s.id === req.service);
          return (
            <Marker
              key={req.id}
              coordinate={{ latitude: req.lat!, longitude: req.lng! }}
              onPress={() => openRequest(req)}
              anchor={{ x: 0.5, y: 0.85 }}
              tracksViewChanges={false}
            >
              <View style={styles.requestMarkerWrap}>
                <View style={[styles.requestPin, { backgroundColor: '#F59E0B' }]}>
                  <Feather name={(svc?.icon as any) || 'alert-circle'} size={15} color="#fff" />
                </View>
                <View style={[styles.requestPinTail, { backgroundColor: '#F59E0B' }]} />
              </View>
            </Marker>
          );
        })}
      </MapView>

      {/* Role banner */}
      {isCustomer && (
        <View style={[styles.roleBanner, { top: insets.top + 8, backgroundColor: colors.primary + 'EE' }]}>
          <Feather name="users" size={13} color="#fff" />
          <Text style={styles.roleBannerText}>
            {visibleWorkers.length > 0 ? `${visibleWorkers.length} حرفي متاح قريب منك` : 'لا يوجد حرفيين متاحين حالياً'}
          </Text>
        </View>
      )}

      {isWorker && (
        <View style={[styles.roleBanner, { top: insets.top + 8, backgroundColor: '#F59E0BEE' }]}>
          <Feather name="tool" size={13} color="#fff" />
          <Text style={styles.roleBannerText}>طلبات العملاء القريبة منك</Text>
        </View>
      )}

      {/* My location button */}
      <View style={[styles.myLocBtn, { bottom: (sheet ? COMPACT + 24 : 24) + bottomPad }]}>
        <Pressable onPress={goToUserLocation} style={[styles.fabBtn, { backgroundColor: colors.card }]}>
          <Feather name="navigation" size={20} color={colors.primary} />
        </Pressable>
      </View>

      {/* Bottom sheet */}
      {sheet && (
        <Animated.View style={[styles.sheet, { backgroundColor: colors.card, paddingBottom: bottomPad + 12, height: sheetHeight }]}>
          <View {...panResponder.panHandlers} style={styles.sheetHandleArea}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
            <Text style={[styles.swipeHint, { color: colors.mutedForeground }]}>
              {sheetExpanded ? '▼ اسحب للأسفل' : '▲ اسحب للأعلى'}
            </Text>
          </View>
          <Pressable onPress={closeSheet} style={styles.sheetClose}>
            <Feather name="x" size={20} color={colors.mutedForeground} />
          </Pressable>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetScrollContent}>
            {sheet.type === 'worker' ? (
              <WorkerSheetContent
                worker={sheet.data as Worker}
                colors={colors}
                user={user}
                onViewProfile={() => { closeSheet(); router.push(`/worker/${(sheet.data as Worker).id}` as any); }}
                onMessage={() => handleMessageWorker(sheet.data as Worker)}
              />
            ) : (
              <RequestSheetContent
                req={sheet.data as ServiceRequest}
                colors={colors}
                isWorker={!!isWorker}
                isPaid={myWorker?.plan === 'paid' || myWorker?.isSubscribed}
                onSendOffer={() => setSendingOffer(true)}
              />
            )}
          </ScrollView>
        </Animated.View>
      )}

      {/* Offer modal */}
      <Modal visible={sendingOffer} transparent animationType="slide" onRequestClose={() => setSendingOffer(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.offerModal, { backgroundColor: colors.card }]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>أرسل عرض للطلب</Text>
            {sheet?.type === 'request' && (
              <View style={[styles.reqPreview, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <Text style={[styles.reqPreviewSvc, { color: colors.primary }]}>{(sheet.data as ServiceRequest).serviceName}</Text>
                <Text style={[styles.reqPreviewArea, { color: colors.mutedForeground }]}>{(sheet.data as ServiceRequest).area}</Text>
              </View>
            )}
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.foreground }]}>السعر المقترح (جنيه)</Text>
              <TextInput
                value={offerPrice}
                onChangeText={setOfferPrice}
                placeholder="مثال: 200"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
                style={[styles.fieldInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                textAlign="right"
              />
            </View>
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.foreground }]}>رسالة للعميل (اختياري)</Text>
              <TextInput
                value={offerMessage}
                onChangeText={setOfferMessage}
                placeholder="عرّف بنفسك وخبرتك..."
                placeholderTextColor={colors.mutedForeground}
                multiline numberOfLines={3}
                style={[styles.fieldTextarea, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                textAlign="right"
                textAlignVertical="top"
              />
            </View>
            <View style={styles.modalActions}>
              <Pressable onPress={() => setSendingOffer(false)} style={[styles.cancelBtn, { borderColor: colors.border }]}>
                <Text style={[styles.cancelText, { color: colors.mutedForeground }]}>إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={handleSendOffer}
                disabled={!offerPrice.trim() || offerLoading}
                style={[styles.confirmBtn, { backgroundColor: offerPrice.trim() ? colors.primary : colors.muted, flex: 2 }]}
              >
                {offerLoading ? <ActivityIndicator size="small" color="#fff" /> : (
                  <>
                    <Feather name="send" size={15} color="#fff" />
                    <Text style={styles.confirmText}>إرسال العرض</Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function WorkerSheetContent({ worker, colors, user, onViewProfile, onMessage }: {
  worker: Worker; colors: any; user: any; onViewProfile: () => void; onMessage: () => void;
}) {
  const svc = SERVICES.find(s => s.id === worker.service);
  const isCustomer = user?.role === 'customer';

  return (
    <View style={styles.sheetContent}>
      <View style={styles.sheetRow}>
        <View style={styles.sheetRight}>
          <View style={[styles.sheetServiceIcon, { backgroundColor: (svc?.color || '#1A6B3C') + '20' }]}>
            <Feather name={(svc?.icon as any) || 'tool'} size={22} color={svc?.color || '#1A6B3C'} />
          </View>
          <View style={styles.sheetInfo}>
            <View style={styles.sheetNameRow}>
              {worker.idVerified && <Feather name="shield" size={13} color="#22C55E" />}
              {worker.verified && <Feather name="check-circle" size={13} color="#1A6B3C" />}
              <Text style={[styles.sheetName, { color: colors.foreground }]}>{worker.name}</Text>
            </View>
            <View style={[styles.sheetBadge, { backgroundColor: (svc?.color || '#1A6B3C') + '20' }]}>
              <Feather name={(svc?.icon as any) || 'tool'} size={11} color={svc?.color || '#1A6B3C'} />
              <Text style={[styles.sheetBadgeText, { color: svc?.color || '#1A6B3C' }]}>{worker.serviceName}</Text>
            </View>
          </View>
        </View>
        <View style={[styles.ratingBadge, { backgroundColor: '#FEF3C7' }]}>
          <Feather name="star" size={13} color="#F59E0B" />
          <Text style={styles.ratingBadgeText}>{worker.rating > 0 ? worker.rating.toFixed(1) : 'جديد'}</Text>
        </View>
      </View>

      <View style={[styles.sheetDivider, { backgroundColor: colors.border }]} />

      <View style={styles.sheetStats}>
        <View style={styles.sheetStat}>
          <Feather name="clock" size={14} color={colors.mutedForeground} />
          <Text style={[styles.sheetStatText, { color: colors.mutedForeground }]}>{worker.experience} سنة خبرة</Text>
        </View>
        <View style={styles.sheetStat}>
          <Feather name="dollar-sign" size={14} color={colors.mutedForeground} />
          <Text style={[styles.sheetStatText, { color: colors.mutedForeground }]}>{worker.priceMin}–{worker.priceMax} جنيه</Text>
        </View>
        <View style={styles.sheetStat}>
          <Feather name="map-pin" size={14} color={colors.mutedForeground} />
          <Text style={[styles.sheetStatText, { color: colors.mutedForeground }]}>{worker.areas.slice(0, 2).join('، ')}</Text>
        </View>
      </View>

      {worker.bio ? (
        <Text style={[styles.sheetBio, { color: colors.foreground }]} numberOfLines={3}>{worker.bio}</Text>
      ) : null}

      <View style={styles.sheetCtas}>
        <Pressable onPress={onViewProfile} style={[styles.sheetCtaBtn, { backgroundColor: colors.primary }]}>
          <Feather name="user" size={15} color="#fff" />
          <Text style={styles.sheetCtaText}>عرض الملف</Text>
        </Pressable>
        {isCustomer && (
          <Pressable onPress={onMessage} style={[styles.sheetCtaBtn, { backgroundColor: '#6366F1' }]}>
            <Feather name="message-circle" size={15} color="#fff" />
            <Text style={styles.sheetCtaText}>أرسل رسالة</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function RequestSheetContent({ req, colors, isWorker, isPaid, onSendOffer }: {
  req: ServiceRequest; colors: any; isWorker: boolean; isPaid?: boolean | null; onSendOffer: () => void;
}) {
  const svc = SERVICES.find(s => s.id === req.service);
  const urgencyColor = req.urgency === 'urgent' ? '#E53935' : req.urgency === 'today' ? '#F59E0B' : '#27AE60';

  return (
    <View style={styles.sheetContent}>
      <View style={styles.sheetRow}>
        <View style={styles.sheetRight}>
          <View style={[styles.sheetServiceIcon, { backgroundColor: (svc?.color || '#F59E0B') + '20' }]}>
            <Feather name={(svc?.icon as any) || 'tool'} size={22} color={svc?.color || '#F59E0B'} />
          </View>
          <View style={styles.sheetInfo}>
            <Text style={[styles.sheetName, { color: colors.foreground }]}>{req.serviceName}</Text>
            <View style={styles.sheetNameRow}>
              <Feather name="map-pin" size={11} color={colors.mutedForeground} />
              <Text style={[styles.sheetBadgeText, { color: colors.mutedForeground }]}>{req.area}</Text>
            </View>
          </View>
        </View>
        <View style={[styles.urgencyBadge, { backgroundColor: urgencyColor + '20' }]}>
          <Feather name="clock" size={11} color={urgencyColor} />
          <Text style={[styles.urgencyText, { color: urgencyColor }]}>{req.urgencyName}</Text>
        </View>
      </View>

      <View style={[styles.sheetDivider, { backgroundColor: colors.border }]} />
      <Text style={[styles.sheetBio, { color: colors.foreground }]} numberOfLines={4}>{req.description}</Text>

      {isWorker && (
        isPaid ? (
          <Pressable onPress={onSendOffer} style={[styles.sheetCtaBtn, { backgroundColor: colors.primary, flex: 1 }]}>
            <Feather name="send" size={15} color="#fff" />
            <Text style={styles.sheetCtaText}>أرسل عرض</Text>
          </Pressable>
        ) : (
          <View style={[styles.lockedHint, { backgroundColor: colors.muted }]}>
            <Feather name="lock" size={13} color={colors.mutedForeground} />
            <Text style={[styles.lockedText, { color: colors.mutedForeground }]}>اشترك في الخطة المدفوعة لإرسال العروض</Text>
          </View>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  roleBanner: { position: 'absolute', left: 16, right: 16, flexDirection: 'row-reverse', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  roleBannerText: { color: '#fff', fontSize: 12, fontFamily: 'Cairo_600SemiBold', flex: 1, textAlign: 'right' },
  clusterBubble: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 2, borderColor: '#fff' },
  clusterCount: { color: '#fff', fontSize: 13, fontFamily: 'Cairo_700Bold' },
  requestMarkerWrap: { alignItems: 'center' },
  requestPin: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 4 },
  requestPinTail: { width: 8, height: 8, borderRadius: 4, marginTop: 1 },
  myLocBtn: { position: 'absolute', right: 16 },
  fabBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 4, elevation: 4 },
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 16 },
  sheetHandleArea: { alignItems: 'center', paddingVertical: 10, gap: 4 },
  sheetHandle: { width: 40, height: 4, borderRadius: 2 },
  swipeHint: { fontSize: 10, fontFamily: 'Cairo_400Regular' },
  sheetClose: { position: 'absolute', top: 12, left: 16, padding: 4 },
  sheetScrollContent: { paddingBottom: 12 },
  sheetContent: { gap: 12 },
  sheetRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  sheetRight: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, flex: 1 },
  sheetServiceIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  sheetInfo: { flex: 1, gap: 4 },
  sheetNameRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  sheetName: { fontSize: 16, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  sheetBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, alignSelf: 'flex-end' },
  sheetBadgeText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  ratingBadgeText: { fontSize: 13, fontFamily: 'Cairo_700Bold', color: '#92400E' },
  urgencyBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  urgencyText: { fontSize: 11, fontFamily: 'Cairo_600SemiBold' },
  sheetDivider: { height: 1 },
  sheetStats: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 12 },
  sheetStat: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  sheetStatText: { fontSize: 12, fontFamily: 'Cairo_400Regular' },
  sheetBio: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'right', lineHeight: 20 },
  sheetCtas: { flexDirection: 'row-reverse', gap: 10 },
  sheetCtaBtn: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12, paddingVertical: 12 },
  sheetCtaText: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_700Bold' },
  lockedHint: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, padding: 12, borderRadius: 10 },
  lockedText: { fontSize: 12, fontFamily: 'Cairo_400Regular', flex: 1, textAlign: 'right' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  offerModal: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 16 },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#E5E7EB', alignSelf: 'center' },
  modalTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  reqPreview: { borderRadius: 12, borderWidth: 1, padding: 12, gap: 4 },
  reqPreviewSvc: { fontSize: 15, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  reqPreviewArea: { fontSize: 12, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', textAlign: 'right' },
  fieldInput: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, fontFamily: 'Cairo_400Regular' },
  fieldTextarea: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, fontFamily: 'Cairo_400Regular', minHeight: 80 },
  modalActions: { flexDirection: 'row-reverse', gap: 10 },
  cancelBtn: { flex: 1, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 12 },
  cancelText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold' },
  confirmBtn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12, paddingVertical: 12 },
  confirmText: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_700Bold' },
});
