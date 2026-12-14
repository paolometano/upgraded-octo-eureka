import React, { useRef, useState } from 'react';
import { ArrowLeft, Copy, Link2Off, LogOut, Share2 } from 'lucide-react';
import {
  OurlyBellIcon,
  OurlyCameraIcon,
  OurlyHeartIcon,
  OurlyLoveNoteIcon,
  OurlyMemoriesAlbumIcon,
  OurlyMilestoneCakeIcon,
  OurlyPlanCalendarIcon,
  OurlySmileMoodIcon,
  OurlyWatchFilmIcon,
} from '../components/OurlyIcons';
import { ourlyRepository } from '../data/ourlyRepository';
import { useOurly } from '../context/OurlyContext';
import {
  type CoupleSpace,
  type NotificationType,
  type ThemeMode,
  formatShortTime,
  isNotificationUnread,
  myAvatarInSpace,
  myNameInSpace,
} from '../models/ourlyModels';
import { encodeImageFileToCompactBase64 } from '../utils/mediaUtils';
import {
  EditorialCard,
  OurlyEmptyState,
  PartnerAvatar,
  SegmentedSwitch,
} from '../components/OurlyWidgets';

function iconForNotification(type: NotificationType) {
  switch (type) {
    case 'mood':
      return <OurlySmileMoodIcon size={20} />;
    case 'plan':
      return <OurlyPlanCalendarIcon size={20} />;
    case 'memory':
      return <OurlyMemoriesAlbumIcon size={20} />;
    case 'watch':
      return <OurlyWatchFilmIcon size={20} />;
    case 'note':
      return <OurlyLoveNoteIcon size={20} />;
    case 'milestone':
      return <OurlyMilestoneCakeIcon size={20} />;
    default:
      return <OurlyHeartIcon size={20} filled />;
  }
}

export const NotificationsScreen: React.FC<{
  space: CoupleSpace;
  myUid: string;
  onBack: () => void;
}> = ({ space, myUid, onBack }) => {
  const { notifications } = useOurly();
  const hasUnread = notifications.some((n) => isNotificationUnread(n, myUid));

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: 'var(--bg-scaffold)' }}>
      <header className="h-14 px-2 flex items-center justify-between shrink-0 max-w-[680px] w-full mx-auto">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="p-2.5 rounded-full cursor-pointer hover:opacity-80"
          >
            <ArrowLeft size={22} />
          </button>
          <h1 className="font-editorial text-[22px] font-semibold">Activity & Nudges</h1>
        </div>
        {hasUnread && (
          <button
            type="button"
            onClick={() => ourlyRepository.markAllNotificationsRead(space.id)}
            className="px-3 py-1.5 rounded-xl text-[13px] font-semibold cursor-pointer hover:opacity-80"
            style={{ color: 'var(--primary)' }}
          >
            Mark all read
          </button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[680px] mx-auto px-4 py-3">
          {notifications.length === 0 ? (
            <OurlyEmptyState
              icon={<OurlyBellIcon size={32} />}
              title="Quiet for now"
              subtitle="Mood check-ins, warm nudges, new plans, and memories will appear here."
            />
          ) : (
            <div className="flex flex-col gap-2.5">
              {notifications.map((item) => {
                const unread = isNotificationUnread(item, myUid);
                return (
                  <EditorialCard
                    key={item.id}
                    className="!p-3.5"
                    bgColor={
                      unread
                        ? 'color-mix(in srgb, var(--primary-container) 45%, transparent)'
                        : 'var(--surface)'
                    }
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center"
                        style={{
                          backgroundColor: 'var(--primary-container)',
                          color: 'var(--primary)',
                        }}
                      >
                        {iconForNotification(item.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[14px] font-semibold">{item.title}</div>
                        {item.body && (
                          <div
                            className="text-[12px] mt-0.5"
                            style={{ color: 'var(--on-surface-variant)' }}
                          >
                            {item.body}
                          </div>
                        )}
                      </div>
                      <span
                        className="text-[11px] shrink-0"
                        style={{ color: 'var(--on-surface-variant)' }}
                      >
                        {formatShortTime(item.createdAt)}
                      </span>
                    </div>
                  </EditorialCard>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const SettingsScreen: React.FC<{
  space: CoupleSpace;
  myUid: string;
  onBack: () => void;
}> = ({ space, myUid, onBack }) => {
  const { themeMode, setThemeMode, showSnackbar } = useOurly();
  const [displayName, setDisplayName] = useState(myNameInSpace(space, myUid));
  const [spaceName, setSpaceName] = useState(space.spaceName);
  const [startDate, setStartDate] = useState(space.relationshipStartDate);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const encoded = await encodeImageFileToCompactBase64(file, 420);
      if (!encoded) {
        showSnackbar('Could not compress profile photo.');
        return;
      }
      ourlyRepository.updateUserProfile({
        photoBase64: encoded,
        spaceId: space.id,
      });
      showSnackbar('Profile photo updated!');
    } catch (err) {
      showSnackbar(`Could not update photo: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      ourlyRepository.updateUserProfile({
        displayName,
        spaceId: space.id,
      });
      ourlyRepository.updateSpaceSettings({
        spaceId: space.id,
        spaceName,
        relationshipStartDate: startDate,
      });
      showSnackbar('Settings saved!');
    } catch (err) {
      showSnackbar(`Could not save settings: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setSaving(false);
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
    const text = `Join our Ourly space with invite code: ${space.inviteCode}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Ourly Invite', text });
        return;
      } catch {
        // fallback to copy
      }
    }
    await handleCopyInvite();
  };

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: 'var(--bg-scaffold)' }}>
      <header className="h-14 px-2 flex items-center gap-2 shrink-0 max-w-[640px] w-full mx-auto">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="p-2.5 rounded-full cursor-pointer hover:opacity-80"
        >
          <ArrowLeft size={22} />
        </button>
        <h1 className="font-editorial text-[22px] font-semibold">Settings & Space</h1>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[640px] mx-auto px-4 pt-2 pb-10 flex flex-col gap-4">
          {/* Profile & Space Settings */}
          <EditorialCard>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <div className="flex items-center gap-4 mb-4">
              <PartnerAvatar
                name={myNameInSpace(space, myUid)}
                photoBase64={myAvatarInSpace(space, myUid)}
                size={64}
              />
              <div className="flex-1 min-w-0">
                <div className="font-editorial text-[20px] font-semibold truncate">
                  {myNameInSpace(space, myUid)}
                </div>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="mt-1.5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[16px] text-[13px] font-semibold cursor-pointer"
                  style={{
                    border: '1px solid var(--outline)',
                    color: 'var(--primary)',
                  }}
                >
                  <OurlyCameraIcon size={17} />
                  <span>Change Photo</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveSettings} className="flex flex-col gap-3">
              <div>
                <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--on-surface-variant)' }}>
                  Your display name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="ourly-input"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--on-surface-variant)' }}>
                  Space name
                </label>
                <input
                  type="text"
                  value={spaceName}
                  onChange={(e) => setSpaceName(e.target.value)}
                  className="ourly-input"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--on-surface-variant)' }}>
                  Together since (YYYY-MM-DD)
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="ourly-input"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="mt-1 w-full h-[50px] rounded-[20px] font-semibold text-[15px] cursor-pointer"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: 'var(--on-primary)',
                }}
              >
                Save Changes
              </button>
            </form>
          </EditorialCard>

          {/* Invite Code */}
          <EditorialCard>
            <div className="text-[16px] font-semibold">Partner Invite Code</div>
            <div
              className="font-editorial text-[26px] font-bold tracking-[3px] mt-1.5"
              style={{ color: 'var(--primary)' }}
            >
              {space.inviteCode}
            </div>
            <div className="flex gap-2.5 mt-3">
              <button
                type="button"
                onClick={handleCopyInvite}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[16px] text-[14px] font-semibold cursor-pointer"
                style={{ border: '1px solid var(--outline)' }}
              >
                <Copy size={16} />
                <span>Copy</span>
              </button>
              <button
                type="button"
                onClick={handleShareInvite}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[16px] text-[14px] font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--primary-container)',
                  color: 'var(--on-primary-container)',
                }}
              >
                <Share2 size={16} />
                <span>Share</span>
              </button>
            </div>
          </EditorialCard>

          {/* Appearance Selector */}
          <EditorialCard>
            <div className="text-[16px] font-semibold mb-3">Appearance</div>
            <SegmentedSwitch<ThemeMode>
              value={themeMode}
              onChange={setThemeMode}
              options={[
                { value: 'system', label: 'System' },
                { value: 'light', label: 'Linen' },
                { value: 'dark', label: 'Plum' },
              ]}
            />
          </EditorialCard>

          {/* Account Actions */}
          <EditorialCard className="!py-2">
            <button
              type="button"
              onClick={() => {
                ourlyRepository.leaveSpace(space.id);
                onBack();
              }}
              className="w-full flex items-center gap-3 py-3.5 text-left text-[15px] font-medium cursor-pointer hover:opacity-80"
              style={{ color: 'var(--error)' }}
            >
              <Link2Off size={20} />
              <span>Leave Space</span>
            </button>
            <div className="h-px" style={{ backgroundColor: 'var(--outline-variant)' }} />
            <button
              type="button"
              onClick={() => {
                ourlyRepository.signOut();
                onBack();
              }}
              className="w-full flex items-center gap-3 py-3.5 text-left text-[15px] font-medium cursor-pointer hover:opacity-80"
            >
              <LogOut size={20} />
              <span>Sign Out</span>
            </button>
          </EditorialCard>
        </div>
      </div>
    </div>
  );
};
