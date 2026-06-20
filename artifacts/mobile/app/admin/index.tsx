import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  FlatList, Modal, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RatingStars } from '@/components/RatingStars';
import { Worker, useApp } from '@/context/AppContext';
import { AREAS, SERVICES } from '@/constants/data';
import { useColors } from '@/hooks/useColors';

const TABS = ['العمال', 'العملاء', 'المحادثات', 'الطلبات', 'الدعم', 'الإيرادات', 'إطلاق'];

export default function AdminScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    workers, requests, users, conversations, chatMessages, supportChats, auditLog,
    approveWorker, blockWorker, unblockWorker, logout,
    approveWorkerIdVerification, respondToSupportChat, resolveSupportChat,
    returnSupportChatToAI, suspendWorker, suspendUser, restoreUser, addAuditEntry,
    toggleLaunchRequest, addRequest, deleteRequest, adminHideChatImage,
    adminRemoveProfilePicture, adminRemovePortfolioItem,
  } = useApp();
  const [tab, setTab] = useState(0);
  const [workerFilter, setWorkerFilter] = useState<'all' | 'pending' | 'approved' | 'blocked' | 'id_pending'>('all');
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [agentReply, setAgentReply] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Worker detail modal
  const [selectedWorker, setSelectedWorker] = useState<Worker | null>(null);
  const [viewingIdPhoto, setViewingIdPhoto] = useState<string | null>(null);

  // Suspend with reason
  const [suspendTarget, setSuspendTarget] = useState<{ id: string; name: string } | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [suspending, setSuspending] = useState(false);

  // Launch request creation
  const [showLaunchModal, setShowLaunchModal] = useState(false);
  const [launchServiceId, setLaunchServiceId] = useState('');
  const [launchServiceName, setLaunchServiceName] = useState('');
  const [launchArea, setLaunchArea] = useState('');
  const [launchDescription, setLaunchDescription] = useState('');
  const [creatingLaunch, setCreatingLaunch] = useState(false);
  const [deletingLaunch, setDeletingLaunch] = useState<string | null>(null);

  // Chat history viewer
  const [viewingConv, setViewingConv] = useState<string | null>(null);
  const [hidingImg, setHidingImg] = useState<string | null>(null);
  const [hideImgReason, setHideImgReason] = useState('محتوى غير لائق');

  // Customer viewer
  const [selectedCustomer, setSelectedCustomer] = useState<string | null>(null);

  // Suspend extras
  const [isPermanentSuspend, setIsPermanentSuspend] = useState(false);
  const [suspendTargetType, setSuspendTargetType] = useState<'worker' | 'user'>('worker');

  // Launch photo
  const [launchPhotoUri, setLaunchPhotoUri] = useState<string | null>(null);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const pendingWorkers = workers.filter(w => !w.approved && !w.blocked);
  const approvedWorkers = workers.filter(w => w.approved && !w.blocked);
  const blockedWorkers = workers.filter(w => w.blocked);
  const subscribedWorkers = workers.filter(w => w.isSubscribed && !w.blocked);
  const totalRevenue = subscribedWorkers.length * 49.99;
  const pendingIdWorkers = workers.filter(w => w.idSubmitted && !w.idVerified && !w.blocked);
  const escalatedChats = supportChats.filter(c => c.status === 'escalated');
  const activeChats = supportChats.filter(c => c.status !== 'resolved');

  const filteredWorkers = workerFilter === 'all' ? workers
    : workerFilter === 'pending' ? pendingWorkers
    : workerFilter === 'approved' ? approvedWorkers
    : workerFilter === 'id_pending' ? pendingIdWorkers
    : blockedWorkers;

  const currentChat = selectedChat ? supportChats.find(c => c.id === selectedChat) : null;

  async function handleApprove(workerId: string) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await approveWorker(workerId);
  }

  async function handleBlock(workerId: string) {
    const w = workers.find(wk => wk.id === workerId);
    if (w) {
      setSuspendTargetType('worker');
      setSuspendTarget({ id: w.id, name: w.name });
      setSuspendReason('');
      setIsPermanentSuspend(false);
    }
  }

  async function handleConfirmSuspend() {
    if (!suspendTarget || !suspendReason.trim()) return;
    setSuspending(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    if (suspendTargetType === 'user') {
      await suspendUser(suspendTarget.id, suspendReason.trim(), isPermanentSuspend);
    } else {
      await suspendWorker(suspendTarget.id, suspendReason.trim(), isPermanentSuspend);
    }
    setSuspendTarget(null);
    setSuspendReason('');
    setIsPermanentSuspend(false);
    setSuspending(false);
    setSelectedWorker(null);
    setSelectedCustomer(null);
  }

  async function handlePickLaunchPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setLaunchPhotoUri(result.assets[0].uri);
    }
  }

  async function handleCreateLaunchRequest() {
    if (!launchServiceId || !launchArea.trim() || !launchDescription.trim()) return;
    setCreatingLaunch(true);
    await addRequest({
      customerId: 'admin',
      customerName: 'طلب ' + launchServiceName,
      phone: '',
      service: launchServiceId,
      serviceName: launchServiceName,
      area: launchArea,
      description: launchDescription.trim(),
      urgency: 'normal',
      urgencyName: 'عادي',
      status: 'pending',
      isLaunchRequest: true,
      launchStatus: 'active',
      ...(launchPhotoUri ? { photoUri: launchPhotoUri } : {}),
    } as any);
    await addAuditEntry('create_launch', `lr${Date.now()}`, launchServiceName, `منطقة: ${launchArea}`);
    setLaunchServiceId('');
    setLaunchServiceName('');
    setLaunchArea('');
    setLaunchDescription('');
    setLaunchPhotoUri(null);
    setShowLaunchModal(false);
    setCreatingLaunch(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function handleUnblock(workerId: string) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await unblockWorker(workerId);
    setSelectedWorker(null);
  }

  async function handleVerifyId(workerId: string) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await approveWorkerIdVerification(workerId);
    setSelectedWorker(null);
  }

  async function handleSendReply() {
    if (!selectedChat || !agentReply.trim()) return;
    setSendingReply(true);
    await respondToSupportChat(selectedChat, agentReply.trim());
    setAgentReply('');
    setSendingReply(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function handleResolveChat() {
    if (!selectedChat) return;
    await resolveSupportChat(selectedChat);
    setSelectedChat(null);
  }

  async function handleReturnToAI() {
    if (!selectedChat) return;
    await returnSupportChatToAI(selectedChat);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSelectedChat(null);
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.primary }]}>
        <Pressable onPress={async () => { await logout(); router.replace('/onboarding'); }} style={styles.headerBtn}>
          <Feather name="log-out" size={20} color="#fff" />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>لوحة الإدارة</Text>
          <Text style={styles.headerSub}>WeDoDo Admin</Text>
        </View>
        <View style={styles.headerBtn}>
          {escalatedChats.length > 0 && (
            <View style={styles.alertDot}>
              <Text style={styles.alertDotText}>{escalatedChats.length}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Quick stats */}
      <View style={[styles.statsRow, { backgroundColor: colors.primary }]}>
        {[
          { label: 'حرفيين', value: workers.length, icon: 'tool', color: '#fff', onPress: () => { setTab(0); setWorkerFilter('all'); } },
          { label: 'انتظار', value: pendingWorkers.length, icon: 'clock', color: '#FEF3C7', onPress: () => { setTab(0); setWorkerFilter('pending'); } },
          { label: 'طلبات', value: requests.length, icon: 'list', color: '#D1FAE5', onPress: () => setTab(3) },
          { label: 'دعم', value: escalatedChats.length, icon: 'headphones', color: '#FEE2E2', onPress: () => setTab(4) },
        ].map((s, i) => (
          <Pressable key={i} onPress={s.onPress} style={styles.statCard}>
            <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
            <Text style={[styles.statLabel, { color: 'rgba(255,255,255,0.75)' }]}>{s.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Tabs */}
      <ScrollView
        horizontal showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.tabBar, { flexDirection: 'row-reverse' }]}
        style={[styles.tabScroll, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
      >
        {TABS.map((label, i) => (
          <Pressable
            key={i} onPress={() => setTab(i)}
            style={[styles.tabItem, { borderBottomColor: i === tab ? colors.primary : 'transparent' }]}
          >
            <Text style={[styles.tabText, { color: i === tab ? colors.primary : colors.mutedForeground }]}>{label}</Text>
            {i === 4 && escalatedChats.length > 0 && (
              <View style={[styles.tabBadge, { backgroundColor: '#EF4444' }]}>
                <Text style={styles.tabBadgeText}>{escalatedChats.length}</Text>
              </View>
            )}
            {i === 0 && (pendingWorkers.length + pendingIdWorkers.length) > 0 && (
              <View style={[styles.tabBadge, { backgroundColor: '#F59E0B' }]}>
                <Text style={styles.tabBadgeText}>{pendingWorkers.length + pendingIdWorkers.length}</Text>
              </View>
            )}
          </Pressable>
        ))}
      </ScrollView>

      {/* Tab 0: Workers */}
      {tab === 0 && (
        <View style={{ flex: 1 }}>
          <ScrollView
            horizontal showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.filterRow, { flexDirection: 'row-reverse' }]}
            style={[styles.filterScroll, { borderBottomColor: colors.border }]}
          >
            {([
              ['all', 'الكل'],
              ['pending', `انتظار (${pendingWorkers.length})`],
              ['id_pending', `هوية (${pendingIdWorkers.length})`],
              ['approved', 'معتمد'],
              ['blocked', 'محظور'],
            ] as Array<[typeof workerFilter, string]>).map(([key, label]) => (
              <Pressable
                key={key} onPress={() => setWorkerFilter(key)}
                style={[styles.filterChip, { backgroundColor: workerFilter === key ? colors.primary : colors.muted, borderColor: workerFilter === key ? colors.primary : colors.border }]}
              >
                <Text style={[styles.filterText, { color: workerFilter === key ? '#fff' : colors.mutedForeground }]}>{label}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {pendingIdWorkers.length > 0 && workerFilter !== 'id_pending' && (
            <Pressable
              onPress={() => setWorkerFilter('id_pending')}
              style={[styles.idBanner, { backgroundColor: '#FEF3C7', borderColor: '#F59E0B40' }]}
            >
              <Feather name="shield" size={14} color="#92400E" />
              <Text style={[styles.idBannerText, { color: '#92400E' }]}>
                {pendingIdWorkers.length} حرفي ينتظر مراجعة الهوية — اضغط للعرض
              </Text>
              <Feather name="chevron-left" size={14} color="#92400E" />
            </Pressable>
          )}

          <FlatList
            data={filteredWorkers}
            keyExtractor={w => w.id}
            contentContainerStyle={[styles.list, { paddingBottom: 40 + bottomPad }]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.mutedForeground }]}>لا يوجد حرفيين</Text>}
            renderItem={({ item: w }) => (
              <Pressable
                onPress={() => setSelectedWorker(w)}
                style={[styles.workerRow, { backgroundColor: colors.card, borderColor: w.idSubmitted && !w.idVerified ? '#F59E0B60' : w.approved && !w.blocked ? colors.border : '#EF444420' }]}
              >
                <View style={styles.workerActions}>
                  {!w.approved && !w.blocked && (
                    <>
                      <Pressable onPress={(e) => { e.stopPropagation?.(); handleApprove(w.id); }} style={[styles.actionBtn, { backgroundColor: '#22C55E' }]}>
                        <Feather name="check" size={12} color="#fff" />
                        <Text style={styles.actionText}>اعتمد</Text>
                      </Pressable>
                      <Pressable onPress={(e) => { e.stopPropagation?.(); handleBlock(w.id); }} style={[styles.actionBtn, { backgroundColor: '#EF4444' }]}>
                        <Feather name="x" size={12} color="#fff" />
                        <Text style={styles.actionText}>ارفض</Text>
                      </Pressable>
                    </>
                  )}
                  {w.approved && !w.blocked && (
                    <View style={{ gap: 4 }}>
                      {w.idSubmitted && !w.idVerified && (
                        <Pressable onPress={(e) => { e.stopPropagation?.(); setSelectedWorker(w); }} style={[styles.actionBtn, { backgroundColor: '#F59E0B' }]}>
                          <Feather name="eye" size={11} color="#fff" />
                          <Text style={styles.actionText}>هوية</Text>
                        </Pressable>
                      )}
                      <Pressable onPress={(e) => { e.stopPropagation?.(); handleBlock(w.id); }} style={[styles.actionBtn, { backgroundColor: '#EF444499' }]}>
                        <Feather name="slash" size={11} color="#fff" />
                        <Text style={styles.actionText}>حظر</Text>
                      </Pressable>
                    </View>
                  )}
                  {w.blocked && (
                    <Pressable onPress={(e) => { e.stopPropagation?.(); handleUnblock(w.id); }} style={[styles.actionBtn, { backgroundColor: '#22C55E' }]}>
                      <Feather name="unlock" size={11} color="#fff" />
                      <Text style={styles.actionText}>رفع</Text>
                    </Pressable>
                  )}
                </View>
                <View style={styles.workerInfo}>
                  <View style={styles.workerNameRow}>
                    {w.idVerified && <Feather name="shield" size={12} color="#22C55E" />}
                    {w.isSubscribed && <View style={[styles.subDot, { backgroundColor: '#22C55E' }]} />}
                    <Text style={[styles.workerName, { color: colors.foreground }]}>{w.name}</Text>
                    <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                      <Text style={styles.initials}>{w.name.split(' ').slice(0, 2).map(n => n[0]).join('')}</Text>
                    </View>
                  </View>
                  <Text style={[styles.workerMeta, { color: colors.mutedForeground }]}>
                    📞 {w.phone}
                  </Text>
                  <Text style={[styles.workerMeta, { color: colors.mutedForeground }]}>
                    {w.serviceName} • {w.areas.slice(0, 2).join('، ')}
                  </Text>
                  <View style={styles.workerTagsRow}>
                    <View style={[styles.workerTag, { backgroundColor: w.approved && !w.blocked ? '#D1FAE510' : '#FEE2E210' }]}>
                      <Text style={[styles.workerTagText, { color: w.approved && !w.blocked ? '#22C55E' : w.blocked ? '#EF4444' : '#F59E0B' }]}>
                        {w.approved && !w.blocked ? '✓ معتمد' : w.blocked ? '✗ محظور' : '⏳ انتظار'}
                      </Text>
                    </View>
                    {w.isSubscribed && (
                      <View style={[styles.workerTag, { backgroundColor: colors.primary + '12' }]}>
                        <Text style={[styles.workerTagText, { color: colors.primary }]}>⭐ مدفوع</Text>
                      </View>
                    )}
                    {w.idSubmitted && !w.idVerified && (
                      <View style={[styles.workerTag, { backgroundColor: '#FEF3C7' }]}>
                        <Text style={[styles.workerTagText, { color: '#92400E' }]}>🛡️ هوية معلقة</Text>
                      </View>
                    )}
                  </View>
                </View>
              </Pressable>
            )}
          />
        </View>
      )}

      {/* Tab 1: Customers */}
      {tab === 1 && (
        <FlatList
          data={users.filter(u => u.role === 'customer')}
          keyExtractor={u => u.id}
          contentContainerStyle={[styles.list, { paddingBottom: 40 + bottomPad }]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.mutedForeground }]}>لا يوجد عملاء</Text>}
          renderItem={({ item: u }) => {
            const custRequests = requests.filter(r => r.customerId === u.id);
            const completed = custRequests.filter(r => r.status === 'completed').length;
            return (
              <Pressable
                onPress={() => setSelectedCustomer(u.id)}
                style={[styles.userRow, { backgroundColor: colors.card, borderColor: u.blocked ? '#EF444440' : colors.border }]}
              >
                <View style={{ gap: 6, alignItems: 'flex-start' }}>
                  <View style={[styles.roleBadge, { backgroundColor: u.blocked ? '#FEE2E2' : '#6366F115' }]}>
                    <Text style={[styles.roleText, { color: u.blocked ? '#991B1B' : '#6366F1' }]}>
                      {u.blocked ? (u.permanentBlock ? '🚫 محظور دائم' : '🚫 موقوف') : 'عميل'}
                    </Text>
                  </View>
                  <View style={[styles.roleBadge, { backgroundColor: colors.muted }]}>
                    <Text style={[styles.roleText, { color: colors.mutedForeground }]}>{custRequests.length} طلب</Text>
                  </View>
                  {completed > 0 && (
                    <View style={[styles.roleBadge, { backgroundColor: '#D1FAE5' }]}>
                      <Text style={[styles.roleText, { color: '#065F46' }]}>✓ {completed} مكتمل</Text>
                    </View>
                  )}
                </View>
                <View style={styles.userInfo}>
                  <Text style={[styles.userName, { color: colors.foreground }]}>{u.name}</Text>
                  <View style={styles.userPhoneRow}>
                    <Feather name="phone" size={12} color={colors.mutedForeground} />
                    <Text style={[styles.userPhone, { color: colors.foreground }]}>{u.phone}</Text>
                  </View>
                  {u.area && <Text style={[styles.userMeta, { color: colors.mutedForeground }]}>📍 {u.area}</Text>}
                  {u.blocked && u.blockReason && (
                    <Text style={[styles.userMeta, { color: '#EF4444' }]}>🚫 {u.blockReason}</Text>
                  )}
                </View>
                <View style={[styles.userAvatar, { backgroundColor: u.blocked ? '#EF4444' : '#6366F1' }]}>
                  <Text style={styles.userInitials}>{u.name.split(' ').slice(0, 2).map(n => n[0]).join('')}</Text>
                </View>
              </Pressable>
            );
          }}
        />
      )}

      {/* Tab 2: Chat History */}
      {tab === 2 && (() => {
        const conv = viewingConv ? conversations.find(c => c.id === viewingConv) : null;
        const convMsgs = viewingConv ? chatMessages.filter(m => m.conversationId === viewingConv) : [];
        if (conv) {
          return (
            <View style={{ flex: 1 }}>
              <Pressable
                onPress={() => setViewingConv(null)}
                style={[styles.backBar, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <Feather name="chevron-right" size={18} color={colors.primary} />
                <Text style={[styles.backBarText, { color: colors.primary }]}>المحادثات</Text>
                <Text style={[styles.backBarSub, { color: colors.mutedForeground }]}>
                  {conv.participants.join(' ↔ ')}
                </Text>
              </Pressable>
              <FlatList
                data={convMsgs}
                keyExtractor={m => m.id}
                contentContainerStyle={[styles.list, { paddingBottom: 40 + bottomPad }]}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.mutedForeground }]}>لا توجد رسائل</Text>}
                renderItem={({ item: msg }) => (
                  <View style={[styles.chatMsgRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.chatMsgSender, { color: colors.primary }]}>{msg.senderName}</Text>
                      {msg.hiddenByAdmin ? (
                        <View style={[styles.hiddenImgBadge, { backgroundColor: '#FEE2E2' }]}>
                          <Feather name="eye-off" size={12} color="#991B1B" />
                          <Text style={[styles.hiddenImgText, { color: '#991B1B' }]}>
                            محتوى محجوب: {msg.hiddenReason}
                          </Text>
                        </View>
                      ) : (
                        <>
                          {msg.text ? <Text style={[styles.chatMsgText, { color: colors.foreground }]}>{msg.text}</Text> : null}
                          {msg.imageUri && !msg.hiddenByAdmin && (
                            <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 8 }}>
                              <Text style={[styles.chatMsgText, { color: colors.primary }]}>📷 صورة</Text>
                              <Pressable
                                onPress={() => { setHidingImg(msg.id); setHideImgReason('محتوى غير لائق'); }}
                                style={[styles.hideImgBtn, { backgroundColor: '#FEE2E2' }]}
                              >
                                <Feather name="eye-off" size={11} color="#991B1B" />
                                <Text style={[styles.hideImgBtnText, { color: '#991B1B' }]}>حجب</Text>
                              </Pressable>
                            </View>
                          )}
                          {msg.audioUri && <Text style={[styles.chatMsgText, { color: colors.mutedForeground }]}>🎙 رسالة صوتية</Text>}
                        </>
                      )}
                      <Text style={[styles.chatMsgTime, { color: colors.mutedForeground }]}>
                        {new Date(msg.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    </View>
                  </View>
                )}
              />
            </View>
          );
        }
        return (
          <FlatList
            data={conversations}
            keyExtractor={c => c.id}
            contentContainerStyle={[styles.list, { paddingBottom: 40 + bottomPad }]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Feather name="message-square" size={48} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>لا توجد محادثات</Text>
              </View>
            }
            renderItem={({ item: c }) => {
              const convMsgsCount = chatMessages.filter(m => m.conversationId === c.id).length;
              const hasImages = chatMessages.some(m => m.conversationId === c.id && m.imageUri);
              const lastMsg = chatMessages.filter(m => m.conversationId === c.id).sort((a,b) => b.createdAt.localeCompare(a.createdAt))[0];
              return (
                <Pressable
                  onPress={() => setViewingConv(c.id)}
                  style={[styles.chatRow, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <View style={[styles.chatStatus, { backgroundColor: colors.muted }]}>
                    <Feather name="message-circle" size={16} color={colors.primary} />
                  </View>
                  <View style={styles.chatInfo}>
                    <Text style={[styles.chatUserName, { color: colors.foreground }]}>
                      {c.participants.join(' ↔ ')}
                    </Text>
                    {lastMsg && (
                      <Text style={[styles.chatLastMsg, { color: colors.mutedForeground }]} numberOfLines={1}>
                        {lastMsg.text || (lastMsg.imageUri ? '📷 صورة' : '🎙 صوت')}
                      </Text>
                    )}
                    <View style={{ flexDirection: 'row-reverse', gap: 8, marginTop: 2 }}>
                      <Text style={[styles.chatTime, { color: colors.mutedForeground }]}>{convMsgsCount} رسالة</Text>
                      {hasImages && (
                        <View style={[styles.workerTag, { backgroundColor: '#FEF3C7' }]}>
                          <Text style={[styles.workerTagText, { color: '#92400E' }]}>📷 صور</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <Feather name="chevron-left" size={16} color={colors.mutedForeground} />
                </Pressable>
              );
            }}
          />
        );
      })()}

      {/* Tab 3: Requests */}
      {tab === 3 && (
        <FlatList
          data={requests}
          keyExtractor={r => r.id}
          contentContainerStyle={[styles.list, { paddingBottom: 40 + bottomPad }]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.mutedForeground }]}>لا توجد طلبات</Text>}
          renderItem={({ item: r }) => {
            const urgencyColor = r.urgency === 'urgent' ? '#E53935' : r.urgency === 'today' ? '#F59E0B' : '#27AE60';
            const statusColor = r.status === 'completed' ? '#22C55E' : r.status === 'inprogress' ? colors.primary : r.status === 'cancelled' ? '#EF4444' : '#F59E0B';
            return (
              <View style={[styles.requestRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.urgencyDot, { backgroundColor: urgencyColor }]} />
                <View style={styles.requestInfo}>
                  <View style={styles.requestHeader}>
                    <View style={[styles.statusBadge, { backgroundColor: statusColor + '15' }]}>
                      <Text style={[styles.statusText, { color: statusColor }]}>
                        {r.status === 'completed' ? 'مكتمل' : r.status === 'inprogress' ? 'جاري' : r.status === 'cancelled' ? 'ملغي' : 'انتظار'}
                      </Text>
                    </View>
                    <Text style={[styles.requestService, { color: colors.foreground }]}>{r.serviceName}</Text>
                  </View>
                  <Text style={[styles.requestArea, { color: colors.primary }]}>{r.area} • {r.customerName}</Text>
                  <Text style={[styles.customerPhone, { color: colors.mutedForeground }]}>📞 {r.phone}</Text>
                  <Text style={[styles.requestDesc, { color: colors.mutedForeground }]} numberOfLines={2}>{r.description}</Text>
                  <Text style={[styles.requestTime, { color: colors.mutedForeground }]}>
                    {new Date(r.createdAt).toLocaleDateString('ar-EG')} • {r.urgencyName}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Tab 3: Users — hidden, moved to Customers tab */}
      {false && (
        <FlatList
          data={users}
          keyExtractor={u => u.id}
          contentContainerStyle={[styles.list, { paddingBottom: 40 + bottomPad }]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.mutedForeground }]}>لا يوجد مستخدمين</Text>}
          renderItem={({ item: u }) => {
            const workerData = workers.find(w => w.userId === u.id);
            return (
              <View style={[styles.userRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={{ gap: 4 }}>
                  <View style={[styles.roleBadge, { backgroundColor: u.role === 'worker' ? colors.primary + '15' : '#6366F115' }]}>
                    <Text style={[styles.roleText, { color: u.role === 'worker' ? colors.primary : '#6366F1' }]}>
                      {u.role === 'worker' ? 'حرفي' : u.role === 'admin' ? 'مدير' : 'عميل'}
                    </Text>
                  </View>
                  {workerData?.isSubscribed && (
                    <View style={[styles.roleBadge, { backgroundColor: '#FEF3C7' }]}>
                      <Text style={[styles.roleText, { color: '#92400E' }]}>⭐ مدفوع</Text>
                    </View>
                  )}
                </View>
                <View style={styles.userInfo}>
                  <Text style={[styles.userName, { color: colors.foreground }]}>{u.name}</Text>
                  <View style={styles.userPhoneRow}>
                    <Feather name="phone" size={12} color={colors.mutedForeground} />
                    <Text style={[styles.userPhone, { color: colors.foreground }]}>{u.phone}</Text>
                  </View>
                  {u.area && <Text style={[styles.userMeta, { color: colors.mutedForeground }]}>📍 {u.area}</Text>}
                  {workerData && (
                    <Text style={[styles.userMeta, { color: colors.primary }]}>
                      🔧 {workerData.serviceName} • {workerData.areas.slice(0, 2).join('، ')}
                    </Text>
                  )}
                  {workerData?.idVerified && (
                    <Text style={[styles.userMeta, { color: '#22C55E' }]}>🛡️ هوية موثقة</Text>
                  )}
                </View>
                <View style={[styles.userAvatar, { backgroundColor: u.role === 'worker' ? colors.primary : '#6366F1' }]}>
                  <Text style={styles.userInitials}>{u.name.split(' ').slice(0, 2).map(n => n[0]).join('')}</Text>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Tab 4: Support */}
      {tab === 4 && (
        <FlatList
          data={activeChats}
          keyExtractor={c => c.id}
          contentContainerStyle={[styles.list, { paddingBottom: 40 + bottomPad }]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Feather name="message-circle" size={48} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>لا توجد محادثات دعم مفتوحة</Text>
            </View>
          }
          renderItem={({ item: chat }) => {
            const lastMsg = chat.messages[chat.messages.length - 1];
            const statusColor = chat.status === 'escalated' ? '#EF4444' : chat.status === 'resolved' ? '#22C55E' : colors.primary;
            const userRecord = users.find(u => u.id === chat.userId);
            return (
              <Pressable
                onPress={() => setSelectedChat(chat.id)}
                style={[styles.chatRow, { backgroundColor: colors.card, borderColor: chat.status === 'escalated' ? '#EF444440' : colors.border }]}
              >
                <View style={[styles.chatStatus, { backgroundColor: statusColor + '15' }]}>
                  <Text style={[styles.chatStatusText, { color: statusColor }]}>
                    {chat.status === 'escalated' ? '🔴 رد' : chat.status === 'resolved' ? '✅' : '🟡'}
                  </Text>
                </View>
                <View style={styles.chatInfo}>
                  <Text style={[styles.chatUserName, { color: colors.foreground }]}>{chat.userName}</Text>
                  {userRecord && (
                    <Text style={[styles.chatUserPhone, { color: colors.mutedForeground }]}>📞 {userRecord.phone}</Text>
                  )}
                  {lastMsg && (
                    <Text style={[styles.chatLastMsg, { color: colors.mutedForeground }]} numberOfLines={1}>
                      {lastMsg.sender === 'user' ? '👤 ' : lastMsg.sender === 'agent' ? '🎧 ' : '🤖 '}{lastMsg.text}
                    </Text>
                  )}
                  <Text style={[styles.chatTime, { color: colors.mutedForeground }]}>
                    {new Date(chat.updatedAt).toLocaleDateString('ar-EG')} {new Date(chat.updatedAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
                <View style={[styles.chatAvatar, { backgroundColor: statusColor }]}>
                  <Feather name="user" size={14} color="#fff" />
                </View>
              </Pressable>
            );
          }}
        />
      )}

      {/* Tab 5: Revenue */}
      {tab === 5 && (
        <ScrollView contentContainerStyle={[styles.revenueBody, { paddingBottom: 40 + bottomPad }]} showsVerticalScrollIndicator={false}>
          <View style={[styles.revenueCard, { backgroundColor: colors.primary }]}>
            <Text style={styles.revenueLabel}>💰 الإيرادات الشهرية</Text>
            <Text style={styles.revenueAmount}>{totalRevenue.toFixed(2)} جنيه</Text>
            <Text style={styles.revenueSub}>{subscribedWorkers.length} حرفي × 49.99 جنيه/شهر</Text>
          </View>
          <View style={styles.revenueGrid}>
            {[
              { label: 'حرفيين معتمدين', value: approvedWorkers.length, color: '#22C55E', icon: 'check-circle' },
              { label: 'اشتراكات نشطة', value: subscribedWorkers.length, color: colors.primary, icon: 'star' },
              { label: 'إجمالي العملاء', value: users.filter(u => u.role === 'customer').length, color: '#6366F1', icon: 'users' },
              { label: 'طلبات اليوم', value: requests.filter(r => new Date(r.createdAt).toDateString() === new Date().toDateString()).length, color: '#F59E0B', icon: 'list' },
              { label: 'حسابات موقوفة', value: blockedWorkers.length, color: '#EF4444', icon: 'slash' },
              { label: 'هوية موثقة', value: workers.filter(w => w.idVerified).length, color: '#22C55E', icon: 'shield' },
              { label: 'هوية معلقة', value: pendingIdWorkers.length, color: '#F59E0B', icon: 'clock' },
              { label: 'طلبات مكتملة', value: requests.filter(r => r.status === 'completed').length, color: '#22C55E', icon: 'check' },
            ].map((s, i) => (
              <View key={i} style={[styles.revenueStat, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name={s.icon as any} size={18} color={s.color} />
                <Text style={[styles.revenueStatValue, { color: s.color }]}>{s.value}</Text>
                <Text style={[styles.revenueStatLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
              </View>
            ))}
          </View>

          {/* Audit Log */}
          <View style={[styles.auditSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.auditTitle, { color: colors.foreground }]}>📋 سجل الإجراءات الإدارية</Text>
            {auditLog.length === 0 ? (
              <Text style={[styles.auditEmpty, { color: colors.mutedForeground }]}>لا توجد إجراءات مسجّلة بعد</Text>
            ) : (
              auditLog.slice(0, 20).map(entry => {
                const actionLabel = entry.action === 'suspend' ? '🚫 توقيف'
                  : entry.action === 'suspend_permanent' ? '🚫 حظر دائم'
                  : entry.action === 'restore' ? '🔓 رفع توقيف'
                  : entry.action === 'remove_photo' ? '🖼️ حذف صورة'
                  : entry.action === 'remove_portfolio' ? '📁 حذف معرض'
                  : entry.action === 'create_launch' ? '🚀 طلب إطلاق'
                  : entry.action === 'hide_image' ? '🙈 حجب صورة'
                  : entry.action === 'delete_request' ? '🗑️ حذف طلب'
                  : entry.action === 'approve' ? '✅ اعتماد'
                  : entry.action === 'unsuspend' ? '🔓 رفع توقيف'
                  : entry.action === 'verify_id' ? '🛡️ توثيق هوية'
                  : entry.action === 'note' ? '📝 ملاحظة'
                  : entry.action;
                return (
                  <View key={entry.id} style={[styles.auditRow, { borderColor: colors.border }]}>
                    <Text style={[styles.auditTime, { color: colors.mutedForeground }]}>
                      {new Date(entry.timestamp).toLocaleDateString('ar-EG')} {new Date(entry.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                    <View style={styles.auditMeta}>
                      <Text style={[styles.auditAction, { color: colors.foreground }]}>{actionLabel} — {entry.targetName}</Text>
                      {entry.reason ? <Text style={[styles.auditReason, { color: colors.mutedForeground }]}>{entry.reason}</Text> : null}
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
      )}

      {/* Tab 6: Launch Requests */}
      {tab === 6 && (
        <View style={{ flex: 1 }}>
          <View style={[styles.launchHeader, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Pressable
              onPress={() => setShowLaunchModal(true)}
              style={[styles.launchCreateBtn, { backgroundColor: colors.primary }]}
            >
              <Feather name="plus" size={16} color="#fff" />
              <Text style={styles.launchCreateText}>إنشاء طلب إطلاق</Text>
            </Pressable>
            <Text style={[styles.launchHeaderTitle, { color: colors.foreground }]}>طلبات الإطلاق 🚀</Text>
          </View>
          <FlatList
            data={requests.filter(r => r.isLaunchRequest)}
            keyExtractor={r => r.id}
            contentContainerStyle={[styles.list, { paddingBottom: 40 + bottomPad }]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Feather name="zap" size={40} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>لا توجد طلبات إطلاق</Text>
                <Text style={[styles.emptyText, { color: colors.mutedForeground, fontSize: 12 }]}>
                  اضغط "إنشاء طلب إطلاق" لبث طلب لكل الحرفيين في منطقة معينة
                </Text>
              </View>
            }
            renderItem={({ item: r }) => (
              <View style={[styles.launchRow, { backgroundColor: colors.card, borderColor: r.launchStatus === 'paused' ? colors.border : colors.primary + '40' }]}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={[styles.launchService, { color: colors.foreground }]}>{r.serviceName}</Text>
                  <Text style={[styles.launchArea, { color: colors.primary }]}>📍 {r.area}</Text>
                  {r.description ? <Text style={[styles.launchDesc, { color: colors.mutedForeground }]} numberOfLines={2}>{r.description}</Text> : null}
                  <Text style={[styles.launchDate, { color: colors.mutedForeground }]}>
                    {new Date(r.createdAt).toLocaleDateString('ar-EG')}
                  </Text>
                </View>
                <View style={styles.launchActions}>
                  <View style={[styles.launchStatus, { backgroundColor: r.launchStatus === 'active' ? '#D1FAE5' : '#FEE2E2' }]}>
                    <Text style={[styles.launchStatusText, { color: r.launchStatus === 'active' ? '#065F46' : '#991B1B' }]}>
                      {r.launchStatus === 'active' ? '🟢 نشط' : '⏸ موقوف'}
                    </Text>
                  </View>
                  <Pressable
                    onPress={async () => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      await toggleLaunchRequest(r.id, r.launchStatus === 'active' ? 'paused' : 'active');
                    }}
                    style={[styles.launchToggleBtn, { backgroundColor: r.launchStatus === 'active' ? '#FEE2E2' : '#D1FAE5' }]}
                  >
                    <Feather name={r.launchStatus === 'active' ? 'pause' : 'play'} size={14} color={r.launchStatus === 'active' ? '#991B1B' : '#065F46'} />
                    <Text style={[styles.launchToggleText, { color: r.launchStatus === 'active' ? '#991B1B' : '#065F46' }]}>
                      {r.launchStatus === 'active' ? 'إيقاف' : 'تشغيل'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={async () => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Warning);
                      setDeletingLaunch(r.id);
                    }}
                    style={[styles.launchToggleBtn, { backgroundColor: '#FEE2E2' }]}
                  >
                    <Feather name="trash-2" size={13} color="#991B1B" />
                  </Pressable>
                </View>
              </View>
            )}
          />
        </View>
      )}

      {/* Suspend with Reason Modal */}
      <Modal visible={!!suspendTarget} transparent animationType="fade" onRequestClose={() => setSuspendTarget(null)}>
        <View style={[styles.workerDetailOverlay, { justifyContent: 'center', padding: 24 }]}>
          <View style={[styles.suspendCard, { backgroundColor: colors.card }]}>
            <View style={[styles.suspendIconWrap, { backgroundColor: '#FEE2E2' }]}>
              <Feather name="slash" size={26} color="#EF4444" />
            </View>
            <Text style={[styles.suspendTitle, { color: colors.foreground }]}>توقيف الحساب</Text>
            <Text style={[styles.suspendSub, { color: colors.mutedForeground }]}>
              سيتم توقيف حساب {suspendTarget?.name}. أدخل سبب التوقيف ليُحفظ في سجل الإجراءات.
            </Text>
            <TextInput
              value={suspendReason}
              onChangeText={setSuspendReason}
              placeholder="مثال: محتوى مخالف، بلاغات متعددة..."
              placeholderTextColor={colors.mutedForeground}
              style={[styles.suspendInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
              textAlign="right"
              multiline numberOfLines={2}
            />
            <Pressable
              onPress={() => setIsPermanentSuspend(prev => !prev)}
              style={[styles.permanentToggle, { backgroundColor: isPermanentSuspend ? '#FEE2E2' : colors.muted }]}
            >
              <Feather name={isPermanentSuspend ? 'check-square' : 'square'} size={16} color={isPermanentSuspend ? '#EF4444' : colors.mutedForeground} />
              <Text style={[styles.permanentToggleText, { color: isPermanentSuspend ? '#EF4444' : colors.mutedForeground }]}>حظر دائم</Text>
            </Pressable>
            <View style={styles.suspendActions}>
              <Pressable
                onPress={() => { setSuspendTarget(null); setSuspendReason(''); }}
                style={[styles.suspendCancelBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.suspendCancelText, { color: colors.mutedForeground }]}>إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={handleConfirmSuspend}
                disabled={!suspendReason.trim() || suspending}
                style={[styles.suspendConfirmBtn, { backgroundColor: suspendReason.trim() ? '#EF4444' : colors.muted }]}
              >
                <Feather name="slash" size={15} color="#fff" />
                <Text style={styles.suspendConfirmText}>تأكيد التوقيف</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Create Launch Request Modal */}
      <Modal visible={showLaunchModal} transparent animationType="slide" onRequestClose={() => setShowLaunchModal(false)}>
        <View style={styles.workerDetailOverlay}>
          <View style={[styles.launchModal, { backgroundColor: colors.card }]}>
            <View style={styles.modalHandle2} />
            <Text style={[styles.launchModalTitle, { color: colors.foreground }]}>🚀 إنشاء طلب إطلاق</Text>
            <Text style={[styles.launchModalSub, { color: colors.mutedForeground }]}>
              سيظهر هذا الطلب لجميع الحرفيين في المنطقة المحددة
            </Text>
            <View style={{ gap: 6 }}>
              <Text style={[styles.launchFieldLabel, { color: colors.foreground }]}>نوع الخدمة</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ flexDirection: 'row-reverse', gap: 8, paddingVertical: 2 }}>
                {SERVICES.map(s => (
                  <Pressable
                    key={s.id}
                    onPress={() => { setLaunchServiceId(s.id); setLaunchServiceName(s.name); }}
                    style={[styles.launchChip, {
                      backgroundColor: launchServiceId === s.id ? colors.primary : colors.background,
                      borderColor: launchServiceId === s.id ? colors.primary : colors.border,
                    }]}
                  >
                    <Text style={[styles.launchChipText, { color: launchServiceId === s.id ? '#fff' : colors.foreground }]}>
                      {s.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
            <View style={{ gap: 6 }}>
              <Text style={[styles.launchFieldLabel, { color: colors.foreground }]}>المنطقة</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ flexDirection: 'row-reverse', gap: 8, paddingVertical: 2 }}>
                {AREAS.map(a => (
                  <Pressable
                    key={a}
                    onPress={() => setLaunchArea(a)}
                    style={[styles.launchChip, {
                      backgroundColor: launchArea === a ? colors.primary : colors.background,
                      borderColor: launchArea === a ? colors.primary : colors.border,
                    }]}
                  >
                    <Text style={[styles.launchChipText, { color: launchArea === a ? '#fff' : colors.foreground }]}>{a}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
            <View style={{ gap: 6 }}>
              <Text style={[styles.launchFieldLabel, { color: colors.foreground }]}>وصف الطلب</Text>
              <TextInput
                value={launchDescription}
                onChangeText={setLaunchDescription}
                placeholder="اشرح المهمة المطلوبة..."
                placeholderTextColor={colors.mutedForeground}
                style={[styles.launchTextarea, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                textAlign="right"
                textAlignVertical="top"
                multiline numberOfLines={3}
              />
            </View>
            {/* Launch photo */}
            <View style={{ gap: 6 }}>
              <Text style={[styles.launchFieldLabel, { color: colors.foreground }]}>صورة الطلب (اختياري)</Text>
              <Pressable
                onPress={handlePickLaunchPhoto}
                style={[styles.launchPhotoBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
              >
                {launchPhotoUri ? (
                  <Image source={{ uri: launchPhotoUri }} style={styles.launchPhotoPreview} contentFit="cover" />
                ) : (
                  <>
                    <Feather name="image" size={20} color={colors.mutedForeground} />
                    <Text style={[styles.launchPhotoText, { color: colors.mutedForeground }]}>اختر صورة</Text>
                  </>
                )}
              </Pressable>
            </View>
            <View style={styles.launchModalActions}>
              <Pressable onPress={() => { setShowLaunchModal(false); setLaunchPhotoUri(null); }} style={[styles.suspendCancelBtn, { borderColor: colors.border }]}>
                <Text style={[styles.suspendCancelText, { color: colors.mutedForeground }]}>إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={handleCreateLaunchRequest}
                disabled={!launchServiceId || !launchArea || !launchDescription.trim() || creatingLaunch}
                style={[styles.suspendConfirmBtn, { backgroundColor: launchServiceId && launchArea && launchDescription.trim() ? colors.primary : colors.muted, flex: 2 }]}
              >
                <Feather name="zap" size={15} color="#fff" />
                <Text style={styles.suspendConfirmText}>إنشاء الطلب</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Support Chat Modal */}
      <Modal visible={!!selectedChat && !!currentChat} transparent animationType="slide" onRequestClose={() => setSelectedChat(null)}>
        <View style={styles.chatModalOverlay}>
          <View style={[styles.chatModal, { backgroundColor: colors.background }]}>
            <View style={[styles.chatModalHeader, { backgroundColor: colors.primary }]}>
              <View style={styles.chatModalActions}>
                {currentChat?.status === 'escalated' && (
                  <Pressable onPress={handleReturnToAI} style={[styles.resolveBtn, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                    <Text style={styles.resolveBtnText}>🤖 تحويل للبوت</Text>
                  </Pressable>
                )}
                <Pressable onPress={handleResolveChat} style={[styles.resolveBtn, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                  <Text style={styles.resolveBtnText}>✅ حل</Text>
                </Pressable>
                <Pressable onPress={() => setSelectedChat(null)}>
                  <Feather name="x" size={22} color="#fff" />
                </Pressable>
              </View>
              <Text style={styles.chatModalTitle}>
                🎧 {currentChat?.userName || ''} {currentChat?.status === 'escalated' ? '🔴 يحتاج رد' : '🟡'}
              </Text>
              {currentChat && (() => {
                const u = users.find(x => x.id === currentChat.userId);
                return u ? <Text style={styles.chatModalPhone}>📞 {u.phone}</Text> : null;
              })()}
            </View>
            <FlatList
              data={currentChat?.messages || []}
              keyExtractor={m => m.id}
              contentContainerStyle={{ padding: 12, gap: 8 }}
              renderItem={({ item: msg }) => (
                <View style={[styles.adminMsgRow, { justifyContent: msg.sender === 'agent' ? 'flex-end' : 'flex-start' }]}>
                  <View style={[
                    styles.adminBubble,
                    msg.sender === 'agent'
                      ? { backgroundColor: colors.primary }
                      : msg.sender === 'bot'
                      ? { backgroundColor: colors.muted, borderColor: colors.border, borderWidth: 1 }
                      : { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 },
                  ]}>
                    {msg.sender !== 'agent' && (
                      <Text style={[styles.adminBubbleSender, { color: msg.sender === 'bot' ? colors.primary : '#F59E0B' }]}>
                        {msg.sender === 'bot' ? '🤖 الذكاء الاصطناعي' : '👤 المستخدم'}
                      </Text>
                    )}
                    <Text style={[styles.adminBubbleText, { color: msg.sender === 'agent' ? '#fff' : colors.foreground }]}>
                      {msg.text}
                    </Text>
                    <Text style={[styles.adminBubbleTime, { color: msg.sender === 'agent' ? 'rgba(255,255,255,0.65)' : colors.mutedForeground }]}>
                      {msg.time}
                    </Text>
                  </View>
                </View>
              )}
            />
            <View style={[styles.chatReplyBar, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
              <Pressable
                onPress={handleSendReply}
                disabled={!agentReply.trim() || sendingReply}
                style={[styles.chatReplyBtn, { backgroundColor: agentReply.trim() ? colors.primary : colors.muted }]}
              >
                <Feather name="send" size={18} color="#fff" />
              </Pressable>
              <TextInput
                value={agentReply}
                onChangeText={setAgentReply}
                placeholder="اكتب رد كموظف دعم..."
                placeholderTextColor={colors.mutedForeground}
                style={[styles.chatReplyInput, { color: colors.foreground }]}
                textAlign="right"
                onSubmitEditing={handleSendReply}
                multiline
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Launch Confirmation Modal */}
      <Modal visible={!!deletingLaunch} transparent animationType="fade" onRequestClose={() => setDeletingLaunch(null)}>
        <View style={[styles.workerDetailOverlay, { justifyContent: 'center', padding: 24 }]}>
          <View style={[styles.suspendCard, { backgroundColor: colors.card }]}>
            <View style={[styles.suspendIconWrap, { backgroundColor: '#FEE2E2' }]}>
              <Feather name="trash-2" size={26} color="#EF4444" />
            </View>
            <Text style={[styles.suspendTitle, { color: colors.foreground }]}>حذف طلب الإطلاق</Text>
            <Text style={[styles.suspendSub, { color: colors.mutedForeground }]}>
              هل أنت متأكد من حذف هذا الطلب؟ لا يمكن التراجع.
            </Text>
            <View style={styles.suspendActions}>
              <Pressable
                onPress={() => setDeletingLaunch(null)}
                style={[styles.suspendCancelBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.suspendCancelText, { color: colors.mutedForeground }]}>إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  if (!deletingLaunch) return;
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                  await deleteRequest(deletingLaunch);
                  setDeletingLaunch(null);
                }}
                style={[styles.suspendConfirmBtn, { backgroundColor: '#EF4444' }]}
              >
                <Feather name="trash-2" size={15} color="#fff" />
                <Text style={styles.suspendConfirmText}>حذف</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Hide Image Modal */}
      <Modal visible={!!hidingImg} transparent animationType="fade" onRequestClose={() => setHidingImg(null)}>
        <View style={[styles.workerDetailOverlay, { justifyContent: 'center', padding: 24 }]}>
          <View style={[styles.suspendCard, { backgroundColor: colors.card }]}>
            <View style={[styles.suspendIconWrap, { backgroundColor: '#FEE2E2' }]}>
              <Feather name="eye-off" size={26} color="#EF4444" />
            </View>
            <Text style={[styles.suspendTitle, { color: colors.foreground }]}>حجب الصورة</Text>
            <TextInput
              value={hideImgReason}
              onChangeText={setHideImgReason}
              placeholder="سبب الحجب..."
              placeholderTextColor={colors.mutedForeground}
              style={[styles.suspendInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
              textAlign="right"
            />
            <View style={styles.suspendActions}>
              <Pressable
                onPress={() => setHidingImg(null)}
                style={[styles.suspendCancelBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.suspendCancelText, { color: colors.mutedForeground }]}>إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  if (!hidingImg) return;
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                  await adminHideChatImage(hidingImg, hideImgReason.trim() || 'محتوى غير لائق');
                  setHidingImg(null);
                }}
                style={[styles.suspendConfirmBtn, { backgroundColor: '#EF4444' }]}
              >
                <Feather name="eye-off" size={15} color="#fff" />
                <Text style={styles.suspendConfirmText}>حجب</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Worker Detail Modal */}
      <Modal visible={!!selectedWorker} transparent animationType="slide" onRequestClose={() => setSelectedWorker(null)}>
        <View style={styles.workerDetailOverlay}>
          <View style={[styles.workerDetailModal, { backgroundColor: colors.background }]}>
            {selectedWorker && (
              <>
                <View style={[styles.workerDetailHeader, { backgroundColor: colors.primary }]}>
                  <Pressable onPress={() => setSelectedWorker(null)}>
                    <Feather name="x" size={22} color="#fff" />
                  </Pressable>
                  <Text style={styles.workerDetailTitle}>{selectedWorker.name}</Text>
                  <View style={{ width: 22 }} />
                </View>

                <ScrollView contentContainerStyle={styles.workerDetailBody} showsVerticalScrollIndicator={false}>
                  {/* Identity section */}
                  <View style={[styles.detailSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={[styles.detailSectionTitle, { color: colors.foreground }]}>🪪 معلومات الهوية</Text>
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailValue, { color: colors.foreground }]}>{selectedWorker.name}</Text>
                      <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>الاسم:</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailValue, { color: colors.primary }]}>{selectedWorker.phone}</Text>
                      <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>📞 الهاتف:</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailValue, { color: colors.foreground }]}>{selectedWorker.serviceName}</Text>
                      <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>المهنة:</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailValue, { color: colors.foreground }]}>{selectedWorker.areas.join('، ')}</Text>
                      <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>المناطق:</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailValue, { color: colors.foreground }]}>{selectedWorker.experience} سنة</Text>
                      <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>الخبرة:</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailValue, { color: colors.foreground }]}>{selectedWorker.priceMin}–{selectedWorker.priceMax} جنيه</Text>
                      <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>السعر:</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailValue, { color: colors.foreground }]}>
                        {new Date(selectedWorker.joinedAt).toLocaleDateString('ar-EG')}
                      </Text>
                      <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>انضم:</Text>
                    </View>
                  </View>

                  {/* Status section */}
                  <View style={[styles.detailSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={[styles.detailSectionTitle, { color: colors.foreground }]}>📊 الحالة</Text>
                    <View style={styles.statusTagsRow}>
                      <View style={[styles.statusTag2, { backgroundColor: selectedWorker.approved && !selectedWorker.blocked ? '#D1FAE5' : '#FEE2E2' }]}>
                        <Text style={[styles.statusTag2Text, { color: selectedWorker.approved && !selectedWorker.blocked ? '#065F46' : '#991B1B' }]}>
                          {selectedWorker.approved && !selectedWorker.blocked ? '✓ معتمد' : selectedWorker.blocked ? '✗ محظور' : '⏳ انتظار'}
                        </Text>
                      </View>
                      {selectedWorker.isSubscribed && (
                        <View style={[styles.statusTag2, { backgroundColor: '#FEF3C7' }]}>
                          <Text style={[styles.statusTag2Text, { color: '#92400E' }]}>⭐ اشتراك نشط</Text>
                        </View>
                      )}
                      {selectedWorker.idVerified ? (
                        <View style={[styles.statusTag2, { backgroundColor: '#D1FAE5' }]}>
                          <Text style={[styles.statusTag2Text, { color: '#065F46' }]}>🛡️ هوية موثقة</Text>
                        </View>
                      ) : selectedWorker.idSubmitted ? (
                        <View style={[styles.statusTag2, { backgroundColor: '#FEF3C7' }]}>
                          <Text style={[styles.statusTag2Text, { color: '#92400E' }]}>⏳ هوية معلقة</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  {/* ID Photos section */}
                  {selectedWorker.idSubmitted && (selectedWorker.idFrontUri || selectedWorker.idBackUri) && (
                    <View style={[styles.detailSection, { backgroundColor: colors.card, borderColor: '#F59E0B40' }]}>
                      <View style={styles.idPhotoHeader}>
                        <Text style={[styles.detailSectionTitle, { color: colors.foreground }]}>🪪 صور بطاقة الهوية</Text>
                        {!selectedWorker.idVerified && (
                          <Pressable
                            onPress={() => handleVerifyId(selectedWorker.id)}
                            style={[styles.verifyIdBtn, { backgroundColor: '#22C55E' }]}
                          >
                            <Feather name="shield" size={14} color="#fff" />
                            <Text style={styles.verifyIdBtnText}>توثيق الهوية</Text>
                          </Pressable>
                        )}
                      </View>

                      <View style={styles.idPhotosRow}>
                        {selectedWorker.idFrontUri && (
                          <Pressable onPress={() => setViewingIdPhoto(selectedWorker.idFrontUri!)} style={styles.idPhotoWrap}>
                            <Image source={{ uri: selectedWorker.idFrontUri }} style={styles.idPhoto} contentFit="cover" />
                            <Text style={[styles.idPhotoLabel, { color: colors.mutedForeground }]}>الوجه الأمامي</Text>
                          </Pressable>
                        )}
                        {selectedWorker.idBackUri && (
                          <Pressable onPress={() => setViewingIdPhoto(selectedWorker.idBackUri!)} style={styles.idPhotoWrap}>
                            <Image source={{ uri: selectedWorker.idBackUri }} style={styles.idPhoto} contentFit="cover" />
                            <Text style={[styles.idPhotoLabel, { color: colors.mutedForeground }]}>الوجه الخلفي</Text>
                          </Pressable>
                        )}
                      </View>
                    </View>
                  )}

                  {/* Bio */}
                  {selectedWorker.bio ? (
                    <View style={[styles.detailSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <Text style={[styles.detailSectionTitle, { color: colors.foreground }]}>📝 النبذة الشخصية</Text>
                      <Text style={[styles.detailBio, { color: colors.foreground }]}>{selectedWorker.bio}</Text>
                    </View>
                  ) : null}

                  {/* Actions */}
                  <View style={styles.workerDetailActions}>
                    {!selectedWorker.approved && !selectedWorker.blocked && (
                      <Pressable onPress={() => handleApprove(selectedWorker.id)} style={[styles.detailActionBtn, { backgroundColor: '#22C55E' }]}>
                        <Feather name="check" size={16} color="#fff" />
                        <Text style={styles.detailActionText}>اعتماد الحساب</Text>
                      </Pressable>
                    )}
                    {selectedWorker.idSubmitted && !selectedWorker.idVerified && (
                      <Pressable onPress={() => handleVerifyId(selectedWorker.id)} style={[styles.detailActionBtn, { backgroundColor: colors.primary }]}>
                        <Feather name="shield" size={16} color="#fff" />
                        <Text style={styles.detailActionText}>توثيق الهوية</Text>
                      </Pressable>
                    )}
                    {!selectedWorker.blocked ? (
                      <Pressable onPress={() => handleBlock(selectedWorker.id)} style={[styles.detailActionBtn, { backgroundColor: '#EF4444' }]}>
                        <Feather name="slash" size={16} color="#fff" />
                        <Text style={styles.detailActionText}>حظر الحساب</Text>
                      </Pressable>
                    ) : (
                      <Pressable onPress={() => handleUnblock(selectedWorker.id)} style={[styles.detailActionBtn, { backgroundColor: '#22C55E' }]}>
                        <Feather name="unlock" size={16} color="#fff" />
                        <Text style={styles.detailActionText}>رفع الحظر</Text>
                      </Pressable>
                    )}
                  </View>
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Customer Detail Modal */}
      <Modal
        visible={!!selectedCustomer}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedCustomer(null)}
      >
        <View style={styles.workerDetailOverlay}>
          <View style={[styles.workerDetailModal, { backgroundColor: colors.background }]}>
            {(() => {
              const cu = users.find(u => u.id === selectedCustomer);
              if (!cu) return null;
              const cuReqs = requests.filter(r => r.customerId === cu.id);
              const cuDone = cuReqs.filter(r => r.status === 'completed').length;
              return (
                <>
                  <View style={[styles.workerDetailHeader, { backgroundColor: '#6366F1' }]}>
                    <Pressable onPress={() => setSelectedCustomer(null)}>
                      <Feather name="x" size={22} color="#fff" />
                    </Pressable>
                    <Text style={styles.workerDetailTitle}>{cu.name}</Text>
                    <View style={{ width: 22 }} />
                  </View>
                  <ScrollView contentContainerStyle={styles.workerDetailBody} showsVerticalScrollIndicator={false}>
                    <View style={[styles.detailSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <Text style={[styles.detailSectionTitle, { color: colors.foreground }]}>👤 معلومات العميل</Text>
                      <View style={styles.detailRow}>
                        <Text style={[styles.detailValue, { color: colors.foreground }]}>{cu.name}</Text>
                        <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>الاسم:</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={[styles.detailValue, { color: colors.primary }]}>{cu.phone}</Text>
                        <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>📞 الهاتف:</Text>
                      </View>
                      {cu.area && (
                        <View style={styles.detailRow}>
                          <Text style={[styles.detailValue, { color: colors.foreground }]}>{cu.area}</Text>
                          <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>المنطقة:</Text>
                        </View>
                      )}
                      <View style={styles.detailRow}>
                        <Text style={[styles.detailValue, { color: colors.foreground }]}>{cuReqs.length} طلب ({cuDone} مكتمل)</Text>
                        <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>الطلبات:</Text>
                      </View>
                    </View>

                    {cu.blocked && (
                      <View style={[styles.detailSection, { backgroundColor: '#FEE2E2', borderColor: '#EF444440' }]}>
                        <Text style={[styles.detailSectionTitle, { color: '#991B1B' }]}>
                          {cu.permanentBlock ? '🚫 محظور دائم' : '🚫 موقوف مؤقتاً'}
                        </Text>
                        {cu.blockReason && (
                          <Text style={[styles.detailBio, { color: '#991B1B' }]}>{cu.blockReason}</Text>
                        )}
                        {cu.blockedAt && (
                          <Text style={[styles.detailBio, { color: '#991B1B', fontSize: 11 }]}>
                            {new Date(cu.blockedAt).toLocaleDateString('ar-EG')}
                          </Text>
                        )}
                      </View>
                    )}

                    <View style={styles.workerDetailActions}>
                      {!cu.blocked ? (
                        <Pressable
                          onPress={() => {
                            setSuspendTargetType('user');
                            setSuspendTarget({ id: cu.id, name: cu.name });
                            setSuspendReason('');
                            setIsPermanentSuspend(false);
                          }}
                          style={[styles.detailActionBtn, { backgroundColor: '#EF4444' }]}
                        >
                          <Feather name="slash" size={16} color="#fff" />
                          <Text style={styles.detailActionText}>توقيف الحساب</Text>
                        </Pressable>
                      ) : (
                        <Pressable
                          onPress={async () => {
                            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                            await restoreUser(cu.id);
                            setSelectedCustomer(null);
                          }}
                          style={[styles.detailActionBtn, { backgroundColor: '#22C55E' }]}
                        >
                          <Feather name="unlock" size={16} color="#fff" />
                          <Text style={styles.detailActionText}>رفع التوقيف</Text>
                        </Pressable>
                      )}
                    </View>
                  </ScrollView>
                </>
              );
            })()}
          </View>
        </View>
      </Modal>

      {/* Full-screen ID photo viewer */}
      <Modal visible={!!viewingIdPhoto} transparent animationType="fade" onRequestClose={() => setViewingIdPhoto(null)}>
        <Pressable style={styles.photoViewerOverlay} onPress={() => setViewingIdPhoto(null)}>
          {viewingIdPhoto && (
            <Image source={{ uri: viewingIdPhoto }} style={styles.fullPhoto} contentFit="contain" />
          )}
          <Pressable onPress={() => setViewingIdPhoto(null)} style={styles.closePhotoBtn}>
            <Feather name="x" size={24} color="#fff" />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12 },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 17, fontFamily: 'Cairo_700Bold', color: '#fff' },
  headerSub: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.7)' },
  headerBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  alertDot: { position: 'absolute', top: 0, right: 0, backgroundColor: '#EF4444', borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  alertDotText: { color: '#fff', fontSize: 9, fontFamily: 'Cairo_700Bold' },
  statsRow: { flexDirection: 'row-reverse', paddingHorizontal: 12, paddingBottom: 14, gap: 2 },
  statCard: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 6 },
  statValue: { fontSize: 20, fontFamily: 'Cairo_700Bold' },
  statLabel: { fontSize: 10, fontFamily: 'Cairo_400Regular', textAlign: 'center' },
  tabScroll: { borderBottomWidth: 1, maxHeight: 50 },
  tabBar: { paddingHorizontal: 12, gap: 4 },
  tabItem: { paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 2, flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  tabText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  tabBadge: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  tabBadgeText: { color: '#fff', fontSize: 9, fontFamily: 'Cairo_700Bold' },
  filterScroll: { borderBottomWidth: 1, maxHeight: 46 },
  filterRow: { paddingHorizontal: 12, paddingVertical: 6, gap: 8 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16, borderWidth: 1 },
  filterText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  idBanner: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, borderRadius: 8, borderWidth: 1, padding: 10, marginHorizontal: 12, marginTop: 8 },
  idBannerText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', flex: 1, textAlign: 'right' },
  list: { padding: 12, gap: 2 },
  emptyText: { fontSize: 14, fontFamily: 'Cairo_400Regular', textAlign: 'center', paddingVertical: 40 },
  emptyWrap: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  workerRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1.5, padding: 12, marginBottom: 8, gap: 10 },
  workerActions: { flexDirection: 'column', gap: 5, flexShrink: 0 },
  actionBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8 },
  actionText: { color: '#fff', fontSize: 11, fontFamily: 'Cairo_600SemiBold' },
  workerInfo: { flex: 1, gap: 3 },
  workerNameRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5 },
  avatar: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  initials: { color: '#fff', fontSize: 10, fontFamily: 'Cairo_700Bold' },
  subDot: { width: 7, height: 7, borderRadius: 4 },
  workerName: { fontSize: 14, fontFamily: 'Cairo_700Bold', textAlign: 'right', flex: 1 },
  workerMeta: { fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  workerTagsRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 4, marginTop: 2 },
  workerTag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  workerTagText: { fontSize: 10, fontFamily: 'Cairo_600SemiBold' },
  requestRow: { flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 10, borderRadius: 12, borderWidth: 1, padding: 12, marginBottom: 8 },
  urgencyDot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0, marginTop: 4 },
  requestInfo: { flex: 1, gap: 3 },
  requestHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusText: { fontSize: 11, fontFamily: 'Cairo_600SemiBold' },
  requestService: { fontSize: 14, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  requestArea: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', textAlign: 'right' },
  customerPhone: { fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  requestDesc: { fontSize: 12, fontFamily: 'Cairo_400Regular', textAlign: 'right', lineHeight: 18 },
  requestTime: { fontSize: 10, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  userRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1, padding: 12, marginBottom: 8 },
  userAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  userInitials: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_700Bold' },
  userInfo: { flex: 1, gap: 3 },
  userName: { fontSize: 14, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  userPhoneRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  userPhone: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', textAlign: 'right' },
  userMeta: { fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, alignSelf: 'flex-start' },
  roleText: { fontSize: 11, fontFamily: 'Cairo_600SemiBold' },
  chatRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1.5, padding: 12, marginBottom: 8 },
  chatAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  chatInfo: { flex: 1, gap: 2 },
  chatUserName: { fontSize: 14, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  chatUserPhone: { fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  chatLastMsg: { fontSize: 12, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  chatTime: { fontSize: 10, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  chatStatus: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  chatStatusText: { fontSize: 11, fontFamily: 'Cairo_700Bold' },
  revenueBody: { padding: 16, gap: 16 },
  revenueCard: { borderRadius: 20, padding: 24, alignItems: 'center', gap: 6 },
  revenueLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontFamily: 'Cairo_400Regular' },
  revenueAmount: { color: '#fff', fontSize: 36, fontFamily: 'Cairo_700Bold' },
  revenueSub: { color: 'rgba(255,255,255,0.75)', fontSize: 13, fontFamily: 'Cairo_400Regular' },
  revenueGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 10 },
  revenueStat: { width: '47%', borderRadius: 14, borderWidth: 1, padding: 14, alignItems: 'center', gap: 6 },
  revenueStatValue: { fontSize: 26, fontFamily: 'Cairo_700Bold' },
  revenueStatLabel: { fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'center' },
  chatModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  chatModal: { flex: 1, marginTop: 60, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  chatModalHeader: { padding: 16, paddingBottom: 14, gap: 4 },
  chatModalActions: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  chatModalTitle: { color: '#fff', fontSize: 16, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  chatModalPhone: { color: 'rgba(255,255,255,0.75)', fontSize: 12, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  resolveBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  resolveBtnText: { color: '#fff', fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  adminMsgRow: { flexDirection: 'row', marginBottom: 6 },
  adminBubble: { maxWidth: '82%', borderRadius: 16, padding: 10, gap: 3 },
  adminBubbleSender: { fontSize: 10, fontFamily: 'Cairo_600SemiBold', textAlign: 'right', marginBottom: 2 },
  adminBubbleText: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'right', lineHeight: 20 },
  adminBubbleTime: { fontSize: 10, fontFamily: 'Cairo_400Regular', textAlign: 'left' },
  chatReplyBar: { flexDirection: 'row-reverse', alignItems: 'flex-end', gap: 10, padding: 12, paddingBottom: 20, borderTopWidth: 1 },
  chatReplyBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  chatReplyInput: { flex: 1, fontSize: 14, fontFamily: 'Cairo_400Regular', paddingVertical: 8, maxHeight: 80, textAlign: 'right' },
  workerDetailOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  workerDetailModal: { maxHeight: '92%', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  workerDetailHeader: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  workerDetailTitle: { color: '#fff', fontSize: 17, fontFamily: 'Cairo_700Bold' },
  workerDetailBody: { padding: 16, gap: 12, paddingBottom: 40 },
  detailSection: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 8 },
  detailSectionTitle: { fontSize: 14, fontFamily: 'Cairo_700Bold', textAlign: 'right', marginBottom: 4 },
  detailRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'flex-start' },
  detailLabel: { fontSize: 12, fontFamily: 'Cairo_400Regular' },
  detailValue: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', textAlign: 'right', flex: 1, marginRight: 8 },
  statusTagsRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6 },
  statusTag2: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  statusTag2Text: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  idPhotoHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  verifyIdBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  verifyIdBtnText: { color: '#fff', fontSize: 12, fontFamily: 'Cairo_700Bold' },
  idPhotosRow: { flexDirection: 'row-reverse', gap: 10 },
  idPhotoWrap: { flex: 1, gap: 4 },
  idPhoto: { width: '100%', height: 110, borderRadius: 10 },
  idPhotoLabel: { fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'center' },
  detailBio: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'right', lineHeight: 22 },
  workerDetailActions: { gap: 10 },
  detailActionBtn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12, paddingVertical: 13 },
  detailActionText: { color: '#fff', fontSize: 15, fontFamily: 'Cairo_700Bold' },
  photoViewerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center' },
  fullPhoto: { width: '95%', height: '70%' },
  closePhotoBtn: { position: 'absolute', top: 60, right: 20, backgroundColor: 'rgba(255,255,255,0.15)', padding: 10, borderRadius: 20 },
  launchChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  launchChipText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  backBar: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, padding: 12, borderBottomWidth: 1 },
  backBarText: { fontSize: 15, fontFamily: 'Cairo_700Bold', flex: 1, textAlign: 'right' },
  backBarSub: { fontSize: 12, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  chatMsgRow: { flexDirection: 'row-reverse', padding: 10, gap: 8, borderBottomWidth: 1, alignItems: 'flex-start' },
  chatMsgSender: { fontSize: 11, fontFamily: 'Cairo_700Bold', textAlign: 'right', marginBottom: 2 },
  chatMsgText: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'right', lineHeight: 19 },
  chatMsgTime: { fontSize: 10, fontFamily: 'Cairo_400Regular', marginTop: 3 },
  hiddenImgBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  hiddenImgText: { fontSize: 11, fontFamily: 'Cairo_600SemiBold' },
  hideImgBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, alignSelf: 'flex-end', marginTop: 4 },
  hideImgBtnText: { fontSize: 11, fontFamily: 'Cairo_600SemiBold', color: '#fff' },
  auditSection: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  auditTitle: { fontSize: 14, fontFamily: 'Cairo_700Bold', textAlign: 'right', marginBottom: 4 },
  auditEmpty: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'center', paddingVertical: 12 },
  auditRow: { flexDirection: 'row-reverse', gap: 10, paddingVertical: 8, borderBottomWidth: 1 },
  auditMeta: { flex: 1, gap: 2 },
  auditAction: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', textAlign: 'right' },
  auditReason: { fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  auditTime: { fontSize: 10, fontFamily: 'Cairo_400Regular', alignSelf: 'flex-start', minWidth: 70 },
  launchHeader: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', padding: 12, paddingHorizontal: 16, borderBottomWidth: 1 },
  launchHeaderTitle: { fontSize: 16, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  launchCreateBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  launchCreateText: { color: '#fff', fontSize: 13, fontFamily: 'Cairo_700Bold' },
  launchRow: { flexDirection: 'row-reverse', gap: 10, borderRadius: 12, borderWidth: 1.5, padding: 14, marginBottom: 8, alignItems: 'flex-start' },
  launchService: { fontSize: 15, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  launchArea: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', textAlign: 'right' },
  launchDesc: { fontSize: 12, fontFamily: 'Cairo_400Regular', textAlign: 'right', lineHeight: 18 },
  launchDate: { fontSize: 10, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  launchActions: { gap: 8, alignItems: 'flex-end' },
  launchStatus: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  launchStatusText: { fontSize: 11, fontFamily: 'Cairo_700Bold' },
  launchToggleBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  launchToggleText: { fontSize: 11, fontFamily: 'Cairo_700Bold' },
  launchModal: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 14, paddingBottom: 36 },
  launchModalTitle: { fontSize: 17, fontFamily: 'Cairo_700Bold', textAlign: 'right' },
  launchModalSub: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'right', marginTop: -8 },
  launchFieldLabel: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', textAlign: 'right' },
  launchInput: { borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, fontFamily: 'Cairo_400Regular' },
  launchTextarea: { borderWidth: 1.5, borderRadius: 10, padding: 12, fontSize: 13, fontFamily: 'Cairo_400Regular', minHeight: 80 },
  launchModalActions: { flexDirection: 'row-reverse', gap: 10 },
  suspendCard: { borderRadius: 20, padding: 22, gap: 12, alignItems: 'center' },
  suspendIconWrap: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  suspendTitle: { fontSize: 17, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  suspendSub: { fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'center', lineHeight: 21 },
  suspendInput: { width: '100%', borderWidth: 1.5, borderRadius: 10, padding: 12, fontSize: 13, fontFamily: 'Cairo_400Regular', minHeight: 60 },
  permanentToggle: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, width: '100%' },
  permanentToggleText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold' },
  launchPhotoBtn: { borderWidth: 1.5, borderRadius: 10, padding: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row-reverse', gap: 8, minHeight: 56 },
  launchPhotoPreview: { width: '100%', height: 120, borderRadius: 8 },
  launchPhotoText: { fontSize: 13, fontFamily: 'Cairo_400Regular' },
  suspendActions: { flexDirection: 'row-reverse', gap: 10, width: '100%' },
  suspendCancelBtn: { flex: 1, borderRadius: 12, borderWidth: 1, paddingVertical: 12, alignItems: 'center' },
  suspendCancelText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold' },
  suspendConfirmBtn: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12, paddingVertical: 12 },
  suspendConfirmText: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_700Bold' },
  modalHandle2: { width: 40, height: 4, backgroundColor: '#E5E7EB', borderRadius: 2, alignSelf: 'center', marginBottom: 4 },
});
