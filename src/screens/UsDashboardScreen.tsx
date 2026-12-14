import React from 'react';
import { ChevronRight, Copy, Share2 } from 'lucide-react';
import {
  OurlyBellIcon,
  OurlyFlameIcon,
  OurlyHeartIcon,
  OurlyMilestoneCakeIcon,
  OurlySparklesIcon,
  OurlyWatchFilmIcon,
} from '../components/OurlyIcons';
import { ourlyRepository } from '../data/ourlyRepository';
import { useOurly } from '../context/OurlyContext';
import {
  type CoupleSpace,
  computeDaysTogether,
  computeNextMilestone,
  getWatchState,
  greetingForTimeOfDay,
  myAvatarInSpace,
  myNameInSpace,
  partnerAvatarInSpace,
  partnerNameInSpace,
  partnerUidFor,
} from '../models/ourlyModels';
import {
  EditorialCard,
  OverlappingCoupleAvatars,
  PartnerAvatar,
} from '../components/OurlyWidgets';

interface UsDashboardScreenProps {
  space: CoupleSpace;
  myUid: string;
  onOpenAnniversaries: () => void;
  onOpenWatchTogether: () => void;
  onOpenAiCompanion: () => void;
  onOpenNotifications: () => void;
  onOpenSettings: () => void;
}

const MOODS: Array<[string, string]> = [
  ['Warm', '☕'],
  ['Missing you', '💌'],
  ['Cozy', '🧸'],
  ['Playful', '✨'],
  ['Busy', '🌿'],
  ['Sleepy', '🌙'],
];

const NUDGES = [
  'Thinking of you right now',
  'Sending a long hug',
  'Drink some water, love',
  'Call me when you are free?',
];

export const UsDashboardScreen: React.FC<UsDashboardScreenProps> = ({
  space,
  myUid,
  onOpenAnniversaries,
  onOpenWatchTogether,
  onOpenAiCompanion,
  onOpenNotifications,
  onOpenSettings,
}) => {
  const { anniversaries, unreadCount, showSnackbar } = useOurly();

  const days = computeDaysTogether(space.relationshipStartDate);
  const milestone = computeNextMilestone(space.relationshipStartDate, anniversaries);
  const partnerUid = partnerUidFor(space, myUid);
  const myMood = space.memberMoods[myUid] ?? '';
  const partnerMood = partnerUid ? (space.memberMoods[partnerUid] ?? '') : '';
  const watch = getWatchState(space);

  const handleMood = (mood: string) => {
    try {
      ourlyRepository.updateMood(space.id, mood);
      showSnackbar(`Checked in as "${mood}"`);
    } catch (e) {
      showSnackbar(`Could not update mood: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const handleNudge = (nudge: string) => {
    try {
      ourlyRepository.sendQuickNudge(space.id, nudge);
      showSnackbar(`Sent nudge: "${nudge}"`);
    } catch (e) {
      showSnackbar(`Could not send nudge: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(space.inviteCode);
      showSnackbar('Invite code copied!');
    } catch {
      showSnackbar(`Invite code: ${space.inviteCode}`);
    }
  };

  const handleShareInvite = async () => {
    const text = `Join our private Ourly space with invite code: ${space.inviteCode}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Ourly Invite', text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopyInvite();
  };

  return (
    <div className="h-full flex flex-col overflow-hidden" style={{ backgroundColor: 'var(--bg-scaffold)' }}>
      <header className="h-14 px-4 flex items-center justify-between shrink-0 max-w-[680px] w-full mx-auto">
        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="font-editorial text-[22px] font-semibold truncate">{space.spaceName}</h1>
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[14px] text-[12px] font-bold shrink-0"
            style={{
              backgroundColor: 'var(--primary-container)',
              color: 'var(--on-primary-container)',
            }}
          >
            <OurlyFlameIcon size={15} style={{ color: 'var(--primary)' }} />
            {space.streakCount}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Notifications"
            className="relative p-2 rounded-full cursor-pointer hover:opacity-80"
          >
            <OurlyBellIcon size={22} />
            {unreadCount > 0 && (
              <span
                className="absolute top-1 right-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: 'var(--on-primary)',
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="cursor-pointer"
          >
            <PartnerAvatar
              name={myNameInSpace(space, myUid)}
              photoBase64={myAvatarInSpace(space, myUid)}
              size={36}
              borderColor="var(--outline)"
              borderWidth={1.5}
            />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[680px] mx-auto px-4 pt-2 pb-8 flex flex-col gap-4">
          {/* Solo Invite Banner */}
          {space.memberUids.length < 2 && (
            <EditorialCard
              bgColor="color-mix(in srgb, var(--primary-container) 65%, transparent)"
              borderColor="color-mix(in srgb, var(--primary) 30%, transparent)"
            >
              <h2
                className="text-[16px] font-semibold"
                style={{ color: 'var(--on-primary-container)' }}
              >
                Invite your partner to join
              </h2>
              <p
                className="text-[12px] mt-1.5"
                style={{ color: 'var(--on-primary-container)' }}
              >
                Share code <strong className="tracking-wider">{space.inviteCode}</strong> so you can chat, pin spots, and keep memories together.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[16px] text-[13px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--surface)',
                    color: 'var(--on-surface)',
                  }}
                >
                  <Copy size={15} />
                  <span>{space.inviteCode}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareInvite}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[16px] text-[13px] font-semibold cursor-pointer"
                  style={{
                    border: '1px solid var(--outline)',
                    color: 'var(--on-primary-container)',
                  }}
                >
                  <Share2 size={15} />
                  <span>Share</span>
                </button>
              </div>
            </EditorialCard>
          )}

          {/* Greeting Hero Card */}
          <EditorialCard>
            <div className="flex items-center gap-4">
              <OverlappingCoupleAvatars
                myName={myNameInSpace(space, myUid)}
                myAvatar={myAvatarInSpace(space, myUid)}
                partnerName={partnerNameInSpace(space, myUid)}
                partnerAvatar={partnerAvatarInSpace(space, myUid)}
                size={48}
              />
              <div className="min-w-0 flex-1">
                <h2 className="font-editorial text-[20px] font-semibold truncate">
                  {greetingForTimeOfDay()}, {myNameInSpace(space, myUid)}
                </h2>
                <p className="text-[12px] mt-1" style={{ color: 'var(--on-surface-variant)' }}>
                  {partnerMood
                    ? `${partnerNameInSpace(space, myUid)} is feeling ${partnerMood}`
                    : `Connected with ${partnerNameInSpace(space, myUid)}`}
                </p>
              </div>
            </div>
          </EditorialCard>

          {/* Bento Row: Days Together + Up Next Milestone */}
          <div className="grid grid-cols-2 gap-3">
            <EditorialCard
              onClick={onOpenAnniversaries}
              bgColor="color-mix(in srgb, var(--primary-container) 45%, transparent)"
            >
              <OurlyHeartIcon size={23} filled style={{ color: 'var(--primary)' }} />
              <div
                className="font-editorial text-[32px] font-bold leading-tight mt-3"
                style={{ color: 'var(--primary)' }}
              >
                {days.totalDays}
              </div>
              <div className="text-[12px] mt-0.5" style={{ color: 'var(--on-surface-variant)' }}>
                {days.subtitle}
              </div>
            </EditorialCard>

            <EditorialCard
              onClick={onOpenAnniversaries}
              bgColor="color-mix(in srgb, var(--secondary-container) 55%, transparent)"
            >
              <OurlyMilestoneCakeIcon size={23} style={{ color: 'var(--secondary)' }} />
              <div
                className="font-editorial text-[32px] font-bold leading-tight mt-3"
                style={{ color: 'var(--secondary)' }}
              >
                {milestone.daysAway === 0 ? 'Today!' : `${milestone.daysAway}d`}
              </div>
              <div
                className="text-[12px] mt-0.5 truncate"
                style={{ color: 'var(--on-surface-variant)' }}
              >
                {milestone.title}
              </div>
            </EditorialCard>
          </div>

          {/* Mood & Quick Nudges Card */}
          <EditorialCard>
            <h3 className="text-[16px] font-semibold">How are you feeling?</h3>
            <div className="flex flex-wrap gap-2 mt-2.5">
              {MOODS.map(([label, emoji]) => {
                const selected = myMood === label;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => handleMood(label)}
                    className="px-3.5 py-1.5 rounded-[16px] text-[13px] font-semibold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: selected ? 'var(--primary-container)' : 'var(--surface-container-low)',
                      color: selected ? 'var(--on-primary-container)' : 'var(--on-surface)',
                      border: `1px solid ${selected ? 'var(--primary)' : 'var(--outline)'}`,
                    }}
                  >
                    {emoji} {label}
                  </button>
                );
              })}
            </div>

            <h4 className="text-[14px] font-semibold mt-4">Send a quick nudge</h4>
            <div className="flex flex-wrap gap-2 mt-2">
              {NUDGES.map((nudge) => (
                <button
                  key={nudge}
                  type="button"
                  onClick={() => handleNudge(nudge)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[16px] text-[13px] font-medium cursor-pointer transition-opacity hover:opacity-85"
                  style={{
                    backgroundColor: 'var(--surface-container-low)',
                    border: '1px solid var(--outline)',
                  }}
                >
                  <OurlyHeartIcon size={15} style={{ color: 'var(--primary)' }} />
                  <span>{nudge}</span>
                </button>
              ))}
            </div>
          </EditorialCard>

          {/* Watch Together & Activities Card */}
          <EditorialCard onClick={onOpenWatchTogether}>
            <div className="flex items-center gap-3.5">
              <div
                className="w-12 h-12 rounded-[16px] shrink-0 flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--tertiary-container)',
                  color: 'var(--tertiary)',
                }}
              >
                <OurlyWatchFilmIcon size={23} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[16px] font-semibold">Watch Together & Activities</div>
                <div className="text-[12px] mt-0.5 truncate" style={{ color: 'var(--on-surface-variant)' }}>
                  {watch.title
                    ? `${watch.playing ? 'Now playing' : 'Paused'}: ${watch.title}`
                    : 'Sync movie timers and build your cozy bucket list'}
                </div>
              </div>
              <ChevronRight size={20} style={{ color: 'var(--on-surface-variant)' }} />
            </div>
          </EditorialCard>

          {/* Ourly AI Companion Card */}
          <EditorialCard
            onClick={onOpenAiCompanion}
            bgColor="color-mix(in srgb, var(--tertiary-container) 45%, transparent)"
            borderColor="color-mix(in srgb, var(--tertiary) 35%, transparent)"
          >
            <div className="flex items-center gap-3.5">
              <div
                className="w-12 h-12 rounded-[16px] shrink-0 flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: 'var(--on-primary)',
                }}
              >
                <OurlySparklesIcon size={23} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[16px] font-semibold">Ourly AI Companion</div>
                <div className="text-[12px] mt-0.5" style={{ color: 'var(--on-surface-variant)' }}>
                  Personalized date ideas, daily love sparks, and relationship prompts
                </div>
              </div>
              <ChevronRight size={20} style={{ color: 'var(--on-surface-variant)' }} />
            </div>
          </EditorialCard>
        </div>
      </div>
    </div>
  );
};
