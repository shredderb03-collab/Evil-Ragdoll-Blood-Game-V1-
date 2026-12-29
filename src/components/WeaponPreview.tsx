import React from 'react';
import { ELEMENT_META } from '../game/data';
import type { FighterCard } from '../game/types';

/**
 * Handcrafted miniature SVG weapon silhouette rendered on collectible cards and
 * inside the 3D unboxing reveal. Mirrors the in-game canvas weapon geometry.
 */
export function WeaponArt({ card, className = 'w-full h-24' }: { card: FighterCard; className?: string }) {
  const el = ELEMENT_META[card.element];
  const steel = card.element === 'none' ? '#cbd5e1' : el.color;

  return (
    <svg viewBox="0 0 180 76" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`g_${card.id}`} cx="50%" cy="50%" r="52%">
          <stop offset="0%" stopColor={card.element === 'none' ? card.color : el.color} stopOpacity="0.34" />
          <stop offset="100%" stopColor="#05080e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`b_${card.id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="50%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor={steel} />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="180" height="76" fill={`url(#g_${card.id})`} />

      <g transform="translate(90 38) rotate(-14)">
        {card.weapon === 'sword' && (
          <>
            <circle cx="-54" cy="0" r="5" fill="#d97706" />
            <rect x="-49" y="-3.2" width="24" height="6.4" rx="1" fill="#3b2416" />
            <rect x="-25" y="-14" width="6" height="28" rx="2" fill="#f59e0b" />
            <polygon points="-19,-6 48,-4.5 64,0 48,4.5 -19,6" fill={`url(#b_${card.id})`} />
            <line x1="-15" y1="0" x2="36" y2="0" stroke="rgba(15,23,42,0.5)" strokeWidth="2" />
          </>
        )}
        {card.weapon === 'axe' && (
          <>
            <rect x="-56" y="-3.5" width="96" height="7" rx="2" fill="#5c2d12" />
            <rect x="20" y="-5" width="14" height="10" fill="#334155" />
            <path d="M22,-5 Q40,-24 54,-26 Q62,0 54,26 Q38,18 22,5 Z" fill={`url(#b_${card.id})`} />
            <path d="M53,-25 Q61,0 53,25" stroke="#ffffff" strokeWidth="1.8" fill="none" />
          </>
        )}
        {card.weapon === 'mace' && (
          <>
            <rect x="-54" y="-3.2" width="84" height="6.4" rx="1.5" fill="#5c2d12" />
            <rect x="20" y="-5" width="8" height="10" fill="#d97706" />
            <circle cx="40" cy="0" r="11" fill="#334155" />
            {[0, 60, 120, 180, 240, 300].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <polygon
                  key={deg}
                  points={`${40 + Math.cos(rad - 0.35) * 9},${Math.sin(rad - 0.35) * 9} ${40 + Math.cos(rad) * 19},${Math.sin(rad) * 19} ${40 + Math.cos(rad + 0.35) * 9},${Math.sin(rad + 0.35) * 9}`}
                  fill={`url(#b_${card.id})`}
                />
              );
            })}
          </>
        )}
        {card.weapon === 'hammer' && (
          <>
            <rect x="-60" y="-4" width="102" height="8" rx="2" fill="#5c2d12" />
            <rect x="22" y="-21" width="28" height="42" rx="3" fill="#334155" stroke={steel} strokeWidth="1.5" />
            <rect x="22" y="-23" width="28" height="5" fill="#e2e8f0" />
            <rect x="22" y="18" width="28" height="5" fill="#e2e8f0" />
            <rect x="33" y="-17" width="6" height="34" fill="#f59e0b" />
          </>
        )}
        {card.weapon === 'dagger' && (
          <>
            <rect x="-42" y="-3" width="22" height="6" rx="1" fill="#27272a" />
            <rect x="-20" y="-9" width="4" height="18" fill="#f59e0b" />
            <polygon points="-16,-4.2 38,0 -16,4.2" fill={`url(#b_${card.id})`} />
          </>
        )}
        {(card.weapon === 'spear' || card.weapon === 'thrower') && (
          <>
            <rect x="-68" y="-2.6" width="114" height="5.2" rx="1" fill="#5c2d12" />
            <rect x="38" y="-3.8" width="10" height="7.6" fill="#d97706" />
            {card.weapon === 'spear' && (
              <polygon points="44,3.5 22,13 30,3.5" fill={card.color} />
            )}
            <polygon points="46,-6.5 72,0 46,6.5" fill={`url(#b_${card.id})`} />
          </>
        )}
        {card.weapon === 'archer' && (
          <>
            <path d="M-24,-24 Q14,-10 10,0 Q14,10 -24,24" stroke="#92400e" strokeWidth="5.5" fill="none" strokeLinecap="round" />
            <line x1="-24" y1="-23" x2="-30" y2="0" stroke="rgba(241,245,249,0.78)" strokeWidth="1.4" />
            <line x1="-24" y1="23" x2="-30" y2="0" stroke="rgba(241,245,249,0.78)" strokeWidth="1.4" />
            <line x1="-30" y1="0" x2="36" y2="0" stroke="#d97706" strokeWidth="2.5" />
            <polygon points="44,0 32,-4.2 32,4.2" fill={steel} />
          </>
        )}
      </g>
    </svg>
  );
}
