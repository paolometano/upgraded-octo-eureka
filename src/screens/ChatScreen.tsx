import React, { useEffect, useRef, useState } from 'react';
import { Copy, Reply, Trash2, X } from 'lucide-react';
import {
  OurlyCameraIcon,
  OurlyChatHeartIcon,
  OurlyMemoriesAlbumIcon,
  OurlySendIcon,
} from '../components/OurlyIcons';
import { ourlyRepository } from '../data/ourlyRepository';
import { useOurly } from '../context/OurlyContext';
import {
  type ChatMessage,
  type CoupleSpace,
  formatShortTime,
  partnerAvatarInSpace,
  partnerNameInSpace,
} from '../models/ourlyModels';
import { base64ToImageSrc, encodeImageFileToCompactBase64 } from '../utils/mediaUtils';
import {
  BottomSheetModal,
  OurlyEmptyState,
  PartnerAvatar,
} from '../components/OurlyWidgets';

interface ChatScreenProps {
  space: CoupleSpace;
  myUid: string;
  onOpenQuickSnap: () => void;
}

const REACTION_EMOJIS = ['❤️', '🥹', '😂', '🫶', '🔥', '✨'];

export const ChatScreen: React.FC<ChatScreenProps> = ({
  space,
  myUid,
  onOpenQuickSnap,
}) => {
  const { messages, showSnackbar } = useOurly();
  const [text, setText] = useState('');
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [pendingImageBase64, setPendingImageBase64] = useState<string | null>(null);
  const [activeActionMsg, setActiveActionMsg] = useState<ChatMessage | null>(null);
  const [sending, setSending] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleGalleryFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const compact = await encodeImageFileToCompactBase64(file);
    if (!compact) {
      showSnackbar('Photo is too large to send. Try another image.');
      return;
    }
    setPendingImageBase64(compact);
  };

  const handleSend = () => {
    const clean = text.trim();
    if (!clean && !pendingImageBase64) return;
    setSending(true);
    try {
      ourlyRepository.sendMessage({
        spaceId: space.id,
        text: clean,
        imageBase64: pendingImageBase64,
        replyTo: replyingTo,
      });
      setText('');
      setReplyingTo(null);
      setPendingImageBase64(null);
    } catch (e) {
      showSnackbar(`Could not send message: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setSending(false);
    }
  };

  const partnerName = partnerNameInSpace(space, myUid);

  return (
    <div className="h-full flex flex-col overflow-hidden" style={{ backgroundColor: 'var(--bg-scaffold)' }}>
      {/* App Bar */}
      <header
        className="h-14 px-4 flex items-center justify-between shrink-0 max-w-[720px] w-full mx-auto"
      >
        <div className="flex items-center gap-3 min-w-0">
          <PartnerAvatar
            name={partnerName}
            photoBase64={partnerAvatarInSpace(space, myUid)}
            size={36}
          />
          <div className="min-w-0">
            <div className="text-[16px] font-semibold truncate">{partnerName}</div>
            <div className="text-[12px]" style={{ color: 'var(--on-surface-variant)' }}>
              {space.memberUids.length === 2 ? 'Private chat' : 'Waiting for partner'}
            </div>
          </div>
        </div>
      </header>

      {/* Main chat thread */}
      <div className="flex-1 flex flex-col min-h-0 max-w-[720px] w-full mx-auto">
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <OurlyEmptyState
                icon={<OurlyChatHeartIcon size={32} active />}
                title={`Say hello to ${partnerName}`}
                subtitle="Send a message, snap a quick photo, or react to keep your private thread warm."
                actionLabel="Quick Snap Photo"
                onAction={onOpenQuickSnap}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {messages.map((msg) => {
                const isMine = msg.senderUid === myUid;
                const imgSrc = base64ToImageSrc(msg.imageBase64);
                const reactionList = Object.values(msg.reactions);

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveActionMsg(msg)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setActiveActionMsg(msg);
                      }}
                      className="max-w-[310px] text-left p-3 cursor-pointer transition-opacity hover:opacity-95"
                      style={{
                        backgroundColor: isMine ? 'var(--primary)' : 'var(--surface)',
                        color: isMine ? 'var(--on-primary)' : 'var(--on-surface)',
                        borderRadius: isMine ? '20px 20px 6px 20px' : '20px 20px 20px 6px',
                        border: isMine
                          ? 'none'
                          : '1px solid color-mix(in srgb, var(--outline) 70%, transparent)',
                      }}
                    >
                      {msg.replyToPreview && (
                        <div
                          className="px-2.5 py-1.5 mb-2 rounded-[12px] text-[12px] line-clamp-2"
                          style={{
                            backgroundColor: isMine
                              ? 'rgba(255,255,255,0.18)'
                              : 'var(--surface-container-high)',
                            opacity: 0.9,
                          }}
                        >
                          {msg.replyToSender}: {msg.replyToPreview}
                        </div>
                      )}

                      {imgSrc && (
                        <img
                          src={imgSrc}
                          alt="Attachment"
                          className="w-[240px] max-w-full rounded-[14px] object-cover"
                        />
                      )}

                      {msg.text && (
                        <p className={`text-[14px] whitespace-pre-wrap break-words ${imgSrc ? 'mt-2' : ''}`}>
                          {msg.text}
                        </p>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5 mt-1 px-1">
                      <span className="text-[11px]" style={{ color: 'var(--on-surface-variant)' }}>
                        {formatShortTime(msg.createdAt)}
                      </span>
                      {reactionList.length > 0 && (
                        <span
                          className="px-1.5 py-0.5 rounded-[12px] text-[12px]"
                          style={{ backgroundColor: 'var(--surface-container-high)' }}
                        >
                          {reactionList.join(' ')}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Reply preview bar */}
        {replyingTo && (
          <div
            className="px-4 py-2 flex items-center gap-2"
            style={{ backgroundColor: 'var(--surface-container-high)' }}
          >
            <Reply size={16} style={{ color: 'var(--primary)' }} />
            <span className="text-[12px] flex-1 truncate" style={{ color: 'var(--on-surface-variant)' }}>
              Replying to {replyingTo.senderName}: {replyingTo.text || 'Photo'}
            </span>
            <button
              type="button"
              onClick={() => setReplyingTo(null)}
              className="p-1 cursor-pointer"
              aria-label="Cancel reply"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Pending image preview */}
        {pendingImageBase64 && (
          <div
            className="px-4 py-2 flex items-center gap-3"
            style={{ backgroundColor: 'var(--surface-container-high)' }}
          >
            <img
              src={base64ToImageSrc(pendingImageBase64) ?? ''}
              alt="Pending attachment"
              className="w-14 h-14 rounded-[12px] object-cover"
            />
            <span className="text-[13px] flex-1">Photo ready to send</span>
            <button
              type="button"
              onClick={() => setPendingImageBase64(null)}
              className="p-1 cursor-pointer"
              aria-label="Remove photo"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Composer bar */}
        <div className="px-3 py-2.5 flex items-center gap-1.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleGalleryFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={onOpenQuickSnap}
            title="Quick Snap Camera"
            className="p-2.5 rounded-full cursor-pointer hover:opacity-80"
            style={{ color: 'var(--primary)' }}
          >
            <OurlyCameraIcon size={22} />
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Pick from gallery"
            className="p-2.5 rounded-full cursor-pointer hover:opacity-80"
            style={{ color: 'var(--on-surface-variant)' }}
          >
            <OurlyMemoriesAlbumIcon size={22} />
          </button>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Write a note..."
            className="ourly-input flex-1 !py-2.5"
          />
          <button
            type="button"
            disabled={sending || (!text.trim() && !pendingImageBase64)}
            onClick={handleSend}
            aria-label="Send message"
            className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{
              backgroundColor: 'var(--primary)',
              color: 'var(--on-primary)',
            }}
          >
            <OurlySendIcon size={18} />
          </button>
        </div>
      </div>

      {/* Message Actions Sheet */}
      <BottomSheetModal
        open={activeActionMsg !== null}
        onClose={() => setActiveActionMsg(null)}
      >
        {activeActionMsg && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-evenly">
              {REACTION_EMOJIS.map((emoji) => {
                const active = activeActionMsg.reactions[myUid] === emoji;
                return (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      ourlyRepository.toggleMessageReaction(space.id, activeActionMsg.id, emoji);
                      setActiveActionMsg(null);
                    }}
                    className="w-12 h-12 rounded-full flex items-center justify-center text-[24px] cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--primary-container)' : 'transparent',
                    }}
                  >
                    {emoji}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col mt-2">
              <button
                type="button"
                onClick={() => {
                  setReplyingTo(activeActionMsg);
                  setActiveActionMsg(null);
                }}
                className="flex items-center gap-3 px-3 py-3 rounded-xl text-[15px] cursor-pointer hover:opacity-80"
              >
                <Reply size={19} />
                <span>Reply</span>
              </button>

              {activeActionMsg.text && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(activeActionMsg.text);
                    } catch {
                      // ignore
                    }
                    showSnackbar('Message copied');
                    setActiveActionMsg(null);
                  }}
                  className="flex items-center gap-3 px-3 py-3 rounded-xl text-[15px] cursor-pointer hover:opacity-80"
                >
                  <Copy size={19} />
                  <span>Copy text</span>
                </button>
              )}

              {activeActionMsg.senderUid === myUid && (
                <button
                  type="button"
                  onClick={() => {
                    ourlyRepository.deleteMessage(space.id, activeActionMsg.id);
                    setActiveActionMsg(null);
                  }}
                  className="flex items-center gap-3 px-3 py-3 rounded-xl text-[15px] cursor-pointer hover:opacity-80"
                  style={{ color: 'var(--error)' }}
                >
                  <Trash2 size={19} />
                  <span>Delete message</span>
                </button>
              )}
            </div>
          </div>
        )}
      </BottomSheetModal>
    </div>
  );
};
