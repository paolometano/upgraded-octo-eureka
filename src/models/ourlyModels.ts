export interface AuthUser {
  uid: string;
  displayName: string;
  email: string;
}

export interface UserProfile {
  id: string;
  userId: string;
  displayName: string;
  photoBase64: string;
  activeSpaceId: string;
  notificationsEnabled: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface PartnerLocation {
  label: string;
  lat: number;
  lng: number;
}

export interface WatchTogetherState {
  title: string;
  mediaNote: string;
  playing: boolean;
  elapsedSeconds: number;
  updatedBy: string;
  reaction: string;
}

export interface CoupleSpace {
  id: string;
  creatorUid: string;
  memberUids: string[];
  inviteCode: string;
  spaceName: string;
  relationshipStartDate: string;
  streakCount: number;
  lastCheckInDate: string;
  memberNames: Record<string, string>;
  memberAvatars: Record<string, string>;
  memberMoods: Record<string, string>;
  memberLocations: Record<string, PartnerLocation>;
  watchTogether?: WatchTogetherState;
  createdAt: number;
  updatedAt: number;
}

export interface ChatMessage {
  id: string;
  memberUids: string[];
  senderUid: string;
  senderName: string;
  text: string;
  imageBase64: string;
  replyToId: string;
  replyToPreview: string;
  replyToSender: string;
  reactions: Record<string, string>;
  createdAt: number;
  updatedAt: number;
}

export type PlanCategory = 'date' | 'trip' | 'errand' | 'milestone';

export interface SharedPlan {
  id: string;
  memberUids: string[];
  title: string;
  description: string;
  scheduledDate: string;
  scheduledTime: string;
  location: string;
  category: PlanCategory;
  completed: boolean;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export type NoteTint = 'blush' | 'sand' | 'sage' | 'cream';

export interface SharedNote {
  id: string;
  memberUids: string[];
  title: string;
  content: string;
  tint: NoteTint;
  pinned: boolean;
  authorUid: string;
  authorName: string;
  createdAt: number;
  updatedAt: number;
}

export interface SharedMemory {
  id: string;
  memberUids: string[];
  title: string;
  story: string;
  dateLabel: string;
  location: string;
  imageBase64: string;
  favorite: boolean;
  authorUid: string;
  authorName: string;
  createdAt: number;
  updatedAt: number;
}

export type AnniversaryRecurrence = 'yearly' | 'monthly' | 'once';

export interface AnniversaryItem {
  id: string;
  memberUids: string[];
  title: string;
  dateIso: string;
  recurrence: AnniversaryRecurrence;
  note: string;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export type ActivityCategory = 'watch' | 'cozy' | 'outdoors' | 'food' | 'play';

export interface CoupleActivity {
  id: string;
  memberUids: string[];
  title: string;
  category: ActivityCategory;
  completed: boolean;
  suggestedBy: string;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export type NotificationType =
  | 'nudge'
  | 'mood'
  | 'plan'
  | 'memory'
  | 'watch'
  | 'note'
  | 'milestone';

export interface SpaceNotification {
  id: string;
  memberUids: string[];
  type: NotificationType;
  title: string;
  body: string;
  actorUid: string;
  actorName: string;
  readByUids: string[];
  createdAt: number;
}

export interface AiDateIdea {
  title: string;
  description: string;
  category: string;
  suggestedTime: string;
  locationHint: string;
}

export interface AiCompanionMessage {
  id: string;
  isUser: boolean;
  text: string;
}

export type ThemeMode = 'system' | 'light' | 'dark';

// --- SPACE HELPERS ---

export function partnerUidFor(space: CoupleSpace, myUid: string): string | null {
  for (const uid of space.memberUids) {
    if (uid !== myUid) return uid;
  }
  return null;
}

export function myNameInSpace(space: CoupleSpace, myUid: string): string {
  const name = space.memberNames[myUid]?.trim();
  return name && name.length > 0 ? name : 'You';
}

export function partnerNameInSpace(space: CoupleSpace, myUid: string): string {
  const pUid = partnerUidFor(space, myUid);
  if (!pUid) return 'Your Partner';
  const name = space.memberNames[pUid]?.trim();
  return name && name.length > 0 ? name : 'Your Partner';
}

export function myAvatarInSpace(space: CoupleSpace, myUid: string): string {
  return space.memberAvatars[myUid] ?? '';
}

export function partnerAvatarInSpace(space: CoupleSpace, myUid: string): string {
  const pUid = partnerUidFor(space, myUid);
  if (!pUid) return '';
  return space.memberAvatars[pUid] ?? '';
}

export function locationForUid(
  space: CoupleSpace,
  uid: string | null | undefined,
): PartnerLocation | null {
  if (!uid) return null;
  const loc = space.memberLocations[uid];
  if (!loc || typeof loc.lat !== 'number' || typeof loc.lng !== 'number') {
    return null;
  }
  return loc;
}

export function getWatchState(space: CoupleSpace): WatchTogetherState {
  const w = space.watchTogether;
  if (!w) {
    return {
      title: '',
      mediaNote: '',
      playing: false,
      elapsedSeconds: 0,
      updatedBy: '',
      reaction: '',
    };
  }
  return {
    title: w.title ?? '',
    mediaNote: w.mediaNote ?? '',
    playing: Boolean(w.playing),
    elapsedSeconds: typeof w.elapsedSeconds === 'number' ? w.elapsedSeconds : 0,
    updatedBy: w.updatedBy ?? '',
    reaction: w.reaction ?? '',
  };
}

export function isNotificationUnread(
  notification: SpaceNotification,
  uid: string,
): boolean {
  return notification.actorUid !== uid && !notification.readByUids.includes(uid);
}

// --- DATE, MILESTONE & DISTANCE UTILITIES ---

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear().toString().padStart(4, '0');
  const m = (now.getMonth() + 1).toString().padStart(2, '0');
  const d = now.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function greetingForTimeOfDay(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export interface DaysTogetherSummary {
  totalDays: number;
  subtitle: string;
}

export function parseIsoDate(iso: string): Date | null {
  const trimmed = iso.trim();
  if (!trimmed) return null;
  const parts = trimmed.split('-');
  if (parts.length !== 3) return null;
  const year = Number.parseInt(parts[0], 10);
  const month = Number.parseInt(parts[1], 10);
  const day = Number.parseInt(parts[2], 10);
  if (
    Number.isNaN(year) ||
    Number.isNaN(month) ||
    Number.isNaN(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  return new Date(year, month - 1, day);
}

function startOfDay(dt: Date): Date {
  return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

function daysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

function formatIso(dt: Date): string {
  const y = dt.getFullYear().toString().padStart(4, '0');
  const m = (dt.getMonth() + 1).toString().padStart(2, '0');
  const d = dt.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function diffInDays(later: Date, earlier: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((startOfDay(later).getTime() - startOfDay(earlier).getTime()) / msPerDay);
}

export function computeDaysTogether(startDateIso: string): DaysTogetherSummary {
  const parsed = parseIsoDate(startDateIso);
  if (!parsed) {
    return { totalDays: 0, subtitle: 'Set your date' };
  }
  const today = startOfDay(new Date());
  const start = startOfDay(parsed);
  const totalDays = Math.max(0, diffInDays(today, start));
  const years = Math.floor(totalDays / 365);
  const months = Math.floor((totalDays % 365) / 30);

  let subtitle: string;
  if (years > 0 && months > 0) {
    subtitle = `${years}y ${months}m together`;
  } else if (years > 0) {
    subtitle = `${years} ${years === 1 ? 'year' : 'years'} together`;
  } else if (months > 0) {
    subtitle = `${months} ${months === 1 ? 'month' : 'months'} together`;
  } else if (totalDays === 0) {
    subtitle = 'Started today';
  } else {
    subtitle = `${totalDays} ${totalDays === 1 ? 'day' : 'days'} in`;
  }
  return { totalDays, subtitle };
}

export interface UpcomingMilestone {
  title: string;
  nextDateIso: string;
  daysAway: number;
}

function nextOccurrence(origin: Date, recurrence: string, today: Date): Date | null {
  const target = startOfDay(origin);
  if (recurrence === 'monthly') {
    const day = origin.getDate();
    let candidate = new Date(
      today.getFullYear(),
      today.getMonth(),
      Math.min(day, daysInMonth(today.getFullYear(), today.getMonth())),
    );
    if (candidate.getTime() < today.getTime()) {
      const nextMonth = today.getMonth() === 11 ? 0 : today.getMonth() + 1;
      const nextYear = today.getMonth() === 11 ? today.getFullYear() + 1 : today.getFullYear();
      candidate = new Date(
        nextYear,
        nextMonth,
        Math.min(day, daysInMonth(nextYear, nextMonth)),
      );
    }
    return candidate;
  }
  if (recurrence === 'yearly') {
    let candidate = new Date(
      today.getFullYear(),
      origin.getMonth(),
      Math.min(origin.getDate(), daysInMonth(today.getFullYear(), origin.getMonth())),
    );
    if (candidate.getTime() < today.getTime()) {
      const nextYear = today.getFullYear() + 1;
      candidate = new Date(
        nextYear,
        origin.getMonth(),
        Math.min(origin.getDate(), daysInMonth(nextYear, origin.getMonth())),
      );
    }
    return candidate;
  }
  return target.getTime() >= today.getTime() ? target : null;
}

export function computeNextMilestone(
  startDateIso: string,
  anniversaries: AnniversaryItem[],
): UpcomingMilestone {
  const candidates: UpcomingMilestone[] = [];
  const today = startOfDay(new Date());

  const startParsed = parseIsoDate(startDateIso);
  if (startParsed) {
    const nextMonthly = nextOccurrence(startParsed, 'monthly', today);
    if (nextMonthly) {
      candidates.push({
        title: 'Monthsary',
        nextDateIso: formatIso(nextMonthly),
        daysAway: Math.max(0, diffInDays(nextMonthly, today)),
      });
    }
    const nextYearly = nextOccurrence(startParsed, 'yearly', today);
    if (nextYearly) {
      candidates.push({
        title: 'Anniversary',
        nextDateIso: formatIso(nextYearly),
        daysAway: Math.max(0, diffInDays(nextYearly, today)),
      });
    }
  }

  for (const item of anniversaries) {
    const parsed = parseIsoDate(item.dateIso);
    if (!parsed) continue;
    const next = nextOccurrence(parsed, item.recurrence, today);
    if (!next) continue;
    candidates.push({
      title: item.title,
      nextDateIso: formatIso(next),
      daysAway: Math.max(0, diffInDays(next, today)),
    });
  }

  if (candidates.length === 0) {
    return {
      title: 'Add Milestone',
      nextDateIso: todayIsoDate(),
      daysAway: 0,
    };
  }
  candidates.sort((a, b) => a.daysAway - b.daysAway);
  return candidates[0];
}

export function nextOccurrenceDays(dateIso: string, recurrence: string): number | null {
  const parsed = parseIsoDate(dateIso);
  if (!parsed) return null;
  const today = startOfDay(new Date());
  const next = nextOccurrence(parsed, recurrence, today);
  if (!next) return null;
  return Math.max(0, diffInDays(next, today));
}

export function haversineKm(a: PartnerLocation, b: PartnerLocation): number {
  const earthRadiusKm = 6371.0;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.pow(Math.sin(dLat / 2), 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.pow(Math.sin(dLng / 2), 2);
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}

export function formatShortTime(ts?: number): string {
  if (!ts) return 'Just now';
  return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatShortDate(ts?: number): string {
  if (!ts) return 'Today';
  return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function formatElapsedClock(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
