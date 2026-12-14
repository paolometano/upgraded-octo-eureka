import React, { useState } from 'react';
import { Home, LogOut, User } from 'lucide-react';
import { ourlyRepository } from '../data/ourlyRepository';
import { useOurly } from '../context/OurlyContext';
import { todayIsoDate } from '../models/ourlyModels';
import { EditorialCard, ErrorBanner, SegmentedSwitch } from '../components/OurlyWidgets';
import {
  OurlyBrandMark,
  OurlyKeyIcon,
  OurlyPlanCalendarIcon,
  OurlyUsHeartsIcon,
} from '../components/OurlyIcons';

export const SpaceOnboardingScreen: React.FC = () => {
  const { authUser, profile } = useOurly();
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [displayName, setDisplayName] = useState(
    profile?.displayName || authUser?.displayName || '',
  );
  const [spaceName, setSpaceName] = useState('Our Space');
  const [startDate, setStartDate] = useState(todayIsoDate());
  const [inviteCode, setInviteCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (mode === 'create') {
        ourlyRepository.createCoupleSpace({
          displayName,
          spaceName,
          relationshipStartDate: startDate,
        });
      } else {
        ourlyRepository.joinSpaceByInviteCode({
          rawCode: inviteCode,
          displayName,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-scaffold)' }}>
      <header className="h-14 px-4 flex items-center justify-between max-w-3xl w-full mx-auto">
        <div className="flex items-center gap-2.5">
          <OurlyBrandMark size={30} />
          <span className="font-editorial text-[22px] font-semibold">Ourly</span>
        </div>
        <button
          type="button"
          onClick={() => ourlyRepository.signOut()}
          className="inline-flex items-center gap-1.5 text-[14px] font-semibold px-3 py-2 rounded-xl cursor-pointer hover:opacity-80"
          style={{ color: 'var(--primary)' }}
        >
          <LogOut size={17} />
          <span>Sign out</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-[480px]">
          <h1 className="font-editorial text-[26px] font-bold">Begin your shared space</h1>
          <p className="text-[14px] mt-2 leading-relaxed" style={{ color: 'var(--on-surface-variant)' }}>
            Create a fresh corner for two and invite your partner, or join with their 6-character code.
          </p>

          <div className="mt-5">
            <SegmentedSwitch
              value={mode}
              onChange={(next) => {
                setMode(next);
                setError(null);
              }}
              options={[
                { value: 'create', label: 'Create Space', icon: <OurlyUsHeartsIcon size={17} active={mode === 'create'} /> },
                { value: 'join', label: 'Join with Code', icon: <OurlyKeyIcon size={17} /> },
              ]}
            />
          </div>

          <form onSubmit={handleSubmit} className="mt-5">
            <EditorialCard>
              <div className="flex flex-col gap-4">
                <div>
                  <label className="block text-[12px] font-semibold mb-1.5" style={{ color: 'var(--on-surface-variant)' }}>
                    Your display name
                  </label>
                  <div className="relative">
                    <User
                      size={17}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2"
                      style={{ color: 'var(--on-surface-variant)' }}
                    />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your name"
                      className="ourly-input pl-10"
                    />
                  </div>
                </div>

                {mode === 'create' ? (
                  <>
                    <div>
                      <label className="block text-[12px] font-semibold mb-1.5" style={{ color: 'var(--on-surface-variant)' }}>
                        Space name
                      </label>
                      <div className="relative">
                        <Home
                          size={17}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2"
                          style={{ color: 'var(--on-surface-variant)' }}
                        />
                        <input
                          type="text"
                          value={spaceName}
                          onChange={(e) => setSpaceName(e.target.value)}
                          placeholder="e.g. Maya & Theo"
                          className="ourly-input pl-10"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[12px] font-semibold mb-1.5" style={{ color: 'var(--on-surface-variant)' }}>
                        Together since (YYYY-MM-DD)
                      </label>
                      <div className="relative">
                        <OurlyPlanCalendarIcon
                          size={17}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          style={{ color: 'var(--on-surface-variant)' }}
                        />
                        <input
                          type="date"
                          max={todayIsoDate()}
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="ourly-input pl-10"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="block text-[12px] font-semibold mb-1.5" style={{ color: 'var(--on-surface-variant)' }}>
                      6-character invite code
                    </label>
                    <div className="relative">
                      <OurlyKeyIcon
                        size={17}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2"
                        style={{ color: 'var(--on-surface-variant)' }}
                      />
                      <input
                        type="text"
                        maxLength={6}
                        value={inviteCode}
                        onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                        placeholder="ABC123"
                        className="ourly-input pl-10 uppercase tracking-widest"
                      />
                    </div>
                  </div>
                )}

                {error && <ErrorBanner message={error} />}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-[52px] mt-1 rounded-[20px] font-semibold text-[15px] cursor-pointer transition-opacity hover:opacity-95 disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--primary)',
                    color: 'var(--on-primary)',
                  }}
                >
                  {submitting
                    ? 'Please wait...'
                    : mode === 'create'
                      ? 'Create Private Space'
                      : 'Join Partner Space'}
                </button>
              </div>
            </EditorialCard>
          </form>
        </div>
      </main>
    </div>
  );
};
