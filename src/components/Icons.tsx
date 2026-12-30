import React from 'react';
import type { AppId } from '../core/types';

interface IconProps {
  size?: number;
  className?: string;
}

export const CurveOSLogo: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M23.5 9.2A10 10 0 1 0 23.5 22.8"
      stroke="#F4F8FB"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M11 16C11 13.2 13.8 11 17.5 11C21.2 11 24 12.6 25.6 14.3"
      stroke="#8CE0F0"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="25.5" cy="14.5" r="2.1" fill="#8CE0F0" />
  </svg>
);

export const AppIcon: React.FC<{ appId: AppId; size?: number }> = ({ appId, size = 28 }) => {
  switch (appId) {
    case 'firefox':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="12" fill="rgba(22, 42, 74, 0.85)" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
          <path d="M23.2 10.6C21.8 8.3 18.8 7 15.6 7.5C11.4 8.2 8.4 12 8.9 16.4C9.4 20.8 13.2 24 17.6 23.5C21.5 23.1 24.4 19.8 24.2 15.8C24.1 14 22.7 12.7 21 12.6C19.2 12.5 17.7 13.7 17.5 15.4C17.4 16.6 18.3 17.6 19.4 17.7" stroke="#FF9B42" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="15.8" cy="16.2" r="3.6" fill="#5CB7F5" />
        </svg>
      );
    case 'images':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="4" y="6" width="24" height="20" rx="4.5" fill="rgba(22, 48, 56, 0.86)" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" />
          <circle cx="11.5" cy="12.5" r="2.2" fill="#F2CE8A" />
          <path d="M6.5 23L13 15.8L17.6 20.4L21.2 16.6L25.5 23H6.5Z" fill="#7CD6A8" fillOpacity="0.88" />
        </svg>
      );
    case 'youtube':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="4" y="7.5" width="24" height="17" rx="5" fill="#D9453A" stroke="rgba(255,255,255,0.32)" strokeWidth="1.1" />
          <path d="M13.5 12.2L20.5 16L13.5 19.8V12.2Z" fill="#FFFFFF" />
        </svg>
      );
    case 'store':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="5" y="9" width="22" height="18" rx="4" fill="rgba(24, 52, 68, 0.88)" stroke="rgba(140,224,240,0.65)" strokeWidth="1.2" />
          <path d="M11.5 9V7.8C11.5 5.7 13.5 4.2 16 4.2C18.5 4.2 20.5 5.7 20.5 7.8V9" stroke="#F4F8FB" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M12.5 16.5H19.5M16 13V20" stroke="#8CE0F0" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'steam':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="12" fill="rgba(21, 41, 66, 0.9)" stroke="rgba(255,255,255,0.32)" strokeWidth="1.2" />
          <circle cx="20.5" cy="12" r="3.4" stroke="#E8F2FC" strokeWidth="1.8" />
          <circle cx="20.5" cy="12" r="1.4" fill="#8CE0F0" />
          <circle cx="12.2" cy="19.6" r="2.7" stroke="#E8F2FC" strokeWidth="1.8" />
          <path d="M14.2 18L18.1 14.1M6.4 16.2L9.8 18.2" stroke="#E8F2FC" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'file-manager':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M4.5 9.5C4.5 8.1 5.6 7 7 7H12.5L15 9.8H25C26.4 9.8 27.5 10.9 27.5 12.3V22.5C27.5 23.9 26.4 25 25 25H7C5.6 25 4.5 23.9 4.5 22.5V9.5Z" fill="rgba(216, 173, 102, 0.88)" stroke="rgba(255,255,255,0.34)" strokeWidth="1.1" />
          <path d="M4.5 13.5H27.5" stroke="rgba(16, 22, 28, 0.35)" strokeWidth="1.2" />
        </svg>
      );
    case 'jiohotstar':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="4" y="4" width="24" height="24" rx="6" fill="rgba(20, 62, 108, 0.92)" stroke="rgba(140,224,240,0.48)" strokeWidth="1.2" />
          <path d="M16 7.5L18.1 13.3L24.2 13.5L19.4 17.2L21.1 23.1L16 19.7L10.9 23.1L12.6 17.2L7.8 13.5L13.9 13.3L16 7.5Z" fill="#7CD8F5" />
        </svg>
      );
    case 'settings':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="11.5" fill="rgba(28, 38, 50, 0.86)" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" />
          <circle cx="16" cy="16" r="4" stroke="#8CE0F0" strokeWidth="2" />
          <path d="M16 7.8V10.2M16 21.8V24.2M7.8 16H10.2M21.8 16H24.2M10.2 10.2L11.9 11.9M20.1 20.1L21.8 21.8M21.8 10.2L20.1 11.9M11.9 20.1L10.2 21.8" stroke="#F4F8FB" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
};

export const SysIcon = {
  Wifi: ({ size = 14 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M2 8.5a16 16 0 0 1 20 0" />
      <path d="M5.5 12.5a11 11 0 0 1 13 0" />
      <path d="M9 16.5a6 6 0 0 1 6 0" />
      <circle cx="12" cy="19.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  Bluetooth: ({ size = 14 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 7l10 10-5 4V3l5 4L7 17" />
    </svg>
  ),
  Volume: ({ size = 14, muted = false }: IconProps & { muted?: boolean }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5L6 9H3v6h3l5 4V5z" />
      {muted ? (
        <>
          <line x1="21" y1="9" x2="15" y2="15" />
          <line x1="15" y1="9" x2="21" y2="15" />
        </>
      ) : (
        <>
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 5.5a9 9 0 0 1 0 13" />
        </>
      )}
    </svg>
  ),
  Sun: ({ size = 14 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ),
  Sliders: ({ size = 14 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
      <circle cx="8" cy="6" r="2" fill="#0e1620" />
      <circle cx="16" cy="12" r="2" fill="#0e1620" />
      <circle cx="11" cy="18" r="2" fill="#0e1620" />
    </svg>
  ),
  AR: ({ size = 14 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3" />
      <polygon points="12 8 16 10.5 16 14.5 12 17 8 14.5 8 10.5 12 8" />
    </svg>
  ),
  VR: ({ size = 14 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9.5A2.5 2.5 0 0 1 5.5 7h13A2.5 2.5 0 0 1 21 9.5v5a2.5 2.5 0 0 1-2.5 2.5h-3.2L12 13.5 8.7 17H5.5A2.5 2.5 0 0 1 3 14.5v-5z" />
      <circle cx="8" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="16" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  ),
  Sports: ({ size = 14 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 4h12v5a6 6 0 0 1-12 0V4z" />
      <path d="M6 6H3v2a3 3 0 0 0 3 3M18 6h3v2a3 3 0 0 1-3 3" />
      <path d="M12 15v4M8 20h8" />
    </svg>
  ),
  Home: ({ size = 14 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5.5 9.5V20h13V9.5" />
    </svg>
  ),
  Settings: ({ size = 14 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" />
    </svg>
  ),
  Close: ({ size = 12 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
  ),
  Minimize: ({ size = 12 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  Maximize: ({ size = 11 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="5" y="5" width="14" height="14" rx="2" />
    </svg>
  ),
  Folder: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="rgba(218, 178, 108, 0.85)" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2">
      <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v9A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5v-11z" />
    </svg>
  ),
  File: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="rgba(180, 210, 232, 0.25)" stroke="rgba(255,255,255,0.65)" strokeWidth="1.3">
      <path d="M6 3h8l4 4v14H6V3z" />
      <path d="M14 3v4h4" />
    </svg>
  ),
  Camera: ({ size = 14 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8h3l2-3h6l2 3h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z" />
      <circle cx="12" cy="14" r="3" />
    </svg>
  ),
  ExternalLink: ({ size = 12 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 4h6v6M20 4L10 14M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  ),
  Hand: ({ size = 14 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v9M9 11V6M15 11V7M18 12v4a6 6 0 0 1-12 0v-2l2-1" />
    </svg>
  ),
  Refresh: ({ size = 13 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
      <polyline points="21 3 21 8 16 8" />
    </svg>
  ),
  Fullscreen: ({ size = 13 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  ),
};
