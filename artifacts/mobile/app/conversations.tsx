import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `${mins} د`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} س`;
  return `${Math.floor(hours / 24)} ي`;
}

export default function ConversationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, getConversations, getMessages, getUnreadCount, chatMessages } = useApp();
  const { isRTL } = useLanguage();

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const myConvs = user ? getConversations(user.id) : [];
  const totalUnread = user ? getUnreadCount(user.id) : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.primary }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name={isRTL ? 'chevron-right' : 'chevron-left'} size={24} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>محادثاتي</Text>
        {totalUnread > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadBadgeText}>{totalUnread}</Text>
          </View>
        )}
        {totalUnread === 0 && <View style={styles.backBtn} />}
      </View>

      <FlatList
        data={myConvs}
        keyExtractor={c => c.id}
        contentContainerStyle={[styles.list, { paddingBottom: 40 + bottomPad }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Feather name="message-circle" size={56} color={colors.muted} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>مفيش محادثات دلوقتي</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              بعد قبول عرض حرفي، تقدر تتكلم معه من هنا
            </Text>
          </View>
        }
        renderItem={({ item: conv }) => {
          if (!user) return null;
          const otherIdx = conv.participants[0] === user.id ? 1 : 0;
          const otherName = conv.participantNames[otherIdx];
          const otherId = conv.participants[otherIdx];
          const initials = otherName.split(' ').slice(0, 2).map(n => n[0]).join('');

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
                  {lastMsg ? (lastMsg.senderId === user.id ? `أنت: ${lastMsg.text}` : lastMsg.text) : (conv.requestId ? 'محادثة خاصة بطلب خدمة' : 'ابدأ المحادثة')}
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

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14 },
  headerTitle: { color: '#fff', fontSize: 18, fontFamily: 'Cairo_700Bold' },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  unreadBadge: { backgroundColor: '#EF4444', borderRadius: 12, minWidth: 24, height: 24, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  unreadBadgeText: { color: '#fff', fontSize: 11, fontFamily: 'Cairo_700Bold' },
  list: { padding: 12, gap: 2 },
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
});
