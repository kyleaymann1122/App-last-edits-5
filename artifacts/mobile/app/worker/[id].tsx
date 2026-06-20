import { AntDesign, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/Avatar';
import { ImageViewerModal } from '@/components/ImageViewerModal';
import { RatingStars } from '@/components/RatingStars';
import { ReviewItem } from '@/components/ReviewItem';
import { EmptyState } from '@/components/EmptyState';
import { SERVICES } from '@/constants/data';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';
import { assetToPersistableUri } from '@/utils/media';

export default function WorkerDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    workers, reviews, user, addReview, canRateWorker,
    getWorkerPortfolio, addPortfolioItem, removePortfolioItem,
    getOrCreateConversation, updateWorkerProfile, getWorkerAvatarUri,
  } = useApp();
  const { t, isRTL } = useLanguage();
  const scrollRef = useRef<ScrollView>(null);

  const worker = workers.find(w => w.id === id);
  const workerReviews = reviews.filter(r => r.workerId === id);
  const portfolio = worker ? getWorkerPortfolio(worker.id) : [];

  const [myRating, setMyRating] = useState(0);
  const [myComment, setMyComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Portfolio viewer
  const [portfolioViewerOpen, setPortfolioViewerOpen] = useState(false);
  const [portfolioViewerIndex, setPortfolioViewerIndex] = useState(0);

  // Portfolio
  const [addPortfolioModal, setAddPortfolioModal] = useState(false);
  const [newCaption, setNewCaption] = useState('');
  const [newMediaUri, setNewMediaUri] = useState<string | null>(null);
  const [newMediaType, setNewMediaType] = useState<'photo' | 'video'>('photo');
  const [addingPortfolio, setAddingPortfolio] = useState(false);

  // Edit profile
  const [editModal, setEditModal] = useState(false);
  const [editBio, setEditBio] = useState('');
  const [editPriceMin, setEditPriceMin] = useState('');
  const [editPriceMax, setEditPriceMax] = useState('');
  const [editExperience, setEditExperience] = useState('');
  const [editAreas, setEditAreas] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  if (!worker) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <EmptyState icon="user-x" title="العامل مش متاح" subtitle="ربما تم حذف الحساب" />
      </View>
    );
  }

  const isMyProfile = user?.id === worker.userId;
  const initials = worker.name.split(' ').slice(0, 2).map(n => n[0]).join('');
  const serviceIcon = SERVICES.find(s => s.id === worker.service)?.icon || 'tool';
  const serviceColor = SERVICES.find(s => s.id === worker.service)?.color || colors.primary;

  const customerCanRate = canRateWorker(worker.id);
  const alreadyReviewed = user ? reviews.some(r => r.workerId === worker.id && r.customerId === user.id) : false;

  function openEditProfile() {
    if (!worker) return;
    setEditBio(worker.bio || '');
    setEditPriceMin(String(worker.priceMin));
    setEditPriceMax(String(worker.priceMax));
    setEditExperience(String(worker.experience));
    setEditAreas(worker.areas.join('، '));
    setEditModal(true);
  }

  async function handleSaveProfile() {
    if (!worker) return;
    setSavingProfile(true);
    const areas = editAreas.split(/[,،]/).map(a => a.trim()).filter(Boolean);
    await updateWorkerProfile(worker.id, {
      bio: editBio.trim(),
      priceMin: parseInt(editPriceMin) || worker.priceMin,
      priceMax: parseInt(editPriceMax) || worker.priceMax,
      experience: parseInt(editExperience) || worker.experience,
      areas: areas.length > 0 ? areas : worker.areas,
    });
    setSavingProfile(false);
    setEditModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function handleStartChat() {
    if (!user || !worker) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const conv = await getOrCreateConversation(
      user.id, user.name,
      worker.userId, worker.name,
    );
    router.push(`/chat/${conv.id}` as any);
  }

  async function submitReview() {
    if (!myRating || !user || !worker) return;
    setSubmittingReview(true);
    await addReview({
      workerId: worker.id,
      customerId: user.id,
      customerName: user.name,
      rating: myRating,
      comment: myComment.trim() || '',
      createdAt: new Date().toISOString().split('T')[0],
    });
    setMyRating(0);
    setMyComment('');
    setSubmittingReview(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function pickPortfolioMedia() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setNewMediaUri(assetToPersistableUri(asset));
      setNewMediaType(asset.type === 'video' ? 'video' : 'photo');
    }
  }

  async function takePortfolioPhoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchCameraAsync({ quality: 0.6, base64: true });
    if (!result.canceled && result.assets[0]) {
      setNewMediaUri(assetToPersistableUri(result.assets[0]));
      setNewMediaType('photo');
    }
  }

  async function handleAddPortfolio() {
    if (!newMediaUri || !worker) return;
    setAddingPortfolio(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await addPortfolioItem({
      workerId: worker.id,
      imageUri: newMediaUri,
      caption: newCaption.trim(),
      mediaType: newMediaType,
    });
    setAddingPortfolio(false);
    setAddPortfolioModal(false);
    setNewMediaUri(null);
    setNewCaption('');
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.primary }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name={isRTL ? 'chevron-right' : 'chevron-left'} size={24} color="#fff" />
        </Pressable>
        <View style={styles.headerBadges}>
          {worker.idVerified && (
            <View style={[styles.verifiedBadge, { backgroundColor: 'rgba(34,197,94,0.35)' }]}>
              <Feather name="shield" size={13} color="#fff" />
              <Text style={styles.verifiedText}>هوية موثقة</Text>
            </View>
          )}
          {worker.verified && !worker.idVerified && (
            <View style={styles.verifiedBadge}>
              <Feather name="check-circle" size={13} color="#fff" />
              <Text style={styles.verifiedText}>موثق</Text>
            </View>
          )}
          {worker.plan === 'paid' && (
            <View style={[styles.verifiedBadge, { backgroundColor: '#F59E0B40' }]}>
              <Feather name="star" size={12} color="#fff" />
              <Text style={styles.verifiedText}>مدفوع</Text>
            </View>
          )}
        </View>
        {isMyProfile && (
          <Pressable onPress={openEditProfile} style={styles.editHeaderBtn}>
            <Feather name="edit-2" size={18} color="#fff" />
          </Pressable>
        )}
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.body, { paddingBottom: 100 + bottomPad }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ID Verified Banner */}
        {worker.idVerified && (
          <View style={styles.idVerifiedBanner}>
            <Feather name="shield" size={18} color="#065F46" />
            <View style={{ flex: 1 }}>
              <Text style={styles.idVerifiedTitle}>🛡️ هوية موثقة رسمياً</Text>
              <Text style={styles.idVerifiedSub}>تم التحقق من هوية هذا الحرفي من قبل فريق WeDoDo</Text>
            </View>
          </View>
        )}

        {/* Profile Card */}
        <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.avatarRow}>
            <View style={styles.avatarSection}>
              <Avatar uri={getWorkerAvatarUri(worker)} name={worker.name} size={72} bg={serviceColor} />
              <View style={[styles.onlineIndicator, { backgroundColor: worker.isSubscribed ? '#22C55E' : '#9CA3AF', borderColor: colors.card }]} />
            </View>
            <View style={styles.basicInfo}>
              <Text style={[styles.workerName, { color: colors.foreground }]}>{worker.name}</Text>
              <View style={[styles.serviceChip, { backgroundColor: serviceColor + '15' }]}>
                <Feather name={serviceIcon as any} size={14} color={serviceColor} />
                <Text style={[styles.serviceText, { color: serviceColor }]}>{worker.serviceName}</Text>
              </View>
              <View style={styles.ratingRow}>
                <Text style={[styles.reviewCount, { color: colors.mutedForeground }]}>({worker.reviewCount} تقييم)</Text>
                <Text style={[styles.ratingNum, { color: colors.foreground }]}>{worker.rating.toFixed(1)}</Text>
                <RatingStars rating={worker.rating} size={16} />
              </View>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.foreground }]}>{worker.experience}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>سنة خبرة</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.foreground }]}>{worker.priceMin}–{worker.priceMax}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>جنيه</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.foreground }]}>{worker.areas.length}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>منطقة</Text>
            </View>
          </View>
        </View>

        {/* Bio */}
        {worker.bio ? (
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>عن {worker.name.split(' ')[0]}</Text>
            <Text style={[styles.bio, { color: colors.foreground }]}>{worker.bio}</Text>
          </View>
        ) : isMyProfile ? (
          <Pressable
            onPress={openEditProfile}
            style={[styles.section, { backgroundColor: colors.card, borderColor: colors.primary + '30', borderStyle: 'dashed' }]}
          >
            <View style={styles.bioPrompt}>
              <Feather name="edit-3" size={18} color={colors.primary} />
              <Text style={[styles.bioPromptText, { color: colors.primary }]}>أضف نبذة عنك لتكسب ثقة العملاء</Text>
            </View>
          </Pressable>
        ) : null}

        {/* Areas */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>المناطق</Text>
          <View style={styles.areasWrap}>
            {worker.areas.map(a => (
              <View key={a} style={[styles.areaChip, { backgroundColor: colors.primary + '12', borderColor: colors.primary + '30' }]}>
                <Text style={[styles.areaText, { color: colors.primary }]}>{a}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Portfolio */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderLeft}>
              {isMyProfile && (
                <Pressable
                  onPress={() => setAddPortfolioModal(true)}
                  style={[styles.addPortfolioBtn, { backgroundColor: colors.primary + '12', borderColor: colors.primary + '25' }]}
                >
                  <Feather name="plus" size={14} color={colors.primary} />
                  <Text style={[styles.addPortfolioBtnText, { color: colors.primary }]}>إضافة عمل</Text>
                </Pressable>
              )}
            </View>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>أعمال سابقة</Text>
          </View>

          {isMyProfile && portfolio.length === 0 && (
            <View style={[styles.portfolioHint, { backgroundColor: colors.primary + '08', borderColor: colors.primary + '20' }]}>
              <Feather name="trending-up" size={16} color={colors.primary} />
              <Text style={[styles.portfolioHintText, { color: colors.primary }]}>
                💡 إضافة صور وفيديوهات أعمالك السابقة بتزيد فرصك في الحصول على طلبات بنسبة 3x! العملاء بيثقوا أكتر لما يشوفوا شغلك الحقيقي.
              </Text>
            </View>
          )}

          {portfolio.length === 0 ? (
            <View style={styles.emptyPortfolio}>
              <Feather name="image" size={32} color={colors.muted} />
              <Text style={[styles.emptyPortfolioText, { color: colors.mutedForeground }]}>
                {isMyProfile ? 'أضف صور وفيديوهات أعمالك السابقة' : 'لم يُضف أعمال سابقة بعد'}
              </Text>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.portfolioRow}>
              {portfolio.map((item, idx) => (
                <View key={item.id} style={styles.portfolioItem}>
                  <Pressable
                    style={styles.portfolioImgWrap}
                    onPress={() => {
                      if (item.mediaType !== 'video') {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setPortfolioViewerIndex(idx);
                        setPortfolioViewerOpen(true);
                      }
                    }}
                  >
                    <Image source={{ uri: item.imageUri }} style={styles.portfolioImg} contentFit="cover" />
                    {item.mediaType === 'video' ? (
                      <View style={styles.videoOverlay}>
                        <Feather name="play-circle" size={28} color="#fff" />
                      </View>
                    ) : (
                      <View style={styles.expandOverlay}>
                        <Feather name="maximize-2" size={14} color="#fff" />
                      </View>
                    )}
                  </Pressable>
                  {item.caption ? (
                    <Text style={[styles.portfolioCaption, { color: colors.foreground }]} numberOfLines={2}>{item.caption}</Text>
                  ) : null}
                  {isMyProfile && (
                    <Pressable
                      onPress={async () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); await removePortfolioItem(item.id); }}
                      style={[styles.portfolioDelete, { backgroundColor: '#EF4444' }]}
                    >
                      <Feather name="trash-2" size={12} color="#fff" />
                    </Pressable>
                  )}
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Reviews */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.reviewCount2, { color: colors.mutedForeground }]}>{workerReviews.length} تقييم</Text>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>التقييمات</Text>
          </View>
          {workerReviews.length === 0 ? (
            <Text style={[styles.noReviews, { color: colors.mutedForeground }]}>لا يوجد تقييمات بعد</Text>
          ) : (
            workerReviews.map(r => <ReviewItem key={r.id} review={r} />)
          )}

          {user && user.role === 'customer' && !alreadyReviewed && (
            customerCanRate ? (
              <View style={styles.reviewForm}>
                <Text style={[styles.reviewFormTitle, { color: colors.foreground }]}>اكتب تقييمك</Text>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map(s => (
                    <Pressable key={s} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setMyRating(s); }}>
                      <AntDesign name={s <= myRating ? 'star' : 'staro'} size={30} color={s <= myRating ? '#F59E0B' : '#D1D5DB'} />
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  value={myComment}
                  onChangeText={setMyComment}
                  placeholder="شاركنا تجربتك مع هذا الحرفي... (اختياري)"
                  placeholderTextColor={colors.mutedForeground}
                  multiline numberOfLines={3}
                  textAlign="right"
                  style={[styles.reviewInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                  onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150)}
                />
                <Pressable
                  onPress={submitReview}
                  disabled={!myRating || submittingReview}
                  style={[styles.reviewBtn, { backgroundColor: myRating ? colors.primary : colors.muted }]}
                >
                  <Text style={styles.reviewBtnText}>إرسال التقييم</Text>
                </Pressable>
              </View>
            ) : (
              <View style={[styles.rateGate, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <Feather name="lock" size={20} color={colors.mutedForeground} />
                <Text style={[styles.rateGateText, { color: colors.mutedForeground }]}>{t.rateAfterComplete}</Text>
              </View>
            )
          )}

          {alreadyReviewed && (
            <View style={[styles.rateGate, { backgroundColor: '#D1FAE5', borderColor: '#6EE7B7' }]}>
              <Feather name="check-circle" size={20} color="#22C55E" />
              <Text style={[styles.rateGateText, { color: '#065F46' }]}>
                {isRTL ? 'شكراً! سبق إرسال تقييمك' : 'Thanks! You already reviewed this worker'}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* CTA bar — in-app only (no WhatsApp/call) */}
      <View style={[styles.ctaBar, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: bottomPad + 8 }]}>
        {isMyProfile ? (
          <>
            <Pressable onPress={openEditProfile} style={[styles.editBtn, { borderColor: colors.primary }]}>
              <Feather name="edit-2" size={18} color={colors.primary} />
              <Text style={[styles.editBtnText, { color: colors.primary }]}>تعديل الملف</Text>
            </Pressable>
            <Pressable
              onPress={() => setAddPortfolioModal(true)}
              style={[styles.chatBtn, { backgroundColor: colors.primary }]}
            >
              <Feather name="plus" size={18} color="#fff" />
              <Text style={styles.chatBtnText}>أضف عمل</Text>
            </Pressable>
          </>
        ) : user && user.role === 'customer' ? (
          <Pressable onPress={handleStartChat} style={[styles.chatBtn, { backgroundColor: colors.primary, flex: 1 }]}>
            <Feather name="message-circle" size={20} color="#fff" />
            <Text style={styles.chatBtnText}>أرسل رسالة داخل التطبيق</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Add Portfolio Modal */}
      <Modal visible={addPortfolioModal} transparent animationType="slide" onRequestClose={() => setAddPortfolioModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={[styles.portfolioModalCard, { backgroundColor: colors.card }]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>إضافة عمل جديد</Text>

            {newMediaUri ? (
              <View style={styles.previewWrap}>
                <Image source={{ uri: newMediaUri }} style={styles.previewImg} contentFit="cover" />
                {newMediaType === 'video' && (
                  <View style={styles.videoOverlayLarge}>
                    <Feather name="play-circle" size={48} color="#fff" />
                  </View>
                )}
                <Pressable onPress={() => setNewMediaUri(null)} style={styles.removeImg}>
                  <Feather name="x" size={16} color="#fff" />
                </Pressable>
              </View>
            ) : (
              <View style={styles.pickBtns}>
                <Pressable
                  onPress={pickPortfolioMedia}
                  style={[styles.pickBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
                >
                  <Feather name="image" size={22} color={colors.primary} />
                  <Text style={[styles.pickBtnText, { color: colors.foreground }]}>صورة / فيديو</Text>
                  <Text style={[styles.pickBtnSub, { color: colors.mutedForeground }]}>من المعرض</Text>
                </Pressable>
                <Pressable
                  onPress={takePortfolioPhoto}
                  style={[styles.pickBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
                >
                  <Feather name="camera" size={22} color={colors.primary} />
                  <Text style={[styles.pickBtnText, { color: colors.foreground }]}>التقط صورة</Text>
                  <Text style={[styles.pickBtnSub, { color: colors.mutedForeground }]}>الكاميرا</Text>
                </Pressable>
              </View>
            )}

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.foreground }]}>وصف العمل (اختياري)</Text>
              <TextInput
                value={newCaption}
                onChangeText={setNewCaption}
                placeholder="مثال: تركيب كهرباء في شقة بالمهندسين"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.captionInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                textAlign="right"
              />
            </View>

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => { setAddPortfolioModal(false); setNewMediaUri(null); setNewCaption(''); }}
                style={[styles.cancelBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.cancelText, { color: colors.mutedForeground }]}>إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={handleAddPortfolio}
                disabled={!newMediaUri || addingPortfolio}
                style={[styles.saveBtn, { backgroundColor: newMediaUri ? colors.primary : colors.muted, flex: 2 }]}
              >
                <Feather name="check" size={16} color="#fff" />
                <Text style={styles.saveBtnText}>حفظ</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Edit Profile Modal */}
      <Modal visible={editModal} transparent animationType="slide" onRequestClose={() => setEditModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.editModalCard, { backgroundColor: colors.card }]}>
            <View style={styles.modalHandle} />
            <View style={styles.editModalHeader}>
              <Pressable onPress={() => setEditModal(false)}>
                <Feather name="x" size={22} color={colors.mutedForeground} />
              </Pressable>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>تعديل الملف الشخصي</Text>
              <View style={{ width: 22 }} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.editFormBody}>
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.foreground }]}>نبذة شخصية</Text>
                <TextInput
                  value={editBio}
                  onChangeText={setEditBio}
                  placeholder="اكتب نبذة عن خبرتك وأسلوب عملك..."
                  placeholderTextColor={colors.mutedForeground}
                  multiline numberOfLines={4}
                  style={[styles.bioInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                  textAlign="right"
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.priceRow}>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={[styles.fieldLabel, { color: colors.foreground }]}>السعر الأعلى (جنيه)</Text>
                  <TextInput
                    value={editPriceMax}
                    onChangeText={setEditPriceMax}
                    keyboardType="numeric"
                    placeholder="500"
                    placeholderTextColor={colors.mutedForeground}
                    style={[styles.fieldInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                    textAlign="right"
                  />
                </View>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={[styles.fieldLabel, { color: colors.foreground }]}>السعر الأدنى (جنيه)</Text>
                  <TextInput
                    value={editPriceMin}
                    onChangeText={setEditPriceMin}
                    keyboardType="numeric"
                    placeholder="100"
                    placeholderTextColor={colors.mutedForeground}
                    style={[styles.fieldInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                    textAlign="right"
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.foreground }]}>سنوات الخبرة</Text>
                <TextInput
                  value={editExperience}
                  onChangeText={setEditExperience}
                  keyboardType="numeric"
                  placeholder="5"
                  placeholderTextColor={colors.mutedForeground}
                  style={[styles.fieldInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                  textAlign="right"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.foreground }]}>مناطق العمل</Text>
                <Text style={[styles.fieldSub, { color: colors.mutedForeground }]}>افصل بين المناطق بفاصلة مثل: مدينة نصر، الزمالك، المعادي</Text>
                <TextInput
                  value={editAreas}
                  onChangeText={setEditAreas}
                  placeholder="مدينة نصر، الزمالك..."
                  placeholderTextColor={colors.mutedForeground}
                  multiline numberOfLines={2}
                  style={[styles.fieldInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground, minHeight: 56 }]}
                  textAlign="right"
                />
              </View>

              <Pressable
                onPress={handleSaveProfile}
                disabled={savingProfile}
                style={[styles.saveProfileBtn, { backgroundColor: colors.primary }]}
              >
                <Feather name="check" size={18} color="#fff" />
                <Text style={styles.saveProfileBtnText}>حفظ التعديلات</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Portfolio full-screen viewer with swipe between images */}
      <ImageViewerModal
        visible={portfolioViewerOpen}
        uri={portfolio[portfolioViewerIndex]?.imageUri || null}
        uris={portfolio.filter(p => p.mediaType !== 'video').map(p => p.imageUri)}
        initialIndex={portfolioViewerIndex}
        onClose={() => setPortfolioViewerOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14 },
  backBtn: { padding: 4 },
  editHeaderBtn: { padding: 4 },
  headerBadges: { flexDirection: 'row-reverse', gap: 6, flex: 1, justifyContent: 'center' },
  verifiedBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  verifiedText: { color: '#fff', fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  idVerifiedBanner: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, backgroundColor: '#D1FAE5', borderRadius: 14, padding: 14, marginBottom: 0 },
  idVerifiedTitle: { fontSize: 14, fontFamily: 'Cairo_700Bold', color: '#065F46', textAlign: 'right' },
  idVerifiedSub: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: '#065F46', textAlign: 'right', marginTop: 2 },
  body: { padding: 12, gap: 10 },
  profileCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 14 },
  avatarRow: { flexDirection: 'row-reverse', gap: 14, alignItems: 'flex-start' },
  avatarSection: { position: 'relative', flexShrink: 0 },
  avatar: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  initials: { color: '#fff', fontSize: 26, fontFamily: 'Cairo_700Bold' },
  onlineIndicator: { position: 'absolute', bottom: 2, left: 2, width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
  basicInfo: { flex: 1, gap: 6 },
  workerName: { fontSize: 18, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  serviceChip: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, alignSelf: 'flex-end', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  serviceText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  ratingRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5 },
  ratingNum: { fontSize: 15, fontFamily: 'Cairo_700Bold' },
  reviewCount: { fontSize: 12, fontFamily: 'Cairo_400Regular' },
  divider: { height: 1 },
  statsRow: { flexDirection: 'row-reverse', alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 16, fontFamily: 'Cairo_700Bold' },
  statLabel: { fontSize: 11, fontFamily: 'Cairo_400Regular' },
  statDivider: { width: 1, height: 32 },
  section: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  sectionHeader: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  sectionHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitle: { fontSize: 15, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  bio: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'right', lineHeight: 22 },
  bioPrompt: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, justifyContent: 'center', paddingVertical: 8 },
  bioPromptText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  areasWrap: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6 },
  areaChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  areaText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  addPortfolioBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, borderWidth: 1 },
  addPortfolioBtnText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  portfolioHint: { flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 8, borderRadius: 10, borderWidth: 1, padding: 10 },
  portfolioHintText: { flex: 1, fontSize: 12, fontFamily: 'Cairo_400Regular', textAlign: 'right', lineHeight: 20 },
  emptyPortfolio: { alignItems: 'center', gap: 8, paddingVertical: 16 },
  emptyPortfolioText: { fontSize: 12, fontFamily: 'Cairo_400Regular', textAlign: 'center', lineHeight: 20 },
  portfolioRow: { gap: 10, paddingBottom: 4 },
  portfolioItem: { width: 140, gap: 5 },
  portfolioImgWrap: { position: 'relative', borderRadius: 10, overflow: 'hidden' },
  portfolioImg: { width: 140, height: 100, borderRadius: 10 },
  videoOverlay: { position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  expandOverlay: { position: 'absolute', bottom: 6, right: 6, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 8, padding: 5 },
  videoOverlayLarge: { position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
  portfolioCaption: { fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'right', lineHeight: 16 },
  portfolioDelete: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  reviewCount2: { fontSize: 12, fontFamily: 'Cairo_400Regular' },
  noReviews: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'center', paddingVertical: 12 },
  reviewForm: { gap: 10, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  reviewFormTitle: { fontSize: 14, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  starsRow: { flexDirection: 'row-reverse', gap: 6 },
  reviewInput: { borderWidth: 1.5, borderRadius: 10, padding: 12, fontSize: 13, fontFamily: 'Cairo_400Regular', minHeight: 80, textAlignVertical: 'top' },
  reviewBtn: { borderRadius: 10, paddingVertical: 11, alignItems: 'center' },
  reviewBtnText: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_700Bold' },
  rateGate: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1, padding: 14, marginTop: 8 },
  rateGateText: { flex: 1, fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'right', lineHeight: 20 },
  ctaBar: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row-reverse', gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1 },
  editBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, borderWidth: 2, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16 },
  editBtnText: { fontSize: 14, fontFamily: 'Cairo_700Bold' },
  chatBtn: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12, paddingVertical: 12 },
  chatBtnText: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_700Bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  portfolioModalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 16, paddingBottom: 30 },
  editModalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 0, maxHeight: '90%' },
  editModalHeader: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  editFormBody: { gap: 16, paddingBottom: 40 },
  modalHandle: { width: 40, height: 4, backgroundColor: '#E5E7EB', borderRadius: 2, alignSelf: 'center', marginBottom: 4 },
  modalTitle: { fontSize: 17, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  previewWrap: { position: 'relative', borderRadius: 14, overflow: 'hidden' },
  previewImg: { width: '100%', height: 200, borderRadius: 14 },
  removeImg: { position: 'absolute', top: 8, right: 8, backgroundColor: '#EF4444', width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pickBtns: { flexDirection: 'row-reverse', gap: 10 },
  pickBtn: { flex: 1, alignItems: 'center', gap: 6, borderRadius: 14, borderWidth: 1.5, paddingVertical: 18, borderStyle: 'dashed' },
  pickBtnText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  pickBtnSub: { fontSize: 11, fontFamily: 'Cairo_400Regular' },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', textAlign: 'right' },
  fieldSub: { fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  fieldInput: { borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, fontFamily: 'Cairo_400Regular' },
  bioInput: { borderWidth: 1.5, borderRadius: 10, padding: 12, fontSize: 13, fontFamily: 'Cairo_400Regular', minHeight: 100 },
  priceRow: { flexDirection: 'row-reverse', gap: 10 },
  captionInput: { borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, fontFamily: 'Cairo_400Regular' },
  modalActions: { flexDirection: 'row-reverse', gap: 10 },
  cancelBtn: { flex: 1, borderWidth: 1, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  cancelText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold' },
  saveBtn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12, paddingVertical: 12 },
  saveBtnText: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_700Bold' },
  saveProfileBtn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, paddingVertical: 14 },
  saveProfileBtnText: { color: '#fff', fontSize: 16, fontFamily: 'Cairo_700Bold' },
});
