import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { FlatList, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppNotification, useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';
import { TabSwipeContainer } from '@/components/TabSwipeContainer';

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `منذ ${hrs} ساعة`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'منذ يوم';
  return `منذ ${days} أيام`;
}

const TYPE_CONFIG: Record<AppNotification['type'], { icon: string; color: string }> = {
  new_offer:      { icon: 'tag',        color: '#F4900A' },
  offer_accepted: { icon: 'check-circle', color: '#22C55E' },
  new_message:    { icon: 'message-circle', color: '#3B82F6' },
  new_lead:       { icon: 'briefcase',  color: '#8B5CF6' },
  id_approved:    { icon: 'shield',     color: '#1A6B3C' },
  worker_approved:{ icon: 'user-check', color: '#1A6B3C' },
};

function NotifItem({ notif, onPress }: { notif: AppNotification; onPress: () => void }) {
  const colors = useColors();
  const cfg = TYPE_CONFIG[notif.type];

  return (
    <TouchableOpacity
      style={[
        styles.item,
        {
          backgroundColor: notif.read ? colors.card : colors.primary + '12',
          borderBottomColor: colors.border,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.72}
    >
      <View style={[styles.iconWrap, { backgroundColor: cfg.color + '1A' }]}>
        <Feather name={cfg.icon as any} size={20} color={cfg.color} />
      </View>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.foreground, fontFamily: 'Cairo_700Bold' }]}>
          {notif.title}
        </Text>
        <Text
          style={[styles.body, { color: colors.mutedForeground, fontFamily: 'Cairo_400Regular' }]}
          numberOfLines={2}
        >
          {notif.body}
        </Text>
        <Text style={[styles.time, { color: colors.mutedForeground, fontFamily: 'Cairo_400Regular' }]}>
          {timeAgo(notif.createdAt)}
        </Text>
      </View>
      {!notif.read && <View style={[styles.dot, { backgroundColor: colors.primary }]} />}
    </TouchableOpacity>
  );
}

export default function NotificationsScreen() {
  const colors = useColors();
  const { user, notifications, markNotificationRead, markAllNotificationsRead } = useApp();
  const { isRTL } = useLanguage();

  const myNotifs = notifications
    .filter(n => n.userId === user?.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const unreadCount = myNotifs.filter(n => !n.read).length;

  function handlePress(notif: AppNotification) {
    markNotificationRead(notif.id);
    if (notif.type === 'new_offer' && notif.data?.requestId) {
      router.push('/(tabs)/requests');
    } else if (notif.type === 'offer_accepted') {
      if (notif.data?.conversationId) {
        router.push(`/chat/${notif.data.conversationId}` as any);
      } else {
        router.push('/(tabs)/request');
      }
    } else if (notif.type === 'new_message' && notif.data?.conversationId) {
      router.push(`/chat/${notif.data.conversationId}` as any);
    } else if (notif.type === 'new_lead') {
      router.push('/(tabs)/requests');
    } else if (notif.type === 'id_approved' || notif.type === 'worker_approved') {
      router.push('/(tabs)/profile');
    }
  }

  return (
    <TabSwipeContainer>
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground, fontFamily: 'Cairo_700Bold' }]}>
          {isRTL ? 'الإشعارات' : 'Notifications'}
          {unreadCount > 0 ? `  (${unreadCount})` : ''}
        </Text>
        {unreadCount > 0 && (
          <TouchableOpacity
            onPress={() => user && markAllNotificationsRead(user.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={[styles.markAll, { color: colors.primary, fontFamily: 'Cairo_600SemiBold' }]}>
              {isRTL ? 'تحديد الكل كمقروء' : 'Mark all read'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {myNotifs.length === 0 ? (
        <View style={styles.empty}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.muted }]}>
            <Feather name="bell-off" size={36} color={colors.mutedForeground} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: 'Cairo_700Bold' }]}>
            {isRTL ? 'لا توجد إشعارات' : 'No notifications'}
          </Text>
          <Text style={[styles.emptyDesc, { color: colors.mutedForeground, fontFamily: 'Cairo_400Regular' }]}>
            {isRTL
              ? 'ستظهر الإشعارات هنا عند وصول عروض أو رسائل جديدة'
              : 'Notifications will appear here when you receive offers or messages'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={myNotifs}
          keyExtractor={n => n.id}
          renderItem={({ item }) => (
            <NotifItem notif={item} onPress={() => handlePress(item)} />
          )}
          contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 24 : 110 }}
        />
      )}
    </SafeAreaView>
    </TabSwipeContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 20 },
  markAll: { fontSize: 13 },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  content: { flex: 1 },
  title: { fontSize: 15, marginBottom: 3 },
  body: { fontSize: 13, lineHeight: 19, marginBottom: 5 },
  time: { fontSize: 11 },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 8,
    flexShrink: 0,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 18, textAlign: 'center' },
  emptyDesc: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
});
