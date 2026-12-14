import React from 'react';

export interface OurlyIconProps {
  size?: number;
  active?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Ourly Brand Mark — interlocking warm cream & blush hearts inside a Terracotta Rose emblem.
 */
export const OurlyBrandMark: React.FC<{ size?: number; className?: string }> = ({
  size = 40,
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="ourlyMarkGrad" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="var(--primary)" />
        <stop offset="100%" stopColor="color-mix(in srgb, var(--primary) 82%, #3A1622)" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#ourlyMarkGrad)" />
    <rect
      x="3"
      y="3"
      width="58"
      height="58"
      rx="17"
      stroke="var(--primary-container)"
      strokeOpacity="0.45"
      strokeWidth="1.5"
    />
    <path
      d="M27.2 44.5C27.2 44.5 14 35.8 14 25.4C14 20.6 17.7 17 22.1 17C24.8 17 27.1 18.4 28.4 20.5C29.7 18.4 32 17 34.7 17C39.1 17 42.8 20.6 42.8 25.4C42.8 31.1 38.2 36.7 33.4 40.5"
      fill="#FFFDFB"
      fillOpacity="0.16"
      stroke="#FFFDFB"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M36.8 46.8C36.8 46.8 50 38.1 50 27.7C50 22.9 46.3 19.3 41.9 19.3C39.2 19.3 36.9 20.7 35.6 22.8C34.3 20.7 32 19.3 29.3 19.3C24.9 19.3 21.2 22.9 21.2 27.7C21.2 34.3 28.4 40.8 36.8 46.8Z"
      fill="#FADCE2"
      fillOpacity="0.3"
      stroke="#FADCE2"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/* ── Main Navigation Icons (with active duotone state) ── */

export const OurlyMapCompassIcon: React.FC<OurlyIconProps> = ({
  size = 22,
  active = false,
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <circle
      cx="12"
      cy="12"
      r="9"
      fill="currentColor"
      fillOpacity={active ? 0.22 : 0.08}
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <path
      d="M15.8 8.2L13.7 13.7L8.2 15.8L10.3 10.3L15.8 8.2Z"
      fill="currentColor"
      fillOpacity={active ? 0.45 : 0.16}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="1.25" fill="currentColor" />
  </svg>
);

export const OurlyUsHeartsIcon: React.FC<OurlyIconProps> = ({
  size = 22,
  active = false,
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M9.6 18.2C6.4 15.8 3.2 13 3.2 9.4C3.2 7.2 4.9 5.6 6.9 5.6C8.1 5.6 9.2 6.2 9.8 7.2C10.4 6.2 11.5 5.6 12.7 5.6C14.7 5.6 16.4 7.2 16.4 9.4"
      fill="currentColor"
      fillOpacity={active ? 0.2 : 0.08}
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14.3 20.1C14.3 20.1 20.8 15.9 20.8 11.3C20.8 9.2 19.1 7.6 17.2 7.6C16 7.6 14.9 8.2 14.3 9.2C13.7 8.2 12.6 7.6 11.4 7.6C9.5 7.6 7.8 9.2 7.8 11.3C7.8 14.4 10.9 17.4 14.3 20.1Z"
      fill="currentColor"
      fillOpacity={active ? 0.34 : 0.12}
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const OurlyChatHeartIcon: React.FC<OurlyIconProps> = ({
  size = 22,
  active = false,
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M12 3.5C7.1 3.5 3.3 7 3.3 11.4C3.3 13.4 4.1 15.2 5.4 16.6L4.3 20.2L8.3 18.8C9.4 19.2 10.7 19.4 12 19.4C16.9 19.4 20.7 15.9 20.7 11.4C20.7 7 16.9 3.5 12 3.5Z"
      fill="currentColor"
      fillOpacity={active ? 0.22 : 0.08}
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12 14.3C12 14.3 9.1 12.4 9.1 10.4C9.1 9.5 9.8 8.8 10.6 8.8C11.2 8.8 11.7 9.1 12 9.6C12.3 9.1 12.8 8.8 13.4 8.8C14.2 8.8 14.9 9.5 14.9 10.4C14.9 12.4 12 14.3 12 14.3Z"
      fill="currentColor"
      fillOpacity={active ? 0.85 : 0.45}
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const OurlySharedJournalIcon: React.FC<OurlyIconProps> = ({
  size = 22,
  active = false,
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M5.5 4.5C5.5 3.67 6.17 3 7 3H17.5C18.33 3 19 3.67 19 4.5V19.5C19 20.33 18.33 21 17.5 21H7C6.17 21 5.5 20.33 5.5 19.5V4.5Z"
      fill="currentColor"
      fillOpacity={active ? 0.2 : 0.08}
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M12.5 3V10.5L14.75 9L17 10.5V3"
      fill="currentColor"
      fillOpacity={active ? 0.55 : 0.25}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M8.5 3V21" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M11 14.5H16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M11 17.5H14.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/* ── Editorial Feature & Action Icons ── */

export const OurlyHeartIcon: React.FC<OurlyIconProps & { filled?: boolean }> = ({
  size = 20,
  filled = false,
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M12 20.2C12 20.2 4 15.1 4 9.5C4 6.8 6.1 4.7 8.6 4.7C10.1 4.7 11.4 5.5 12 6.7C12.6 5.5 13.9 4.7 15.4 4.7C17.9 4.7 20 6.8 20 9.5C20 15.1 12 20.2 12 20.2Z"
      fill="currentColor"
      fillOpacity={filled ? 0.92 : 0.2}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const OurlyFlameIcon: React.FC<OurlyIconProps> = ({ size = 16, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M12.4 2.8C12.4 2.8 18.2 7.2 18.2 13.3C18.2 17.1 15.4 20.5 12 20.5C8.6 20.5 5.8 17.1 5.8 13.3C5.8 10.6 7.3 8.3 8.9 6.8C8.9 8.6 9.8 9.8 10.9 10.2C10.6 7.4 11.6 4.7 12.4 2.8Z"
      fill="currentColor"
      fillOpacity="0.28"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12 17.8C10.6 17.8 9.6 16.7 9.6 15.2C9.6 13.7 11.2 12.3 12 11.5C12.8 12.3 14.4 13.7 14.4 15.2C14.4 16.7 13.4 17.8 12 17.8Z"
      fill="currentColor"
      fillOpacity="0.65"
    />
  </svg>
);

export const OurlyBellIcon: React.FC<OurlyIconProps> = ({ size = 21, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M18 15.5V10.5C18 7.2 15.3 4.5 12 4.5C8.7 4.5 6 7.2 6 10.5V15.5L4.3 17.4C4 17.7 4.2 18.2 4.7 18.2H19.3C19.8 18.2 20 17.7 19.7 17.4L18 15.5Z"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M10 20.2C10.5 21 11.2 21.4 12 21.4C12.8 21.4 13.5 21 14 20.2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    <circle cx="12" cy="3.2" r="1.1" fill="currentColor" />
  </svg>
);

export const OurlySettingsIcon: React.FC<OurlyIconProps> = ({ size = 21, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M10.4 3.4L13.6 3.4L14.2 5.7C14.9 5.9 15.5 6.3 16.1 6.7L18.4 6L20 8.8L18.3 10.5C18.4 11 18.4 11.5 18.4 12C18.4 12.5 18.4 13 18.3 13.5L20 15.2L18.4 18L16.1 17.3C15.5 17.7 14.9 18.1 14.2 18.3L13.6 20.6H10.4L9.8 18.3C9.1 18.1 8.5 17.7 7.9 17.3L5.6 18L4 15.2L5.7 13.5C5.6 13 5.6 12.5 5.6 12C5.6 11.5 5.6 11 5.7 10.5L4 8.8L5.6 6L7.9 6.7C8.5 6.3 9.1 5.9 9.8 5.7L10.4 3.4Z"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.7" />
  </svg>
);

export const OurlyCameraIcon: React.FC<OurlyIconProps> = ({ size = 22, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M4 8.8C4 7.7 4.9 6.8 6 6.8H8L9.4 4.8C9.7 4.3 10.2 4 10.8 4H13.2C13.8 4 14.3 4.3 14.6 4.8L16 6.8H18C19.1 6.8 20 7.7 20 8.8V17.4C20 18.5 19.1 19.4 18 19.4H6C4.9 19.4 4 18.5 4 17.4V8.8Z"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="13" r="3.4" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.7" />
    <circle cx="16.8" cy="9.8" r="0.9" fill="currentColor" />
  </svg>
);

export const OurlyGpsIcon: React.FC<OurlyIconProps & { locked?: boolean }> = ({
  size = 20,
  locked = false,
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <circle
      cx="12"
      cy="12"
      r="6.2"
      fill="currentColor"
      fillOpacity={locked ? 0.22 : 0.12}
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <circle cx="12" cy="12" r="2.2" fill="currentColor" />
    <path d="M12 2.8V5.5M12 18.5V21.2M2.8 12H5.5M18.5 12H21.2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

export const OurlyLayersIcon: React.FC<OurlyIconProps> = ({ size = 20, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M12 4L20 8.5L12 13L4 8.5L12 4Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M4.5 12.8L12 17L19.5 12.8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4.5 16.5L12 20.6L19.5 16.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const OurlyMilestoneCakeIcon: React.FC<OurlyIconProps> = ({ size = 22, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M4.5 13.5C4.5 12.1 5.6 11 7 11H17C18.4 11 19.5 12.1 19.5 13.5V19C19.5 19.8 18.8 20.5 18 20.5H6C5.2 20.5 4.5 19.8 4.5 19V13.5Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path d="M4.8 15C6 16.2 7.4 16.2 8.6 15C9.8 13.8 11 13.8 12 15C13 16.2 14.2 16.2 15.4 15C16.6 13.8 18 13.8 19.2 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M12 7.5V11" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    <path
      d="M12 3.2C12 3.2 13.7 4.7 13.7 6C13.7 6.9 12.9 7.6 12 7.6C11.1 7.6 10.3 6.9 10.3 6C10.3 4.7 12 3.2 12 3.2Z"
      fill="currentColor"
      fillOpacity="0.6"
      stroke="currentColor"
      strokeWidth="1.3"
    />
  </svg>
);

export const OurlyWatchFilmIcon: React.FC<OurlyIconProps> = ({ size = 22, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <rect
      x="3.5"
      y="5"
      width="17"
      height="14"
      rx="3.2"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <path d="M7.5 5V19M16.5 5V19M3.5 9.5H7.5M3.5 14.5H7.5M16.5 9.5H20.5M16.5 14.5H20.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M10.7 9.8L14.2 12L10.7 14.2V9.8Z" fill="currentColor" />
  </svg>
);

export const OurlySparklesIcon: React.FC<OurlyIconProps> = ({ size = 22, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M11 3.5L12.7 8.3L17.5 10L12.7 11.7L11 16.5L9.3 11.7L4.5 10L9.3 8.3L11 3.5Z"
      fill="currentColor"
      fillOpacity="0.28"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M17.5 14L18.4 16.6L21 17.5L18.4 18.4L17.5 21L16.6 18.4L14 17.5L16.6 16.6L17.5 14Z"
      fill="currentColor"
      fillOpacity="0.55"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const OurlyPlanCalendarIcon: React.FC<OurlyIconProps> = ({ size = 20, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <rect
      x="3.5"
      y="5"
      width="17"
      height="15.5"
      rx="3.2"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <path d="M3.5 9.8H20.5" stroke="currentColor" strokeWidth="1.7" />
    <path d="M8 3.2V6.4M16 3.2V6.4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    <path d="M9.3 14.8L11.2 16.7L15 12.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const OurlyLoveNoteIcon: React.FC<OurlyIconProps> = ({ size = 20, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <rect
      x="3.5"
      y="5"
      width="17"
      height="14"
      rx="3"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <path d="M4.5 7L12 12.5L19.5 7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="12" cy="13.2" r="1.4" fill="currentColor" />
  </svg>
);

export const OurlyMemoriesAlbumIcon: React.FC<OurlyIconProps> = ({ size = 20, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <rect
      x="3.5"
      y="4"
      width="17"
      height="16"
      rx="3.2"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <path d="M4.5 16.5L9.2 11.8L12.6 15.2L15.4 12.4L19.5 16.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="9.2" cy="8.6" r="1.5" fill="currentColor" fillOpacity="0.65" />
  </svg>
);

export const OurlyPinSpotIcon: React.FC<OurlyIconProps> = ({ size = 20, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M12 21C12 21 18.5 15.4 18.5 10.2C18.5 6.6 15.6 3.7 12 3.7C8.4 3.7 5.5 6.6 5.5 10.2C5.5 15.4 12 21 12 21Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="10.2" r="2.4" fill="currentColor" fillOpacity="0.55" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);

export const OurlySendIcon: React.FC<OurlyIconProps> = ({ size = 18, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M20.4 4.2L10.3 14.3"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M20.4 4.2L14 20.2L10.3 14.3L4.4 10.6L20.4 4.2Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const OurlyKeyIcon: React.FC<OurlyIconProps> = ({ size = 18, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <circle
      cx="8.5"
      cy="12"
      r="4.2"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <path d="M12.7 12H20.5M17.5 12V15M20 12V14.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

export const OurlySmileMoodIcon: React.FC<OurlyIconProps> = ({ size = 19, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <circle
      cx="12"
      cy="12"
      r="8.5"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <circle cx="9.2" cy="10.2" r="1" fill="currentColor" />
    <circle cx="14.8" cy="10.2" r="1" fill="currentColor" />
    <path d="M8.8 14.2C9.6 15.5 10.7 16.1 12 16.1C13.3 16.1 14.4 15.5 15.2 14.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export const OurlyBucketListIcon: React.FC<OurlyIconProps> = ({ size = 24, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <rect
      x="3.5"
      y="4"
      width="17"
      height="16"
      rx="3.2"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <path d="M7.5 9.2L9 10.7L11.5 8.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M13.5 9.5H17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M7.5 14.7L9 16.2L11.5 13.7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M13.5 15H17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);
