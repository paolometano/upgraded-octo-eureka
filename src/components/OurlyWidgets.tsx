import React, { useEffect, useRef } from 'react';
import { AlertCircle, Plus, X } from 'lucide-react';
import type { NoteTint, PartnerLocation } from '../models/ourlyModels';
import { base64ToImageSrc } from '../utils/mediaUtils';

export function noteTintVar(tint: NoteTint | string): string {
  switch (tint) {
    case 'sand':
      return 'var(--note-sand)';
    case 'sage':
      return 'var(--note-sage)';
    case 'cream':
      return 'var(--note-cream)';
    case 'blush':
    default:
      return 'var(--note-blush)';
  }
}

interface EditorialCardProps {
  children: React.ReactNode;
  className?: string;
  bgColor?: string;
  borderColor?: string;
  onClick?: () => void;
  radius?: number;
  noPadding?: boolean;
}

export const EditorialCard: React.FC<EditorialCardProps> = ({
  children,
  className = '',
  bgColor,
  borderColor,
  onClick,
  radius = 24,
  noPadding = false,
}) => {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left transition-opacity ${
        onClick ? 'cursor-pointer hover:opacity-95 active:scale-[0.995]' : ''
      } ${noPadding ? '' : 'p-5'} ${className}`}
      style={{
        backgroundColor: bgColor ?? 'var(--surface)',
        borderRadius: `${radius}px`,
        border: `1px solid ${borderColor ?? 'color-mix(in srgb, var(--outline) 70%, transparent)'}`,
      }}
    >
      {children}
    </Tag>
  );
};

interface PartnerAvatarProps {
  name: string;
  photoBase64?: string;
  size?: number;
  borderColor?: string;
  borderWidth?: number;
  backgroundColor?: string;
}

export const PartnerAvatar: React.FC<PartnerAvatarProps> = ({
  name,
  photoBase64 = '',
  size = 44,
  borderColor,
  borderWidth = 2,
  backgroundColor,
}) => {
  const src = base64ToImageSrc(photoBase64);
  const initial = name.trim().length > 0 ? name.trim()[0].toUpperCase() : '?';

  return (
    <div
      className="shrink-0 overflow-hidden rounded-full flex items-center justify-center select-none"
      style={{
        width: size,
        height: size,
        backgroundColor: backgroundColor ?? 'var(--primary-container)',
        border: `${borderWidth}px solid ${borderColor ?? 'var(--surface)'}`,
      }}
    >
      {src ? (
        <img src={src} alt={name} className="w-full h-full object-cover" />
      ) : (
        <span
          className="font-editorial font-bold leading-none"
          style={{
            fontSize: `${Math.round(size * 0.42)}px`,
            color: 'var(--on-primary-container)',
          }}
        >
          {initial}
        </span>
      )}
    </div>
  );
};

interface OverlappingCoupleAvatarsProps {
  myName: string;
  myAvatar: string;
  partnerName: string;
  partnerAvatar: string;
  size?: number;
}

export const OverlappingCoupleAvatars: React.FC<OverlappingCoupleAvatarsProps> = ({
  myName,
  myAvatar,
  partnerName,
  partnerAvatar,
  size = 44,
}) => {
  return (
    <div
      className="relative shrink-0"
      style={{ width: size * 1.65, height: size }}
    >
      <div className="absolute left-0 top-0">
        <PartnerAvatar
          name={myName}
          photoBase64={myAvatar}
          size={size}
          borderColor="var(--surface)"
          borderWidth={2.5}
        />
      </div>
      <div className="absolute top-0" style={{ left: size * 0.65 }}>
        <PartnerAvatar
          name={partnerName}
          photoBase64={partnerAvatar}
          size={size}
          backgroundColor="var(--secondary-container)"
          borderColor="var(--surface)"
          borderWidth={2.5}
        />
      </div>
    </div>
  );
};

interface OurlyEmptyStateProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
  assetImage?: string;
}

export const OurlyEmptyState: React.FC<OurlyEmptyStateProps> = ({
  icon,
  title,
  subtitle,
  actionLabel,
  onAction,
  assetImage,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-10 max-w-[420px] mx-auto">
      {assetImage ? (
        <img
          src={assetImage}
          alt={title}
          className="w-full h-[168px] object-cover rounded-[24px] mb-5"
        />
      ) : (
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
          style={{
            backgroundColor: 'var(--primary-container)',
            color: 'var(--primary)',
          }}
        >
          {icon}
        </div>
      )}
      <h3 className="font-editorial text-[20px] font-semibold mb-2">{title}</h3>
      <p className="text-[14px] leading-relaxed" style={{ color: 'var(--on-surface-variant)' }}>
        {subtitle}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-2 px-5 py-3 rounded-[20px] font-semibold text-[15px] cursor-pointer transition-opacity hover:opacity-90"
          style={{
            backgroundColor: 'var(--primary)',
            color: 'var(--on-primary)',
          }}
        >
          <Plus size={18} />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
};

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({ message, onRetry }) => {
  return (
    <div
      className="flex items-center gap-3 p-3.5 rounded-[18px]"
      style={{
        backgroundColor: 'var(--error-container)',
        color: 'var(--on-error-container)',
      }}
    >
      <AlertCircle size={20} className="shrink-0" />
      <p className="text-[12px] leading-snug flex-1">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="text-[13px] font-semibold px-2.5 py-1 rounded-lg cursor-pointer hover:opacity-80"
        >
          Retry
        </button>
      )}
    </div>
  );
};

interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

export function SegmentedSwitch<T extends string>({
  options,
  value,
  onChange,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div
      className="grid w-full p-1 rounded-[20px]"
      style={{
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
        border: '1px solid var(--outline)',
        backgroundColor: 'var(--surface)',
      }}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className="flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-[16px] text-[13px] font-semibold cursor-pointer transition-colors"
            style={{
              backgroundColor: selected ? 'var(--primary-container)' : 'transparent',
              color: selected ? 'var(--on-primary-container)' : 'var(--on-surface-variant)',
            }}
          >
            {opt.icon}
            <span className="truncate">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

interface BottomSheetModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export const BottomSheetModal: React.FC<BottomSheetModalProps> = ({
  open,
  onClose,
  title,
  children,
}) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-[480px] max-h-[90vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] p-5 pb-7 shadow-xl"
        style={{
          backgroundColor: 'var(--surface)',
          color: 'var(--on-surface)',
          border: '1px solid var(--outline)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full mx-auto mb-4 opacity-40" style={{ backgroundColor: 'var(--on-surface-variant)' }} />
        {title && (
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-editorial text-[20px] font-semibold">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full cursor-pointer hover:opacity-75"
              style={{ color: 'var(--on-surface-variant)' }}
              aria-label="Close"
            >
              <X size={20} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
};

// --- GEODESIC MAP CANVAS PAINTER ---

export interface Point2D {
  x: number;
  y: number;
}

export function projectPartnerPoints(params: {
  width: number;
  height: number;
  myLoc: PartnerLocation | null;
  partnerLoc: PartnerLocation | null;
  panOffset: Point2D;
}): { myPos: Point2D | null; partnerPos: Point2D | null } {
  const { width, height, myLoc, partnerLoc, panOffset } = params;
  if (!myLoc && !partnerLoc) {
    return { myPos: null, partnerPos: null };
  }
  if (myLoc && !partnerLoc) {
    return {
      myPos: { x: width * 0.5 + panOffset.x, y: height * 0.48 + panOffset.y },
      partnerPos: null,
    };
  }
  if (!myLoc && partnerLoc) {
    return {
      myPos: null,
      partnerPos: { x: width * 0.5 + panOffset.x, y: height * 0.48 + panOffset.y },
    };
  }

  const a = myLoc!;
  const b = partnerLoc!;
  const minLat = Math.min(a.lat, b.lat);
  const maxLat = Math.max(a.lat, b.lat);
  const minLng = Math.min(a.lng, b.lng);
  const maxLng = Math.max(a.lng, b.lng);
  const latSpan = Math.max(maxLat - minLat, 0.02);
  const lngSpan = Math.max(maxLng - minLng, 0.02);

  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const project = (loc: PartnerLocation): Point2D => {
    const nx = clamp01((loc.lng - minLng) / lngSpan);
    const ny = 1 - clamp01((loc.lat - minLat) / latSpan);
    return {
      x: width * (0.24 + nx * 0.52) + panOffset.x,
      y: height * (0.31 + ny * 0.38) + panOffset.y,
    };
  };

  const p1 = project(a);
  const p2 = project(b);
  const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
  if (dist < 48) {
    return {
      myPos: { x: width * 0.42 + panOffset.x, y: height * 0.44 + panOffset.y },
      partnerPos: { x: width * 0.58 + panOffset.x, y: height * 0.56 + panOffset.y },
    };
  }
  return { myPos: p1, partnerPos: p2 };
}

interface GeodesicMapCanvasProps {
  width: number;
  height: number;
  coastalStyle: boolean;
  resolvedDark: boolean;
  myPoint: Point2D | null;
  partnerPoint: Point2D | null;
  panOffset: Point2D;
}

const ISLANDS: Array<Array<[number, number]>> = [
  // North-west archipelago landmass
  [
    [0.08, 0.24],
    [0.28, 0.16],
    [0.46, 0.25],
    [0.5, 0.42],
    [0.37, 0.56],
    [0.18, 0.52],
    [0.06, 0.38],
  ],
  // North-east coastal island
  [
    [0.6, 0.08],
    [0.95, 0.1],
    [1.02, 0.34],
    [0.84, 0.42],
    [0.62, 0.32],
    [0.54, 0.2],
  ],
  // Central island ribbon
  [
    [0.47, 0.4],
    [0.62, 0.36],
    [0.66, 0.5],
    [0.54, 0.57],
    [0.44, 0.5],
  ],
  // South-east peninsula landmass
  [
    [0.48, 0.62],
    [0.88, 0.56],
    [1.06, 0.72],
    [0.96, 0.96],
    [0.58, 0.94],
    [0.36, 0.84],
    [0.42, 0.72],
  ],
  // South-west smaller island
  [
    [0.04, 0.78],
    [0.26, 0.74],
    [0.34, 0.88],
    [0.16, 0.96],
    [0.02, 0.9],
  ],
];

export const GeodesicMapCanvas: React.FC<GeodesicMapCanvasProps> = ({
  width,
  height,
  coastalStyle,
  resolvedDark,
  myPoint,
  partnerPoint,
  panOffset,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width <= 0 || height <= 0) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const styles = getComputedStyle(document.documentElement);
    const getVar = (name: string) => styles.getPropertyValue(name).trim();

    const water = coastalStyle ? getVar('--map-water-coastal') : getVar('--map-water-editorial');
    const land = coastalStyle ? getVar('--map-land-coastal') : getVar('--map-land-editorial');
    const landStroke = coastalStyle
      ? getVar('--map-land-stroke-coastal')
      : getVar('--map-land-stroke-editorial');
    const arcColor = coastalStyle ? getVar('--gps-pulse') : getVar('--primary');

    // 1. Ocean / Paper background
    ctx.fillStyle = water;
    ctx.fillRect(0, 0, width, height);

    // 2. Graticule lines
    ctx.save();
    ctx.strokeStyle = landStroke;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1;
    const step = 72;
    const mod = (n: number, m: number) => ((n % m) + m) % m;
    for (let x = mod(panOffset.x, step); x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = mod(panOffset.y, step); y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Archipelago landmasses
    for (const pts of ISLANDS) {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const px = width * pts[i][0] + panOffset.x * 0.45;
        const py = height * pts[i][1] + panOffset.y * 0.45;
        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          const prevX = width * pts[i - 1][0] + panOffset.x * 0.45;
          const prevY = height * pts[i - 1][1] + panOffset.y * 0.45;
          ctx.quadraticCurveTo(prevX, prevY, (prevX + px) / 2, (prevY + py) / 2);
        }
      }
      ctx.closePath();
      ctx.fillStyle = land;
      ctx.fill();
      ctx.save();
      ctx.strokeStyle = landStroke;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Dashed curved geodesic arc between partners
    if (myPoint && partnerPoint) {
      const a = myPoint;
      const b = partnerPoint;
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const ctrlX = midX - dy * 0.14;
      const ctrlY = midY + dx * 0.14 - Math.min(28, dist * 0.06);

      ctx.save();
      ctx.strokeStyle = arcColor;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(ctrlX, ctrlY, b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }
  }, [width, height, coastalStyle, resolvedDark, myPoint, partnerPoint, panOffset]);

  return (
    <canvas
      ref={canvasRef}
      className="block w-full h-full"
      style={{ width, height }}
    />
  );
};
