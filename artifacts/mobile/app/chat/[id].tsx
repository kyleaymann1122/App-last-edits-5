import { AntDesign, Feather } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated, FlatList, Modal, Platform,
  Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/Avatar';
import { ImageConfirmModal } from '@/components/ImageConfirmModal';
import { ImageViewerModal } from '@/components/ImageViewerModal';
import { VoiceRecorder } from '@/components/VoiceRecorder';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';
import { assetToPersistableUri } from '@/utils/media';

function MessageStatusIcon({ read, isMe }: { read: boolean; isMe: boolean }) {
  if (!isMe) return null;
  if (read) {
    return (
      <View style={msgStatusStyles.row}>
        <Feather name="check" size={11} color="#60A5FA" />
        <View style={msgStatusStyles.second}><Feather name="check" size={11} color="#60A5FA" /></View>
      </View>
    );
  }
  return (
    <View style={msgStatusStyles.row}>
      <Feather name="check" size={11} color="rgba(255,255,255,0.6)" />
    </View>
  );
}

const msgStatusStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  second: { marginLeft: -6 },
});

function AudioBubble({ uri, duration, isMe }: { uri: string; duration: number; isMe: boolean }) {
  const colors = useColors();
  const [isPlaying, setIsPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [total, setTotal] = useState(duration);
  const soundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    return () => { soundRef.current?.unloadAsync().catch(() => {}); };
  }, []);

  function fmt(s: number) {
    const m = Math.floor(s / 60).toString().padStart(2, '0');
    const sec = Math.floor(s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  }

  async function toggle() {
    if (Platform.OS === 'web') return;
    if (isPlaying && soundRef.current) {
      await soundRef.current.pauseAsync().catch(() => {});
      setIsPlaying(false);
      return;
    }
    try {
      if (!soundRef.current) {
        const { sound } = await Audio.Sound.createAsync({ uri });
        soundRef.current = sound;
      }
      soundRef.current.setOnPlaybackStatusUpdate((status) => {
        if (!status.isLoaded) return;
        setPos(status.positionMillis / 1000);
        setTotal((status.durationMillis || duration * 1000) / 1000);
        if (status.didJustFinish) {
          setIsPlaying(false);
          setPos(0);
          soundRef.current?.setPositionAsync(0);
        }
      });
      await soundRef.current.playAsync();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }

  const progress = total > 0 ? Math.min(pos / total, 1) : 0;
  const trackColor = isMe ? 'rgba(255,255,255,0.3)' : colors.border;
  const fillColor = isMe ? 'rgba(255,255,255,0.9)' : colors.primary;
  const textColor = isMe ? 'rgba(255,255,255,0.85)' : colors.mutedForeground;

  return (
    <View style={audioBubbleStyles.row}>
      <Pressable onPress={toggle} style={[audioBubbleStyles.playBtn, { backgroundColor: isMe ? 'rgba(255,255,255,0.25)' : colors.primary + '20' }]}>
        <Feather name={isPlaying ? 'pause' : 'play'} size={14} color={isMe ? '#fff' : colors.primary} />
      </Pressable>
      <View style={audioBubbleStyles.waveArea}>
        <View style={[audioBubbleStyles.track, { backgroundColor: trackColor }]}>
          <View style={[audioBubbleStyles.fill, { width: `${progress * 100}%`, backgroundColor: fillColor }]} />
        </View>
        <Text style={[audioBubbleStyles.time, { color: textColor }]}>
          {isPlaying ? fmt(pos) : fmt(duration)}
        </Text>
      </View>
      <Feather name="mic" size={13} color={isMe ? 'rgba(255,255,255,0.6)' : colors.mutedForeground} />
    </View>
  );
}

const audioBubbleStyles = StyleSheet.create({
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, minWidth: 160 },
  playBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  waveArea: { flex: 1, gap: 3 },
  track: { height: 3, borderRadius: 2, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 2 },
  time: { fontSize: 10, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
});

function CelebrationView({ onDone, colors }: { onDone: () => void; colors: ReturnType<typeof import('@/hooks/useColors').useColors> }) {
  const starScales = useRef(Array.from({ length: 5 }, () => new Animated.Value(0))).current;
  const iconScale = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const containerOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(iconScale, { toValue: 1, tension: 220, friction: 7, useNativeDriver: false }),
      Animated.parallel(
        starScales.map((scale, i) =>
          Animated.sequence([
            Animated.delay(i * 85),
            Animated.spring(scale, { toValue: 1, tension: 200, friction: 6, useNativeDriver: false }),
          ])
        )
      ),
      Animated.timing(textOpacity, { toValue: 1, duration: 350, useNativeDriver: false }),
      Animated.delay(1100),
      Animated.timing(containerOpacity, { toValue: 0, duration: 500, useNativeDriver: false }),
    ]).start(() => onDone());
  }, []);

  return (
    <Animated.View style={{ opacity: containerOpacity, alignItems: 'center', paddingVertical: 12, gap: 20 }}>
      <Animated.View style={{ transform: [{ scale: iconScale }] }}>
        <View style={[celebStyles.iconCircle, { backgroundColor: '#FEF9EC' }]}>
          <AntDesign name="star" size={40} color="#F59E0B" />
        </View>
      </Animated.View>

      <View style={celebStyles.starsRow}>
        {starScales.map((scale, i) => (
          <Animated.View key={i} style={{ transform: [{ scale }] }}>
            <AntDesign name="star" size={34} color="#F59E0B" />
          </Animated.View>
        ))}
      </View>

      <Animated.View style={{ opacity: textOpacity, alignItems: 'center', gap: 6 }}>
        <Text style={[celebStyles.title, { color: colors.foreground }]}>شكراً على تقييمك الرائع!</Text>
        <Text style={[celebStyles.sub, { color: colors.mutedForeground }]}>
          مساهمتك تساعد الحرفيين الجيدين على النجاح
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const celebStyles = StyleSheet.create({
  iconCircle: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  starsRow: { flexDirection: 'row-reverse', gap: 8, alignItems: 'center' },
  title: { fontSize: 20, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  sub: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'center', lineHeight: 21, paddingHorizontal: 8 },
});

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    user, conversations, getMessages, sendMessage, sendAudioMessage,
    markConversationRead, users, workers, getDraft, setDraft, getWorkerAvatarUri,
    acceptOffer, offers, requests, hireWorker, updateJobStage, shareCustomerLocation,
    stopLocationSharing, sendLocationMessage, completeRequest, addReview, reviews,
  } = useApp();
  const { isRTL } = useLanguage();

  const [input, setInput] = useState('');
  const [viewerImage, setViewerImage] = useState<string | null>(null);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [pendingPhotoUri, setPendingPhotoUri] = useState<string | null>(null);
  const [pendingPhotoLabel, setPendingPhotoLabel] = useState('تأكيد الصورة');
  const [pendingPhotoAction, setPendingPhotoAction] = useState<(() => void) | null>(null);
  const [hiringOffer, setHiringOffer] = useState(false);
  const [showHireModal, setShowHireModal] = useState(false);
  const [updatingStage, setUpdatingStage] = useState(false);
  const [locationDenied, setLocationDenied] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [ratingStars, setRatingStars] = useState(0);
  const [ratingComment, setRatingComment] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);

  const listRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const conv = conversations.find(c => c.id === id);
  const messages = getMessages(id || '');

  const otherIdx = conv ? (conv.participants[0] === user?.id ? 1 : 0) : 0;
  const otherName = conv?.participantNames[otherIdx] || 'محادثة';
  const otherId = conv?.participants[otherIdx] || '';

  const otherWorker = workers.find(w => w.userId === otherId);
  const otherUser = users.find(u => u.id === otherId);
  const otherAvatarUri = otherUser?.profilePicture || (otherWorker ? getWorkerAvatarUri(otherWorker) : undefined);

  const isCustomer = user?.role === 'customer';

  useEffect(() => {
    if (id) setInput(getDraft(id));
  }, [id]);

  useEffect(() => {
    if (id && user) markConversationRead(id, user.id);
  }, [id, messages.length]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: false }), 100);
    }
  }, [messages.length]);

  async function handleSend() {
    if (!input.trim() || !user || !id) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const text = input.trim();
    setInput('');
    setDraft(id, '');
    await sendMessage(id, user.id, user.name, text);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }

  async function handleSendPhoto() {
    if (!user || !id) return;
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const uri = assetToPersistableUri(result.assets[0]);
      setPendingPhotoUri(uri);
      setPendingPhotoLabel('إرسال صورة');
      setPendingPhotoAction(() => async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        await sendMessage(id, user.id, user.name, '', uri);
        setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
        setPendingPhotoUri(null);
      });
    }
  }

  async function handleCamera() {
    if (!user || !id) return;
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const uri = assetToPersistableUri(result.assets[0]);
      setPendingPhotoUri(uri);
      setPendingPhotoLabel('إرسال صورة');
      setPendingPhotoAction(() => async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        await sendMessage(id, user.id, user.name, '', uri);
        setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
        setPendingPhotoUri(null);
      });
    }
  }

  async function handleSendAudio(uri: string, duration: number) {
    if (!user || !id) return;
    await sendAudioMessage(id, user.id, user.name, uri, duration);
    setShowVoiceRecorder(false);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }

  if (!conv) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Feather name="message-circle" size={48} color={colors.mutedForeground} />
        <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>المحادثة غير موجودة</Text>
      </View>
    );
  }

  function formatTime(iso: string) {
    return new Date(iso).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  }

  function formatDate(iso: string) {
    const d = new Date(iso);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) return 'اليوم';
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return 'أمس';
    return d.toLocaleDateString('ar-EG');
  }

  let lastDate = '';
  const hasText = input.trim().length > 0;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={0}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.primary }]}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
            <Feather name={isRTL ? 'chevron-right' : 'chevron-left'} size={24} color="#fff" />
          </Pressable>
          <Pressable
            style={styles.headerCenter}
            onPress={() => { if (isCustomer && otherWorker) router.push(`/worker/${otherWorker.id}` as any); }}
            disabled={!(isCustomer && otherWorker)}
          >
            <Avatar uri={otherAvatarUri} name={otherName} size={38} bg="rgba(255,255,255,0.25)" />
            <View style={styles.headerTextGroup}>
              <Text style={styles.headerName} numberOfLines={1}>{otherName}</Text>
              {otherWorker ? <Text style={styles.headerSub}>{otherWorker.serviceName}</Text> : null}
            </View>
            {isCustomer && otherWorker && (
              <Feather name="chevron-left" size={14} color="rgba(255,255,255,0.7)" />
            )}
          </Pressable>
          <View style={styles.headerActions}>
            {isCustomer && otherWorker && (
              <Pressable onPress={() => router.push(`/worker/${otherWorker.id}` as any)} style={styles.headerActionBtn} hitSlop={8}>
                <Feather name="user" size={20} color="#fff" />
              </Pressable>
            )}
          </View>
        </View>

        {/* Hire / job stages area */}
        {(() => {
          if (!conv.requestId) return null;
          const req = requests.find(r => r.id === conv.requestId);
          if (!req) return null;

          // ── Job stages panel (after hiring) ──────────────────────────
          if (req.status === 'inprogress' && req.jobStage) {
            const stages = [
              { key: 'hired',      label: 'تم التوظيف', icon: 'check-circle' },
              { key: 'on_the_way', label: 'في الطريق',  icon: 'navigation' },
              { key: 'arrived',    label: 'وصل',         icon: 'map-pin' },
              { key: 'started',    label: 'بدأ الشغل',   icon: 'tool' },
              { key: 'review',     label: 'انتهى',       icon: 'star' },
              { key: 'done',       label: 'مكتمل',       icon: 'check' },
            ] as const;
            const currentIdx = stages.findIndex(s => s.key === req.jobStage);
            const ADVANCE: Record<string, string> = {
              hired: 'on_the_way', on_the_way: 'arrived', arrived: 'started', started: 'review',
            };
            const nextKey = req.jobStage ? ADVANCE[req.jobStage] : undefined;

            return (
              <View style={[styles.stagesPanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.stagesDots}>
                  {stages.map((s, i) => {
                    const done = i <= currentIdx;
                    const isLast = i === stages.length - 1;
                    return (
                      <React.Fragment key={s.key}>
                        <View style={[styles.stageDot, { backgroundColor: done ? colors.primary : colors.muted, borderColor: done ? colors.primary : colors.border }]}>
                          <Feather name={s.icon as any} size={9} color={done ? '#fff' : colors.mutedForeground} />
                        </View>
                        {!isLast && (
                          <View style={[styles.stageConnector, { backgroundColor: i < currentIdx ? colors.primary : colors.border }]} />
                        )}
                      </React.Fragment>
                    );
                  })}
                </View>
                <Text style={[styles.stageLabel, { color: colors.primary }]}>{stages[currentIdx]?.label}</Text>

                {/* Worker advances stage */}
                {!isCustomer && nextKey && (
                  <Pressable
                    disabled={updatingStage}
                    onPress={async () => {
                      setUpdatingStage(true);
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                      await updateJobStage(req.id, nextKey as any);
                      const msg = nextKey === 'on_the_way' ? '🚗 أنا في الطريق إليك'
                        : nextKey === 'arrived'   ? '📍 وصلت موقعك'
                        : nextKey === 'started'   ? '🔧 بدأت الشغل'
                        : nextKey === 'review'    ? '✅ انتهيت — بانتظار مراجعتك' : '';
                      if (msg && id && user) await sendMessage(id, user.id, user.name, msg);
                      setUpdatingStage(false);
                    }}
                    style={[styles.stageBtn, { backgroundColor: colors.primary, opacity: updatingStage ? 0.6 : 1 }]}
                  >
                    <Text style={styles.stageBtnText}>
                      {nextKey === 'on_the_way' ? '🚗 أنا في الطريق إليك'
                        : nextKey === 'arrived'  ? '📍 وصلت موقعك'
                        : nextKey === 'started'  ? '🔧 بدأت الشغل'
                        : nextKey === 'review'   ? '✅ طلب مراجعة العميل' : ''}
                    </Text>
                  </Pressable>
                )}

                {/* Customer confirms done */}
                {isCustomer && req.jobStage === 'review' && (
                  <Pressable
                    disabled={updatingStage}
                    onPress={async () => {
                      setUpdatingStage(true);
                      await updateJobStage(req.id, 'done');
                      if (req.hiredWorkerId) await completeRequest(req.id, req.hiredWorkerId);
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                      if (id && user) await sendMessage(id, user.id, user.name, '✅ تم التأكيد — شكراً على خدمتك!');
                      setUpdatingStage(false);
                      const alreadyRated = req.hiredWorkerId ? reviews.some(r => r.workerId === req.hiredWorkerId && r.customerId === user?.id) : false;
                      if (!alreadyRated) {
                        setRatingStars(0);
                        setRatingComment('');
                        setShowRatingModal(true);
                      }
                    }}
                    style={[styles.stageBtn, { backgroundColor: '#22C55E', opacity: updatingStage ? 0.6 : 1 }]}
                  >
                    <Text style={styles.stageBtnText}>✅ تأكيد الإنجاز</Text>
                  </Pressable>
                )}

                {/* Customer: stop-sharing button when location is active */}
                {isCustomer && req.locationShared && (
                  <Pressable
                    onPress={async () => {
                      await stopLocationSharing(req.id);
                      if (id && user) await sendMessage(id, user.id, user.name, '🚫 تم إيقاف مشاركة الموقع');
                    }}
                    style={[styles.stageBtn, { backgroundColor: '#EF4444' }]}
                  >
                    <Feather name="map-pin" size={15} color="#fff" />
                    <Text style={styles.stageBtnText}>إيقاف مشاركة الموقع</Text>
                  </Pressable>
                )}

                {/* Worker: navigate button when customer location is shared */}
                {!isCustomer && req.locationShared && req.customerLat != null && (
                  <Pressable
                    onPress={() => router.push(`/navigation/${req.id}` as any)}
                    style={[styles.stageBtn, { backgroundColor: colors.accent }]}
                  >
                    <Feather name="navigation" size={15} color="#fff" />
                    <Text style={styles.stageBtnText}>افتح الملاحة</Text>
                  </Pressable>
                )}
              </View>
            );
          }

          // ── Hire + share location (offer accepted, not yet hired) ────
          if (isCustomer && otherWorker) {
            const acceptedOffer = conv.offerId
              ? offers.find(o => o.id === conv.offerId && o.status === 'accepted')
              : offers.find(o => o.requestId === conv.requestId && o.workerId === otherWorker.id && o.status === 'accepted');

            if (acceptedOffer && req.status === 'pending') {
              return (
                <Pressable
                  style={[styles.hireBar, { backgroundColor: '#F59E0A' }]}
                  onPress={() => setShowHireModal(true)}
                >
                  <Feather name="map-pin" size={16} color="#fff" />
                  <Text style={styles.hireBarText}>
                    {hiringOffer ? 'جاري التوظيف...' : `شارك موقعك ووظّف ${otherWorker.name.split(' ')[0]} — ${acceptedOffer.price} جنيه`}
                  </Text>
                  {!hiringOffer && <Feather name="chevron-left" size={14} color="rgba(255,255,255,0.8)" />}
                </Pressable>
              );
            }

            // Accept pending offer
            const pendingOffer = offers.find(o =>
              o.requestId === conv.requestId && o.workerId === otherWorker.id && o.status === 'pending'
            );
            if (pendingOffer && req.status === 'pending') {
              return (
                <Pressable
                  style={[styles.hireBar, { backgroundColor: colors.primary }]}
                  onPress={async () => {
                    if (hiringOffer) return;
                    setHiringOffer(true);
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    try { await acceptOffer(pendingOffer.id); } finally { setHiringOffer(false); }
                  }}
                >
                  <Feather name="check-circle" size={16} color="#fff" />
                  <Text style={styles.hireBarText}>
                    {hiringOffer ? 'جاري القبول...' : `قبول عرض ${otherWorker.name.split(' ')[0]} — ${pendingOffer.price} جنيه`}
                  </Text>
                  {!hiringOffer && <Feather name="chevron-left" size={14} color="rgba(255,255,255,0.8)" />}
                </Pressable>
              );
            }
          }

          return null;
        })()}

        {conv.requestId && (
          <View style={[styles.requestContext, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '25' }]}>
            <Feather name="tool" size={13} color={colors.primary} />
            <Text style={[styles.requestContextText, { color: colors.primary }]}>محادثة بخصوص طلب خدمة</Text>
          </View>
        )}

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={m => m.id}
          contentContainerStyle={[styles.list, { paddingBottom: 16 }]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: msg }) => {
            const isMe = msg.senderId === user?.id;
            const msgDate = formatDate(msg.createdAt);
            const showDate = msgDate !== lastDate;
            lastDate = msgDate;
            const isAudio = msg.messageType === 'audio';
            const isImage = msg.messageType === 'image';
            return (
              <>
                {showDate && (
                  <View style={styles.dateDivider}>
                    <View style={[styles.dateLine, { backgroundColor: colors.border }]} />
                    <Text style={[styles.dateText, { color: colors.mutedForeground, backgroundColor: colors.background }]}>{msgDate}</Text>
                    <View style={[styles.dateLine, { backgroundColor: colors.border }]} />
                  </View>
                )}
                <View style={[styles.msgRow, { justifyContent: isMe ? 'flex-start' : 'flex-end' }]}>
                  {!isMe && <Avatar uri={otherAvatarUri} name={otherName} size={28} bg={colors.primary} />}
                  <View style={[
                    styles.bubble,
                    isMe
                      ? { backgroundColor: colors.primary, borderBottomRightRadius: 4 }
                      : { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderBottomLeftRadius: 4 },
                    isImage && styles.imageBubble,
                  ]}>
                    {isImage && msg.imageUri ? (
                      <Pressable style={styles.imageWrap} onPress={() => setViewerImage(msg.imageUri || null)}>
                        <Image source={{ uri: msg.imageUri }} style={styles.msgImage} contentFit="cover" />
                      </Pressable>
                    ) : isAudio && msg.audioUri ? (
                      <AudioBubble uri={msg.audioUri} duration={msg.audioDuration || 0} isMe={isMe} />
                    ) : msg.messageType === 'location' && msg.locationLat != null && msg.locationLng != null ? (
                      (() => {
                        const reqForLoc = conv.requestId ? requests.find(r => r.id === conv.requestId) : undefined;
                        const canNavigate = !isMe && user?.role === 'worker' && reqForLoc;
                        return (
                          <Pressable
                            onPress={() => canNavigate && router.push(`/navigation/${conv.requestId}` as any)}
                            disabled={!canNavigate}
                            style={styles.locationBubble}
                          >
                            <View style={[styles.locationIconRow, { backgroundColor: isMe ? 'rgba(255,255,255,0.15)' : colors.primary + '15' }]}>
                              <Feather name="map-pin" size={20} color={isMe ? '#fff' : colors.primary} />
                              <Text style={[styles.locationTitle, { color: isMe ? '#fff' : colors.foreground }]}>
                                {isMe ? 'موقعي المباشر' : 'موقع العميل'}
                              </Text>
                            </View>
                            {canNavigate && (
                              <View style={[styles.navigationBtn, { backgroundColor: colors.primary }]}>
                                <Feather name="navigation" size={14} color="#fff" />
                                <Text style={styles.navigationBtnText}>ابدأ الملاحة</Text>
                              </View>
                            )}
                          </Pressable>
                        );
                      })()
                    ) : (
                      <Text style={[styles.bubbleText, { color: isMe ? '#fff' : colors.foreground, textAlign: 'right' }]}>
                        {msg.text}
                      </Text>
                    )}
                    <View style={styles.bubbleMeta}>
                      <MessageStatusIcon read={msg.read} isMe={isMe} />
                      <Text style={[styles.bubbleTime, { color: isMe ? 'rgba(255,255,255,0.65)' : colors.mutedForeground }]}>
                        {formatTime(msg.createdAt)}
                      </Text>
                    </View>
                  </View>
                </View>
              </>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyChat}>
              <Feather name="message-circle" size={48} color={colors.muted} />
              <Text style={[styles.emptyChatText, { color: colors.mutedForeground }]}>ابدأ المحادثة مع {otherName}</Text>
            </View>
          }
        />

        {/* Voice Recorder (replaces input bar) */}
        {showVoiceRecorder ? (
          <VoiceRecorder
            onSend={handleSendAudio}
            onCancel={() => setShowVoiceRecorder(false)}
          />
        ) : (
          /* WhatsApp-style input bar */
          <View style={[styles.inputBar, { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: bottomPad + 6 }]}>
            <View style={[styles.pill, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Pressable onPress={() => inputRef.current?.focus()} style={styles.pillIconBtn} hitSlop={6}>
                <Feather name="smile" size={20} color={colors.mutedForeground} />
              </Pressable>
              <TextInput
                ref={inputRef}
                value={input}
                onChangeText={(text) => { setInput(text); if (id) setDraft(id, text); }}
                onFocus={() => setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 250)}
                placeholder="اكتب رسالة..."
                placeholderTextColor={colors.mutedForeground}
                style={[styles.input, { color: colors.foreground }]}
                textAlign="right"
                onSubmitEditing={handleSend}
                returnKeyType="send"
                multiline
              />
              <Pressable onPress={handleSendPhoto} style={styles.pillIconBtn} hitSlop={6}>
                <Feather name="paperclip" size={19} color={colors.mutedForeground} />
              </Pressable>
              <Pressable onPress={handleCamera} style={styles.pillIconBtn} hitSlop={6}>
                <Feather name="camera" size={19} color={colors.mutedForeground} />
              </Pressable>
            </View>
            {hasText ? (
              <Pressable onPress={handleSend} style={[styles.sendBtn, { backgroundColor: colors.primary }]}>
                <Feather name="send" size={20} color="#fff" />
              </Pressable>
            ) : (
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                  setShowVoiceRecorder(true);
                }}
                style={[styles.sendBtn, { backgroundColor: colors.primary }]}
              >
                <Feather name="mic" size={20} color="#fff" />
              </Pressable>
            )}
          </View>
        )}
      </View>

      <ImageViewerModal
        visible={!!viewerImage}
        uri={viewerImage || ''}
        onClose={() => setViewerImage(null)}
      />

      <ImageConfirmModal
        visible={!!pendingPhotoUri}
        imageUri={pendingPhotoUri}
        label={pendingPhotoLabel}
        confirmLabel="أرسل الصورة"
        onConfirm={() => { pendingPhotoAction?.(); }}
        onRetake={() => { setPendingPhotoUri(null); handleSendPhoto(); }}
        onCancel={() => setPendingPhotoUri(null)}
      />

      {/* Hire + Share Location confirmation modal */}
      <Modal visible={showHireModal} transparent animationType="fade" onRequestClose={() => setShowHireModal(false)}>
        <View style={styles.hireModalOverlay}>
          <View style={[styles.hireModalCard, { backgroundColor: colors.card }]}>
            <View style={[styles.hireModalIcon, { backgroundColor: '#FEF3C7' }]}>
              <Feather name="map-pin" size={28} color="#F59E0A" />
            </View>
            <Text style={[styles.hireModalTitle, { color: colors.foreground }]}>تأكيد التوظيف ومشاركة الموقع</Text>
            <Text style={[styles.hireModalSub, { color: colors.mutedForeground }]}>
              سيتم مشاركة موقعك التقريبي مع {otherWorker?.name} ليتمكن من الوصول إليك، وسيبدأ العمل رسمياً.
              {(() => {
                if (!conv?.requestId || !otherWorker) return '';
                const off = conv.offerId
                  ? offers.find(o => o.id === conv.offerId && o.status === 'accepted')
                  : offers.find(o => o.requestId === conv.requestId && o.workerId === otherWorker.id && o.status === 'accepted');
                return off ? `\n\n💰 السعر: ${off.price} جنيه` : '';
              })()}
            </Text>
            <View style={styles.hireModalActions}>
              <Pressable
                onPress={() => setShowHireModal(false)}
                style={[styles.hireModalCancel, { borderColor: colors.border }]}
              >
                <Text style={[styles.hireModalCancelText, { color: colors.mutedForeground }]}>إلغاء</Text>
              </Pressable>
              <Pressable
                disabled={hiringOffer}
                onPress={async () => {
                  if (!conv?.requestId || !otherWorker || hiringOffer) return;
                  setShowHireModal(false);
                  setHiringOffer(true);
                  setLocationDenied(false);
                  try {
                    let lat: number;
                    let lng: number;
                    const { status } = await Location.requestForegroundPermissionsAsync();
                    if (status === 'granted') {
                      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
                      lat = pos.coords.latitude;
                      lng = pos.coords.longitude;
                    } else {
                      setLocationDenied(true);
                      lat = 30.0444 + (Math.random() - 0.5) * 0.02;
                      lng = 31.2357 + (Math.random() - 0.5) * 0.02;
                    }
                    await shareCustomerLocation(conv.requestId, lat, lng);
                    await hireWorker(conv.requestId, otherWorker.id);
                    if (id && user) await sendLocationMessage(id, user.id, user.name, lat, lng);
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  } finally {
                    setHiringOffer(false);
                  }
                }}
                style={[styles.hireModalConfirm, { backgroundColor: '#F59E0A', opacity: hiringOffer ? 0.6 : 1 }]}
              >
                <Feather name="map-pin" size={16} color="#fff" />
                <Text style={styles.hireModalConfirmText}>
                  {hiringOffer ? 'جاري التوظيف...' : 'شارك الموقع ووظّف'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Post-completion Rating Modal */}
      <Modal visible={showRatingModal} transparent animationType="fade" onRequestClose={() => setShowRatingModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.hireModalOverlay}>
          <View style={[styles.ratingModalCard, { backgroundColor: colors.card }]}>
            <View style={[styles.ratingModalIcon, { backgroundColor: '#FEF9EC' }]}>
              <AntDesign name="star" size={32} color="#F59E0B" />
            </View>
            <Text style={[styles.ratingModalTitle, { color: colors.foreground }]}>كيف كانت تجربتك؟</Text>
            <Text style={[styles.ratingModalSub, { color: colors.mutedForeground }]}>
              قيّم الحرفي بعد اكتمال العمل
            </Text>

            {/* Stars row */}
            <View style={styles.ratingStarsRow}>
              {[1, 2, 3, 4, 5].map(s => (
                <Pressable
                  key={s}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setRatingStars(s);
                  }}
                  style={{ padding: 4 }}
                >
                  <AntDesign
                    name="star"
                    size={38}
                    color={s <= ratingStars ? '#F59E0B' : '#E5E7EB'}
                  />
                </Pressable>
              ))}
            </View>

            {/* Optional feedback */}
            <TextInput
              value={ratingComment}
              onChangeText={setRatingComment}
              placeholder="اكتب تعليقاً (اختياري)"
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={3}
              textAlign="right"
              textAlignVertical="top"
              style={[styles.ratingInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
            />

            {/* Actions */}
            <View style={styles.ratingActions}>
              <Pressable
                onPress={() => setShowRatingModal(false)}
                style={[styles.ratingLaterBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.ratingLaterText, { color: colors.mutedForeground }]}>لاحقاً</Text>
              </Pressable>
              <Pressable
                disabled={!ratingStars || submittingRating}
                onPress={async () => {
                  if (!ratingStars || !user) return;
                  const req2 = requests.find(r => conv?.requestId && r.id === conv.requestId);
                  const workerId = req2?.hiredWorkerId;
                  const workerObj = workers.find(w => w.id === workerId);
                  if (!workerId || !workerObj) { setShowRatingModal(false); return; }
                  setSubmittingRating(true);
                  await addReview({
                    workerId,
                    customerId: user.id,
                    customerName: user.name,
                    rating: ratingStars,
                    comment: ratingComment.trim() || '',
                    createdAt: new Date().toISOString().split('T')[0],
                  });
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  setSubmittingRating(false);
                  setShowRatingModal(false);
                }}
                style={[styles.ratingSubmitBtn, { backgroundColor: ratingStars ? colors.primary : colors.muted }]}
              >
                <Text style={styles.ratingSubmitText}>
                  {submittingRating ? '...' : 'إرسال التقييم'}
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hireBar: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 10,
    paddingHorizontal: 16, paddingVertical: 10,
  },
  hireBarText: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_700Bold', flex: 1, textAlign: 'right' },
  header: { flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 12, gap: 8 },
  backBtn: { padding: 4 },
  headerCenter: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  headerTextGroup: { flex: 1, alignItems: 'flex-end' },
  headerName: { color: '#fff', fontSize: 15, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  headerSub: { color: 'rgba(255,255,255,0.75)', fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  headerActions: { flexDirection: 'row-reverse', gap: 6 },
  headerActionBtn: { padding: 4 },
  requestContext: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, padding: 10, paddingHorizontal: 16, borderBottomWidth: 1 },
  requestContextText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', flex: 1, textAlign: 'right' },
  list: { padding: 12 },
  dateDivider: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 12 },
  dateLine: { flex: 1, height: 1 },
  dateText: { fontSize: 11, fontFamily: 'Cairo_400Regular', paddingHorizontal: 8 },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 6 },
  bubble: { maxWidth: '75%', borderRadius: 18, padding: 10, gap: 3 },
  imageBubble: { padding: 4 },
  imageWrap: { borderRadius: 14, overflow: 'hidden' },
  msgImage: { width: 200, height: 150, borderRadius: 14 },
  bubbleText: { fontSize: 14, fontFamily: 'Cairo_400Regular', lineHeight: 22 },
  bubbleMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, justifyContent: 'flex-end' },
  bubbleTime: { fontSize: 10, fontFamily: 'Cairo_400Regular' },
  emptyChat: { alignItems: 'center', paddingVertical: 80, gap: 12 },
  emptyChatText: { fontSize: 14, fontFamily: 'Cairo_400Regular', textAlign: 'center' },
  emptyText: { fontSize: 14, fontFamily: 'Cairo_400Regular', marginTop: 12 },
  inputBar: { flexDirection: 'row-reverse', alignItems: 'flex-end', gap: 8, paddingHorizontal: 10, paddingTop: 8, borderTopWidth: 1 },
  pill: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', gap: 6, borderRadius: 24, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4, minHeight: 46 },
  pillIconBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, fontSize: 14, fontFamily: 'Cairo_400Regular', maxHeight: 100, paddingVertical: 6, paddingHorizontal: 4 },
  sendBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  stagesPanel: {
    borderBottomWidth: 1, paddingHorizontal: 14, paddingVertical: 10, gap: 8,
  },
  stagesDots: { flexDirection: 'row', alignItems: 'center' },
  stageDot: {
    width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5,
  },
  stageConnector: { flex: 1, height: 2 },
  stageLabel: { fontSize: 13, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  stageBtn: {
    flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6,
    borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14,
  },
  stageBtnText: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_700Bold' },
  stageNote: { fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'center' },
  locationBubble: { gap: 8, minWidth: 160 },
  locationIconRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 },
  locationTitle: { fontSize: 13, fontFamily: 'Cairo_700Bold', flex: 1, textAlign: 'right' },
  navigationBtn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12 },
  navigationBtnText: { color: '#fff', fontSize: 12, fontFamily: 'Cairo_700Bold' },
  hireModalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 24,
  },
  hireModalCard: {
    borderRadius: 20, padding: 24, gap: 12, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 12, elevation: 10,
  },
  hireModalIcon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  hireModalTitle: { fontSize: 17, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  hireModalSub: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'center', lineHeight: 20 },
  hireModalActions: { flexDirection: 'row-reverse', gap: 10, width: '100%', marginTop: 4 },
  hireModalCancel: {
    flex: 1, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingVertical: 12,
  },
  hireModalCancelText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold' },
  hireModalConfirm: {
    flex: 2, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderRadius: 12, paddingVertical: 12,
  },
  hireModalConfirmText: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_700Bold' },
  ratingModalCard: {
    borderRadius: 24, padding: 28, gap: 16, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.15, shadowRadius: 16, elevation: 12,
    width: '100%',
  },
  ratingModalIcon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  ratingModalTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  ratingModalSub: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'center', lineHeight: 20, marginTop: -8 },
  ratingStarsRow: { flexDirection: 'row-reverse', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 },
  ratingInput: {
    width: '100%', borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 14, fontFamily: 'Cairo_400Regular', minHeight: 80, textAlign: 'right',
  },
  ratingActions: { flexDirection: 'row-reverse', gap: 10, width: '100%', marginTop: 4 },
  ratingLaterBtn: {
    flex: 1, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingVertical: 12,
  },
  ratingLaterText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold' },
  ratingSubmitBtn: {
    flex: 2, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingVertical: 13,
  },
  ratingSubmitText: { color: '#fff', fontSize: 15, fontFamily: 'Cairo_700Bold' },
});
