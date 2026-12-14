import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CameraOff,
  RefreshCw,
  RotateCcw,
  SwitchCamera,
  X,
  Zap,
} from 'lucide-react';
import {
  OurlyMemoriesAlbumIcon,
  OurlySendIcon,
  OurlySparklesIcon,
} from '../components/OurlyIcons';
import { ourlyRepository } from '../data/ourlyRepository';
import { useOurly } from '../context/OurlyContext';
import { useOurlyAi } from '../context/OurlyAiContext';
import { type CoupleSpace, locationForUid, todayIsoDate } from '../models/ourlyModels';
import {
  base64ToImageSrc,
  compressDataUrlToCompactBase64,
  encodeImageFileToCompactBase64,
} from '../utils/mediaUtils';

interface QuickSnapCameraScreenProps {
  space: CoupleSpace;
  myUid: string;
  onBack: () => void;
}

export const QuickSnapCameraScreen: React.FC<QuickSnapCameraScreenProps> = ({
  space,
  myUid,
  onBack,
}) => {
  const { showSnackbar } = useOurly();
  const { state: aiState, suggestPhotoCaption, resetCaptionState } = useOurlyAi();

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [initializing, setInitializing] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedBase64, setCapturedBase64] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [saving, setSaving] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopStream();
    setInitializing(true);
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setInitializing(false);
      setCameraError('Camera unavailable in this browser. Pick a photo from your library.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setInitializing(false);
    } catch (e) {
      setInitializing(false);
      setCameraError(
        `Camera unavailable (${e instanceof Error ? e.message : 'permission denied'}). You can still pick a photo from gallery.`,
      );
    }
  }, [facingMode, stopStream]);

  useEffect(() => {
    if (!capturedBase64) {
      void startCamera();
    } else {
      stopStream();
    }
    return () => stopStream();
  }, [capturedBase64, startCamera, stopStream]);

  const handleCapture = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    const compact = await compressDataUrlToCompactBase64(dataUrl);
    if (!compact) {
      showSnackbar('Photo could not be compressed.');
      return;
    }
    resetCaptionState();
    setCapturedBase64(compact);
  };

  const handlePickGallery = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const compact = await encodeImageFileToCompactBase64(file);
    if (!compact) {
      showSnackbar('Photo could not be compressed.');
      return;
    }
    resetCaptionState();
    setCapturedBase64(compact);
  };

  const handleSuggestCaption = async () => {
    if (!capturedBase64) return;
    const locLabel = locationForUid(space, myUid)?.label ?? '';
    const generated = await suggestPhotoCaption({
      imageBase64: capturedBase64,
      locationHint: locLabel,
    });
    if (generated) {
      setCaption(generated);
    }
  };

  const handleDispatch = (opts: { sendToChat: boolean; saveToMemories: boolean }) => {
    if (!capturedBase64 || saving) return;
    setSaving(true);
    try {
      const cleanCaption = caption.trim();
      const locLabel = locationForUid(space, myUid)?.label ?? '';
      if (opts.sendToChat) {
        ourlyRepository.sendMessage({
          spaceId: space.id,
          text: cleanCaption,
          imageBase64: capturedBase64,
        });
      }
      if (opts.saveToMemories) {
        ourlyRepository.addMemory({
          spaceId: space.id,
          title: cleanCaption || 'Quick Snap',
          story: cleanCaption,
          dateLabel: todayIsoDate(),
          location: locLabel,
          imageBase64: capturedBase64,
        });
      }
      const msg =
        opts.sendToChat && opts.saveToMemories
          ? 'Sent to chat & saved to memories!'
          : opts.sendToChat
            ? 'Sent to chat!'
            : 'Saved to memories!';
      showSnackbar(msg);
      onBack();
    } catch (e) {
      showSnackbar(`Failed to share snap: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setSaving(false);
    }
  };

  if (capturedBase64) {
    return (
      <div className="h-full flex flex-col" style={{ backgroundColor: 'var(--bg-scaffold)' }}>
        <header className="h-14 px-2 flex items-center gap-2 shrink-0 max-w-[560px] w-full mx-auto">
          <button
            type="button"
            title="Retake"
            onClick={() => setCapturedBase64(null)}
            className="p-2.5 rounded-full cursor-pointer hover:opacity-80"
          >
            <RotateCcw size={21} />
          </button>
          <h1 className="font-editorial text-[22px] font-semibold">Quick Snap</h1>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="max-w-[520px] mx-auto flex flex-col gap-4">
            <div className="overflow-hidden rounded-[24px] aspect-[4/3] w-full">
              <img
                src={base64ToImageSrc(capturedBase64) ?? ''}
                alt="Captured snap"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Coffee run before sunset..."
                className="ourly-input flex-1"
              />
              <button
                type="button"
                disabled={aiState.captionLoading}
                onClick={handleSuggestCaption}
                className="px-4 rounded-[18px] inline-flex items-center gap-1.5 text-[14px] font-semibold cursor-pointer shrink-0 disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--primary-container)',
                  color: 'var(--on-primary-container)',
                }}
              >
                {aiState.captionLoading ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <OurlySparklesIcon size={17} />
                )}
                <span>AI</span>
              </button>
            </div>

            {aiState.captionError && (
              <p className="text-[12px]" style={{ color: 'var(--error)' }}>
                {aiState.captionError}
              </p>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={() => handleDispatch({ sendToChat: true, saveToMemories: true })}
              className="w-full h-[52px] rounded-[20px] inline-flex items-center justify-center gap-2 font-semibold text-[15px] cursor-pointer"
              style={{
                backgroundColor: 'var(--primary)',
                color: 'var(--on-primary)',
              }}
            >
              <Zap size={18} />
              <span>Send to Chat & Save Memory</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDispatch({ sendToChat: true, saveToMemories: false })}
                className="h-12 rounded-[18px] inline-flex items-center justify-center gap-1.5 text-[14px] font-semibold cursor-pointer"
                style={{ border: '1px solid var(--outline)' }}
              >
                <OurlySendIcon size={16} />
                <span>Chat Only</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDispatch({ sendToChat: false, saveToMemories: true })}
                className="h-12 rounded-[18px] inline-flex items-center justify-center gap-1.5 text-[14px] font-semibold cursor-pointer"
                style={{ border: '1px solid var(--outline)' }}
              >
                <OurlyMemoriesAlbumIcon size={17} />
                <span>Memory Only</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-black text-white overflow-hidden">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        onChange={handlePickGallery}
        className="hidden"
      />

      {/* Viewfinder */}
      <div className="absolute inset-0 flex items-center justify-center">
        {!cameraError ? (
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="max-w-sm text-center px-7 flex flex-col items-center gap-3">
            <CameraOff size={44} className="text-white/70" />
            <p className="text-[14px] text-white/90 leading-relaxed">{cameraError}</p>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-2 inline-flex items-center gap-2 px-5 py-3 rounded-[20px] font-semibold text-[14px] cursor-pointer"
              style={{
                backgroundColor: 'var(--primary)',
                color: 'var(--on-primary)',
              }}
            >
              <OurlyMemoriesAlbumIcon size={18} />
              <span>Pick from Gallery</span>
            </button>
          </div>
        )}

        {initializing && !cameraError && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <RefreshCw size={28} className="animate-spin text-white" />
          </div>
        )}
      </div>

      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 px-4 py-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="Close camera"
          className="w-11 h-11 rounded-full bg-black/50 backdrop-blur flex items-center justify-center cursor-pointer"
        >
          <X size={21} />
        </button>
      </div>

      {/* Bottom shutter dock */}
      <div className="absolute bottom-0 left-0 right-0 px-7 pb-8 pt-4 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          title="Gallery"
          className="w-12 h-12 rounded-full bg-white/20 backdrop-blur flex items-center justify-center cursor-pointer"
        >
          <OurlyMemoriesAlbumIcon size={21} />
        </button>

        <button
          type="button"
          onClick={handleCapture}
          disabled={Boolean(cameraError) || initializing}
          aria-label="Take photo"
          className="w-[78px] h-[78px] rounded-full border-4 border-white p-1.5 cursor-pointer disabled:opacity-40 transition-transform active:scale-95"
        >
          <div
            className="w-full h-full rounded-full"
            style={{ backgroundColor: 'var(--primary)' }}
          />
        </button>

        <button
          type="button"
          onClick={() =>
            setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
          }
          title="Switch camera"
          className="w-12 h-12 rounded-full bg-white/20 backdrop-blur flex items-center justify-center cursor-pointer"
        >
          <SwitchCamera size={21} />
        </button>
      </div>
    </div>
  );
};
