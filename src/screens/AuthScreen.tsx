import React, { useState } from 'react';
import { User } from 'lucide-react';
import { PRESET_GOOGLE_ACCOUNTS, ourlyRepository } from '../data/ourlyRepository';
import type { AuthUser } from '../models/ourlyModels';
import { BottomSheetModal, EditorialCard, ErrorBanner } from '../components/OurlyWidgets';
import {
  OurlyBrandMark,
  OurlyChatHeartIcon,
  OurlyPinSpotIcon,
  OurlySharedJournalIcon,
} from '../components/OurlyIcons';

export const AuthScreen: React.FC = () => {
  const [signingIn, setSigningIn] = useState(false);
  const [showAccountPicker, setShowAccountPicker] = useState(false);
  const [customName, setCustomName] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const completeSignIn = (account: AuthUser) => {
    setSigningIn(true);
    setErrorMessage(null);
    try {
      ourlyRepository.signInWithGoogle(account);
      setShowAccountPicker(false);
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : String(e));
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-6 py-5"
      style={{ backgroundColor: 'var(--bg-scaffold)' }}
    >
      <div className="w-full max-w-[460px] flex flex-col">
        <div className="relative mb-6">
          <div className="overflow-hidden rounded-[28px] aspect-[16/10] w-full">
            <img
              src="/assets/images/welcome_hero.jpg"
              alt="Ourly warm welcome"
              className="w-full h-full object-cover"
            />
          </div>
          <div
            className="absolute -bottom-5 left-1/2 -translate-x-1/2 p-1 rounded-[18px] shadow-md"
            style={{ backgroundColor: 'var(--bg-scaffold)' }}
          >
            <OurlyBrandMark size={44} />
          </div>
        </div>

        <h1 className="font-editorial text-[26px] font-bold text-center mt-2">
          Your quiet corner for two
        </h1>
        <p
          className="text-[14px] text-center mt-2 leading-relaxed"
          style={{ color: 'var(--on-surface-variant)' }}
        >
          Share daily notes, live chat, milestones, live distance, and memories together.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <FeatureTile
            icon={<OurlyChatHeartIcon size={22} active />}
            title="Private shared chat & nudges"
            subtitle="Replies, reactions, Quick Snap photos, and mood check-ins"
          />
          <FeatureTile
            icon={<OurlySharedJournalIcon size={22} active />}
            title="Plans, notes & keepsake memories"
            subtitle="Collect your dates, letters, and milestones in one place"
          />
          <FeatureTile
            icon={<OurlyPinSpotIcon size={22} />}
            title="Stay close across any distance"
            subtitle="Live GPS partner map, countdowns, AI Companion, and Watch Together"
          />
        </div>

        {errorMessage && (
          <div className="mt-4">
            <ErrorBanner message={errorMessage} />
          </div>
        )}

        <button
          type="button"
          disabled={signingIn}
          onClick={() => setShowAccountPicker(true)}
          className="mt-6 w-full h-[52px] rounded-[20px] font-semibold text-[15px] flex items-center justify-center cursor-pointer transition-opacity hover:opacity-95 disabled:opacity-60"
          style={{
            backgroundColor: 'var(--primary)',
            color: 'var(--on-primary)',
          }}
        >
          {signingIn ? 'Signing in...' : 'Continue with Google'}
        </button>

        <p
          className="mt-3 text-center text-[12px]"
          style={{ color: 'var(--on-surface-variant)' }}
        >
          Sign in with Google to create or join your private two-partner space.
        </p>
      </div>

      <BottomSheetModal
        open={showAccountPicker}
        onClose={() => setShowAccountPicker(false)}
        title="Choose an account"
      >
        <p
          className="text-[13px] mb-4"
          style={{ color: 'var(--on-surface-variant)' }}
        >
          Select a local demo account to continue into Ourly. You can open a second tab and pick the other partner to test invite codes and live sync.
        </p>
        <div className="flex flex-col gap-2.5">
          {PRESET_GOOGLE_ACCOUNTS.map((acct) => (
            <button
              key={acct.uid}
              type="button"
              onClick={() => completeSignIn(acct)}
              className="flex items-center gap-3.5 p-3.5 rounded-[18px] text-left cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--surface-container-low)',
                border: '1px solid var(--outline)',
              }}
            >
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center font-editorial font-bold text-[18px]"
                style={{
                  backgroundColor: 'var(--primary-container)',
                  color: 'var(--on-primary-container)',
                }}
              >
                {acct.displayName[0]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-semibold truncate">{acct.displayName}</div>
                <div className="text-[12px] truncate" style={{ color: 'var(--on-surface-variant)' }}>
                  {acct.email}
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--outline-variant)' }}>
          <label className="block text-[12px] font-semibold mb-2" style={{ color: 'var(--on-surface-variant)' }}>
            Or sign in with your own name
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <User
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--on-surface-variant)' }}
              />
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Your name"
                className="ourly-input pl-10"
              />
            </div>
            <button
              type="button"
              disabled={!customName.trim()}
              onClick={() => {
                const trimmed = customName.trim();
                const slug = trimmed.toLowerCase().replace(/[^a-z0-9]/g, '') || 'partner';
                completeSignIn({
                  uid: `google_${slug}`,
                  displayName: trimmed,
                  email: `${slug}@gmail.com`,
                });
              }}
              className="px-4 rounded-[18px] font-semibold text-[14px] cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: 'var(--primary)',
                color: 'var(--on-primary)',
              }}
            >
              Go
            </button>
          </div>
        </div>
      </BottomSheetModal>
    </div>
  );
};

const FeatureTile: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}> = ({ icon, title, subtitle }) => (
  <EditorialCard radius={20} className="!px-4 !py-3.5">
    <div className="flex items-center gap-3.5">
      <div
        className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center"
        style={{
          backgroundColor: 'var(--primary-container)',
          color: 'var(--primary)',
        }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[14px] font-semibold">{title}</div>
        <div className="text-[12px] mt-0.5 leading-snug" style={{ color: 'var(--on-surface-variant)' }}>
          {subtitle}
        </div>
      </div>
    </div>
  </EditorialCard>
);
