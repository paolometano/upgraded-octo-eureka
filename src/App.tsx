import React, { useState } from 'react';
import {
  OurlyBrandMark,
  OurlyChatHeartIcon,
  OurlyMapCompassIcon,
  OurlySharedJournalIcon,
  OurlyUsHeartsIcon,
} from './components/OurlyIcons';
import { OurlyProvider, useOurly } from './context/OurlyContext';
import { OurlyAiProvider } from './context/OurlyAiContext';
import { AuthScreen } from './screens/AuthScreen';
import { SpaceOnboardingScreen } from './screens/SpaceOnboardingScreen';
import { LiveMapHomeScreen } from './screens/LiveMapHomeScreen';
import { UsDashboardScreen } from './screens/UsDashboardScreen';
import { ChatScreen } from './screens/ChatScreen';
import { SharedHubScreen } from './screens/SharedHubScreen';
import { AnniversariesScreen, SavedSpotsScreen } from './screens/AnniversariesAndSpotsScreens';
import { NotificationsScreen, SettingsScreen } from './screens/NotificationsAndSettingsScreens';
import { QuickSnapCameraScreen } from './screens/QuickSnapCameraScreen';
import { WatchTogetherScreen } from './screens/WatchTogetherScreen';
import { OurlyAiCompanionScreen } from './screens/AiCompanionScreen';

type MainTab = 'home' | 'us' | 'chat' | 'shared';
type SubRoute =
  | null
  | 'settings'
  | 'notifications'
  | 'anniversaries'
  | 'savedSpots'
  | 'quickSnap'
  | 'watchTogether'
  | 'aiCompanion';

const DESTINATIONS: Array<{
  id: MainTab;
  label: string;
  renderIcon: (active: boolean) => React.ReactNode;
}> = [
  { id: 'home', label: 'Home', renderIcon: (active) => <OurlyMapCompassIcon size={22} active={active} /> },
  { id: 'us', label: 'Us', renderIcon: (active) => <OurlyUsHeartsIcon size={22} active={active} /> },
  { id: 'chat', label: 'Chat', renderIcon: (active) => <OurlyChatHeartIcon size={22} active={active} /> },
  { id: 'shared', label: 'Shared', renderIcon: (active) => <OurlySharedJournalIcon size={22} active={active} /> },
];

const OurlyRootGate: React.FC = () => {
  const { authUser, profile, space, snackbarMessage } = useOurly();
  const [selectedTab, setSelectedTab] = useState<MainTab>('home');
  const [subRoute, setSubRoute] = useState<SubRoute>(null);

  const renderContent = () => {
    if (!authUser) {
      return <AuthScreen />;
    }
    if (!profile || !profile.activeSpaceId || !space) {
      return <SpaceOnboardingScreen />;
    }

    // Full-screen pushed sub-routes (mirroring Flutter Navigator.push)
    if (subRoute === 'settings') {
      return (
        <SettingsScreen space={space} myUid={authUser.uid} onBack={() => setSubRoute(null)} />
      );
    }
    if (subRoute === 'notifications') {
      return (
        <NotificationsScreen
          space={space}
          myUid={authUser.uid}
          onBack={() => setSubRoute(null)}
        />
      );
    }
    if (subRoute === 'anniversaries') {
      return <AnniversariesScreen space={space} onBack={() => setSubRoute(null)} />;
    }
    if (subRoute === 'savedSpots') {
      return (
        <SavedSpotsScreen space={space} myUid={authUser.uid} onBack={() => setSubRoute(null)} />
      );
    }
    if (subRoute === 'quickSnap') {
      return (
        <QuickSnapCameraScreen
          space={space}
          myUid={authUser.uid}
          onBack={() => setSubRoute(null)}
        />
      );
    }
    if (subRoute === 'watchTogether') {
      return (
        <WatchTogetherScreen
          space={space}
          myUid={authUser.uid}
          onBack={() => setSubRoute(null)}
        />
      );
    }
    if (subRoute === 'aiCompanion') {
      return (
        <OurlyAiCompanionScreen
          space={space}
          myUid={authUser.uid}
          onBack={() => setSubRoute(null)}
        />
      );
    }

    const activeScreen = (() => {
      switch (selectedTab) {
        case 'home':
          return (
            <LiveMapHomeScreen
              space={space}
              myUid={authUser.uid}
              onOpenSettings={() => setSubRoute('settings')}
              onOpenNotifications={() => setSubRoute('notifications')}
              onOpenAnniversaries={() => setSubRoute('anniversaries')}
              onOpenSavedSpots={() => setSubRoute('savedSpots')}
              onOpenQuickSnap={() => setSubRoute('quickSnap')}
            />
          );
        case 'us':
          return (
            <UsDashboardScreen
              space={space}
              myUid={authUser.uid}
              onOpenAnniversaries={() => setSubRoute('anniversaries')}
              onOpenWatchTogether={() => setSubRoute('watchTogether')}
              onOpenAiCompanion={() => setSubRoute('aiCompanion')}
              onOpenNotifications={() => setSubRoute('notifications')}
              onOpenSettings={() => setSubRoute('settings')}
            />
          );
        case 'chat':
          return (
            <ChatScreen
              space={space}
              myUid={authUser.uid}
              onOpenQuickSnap={() => setSubRoute('quickSnap')}
            />
          );
        case 'shared':
          return (
            <SharedHubScreen
              space={space}
              myUid={authUser.uid}
              onOpenQuickSnap={() => setSubRoute('quickSnap')}
            />
          );
      }
    })();

    return (
      <div className="h-screen w-screen flex flex-col md:flex-row overflow-hidden">
        {/* Desktop NavigationRail (>= 768px) */}
        <nav
          className="hidden md:flex flex-col items-center py-5 px-2 gap-3 shrink-0 w-[84px]"
          style={{
            backgroundColor: 'var(--surface)',
            borderRight: '1px solid var(--outline-variant)',
          }}
        >
          <div className="mb-2 rounded-[14px] shadow-sm">
            <OurlyBrandMark size={40} />
          </div>
          {DESTINATIONS.map((dest) => {
            const active = selectedTab === dest.id;
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => setSelectedTab(dest.id)}
                className="flex flex-col items-center gap-1 w-full py-1.5 cursor-pointer"
              >
                <span
                  className="w-14 h-8 rounded-full flex items-center justify-center transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--primary-container)' : 'transparent',
                    color: active ? 'var(--primary)' : 'var(--on-surface-variant)',
                  }}
                >
                  {dest.renderIcon(active)}
                </span>
                <span
                  className="text-[12px]"
                  style={{
                    fontWeight: active ? 700 : 500,
                    color: active ? 'var(--primary)' : 'var(--on-surface-variant)',
                  }}
                >
                  {dest.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Active Screen */}
        <main className="flex-1 min-w-0 min-h-0 overflow-hidden">{activeScreen}</main>

        {/* Mobile Bottom NavigationBar (< 768px) */}
        <nav
          className="md:hidden grid grid-cols-4 px-2 py-2 shrink-0"
          style={{
            backgroundColor: 'var(--surface)',
            borderTop: '1px solid var(--outline-variant)',
          }}
        >
          {DESTINATIONS.map((dest) => {
            const active = selectedTab === dest.id;
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => setSelectedTab(dest.id)}
                className="flex flex-col items-center justify-center gap-1 py-1 cursor-pointer"
              >
                <span
                  className="w-14 h-8 rounded-full flex items-center justify-center transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--primary-container)' : 'transparent',
                    color: active ? 'var(--primary)' : 'var(--on-surface-variant)',
                  }}
                >
                  {dest.renderIcon(active)}
                </span>
                <span
                  className="text-[12px]"
                  style={{
                    fontWeight: active ? 700 : 500,
                    color: active ? 'var(--primary)' : 'var(--on-surface-variant)',
                  }}
                >
                  {dest.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    );
  };

  return (
    <div className="h-screen w-screen overflow-hidden relative">
      {renderContent()}
      {snackbarMessage && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-[16px] shadow-lg text-[13px] font-medium max-w-[90vw] text-center"
          style={{
            backgroundColor: 'var(--on-surface)',
            color: 'var(--surface)',
          }}
        >
          {snackbarMessage}
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <OurlyProvider>
      <OurlyAiProvider>
        <OurlyRootGate />
      </OurlyAiProvider>
    </OurlyProvider>
  );
};

export default App;
