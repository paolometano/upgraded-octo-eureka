import {
  type ActivityCategory,
  type AnniversaryItem,
  type AnniversaryRecurrence,
  type AuthUser,
  type ChatMessage,
  type CoupleActivity,
  type CoupleSpace,
  type NoteTint,
  type NotificationType,
  type PlanCategory,
  type SharedMemory,
  type SharedNote,
  type SharedPlan,
  type SpaceNotification,
  type UserProfile,
  myNameInSpace,
  nextOccurrenceDays,
  parseIsoDate,
  todayIsoDate,
} from '../models/ourlyModels';

interface InviteCodeRecord {
  spaceId: string;
  creatorUid: string;
  status: 'open' | 'claimed';
  createdAt: number;
}

interface SpaceCollections {
  messages: ChatMessage[];
  plans: SharedPlan[];
  notes: SharedNote[];
  memories: SharedMemory[];
  anniversaries: AnniversaryItem[];
  activities: CoupleActivity[];
  notifications: SpaceNotification[];
}

export interface OurlyDatabase {
  users: Record<string, UserProfile>;
  spaces: Record<string, CoupleSpace>;
  inviteCodes: Record<string, InviteCodeRecord>;
  collections: Record<string, SpaceCollections>;
}

const DB_STORAGE_KEY = 'ourly_web_db_v1';
const AUTH_SESSION_KEY = 'ourly_web_auth_user_v1';
const CHANNEL_NAME = 'ourly_sync_channel';

export const PRESET_GOOGLE_ACCOUNTS: AuthUser[] = [
  {
    uid: 'google_partner_a',
    displayName: 'Maya',
    email: 'maya@gmail.com',
  },
  {
    uid: 'google_partner_b',
    displayName: 'Theo',
    email: 'theo@gmail.com',
  },
];

function emptyCollections(): SpaceCollections {
  return {
    messages: [],
    plans: [],
    notes: [],
    memories: [],
    anniversaries: [],
    activities: [],
    notifications: [],
  };
}

function defaultDb(): OurlyDatabase {
  return {
    users: {},
    spaces: {},
    inviteCodes: {},
    collections: {},
  };
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function trimMax(value: string | undefined, maxLen: number): string | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  return maxLenFn(trimmed, maxLen);
}

function maxLenFn(value: string, maxLen: number): string {
  return value.length <= maxLen ? value : value.slice(0, maxLen);
}

type Listener = () => void;

/**
 * LocalStorage-backed repository preserving Ourly's exact Firestore schema and
 * business logic, with real-time cross-tab synchronization via BroadcastChannel.
 */
class OurlyRepository {
  private listeners = new Set<Listener>();
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      if ('BroadcastChannel' in window) {
        this.channel = new BroadcastChannel(CHANNEL_NAME);
        this.channel.onmessage = () => this.notifyLocal();
      }
      window.addEventListener('storage', (e) => {
        if (e.key === DB_STORAGE_KEY || e.key === AUTH_SESSION_KEY) {
          this.notifyLocal();
        }
      });
    }
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyLocal() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  private emitChange() {
    this.notifyLocal();
    try {
      this.channel?.postMessage({ type: 'sync', ts: Date.now() });
    } catch {
      // Ignore BroadcastChannel errors
    }
  }

  loadDb(): OurlyDatabase {
    try {
      const raw = localStorage.getItem(DB_STORAGE_KEY);
      if (!raw) return defaultDb();
      const parsed = JSON.parse(raw) as Partial<OurlyDatabase>;
      return {
        users: parsed.users ?? {},
        spaces: parsed.spaces ?? {},
        inviteCodes: parsed.inviteCodes ?? {},
        collections: parsed.collections ?? {},
      };
    } catch {
      return defaultDb();
    }
  }

  private saveDb(db: OurlyDatabase) {
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch {
      throw new Error('Browser storage is full. Try removing older photos or memories.');
    }
    this.emitChange();
  }

  private ensureSpaceCols(db: OurlyDatabase, spaceId: string): SpaceCollections {
    if (!db.collections[spaceId]) {
      db.collections[spaceId] = emptyCollections();
    }
    return db.collections[spaceId];
  }

  // --- AUTHENTICATION (Mock Google Sign-In per rewrite spec) ---

  getCurrentUser(): AuthUser | null {
    try {
      const raw = sessionStorage.getItem(AUTH_SESSION_KEY) ?? localStorage.getItem(AUTH_SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }

  private requireUser(): AuthUser {
    const user = this.getCurrentUser();
    if (!user || !user.uid) {
      throw new Error('Please sign in with Google before continuing.');
    }
    return user;
  }

  signInWithGoogle(account: AuthUser): AuthUser {
    const serialized = JSON.stringify(account);
    // Keep tab-specific session in sessionStorage so two tabs can test two partners simultaneously,
    // while also saving to localStorage for single-tab persistence across browser restarts.
    sessionStorage.setItem(AUTH_SESSION_KEY, serialized);
    localStorage.setItem(AUTH_SESSION_KEY, serialized);
    this.ensureUserProfile(account);
    this.emitChange();
    return account;
  }

  signOut() {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem(AUTH_SESSION_KEY);
    this.emitChange();
  }

  // --- USER PROFILE ---

  getUserProfile(uid: string): UserProfile | null {
    const db = this.loadDb();
    return db.users[uid] ?? null;
  }

  ensureUserProfile(user?: AuthUser): UserProfile {
    const authUser = user ?? this.requireUser();
    const db = this.loadDb();
    if (db.users[authUser.uid]) {
      return db.users[authUser.uid];
    }
    const now = Date.now();
    const name = trimMax(authUser.displayName, 60) || 'Partner';
    const profile: UserProfile = {
      id: authUser.uid,
      userId: authUser.uid,
      displayName: name,
      photoBase64: '',
      activeSpaceId: '',
      notificationsEnabled: true,
      createdAt: now,
      updatedAt: now,
    };
    db.users[authUser.uid] = profile;
    this.saveDb(db);
    return profile;
  }

  updateUserProfile(params: {
    displayName?: string;
    photoBase64?: string;
    notificationsEnabled?: boolean;
    spaceId?: string;
  }) {
    const user = this.requireUser();
    const db = this.loadDb();
    const profile = db.users[user.uid] ?? this.ensureUserProfile(user);
    const now = Date.now();
    const cleanName = trimMax(params.displayName, 60);

    if (cleanName) {
      profile.displayName = cleanName;
    }
    if (params.photoBase64 !== undefined) {
      profile.photoBase64 = maxLenFn(params.photoBase64, 320000);
    }
    if (params.notificationsEnabled !== undefined) {
      profile.notificationsEnabled = params.notificationsEnabled;
    }
    profile.updatedAt = now;
    db.users[user.uid] = profile;

    if (params.spaceId && db.spaces[params.spaceId]) {
      const space = db.spaces[params.spaceId];
      if (cleanName) {
        space.memberNames = { ...space.memberNames, [user.uid]: cleanName };
      }
      if (params.photoBase64 !== undefined) {
        space.memberAvatars = {
          ...space.memberAvatars,
          [user.uid]: maxLenFn(params.photoBase64, 320000),
        };
      }
      space.updatedAt = now;
    }
    this.saveDb(db);
  }

  // --- COUPLE SPACE & INVITE CODES ---

  getSpace(spaceId: string): CoupleSpace | null {
    const db = this.loadDb();
    return db.spaces[spaceId] ?? null;
  }

  createCoupleSpace(params: {
    displayName: string;
    spaceName: string;
    relationshipStartDate: string;
  }): string {
    const user = this.requireUser();
    const db = this.loadDb();
    const now = Date.now();

    const finalDisplay = trimMax(params.displayName, 60) || user.displayName || 'Partner';
    const finalSpace = trimMax(params.spaceName, 80) || 'Our Space';
    const finalStart = trimMax(params.relationshipStartDate, 30) || todayIsoDate();

    let code = generateInviteCode();
    while (db.inviteCodes[code]) {
      code = generateInviteCode();
    }
    const spaceId = generateId('space');

    const space: CoupleSpace = {
      id: spaceId,
      creatorUid: user.uid,
      memberUids: [user.uid],
      inviteCode: code,
      spaceName: finalSpace,
      relationshipStartDate: finalStart,
      streakCount: 1,
      lastCheckInDate: todayIsoDate(),
      memberNames: { [user.uid]: finalDisplay },
      memberAvatars: db.users[user.uid]?.photoBase64
        ? { [user.uid]: db.users[user.uid].photoBase64 }
        : {},
      memberMoods: { [user.uid]: 'Warm' },
      memberLocations: {},
      createdAt: now,
      updatedAt: now,
    };

    db.spaces[spaceId] = space;
    db.inviteCodes[code] = {
      spaceId,
      creatorUid: user.uid,
      status: 'open',
      createdAt: now,
    };

    const existingUser = db.users[user.uid];
    db.users[user.uid] = {
      id: user.uid,
      userId: user.uid,
      displayName: finalDisplay,
      photoBase64: existingUser?.photoBase64 ?? '',
      activeSpaceId: spaceId,
      notificationsEnabled: existingUser?.notificationsEnabled ?? true,
      createdAt: existingUser?.createdAt ?? now,
      updatedAt: now,
    };

    const cols = this.ensureSpaceCols(db, spaceId);
    cols.anniversaries.push({
      id: generateId('ann'),
      memberUids: [user.uid],
      title: 'Monthsary',
      dateIso: finalStart,
      recurrence: 'monthly',
      note: 'Celebrating another month together',
      createdBy: user.uid,
      createdAt: now,
      updatedAt: now,
    });

    this.saveDb(db);
    return spaceId;
  }

  joinSpaceByInviteCode(params: { rawCode: string; displayName: string }): string {
    const user = this.requireUser();
    const code = params.rawCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      throw new Error('Please enter a valid 6-character invite code.');
    }
    const finalDisplay = trimMax(params.displayName, 60) || user.displayName || 'Partner';
    const db = this.loadDb();
    const invite = db.inviteCodes[code];
    if (!invite) {
      throw new Error(`No space found for code ${code}.`);
    }
    const space = db.spaces[invite.spaceId];
    if (!space) {
      throw new Error('Invite code is invalid.');
    }
    if (invite.status !== 'open' && !space.memberUids.includes(user.uid)) {
      throw new Error('This invite code has already been claimed.');
    }

    const now = Date.now();
    if (!space.memberUids.includes(user.uid)) {
      space.memberUids = [...space.memberUids, user.uid];
    }
    space.memberNames = { ...space.memberNames, [user.uid]: finalDisplay };
    if (db.users[user.uid]?.photoBase64) {
      space.memberAvatars = {
        ...space.memberAvatars,
        [user.uid]: db.users[user.uid].photoBase64,
      };
    }
    space.memberMoods = { ...space.memberMoods, [user.uid]: 'Connected' };
    space.updatedAt = now;
    invite.status = 'claimed';

    // Sync subcollection memberUids for both partners
    const cols = this.ensureSpaceCols(db, space.id);
    const syncMembers = <T extends { memberUids: string[] }>(items: T[]) => {
      for (const item of items) {
        item.memberUids = [...space.memberUids];
      }
    };
    syncMembers(cols.messages);
    syncMembers(cols.plans);
    syncMembers(cols.notes);
    syncMembers(cols.memories);
    syncMembers(cols.anniversaries);
    syncMembers(cols.activities);
    syncMembers(cols.notifications);

    const existingUser = db.users[user.uid];
    db.users[user.uid] = {
      id: user.uid,
      userId: user.uid,
      displayName: finalDisplay,
      photoBase64: existingUser?.photoBase64 ?? '',
      activeSpaceId: space.id,
      notificationsEnabled: existingUser?.notificationsEnabled ?? true,
      createdAt: existingUser?.createdAt ?? now,
      updatedAt: now,
    };

    this.saveDb(db);
    return space.id;
  }

  leaveSpace(spaceId: string) {
    const user = this.requireUser();
    const db = this.loadDb();
    const space = db.spaces[spaceId];
    const now = Date.now();

    if (space && space.memberUids.length === 2 && space.memberUids.includes(user.uid)) {
      space.memberUids = space.memberUids.filter((id) => id !== user.uid);
      space.updatedAt = now;
      if (db.inviteCodes[space.inviteCode]) {
        db.inviteCodes[space.inviteCode].status = 'open';
      }
    }
    if (db.users[user.uid]) {
      db.users[user.uid].activeSpaceId = '';
      db.users[user.uid].updatedAt = now;
    }
    this.saveDb(db);
  }

  updateSpaceSettings(params: {
    spaceId: string;
    spaceName: string;
    relationshipStartDate: string;
  }) {
    this.requireUser();
    const cleanName = trimMax(params.spaceName, 80) ?? '';
    const cleanDate = trimMax(params.relationshipStartDate, 30) ?? '';
    if (!cleanName) throw new Error('Space name cannot be empty.');
    if (cleanDate.length < 8) throw new Error('Please use YYYY-MM-DD format.');

    const db = this.loadDb();
    const space = db.spaces[params.spaceId];
    if (!space) return;
    space.spaceName = cleanName;
    space.relationshipStartDate = cleanDate;
    space.updatedAt = Date.now();
    this.saveDb(db);
  }

  updateMood(spaceId: string, mood: string) {
    const user = this.requireUser();
    const cleanMood = trimMax(mood, 40) ?? '';
    if (!cleanMood) throw new Error('Mood cannot be blank.');

    const db = this.loadDb();
    const space = db.spaces[spaceId];
    if (!space) return;
    const today = todayIsoDate();
    space.memberMoods = { ...space.memberMoods, [user.uid]: cleanMood };
    if (space.lastCheckInDate !== today) {
      space.streakCount += 1;
      space.lastCheckInDate = today;
    }
    space.updatedAt = Date.now();
    this.appendNotification(db, space, user.uid, 'mood', `${myNameInSpace(space, user.uid)} checked in`, `Feeling ${cleanMood} right now`);
    this.saveDb(db);
  }

  sendQuickNudge(spaceId: string, nudgeText: string) {
    const user = this.requireUser();
    const db = this.loadDb();
    const space = db.spaces[spaceId];
    if (!space) return;
    const today = todayIsoDate();
    if (space.lastCheckInDate !== today) {
      space.streakCount += 1;
      space.lastCheckInDate = today;
      space.updatedAt = Date.now();
    }
    this.appendNotification(
      db,
      space,
      user.uid,
      'nudge',
      `Warm nudge from ${myNameInSpace(space, user.uid)}`,
      maxLenFn(nudgeText, 200),
    );
    this.saveDb(db);
  }

  updateHomeLocation(params: {
    spaceId: string;
    targetUid: string;
    label: string;
    lat: number;
    lng: number;
  }) {
    this.requireUser();
    if (params.lat < -90 || params.lat > 90 || params.lng < -180 || params.lng > 180) {
      throw new Error('Invalid coordinates.');
    }
    const db = this.loadDb();
    const space = db.spaces[params.spaceId];
    if (!space) return;
    const cleanLabel = trimMax(params.label, 60) || 'Home';
    space.memberLocations = {
      ...space.memberLocations,
      [params.targetUid]: {
        label: cleanLabel,
        lat: params.lat,
        lng: params.lng,
      },
    };
    space.updatedAt = Date.now();
    this.saveDb(db);
  }

  updateWatchTogether(params: {
    spaceId: string;
    title: string;
    mediaNote: string;
    playing: boolean;
    elapsedSeconds: number;
    reaction: string;
  }) {
    const user = this.requireUser();
    const db = this.loadDb();
    const space = db.spaces[params.spaceId];
    if (!space) return;
    const cleanTitle = trimMax(params.title, 100) ?? '';
    space.watchTogether = {
      title: cleanTitle,
      mediaNote: trimMax(params.mediaNote, 200) ?? '',
      playing: params.playing,
      elapsedSeconds: Math.max(0, params.elapsedSeconds),
      updatedBy: myNameInSpace(space, user.uid),
      reaction: maxLenFn(params.reaction, 20),
    };
    space.updatedAt = Date.now();
    if (cleanTitle && params.playing) {
      this.appendNotification(
        db,
        space,
        user.uid,
        'watch',
        'Watch Together started',
        `${myNameInSpace(space, user.uid)} pressed play on "${cleanTitle}"`,
      );
    }
    this.saveDb(db);
  }

  // --- SUBCOLLECTION GETTERS ---

  getCollections(spaceId: string): SpaceCollections {
    const db = this.loadDb();
    const cols = db.collections[spaceId] ?? emptyCollections();
    return {
      messages: [...cols.messages].sort((a, b) => a.createdAt - b.createdAt),
      plans: [...cols.plans].sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return a.scheduledDate.localeCompare(b.scheduledDate);
      }),
      notes: [...cols.notes].sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      }),
      memories: [...cols.memories].sort((a, b) => b.createdAt - a.createdAt),
      anniversaries: [...cols.anniversaries].sort((a, b) => {
        const da = nextOccurrenceDays(a.dateIso, a.recurrence) ?? 99999;
        const dbVal = nextOccurrenceDays(b.dateIso, b.recurrence) ?? 99999;
        return da - dbVal;
      }),
      activities: [...cols.activities].sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return b.createdAt - a.createdAt;
      }),
      notifications: [...cols.notifications].sort((a, b) => b.createdAt - a.createdAt),
    };
  }

  // --- CHAT MESSAGES ---

  sendMessage(params: {
    spaceId: string;
    text: string;
    imageBase64?: string | null;
    replyTo?: ChatMessage | null;
  }) {
    const user = this.requireUser();
    const cleanText = trimMax(params.text, 2000) ?? '';
    const cleanImg = params.imageBase64 ? maxLenFn(params.imageBase64, 320000) : '';
    if (!cleanText && !cleanImg) {
      throw new Error('Message cannot be empty.');
    }
    const db = this.loadDb();
    const space = db.spaces[params.spaceId];
    if (!space) return;
    const cols = this.ensureSpaceCols(db, space.id);
    const now = Date.now();

    const msg: ChatMessage = {
      id: generateId('msg'),
      memberUids: [...space.memberUids],
      senderUid: user.uid,
      senderName: myNameInSpace(space, user.uid),
      text: cleanText,
      imageBase64: cleanImg,
      replyToId: params.replyTo?.id ?? '',
      replyToPreview: params.replyTo
        ? maxLenFn(params.replyTo.text || 'Photo attachment', 180)
        : '',
      replyToSender: params.replyTo ? maxLenFn(params.replyTo.senderName, 60) : '',
      reactions: {},
      createdAt: now,
      updatedAt: now,
    };
    cols.messages.push(msg);
    this.saveDb(db);
  }

  toggleMessageReaction(spaceId: string, messageId: string, emoji: string) {
    const user = this.requireUser();
    const db = this.loadDb();
    const cols = this.ensureSpaceCols(db, spaceId);
    const msg = cols.messages.find((m) => m.id === messageId);
    if (!msg) return;
    const next = { ...msg.reactions };
    if (next[user.uid] === emoji) {
      delete next[user.uid];
    } else {
      next[user.uid] = emoji;
    }
    msg.reactions = next;
    msg.updatedAt = Date.now();
    this.saveDb(db);
  }

  deleteMessage(spaceId: string, messageId: string) {
    this.requireUser();
    const db = this.loadDb();
    const cols = this.ensureSpaceCols(db, spaceId);
    cols.messages = cols.messages.filter((m) => m.id !== messageId);
    this.saveDb(db);
  }

  // --- SHARED PLANS ---

  addPlan(params: {
    spaceId: string;
    title: string;
    description?: string;
    scheduledDate?: string;
    scheduledTime?: string;
    location?: string;
    category?: PlanCategory;
  }) {
    const user = this.requireUser();
    const cleanTitle = trimMax(params.title, 120) ?? '';
    if (!cleanTitle) throw new Error('Please enter a plan title.');
    const valid: PlanCategory[] = ['date', 'trip', 'errand', 'milestone'];
    const safeCategory: PlanCategory =
      params.category && valid.includes(params.category) ? params.category : 'date';

    const db = this.loadDb();
    const space = db.spaces[params.spaceId];
    if (!space) return;
    const cols = this.ensureSpaceCols(db, space.id);
    const now = Date.now();

    cols.plans.push({
      id: generateId('plan'),
      memberUids: [...space.memberUids],
      title: cleanTitle,
      description: trimMax(params.description, 600) ?? '',
      scheduledDate: trimMax(params.scheduledDate, 40) || todayIsoDate(),
      scheduledTime: trimMax(params.scheduledTime, 30) ?? '',
      location: trimMax(params.location, 120) ?? '',
      category: safeCategory,
      completed: false,
      createdBy: user.uid,
      createdAt: now,
      updatedAt: now,
    });
    this.appendNotification(
      db,
      space,
      user.uid,
      'plan',
      'New plan added',
      `${myNameInSpace(space, user.uid)} added "${cleanTitle}"`,
    );
    this.saveDb(db);
  }

  togglePlanCompleted(spaceId: string, planId: string) {
    this.requireUser();
    const db = this.loadDb();
    const cols = this.ensureSpaceCols(db, spaceId);
    const plan = cols.plans.find((p) => p.id === planId);
    if (!plan) return;
    plan.completed = !plan.completed;
    plan.updatedAt = Date.now();
    this.saveDb(db);
  }

  deletePlan(spaceId: string, planId: string) {
    this.requireUser();
    const db = this.loadDb();
    const cols = this.ensureSpaceCols(db, spaceId);
    cols.plans = cols.plans.filter((p) => p.id !== planId);
    this.saveDb(db);
  }

  // --- SHARED NOTES ---

  saveNote(params: {
    spaceId: string;
    existingId?: string;
    title: string;
    content: string;
    tint?: NoteTint;
    pinned?: boolean;
  }) {
    const user = this.requireUser();
    const cleanTitle = trimMax(params.title, 120) ?? '';
    const cleanContent = trimMax(params.content, 4000) ?? '';
    if (!cleanTitle && !cleanContent) {
      throw new Error('Please write a note title or message.');
    }
    const valid: NoteTint[] = ['blush', 'sand', 'sage', 'cream'];
    const safeTint: NoteTint = params.tint && valid.includes(params.tint) ? params.tint : 'blush';

    const db = this.loadDb();
    const space = db.spaces[params.spaceId];
    if (!space) return;
    const cols = this.ensureSpaceCols(db, space.id);
    const now = Date.now();

    if (params.existingId) {
      const existing = cols.notes.find((n) => n.id === params.existingId);
      if (existing) {
        existing.title = cleanTitle;
        existing.content = cleanContent;
        existing.tint = safeTint;
        existing.pinned = Boolean(params.pinned);
        existing.updatedAt = now;
      }
    } else {
      cols.notes.push({
        id: generateId('note'),
        memberUids: [...space.memberUids],
        title: cleanTitle || 'Little note',
        content: cleanContent,
        tint: safeTint,
        pinned: Boolean(params.pinned),
        authorUid: user.uid,
        authorName: myNameInSpace(space, user.uid),
        createdAt: now,
        updatedAt: now,
      });
      this.appendNotification(
        db,
        space,
        user.uid,
        'note',
        `New note from ${myNameInSpace(space, user.uid)}`,
        cleanTitle || maxLenFn(cleanContent, 120),
      );
    }
    this.saveDb(db);
  }

  toggleNotePinned(spaceId: string, noteId: string) {
    this.requireUser();
    const db = this.loadDb();
    const cols = this.ensureSpaceCols(db, spaceId);
    const note = cols.notes.find((n) => n.id === noteId);
    if (!note) return;
    note.pinned = !note.pinned;
    note.updatedAt = Date.now();
    this.saveDb(db);
  }

  deleteNote(spaceId: string, noteId: string) {
    this.requireUser();
    const db = this.loadDb();
    const cols = this.ensureSpaceCols(db, spaceId);
    cols.notes = cols.notes.filter((n) => n.id !== noteId);
    this.saveDb(db);
  }

  // --- SHARED MEMORIES ---

  addMemory(params: {
    spaceId: string;
    title: string;
    story?: string;
    dateLabel?: string;
    location?: string;
    imageBase64?: string | null;
  }) {
    const user = this.requireUser();
    const cleanTitle = trimMax(params.title, 120) ?? '';
    if (!cleanTitle) throw new Error('Please give this memory a title.');

    const db = this.loadDb();
    const space = db.spaces[params.spaceId];
    if (!space) return;
    const cols = this.ensureSpaceCols(db, space.id);
    const now = Date.now();

    cols.memories.push({
      id: generateId('mem'),
      memberUids: [...space.memberUids],
      title: cleanTitle,
      story: trimMax(params.story, 2000) ?? '',
      dateLabel: trimMax(params.dateLabel, 40) || todayIsoDate(),
      location: trimMax(params.location, 120) ?? '',
      imageBase64: params.imageBase64 ? maxLenFn(params.imageBase64, 320000) : '',
      favorite: false,
      authorUid: user.uid,
      authorName: myNameInSpace(space, user.uid),
      createdAt: now,
      updatedAt: now,
    });
    this.appendNotification(
      db,
      space,
      user.uid,
      'memory',
      'New memory captured',
      `${myNameInSpace(space, user.uid)} saved "${cleanTitle}"`,
    );
    this.saveDb(db);
  }

  toggleMemoryFavorite(spaceId: string, memoryId: string) {
    this.requireUser();
    const db = this.loadDb();
    const cols = this.ensureSpaceCols(db, spaceId);
    const mem = cols.memories.find((m) => m.id === memoryId);
    if (!mem) return;
    mem.favorite = !mem.favorite;
    mem.updatedAt = Date.now();
    this.saveDb(db);
  }

  deleteMemory(spaceId: string, memoryId: string) {
    this.requireUser();
    const db = this.loadDb();
    const cols = this.ensureSpaceCols(db, spaceId);
    cols.memories = cols.memories.filter((m) => m.id !== memoryId);
    this.saveDb(db);
  }

  // --- ANNIVERSARIES / MILESTONES ---

  addAnniversary(params: {
    spaceId: string;
    title: string;
    dateIso: string;
    recurrence?: AnniversaryRecurrence;
    note?: string;
  }) {
    const user = this.requireUser();
    const cleanTitle = trimMax(params.title, 100) ?? '';
    const cleanDate = trimMax(params.dateIso, 30) ?? '';
    if (!cleanTitle) throw new Error('Please enter a milestone title.');
    if (!parseIsoDate(cleanDate)) throw new Error('Please use YYYY-MM-DD format.');
    const valid: AnniversaryRecurrence[] = ['yearly', 'monthly', 'once'];
    const safeRec: AnniversaryRecurrence =
      params.recurrence && valid.includes(params.recurrence) ? params.recurrence : 'yearly';

    const db = this.loadDb();
    const space = db.spaces[params.spaceId];
    if (!space) return;
    const cols = this.ensureSpaceCols(db, space.id);
    const now = Date.now();

    cols.anniversaries.push({
      id: generateId('ann'),
      memberUids: [...space.memberUids],
      title: cleanTitle,
      dateIso: cleanDate,
      recurrence: safeRec,
      note: trimMax(params.note, 300) ?? '',
      createdBy: user.uid,
      createdAt: now,
      updatedAt: now,
    });
    this.appendNotification(
      db,
      space,
      user.uid,
      'milestone',
      'Milestone added',
      `${myNameInSpace(space, user.uid)} added "${cleanTitle}"`,
    );
    this.saveDb(db);
  }

  deleteAnniversary(spaceId: string, id: string) {
    this.requireUser();
    const db = this.loadDb();
    const cols = this.ensureSpaceCols(db, spaceId);
    cols.anniversaries = cols.anniversaries.filter((a) => a.id !== id);
    this.saveDb(db);
  }

  // --- COUPLE ACTIVITIES ---

  addActivity(params: { spaceId: string; title: string; category?: ActivityCategory }) {
    const user = this.requireUser();
    const cleanTitle = trimMax(params.title, 120) ?? '';
    if (!cleanTitle) throw new Error('Please enter an activity.');
    const valid: ActivityCategory[] = ['watch', 'cozy', 'outdoors', 'food', 'play'];
    const safeCat: ActivityCategory =
      params.category && valid.includes(params.category) ? params.category : 'watch';

    const db = this.loadDb();
    const space = db.spaces[params.spaceId];
    if (!space) return;
    const cols = this.ensureSpaceCols(db, space.id);
    const now = Date.now();

    cols.activities.push({
      id: generateId('act'),
      memberUids: [...space.memberUids],
      title: cleanTitle,
      category: safeCat,
      completed: false,
      suggestedBy: myNameInSpace(space, user.uid),
      createdBy: user.uid,
      createdAt: now,
      updatedAt: now,
    });
    this.saveDb(db);
  }

  toggleActivityCompleted(spaceId: string, activityId: string) {
    this.requireUser();
    const db = this.loadDb();
    const cols = this.ensureSpaceCols(db, spaceId);
    const act = cols.activities.find((a) => a.id === activityId);
    if (!act) return;
    act.completed = !act.completed;
    act.updatedAt = Date.now();
    this.saveDb(db);
  }

  deleteActivity(spaceId: string, activityId: string) {
    this.requireUser();
    const db = this.loadDb();
    const cols = this.ensureSpaceCols(db, spaceId);
    cols.activities = cols.activities.filter((a) => a.id !== activityId);
    this.saveDb(db);
  }

  // --- NOTIFICATIONS ---

  private appendNotification(
    db: OurlyDatabase,
    space: CoupleSpace,
    actorUid: string,
    type: NotificationType,
    title: string,
    body: string,
  ) {
    const cols = this.ensureSpaceCols(db, space.id);
    cols.notifications.push({
      id: generateId('notif'),
      memberUids: [...space.memberUids],
      type,
      title: maxLenFn(title.trim(), 120),
      body: maxLenFn(body.trim(), 240),
      actorUid,
      actorName: myNameInSpace(space, actorUid),
      readByUids: [actorUid],
      createdAt: Date.now(),
    });
  }

  markAllNotificationsRead(spaceId: string) {
    const user = this.requireUser();
    const db = this.loadDb();
    const cols = this.ensureSpaceCols(db, spaceId);
    let changed = false;
    for (const n of cols.notifications) {
      if (!n.readByUids.includes(user.uid)) {
        n.readByUids = [...n.readByUids, user.uid];
        changed = true;
      }
    }
    if (changed) this.saveDb(db);
  }
}

export const ourlyRepository = new OurlyRepository();
