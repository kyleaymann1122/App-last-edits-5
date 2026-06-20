import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HELP_ISSUE_TYPES } from '@/constants/data';
import { SupportChat, SupportMessage, useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';

type Tab = 'complaint' | 'chat';

function nowTime() {
  return new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}

const KB: { patterns: string[]; response: string }[] = [
  {
    patterns: ['مرحبا', 'اهلا', 'السلام', 'هاي', 'hello', 'hi', 'ازيك', 'عامل ايه'],
    response: 'أهلاً وسهلاً! 👋 أنا مساعد WeDoDo الذكي.\n\nيمكنك السؤال عن:\n• طريقة طلب خدمة\n• التسجيل كحرفي\n• الخطط والأسعار\n• التحقق من الهوية\n• أي استفسار تاني 😊',
  },
  {
    patterns: ['طلب', 'اطلب', 'خدمة', 'محتاج', 'كيف أطلب', 'عايز'],
    response: 'لطلب خدمة في WeDoDo:\n\n1️⃣ اضغط على زر "اطلب" في القائمة السفلية\n2️⃣ اختر نوع الخدمة (كهرباء، سباكة، دهانات...)\n3️⃣ حدد منطقتك ودرجة الإلحاح\n4️⃣ اكتب وصف تفصيلي للمشكلة\n5️⃣ انتظر عروض الحرفيين وقارن الأسعار!\n\nهل عندك مشكلة في خطوة معينة؟',
  },
  {
    patterns: ['سجل', 'تسجيل', 'حرفي', 'أكسب', 'عامل', 'register', 'اشتغل'],
    response: 'للتسجيل كحرفي في WeDoDo:\n\n1️⃣ في شاشة البداية اختر "أنا حرفي"\n2️⃣ أدخل بياناتك وخبرتك ومناطق عملك\n3️⃣ اختر الخطة المناسبة\n4️⃣ انتظر موافقة الإدارة\n\n✅ بعد الموافقة تقدر تستقبل طلبات وترسل عروض للعملاء!',
  },
  {
    patterns: ['خطة', 'اشتراك', 'سعر', 'مدفوع', 'مجاني', 'كام', 'فلوس', 'plan'],
    response: '💰 خطط WeDoDo:\n\n🆓 الخطة المجانية:\n• استعراض الطلبات المتاحة\n• كشف بيانات العميل بـ 5 جنيه للطلب\n\n⭐ الخطة المدفوعة (49.99 جنيه/شهر):\n• كشف غير محدود لبيانات العملاء\n• ظهور في خريطة التطبيق\n• إرسال عروض للعملاء\n\nمن الملف الشخصي تقدر تفعّل الاشتراك!',
  },
  {
    patterns: ['تقييم', 'نجوم', 'review', 'تقييمي', 'قيّم'],
    response: '⭐ نظام التقييم:\n\n• العميل يقيّم الحرفي بعد إتمام الشغل فقط\n• التقييم من 1 إلى 5 نجوم مع تعليق\n• التقييمات بتساعد العملاء الجُدد على الاختيار\n\nلتقييم حرفي:\nاضغط "قيّم الحرفي" في صفحة طلباتك بعد إتمام الشغل ✅',
  },
  {
    patterns: ['هوية', 'بطاقة', 'توثيق', 'موثق', 'verification', 'id'],
    response: '🛡️ التحقق من الهوية:\n\nالتحقق يمنحك شارة "موثق بالهوية" اللي بتزيد ثقة العملاء!\n\nالخطوات:\n1️⃣ الملف الشخصي ← التحقق من الهوية\n2️⃣ ارفع صورة الوجه الأمامي والخلفي للبطاقة\n3️⃣ انتظر مراجعة الإدارة (24-48 ساعة)\n\nبعد الموافقة ✅ تظهر شارة الموثق في بروفايلك',
  },
  {
    patterns: ['محادثة', 'رسايل', 'تواصل', 'دردشة', 'تكلم', 'message', 'chat'],
    response: '💬 المحادثات في WeDoDo:\n\nبعد قبول عرض الحرفي، تقدر تتكلم معه مباشرة من التطبيق!\n\nالوصول للمحادثات:\n• من طلباتك ← اضغط قبول على العرض\n• من بروفايل الحرفي ← زر رسالة\n\nكمان في محادثة مباشرة من خريطة التطبيق 🗺️',
  },
  {
    patterns: ['خريطة', 'مكاني', 'قريب', 'map', 'location'],
    response: '🗺️ خريطة WeDoDo:\n\n• للعملاء: بتعرض الحرفيين المتاحين قريب منك\n• للحرفيين: بتعرض الطلبات القريبة منك\n\nاضغط على أي دبوس على الخريطة لتشوف التفاصيل وتبعت رسالة مباشرة!\n\nالخريطة بتشتغل على موبايل فقط 📱',
  },
  {
    patterns: ['عرض', 'عروض', 'offer', 'سعر حرفي', 'بيعرض'],
    response: '💼 نظام العروض:\n\n1️⃣ الحرفي بيبعت عرض بالسعر والوصف\n2️⃣ العميل بيشوف كل العروض مع تقييمات الحرفيين\n3️⃣ العميل بيختار الأنسب ويضغط "قبول"\n4️⃣ بعد القبول تُفتح محادثة مباشرة بينهم!\n\nالعملية كلها من داخل التطبيق 🎉',
  },
  {
    patterns: ['صورة', 'بروفايل', 'ملف', 'profile', 'حساب', 'أعمال سابقة', 'portfolio'],
    response: '👤 الملف الشخصي:\n\n• تغيير الصورة الشخصية: اضغط على الصورة في الملف\n• إضافة أعمال سابقة: من بروفايلك ← "أعمال سابقة"\n• عرض الأعمال: العملاء يشوفوا أشغالك قبل القبول\n\nالملف القوي = عملاء أكتر! 💪',
  },
  {
    patterns: ['دفع', 'كيف أدفع', 'payment', 'كارت', 'فيزا'],
    response: '💳 الدفع في WeDoDo:\n\n• الاشتراك الشهري (49.99 جنيه) بيتم من الملف الشخصي\n• الدفع بالبطاقة البنكية أو المحفظة\n• كشف الطلبات الفردي (5 جنيه/طلب) للخطة المجانية\n\nملاحظة: الدفع بين العميل والحرفي يتم بعد الاتفاق عبر المحادثة',
  },
  {
    patterns: ['مشكلة', 'خطأ', 'بيشتغلش', 'error', 'مش شغال', 'بطيء'],
    response: 'آسف إنك بتواجه مشكلة! 😔\n\nجرب الأول:\n1️⃣ أعد تشغيل التطبيق\n2️⃣ تحقق من اتصال الإنترنت\n3️⃣ تأكد من آخر تحديث للتطبيق\n\nلو المشكلة مستمرة، اضغط زر "التحدث مع موظف" وهنساعدك فوراً! 👆',
  },
  {
    patterns: ['شكرا', 'شكراً', 'thanks', 'thnx', 'تمام', 'حلو', 'كويس', 'ممتاز'],
    response: 'العفو! سعيد إني قدرت أساعدك 😊\n\nلو محتاج أي حاجة تانية، أنا هنا دايماً!\n\nتقدر دايماً تتحدث مع أحد موظفينا بالضغط على زر "التحدث مع موظف" 🎧',
  },
];

function getBotResponse(text: string): string {
  const lower = text.toLowerCase();
  for (const entry of KB) {
    if (entry.patterns.some(p => lower.includes(p))) {
      return entry.response;
    }
  }
  return 'مش فاهم سؤالك كويس 🤔\n\nحاول تسأل بشكل أبسط، أو اضغط "التحدث مع موظف" وهيساعدك أحد من فريقنا مباشرة! 🎧\n\nيمكنك كمان السؤال عن:\n• طلب خدمة\n• التسجيل كحرفي\n• الخطط والأسعار\n• مشاكل في التطبيق';
}

export default function HelpScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, isLoading, getOrCreateSupportChat, addSupportMessage, escalateSupportChat, supportChats } = useApp();
  const { t, isRTL } = useLanguage();

  const [activeTab, setActiveTab] = useState<Tab>('chat');
  const [selectedIssue, setSelectedIssue] = useState('');
  const [issueDesc, setIssueDesc] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [initDone, setInitDone] = useState(false);
  const chatRef = useRef<FlatList>(null);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const currentChat: SupportChat | null = currentChatId
    ? supportChats.find(c => c.id === currentChatId) || null
    : null;

  const messages: SupportMessage[] = currentChat?.messages || [];
  const isEscalated = currentChat?.status === 'escalated';

  // Wait for data to load before initializing chat (avoids stale-state bugs)
  useEffect(() => {
    if (user && !isLoading && activeTab === 'chat' && !initDone) {
      initChat();
    }
  }, [user, isLoading, activeTab, initDone]);

  async function initChat() {
    if (!user) return;
    setInitDone(true);
    const chat = await getOrCreateSupportChat(user.id, user.name);
    setCurrentChatId(chat.id);
    if (chat.messages.length === 0) {
      await addSupportMessage(chat.id, {
        text: `أهلاً ${user.name}! 👋 أنا مساعد WeDoDo الذكي.\n\nكيف أقدر أساعدك اليوم؟ اكتب سؤالك أو اختر من الموضوعات الشائعة أدناه.`,
        sender: 'bot',
        time: nowTime(),
      });
    }
    setTimeout(() => chatRef.current?.scrollToEnd({ animated: false }), 300);
  }

  async function sendSupportMessage(text?: string) {
    const userText = (text || chatInput).trim();
    if (!userText) return;
    if (!user) {
      // Not logged in — ask them to log in
      return;
    }

    // Ensure chat is initialized
    let chatId = currentChatId;
    if (!chatId) {
      const chat = await getOrCreateSupportChat(user.id, user.name);
      chatId = chat.id;
      setCurrentChatId(chatId);
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setChatInput('');

    await addSupportMessage(chatId, {
      text: userText,
      sender: 'user',
      time: nowTime(),
    });
    setTimeout(() => chatRef.current?.scrollToEnd({ animated: true }), 100);

    // Bot reply (only if not escalated to human)
    const chat = supportChats.find(c => c.id === chatId);
    const escalated = chat?.status === 'escalated';

    if (!escalated) {
      setIsTyping(true);
      await new Promise(r => setTimeout(r, 900 + Math.random() * 700));
      setIsTyping(false);
      const botText = getBotResponse(userText);
      await addSupportMessage(chatId, {
        text: botText,
        sender: 'bot',
        time: nowTime(),
      });
      setTimeout(() => chatRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }

  async function handleEscalate() {
    let chatId = currentChatId;
    if (!chatId || !user) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await escalateSupportChat(chatId);
    await addSupportMessage(chatId, {
      text: '✅ تم تحويل المحادثة لفريق الدعم البشري. سيرد عليك أحد موظفينا في أقرب وقت ممكن (خلال ساعات العمل 9ص - 9م).',
      sender: 'bot',
      time: nowTime(),
    });
    setTimeout(() => chatRef.current?.scrollToEnd({ animated: true }), 100);
  }

  async function handleSubmitComplaint() {
    if (!selectedIssue || !issueDesc.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSubmitted(true);
  }

  const quickTopics = [
    { icon: '📱', label: 'طلب خدمة' },
    { icon: '👷', label: 'تسجيل حرفي' },
    { icon: '💳', label: 'الأسعار' },
    { icon: '🛡️', label: 'توثيق الهوية' },
    { icon: '⭐', label: 'التقييمات' },
    { icon: '💬', label: 'المحادثات' },
    { icon: '🗺️', label: 'الخريطة' },
  ];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={0}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.primary }]}>
          <Pressable onPress={() => router.back()} style={styles.headerBtn}>
            <Feather name={isRTL ? 'chevron-right' : 'chevron-left'} size={24} color="#fff" />
          </Pressable>
          <Text style={styles.headerTitle}>{t.help}</Text>
          {activeTab === 'chat' && !isEscalated ? (
            <Pressable onPress={handleEscalate} style={[styles.escalateBtn, { backgroundColor: 'rgba(255,255,255,0.18)' }]}>
              <Feather name="headphones" size={14} color="#fff" />
              <Text style={styles.escalateBtnText}>موظف</Text>
            </Pressable>
          ) : (
            <View style={styles.headerBtn} />
          )}
        </View>

        {isEscalated && activeTab === 'chat' && (
          <View style={[styles.escalatedBanner, { backgroundColor: '#FEF3C7', borderColor: '#F59E0B40' }]}>
            <Feather name="headphones" size={14} color="#92400E" />
            <Text style={[styles.escalatedText, { color: '#92400E' }]}>
              تم التحويل لفريق الدعم — سيرد عليك قريباً
            </Text>
          </View>
        )}

        <View style={[styles.tabs, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          {([['chat', '💬 المحادثة المباشرة'], ['complaint', '📋 الشكاوي']] as [Tab, string][]).map(([key, label]) => (
            <Pressable
              key={key} onPress={() => setActiveTab(key)}
              style={[styles.tab, activeTab === key && [styles.tabActive, { borderBottomColor: colors.primary }]]}
            >
              <Text style={[styles.tabText, { color: activeTab === key ? colors.primary : colors.mutedForeground }]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        {activeTab === 'chat' ? (
          <View style={{ flex: 1 }}>
            {!user ? (
              <View style={styles.loginPrompt}>
                <Feather name="message-circle" size={48} color={colors.muted} />
                <Text style={[styles.loginPromptTitle, { color: colors.foreground }]}>سجّل الدخول للمحادثة</Text>
                <Text style={[styles.loginPromptSub, { color: colors.mutedForeground }]}>
                  المحادثة مع الدعم متاحة للمستخدمين المسجلين فقط
                </Text>
                <Pressable onPress={() => router.push('/sign-in')} style={[styles.loginBtn, { backgroundColor: colors.primary }]}>
                  <Text style={styles.loginBtnText}>سجل الدخول</Text>
                </Pressable>
              </View>
            ) : (
              <>
                {messages.length <= 1 && (
                  <ScrollView
                    horizontal showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.quickTopicsRow}
                    style={[styles.quickTopicsScroll, { borderBottomColor: colors.border }]}
                  >
                    {quickTopics.map((topic, i) => (
                      <Pressable
                        key={i}
                        onPress={() => sendSupportMessage(topic.label)}
                        style={[styles.quickTopic, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '30' }]}
                      >
                        <Text style={styles.quickTopicIcon}>{topic.icon}</Text>
                        <Text style={[styles.quickTopicLabel, { color: colors.primary }]}>{topic.label}</Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                )}

                <FlatList
                  ref={chatRef}
                  data={messages}
                  keyExtractor={m => m.id}
                  contentContainerStyle={[styles.chatList, { paddingBottom: 16 }]}
                  showsVerticalScrollIndicator={false}
                  onContentSizeChange={() => chatRef.current?.scrollToEnd({ animated: false })}
                  renderItem={({ item: msg }) => (
                    <View style={[styles.msgRow, { justifyContent: msg.sender === 'user' ? 'flex-start' : 'flex-end' }]}>
                      {msg.sender !== 'user' && (
                        <View style={[styles.botAvatar, { backgroundColor: msg.sender === 'agent' ? '#F59E0B' : colors.primary }]}>
                          <Feather name={msg.sender === 'agent' ? 'user' : 'cpu'} size={13} color="#fff" />
                        </View>
                      )}
                      <View style={[
                        styles.bubble,
                        msg.sender === 'user'
                          ? { backgroundColor: colors.primary }
                          : { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 },
                      ]}>
                        {msg.sender === 'agent' && (
                          <Text style={[styles.agentLabel, { color: '#F59E0B' }]}>🎧 موظف الدعم</Text>
                        )}
                        <Text style={[styles.bubbleText, { color: msg.sender === 'user' ? '#fff' : colors.foreground, textAlign: 'right' }]}>
                          {msg.text}
                        </Text>
                        <Text style={[styles.bubbleTime, { color: msg.sender === 'user' ? 'rgba(255,255,255,0.65)' : colors.mutedForeground }]}>
                          {msg.time}
                        </Text>
                      </View>
                    </View>
                  )}
                  ListEmptyComponent={
                    <View style={styles.emptyChat}>
                      <Feather name="cpu" size={40} color={colors.muted} />
                      <Text style={[styles.emptyChatText, { color: colors.mutedForeground }]}>المساعد الذكي جاهز للمساعدة</Text>
                    </View>
                  }
                />

                {isTyping && (
                  <View style={styles.typingRow}>
                    <View style={[styles.botAvatar, { backgroundColor: colors.primary }]}>
                      <Feather name="cpu" size={13} color="#fff" />
                    </View>
                    <View style={[styles.typingBubble, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <Text style={[styles.typingDots, { color: colors.mutedForeground }]}>• • •</Text>
                    </View>
                  </View>
                )}

                <View style={[styles.chatInputRow, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: bottomPad + 8 }]}>
                  <View style={[styles.pill, { backgroundColor: colors.background, borderColor: colors.border }]}>
                    <TextInput
                      value={chatInput}
                      onChangeText={setChatInput}
                      placeholder={t.typeMessage}
                      placeholderTextColor={colors.mutedForeground}
                      style={[styles.chatInput, { color: colors.foreground }]}
                      textAlign="right"
                      onSubmitEditing={() => sendSupportMessage()}
                      returnKeyType="send"
                      multiline
                    />
                  </View>
                  <Pressable
                    onPress={() => sendSupportMessage()}
                    disabled={!chatInput.trim()}
                    style={[styles.sendBtn, { backgroundColor: chatInput.trim() ? colors.primary : colors.muted }]}
                  >
                    <Feather name="send" size={18} color="#fff" />
                  </Pressable>
                </View>
              </>
            )}
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={[styles.body, { paddingBottom: 40 + bottomPad }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {submitted ? (
              <View style={styles.successWrap}>
                <View style={[styles.successIcon, { backgroundColor: '#D1FAE5' }]}>
                  <Feather name="check-circle" size={48} color="#22C55E" />
                </View>
                <Text style={[styles.successTitle, { color: colors.foreground }]}>تم إرسال شكواك بنجاح</Text>
                <Text style={[styles.successSub, { color: colors.mutedForeground }]}>هنتواصل معاك خلال 24 ساعة</Text>
                <Pressable
                  onPress={() => { setSubmitted(false); setSelectedIssue(''); setIssueDesc(''); }}
                  style={[styles.resetBtn, { backgroundColor: colors.primary }]}
                >
                  <Text style={styles.resetBtnText}>شكوى جديدة</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.formWrap}>
                <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t.issueType}</Text>
                <View style={styles.issueGrid}>
                  {HELP_ISSUE_TYPES.map(issue => (
                    <Pressable
                      key={issue.id}
                      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSelectedIssue(issue.id); }}
                      style={[styles.issueChip, { backgroundColor: selectedIssue === issue.id ? colors.primary : colors.card, borderColor: selectedIssue === issue.id ? colors.primary : colors.border }]}
                    >
                      <Text style={[styles.issueText, { color: selectedIssue === issue.id ? '#fff' : colors.foreground }]}>{issue.name}</Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={[styles.sectionTitle, { color: colors.foreground, marginTop: 8 }]}>{t.issueDesc}</Text>
                <TextInput
                  value={issueDesc}
                  onChangeText={setIssueDesc}
                  placeholder={t.issueDescPlaceholder}
                  placeholderTextColor={colors.mutedForeground}
                  multiline numberOfLines={5}
                  textAlign="right" textAlignVertical="top"
                  style={[styles.textarea, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                />
                <Pressable
                  onPress={handleSubmitComplaint}
                  disabled={!selectedIssue || !issueDesc.trim()}
                  style={[styles.submitBtn, { backgroundColor: selectedIssue && issueDesc.trim() ? colors.primary : colors.muted }]}
                >
                  <Feather name="send" size={18} color="#fff" />
                  <Text style={styles.submitText}>{t.sendComplaint}</Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14 },
  headerBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#fff', fontSize: 18, fontFamily: 'Cairo_700Bold' },
  escalateBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  escalateBtnText: { color: '#fff', fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  escalatedBanner: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, padding: 10, paddingHorizontal: 16, borderBottomWidth: 1 },
  escalatedText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', flex: 1, textAlign: 'right' },
  tabs: { flexDirection: 'row-reverse', borderBottomWidth: 1 },
  tab: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomWidth: 2 },
  tabText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  quickTopicsScroll: { maxHeight: 54, borderBottomWidth: 1 },
  quickTopicsRow: { paddingHorizontal: 12, paddingVertical: 8, gap: 8, flexDirection: 'row-reverse' },
  quickTopic: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  quickTopicIcon: { fontSize: 14 },
  quickTopicLabel: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  chatList: { padding: 12, gap: 4 },
  emptyChat: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyChatText: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'center' },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 8 },
  botAvatar: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  bubble: { maxWidth: '78%', borderRadius: 16, padding: 12, gap: 4 },
  agentLabel: { fontSize: 10, fontFamily: 'Cairo_600SemiBold', textAlign: 'right', marginBottom: 2 },
  bubbleText: { fontSize: 13, fontFamily: 'Cairo_400Regular', lineHeight: 21 },
  bubbleTime: { fontSize: 10, fontFamily: 'Cairo_400Regular', textAlign: 'left' },
  typingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  typingBubble: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1 },
  typingDots: { fontSize: 16, letterSpacing: 4 },
  chatInputRow: { flexDirection: 'row-reverse', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1 },
  pill: { flex: 1, borderRadius: 24, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 4, minHeight: 44, justifyContent: 'center' },
  chatInput: { fontSize: 14, fontFamily: 'Cairo_400Regular', paddingVertical: 8, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 0 },
  loginPrompt: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  loginPromptTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  loginPromptSub: { fontSize: 14, fontFamily: 'Cairo_400Regular', textAlign: 'center', lineHeight: 22 },
  loginBtn: { borderRadius: 12, paddingHorizontal: 28, paddingVertical: 12 },
  loginBtnText: { color: '#fff', fontSize: 15, fontFamily: 'Cairo_700Bold' },
  body: { padding: 16, gap: 16 },
  successWrap: { alignItems: 'center', paddingVertical: 48, gap: 16 },
  successIcon: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  successTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  successSub: { fontSize: 14, fontFamily: 'Cairo_400Regular', textAlign: 'center' },
  resetBtn: { borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, marginTop: 8 },
  resetBtnText: { color: '#fff', fontSize: 15, fontFamily: 'Cairo_700Bold' },
  formWrap: { gap: 12 },
  sectionTitle: { fontSize: 15, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  issueGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  issueChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1.5 },
  issueText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  textarea: { borderWidth: 1.5, borderRadius: 12, padding: 14, fontSize: 14, fontFamily: 'Cairo_400Regular', minHeight: 120 },
  submitBtn: { flexDirection: 'row-reverse', borderRadius: 14, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', gap: 8 },
  submitText: { color: '#fff', fontSize: 16, fontFamily: 'Cairo_700Bold' },
});
