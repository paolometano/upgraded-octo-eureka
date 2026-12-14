import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Pause,
  PauseCircle,
  Play,
  PlayCircle,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { OurlyBucketListIcon } from '../components/OurlyIcons';
import { ourlyRepository } from '../data/ourlyRepository';
import { useOurly } from '../context/OurlyContext';
import {
  type ActivityCategory,
  type CoupleSpace,
  formatElapsedClock,
  getWatchState,
} from '../models/ourlyModels';
import { EditorialCard, OurlyEmptyState } from '../components/OurlyWidgets';

const REACTIONS = ['🍿', '❤️', '😂', '😭', '🔥', '🥹'];
const ACTIVITY_CATS: ActivityCategory[] = ['watch', 'cozy', 'outdoors', 'food', 'play'];

export const WatchTogetherScreen: React.FC<{
  space: CoupleSpace;
  myUid: string;
  onBack: () => void;
}> = ({ space, onBack }) => {
  const { activities } = useOurly();
  const watch = getWatchState(space);

  const [title, setTitle] = useState(watch.title);
  const [mediaNote, setMediaNote] = useState(watch.mediaNote);
  const [displaySeconds, setDisplaySeconds] = useState(watch.elapsedSeconds);
  const [activityInput, setActivityInput] = useState('');
  const [activityCat, setActivityCat] = useState<ActivityCategory>('watch');

  useEffect(() => {
    setDisplaySeconds(watch.elapsedSeconds);
  }, [watch.elapsedSeconds]);

  useEffect(() => {
    if (!watch.playing) return;
    const id = window.setInterval(() => {
      setDisplaySeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [watch.playing]);

  const pushWatch = (opts: { playing: boolean; elapsed?: number; reaction?: string }) => {
    ourlyRepository.updateWatchTogether({
      spaceId: space.id,
      title: title.trim() || 'Movie Night',
      mediaNote,
      playing: opts.playing,
      elapsedSeconds: opts.elapsed ?? displaySeconds,
      reaction: opts.reaction ?? watch.reaction,
    });
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityInput.trim()) return;
    ourlyRepository.addActivity({
      spaceId: space.id,
      title: activityInput.trim(),
      category: activityCat,
    });
    setActivityInput('');
  };

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: 'var(--bg-scaffold)' }}>
      <header className="h-14 px-2 flex items-center gap-2 shrink-0 max-w-[680px] w-full mx-auto">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="p-2.5 rounded-full cursor-pointer hover:opacity-80"
        >
          <ArrowLeft size={22} />
        </button>
        <h1 className="font-editorial text-[22px] font-semibold">Watch Together & Activities</h1>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[680px] mx-auto px-4 pt-2 pb-10 flex flex-col gap-5">
          {/* Synced Watch Room Card */}
          <EditorialCard bgColor="color-mix(in srgb, var(--tertiary-container) 45%, transparent)">
            <div className="flex items-center gap-2">
              {watch.playing ? (
                <PlayCircle size={22} style={{ color: 'var(--tertiary)' }} />
              ) : (
                <PauseCircle size={22} style={{ color: 'var(--tertiary)' }} />
              )}
              <span className="text-[16px] font-semibold flex-1">
                {watch.playing ? 'Synced & Playing' : 'Paused Room'}
              </span>
              {watch.reaction && <span className="text-[22px]">{watch.reaction}</span>}
            </div>

            <div className="font-editorial text-[40px] font-bold text-center mt-3 leading-tight">
              {formatElapsedClock(displaySeconds)}
            </div>
            {watch.updatedBy && (
              <div
                className="text-[11px] text-center mt-1"
                style={{ color: 'var(--on-surface-variant)' }}
              >
                Last synced by {watch.updatedBy}
              </div>
            )}

            <div className="flex flex-col gap-2.5 mt-4">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What are you watching? (e.g. Studio Ghibli Marathon)"
                className="ourly-input"
              />
              <input
                type="text"
                value={mediaNote}
                onChange={(e) => setMediaNote(e.target.value)}
                placeholder="Streaming note / platform (Netflix · Ready on 3-2-1)"
                className="ourly-input"
              />
            </div>

            <div className="flex gap-2.5 mt-3.5">
              <button
                type="button"
                onClick={() => pushWatch({ playing: !watch.playing })}
                className="flex-1 h-[48px] rounded-[18px] inline-flex items-center justify-center gap-2 font-semibold text-[15px] cursor-pointer"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: 'var(--on-primary)',
                }}
              >
                {watch.playing ? <Pause size={18} /> : <Play size={18} />}
                <span>{watch.playing ? 'Pause' : 'Play Sync'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDisplaySeconds(0);
                  pushWatch({ playing: false, elapsed: 0 });
                }}
                className="px-4 h-[48px] rounded-[18px] inline-flex items-center justify-center gap-1.5 text-[14px] font-semibold cursor-pointer"
                style={{ border: '1px solid var(--outline)' }}
              >
                <RotateCcw size={16} />
                <span>Reset</span>
              </button>
            </div>

            <div className="flex items-center justify-evenly mt-3.5">
              {REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => pushWatch({ playing: watch.playing, reaction: emoji })}
                  className="p-2 text-[22px] rounded-full cursor-pointer transition-transform active:scale-125"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </EditorialCard>

          {/* Couple Activities Checklist */}
          <div>
            <h2 className="font-editorial text-[20px] font-semibold mb-2.5">Cozy Bucket List</h2>

            <EditorialCard className="!p-3.5">
              <form onSubmit={handleAddActivity} className="flex gap-2">
                <input
                  type="text"
                  value={activityInput}
                  onChange={(e) => setActivityInput(e.target.value)}
                  placeholder="Add a movie, recipe, or game..."
                  className="ourly-input flex-1 !py-2.5"
                />
                <button
                  type="submit"
                  className="px-4 rounded-[18px] font-semibold text-[14px] cursor-pointer"
                  style={{
                    backgroundColor: 'var(--primary)',
                    color: 'var(--on-primary)',
                  }}
                >
                  Add
                </button>
              </form>
              <div className="flex flex-wrap gap-2 mt-2.5">
                {ACTIVITY_CATS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActivityCat(cat)}
                    className="px-3 py-1 rounded-[14px] text-[12px] font-semibold capitalize cursor-pointer"
                    style={{
                      backgroundColor:
                        activityCat === cat
                          ? 'var(--primary-container)'
                          : 'var(--surface-container-low)',
                      color:
                        activityCat === cat ? 'var(--on-primary-container)' : 'var(--on-surface)',
                      border: `1px solid ${activityCat === cat ? 'var(--primary)' : 'var(--outline)'}`,
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </EditorialCard>

            <div className="mt-3">
              {activities.length === 0 ? (
                <OurlyEmptyState
                  icon={<OurlyBucketListIcon size={32} />}
                  title="Your bucket list is open"
                  subtitle="Collect shows to watch, recipes to cook, and cozy dates to check off together."
                />
              ) : (
                <div className="flex flex-col gap-2.5">
                  {activities.map((act) => (
                    <EditorialCard key={act.id} className="!px-3 !py-2.5">
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={act.completed}
                          onChange={() =>
                            ourlyRepository.toggleActivityCompleted(space.id, act.id)
                          }
                          className="w-5 h-5 accent-[var(--primary)] cursor-pointer shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div
                            className={`text-[14px] font-semibold ${
                              act.completed ? 'line-through opacity-60' : ''
                            }`}
                          >
                            {act.title}
                          </div>
                          <div
                            className="text-[11px]"
                            style={{ color: 'var(--on-surface-variant)' }}
                          >
                            {act.category} · suggested by {act.suggestedBy}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => ourlyRepository.deleteActivity(space.id, act.id)}
                          className="p-2 rounded-full cursor-pointer hover:opacity-75"
                          style={{ color: 'var(--on-surface-variant)' }}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </EditorialCard>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
