import React, { useState } from 'react';
import { Pencil, Pin, Trash2 } from 'lucide-react';
import { OurlyLoveNoteIcon } from '../components/OurlyIcons';
import { ourlyRepository } from '../data/ourlyRepository';
import { useOurly } from '../context/OurlyContext';
import {
  type CoupleSpace,
  type NoteTint,
  type SharedNote,
  formatShortDate,
} from '../models/ourlyModels';
import {
  BottomSheetModal,
  EditorialCard,
  OurlyEmptyState,
  noteTintVar,
} from '../components/OurlyWidgets';

const TINTS: NoteTint[] = ['blush', 'sand', 'sage', 'cream'];

export const NotesSection: React.FC<{ space: CoupleSpace }> = ({ space }) => {
  const { notes, showSnackbar } = useOurly();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<SharedNote | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tint, setTint] = useState<NoteTint>('blush');
  const [pinned, setPinned] = useState(false);

  const openEditor = (note?: SharedNote) => {
    setEditingNote(note ?? null);
    setTitle(note?.title ?? '');
    setContent(note?.content ?? '');
    setTint(note?.tint ?? 'blush');
    setPinned(note?.pinned ?? false);
    setSheetOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;
    try {
      ourlyRepository.saveNote({
        spaceId: space.id,
        existingId: editingNote?.id,
        title,
        content,
        tint,
        pinned,
      });
      setSheetOpen(false);
    } catch (err) {
      showSnackbar(`Could not save note: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div className="h-full flex flex-col relative">
      <div className="flex-1 overflow-y-auto px-4 pt-1 pb-24">
        {notes.length === 0 ? (
          <OurlyEmptyState
            icon={<OurlyLoveNoteIcon size={32} />}
            title="Leave a little letter"
            subtitle="Keep grocery lists, sweet reminders, or late-night notes pinned in warm stationery."
            actionLabel="Write First Note"
            onAction={() => openEditor()}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {notes.map((note) => (
              <EditorialCard
                key={note.id}
                bgColor={noteTintVar(note.tint)}
                onClick={() => openEditor(note)}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-editorial text-[20px] font-semibold flex-1">
                    {note.title || 'Little note'}
                  </h3>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      title={note.pinned ? 'Unpin' : 'Pin'}
                      onClick={() => ourlyRepository.toggleNotePinned(space.id, note.id)}
                      className="p-2 rounded-full cursor-pointer hover:opacity-75"
                      style={{
                        color: note.pinned ? 'var(--primary)' : 'var(--on-surface-variant)',
                      }}
                    >
                      <Pin size={18} fill={note.pinned ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      title="Delete note"
                      onClick={() => ourlyRepository.deleteNote(space.id, note.id)}
                      className="p-2 rounded-full cursor-pointer hover:opacity-75"
                      style={{ color: 'var(--on-surface-variant)' }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                {note.content && (
                  <p className="text-[14px] leading-relaxed mt-1.5 whitespace-pre-wrap">
                    {note.content}
                  </p>
                )}

                <div
                  className="text-[11px] font-medium mt-2.5"
                  style={{ color: 'var(--on-surface-variant)' }}
                >
                  {note.authorName} · {formatShortDate(note.updatedAt)}
                </div>
              </EditorialCard>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => openEditor()}
        className="absolute right-4 bottom-4 inline-flex items-center gap-2 px-5 py-3.5 rounded-[20px] shadow-lg font-semibold text-[14px] cursor-pointer transition-transform active:scale-95"
        style={{
          backgroundColor: 'var(--primary-container)',
          color: 'var(--on-primary-container)',
        }}
      >
        <Pencil size={17} />
        <span>Write Note</span>
      </button>

      <BottomSheetModal
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editingNote ? 'Edit Note' : 'New Love Note'}
      >
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="ourly-input"
          />
          <textarea
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write something sweet..."
            className="ourly-input"
          />
          <div className="flex items-center gap-3 py-1">
            <span className="text-[14px]">Paper tint:</span>
            <div className="flex items-center gap-2">
              {TINTS.map((t) => {
                const selected = tint === t;
                return (
                  <button
                    key={t}
                    type="button"
                    aria-label={t}
                    onClick={() => setTint(t)}
                    className="w-8 h-8 rounded-full cursor-pointer"
                    style={{
                      backgroundColor: noteTintVar(t),
                      border: selected
                        ? '2.5px solid var(--primary)'
                        : '1px solid var(--outline)',
                    }}
                  />
                );
              })}
            </div>
          </div>

          <label className="flex items-center justify-between py-1 cursor-pointer">
            <span className="text-[14px] font-medium">Pin to top</span>
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="w-5 h-5 accent-[var(--primary)] cursor-pointer"
            />
          </label>

          <button
            type="submit"
            className="mt-1 w-full h-[50px] rounded-[20px] font-semibold text-[15px] cursor-pointer"
            style={{
              backgroundColor: 'var(--primary)',
              color: 'var(--on-primary)',
            }}
          >
            Save Note
          </button>
        </form>
      </BottomSheetModal>
    </div>
  );
};
