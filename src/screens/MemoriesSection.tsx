import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import {
  OurlyCameraIcon,
  OurlyHeartIcon,
  OurlyMemoriesAlbumIcon,
} from '../components/OurlyIcons';
import { ourlyRepository } from '../data/ourlyRepository';
import { useOurly } from '../context/OurlyContext';
import { type CoupleSpace, todayIsoDate } from '../models/ourlyModels';
import { base64ToImageSrc, encodeImageFileToCompactBase64 } from '../utils/mediaUtils';
import {
  BottomSheetModal,
  EditorialCard,
  OurlyEmptyState,
} from '../components/OurlyWidgets';

interface MemoriesSectionProps {
  space: CoupleSpace;
  onOpenQuickSnap: () => void;
}

export const MemoriesSection: React.FC<MemoriesSectionProps> = ({
  space,
  onOpenQuickSnap,
}) => {
  const { memories, showSnackbar } = useOurly();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [story, setStory] = useState('');
  const [dateLabel, setDateLabel] = useState(todayIsoDate());
  const [location, setLocation] = useState('');
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const openAddSheet = () => {
    setTitle('');
    setStory('');
    setDateLabel(todayIsoDate());
    setLocation('');
    setPhotoBase64(null);
    setSheetOpen(true);
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const encoded = await encodeImageFileToCompactBase64(file);
    if (!encoded) {
      showSnackbar('Photo could not be compressed.');
      return;
    }
    setPhotoBase64(encoded);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      ourlyRepository.addMemory({
        spaceId: space.id,
        title,
        story,
        dateLabel,
        location,
        imageBase64: photoBase64,
      });
      setSheetOpen(false);
    } catch (err) {
      showSnackbar(`Could not save memory: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div className="h-full flex flex-col relative">
      <div className="flex-1 overflow-y-auto px-4 pt-1 pb-28">
        {memories.length === 0 ? (
          <OurlyEmptyState
            icon={<OurlyMemoriesAlbumIcon size={32} />}
            assetImage="/assets/images/memories_empty.jpg"
            title="Start your keepsake journal"
            subtitle="Capture candid Quick Snaps or favorite photos with stories to revisit anytime."
            actionLabel="Quick Snap Now"
            onAction={onOpenQuickSnap}
          />
        ) : (
          <div className="flex flex-col gap-4">
            {memories.map((mem) => {
              const imgSrc = base64ToImageSrc(mem.imageBase64);
              const metaParts = [
                mem.dateLabel,
                ...(mem.location ? [mem.location] : []),
                `by ${mem.authorName}`,
              ];

              return (
                <EditorialCard key={mem.id} noPadding className="overflow-hidden">
                  {imgSrc && (
                    <div className="aspect-[16/10] w-full overflow-hidden">
                      <img
                        src={imgSrc}
                        alt={mem.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-editorial text-[20px] font-semibold flex-1">
                        {mem.title}
                      </h3>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          title="Favorite"
                          onClick={() =>
                            ourlyRepository.toggleMemoryFavorite(space.id, mem.id)
                          }
                          className="p-2 rounded-full cursor-pointer hover:opacity-75"
                          style={{
                            color: mem.favorite
                              ? 'var(--primary)'
                              : 'var(--on-surface-variant)',
                          }}
                        >
                          <OurlyHeartIcon size={20} filled={mem.favorite} />
                        </button>
                        <button
                          type="button"
                          title="Delete memory"
                          onClick={() => ourlyRepository.deleteMemory(space.id, mem.id)}
                          className="p-2 rounded-full cursor-pointer hover:opacity-75"
                          style={{ color: 'var(--on-surface-variant)' }}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>

                    {mem.story && (
                      <p className="text-[14px] leading-relaxed mt-1.5 whitespace-pre-wrap">
                        {mem.story}
                      </p>
                    )}

                    <div
                      className="text-[11px] font-medium mt-2.5"
                      style={{ color: 'var(--on-surface-variant)' }}
                    >
                      {metaParts.join(' · ')}
                    </div>
                  </div>
                </EditorialCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Dual FAB stack matching Flutter */}
      <div className="absolute right-4 bottom-4 flex flex-col items-end gap-2.5">
        <button
          type="button"
          onClick={onOpenQuickSnap}
          title="Quick Snap Camera"
          aria-label="Quick Snap Camera"
          className="w-11 h-11 rounded-[14px] shadow-md flex items-center justify-center cursor-pointer transition-transform active:scale-95"
          style={{
            backgroundColor: 'var(--surface)',
            color: 'var(--primary)',
            border: '1px solid var(--outline)',
          }}
        >
          <OurlyCameraIcon size={21} />
        </button>
        <button
          type="button"
          onClick={openAddSheet}
          className="inline-flex items-center gap-2 px-5 py-3.5 rounded-[20px] shadow-lg font-semibold text-[14px] cursor-pointer transition-transform active:scale-95"
          style={{
            backgroundColor: 'var(--primary-container)',
            color: 'var(--on-primary-container)',
          }}
        >
          <ImagePlus size={18} />
          <span>Add Memory</span>
        </button>
      </div>

      <BottomSheetModal
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Save a Keepsake Memory"
      >
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFilePick}
            className="hidden"
          />
          {photoBase64 && (
            <img
              src={base64ToImageSrc(photoBase64) ?? ''}
              alt="Memory preview"
              className="w-full h-40 object-cover rounded-[18px]"
            />
          )}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full h-12 rounded-[18px] inline-flex items-center justify-center gap-2 text-[14px] font-semibold cursor-pointer"
            style={{
              border: '1px solid var(--outline)',
              color: 'var(--primary)',
            }}
          >
            <ImagePlus size={18} />
            <span>{photoBase64 ? 'Change Photo' : 'Attach Photo'}</span>
          </button>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="ourly-input"
            required
          />
          <textarea
            rows={3}
            value={story}
            onChange={(e) => setStory(e.target.value)}
            placeholder="Story"
            className="ourly-input"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="date"
              value={dateLabel}
              onChange={(e) => setDateLabel(e.target.value)}
              className="ourly-input"
            />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Place"
              className="ourly-input"
            />
          </div>
          <button
            type="submit"
            className="mt-2 w-full h-[50px] rounded-[20px] font-semibold text-[15px] cursor-pointer"
            style={{
              backgroundColor: 'var(--primary)',
              color: 'var(--on-primary)',
            }}
          >
            Save Memory
          </button>
        </form>
      </BottomSheetModal>
    </div>
  );
};
