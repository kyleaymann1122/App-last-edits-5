import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { SEED_REQUESTS, SEED_REVIEWS, SEED_WORKERS } from '@/constants/data';

export interface User {
  id: string;
  name: string;
  phone: string;
  role: 'customer' | 'worker' | 'admin';
  area?: string;
  profilePicture?: string;
  blocked?: boolean;
  blockReason?: string;
  blockedAt?: string;
  permanentBlock?: boolean;
}

export interface Worker {
  id: string;
  userId: string;
  name: string;
  phone: string;
  whatsapp: string;
  service: string;
  serviceName: string;
  areas: string[];
  experience: number;
  priceMin: number;
  priceMax: number;
  bio: string;
  rating: number;
  reviewCount: number;
  verified: boolean;
  isSubscribed: boolean;
  subscriptionExpiry?: string;
  approved: boolean;
  blocked: boolean;
  joinedAt: string;
  unlockedLeads: string[];
  plan: 'free' | 'paid';
  idVerified?: boolean;
  idSubmitted?: boolean;
  idFrontUri?: string;
  idBackUri?: string;
  lat?: number;
  lng?: number;
  blockReason?: string;
  blockedAt?: string;
  permanentBlock?: boolean;
  avatarUri?: string;
}

export interface ServiceRequest {
  id: string;
  service: string;
  serviceName: string;
  area: string;
  urgency: string;
  urgencyName: string;
  description: string;
  phone: string;
  status: 'pending' | 'inprogress' | 'completed' | 'cancelled';
  createdAt: string;
  customerId: string;
  customerName: string;
  photoUri?: string;
  assignedWorkerId?: string;
  completedAt?: string;
  lat?: number;
  lng?: number;
  isLaunchRequest?: boolean;
  launchStatus?: 'active' | 'paused';
  jobStage?: 'hired' | 'on_the_way' | 'arrived' | 'started' | 'review' | 'done';
  hiredWorkerId?: string;
  locationShared?: boolean;
  customerLat?: number;
  customerLng?: number;
}

export interface Review {
  id: string;
  workerId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Offer {
  id: string;
  requestId: string;
  workerId: string;
  workerName: string;
  workerRating: number;
  workerReviewCount: number;
  price: number;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  text: string;
  imageUri?: string;
  messageType?: 'text' | 'image' | 'audio' | 'location';
  audioUri?: string;
  audioDuration?: number;
  locationLat?: number;
  locationLng?: number;
  createdAt: string;
  read: boolean;
  hiddenByAdmin?: boolean;
  hiddenReason?: string;
}

export interface Conversation {
  id: string;
  participants: [string, string];
  participantNames: [string, string];
  lastMessage?: string;
  lastMessageAt?: string;
  requestId?: string;
  offerId?: string;
}

export interface PortfolioItem {
  id: string;
  workerId: string;
  imageUri: string;
  caption: string;
  mediaType?: 'photo' | 'video';
  createdAt: string;
}

export interface SupportMessage {
  id: string;
  text: string;
  sender: 'user' | 'bot' | 'agent';
  time: string;
}

export interface SupportChat {
  id: string;
  userId: string;
  userName: string;
  messages: SupportMessage[];
  status: 'active' | 'escalated' | 'resolved';
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  type: 'new_offer' | 'offer_accepted' | 'new_message' | 'new_lead' | 'id_approved' | 'worker_approved';
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  data?: {
    requestId?: string;
    offerId?: string;
    conversationId?: string;
  };
}

export interface AuditLogEntry {
  id: string;
  action: 'suspend' | 'suspend_permanent' | 'restore' | 'approve' | 'reject' | 'verify_id' | 'remove_photo' | 'remove_portfolio' | 'note' | 'create_launch' | 'delete_launch' | 'hide_image';
  targetId: string;
  targetName: string;
  adminId: string;
  reason: string;
  timestamp: string;
}

interface WorkerProfileUpdates {
  bio?: string;
  priceMin?: number;
  priceMax?: number;
  experience?: number;
  areas?: string[];
}

interface AppContextType {
  user: User | null;
  users: User[];
  workers: Worker[];
  requests: ServiceRequest[];
  reviews: Review[];
  offers: Offer[];
  conversations: Conversation[];
  chatMessages: ChatMessage[];
  portfolio: PortfolioItem[];
  supportChats: SupportChat[];
  isLoading: boolean;
  login: (user: User) => Promise<void>;
  logout: () => Promise<void>;
  signIn: (phone: string) => Promise<User | null>;
  addRequest: (req: Omit<ServiceRequest, 'id' | 'createdAt'>) => Promise<void>;
  updateRequest: (requestId: string, updates: Partial<Pick<ServiceRequest, 'service' | 'serviceName' | 'area' | 'urgency' | 'urgencyName' | 'description' | 'photoUri' | 'lat' | 'lng'>>) => Promise<void>;
  cancelRequest: (requestId: string) => Promise<void>;
  addWorker: (worker: Omit<Worker, 'id' | 'joinedAt' | 'rating' | 'reviewCount' | 'verified' | 'approved' | 'blocked' | 'unlockedLeads'>) => Promise<void>;
  addReview: (review: Omit<Review, 'id'>) => Promise<void>;
  unlockLead: (workerId: string, requestId: string) => Promise<void>;
  approveWorker: (workerId: string) => Promise<void>;
  blockWorker: (workerId: string) => Promise<void>;
  unblockWorker: (workerId: string) => Promise<void>;
  activateSubscription: (workerId: string) => Promise<void>;
  updateProfilePicture: (userId: string, uri: string) => Promise<void>;
  updateWorkerProfile: (workerId: string, updates: WorkerProfileUpdates) => Promise<void>;
  submitIdVerification: (workerId: string, frontUri: string, backUri: string) => Promise<void>;
  approveWorkerIdVerification: (workerId: string) => Promise<void>;
  completeRequest: (requestId: string, assignedWorkerId: string) => Promise<void>;
  getWorkerByUserId: (userId: string) => Worker | undefined;
  getMyRequests: () => ServiceRequest[];
  getMatchingLeads: (worker: Worker) => ServiceRequest[];
  canRateWorker: (workerId: string) => boolean;
  sendOffer: (offer: Omit<Offer, 'id' | 'createdAt' | 'status'>) => Promise<void>;
  acceptOffer: (offerId: string) => Promise<Conversation>;
  rejectOffer: (offerId: string) => Promise<void>;
  getOffersForRequest: (requestId: string) => Offer[];
  getMyWorkerOffers: () => Offer[];
  sendMessage: (convId: string, senderId: string, senderName: string, text: string, imageUri?: string) => Promise<void>;
  getOrCreateConversation: (u1: string, n1: string, u2: string, n2: string, requestId?: string, offerId?: string) => Promise<Conversation>;
  getConversations: (userId: string) => Conversation[];
  getMessages: (convId: string) => ChatMessage[];
  getUnreadCount: (userId: string) => number;
  markConversationRead: (convId: string, userId: string) => Promise<void>;
  addPortfolioItem: (item: Omit<PortfolioItem, 'id' | 'createdAt'>) => Promise<void>;
  removePortfolioItem: (id: string) => Promise<void>;
  getWorkerPortfolio: (workerId: string) => PortfolioItem[];
  getOrCreateSupportChat: (userId: string, userName: string) => Promise<SupportChat>;
  addSupportMessage: (chatId: string, msg: Omit<SupportMessage, 'id'>) => Promise<void>;
  escalateSupportChat: (chatId: string) => Promise<void>;
  respondToSupportChat: (chatId: string, text: string) => Promise<void>;
  getAllSupportChats: () => SupportChat[];
  resolveSupportChat: (chatId: string) => Promise<void>;
  returnSupportChatToAI: (chatId: string) => Promise<void>;
  getWorkerAvatarUri: (worker: Worker) => string | undefined;
  getDraft: (convId: string) => string;
  setDraft: (convId: string, text: string) => void;
  notifications: AppNotification[];
  addNotification: (userId: string, type: AppNotification['type'], title: string, body: string, data?: AppNotification['data']) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (userId: string) => void;
  getUnreadNotificationsCount: (userId: string) => number;
  auditLog: AuditLogEntry[];
  addAuditEntry: (action: AuditLogEntry['action'], targetId: string, targetName: string, reason: string) => Promise<void>;
  suspendWorker: (workerId: string, reason: string, permanent?: boolean) => Promise<void>;
  suspendUser: (userId: string, reason: string, permanent?: boolean) => Promise<void>;
  restoreUser: (userId: string) => Promise<void>;
  adminRemoveProfilePicture: (userId: string, reason: string) => Promise<void>;
  adminRemovePortfolioItem: (itemId: string, reason: string) => Promise<void>;
  hireWorker: (requestId: string, workerId: string) => Promise<void>;
  updateJobStage: (requestId: string, stage: ServiceRequest['jobStage']) => Promise<void>;
  shareCustomerLocation: (requestId: string, lat: number, lng: number) => Promise<void>;
  stopLocationSharing: (requestId: string) => Promise<void>;
  sendLocationMessage: (convId: string, senderId: string, senderName: string, lat: number, lng: number) => Promise<void>;
  toggleLaunchRequest: (requestId: string, status: 'active' | 'paused') => Promise<void>;
  deleteRequest: (requestId: string) => Promise<void>;
  adminHideChatImage: (msgId: string, reason: string) => Promise<void>;
  sendAudioMessage: (convId: string, senderId: string, senderName: string, audioUri: string, duration: number) => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

const KEYS = {
  user: '@wedodo_user',
  users: '@wedodo_users',
  workers: '@wedodo_workers',
  requests: '@wedodo_requests',
  reviews: '@wedodo_reviews',
  offers: '@wedodo_offers',
  conversations: '@wedodo_conversations',
  chatMessages: '@wedodo_chat_messages',
  portfolio: '@wedodo_portfolio',
  supportChats: '@wedodo_support_chats',
  drafts: '@wedodo_drafts',
  notifications: '@wedodo_notifications',
  auditLog: '@wedodo_audit_log',
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [supportChats, setSupportChats] = useState<SupportChat[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Per-conversation message drafts — survive navigation away from a chat and
  // app restarts (persisted to AsyncStorage). Ref mirrors latest for sync reads.
  const draftsRef = useRef<Record<string, string>>({});

  // Ref always points to latest supportChats — avoids stale-closure bugs in async functions
  const supportChatsRef = useRef<SupportChat[]>([]);
  supportChatsRef.current = supportChats;

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      const [rawUser, rawUsers, rawWorkers, rawRequests, rawReviews,
             rawOffers, rawConvs, rawMsgs, rawPortfolio, rawSupport] = await Promise.all([
        AsyncStorage.getItem(KEYS.user),
        AsyncStorage.getItem(KEYS.users),
        AsyncStorage.getItem(KEYS.workers),
        AsyncStorage.getItem(KEYS.requests),
        AsyncStorage.getItem(KEYS.reviews),
        AsyncStorage.getItem(KEYS.offers),
        AsyncStorage.getItem(KEYS.conversations),
        AsyncStorage.getItem(KEYS.chatMessages),
        AsyncStorage.getItem(KEYS.portfolio),
        AsyncStorage.getItem(KEYS.supportChats),
      ]);

      const rawDrafts = await AsyncStorage.getItem(KEYS.drafts);
      if (rawDrafts) draftsRef.current = JSON.parse(rawDrafts);

      const rawNotifications = await AsyncStorage.getItem(KEYS.notifications);
      if (rawNotifications) setNotifications(JSON.parse(rawNotifications));

      const rawAuditLog = await AsyncStorage.getItem(KEYS.auditLog);
      if (rawAuditLog) setAuditLog(JSON.parse(rawAuditLog));

      if (rawUser) setUser(JSON.parse(rawUser));
      if (rawUsers) setUsers(JSON.parse(rawUsers));

      const storedWorkers = rawWorkers ? JSON.parse(rawWorkers) as Worker[] : null;
      if (storedWorkers && storedWorkers.length > 0) {
        setWorkers(storedWorkers);
      } else {
        const seeded = SEED_WORKERS.map(w => ({ ...w, plan: 'paid' as const })) as Worker[];
        setWorkers(seeded);
        await AsyncStorage.setItem(KEYS.workers, JSON.stringify(seeded));
      }

      const storedRequests = rawRequests ? JSON.parse(rawRequests) as ServiceRequest[] : null;
      if (storedRequests && storedRequests.length > 0) {
        setRequests(storedRequests);
      } else {
        setRequests(SEED_REQUESTS as ServiceRequest[]);
        await AsyncStorage.setItem(KEYS.requests, JSON.stringify(SEED_REQUESTS));
      }

      const storedReviews = rawReviews ? JSON.parse(rawReviews) as Review[] : null;
      if (storedReviews && storedReviews.length > 0) {
        setReviews(storedReviews);
      } else {
        setReviews(SEED_REVIEWS);
        await AsyncStorage.setItem(KEYS.reviews, JSON.stringify(SEED_REVIEWS));
      }

      if (rawOffers) setOffers(JSON.parse(rawOffers));
      if (rawConvs) setConversations(JSON.parse(rawConvs));
      if (rawMsgs) setChatMessages(JSON.parse(rawMsgs));
      if (rawPortfolio) setPortfolio(JSON.parse(rawPortfolio));
      if (rawSupport) {
        const parsed = JSON.parse(rawSupport) as SupportChat[];
        setSupportChats(parsed);
        supportChatsRef.current = parsed;
      }
    } catch {
      const seeded = SEED_WORKERS.map(w => ({ ...w, plan: 'paid' as const })) as Worker[];
      setWorkers(seeded);
      setRequests(SEED_REQUESTS as ServiceRequest[]);
      setReviews(SEED_REVIEWS);
    } finally {
      setIsLoading(false);
    }
  }

  async function login(newUser: User) {
    setUser(newUser);
    await AsyncStorage.setItem(KEYS.user, JSON.stringify(newUser));
    setUsers(prev => {
      const idx = prev.findIndex(u => u.phone === newUser.phone);
      let updated: User[];
      if (idx >= 0) {
        updated = prev.map((u, i) => i === idx ? { ...u, ...newUser } : u);
      } else {
        updated = [...prev, newUser];
      }
      AsyncStorage.setItem(KEYS.users, JSON.stringify(updated));
      return updated;
    });
  }

  async function logout() {
    setUser(null);
    await AsyncStorage.removeItem(KEYS.user);
  }

  async function signIn(phone: string): Promise<User | null> {
    const storedUsers = users;
    const existingUser = storedUsers.find(u => u.phone === phone);
    const workerMatch = workers.find(w => w.phone === phone);

    if (workerMatch) {
      const baseUser = existingUser || {
        id: workerMatch.userId,
        name: workerMatch.name,
        phone: workerMatch.phone,
        role: 'worker' as const,
      };
      const merged: User = { ...baseUser, id: workerMatch.userId, role: 'worker' as const };
      await login(merged);
      return merged;
    }
    if (existingUser) {
      await login(existingUser);
      return existingUser;
    }
    return null;
  }

  async function addRequest(req: Omit<ServiceRequest, 'id' | 'createdAt'>) {
    const newReq: ServiceRequest = { ...req, id: `r${Date.now()}`, createdAt: new Date().toISOString() };
    const updated = [newReq, ...requests];
    setRequests(updated);
    await AsyncStorage.setItem(KEYS.requests, JSON.stringify(updated));
    const matchingWorkers = workers.filter(w =>
      w.service === newReq.service &&
      w.areas.some(a => a === newReq.area) &&
      w.approved && !w.blocked
    );
    for (const w of matchingWorkers) {
      addNotification(w.userId, 'new_lead', 'طلب جديد في منطقتك 📋', `${newReq.serviceName} في ${newReq.area}`, { requestId: newReq.id });
    }
  }

  async function updateRequest(
    requestId: string,
    updates: Partial<Pick<ServiceRequest, 'service' | 'serviceName' | 'area' | 'urgency' | 'urgencyName' | 'description' | 'photoUri' | 'lat' | 'lng'>>,
  ) {
    const updated = requests.map(r => (r.id === requestId ? { ...r, ...updates } : r));
    setRequests(updated);
    await AsyncStorage.setItem(KEYS.requests, JSON.stringify(updated));
  }

  async function cancelRequest(requestId: string) {
    const updated = requests.map(r =>
      r.id === requestId ? { ...r, status: 'cancelled' as const } : r
    );
    setRequests(updated);
    await AsyncStorage.setItem(KEYS.requests, JSON.stringify(updated));
  }

  async function addWorker(workerData: Omit<Worker, 'id' | 'joinedAt' | 'rating' | 'reviewCount' | 'verified' | 'approved' | 'blocked' | 'unlockedLeads'>) {
    const newWorker: Worker = {
      ...workerData,
      id: `w${Date.now()}`,
      joinedAt: new Date().toISOString(),
      rating: 0,
      reviewCount: 0,
      verified: false,
      approved: false,
      blocked: false,
      unlockedLeads: [],
    };
    const updated = [...workers, newWorker];
    setWorkers(updated);
    await AsyncStorage.setItem(KEYS.workers, JSON.stringify(updated));
  }

  async function addReview(reviewData: Omit<Review, 'id'>) {
    const newReview: Review = { ...reviewData, id: `rv${Date.now()}` };
    const updated = [...reviews, newReview];
    setReviews(updated);
    await AsyncStorage.setItem(KEYS.reviews, JSON.stringify(updated));
    const workerRevs = updated.filter(r => r.workerId === reviewData.workerId);
    const avg = workerRevs.reduce((s, r) => s + r.rating, 0) / workerRevs.length;
    const updatedWorkers = workers.map(w =>
      w.id === reviewData.workerId
        ? { ...w, rating: Math.round(avg * 10) / 10, reviewCount: workerRevs.length }
        : w
    );
    setWorkers(updatedWorkers);
    await AsyncStorage.setItem(KEYS.workers, JSON.stringify(updatedWorkers));
  }

  async function unlockLead(workerId: string, requestId: string) {
    const updatedWorkers = workers.map(w =>
      w.id === workerId && !w.unlockedLeads.includes(requestId)
        ? { ...w, unlockedLeads: [...w.unlockedLeads, requestId] }
        : w
    );
    setWorkers(updatedWorkers);
    await AsyncStorage.setItem(KEYS.workers, JSON.stringify(updatedWorkers));
  }

  async function approveWorker(workerId: string) {
    const w = workers.find(wk => wk.id === workerId);
    const updatedWorkers = workers.map(w => w.id === workerId ? { ...w, approved: true } : w);
    setWorkers(updatedWorkers);
    await AsyncStorage.setItem(KEYS.workers, JSON.stringify(updatedWorkers));
    if (w) addNotification(w.userId, 'worker_approved', 'تمت الموافقة على حسابك ✅', 'يمكنك الآن تلقي طلبات العملاء والعروض');
  }

  async function blockWorker(workerId: string) {
    const updatedWorkers = workers.map(w =>
      w.id === workerId ? { ...w, blocked: true, isSubscribed: false } : w
    );
    setWorkers(updatedWorkers);
    await AsyncStorage.setItem(KEYS.workers, JSON.stringify(updatedWorkers));
  }

  async function suspendWorker(workerId: string, reason: string, permanent?: boolean) {
    const w = workers.find(wk => wk.id === workerId);
    const updatedWorkers = workers.map(wk =>
      wk.id === workerId
        ? { ...wk, blocked: true, isSubscribed: false, blockReason: reason, blockedAt: new Date().toISOString(), permanentBlock: !!permanent }
        : wk
    );
    setWorkers(updatedWorkers);
    await AsyncStorage.setItem(KEYS.workers, JSON.stringify(updatedWorkers));
    if (w) await addAuditEntry(permanent ? 'suspend_permanent' : 'suspend', w.id, w.name, reason);
  }

  async function suspendUser(userId: string, reason: string, permanent?: boolean) {
    const u = users.find(usr => usr.id === userId);
    const updatedUsers = users.map(usr =>
      usr.id === userId
        ? { ...usr, blocked: true, blockReason: reason, blockedAt: new Date().toISOString(), permanentBlock: !!permanent }
        : usr
    );
    setUsers(updatedUsers);
    await AsyncStorage.setItem(KEYS.users, JSON.stringify(updatedUsers));
    if (u) await addAuditEntry(permanent ? 'suspend_permanent' : 'suspend', userId, u.name, reason);
  }

  async function restoreUser(userId: string) {
    const u = users.find(usr => usr.id === userId);
    const updatedUsers = users.map(usr =>
      usr.id === userId ? { ...usr, blocked: false, blockReason: undefined, permanentBlock: false } : usr
    );
    setUsers(updatedUsers);
    await AsyncStorage.setItem(KEYS.users, JSON.stringify(updatedUsers));
    if (u) await addAuditEntry('restore', userId, u.name, 'رفع توقيف الحساب');
  }

  async function unblockWorker(workerId: string) {
    const updatedWorkers = workers.map(w =>
      w.id === workerId ? { ...w, blocked: false } : w
    );
    setWorkers(updatedWorkers);
    await AsyncStorage.setItem(KEYS.workers, JSON.stringify(updatedWorkers));
  }

  async function activateSubscription(workerId: string) {
    const expiry = new Date();
    expiry.setMonth(expiry.getMonth() + 1);
    const updatedWorkers = workers.map(w =>
      w.id === workerId
        ? { ...w, isSubscribed: true, plan: 'paid' as const, subscriptionExpiry: expiry.toISOString() }
        : w
    );
    setWorkers(updatedWorkers);
    await AsyncStorage.setItem(KEYS.workers, JSON.stringify(updatedWorkers));
  }

  async function updateProfilePicture(userId: string, uri: string) {
    const updatedUser = user && user.id === userId ? { ...user, profilePicture: uri } : user;
    if (updatedUser && updatedUser.id === userId) {
      setUser(updatedUser);
      await AsyncStorage.setItem(KEYS.user, JSON.stringify(updatedUser));
    }
    const updatedUsers = users.map(u => u.id === userId ? { ...u, profilePicture: uri } : u);
    setUsers(updatedUsers);
    await AsyncStorage.setItem(KEYS.users, JSON.stringify(updatedUsers));
  }

  async function updateWorkerProfile(workerId: string, updates: WorkerProfileUpdates) {
    const updatedWorkers = workers.map(w =>
      w.id === workerId ? { ...w, ...updates } : w
    );
    setWorkers(updatedWorkers);
    await AsyncStorage.setItem(KEYS.workers, JSON.stringify(updatedWorkers));
  }

  async function submitIdVerification(workerId: string, frontUri: string, backUri: string) {
    const updatedWorkers = workers.map(w =>
      w.id === workerId ? { ...w, idSubmitted: true, idFrontUri: frontUri, idBackUri: backUri } : w
    );
    setWorkers(updatedWorkers);
    await AsyncStorage.setItem(KEYS.workers, JSON.stringify(updatedWorkers));
  }

  async function approveWorkerIdVerification(workerId: string) {
    const w = workers.find(wk => wk.id === workerId);
    const updatedWorkers = workers.map(w =>
      w.id === workerId ? { ...w, idVerified: true, verified: true } : w
    );
    setWorkers(updatedWorkers);
    await AsyncStorage.setItem(KEYS.workers, JSON.stringify(updatedWorkers));
    if (w) addNotification(w.userId, 'id_approved', 'تم التحقق من هويتك ✅', 'حسابك الآن موثق بالهوية الرسمية');
  }

  async function completeRequest(requestId: string, assignedWorkerId: string) {
    const updated = requests.map(r =>
      r.id === requestId
        ? { ...r, status: 'completed' as const, assignedWorkerId, completedAt: new Date().toISOString() }
        : r
    );
    setRequests(updated);
    await AsyncStorage.setItem(KEYS.requests, JSON.stringify(updated));
  }

  async function sendOffer(offer: Omit<Offer, 'id' | 'createdAt' | 'status'>) {
    const newOffer: Offer = {
      ...offer,
      id: `of${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    const updated = [...offers, newOffer];
    setOffers(updated);
    await AsyncStorage.setItem(KEYS.offers, JSON.stringify(updated));
    const req = requests.find(r => r.id === offer.requestId);
    if (req) {
      addNotification(req.customerId, 'new_offer', 'عرض جديد', `${offer.workerName} أرسل لك عرضاً بسعر ${offer.price} جنيه`, { requestId: offer.requestId, offerId: newOffer.id });
    }
  }

  async function acceptOffer(offerId: string): Promise<Conversation> {
    const offer = offers.find(o => o.id === offerId);
    if (!offer || !user) throw new Error('Offer or user not found');
    const updatedOffers = offers.map(o =>
      o.id === offerId ? { ...o, status: 'accepted' as const }
      : o.requestId === offer.requestId && o.id !== offerId ? { ...o, status: 'rejected' as const }
      : o
    );
    setOffers(updatedOffers);
    await AsyncStorage.setItem(KEYS.offers, JSON.stringify(updatedOffers));
    const worker = workers.find(w => w.id === offer.workerId);
    if (worker) {
      addNotification(worker.userId, 'offer_accepted', 'تم قبول عرضك 🎉', `${user.name} قَبِل عرضك`, { requestId: offer.requestId, offerId });
    }
    // Conversations are keyed by the worker's *user account* id (worker.userId),
    // because workers sign in with user.id === worker.userId. Using offer.workerId
    // (the Worker record id) would create a conversation the worker can never see.
    const conv = await getOrCreateConversation(
      user.id, user.name,
      worker?.userId || offer.workerId, worker?.name || offer.workerName,
      offer.requestId, offer.id,
    );
    return conv;
  }

  async function rejectOffer(offerId: string) {
    const updatedOffers = offers.map(o =>
      o.id === offerId ? { ...o, status: 'rejected' as const } : o
    );
    setOffers(updatedOffers);
    await AsyncStorage.setItem(KEYS.offers, JSON.stringify(updatedOffers));
  }

  async function sendMessage(convId: string, senderId: string, senderName: string, text: string, imageUri?: string) {
    const newMsg: ChatMessage = {
      id: `msg${Date.now()}`,
      conversationId: convId,
      senderId,
      senderName,
      text,
      imageUri,
      messageType: imageUri ? 'image' : 'text',
      createdAt: new Date().toISOString(),
      read: false,
    };
    const updatedMsgs = [...chatMessages, newMsg];
    setChatMessages(updatedMsgs);
    await AsyncStorage.setItem(KEYS.chatMessages, JSON.stringify(updatedMsgs));

    const preview = imageUri ? '📷 صورة' : text;
    const updatedConvs = conversations.map(c =>
      c.id === convId
        ? { ...c, lastMessage: preview, lastMessageAt: newMsg.createdAt }
        : c
    );
    setConversations(updatedConvs);
    await AsyncStorage.setItem(KEYS.conversations, JSON.stringify(updatedConvs));

    const conv = conversations.find(c => c.id === convId);
    if (conv) {
      const otherUserId = conv.participants.find(p => p !== senderId);
      if (otherUserId) {
        const notifBody = imageUri ? `${senderName}: 📷 صورة` : `${senderName}: ${text.length > 50 ? text.slice(0, 50) + '...' : text}`;
        addNotification(otherUserId, 'new_message', 'رسالة جديدة', notifBody, { conversationId: convId });
      }
    }
  }

  async function getOrCreateConversation(
    u1: string, n1: string,
    u2: string, n2: string,
    requestId?: string,
    offerId?: string,
  ): Promise<Conversation> {
    const existing = conversations.find(c =>
      c.participants.includes(u1) && c.participants.includes(u2) &&
      (requestId ? c.requestId === requestId : !c.requestId)
    );
    if (existing) return existing;
    const newConv: Conversation = {
      id: `conv${Date.now()}`,
      participants: [u1, u2],
      participantNames: [n1, n2],
      requestId,
      offerId,
    };
    const updated = [...conversations, newConv];
    setConversations(updated);
    await AsyncStorage.setItem(KEYS.conversations, JSON.stringify(updated));
    return newConv;
  }

  async function markConversationRead(convId: string, userId: string) {
    const updatedMsgs = chatMessages.map(m =>
      m.conversationId === convId && m.senderId !== userId ? { ...m, read: true } : m
    );
    setChatMessages(updatedMsgs);
    await AsyncStorage.setItem(KEYS.chatMessages, JSON.stringify(updatedMsgs));
  }

  async function addPortfolioItem(item: Omit<PortfolioItem, 'id' | 'createdAt'>) {
    const newItem: PortfolioItem = {
      ...item,
      id: `p${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const updated = [...portfolio, newItem];
    setPortfolio(updated);
    await AsyncStorage.setItem(KEYS.portfolio, JSON.stringify(updated));
  }

  async function removePortfolioItem(id: string) {
    const updated = portfolio.filter(p => p.id !== id);
    setPortfolio(updated);
    await AsyncStorage.setItem(KEYS.portfolio, JSON.stringify(updated));
  }

  // Uses supportChatsRef to avoid stale closure bugs when called right after setSupportChats
  async function getOrCreateSupportChat(userId: string, userName: string): Promise<SupportChat> {
    const existing = supportChatsRef.current.find(c => c.userId === userId && c.status !== 'resolved');
    if (existing) return existing;
    const newChat: SupportChat = {
      id: `sc${Date.now()}`,
      userId,
      userName,
      messages: [],
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const updated = [...supportChatsRef.current, newChat];
    supportChatsRef.current = updated; // Update ref immediately so next call sees it
    setSupportChats(updated);
    await AsyncStorage.setItem(KEYS.supportChats, JSON.stringify(updated));
    return newChat;
  }

  async function addSupportMessage(chatId: string, msg: Omit<SupportMessage, 'id'>) {
    const newMsg: SupportMessage = { ...msg, id: `sm${Date.now()}` };
    // Always read from ref to get latest state (avoids stale-closure bug)
    const updated = supportChatsRef.current.map(c =>
      c.id === chatId
        ? { ...c, messages: [...c.messages, newMsg], updatedAt: new Date().toISOString() }
        : c
    );
    supportChatsRef.current = updated;
    setSupportChats(updated);
    await AsyncStorage.setItem(KEYS.supportChats, JSON.stringify(updated));
  }

  async function escalateSupportChat(chatId: string) {
    const updated = supportChatsRef.current.map(c =>
      c.id === chatId ? { ...c, status: 'escalated' as const, updatedAt: new Date().toISOString() } : c
    );
    supportChatsRef.current = updated;
    setSupportChats(updated);
    await AsyncStorage.setItem(KEYS.supportChats, JSON.stringify(updated));
  }

  async function respondToSupportChat(chatId: string, text: string) {
    const newMsg: SupportMessage = {
      id: `sm${Date.now()}`,
      text,
      sender: 'agent',
      time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
    };
    // A human agent reply pauses the AI bot: force status to 'escalated' so the
    // chatbot stays silent until the agent ends the session or hands back to AI.
    const updated = supportChatsRef.current.map(c =>
      c.id === chatId
        ? { ...c, messages: [...c.messages, newMsg], status: 'escalated' as const, updatedAt: new Date().toISOString() }
        : c
    );
    supportChatsRef.current = updated;
    setSupportChats(updated);
    await AsyncStorage.setItem(KEYS.supportChats, JSON.stringify(updated));
  }

  async function resolveSupportChat(chatId: string) {
    const updated = supportChatsRef.current.map(c =>
      c.id === chatId ? { ...c, status: 'resolved' as const, updatedAt: new Date().toISOString() } : c
    );
    supportChatsRef.current = updated;
    setSupportChats(updated);
    await AsyncStorage.setItem(KEYS.supportChats, JSON.stringify(updated));
  }

  // Hand the conversation back to the AI bot: status returns to 'active' and a
  // system note tells the user the assistant has resumed.
  async function returnSupportChatToAI(chatId: string) {
    const note: SupportMessage = {
      id: `sm${Date.now()}`,
      text: 'تم تحويلك مرة أخرى إلى المساعد الذكي 🤖 — تقدر تسأل سؤالك تاني.',
      sender: 'bot',
      time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
    };
    const updated = supportChatsRef.current.map(c =>
      c.id === chatId
        ? { ...c, messages: [...c.messages, note], status: 'active' as const, updatedAt: new Date().toISOString() }
        : c
    );
    supportChatsRef.current = updated;
    setSupportChats(updated);
    await AsyncStorage.setItem(KEYS.supportChats, JSON.stringify(updated));
  }

  function addNotification(userId: string, type: AppNotification['type'], title: string, body: string, data?: AppNotification['data']) {
    const newNotif: AppNotification = {
      id: `notif${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      type,
      title,
      body,
      read: false,
      createdAt: new Date().toISOString(),
      data,
    };
    setNotifications(prev => {
      const updated = [newNotif, ...prev];
      AsyncStorage.setItem(KEYS.notifications, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }

  function markNotificationRead(id: string) {
    setNotifications(prev => {
      const updated = prev.map(n => n.id === id ? { ...n, read: true } : n);
      AsyncStorage.setItem(KEYS.notifications, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }

  function markAllNotificationsRead(userId: string) {
    setNotifications(prev => {
      const updated = prev.map(n => n.userId === userId ? { ...n, read: true } : n);
      AsyncStorage.setItem(KEYS.notifications, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }

  function getUnreadNotificationsCount(userId: string): number {
    return notifications.filter(n => n.userId === userId && !n.read).length;
  }

  function getWorkerAvatarUri(worker: Worker): string | undefined {
    return users.find(u => u.id === worker.userId)?.profilePicture || undefined;
  }

  function getDraft(convId: string): string {
    return draftsRef.current[convId] || '';
  }

  function setDraft(convId: string, text: string) {
    const next = { ...draftsRef.current };
    if (text) next[convId] = text;
    else delete next[convId];
    draftsRef.current = next;
    AsyncStorage.setItem(KEYS.drafts, JSON.stringify(next)).catch(() => {});
  }

  function getWorkerByUserId(userId: string) {
    return workers.find(w => w.userId === userId);
  }

  function getMyRequests() {
    if (!user) return [];
    return requests.filter(r => r.customerId === user.id);
  }

  function getMatchingLeads(worker: Worker) {
    return requests.filter(r => {
      if (r.isLaunchRequest) {
        return r.launchStatus === 'active' &&
               r.service === worker.service &&
               worker.areas.some(a => a === r.area);
      }
      return r.service === worker.service &&
             worker.areas.some(a => a === r.area) &&
             r.status === 'pending';
    });
  }

  function canRateWorker(workerId: string): boolean {
    if (!user || user.role !== 'customer') return false;
    return requests.some(r =>
      r.customerId === user.id &&
      r.assignedWorkerId === workerId &&
      r.status === 'completed'
    );
  }

  function getOffersForRequest(requestId: string): Offer[] {
    return offers.filter(o => o.requestId === requestId);
  }

  function getMyWorkerOffers(): Offer[] {
    if (!user) return [];
    const myWorker = workers.find(w => w.userId === user.id);
    if (!myWorker) return [];
    return offers.filter(o => o.workerId === myWorker.id);
  }

  function getConversations(userId: string): Conversation[] {
    return conversations.filter(c => c.participants.includes(userId))
      .sort((a, b) => {
        const aTime = a.lastMessageAt || a.id;
        const bTime = b.lastMessageAt || b.id;
        return bTime.localeCompare(aTime);
      });
  }

  function getMessages(convId: string): ChatMessage[] {
    return chatMessages
      .filter(m => m.conversationId === convId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  function getUnreadCount(userId: string): number {
    const myConvIds = conversations
      .filter(c => c.participants.includes(userId))
      .map(c => c.id);
    return chatMessages.filter(m =>
      myConvIds.includes(m.conversationId) &&
      m.senderId !== userId &&
      !m.read
    ).length;
  }

  function getWorkerPortfolio(workerId: string): PortfolioItem[] {
    return portfolio.filter(p => p.workerId === workerId);
  }

  function getAllSupportChats(): SupportChat[] {
    return supportChats.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async function addAuditEntry(action: AuditLogEntry['action'], targetId: string, targetName: string, reason: string) {
    const entry: AuditLogEntry = {
      id: `al${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      action,
      targetId,
      targetName,
      adminId: user?.id || 'admin',
      reason,
      timestamp: new Date().toISOString(),
    };
    setAuditLog(prev => {
      const updated = [entry, ...prev];
      AsyncStorage.setItem(KEYS.auditLog, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }

  async function adminRemoveProfilePicture(userId: string, reason: string) {
    const targetUser = users.find(u => u.id === userId);
    const updatedUsers = users.map(u => u.id === userId ? { ...u, profilePicture: undefined } : u);
    setUsers(updatedUsers);
    await AsyncStorage.setItem(KEYS.users, JSON.stringify(updatedUsers));
    if (user?.id === userId) {
      const updated = { ...user, profilePicture: undefined };
      setUser(updated as User);
      await AsyncStorage.setItem(KEYS.user, JSON.stringify(updated));
    }
    if (targetUser) await addAuditEntry('remove_photo', userId, targetUser.name, reason);
  }

  async function adminRemovePortfolioItem(itemId: string, reason: string) {
    const item = portfolio.find(p => p.id === itemId);
    const updated = portfolio.filter(p => p.id !== itemId);
    setPortfolio(updated);
    await AsyncStorage.setItem(KEYS.portfolio, JSON.stringify(updated));
    if (item) {
      const w = workers.find(wk => wk.id === item.workerId);
      await addAuditEntry('remove_portfolio', item.workerId, w?.name || item.workerId, reason);
    }
  }

  async function hireWorker(requestId: string, workerId: string) {
    const updated = requests.map(r =>
      r.id === requestId
        ? { ...r, status: 'inprogress' as const, jobStage: 'hired' as const, hiredWorkerId: workerId }
        : r
    );
    setRequests(updated);
    await AsyncStorage.setItem(KEYS.requests, JSON.stringify(updated));
    const w = workers.find(wk => wk.id === workerId);
    if (w) addNotification(w.userId, 'offer_accepted', 'تم تعيينك للوظيفة 🎉', 'العميل وظّفك — تواصل معه لتحديد موعد البدء');
  }

  async function updateJobStage(requestId: string, stage: ServiceRequest['jobStage']) {
    const updated = requests.map(r =>
      r.id === requestId
        ? { ...r, jobStage: stage, ...(stage === 'done' ? { locationShared: false } : {}) }
        : r
    );
    setRequests(updated);
    await AsyncStorage.setItem(KEYS.requests, JSON.stringify(updated));
  }

  async function shareCustomerLocation(requestId: string, lat: number, lng: number) {
    const updated = requests.map(r =>
      r.id === requestId ? { ...r, locationShared: true, customerLat: lat, customerLng: lng } : r
    );
    setRequests(updated);
    await AsyncStorage.setItem(KEYS.requests, JSON.stringify(updated));
  }

  async function stopLocationSharing(requestId: string) {
    const updated = requests.map(r =>
      r.id === requestId ? { ...r, locationShared: false } : r
    );
    setRequests(updated);
    await AsyncStorage.setItem(KEYS.requests, JSON.stringify(updated));
  }

  async function sendLocationMessage(convId: string, senderId: string, senderName: string, lat: number, lng: number) {
    const newMsg: ChatMessage = {
      id: `msg${Date.now()}`,
      conversationId: convId,
      senderId,
      senderName,
      text: '📍 موقعي المباشر',
      messageType: 'location',
      locationLat: lat,
      locationLng: lng,
      createdAt: new Date().toISOString(),
      read: false,
    };
    const updatedMsgs = [...chatMessages, newMsg];
    setChatMessages(updatedMsgs);
    await AsyncStorage.setItem(KEYS.chatMessages, JSON.stringify(updatedMsgs));
    const updatedConvs = conversations.map(c =>
      c.id === convId ? { ...c, lastMessage: '📍 موقع مباشر', lastMessageAt: newMsg.createdAt } : c
    );
    setConversations(updatedConvs);
    await AsyncStorage.setItem(KEYS.conversations, JSON.stringify(updatedConvs));
    const conv = conversations.find(c => c.id === convId);
    if (conv) {
      const otherId = conv.participants.find(p => p !== senderId);
      if (otherId) addNotification(otherId, 'new_message', '📍 موقع مباشر', senderName, { conversationId: convId });
    }
  }

  async function deleteRequest(requestId: string) {
    const r = requests.find(req => req.id === requestId);
    const updated = requests.filter(req => req.id !== requestId);
    setRequests(updated);
    await AsyncStorage.setItem(KEYS.requests, JSON.stringify(updated));
    if (r?.isLaunchRequest) {
      await addAuditEntry('delete_launch', requestId, r.serviceName, 'حذف طلب إطلاق');
    }
  }

  async function adminHideChatImage(msgId: string, reason: string) {
    const msg = chatMessages.find(m => m.id === msgId);
    const updated = chatMessages.map(m =>
      m.id === msgId ? { ...m, hiddenByAdmin: true, hiddenReason: reason } : m
    );
    setChatMessages(updated);
    await AsyncStorage.setItem(KEYS.chatMessages, JSON.stringify(updated));
    if (msg) {
      await addAuditEntry('hide_image', msg.conversationId, `محادثة ${msg.conversationId.slice(-6)}`, reason);
    }
  }

  async function toggleLaunchRequest(requestId: string, status: 'active' | 'paused') {
    const updated = requests.map(r =>
      r.id === requestId ? { ...r, launchStatus: status } : r
    );
    setRequests(updated);
    await AsyncStorage.setItem(KEYS.requests, JSON.stringify(updated));
  }

  async function sendAudioMessage(convId: string, senderId: string, senderName: string, audioUri: string, duration: number) {
    const newMsg: ChatMessage = {
      id: `msg${Date.now()}`,
      conversationId: convId,
      senderId,
      senderName,
      text: '',
      messageType: 'audio',
      audioUri,
      audioDuration: duration,
      createdAt: new Date().toISOString(),
      read: false,
    };
    const updatedMsgs = [...chatMessages, newMsg];
    setChatMessages(updatedMsgs);
    await AsyncStorage.setItem(KEYS.chatMessages, JSON.stringify(updatedMsgs));
    const preview = `🎤 رسالة صوتية (${duration}ث)`;
    const updatedConvs = conversations.map(c =>
      c.id === convId ? { ...c, lastMessage: preview, lastMessageAt: newMsg.createdAt } : c
    );
    setConversations(updatedConvs);
    await AsyncStorage.setItem(KEYS.conversations, JSON.stringify(updatedConvs));
    const conv = conversations.find(c => c.id === convId);
    if (conv) {
      const otherUserId = conv.participants.find(p => p !== senderId);
      if (otherUserId) {
        addNotification(otherUserId, 'new_message', 'رسالة صوتية جديدة 🎤', `${senderName}: رسالة صوتية`, { conversationId: convId });
      }
    }
  }

  return (
    <AppContext.Provider value={{
      user, users, workers, requests, reviews, offers, conversations,
      chatMessages, portfolio, supportChats, isLoading,
      login, logout, signIn,
      addRequest, updateRequest, cancelRequest, addWorker, addReview,
      unlockLead, approveWorker, blockWorker, unblockWorker, activateSubscription,
      updateProfilePicture, updateWorkerProfile,
      submitIdVerification, approveWorkerIdVerification,
      completeRequest,
      sendOffer, acceptOffer, rejectOffer, getOffersForRequest, getMyWorkerOffers,
      sendMessage, getOrCreateConversation, getConversations, getMessages,
      getUnreadCount, markConversationRead,
      addPortfolioItem, removePortfolioItem, getWorkerPortfolio,
      getOrCreateSupportChat, addSupportMessage, escalateSupportChat,
      respondToSupportChat, getAllSupportChats, resolveSupportChat,
      returnSupportChatToAI, getWorkerAvatarUri, getDraft, setDraft,
      getWorkerByUserId, getMyRequests, getMatchingLeads, canRateWorker,
      notifications, addNotification, markNotificationRead, markAllNotificationsRead, getUnreadNotificationsCount,
      auditLog, addAuditEntry, suspendWorker, suspendUser, restoreUser, adminRemoveProfilePicture, adminRemovePortfolioItem,
      hireWorker, updateJobStage, shareCustomerLocation, stopLocationSharing, sendLocationMessage, toggleLaunchRequest, deleteRequest, adminHideChatImage, sendAudioMessage,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
