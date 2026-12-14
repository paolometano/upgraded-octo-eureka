import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ourlyRepository } from '../data/ourlyRepository';
import {
  type AnniversaryItem,
  type AuthUser,
  type ChatMessage,
  type CoupleActivity,
  type CoupleSpace,
  type SharedMemory,
  type SharedNote,
  type SharedPlan,
  type SpaceNotification,
  type ThemeMode,
  type UserProfile,
  isNotificationUnread,
} from '../models/ourlyModels';

const THEME_PREF_KEY = 'ourly_theme_mode';

interface OurlyContextValue {
  authUser: AuthUser | null;
  profile: UserProfile | null;
  space: CoupleSpace | null;
  messages: ChatMessage[];
  plans: SharedPlan[];
  notes: SharedNote[];
  memories: SharedMemory[];
  anniversaries: AnniversaryItem[];
  activities: CoupleActivity[];
  notifications: SpaceNotification[];
  unreadCount: number;
  themeMode: ThemeMode;
  resolvedDark: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  showSnackbar: (message: string) => void;
  snackbarMessage: string | null;
}

const OurlyContext = createContext<OurlyContextValue | null>(null);

export const OurlyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tick, setTick] = useState(0);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_PREF_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    return 'system';
  });
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );

  useEffect(() => {
    return ourlyRepository.subscribe(() => setTick((t) => t + 1));
  }, []);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedDark = themeMode === 'dark' || (themeMode === 'system' && systemDark);

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedDark]);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    localStorage.setItem(THEME_PREF_KEY, mode);
  }, []);

  const showSnackbar = useCallback((message: string) => {
    setSnackbarMessage(message);
  }, []);

  useEffect(() => {
    if (!snackbarMessage) return;
    const id = window.setTimeout(() => setSnackbarMessage(null), 2800);
    return () => window.clearTimeout(id);
  }, [snackbarMessage]);

  const snapshot = useMemo(() => {
    // Depend on tick so reactive updates recompute snapshot cleanly
    void tick;
    const authUser = ourlyRepository.getCurrentUser();
    const profile = authUser ? ourlyRepository.getUserProfile(authUser.uid) : null;
    const spaceId = profile?.activeSpaceId ?? '';
    const space = spaceId ? ourlyRepository.getSpace(spaceId) : null;
    const cols = space
      ? ourlyRepository.getCollections(space.id)
      : {
          messages: [],
          plans: [],
          notes: [],
          memories: [],
          anniversaries: [],
          activities: [],
          notifications: [],
        };
    const unreadCount = authUser
      ? cols.notifications.filter((n) => isNotificationUnread(n, authUser.uid)).length
      : 0;
    return {
      authUser,
      profile,
      space,
      ...cols,
      unreadCount,
    };
  }, [tick]);

  const value: OurlyContextValue = {
    ...snapshot,
    themeMode,
    resolvedDark,
    setThemeMode,
    showSnackbar,
    snackbarMessage,
  };

  return <OurlyContext.Provider value={value}>{children}</OurlyContext.Provider>;
};

export function useOurly(): OurlyContextValue {
  const ctx = useContext(OurlyContext);
  if (!ctx) throw new Error('useOurly must be used inside OurlyProvider');
  return ctx;
}
