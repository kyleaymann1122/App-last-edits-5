import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TabSwipeContainer } from "@/components/TabSwipeContainer";
import { EmptyState } from "@/components/EmptyState";
import { LeadCard } from "@/components/LeadCard";
import { ServiceCard } from "@/components/ServiceCard";
import { WorkerCard } from "@/components/WorkerCard";
import { SERVICES } from "@/constants/data";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, workers, getMatchingLeads, unlockLead, sendOffer, offers, getUnreadNotificationsCount, getUnreadCount } = useApp();

  const [selectedService, setSelectedService] = useState("");
  const [searchArea, setSearchArea] = useState(user?.area || "");
  const [refreshing, setRefreshing] = useState(false);
  const [sendingOffer, setSendingOffer] = useState<any>(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [offerLoading, setOfferLoading] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const notifCount = user ? getUnreadNotificationsCount(user.id) : 0;
  const msgCount = user ? getUnreadCount(user.id) : 0;

  const myWorker = user ? workers.find((w) => w.userId === user.id) : null;
  const isWorker = user?.role === "worker";

  async function handleRefresh() {
    setRefreshing(true);
    await new Promise((res) => setTimeout(res, 800));
    setRefreshing(false);
  }

  async function handleSendOffer() {
    if (!sendingOffer || !myWorker || !offerPrice.trim()) return;
    setOfferLoading(true);
    try {
      await sendOffer({
        requestId: sendingOffer.id,
        workerId: myWorker.id,
        workerName: myWorker.name,
        workerRating: myWorker.rating,
        workerReviewCount: myWorker.reviewCount,
        price: parseFloat(offerPrice) || 0,
        message: offerMessage.trim() || 'يسعدني خدمتك',
      });
      setSendingOffer(null);
      setOfferPrice('');
      setOfferMessage('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } finally {
      setOfferLoading(false);
    }
  }

  const filteredWorkers = useMemo(() => {
    return workers
      .filter((w) => w.approved && !w.blocked && w.isSubscribed)
      .filter((w) => !selectedService || w.service === selectedService)
      .filter(
        (w) =>
          !searchArea.trim() ||
          w.areas.some((a) =>
            a.includes(searchArea.trim()) || searchArea.trim().includes(a)
          )
      )
      .sort((a, b) => b.rating - a.rating);
  }, [workers, selectedService, searchArea]);

  if (isWorker && myWorker) {
    const leads = getMatchingLeads(myWorker);
    const myOffers = offers.filter(o => o.workerId === myWorker.id);

    return (
      <TabSwipeContainer>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.workerHeader, { paddingTop: topPad, backgroundColor: colors.primary }]}>
          <View style={styles.workerHeaderContent}>
            <View>
              <Text style={styles.workerGreeting}>أهلاً بيك</Text>
              <Text style={styles.workerName}>{myWorker.name.split(" ")[0]}</Text>
            </View>
            <View style={styles.workerStats}>
              {myWorker.isSubscribed ? (
                <View style={styles.subActiveBadge}>
                  <Feather name="check-circle" size={13} color="#22C55E" />
                  <Text style={styles.subActiveText}>اشتراكك نشط</Text>
                </View>
              ) : (
                <Pressable
                  onPress={() => router.push("/subscription" as any)}
                  style={styles.subExpiredBadge}
                >
                  <Text style={styles.subExpiredText}>جدّد اشتراكك</Text>
                </Pressable>
              )}
            </View>
          </View>
          <View style={styles.workerStatRow}>
            <View style={styles.workerStatItem}>
              <Text style={styles.workerStatValue}>{myWorker.rating > 0 ? myWorker.rating.toFixed(1) : "–"}</Text>
              <Text style={styles.workerStatLabel}>تقييمك</Text>
            </View>
            <View style={[styles.workerStatDivider]} />
            <View style={styles.workerStatItem}>
              <Text style={styles.workerStatValue}>{leads.length}</Text>
              <Text style={styles.workerStatLabel}>طلب جديد</Text>
            </View>
            <View style={[styles.workerStatDivider]} />
            <View style={styles.workerStatItem}>
              <Text style={styles.workerStatValue}>{myOffers.length}</Text>
              <Text style={styles.workerStatLabel}>عروضك</Text>
            </View>
          </View>
        </View>

        <FlatList
          data={leads}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.leadsList, { paddingBottom: 80 + bottomPad }]}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
          }
          ListEmptyComponent={
            <EmptyState
              icon="inbox"
              title="مفيش طلبات في منطقتك دلوقتي"
              subtitle="هيجي تنبيه لما يجي طلب جديد في منطقتك"
            />
          }
          renderItem={({ item }) => {
            const unlocked = myWorker.plan === 'paid' || myWorker.unlockedLeads.includes(item.id);
            const alreadyOffered = myOffers.some(o => o.requestId === item.id);
            return (
              <View>
                <LeadCard
                  request={item}
                  unlocked={unlocked}
                  isPaidPlan={myWorker.plan === 'paid'}
                  onUnlock={async () => { await unlockLead(myWorker.id, item.id); }}
                />
                {unlocked && !alreadyOffered && (
                  <Pressable
                    style={[styles.sendOfferBtn, { backgroundColor: colors.primary }]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      setSendingOffer(item);
                      setOfferPrice('');
                      setOfferMessage('');
                    }}
                  >
                    <Feather name="send" size={14} color="#fff" />
                    <Text style={styles.sendOfferBtnText}>إرسال عرض</Text>
                  </Pressable>
                )}
                {unlocked && alreadyOffered && (
                  <View style={[styles.offeredBadge, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                    <Feather name="check-circle" size={13} color="#22C55E" />
                    <Text style={[styles.offeredText, { color: colors.mutedForeground }]}>تم إرسال العرض</Text>
                  </View>
                )}
              </View>
            );
          }}
          showsVerticalScrollIndicator={false}
        />

        {/* Send Offer Modal */}
        <Modal visible={!!sendingOffer} transparent animationType="slide" onRequestClose={() => setSendingOffer(null)}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.offerModalOverlay}>
            <View style={[styles.offerModal, { backgroundColor: colors.card }]}>
              <View style={styles.offerModalHandle} />
              <Text style={[styles.offerModalTitle, { color: colors.foreground }]}>إرسال عرض</Text>
              {sendingOffer && (
                <Text style={[styles.offerModalSub, { color: colors.mutedForeground }]} numberOfLines={1}>
                  {sendingOffer.serviceName} — {sendingOffer.area}
                </Text>
              )}
              <TextInput
                style={[styles.offerInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
                placeholder="السعر بالجنيه *"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
                value={offerPrice}
                onChangeText={setOfferPrice}
                textAlign="right"
              />
              <TextInput
                style={[styles.offerInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border, minHeight: 70, textAlignVertical: 'top' }]}
                placeholder="رسالة للعميل (اختياري)"
                placeholderTextColor={colors.mutedForeground}
                multiline
                value={offerMessage}
                onChangeText={setOfferMessage}
                textAlign="right"
              />
              <View style={styles.offerBtns}>
                <Pressable
                  style={[styles.offerCancelBtn, { borderColor: colors.border }]}
                  onPress={() => setSendingOffer(null)}
                >
                  <Text style={[styles.offerCancelText, { color: colors.foreground }]}>إلغاء</Text>
                </Pressable>
                <Pressable
                  style={[styles.offerSendBtn, { backgroundColor: offerPrice.trim() ? colors.primary : colors.muted }]}
                  onPress={handleSendOffer}
                  disabled={!offerPrice.trim() || offerLoading}
                >
                  {offerLoading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <Feather name="send" size={14} color="#fff" />
                      <Text style={styles.offerSendText}>إرسال</Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </View>
      </TabSwipeContainer>
    );
  }

  return (
    <TabSwipeContainer>
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.customerHeader, { paddingTop: topPad, backgroundColor: colors.primary }]}>
        <View style={styles.customerHeaderTop}>
          <View style={styles.headerIconGroup}>
            <Pressable style={styles.headerIconBtn} onPress={() => router.push('/conversations' as any)}>
              <Feather name="message-circle" size={23} color="#fff" />
              {msgCount > 0 && (
                <View style={styles.headerIconBadge}>
                  <Text style={styles.headerIconBadgeText}>{msgCount > 9 ? '9+' : String(msgCount)}</Text>
                </View>
              )}
            </Pressable>
            <Pressable style={styles.headerIconBtn} onPress={() => router.push('/(tabs)/notifications' as any)}>
              <Feather name="bell" size={23} color="#fff" />
              {notifCount > 0 && (
                <View style={styles.headerIconBadge}>
                  <Text style={styles.headerIconBadgeText}>{notifCount > 9 ? '9+' : String(notifCount)}</Text>
                </View>
              )}
            </Pressable>
            <Pressable
              onPress={() => router.push("/(tabs)/request")}
              style={styles.requestFab}
            >
              <Feather name="plus" size={18} color={colors.primary} />
              <Text style={[styles.requestFabText, { color: colors.primary }]}>اطلب دلوقتي</Text>
            </Pressable>
          </View>
          <View>
            <Text style={styles.greeting}>أهلاً {user?.name?.split(" ")[0] || "بيك"}</Text>
            <Text style={styles.subGreeting}>إيه اللي محتاجه النهارده؟</Text>
          </View>
        </View>

        <View style={[styles.searchBar, { backgroundColor: "rgba(255,255,255,0.95)" }]}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            value={searchArea}
            onChangeText={setSearchArea}
            placeholder="ابحث بالمنطقة..."
            placeholderTextColor={colors.mutedForeground}
            style={[styles.searchInput, { color: colors.foreground }]}
            textAlign="right"
          />
          {searchArea ? (
            <Pressable onPress={() => setSearchArea("")}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <FlatList
        data={filteredWorkers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.workersList, { paddingBottom: 80 + bottomPad }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
        ListHeaderComponent={
          <View style={styles.servicesSection}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>اختر الخدمة</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.servicesRow}
            >
              <Pressable
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSelectedService(""); }}
                style={[
                  styles.allChip,
                  {
                    backgroundColor: !selectedService ? colors.primary : colors.card,
                    borderColor: !selectedService ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.allChipText, { color: !selectedService ? "#fff" : colors.foreground }]}>
                  الكل
                </Text>
              </Pressable>
              {SERVICES.map((s) => (
                <ServiceCard
                  key={s.id}
                  {...s}
                  selected={selectedService === s.id}
                  onPress={() => setSelectedService(selectedService === s.id ? "" : s.id)}
                />
              ))}
            </ScrollView>

            <View style={styles.listHeader}>
              <Text style={[styles.resultsCount, { color: colors.mutedForeground }]}>
                {filteredWorkers.length} حرفي متاح
              </Text>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>الحرفيين المتاحين</Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="users"
            title="مفيش حرفيين في هذا البحث"
            subtitle="جرّب تغيّر الخدمة أو المنطقة"
          />
        }
        renderItem={({ item }) => <WorkerCard worker={item} />}
        showsVerticalScrollIndicator={false}
      />
    </View>
    </TabSwipeContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  sendOfferBtn: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 6,
    marginHorizontal: 14, marginTop: -4, marginBottom: 10,
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 10,
  },
  sendOfferBtnText: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_700Bold' },
  offeredBadge: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 6,
    marginHorizontal: 14, marginTop: -4, marginBottom: 10,
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 10, borderWidth: 1,
  },
  offeredText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  offerModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  offerModal: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 },
  offerModalHandle: { width: 36, height: 4, backgroundColor: '#E5E7EB', borderRadius: 2, alignSelf: 'center', marginBottom: 4 },
  offerModalTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  offerModalSub: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'right', marginTop: -4 },
  offerInput: {
    borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10,
    fontSize: 15, fontFamily: 'Cairo_400Regular',
  },
  offerBtns: { flexDirection: 'row-reverse', gap: 10, marginTop: 4 },
  offerCancelBtn: { flex: 1, borderWidth: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingVertical: 12 },
  offerCancelText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold' },
  offerSendBtn: { flex: 2, borderRadius: 10, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12 },
  offerSendText: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_700Bold' },
  customerHeader: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  customerHeaderTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  headerIconGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
    position: "relative",
  },
  headerIconBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: "#EF4444",
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  headerIconBadgeText: {
    color: "#fff",
    fontSize: 9,
    fontFamily: "Cairo_700Bold",
  },
  greeting: {
    color: "#fff",
    fontSize: 20,
    fontFamily: "Cairo_700Bold",
    textAlign: "right",
  },
  subGreeting: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    fontFamily: "Cairo_400Regular",
    textAlign: "right",
  },
  requestFab: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    alignSelf: "flex-start",
    marginTop: 4,
  },
  requestFabText: { fontSize: 13, fontFamily: "Cairo_700Bold" },
  searchBar: {
    flexDirection: "row-reverse",
    alignItems: "center",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Cairo_400Regular",
    paddingVertical: 0,
  },
  servicesSection: { padding: 14, paddingBottom: 4 },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Cairo_700Bold",
    textAlign: "right",
    marginBottom: 10,
  },
  servicesRow: {
    flexDirection: "row-reverse",
    gap: 8,
    paddingBottom: 4,
  },
  allChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    alignSelf: "flex-start",
    marginTop: 4,
    height: 70,
    justifyContent: "center",
  },
  allChipText: { fontSize: 13, fontFamily: "Cairo_600SemiBold" },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 4,
  },
  resultsCount: {
    fontSize: 12,
    fontFamily: "Cairo_400Regular",
  },
  workersList: { paddingHorizontal: 14, paddingTop: 4 },
  workerHeader: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 14,
  },
  workerHeaderContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  workerGreeting: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 13,
    fontFamily: "Cairo_400Regular",
    textAlign: "right",
  },
  workerName: {
    color: "#fff",
    fontSize: 22,
    fontFamily: "Cairo_700Bold",
    textAlign: "right",
  },
  workerStats: { alignItems: "flex-start" },
  subActiveBadge: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(34,197,94,0.15)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  subActiveText: {
    color: "#86efac",
    fontSize: 12,
    fontFamily: "Cairo_600SemiBold",
  },
  subExpiredBadge: {
    backgroundColor: "#F59E0B",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  subExpiredText: {
    color: "#fff",
    fontSize: 12,
    fontFamily: "Cairo_700Bold",
  },
  workerStatRow: {
    flexDirection: "row-reverse",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 14,
    padding: 12,
  },
  workerStatItem: { flex: 1, alignItems: "center", gap: 2 },
  workerStatValue: {
    color: "#fff",
    fontSize: 20,
    fontFamily: "Cairo_700Bold",
  },
  workerStatLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
    fontFamily: "Cairo_400Regular",
  },
  workerStatDivider: {
    width: 1,
    backgroundColor: "rgba(255,255,255,0.2)",
    marginVertical: 4,
  },
  leadsList: { padding: 12 },
});
