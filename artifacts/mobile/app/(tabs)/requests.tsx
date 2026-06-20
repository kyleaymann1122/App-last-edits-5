import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable,
  RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/Avatar';
import { LeadCard } from '@/components/LeadCard';
import { RequestCard } from '@/components/RequestCard';
import { EmptyState } from '@/components/EmptyState';
import { AREAS, AREA_COORDS, URGENCY_OPTIONS } from '@/constants/data';
import { Offer, ServiceRequest, useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';
import { TabSwipeContainer } from '@/components/TabSwipeContainer';

const STATUS_FILTERS = [
  { id: 'all', name: 'الكل' },
  { id: 'pending', name: 'في الانتظار' },
  { id: 'inprogress', name: 'جاري' },
  { id: 'completed', name: 'مكتمل' },
];

export default function RequestsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    user, getMyRequests, getMatchingLeads, workers, unlockLead,
    completeRequest, sendOffer, acceptOffer, rejectOffer,
    getOffersForRequest, getMyWorkerOffers, getOrCreateConversation,
    conversations, updateRequest, cancelRequest, getWorkerAvatarUri,
    hireWorker, updateJobStage, shareCustomerLocation,
  } = useApp();
  const { isRTL, t } = useLanguage();

  const [filter, setFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [markingDone, setMarkingDone] = useState<ServiceRequest | null>(null);
  const [viewingOffersReq, setViewingOffersReq] = useState<ServiceRequest | null>(null);
  const [sendingOffer, setSendingOffer] = useState<ServiceRequest | null>(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [offerLoading, setOfferLoading] = useState(false);
  const [acceptingOffer, setAcceptingOffer] = useState<string | null>(null);
  const [editingReq, setEditingReq] = useState<ServiceRequest | null>(null);
  const [editArea, setEditArea] = useState('');
  const [editUrgency, setEditUrgency] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editAreaOpen, setEditAreaOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [cancellingReq, setCancellingReq] = useState<ServiceRequest | null>(null);
  const [hiringReq, setHiringReq] = useState<ServiceRequest | null>(null);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const myWorker = user ? workers.find(w => w.userId === user.id) : null;

  async function handleRefresh() {
    setRefreshing(true);
    await new Promise(res => setTimeout(res, 800));
    setRefreshing(false);
  }

  async function handleMarkDone(req: ServiceRequest, workerId: string) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await completeRequest(req.id, workerId);
    setMarkingDone(null);
  }

  // Workers who actually engaged with THIS request: sent an offer OR messaged the customer about it
  function getEngagedWorkers(req: ServiceRequest) {
    if (!user) return [];
    const ids = new Set(getOffersForRequest(req.id).map(o => o.workerId));
    const convPartnerUserIds = conversations
      .filter(c => c.participants.includes(user.id))
      .filter(c => c.requestId === req.id)
      .map(c => c.participants.find(p => p !== user.id));
    workers.forEach(w => {
      if (convPartnerUserIds.includes(w.userId)) ids.add(w.id);
    });
    return workers.filter(w => ids.has(w.id));
  }

  async function handleSendOffer() {
    if (!sendingOffer || !myWorker || !offerPrice.trim()) return;
    setOfferLoading(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await sendOffer({
      requestId: sendingOffer.id,
      workerId: myWorker.id,
      workerName: myWorker.name,
      workerRating: myWorker.rating,
      workerReviewCount: myWorker.reviewCount,
      price: parseFloat(offerPrice),
      message: offerMessage.trim() || `مرحباً، أقدر أساعدك في ${sendingOffer.serviceName} بسعر ${offerPrice} جنيه.`,
    });
    setOfferLoading(false);
    setSendingOffer(null);
    setOfferPrice('');
    setOfferMessage('');
  }

  async function handleAcceptOffer(offer: Offer) {
    if (!user) return;
    setAcceptingOffer(offer.id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      const conv = await acceptOffer(offer.id);
      setViewingOffersReq(null);
      setAcceptingOffer(null);
      router.push(`/chat/${conv.id}` as any);
    } catch {
      setAcceptingOffer(null);
    }
  }

  async function handleRejectOffer(offerId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await rejectOffer(offerId);
  }

  function openEdit(req: ServiceRequest) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEditingReq(req);
    setEditArea(req.area);
    setEditUrgency(req.urgency);
    setEditDescription(req.description);
    setEditAreaOpen(false);
  }

  async function handleSaveEdit() {
    if (!editingReq || !editDescription.trim() || !editArea || !editUrgency) return;
    setSavingEdit(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const urgencyName = URGENCY_OPTIONS.find(u => u.id === editUrgency)?.name || editingReq.urgencyName;
    const coords = AREA_COORDS[editArea];
    await updateRequest(editingReq.id, {
      area: editArea,
      urgency: editUrgency,
      urgencyName,
      description: editDescription.trim(),
      ...(coords ? { lat: coords.lat, lng: coords.lng } : {}),
    });
    setSavingEdit(false);
    setEditingReq(null);
  }

  async function handleConfirmCancel() {
    if (!cancellingReq) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await cancelRequest(cancellingReq.id);
    setCancellingReq(null);
  }

  if (user?.role === 'worker' && myWorker) {
    const leads = getMatchingLeads(myWorker);
    const isPaid = myWorker.plan === 'paid';
    const myOffers = getMyWorkerOffers();
    const offeredRequestIds = new Set(myOffers.map(o => o.requestId));

    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <View style={styles.headerRight}>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>الطلبات المتاحة</Text>
          </View>
          <View style={[styles.countBadge, { backgroundColor: colors.primary }]}>
            <Text style={styles.countText}>{leads.length}</Text>
          </View>
        </View>

        {!myWorker.isSubscribed && (
          <Pressable
            onPress={() => router.push('/(tabs)/profile')}
            style={[styles.subscriptionBanner, { backgroundColor: '#F59E0B15', borderColor: '#F59E0B40' }]}
          >
            <Feather name="alert-circle" size={16} color="#F59E0B" />
            <Text style={[styles.bannerText, { color: '#92400E' }]}>
              فعّل الخطة المدفوعة لكشف بيانات العملاء مجاناً وإرسال عروض
            </Text>
          </Pressable>
        )}

        <FlatList
          data={leads}
          keyExtractor={item => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: 80 + bottomPad }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
          ListEmptyComponent={<EmptyState icon="inbox" title="مفيش طلبات دلوقتي" subtitle="لما يجي طلب في منطقتك هيظهر هنا" />}
          renderItem={({ item }) => (
            <View>
              <LeadCard
                request={item}
                unlocked={isPaid || myWorker.unlockedLeads.includes(item.id)}
                isPaidPlan={isPaid}
                offerCount={getOffersForRequest(item.id).length}
                alreadyOffered={offeredRequestIds.has(item.id)}
                onUnlock={async () => {
                  if (isPaid) return;
                  await unlockLead(myWorker.id, item.id);
                }}
              />
              {(isPaid || myWorker.unlockedLeads.includes(item.id)) && (
                offeredRequestIds.has(item.id) ? (
                  <View style={[styles.sendOfferBtn, { backgroundColor: '#22C55E', borderColor: '#22C55E40' }]}>
                    <Feather name="check-circle" size={14} color="#fff" />
                    <Text style={styles.sendOfferBtnText}>تم إرسال العرض</Text>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setSendingOffer(item); }}
                    style={[styles.sendOfferBtn, { backgroundColor: colors.accent || '#F4900A', borderColor: '#F4900A40' }]}
                  >
                    <Feather name="send" size={14} color="#fff" />
                    <Text style={styles.sendOfferBtnText}>{t.sendOffer}</Text>
                  </Pressable>
                )
              )}
            </View>
          )}
          showsVerticalScrollIndicator={false}
        />

        <Modal visible={!!sendingOffer} transparent animationType="slide" onRequestClose={() => setSendingOffer(null)}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
            <View style={[styles.offerModal, { backgroundColor: colors.card }]}>
              <View style={styles.modalHandle} />
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>أرسل عرضك</Text>
              {sendingOffer && (
                <View style={[styles.reqPreview, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <Text style={[styles.reqPreviewService, { color: colors.primary }]}>{sendingOffer.serviceName}</Text>
                  <Text style={[styles.reqPreviewArea, { color: colors.mutedForeground }]}>{sendingOffer.area}</Text>
                </View>
              )}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.foreground }]}>{t.offerPrice}</Text>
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
                <Text style={[styles.fieldLabel, { color: colors.foreground }]}>{t.offerMessage}</Text>
                <TextInput
                  value={offerMessage}
                  onChangeText={setOfferMessage}
                  placeholder="اكتب رسالة مقنعة للعميل..."
                  placeholderTextColor={colors.mutedForeground}
                  multiline numberOfLines={3}
                  style={[styles.fieldTextarea, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                  textAlign="right"
                  textAlignVertical="top"
                />
              </View>
              <View style={styles.modalActions}>
                <Pressable
                  onPress={() => setSendingOffer(null)}
                  style={[styles.cancelBtn, { borderColor: colors.border }]}
                >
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
          </KeyboardAvoidingView>
        </Modal>
      </View>
    );
  }

  const myRequests = getMyRequests();
  const filtered = filter === 'all' ? myRequests : myRequests.filter(r => r.status === filter);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>طلباتي</Text>
      </View>

      <ScrollView
        horizontal showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
        style={[styles.filterScroll, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
      >
        {STATUS_FILTERS.map(f => (
          <Pressable
            key={f.id} onPress={() => setFilter(f.id)}
            style={[styles.filterChip, { backgroundColor: filter === f.id ? colors.primary : colors.muted, borderColor: filter === f.id ? colors.primary : colors.border }]}
          >
            <Text style={[styles.filterText, { color: filter === f.id ? '#fff' : colors.mutedForeground }]}>{f.name}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: 80 + bottomPad }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={<EmptyState icon="file-text" title="مفيش طلبات" subtitle="لما تعمل طلب خدمة جديد هيظهر هنا" />}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const requestOffers = getOffersForRequest(item.id).filter(o => o.status === 'pending');
          const acceptedOffer = getOffersForRequest(item.id).find(o => o.status === 'accepted');
          return (
            <View>
              <RequestCard request={item} />

              {requestOffers.length > 0 && item.status === 'pending' && (
                <Pressable
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setViewingOffersReq(item); }}
                  style={[styles.offersBtn, { backgroundColor: '#FEF3C720', borderColor: '#F59E0B40' }]}
                >
                  <View style={[styles.offersBadge, { backgroundColor: '#F59E0B' }]}>
                    <Text style={styles.offersBadgeText}>{requestOffers.length}</Text>
                  </View>
                  <Text style={[styles.offersBtnText, { color: '#92400E' }]}>
                    {requestOffers.length} عرض جديد — اضغط للمقارنة
                  </Text>
                  <Feather name="chevron-left" size={14} color="#92400E" />
                </Pressable>
              )}

              {acceptedOffer && (
                <>
                  <Pressable
                    onPress={async () => {
                      if (!user) return;
                      const worker = workers.find(w => w.id === acceptedOffer.workerId);
                      const conv = await getOrCreateConversation(
                        user.id, user.name,
                        worker?.userId || acceptedOffer.workerId, worker?.name || acceptedOffer.workerName,
                        item.id, acceptedOffer.id,
                      );
                      router.push(`/chat/${conv.id}` as any);
                    }}
                    style={[styles.chatWorkerBtn, { backgroundColor: '#D1FAE510', borderColor: '#22C55E30' }]}
                  >
                    <Feather name="message-circle" size={14} color="#065F46" />
                    <Text style={[styles.chatWorkerText, { color: '#065F46' }]}>
                      محادثة مع {acceptedOffer.workerName}
                    </Text>
                  </Pressable>
                  {!item.jobStage && item.status === 'inprogress' && (
                    <Pressable
                      onPress={() => setHiringReq(item)}
                      style={[styles.hireBtn, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '40' }]}
                    >
                      <Feather name="user-check" size={14} color={colors.primary} />
                      <Text style={[styles.hireBtnText, { color: colors.primary }]}>
                        وظّف {acceptedOffer.workerName} رسمياً
                      </Text>
                    </Pressable>
                  )}
                  {item.jobStage && (
                    <View style={[styles.jobStageRow, { backgroundColor: '#F0FDF4', borderColor: '#22C55E30' }]}>
                      <Feather name="zap" size={13} color="#22C55E" />
                      <Text style={[styles.jobStageText, { color: '#065F46' }]}>
                        {item.jobStage === 'hired' ? '✅ تم التوظيف — في انتظار الحرفي'
                         : item.jobStage === 'on_the_way' ? '🚗 الحرفي في الطريق إليك'
                         : item.jobStage === 'arrived' ? '📍 الحرفي وصل'
                         : item.jobStage === 'started' ? '🔧 الحرفي يعمل الآن'
                         : item.jobStage === 'review' ? '👀 في انتظار مراجعتك'
                         : item.jobStage === 'done' ? '🎉 أنهى الحرفي العمل'
                         : item.jobStage}
                      </Text>
                    </View>
                  )}
                </>
              )}

              {item.status === 'pending' && !acceptedOffer && (
                <View style={styles.editRow}>
                  <Pressable
                    onPress={() => openEdit(item)}
                    style={[styles.editBtn, { backgroundColor: colors.card, borderColor: colors.primary + '60' }]}
                  >
                    <Feather name="edit-2" size={14} color={colors.primary} />
                    <Text style={[styles.editBtnText, { color: colors.primary }]}>تعديل الطلب</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setCancellingReq(item); }}
                    style={[styles.editBtn, { backgroundColor: colors.card, borderColor: '#EF444460' }]}
                  >
                    <Feather name="trash-2" size={14} color="#EF4444" />
                    <Text style={[styles.editBtnText, { color: '#EF4444' }]}>إلغاء الطلب</Text>
                  </Pressable>
                </View>
              )}

              {item.status !== 'completed' && item.status !== 'cancelled' && (
                <Pressable
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setMarkingDone(item); }}
                  style={[styles.doneBtn, { backgroundColor: colors.card, borderColor: '#22C55E60' }]}
                >
                  <Feather name="check-circle" size={15} color="#22C55E" />
                  <Text style={[styles.doneBtnText, { color: '#22C55E' }]}>تم إنجاز العمل</Text>
                </Pressable>
              )}
              {item.status === 'completed' && item.assignedWorkerId && (
                <Pressable
                  onPress={() => router.push(`/worker/${item.assignedWorkerId}` as any)}
                  style={[styles.rateBtn, { backgroundColor: '#FEF3C7', borderColor: '#F59E0B60' }]}
                >
                  <Feather name="star" size={15} color="#F59E0B" />
                  <Text style={[styles.rateBtnText, { color: '#92400E' }]}>قيّم الحرفي</Text>
                </Pressable>
              )}
            </View>
          );
        }}
      />

      <Modal visible={!!markingDone} transparent animationType="slide" onRequestClose={() => setMarkingDone(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.workerModal, { backgroundColor: colors.card }]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>من أنهى الشغل؟</Text>
            <Text style={[styles.modalSub, { color: colors.mutedForeground }]}>اختر الحرفي عشان تقدر تقيّمه بعدين</Text>
            <ScrollView style={{ maxHeight: 300 }}>
              {(markingDone ? getEngagedWorkers(markingDone) : []).map(worker => (
                <Pressable
                  key={worker.id}
                  onPress={() => markingDone && handleMarkDone(markingDone, worker.id)}
                  style={[styles.workerOption, { borderColor: colors.border }]}
                >
                  <View style={styles.workerOptionInfo}>
                    <Text style={[styles.workerOptionName, { color: colors.foreground }]}>{worker.name}</Text>
                    <Text style={[styles.workerOptionSvc, { color: colors.mutedForeground }]}>{worker.serviceName}</Text>
                  </View>
                  <View style={[styles.workerOptionAvatar, { backgroundColor: colors.primary }]}>
                    <Text style={styles.workerOptionInitials}>{worker.name.split(' ').slice(0, 2).map(n => n[0]).join('')}</Text>
                  </View>
                </Pressable>
              ))}
              {markingDone && getEngagedWorkers(markingDone).length === 0 && (
                <View style={styles.noEngagedWrap}>
                  <Feather name="users" size={28} color={colors.muted} />
                  <Text style={[styles.noEngagedText, { color: colors.mutedForeground }]}>
                    لا يوجد حرفيين تواصلوا معك أو أرسلوا عرضاً على هذا الطلب بعد
                  </Text>
                </View>
              )}
            </ScrollView>
            <Pressable onPress={() => setMarkingDone(null)} style={[styles.cancelBtn, { borderColor: colors.border }]}>
              <Text style={[styles.cancelText, { color: colors.mutedForeground }]}>إلغاء</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={!!viewingOffersReq} transparent animationType="slide" onRequestClose={() => setViewingOffersReq(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.offersModal, { backgroundColor: colors.card }]}>
            <View style={styles.modalHandle} />
            <View style={styles.offersModalHeader}>
              <Pressable onPress={() => setViewingOffersReq(null)}>
                <Feather name="x" size={22} color={colors.mutedForeground} />
              </Pressable>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>
                عروض الحرفيين ({viewingOffersReq ? getOffersForRequest(viewingOffersReq.id).filter(o => o.status === 'pending').length : 0})
              </Text>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {viewingOffersReq && getOffersForRequest(viewingOffersReq.id).filter(o => o.status === 'pending').map(offer => (
                <View key={offer.id} style={[styles.offerCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <View style={styles.offerCardHeader}>
                    <Text style={[styles.offerPrice, { color: colors.primary }]}>{offer.price} جنيه</Text>
                    {(() => {
                      const offerWorker = workers.find(w => w.id === offer.workerId);
                      return (
                        <Pressable
                          style={styles.offerWorkerInfo}
                          onPress={() => router.push(`/worker/${offer.workerId}` as any)}
                          hitSlop={6}
                        >
                          <View style={styles.offerWorkerText}>
                            <View style={styles.offerNameRow}>
                              <Text style={[styles.offerWorkerName, { color: colors.foreground }]}>{offer.workerName}</Text>
                              <Feather name="chevron-left" size={14} color={colors.mutedForeground} />
                            </View>
                            <View style={styles.offerRating}>
                              <Feather name="star" size={12} color="#F59E0B" />
                              <Text style={[styles.offerRatingText, { color: colors.mutedForeground }]}>
                                {offer.workerRating > 0 ? offer.workerRating.toFixed(1) : 'جديد'} ({offer.workerReviewCount})
                              </Text>
                            </View>
                          </View>
                          <Avatar
                            uri={offerWorker ? getWorkerAvatarUri(offerWorker) : undefined}
                            name={offer.workerName}
                            size={44}
                            bg={colors.primary}
                          />
                        </Pressable>
                      );
                    })()}
                  </View>
                  {offer.message ? (
                    <Text style={[styles.offerMsg, { color: colors.foreground }]}>{offer.message}</Text>
                  ) : null}
                  <View style={styles.offerActions}>
                    <Pressable
                      onPress={() => handleRejectOffer(offer.id)}
                      style={[styles.rejectBtn, { borderColor: '#EF4444' }]}
                    >
                      <Text style={{ color: '#EF4444', fontFamily: 'Cairo_600SemiBold', fontSize: 13 }}>رفض</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleAcceptOffer(offer)}
                      disabled={acceptingOffer === offer.id}
                      style={[styles.acceptBtn, { backgroundColor: colors.primary, flex: 2 }]}
                    >
                      {acceptingOffer === offer.id ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <>
                          <Feather name="check" size={14} color="#fff" />
                          <Text style={{ color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 13 }}>قبول والتواصل</Text>
                        </>
                      )}
                    </Pressable>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={!!editingReq} transparent animationType="slide" onRequestClose={() => setEditingReq(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.offerModal, { backgroundColor: colors.card }]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>تعديل الطلب</Text>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.foreground }]}>المنطقة</Text>
              <Pressable
                onPress={() => setEditAreaOpen(o => !o)}
                style={[styles.fieldInput, { backgroundColor: colors.background, borderColor: colors.border, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' }]}
              >
                <Text style={{ color: editArea ? colors.foreground : colors.mutedForeground, fontFamily: 'Cairo_400Regular', fontSize: 15 }}>
                  {editArea || 'اختر المنطقة'}
                </Text>
                <Feather name={editAreaOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.mutedForeground} />
              </Pressable>
              {editAreaOpen && (
                <ScrollView style={{ maxHeight: 160 }} nestedScrollEnabled>
                  <View style={styles.areaGrid}>
                    {AREAS.map(a => (
                      <Pressable
                        key={a}
                        onPress={() => { setEditArea(a); setEditAreaOpen(false); }}
                        style={[styles.areaChip, { backgroundColor: editArea === a ? colors.primary : colors.background, borderColor: editArea === a ? colors.primary : colors.border }]}
                      >
                        <Text style={{ color: editArea === a ? '#fff' : colors.foreground, fontFamily: 'Cairo_600SemiBold', fontSize: 12 }}>{a}</Text>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              )}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.foreground }]}>مدى الاستعجال</Text>
              <View style={styles.urgencyRow}>
                {URGENCY_OPTIONS.map(u => (
                  <Pressable
                    key={u.id}
                    onPress={() => setEditUrgency(u.id)}
                    style={[styles.urgencyChip, { backgroundColor: editUrgency === u.id ? u.color + '20' : colors.background, borderColor: editUrgency === u.id ? u.color : colors.border }]}
                  >
                    <Text style={{ color: editUrgency === u.id ? u.color : colors.mutedForeground, fontFamily: 'Cairo_600SemiBold', fontSize: 11, textAlign: 'center' }}>
                      {u.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.foreground }]}>تفاصيل المشكلة</Text>
              <TextInput
                value={editDescription}
                onChangeText={setEditDescription}
                placeholder="اشرح المشكلة بالتفصيل..."
                placeholderTextColor={colors.mutedForeground}
                multiline numberOfLines={3}
                style={[styles.fieldTextarea, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                textAlign="right"
                textAlignVertical="top"
              />
            </View>

            <View style={styles.modalActions}>
              <Pressable onPress={() => setEditingReq(null)} style={[styles.cancelBtn, { borderColor: colors.border }]}>
                <Text style={[styles.cancelText, { color: colors.mutedForeground }]}>إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveEdit}
                disabled={!editDescription.trim() || !editArea || !editUrgency || savingEdit}
                style={[styles.confirmBtn, { backgroundColor: editDescription.trim() && editArea && editUrgency ? colors.primary : colors.muted, flex: 2 }]}
              >
                {savingEdit ? <ActivityIndicator size="small" color="#fff" /> : (
                  <>
                    <Feather name="check" size={15} color="#fff" />
                    <Text style={styles.confirmText}>حفظ التعديلات</Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Hire worker confirm modal */}
      <Modal visible={!!hiringReq} transparent animationType="fade" onRequestClose={() => setHiringReq(null)}>
        <View style={[styles.modalOverlay, { justifyContent: 'center', padding: 28 }]}>
          <View style={[styles.confirmCard, { backgroundColor: colors.card }]}>
            <View style={[styles.confirmIconWrap, { backgroundColor: colors.primary + '20' }]}>
              <Feather name="user-check" size={26} color={colors.primary} />
            </View>
            <Text style={[styles.confirmTitle, { color: colors.foreground }]}>توظيف رسمي</Text>
            <Text style={[styles.confirmDesc, { color: colors.mutedForeground }]}>
              هل تريد توظيف الحرفي رسمياً لهذه المهمة؟ سيتلقى إشعاراً فورياً.
            </Text>
            <View style={styles.modalActions}>
              <Pressable onPress={() => setHiringReq(null)} style={[styles.cancelBtn, { borderColor: colors.border, flex: 1 }]}>
                <Text style={[styles.cancelText, { color: colors.mutedForeground }]}>إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  if (!hiringReq) return;
                  const ao = getOffersForRequest(hiringReq.id).find(o => o.status === 'accepted');
                  if (!ao) return;
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  await hireWorker(hiringReq.id, ao.workerId);
                  setHiringReq(null);
                }}
                style={[styles.confirmBtn, { backgroundColor: colors.primary, flex: 1 }]}
              >
                <Feather name="user-check" size={15} color="#fff" />
                <Text style={styles.confirmText}>وظّفه</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={!!cancellingReq} transparent animationType="fade" onRequestClose={() => setCancellingReq(null)}>
        <View style={[styles.modalOverlay, { justifyContent: 'center', padding: 28 }]}>
          <View style={[styles.confirmCard, { backgroundColor: colors.card }]}>
            <View style={[styles.confirmIconWrap, { backgroundColor: '#FEE2E2' }]}>
              <Feather name="trash-2" size={26} color="#EF4444" />
            </View>
            <Text style={[styles.confirmTitle, { color: colors.foreground }]}>إلغاء الطلب؟</Text>
            <Text style={[styles.confirmDesc, { color: colors.mutedForeground }]}>
              هيتم إلغاء طلب "{cancellingReq?.serviceName}" نهائياً ولن يظهر للحرفيين. لا يمكن التراجع.
            </Text>
            <View style={styles.modalActions}>
              <Pressable onPress={() => setCancellingReq(null)} style={[styles.cancelBtn, { borderColor: colors.border, flex: 1 }]}>
                <Text style={[styles.cancelText, { color: colors.mutedForeground }]}>تراجع</Text>
              </Pressable>
              <Pressable
                onPress={handleConfirmCancel}
                style={[styles.confirmBtn, { backgroundColor: '#EF4444', flex: 1 }]}
              >
                <Feather name="trash-2" size={15} color="#fff" />
                <Text style={styles.confirmText}>تأكيد الإلغاء</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  headerRight: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  countBadge: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  countText: { color: '#fff', fontSize: 13, fontFamily: 'Cairo_700Bold' },
  subscriptionBanner: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, margin: 12, borderRadius: 10, borderWidth: 1, padding: 12 },
  bannerText: { flex: 1, fontSize: 12, fontFamily: 'Cairo_600SemiBold', textAlign: 'right', lineHeight: 18 },
  filterScroll: { borderBottomWidth: 1, maxHeight: 52 },
  filterRow: { paddingHorizontal: 12, paddingVertical: 8, gap: 8, flexDirection: 'row-reverse' },
  filterChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  filterText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  list: { padding: 12, gap: 2 },
  editRow: { flexDirection: 'row-reverse', gap: 8, marginBottom: 6, marginTop: -4 },
  editBtn: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 10, borderWidth: 1, paddingVertical: 9, paddingHorizontal: 10 },
  editBtnText: { fontSize: 12, fontFamily: 'Cairo_700Bold' },
  areaGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6, paddingTop: 8 },
  areaChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  urgencyRow: { flexDirection: 'row-reverse', gap: 6 },
  urgencyChip: { flex: 1, paddingVertical: 9, paddingHorizontal: 6, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  confirmCard: { borderRadius: 20, padding: 22, gap: 12, alignItems: 'center' },
  confirmIconWrap: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  confirmTitle: { fontSize: 17, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  confirmDesc: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'center', lineHeight: 21 },
  noEngagedWrap: { alignItems: 'center', gap: 10, paddingVertical: 28 },
  noEngagedText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', textAlign: 'center', lineHeight: 21, paddingHorizontal: 20 },
  sendOfferBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, borderRadius: 10, borderWidth: 1, paddingVertical: 9, paddingHorizontal: 14, marginBottom: 10, marginTop: -4 },
  sendOfferBtnText: { color: '#fff', fontSize: 13, fontFamily: 'Cairo_700Bold' },
  offersBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, borderRadius: 10, borderWidth: 1, paddingVertical: 9, paddingHorizontal: 14, marginBottom: 6, marginTop: -4 },
  offersBadge: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  offersBadgeText: { color: '#fff', fontSize: 11, fontFamily: 'Cairo_700Bold' },
  offersBtnText: { flex: 1, fontSize: 13, fontFamily: 'Cairo_600SemiBold', textAlign: 'right' },
  chatWorkerBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, borderRadius: 10, borderWidth: 1, paddingVertical: 9, paddingHorizontal: 14, marginBottom: 6, marginTop: -4 },
  chatWorkerText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  doneBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, borderRadius: 10, borderWidth: 1, paddingVertical: 9, paddingHorizontal: 14, marginBottom: 10, marginTop: -4 },
  doneBtnText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  rateBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, borderRadius: 10, borderWidth: 1, paddingVertical: 9, paddingHorizontal: 14, marginBottom: 10, marginTop: -4 },
  rateBtnText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  hireBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, borderRadius: 10, borderWidth: 1, paddingVertical: 9, paddingHorizontal: 14, marginBottom: 6, marginTop: 4 },
  hireBtnText: { fontSize: 13, fontFamily: 'Cairo_700Bold' },
  jobStageRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, borderRadius: 10, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 12, marginBottom: 8, marginTop: 2 },
  jobStageText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', textAlign: 'right', flex: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  workerModal: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 14 },
  modalHandle: { width: 40, height: 4, backgroundColor: '#E5E7EB', borderRadius: 2, alignSelf: 'center' },
  modalTitle: { fontSize: 17, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  modalSub: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'right', marginTop: -8 },
  workerOption: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  workerOptionAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  workerOptionInitials: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_700Bold' },
  workerOptionInfo: { flex: 1 },
  workerOptionName: { fontSize: 15, fontFamily: 'Cairo_600SemiBold', textAlign: 'right' },
  workerOptionSvc: { fontSize: 12, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  cancelBtn: { borderRadius: 12, borderWidth: 1, paddingVertical: 12, alignItems: 'center' },
  cancelText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold' },
  offerModal: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 14, paddingBottom: 30 },
  offersModal: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '85%', gap: 14 },
  offersModalHeader: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  reqPreview: { borderRadius: 10, borderWidth: 1, padding: 10, gap: 4 },
  reqPreviewService: { fontSize: 14, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  reqPreviewArea: { fontSize: 12, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', textAlign: 'right' },
  fieldInput: { borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, fontFamily: 'Cairo_400Regular' },
  fieldTextarea: { borderWidth: 1.5, borderRadius: 10, padding: 12, fontSize: 13, fontFamily: 'Cairo_400Regular', minHeight: 80 },
  modalActions: { flexDirection: 'row-reverse', gap: 10 },
  confirmBtn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12, paddingVertical: 12 },
  confirmText: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_700Bold' },
  offerCard: { borderRadius: 12, borderWidth: 1, padding: 14, marginBottom: 10, gap: 10 },
  offerCardHeader: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  offerPrice: { fontSize: 22, fontFamily: 'Cairo_700Bold' },
  offerWorkerInfo: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', gap: 10, paddingRight: 10 },
  offerWorkerText: { flex: 1, gap: 3 },
  offerNameRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, alignSelf: 'flex-end' },
  offerWorkerName: { fontSize: 15, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  offerRating: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, alignSelf: 'flex-end' },
  offerRatingText: { fontSize: 12, fontFamily: 'Cairo_400Regular' },
  offerMsg: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'right', lineHeight: 20 },
  offerActions: { flexDirection: 'row-reverse', gap: 10 },
  rejectBtn: { flex: 1, borderWidth: 1.5, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  acceptBtn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 10, paddingVertical: 10 },
});
