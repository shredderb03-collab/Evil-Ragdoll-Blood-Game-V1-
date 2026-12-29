import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Droplets, Flame, Shield } from 'lucide-react';
import { AudioEngine } from '../game/audio';
import { ELEMENT_META, getCardScaledStats, RARITY_META, WEAPON_SPECS } from '../game/data';
import type { UnboxingResult } from '../game/types';
import { CrateIcon, ElementIcon } from './Icons';
import { WeaponArt } from './WeaponPreview';

interface CrateUnboxOverlayProps {
  result: UnboxingResult;
  onClose: () => void;
  onOpenAnother: () => void;
  canAffordAnother: boolean;
}

type Phase = 'shake' | 'burst' | 'reveal';

export function CrateUnboxOverlay({
  result,
  onClose,
  onOpenAnother,
  canAffordAnother,
}: CrateUnboxOverlayProps) {
  const [phase, setPhase] = useState<Phase>('shake');
  const [flipped, setFlipped] = useState(false);

  const rarity = RARITY_META[result.card.rarity];
  const element = ELEMENT_META[result.card.element];
  const isHighTier =
    result.card.rarity === 'Epic' || result.card.rarity === 'Legendary';
  const stats = getCardScaledStats(result.card, result.newLevel);

  useEffect(() => {
    setPhase('shake');
    setFlipped(false);
    AudioEngine.crateShake();

    const t1 = window.setTimeout(() => {
      setPhase('burst');
      AudioEngine.crateOpen(isHighTier);
    }, 1150);

    const t2 = window.setTimeout(() => {
      setPhase('reveal');
    }, 1520);

    const t3 = window.setTimeout(() => {
      setFlipped(true);
    }, 1820);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [result, isHighTier]);

  const burstColor = result.card.element !== 'none' ? element.color : rarity.color;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-4 backdrop-blur-md">
      {/* Ambient Radial Glow & Rays behind reveal */}
      {(phase === 'burst' || phase === 'reveal') && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="anim-ray-pulse h-[520px] w-[520px] rounded-full opacity-40 blur-3xl"
            style={{ background: burstColor }}
          />
          {phase === 'burst' && (
            <div
              className="anim-burst-ring absolute h-48 w-48 rounded-full border-4"
              style={{ borderColor: burstColor }}
            />
          )}
        </div>
      )}

      {/* Particle burst spokes on burst phase */}
      {phase === 'burst' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
          {Array.from({ length: 14 }).map((_, i) => (
            <span
              key={i}
              className="absolute h-16 w-1 rounded-full opacity-90"
              style={{
                background: burstColor,
                transform: `rotate(${(i / 14) * 360}deg) translateY(-130px)`,
              }}
            />
          ))}
        </div>
      )}

      <div className="relative z-10 flex w-full max-w-sm flex-col items-center">
        {/* PHASE 1 & 2: Shaking & Cracking Crate */}
        {phase !== 'reveal' && (
          <div className="flex flex-col items-center py-8">
            <div className={`relative ${phase === 'shake' ? 'anim-crate-shake' : ''}`}>
              {/* Crate Lid blasts upward on burst */}
              <div
                className={`mx-auto h-10 w-44 rounded-t-lg border-2 border-b-0 ${
                  phase === 'burst' ? 'anim-lid-blast' : ''
                }`}
                style={{
                  borderColor: result.crate.accent,
                  background: `linear-gradient(180deg, rgba(30,41,59,0.98) 0%, rgba(15,23,42,0.98) 100%)`,
                  boxShadow: `0 0 28px ${result.crate.glow}`,
                }}
              />
              {/* Glowing Crack Seam */}
              <div
                className="mx-auto h-1.5 w-40 transition-all duration-300"
                style={{
                  background: phase === 'burst' ? '#ffffff' : burstColor,
                  boxShadow: `0 0 26px ${burstColor}`,
                }}
              />
              {/* Crate Body */}
              <div
                className="flex h-32 w-40 flex-col items-center justify-center rounded-b-lg border-2 border-t-0"
                style={{
                  borderColor: result.crate.accent,
                  background: `linear-gradient(180deg, rgba(15,23,42,0.98) 0%, rgba(9,13,20,0.98) 100%)`,
                  boxShadow: `0 18px 48px rgba(0,0,0,0.7), inset 0 0 28px ${result.crate.glow}`,
                }}
              >
                <CrateIcon className="h-12 w-12" />
                <span className="mt-2 font-display text-xs font-bold uppercase tracking-widest text-slate-300">
                  {result.crate.name}
                </span>
              </div>
            </div>

            <div className="mt-8 text-center">
              <div
                className="font-display text-lg font-bold uppercase tracking-widest"
                style={{ color: burstColor }}
              >
                {phase === 'shake' ? 'Breaking Seal...' : 'Crate Opened'}
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {result.crate.guaranteedElement
                  ? 'Elemental chamber active'
                  : 'Standard infantry pack'}
              </p>
            </div>
          </div>
        )}

        {/* PHASE 3: 3D Flip Card Reveal */}
        {phase === 'reveal' && (
          <div className="anim-card-rise flex w-full flex-col items-center">
            <div className="mb-3 text-center">
              <div
                className="font-display text-2xl font-extrabold uppercase tracking-wider"
                style={{ color: rarity.color }}
              >
                {rarity.label}
              </div>
              <div className="text-xs text-slate-300">
                {result.isNew
                  ? 'New fighter added to roster'
                  : result.newLevel > result.previousLevel
                  ? `Duplicate boosted fighter to Level ${result.newLevel}`
                  : `Duplicate converted · +$${result.refund}`}
              </div>
            </div>

            {/* 3D Flip Card */}
            <div className="perspective-stage w-72">
              <div
                onClick={() => setFlipped((f) => !f)}
                className="card-3d-wrap relative h-[356px] w-full cursor-pointer"
                style={{ transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
              >
                {/* Card Back */}
                <div
                  className="card-3d-face absolute inset-0 flex flex-col items-center justify-center rounded-xl border-2 bg-slate-950 p-6"
                  style={{
                    borderColor: rarity.border,
                    boxShadow: `0 0 36px ${rarity.glow}`,
                  }}
                >
                  <CrateIcon className="h-14 w-14 text-slate-300" />
                  <span className="mt-3 font-display text-lg font-bold uppercase tracking-widest text-slate-200">
                    {rarity.label}
                  </span>
                  <span className="mt-1 text-xs text-slate-400">Tap to reveal</span>
                </div>

                {/* Card Front (Revealed Fighter) */}
                <div
                  className="card-3d-face card-3d-back foil-sheen absolute inset-0 flex flex-col overflow-hidden rounded-xl border-2 p-4"
                  style={{
                    borderColor: rarity.color,
                    background: `linear-gradient(165deg, ${rarity.bg} 0%, rgba(7, 10, 16, 0.98) 72%)`,
                    boxShadow: `0 0 42px ${rarity.glow}`,
                  }}
                >
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span style={{ color: rarity.color }}>{rarity.label}</span>
                    <span className="font-mono-num text-slate-300">LVL {result.newLevel}</span>
                  </div>

                  <div className="mt-2 overflow-hidden rounded-lg border border-white/10 bg-slate-950/70">
                    <WeaponArt card={result.card} className="h-28 w-full" />
                  </div>

                  <h3 className="mt-3 font-display text-2xl font-bold leading-tight text-white">
                    {result.card.name}
                  </h3>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-300">
                    <span>{WEAPON_SPECS[result.card.weapon].name}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className="inline-flex items-center gap-1 font-semibold"
                      style={{ color: element.color }}
                    >
                      <ElementIcon type={result.card.element} className="w-3.5 h-3.5" />
                      {element.name}
                    </span>
                  </div>

                  {/* Stats Row */}
                  <div className="mt-3 grid grid-cols-3 gap-2 border-y border-white/10 py-2 text-center font-mono-num">
                    <div>
                      <div className="text-[10px] text-slate-400">HP</div>
                      <div className="text-sm font-bold text-white">{stats.hp}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">DMG</div>
                      <div className="text-sm font-bold text-white">{Math.round(stats.dmg * 100)}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">ARM</div>
                      <div className="text-sm font-bold text-white">{Math.round(stats.armor * 100)}%</div>
                    </div>
                  </div>

                  {/* Elemental Ability */}
                  <div className="mt-2.5 flex-1">
                    <div className="text-[11px] font-bold" style={{ color: element.color }}>
                      {result.card.element !== 'none'
                        ? `Power: ${result.card.abilityName}`
                        : 'Standard Trained Soldier'}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-300">
                      {result.card.abilityDesc}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Bonus Potion Drops */}
            {result.bonusPotions.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-200">
                <span className="text-slate-400">Bonus drops:</span>
                {result.bonusPotions.map((p, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 font-semibold"
                    style={{
                      color: p === 'heal' ? '#34d399' : p === 'rage' ? '#fb923c' : '#38bdf8',
                    }}
                  >
                    {p === 'heal' ? (
                      <Droplets className="w-3.5 h-3.5" />
                    ) : p === 'rage' ? (
                      <Flame className="w-3.5 h-3.5" />
                    ) : (
                      <Shield className="w-3.5 h-3.5" />
                    )}
                    {p === 'heal' ? 'Vital Elixir' : p === 'rage' ? 'Crimson Surge' : 'Aegis Tonic'}
                  </span>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="mt-5 flex w-72 items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-md border border-slate-700 bg-slate-800/90 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Continue
              </button>
              <button
                type="button"
                onClick={onOpenAnother}
                disabled={!canAffordAnother}
                className={`inline-flex flex-1 items-center justify-center gap-1 rounded-md py-2 text-xs font-bold transition-colors ${
                  canAffordAnother
                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <span>Open Again · ${result.crate.cost}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
