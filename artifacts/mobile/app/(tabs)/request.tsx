import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
import { AREAS, AREA_COORDS, SERVICES, URGENCY_OPTIONS, EGYPTIAN_LOCATIONS, searchEgyptianLocations, type EgyptianLocation } from '@/constants/data';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';
import { assetToPersistableUri } from '@/utils/media';

// ─── Worker view: messages/conversations tab ────────────────────────────────

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `${mins} د`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} س`;
  return `${Math.floor(hours / 24)} ي`;
}

function WorkerMessagesView() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, getConversations, getMessages, getUnreadCount, chatMessages } = useApp();
  const { isRTL, t } = useLanguage();

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const myConvs = user ? getConversations(user.id) : [];
  const totalUnread = user ? getUnreadCount(user.id) : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.convHeader, { paddingTop: topPad, backgroundColor: colors.primary }]}>
        <Text style={styles.convHeaderTitle}>{t.messages}</Text>
        {totalUnread > 0 && (
          <View style={styles.convHeaderBadge}>
            <Text style={styles.convHeaderBadgeText}>{totalUnread}</Text>
          </View>
        )}
      </View>

      <FlatList
        data={myConvs}
        keyExtractor={c => c.id}
        contentContainerStyle={[styles.convList, { paddingBottom: 40 + bottomPad }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Feather name="message-circle" size={56} color={colors.muted} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{t.noConversations}</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              {isRTL ? 'بعد إرسال عرض وقبوله، هتقدر تتكلم مع العميل من هنا' : 'After your offer is accepted, you can chat with customers here'}
            </Text>
          </View>
        }
        renderItem={({ item: conv }) => {
          if (!user) return null;
          const otherIdx = conv.participants[0] === user.id ? 1 : 0;
          const otherName = conv.participantNames[otherIdx];
          const initials = otherName.split(' ').slice(0, 2).map((n: string) => n[0]).join('');

          const convMessages = getMessages(conv.id);
          const unreadCount = convMessages.filter(m => m.senderId !== user.id && !m.read).length;
          const lastMsg = convMessages[convMessages.length - 1];

          return (
            <Pressable
              onPress={() => router.push(`/chat/${conv.id}` as any)}
              style={({ pressed }) => [
                styles.convRow,
                { backgroundColor: colors.card, borderColor: unreadCount > 0 ? colors.primary + '40' : colors.border, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <View style={styles.convLeft}>
                {unreadCount > 0 && (
                  <View style={[styles.convUnread, { backgroundColor: colors.primary }]}>
                    <Text style={styles.convUnreadText}>{unreadCount}</Text>
                  </View>
                )}
                <Text style={[styles.convTime, { color: colors.mutedForeground }]}>
                  {conv.lastMessageAt ? timeAgo(conv.lastMessageAt) : ''}
                </Text>
              </View>
              <View style={styles.convCenter}>
                <Text style={[styles.convName, { color: colors.foreground, fontFamily: unreadCount > 0 ? 'Cairo_700Bold' : 'Cairo_600SemiBold' }]}>
                  {otherName}
                </Text>
                <Text style={[styles.convPreview, { color: unreadCount > 0 ? colors.foreground : colors.mutedForeground }]} numberOfLines={1}>
                  {lastMsg
                    ? (lastMsg.senderId === user.id ? (isRTL ? `أنت: ${lastMsg.text || '📷'}` : `You: ${lastMsg.text || '📷'}`) : (lastMsg.text || '📷'))
                    : (conv.requestId ? (isRTL ? 'محادثة بخصوص طلب خدمة' : 'Service request chat') : (isRTL ? 'ابدأ المحادثة' : 'Start chatting'))}
                </Text>
              </View>
              <View style={[styles.convAvatar, { backgroundColor: colors.primary }]}>
                <Text style={styles.convInitials}>{initials}</Text>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

// ─── Customer view: create request ──────────────────────────────────────────

export default function RequestScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, addRequest, workers } = useApp();
  const { isRTL, t } = useLanguage();

  // Worker role: show messages
  if (user?.role === 'worker') {
    return <WorkerMessagesView />;
  }

  return <CustomerRequestView colors={colors} insets={insets} user={user} addRequest={addRequest} isRTL={isRTL} t={t} />;
}

function CustomerRequestView({ colors, insets, user, addRequest, isRTL, t }: any) {
  const [service, setService] = useState('');
  const [area, setArea] = useState(user?.area || '');
  const [areaSearch, setAreaSearch] = useState(user?.area || '');
  const [areaSuggestions, setAreaSuggestions] = useState<EgyptianLocation[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [urgency, setUrgency] = useState('');
  const [description, setDescription] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;
  const selectedService = SERVICES.find(s => s.id === service);
  const selectedUrgency = URGENCY_OPTIONS.find(u => u.id === urgency);

  function handleAreaSearchChange(text: string) {
    setAreaSearch(text);
    setArea('');
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!text.trim() || text.trim().length < 2) {
      setAreaSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    debounceRef.current = setTimeout(() => {
      const results = searchEgyptianLocations(text);
      setAreaSuggestions(results);
      setShowSuggestions(results.length > 0);
    }, 300);
  }

  function selectAreaSuggestion(loc: EgyptianLocation) {
    setArea(loc.nameAr);
    setAreaSearch(loc.nameAr);
    setShowSuggestions(false);
    setAreaSuggestions([]);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  async function useCurrentLocation() {
    setLoadingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLoadingLocation(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      const [geocode] = await Location.reverseGeocodeAsync({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      const areaName = geocode?.district || geocode?.subregion || geocode?.city || geocode?.region || 'موقعي الحالي';
      setArea(areaName);
      setAreaSearch(areaName);
    } catch {
      setArea('موقعي الحالي');
      setAreaSearch('موقعي الحالي');
    } finally {
      setLoadingLocation(false);
    }
  }

  async function pickPhoto() {
    const res = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!res.granted) return;
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.6,
      allowsEditing: true,
      aspect: [4, 3],
      base64: true,
    });
    if (!picked.canceled && picked.assets[0]) {
      setPhotoUri(assetToPersistableUri(picked.assets[0]));
    }
  }

  const canSubmit = service && area && urgency && description.trim();

  async function handleSubmit() {
    if (!canSubmit || !user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);

    const serviceName = SERVICES.find(s => s.id === service)?.name || '';
    const urgencyName = URGENCY_OPTIONS.find(u => u.id === urgency)?.name || '';
    const coords = AREA_COORDS[area];

    await addRequest({
      service,
      serviceName,
      area,
      urgency,
      urgencyName,
      description: description.trim(),
      phone: user.phone || '',
      status: 'pending',
      customerId: user.id,
      customerName: user.name,
      photoUri: photoUri || undefined,
      ...(coords ? { lat: coords.lat, lng: coords.lng } : {}),
    });

    setLoading(false);
    setDone(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => {
      setDone(false);
      setService('');
      setArea('');
      setAreaSearch('');
      setUrgency('');
      setDescription('');
      setPhotoUri(null);
    }, 2500);
  }

  if (done) {
    return (
      <View style={[styles.container, styles.doneCenter, { backgroundColor: colors.background }]}>
        <View style={[styles.doneCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.doneIcon, { backgroundColor: '#22C55E20' }]}>
            <Feather name="check-circle" size={52} color="#22C55E" />
          </View>
          <Text style={[styles.doneTitle, { color: colors.foreground }]}>
            {isRTL ? 'تم إرسال الطلب!' : 'Request Sent!'}
          </Text>
          <Text style={[styles.doneSub, { color: colors.mutedForeground }]}>
            {isRTL ? 'سيتواصل معك الحرفيين قريباً بعروضهم' : 'Workers will contact you soon with their offers'}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={0}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.reqHeader, { paddingTop: topPad, backgroundColor: colors.primary }]}>
          <Text style={styles.reqHeaderTitle}>{isRTL ? 'اطلب خدمة' : 'Request Service'}</Text>
          <Text style={styles.reqHeaderSub}>{isRTL ? 'اوصف اللي محتاجه وهنوصلك بأفضل حرفي' : 'Describe what you need and we\'ll connect you with the best worker'}</Text>
        </View>

        <ScrollView
          contentContainerStyle={[styles.form, { paddingBottom: 40 + bottomPad }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Service */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              {isRTL ? 'نوع الخدمة' : 'Service Type'} <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.serviceRow}>
              {SERVICES.map(svc => (
                <Pressable
                  key={svc.id}
                  onPress={() => { setService(svc.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                  style={[
                    styles.serviceChip,
                    { backgroundColor: service === svc.id ? svc.color : colors.card, borderColor: service === svc.id ? svc.color : colors.border },
                  ]}
                >
                  <Feather name={svc.icon as any} size={15} color={service === svc.id ? '#fff' : svc.color} />
                  <Text style={[styles.serviceChipText, { color: service === svc.id ? '#fff' : colors.foreground }]}>
                    {svc.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* Area with search suggestions */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              {isRTL ? 'المنطقة' : 'Area'} <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <View style={[styles.areaInputWrap, { backgroundColor: colors.card, borderColor: area ? colors.primary : colors.border }]}>
              <Feather name="map-pin" size={16} color={area ? colors.primary : colors.mutedForeground} style={styles.areaIcon} />
              <TextInput
                value={areaSearch}
                onChangeText={handleAreaSearchChange}
                onFocus={() => { if (areaSuggestions.length > 0) setShowSuggestions(true); }}
                placeholder={isRTL ? 'ابحث عن المنطقة...' : 'Search for area...'}
                placeholderTextColor={colors.mutedForeground}
                style={[styles.areaInput, { color: colors.foreground }]}
                textAlign={isRTL ? 'right' : 'left'}
                returnKeyType="search"
              />
              {loadingLocation ? (
                <ActivityIndicator size="small" color={colors.primary} style={styles.areaIcon} />
              ) : (
                <Pressable onPress={useCurrentLocation} style={styles.locationBtn} hitSlop={8}>
                  <Feather name="navigation" size={16} color={colors.primary} />
                </Pressable>
              )}
            </View>

            {area ? (
              <View style={[styles.areaSelected, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '40' }]}>
                <Feather name="check-circle" size={13} color={colors.primary} />
                <Text style={[styles.areaSelectedText, { color: colors.primary }]}>{area}</Text>
              </View>
            ) : null}

            {showSuggestions && areaSuggestions.length > 0 && (
              <View style={[styles.suggestionsBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {areaSuggestions.map((loc) => (
                  <Pressable
                    key={loc.id}
                    onPress={() => selectAreaSuggestion(loc)}
                    style={({ pressed }) => [styles.suggestionRow, { borderBottomColor: colors.border, backgroundColor: pressed ? colors.muted : 'transparent' }]}
                  >
                    <View style={styles.suggestionRight}>
                      <Feather name="map-pin" size={13} color={colors.mutedForeground} />
                      <View style={styles.suggestionText}>
                        <Text style={[styles.suggestionName, { color: colors.foreground }]}>{loc.nameAr}</Text>
                        <Text style={[styles.suggestionSub, { color: colors.mutedForeground }]}>{loc.governorateAr} • {loc.nameEn}</Text>
                      </View>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}

            {!area && !showSuggestions && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickAreas}>
                {AREAS.slice(0, 8).map(a => (
                  <Pressable
                    key={a}
                    onPress={() => { setArea(a); setAreaSearch(a); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                    style={[styles.quickAreaChip, { backgroundColor: colors.card, borderColor: colors.border }]}
                  >
                    <Text style={[styles.quickAreaText, { color: colors.mutedForeground }]}>{a}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </View>

          {/* Urgency */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              {isRTL ? 'مدى الإلحاح' : 'Urgency'} <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <View style={styles.urgencyRow}>
              {URGENCY_OPTIONS.map(u => (
                <Pressable
                  key={u.id}
                  onPress={() => { setUrgency(u.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                  style={[
                    styles.urgencyChip,
                    { backgroundColor: urgency === u.id ? u.color + '20' : colors.card, borderColor: urgency === u.id ? u.color : colors.border },
                  ]}
                >
                  <View style={[styles.urgencyDot, { backgroundColor: u.color }]} />
                  <Text style={[styles.urgencyChipText, { color: urgency === u.id ? u.color : colors.foreground }]}>
                    {u.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Description */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              {isRTL ? 'وصف المشكلة' : 'Description'} <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder={isRTL ? 'اوصف المشكلة بالتفصيل...\nمثلاً: عندي تسريب في الحمام من أسبوع' : 'Describe the issue in detail...\ne.g., I have a leak in the bathroom'}
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={4}
              style={[styles.descInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
              textAlign={isRTL ? 'right' : 'left'}
              textAlignVertical="top"
            />
          </View>

          {/* Photo */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              {isRTL ? 'صورة للمشكلة (اختياري)' : 'Photo (optional)'}
            </Text>
            {photoUri ? (
              <View style={styles.photoPreviewWrap}>
                <Image source={{ uri: photoUri }} style={styles.photoPreview} contentFit="cover" />
                <Pressable
                  onPress={() => setPhotoUri(null)}
                  style={[styles.removePhoto, { backgroundColor: '#EF444490' }]}
                >
                  <Feather name="x" size={16} color="#fff" />
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={pickPhoto}
                style={[styles.photoBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <Feather name="camera" size={22} color={colors.mutedForeground} />
                <Text style={[styles.photoBtnText, { color: colors.mutedForeground }]}>
                  {isRTL ? 'ارفع صورة توضح المشكلة' : 'Upload a photo of the issue'}
                </Text>
              </Pressable>
            )}
          </View>

          {/* Submit */}
          <Pressable
            onPress={handleSubmit}
            disabled={!canSubmit || loading}
            style={({ pressed }) => [
              styles.submitBtn,
              { backgroundColor: canSubmit ? '#22C55E' : colors.muted, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Feather name="send" size={18} color="#fff" />
                <Text style={styles.submitText}>{isRTL ? 'إرسال الطلب' : 'Send Request'}</Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  // Worker messages view
  convHeader: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14, gap: 8 },
  convHeaderTitle: { color: '#fff', fontSize: 20, fontFamily: 'Cairo_700Bold', flex: 1, textAlign: 'right' },
  convHeaderBadge: { backgroundColor: '#EF4444', borderRadius: 12, minWidth: 24, height: 24, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  convHeaderBadgeText: { color: '#fff', fontSize: 11, fontFamily: 'Cairo_700Bold' },
  convList: { padding: 12, gap: 2 },
  emptyWrap: { alignItems: 'center', paddingVertical: 80, gap: 12, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  emptySub: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'center', lineHeight: 22 },
  convRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 8 },
  convAvatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  convInitials: { color: '#fff', fontSize: 16, fontFamily: 'Cairo_700Bold' },
  convCenter: { flex: 1, gap: 3 },
  convName: { fontSize: 15, textAlign: 'right' },
  convPreview: { fontSize: 12, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  convLeft: { alignItems: 'flex-end', gap: 5 },
  convTime: { fontSize: 11, fontFamily: 'Cairo_400Regular' },
  convUnread: { borderRadius: 10, minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  convUnreadText: { color: '#fff', fontSize: 10, fontFamily: 'Cairo_700Bold' },

  // Customer request form
  reqHeader: { paddingHorizontal: 20, paddingBottom: 16 },
  reqHeaderTitle: { color: '#fff', fontSize: 22, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  reqHeaderSub: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'right', marginTop: 2 },
  form: { padding: 16, gap: 4 },
  section: { marginBottom: 18 },
  label: { fontSize: 14, fontFamily: 'Cairo_700Bold', marginBottom: 8, textAlign: 'right' },
  serviceRow: { gap: 8, paddingVertical: 2 },
  serviceChip: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5 },
  serviceChipText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  areaInputWrap: { flexDirection: 'row-reverse', alignItems: 'center', borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 12, height: 48, gap: 8 },
  areaIcon: { flexShrink: 0 },
  areaInput: { flex: 1, fontSize: 14, fontFamily: 'Cairo_400Regular', height: '100%' },
  locationBtn: { padding: 4 },
  areaSelected: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, marginTop: 6 },
  areaSelectedText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  suggestionsBox: { borderRadius: 12, borderWidth: 1, marginTop: 4, overflow: 'hidden', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  suggestionRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1 },
  suggestionRight: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, flex: 1 },
  suggestionText: { flex: 1, alignItems: 'flex-end' },
  suggestionName: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', textAlign: 'right' },
  suggestionSub: { fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  quickAreas: { gap: 8, marginTop: 8 },
  quickAreaChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1 },
  quickAreaText: { fontSize: 12, fontFamily: 'Cairo_400Regular' },
  urgencyRow: { gap: 8 },
  urgencyChip: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5 },
  urgencyDot: { width: 8, height: 8, borderRadius: 4 },
  urgencyChipText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', flex: 1, textAlign: 'right' },
  descInput: { borderRadius: 12, borderWidth: 1.5, padding: 14, fontSize: 14, fontFamily: 'Cairo_400Regular', minHeight: 110, lineHeight: 22 },
  photoBtn: { borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', padding: 24, alignItems: 'center', gap: 8 },
  photoBtnText: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'center' },
  photoPreviewWrap: { position: 'relative', borderRadius: 12, overflow: 'hidden' },
  photoPreview: { width: '100%', height: 180, borderRadius: 12 },
  removePhoto: { position: 'absolute', top: 8, right: 8, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  submitBtn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 14, paddingVertical: 16, marginTop: 8 },
  submitText: { color: '#fff', fontSize: 16, fontFamily: 'Cairo_700Bold' },
  doneCenter: { justifyContent: 'center', alignItems: 'center', padding: 32 },
  doneCard: { borderRadius: 20, borderWidth: 1, padding: 32, alignItems: 'center', gap: 16, width: '100%' },
  doneIcon: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  doneTitle: { fontSize: 22, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  doneSub: { fontSize: 14, fontFamily: 'Cairo_400Regular', textAlign: 'center', lineHeight: 22 },
});
