import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ImageConfirmModal } from "@/components/ImageConfirmModal";
import { TabSwipeContainer } from "@/components/TabSwipeContainer";
import { PaymentModal } from "@/components/PaymentModal";
import { RatingStars } from "@/components/RatingStars";
import { useApp } from "@/context/AppContext";
import { useLanguage } from "@/context/LanguageContext";
import { useColors } from "@/hooks/useColors";
import { assetToPersistableUri } from "@/utils/media";

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, workers, logout, activateSubscription, updateProfilePicture, getUnreadCount } = useApp();
  const { lang, setLang, t, isRTL } = useLanguage();
  const [showPayment, setShowPayment] = useState(false);
  const [showLangModal, setShowLangModal] = useState(false);
  const [pendingPhotoUri, setPendingPhotoUri] = useState<string | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const myWorker = user ? workers.find((w) => w.userId === user.id) : null;
  const initials = user?.name?.split(" ").slice(0, 2).map((n) => n[0]).join("") || "؟";
  const unreadCount = user ? getUnreadCount(user.id) : 0;

  async function handleLogout() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await logout();
    router.replace("/onboarding");
  }

  async function handleSubscriptionSuccess() {
    if (myWorker) {
      await activateSubscription(myWorker.id);
    }
    setShowPayment(false);
  }

  async function handlePickProfilePicture() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setPendingPhotoUri(assetToPersistableUri(result.assets[0]));
    }
  }

  async function handleConfirmProfilePicture() {
    if (!pendingPhotoUri || !user) return;
    await updateProfilePicture(user.id, pendingPhotoUri);
    setPendingPhotoUri(null);
  }

  async function toggleLanguage(newLang: "ar" | "en") {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await setLang(newLang);
    setShowLangModal(false);
  }

  const menuItems = [
    ...(user?.role === "worker" && myWorker
      ? [
          {
            icon: "shield" as const,
            label: isRTL ? "التحقق من الهوية" : "ID Verification",
            sub: myWorker.idVerified
              ? (isRTL ? "✓ موثق بالهوية" : "✓ ID Verified")
              : myWorker.idSubmitted
                ? (isRTL ? "قيد المراجعة" : "Under Review")
                : (isRTL ? "ارفع بطاقتك للحصول على شارة موثق" : "Upload ID for verified badge"),
            onPress: () => router.push("/id-verification"),
            color: myWorker.idVerified ? "#22C55E" : colors.primary,
          },
          {
            icon: "briefcase" as const,
            label: isRTL ? "ملفي وأعمالي" : "My Profile & Work",
            sub: isRTL ? "عدّل نبذتك وأضف صور أعمالك السابقة" : "Edit bio & add portfolio",
            onPress: () => router.push(`/worker/${myWorker.id}`),
            color: colors.accent,
          },
          {
            icon: "credit-card" as const,
            label: myWorker.isSubscribed
              ? (isRTL ? "اشتراكك نشط" : "Subscription Active")
              : (isRTL ? "تفعيل الاشتراك" : "Activate Subscription"),
            sub: myWorker.isSubscribed
              ? `${isRTL ? "ينتهي" : "Expires"} ${myWorker.subscriptionExpiry ? new Date(myWorker.subscriptionExpiry).toLocaleDateString("ar-EG") : ""}`
              : "49.99 جنيه / شهر",
            onPress: () => !myWorker.isSubscribed && setShowPayment(true),
            color: myWorker.isSubscribed ? "#22C55E" : colors.accent,
          },
        ]
      : []),
    ...(user?.role === "customer"
      ? [
          {
            icon: "tool" as const,
            label: isRTL ? "سجّل كحرفي" : "Register as Worker",
            sub: isRTL ? "اكسب من مهارتك" : "Earn from your skills",
            onPress: () => router.push("/worker-signup"),
            color: colors.accent,
          },
        ]
      : []),
    ...(user?.role !== 'worker' ? [{
      icon: "message-circle" as const,
      label: isRTL ? "المحادثات" : "Messages",
      sub: unreadCount > 0
        ? `${unreadCount} ${isRTL ? "رسالة غير مقروءة" : "unread"}`
        : (isRTL ? "محادثاتك مع العملاء والحرفيين" : "Your conversations"),
      onPress: () => router.push("/conversations"),
      color: colors.primary,
    }] : []),
    {
      icon: "globe" as const,
      label: t.language,
      sub: lang === "ar" ? "العربية" : "English",
      onPress: () => setShowLangModal(true),
      color: colors.primary,
    },
    {
      icon: "help-circle" as const,
      label: t.help,
      sub: isRTL ? "نحن هنا دائماً" : "We are always here",
      onPress: () => router.push("/help"),
      color: colors.mutedForeground,
    },
    {
      icon: "shield" as const,
      label: isRTL ? "الشروط والخصوصية" : "Terms & Privacy",
      sub: isRTL ? "سياسة الاستخدام" : "Usage policy",
      onPress: () => {},
      color: colors.mutedForeground,
    },
    {
      icon: "log-out" as const,
      label: isRTL ? "تسجيل الخروج" : "Sign Out",
      sub: "",
      onPress: handleLogout,
      color: colors.destructive,
    },
  ];

  return (
    <TabSwipeContainer>
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.primary }]}>
        <Pressable onPress={handlePickProfilePicture} style={styles.avatarWrap}>
          {user?.profilePicture ? (
            <Image source={{ uri: user.profilePicture }} style={styles.avatarImg} contentFit="cover" />
          ) : (
            <View style={[styles.avatar, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
              <Text style={styles.initials}>{initials}</Text>
            </View>
          )}
          <View style={styles.cameraOverlay}>
            <Feather name="camera" size={14} color="#fff" />
          </View>
        </Pressable>
        <Text style={styles.userName}>{user?.name || "المستخدم"}</Text>
        <View style={styles.roleBadge}>
          <Feather
            name={user?.role === "worker" ? "tool" : "home"}
            size={12}
            color="#fff"
          />
          <Text style={styles.roleText}>
            {user?.role === "worker" ? (isRTL ? "حرفي" : "Worker") : user?.role === "admin" ? (isRTL ? "مدير" : "Admin") : (isRTL ? "عميل" : "Customer")}
          </Text>
        </View>
        {user?.area && (
          <View style={styles.areaRow}>
            <Text style={styles.areaText}>{user.area}</Text>
            <Feather name="map-pin" size={12} color="rgba(255,255,255,0.7)" />
          </View>
        )}
        {myWorker && (
          <View style={[styles.planBadge, { backgroundColor: myWorker.plan === "paid" ? "#F59E0B" : "rgba(255,255,255,0.15)" }]}>
            <Feather name={myWorker.plan === "paid" ? "star" : "user"} size={11} color="#fff" />
            <Text style={styles.planBadgeText}>
              {myWorker.plan === "paid" ? (isRTL ? "خطة مدفوعة" : "Paid Plan") : (isRTL ? "خطة مجانية" : "Free Plan")}
            </Text>
          </View>
        )}
      </View>

      {myWorker && myWorker.reviewCount > 0 && (
        <View style={[styles.ratingBanner, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.ratingText, { color: colors.mutedForeground }]}>
            ({myWorker.reviewCount} {isRTL ? "تقييم" : "reviews"})
          </Text>
          <Text style={[styles.ratingNum, { color: colors.foreground }]}>{myWorker.rating.toFixed(1)}</Text>
          <RatingStars rating={myWorker.rating} size={16} />
          <Text style={[styles.ratingLabel, { color: colors.foreground }]}>{isRTL ? "تقييمك العام" : "Your Rating"}</Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={[styles.menuList, { paddingBottom: 80 + bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        {menuItems.map((item, i) => (
          <Pressable
            key={i}
            onPress={item.onPress}
            style={({ pressed }) => [
              styles.menuItem,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Feather name="chevron-left" size={18} color={colors.mutedForeground} />
            <View style={styles.menuContent}>
              <Text style={[styles.menuLabel, { color: item.color === colors.destructive ? colors.destructive : colors.foreground }]}>
                {item.label}
              </Text>
              {item.sub ? (
                <Text style={[styles.menuSub, { color: colors.mutedForeground }]}>{item.sub}</Text>
              ) : null}
            </View>
            <View style={[styles.menuIcon, { backgroundColor: item.color + "15" }]}>
              <Feather name={item.icon} size={18} color={item.color} />
            </View>
          </Pressable>
        ))}

        <Text style={[styles.version, { color: colors.mutedForeground }]}>
          WeDoDo v1.0.0 — {isRTL ? "خدمات منزلية موثوقة" : "Trusted Home Services"}
        </Text>
      </ScrollView>

      <PaymentModal
        visible={showPayment}
        onClose={() => setShowPayment(false)}
        onSuccess={handleSubscriptionSuccess}
      />

      <Modal visible={showLangModal} transparent animationType="fade" onRequestClose={() => setShowLangModal(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowLangModal(false)}>
          <View style={[styles.langSheet, { backgroundColor: colors.card }]}>
            <Text style={[styles.langSheetTitle, { color: colors.foreground }]}>{t.language}</Text>
            {[
              { code: "ar" as const, label: "العربية", flag: "🇪🇬" },
              { code: "en" as const, label: "English", flag: "🇬🇧" },
            ].map(opt => (
              <Pressable
                key={opt.code}
                onPress={() => toggleLanguage(opt.code)}
                style={[styles.langOption, { borderColor: lang === opt.code ? colors.primary : colors.border, backgroundColor: lang === opt.code ? colors.primary + "10" : "transparent" }]}
              >
                <View style={[styles.langRadio, { borderColor: lang === opt.code ? colors.primary : colors.border, backgroundColor: lang === opt.code ? colors.primary : "transparent" }]}>
                  {lang === opt.code && <View style={styles.langRadioInner} />}
                </View>
                <Text style={[styles.langOptionText, { color: colors.foreground }]}>{opt.flag} {opt.label}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>

      <ImageConfirmModal
        visible={!!pendingPhotoUri}
        imageUri={pendingPhotoUri}
        label="تأكيد صورة الملف الشخصي"
        confirmLabel="حفظ الصورة"
        onConfirm={handleConfirmProfilePicture}
        onRetake={() => { setPendingPhotoUri(null); handlePickProfilePicture(); }}
        onCancel={() => setPendingPhotoUri(null)}
      />
    </View>
    </TabSwipeContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 20, alignItems: "center", gap: 6 },
  avatarWrap: { position: "relative", marginBottom: 4 },
  avatar: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  avatarImg: { width: 80, height: 80, borderRadius: 40 },
  cameraOverlay: {
    position: "absolute", bottom: 0, right: 0,
    backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 12,
    width: 26, height: 26, alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "#fff",
  },
  initials: { color: "#fff", fontSize: 28, fontFamily: "Cairo_700Bold" },
  userName: { color: "#fff", fontSize: 20, fontFamily: "Cairo_700Bold" },
  roleBadge: { flexDirection: "row-reverse", alignItems: "center", gap: 5, backgroundColor: "rgba(255,255,255,0.15)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  roleText: { color: "#fff", fontSize: 12, fontFamily: "Cairo_600SemiBold" },
  planBadge: { flexDirection: "row-reverse", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 16 },
  planBadgeText: { color: "#fff", fontSize: 11, fontFamily: "Cairo_600SemiBold" },
  areaRow: { flexDirection: "row-reverse", alignItems: "center", gap: 4 },
  areaText: { color: "rgba(255,255,255,0.75)", fontSize: 12, fontFamily: "Cairo_400Regular" },
  ratingBanner: { flexDirection: "row-reverse", alignItems: "center", gap: 8, margin: 12, borderRadius: 12, borderWidth: 1, padding: 12 },
  ratingLabel: { flex: 1, fontSize: 14, fontFamily: "Cairo_600SemiBold", textAlign: "right" },
  ratingNum: { fontSize: 16, fontFamily: "Cairo_700Bold" },
  ratingText: { fontSize: 12, fontFamily: "Cairo_400Regular" },
  menuList: { padding: 12, gap: 8 },
  menuItem: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 14, borderWidth: 1, padding: 14 },
  menuIcon: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  menuContent: { flex: 1, gap: 2 },
  menuLabel: { fontSize: 15, fontFamily: "Cairo_600SemiBold", textAlign: "right" },
  menuSub: { fontSize: 12, fontFamily: "Cairo_400Regular", textAlign: "right" },
  version: { fontSize: 11, fontFamily: "Cairo_400Regular", textAlign: "center", marginTop: 8 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center", padding: 32 },
  langSheet: { width: "100%", borderRadius: 20, padding: 20, gap: 12 },
  langSheetTitle: { fontSize: 18, fontFamily: "Cairo_700Bold", textAlign: "center", marginBottom: 4 },
  langOption: { flexDirection: "row-reverse", alignItems: "center", gap: 12, borderRadius: 12, borderWidth: 1.5, padding: 14 },
  langRadio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  langRadioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#fff" },
  langOptionText: { fontSize: 16, fontFamily: "Cairo_600SemiBold", flex: 1 },
});
