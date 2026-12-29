import React from 'react';
import type { ElementType, WeaponType } from '../game/types';

interface IconProps {
  className?: string;
}

export function WeaponIcon({ type, className = 'w-4 h-4' }: { type: WeaponType } & IconProps) {
  switch (type) {
    case 'sword':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 4L9 14" />
          <path d="M15 4h4v4" />
          <path d="M7 12l5 5" />
          <path d="M8.5 15.5L5 19" />
          <circle cx="4.5" cy="19.5" r="1" fill="currentColor" />
        </svg>
      );
    case 'axe':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 19L17 7" />
          <path d="M12.5 5.5c3.5-1.5 7 1 8 4.5-2.5 2-5.5 3.5-8 2l-1-6.5z" />
        </svg>
      );
    case 'mace':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 19L13.5 10.5" />
          <circle cx="16.5" cy="7.5" r="3.2" />
          <path d="M16.5 2.5v1.8M21.5 7.5h-1.8M20 4l-1.2 1.2M13 4l1.2 1.2M20 11l-1.2-1.2" />
        </svg>
      );
    case 'hammer':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 19L14 10" />
          <rect x="11.5" y="4" width="8.5" height="6.5" rx="1" transform="rotate(45 15.75 7.25)" />
        </svg>
      );
    case 'dagger':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18.5 5.5L10.5 13.5" />
          <path d="M9 12l3 3" />
          <path d="M9.5 14.5L6 18" />
        </svg>
      );
    case 'spear':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 20L17.5 6.5" />
          <path d="M20 4l-4.5 1.2 3.3 3.3L20 4z" fill="currentColor" />
        </svg>
      );
    case 'thrower':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 16L18 7" />
          <path d="M21 5l-5 1.5 2 3.2L21 5z" fill="currentColor" />
          <path d="M5.5 14.5L4 12M5.5 14.5L8 16" />
        </svg>
      );
    case 'archer':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 19C6 10.5 10.5 6 19 6" />
          <path d="M6 19L19 6" />
          <path d="M14.5 6h4.5v4.5" />
        </svg>
      );
  }
}

export function ElementIcon({ type, className = 'w-4 h-4' }: { type: ElementType } & IconProps) {
  switch (type) {
    case 'necromancy':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="10" r="6" />
          <path d="M9 15.5V19h6v-3.5" />
          <circle cx="9.8" cy="10.2" r="1.2" fill="currentColor" />
          <circle cx="14.2" cy="10.2" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'fire':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3c2 3.2 5.5 5.4 5.5 10a5.5 5.5 0 0 1-11 0c0-2.6 1.4-4.7 3-6.4-.2 2 .9 3.2 2.2 3.2C11.7 7.2 12.2 5.2 12 3z" />
        </svg>
      );
    case 'ice':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1" />
        </svg>
      );
    case 'water':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z" />
          <path d="M9.5 15.5a3 3 0 0 0 3 2.5" />
        </svg>
      );
    case 'sand':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 16c3-3 6-3 9 0s6 3 9 0" />
          <path d="M3 11c3-3 6-3 9 0s6 3 9 0" />
          <path d="M7 6h10" />
        </svg>
      );
    case 'telekinesis':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
          <ellipse cx="12" cy="12" rx="9" ry="4" />
          <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(120 12 12)" />
        </svg>
      );
    default:
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
        </svg>
      );
  }
}

export function CrateIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3l8.5 4.5v9L12 21l-8.5-4.5v-9L12 3z" />
      <path d="M3.5 7.5L12 12l8.5-4.5M12 12v9" />
      <path d="M8 9.8v3.5" />
    </svg>
  );
}
