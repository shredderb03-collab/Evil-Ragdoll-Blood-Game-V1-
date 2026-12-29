import React from 'react';
import {
  Droplets,
  Flame,
  Layers,
  Menu,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Zap,
  Contrast,
} from 'lucide-react';
import type { FXSettings, HudSnapshot, PlayerState, PotionType } from '../game/types';

interface TopHudProps {
  hud: HudSnapshot;
  playerState: PlayerState;
  fx: FXSettings;
  onMenu: () => void;
  onOpenCards: () => void;
  onTogglePause: () => void;
  onSpawnWave: () => void;
  onReset: () => void;
  onUsePotion: (type: PotionType) => void;
  onToggleFX: (key: keyof FXSettings) => void;
}

export function TopHud({
  hud,
  playerState,
  fx,
  onMenu,
  onOpenCards,
  onTogglePause,
  onSpawnWave,
  onReset,
  onUsePotion,
  onToggleFX,
}: TopHudProps) {
  const modeLabel =
    hud.mode === 'menu'
      ? 'Menu'
      : hud.mode === 'campaign'
      ? `Campaign · Stage ${hud.stage}`
      : hud.mode === 'sandbox'
      ? 'Sandbox'
      : 'Tutorial';

  const fxBtn = (
    active: boolean,
    label: string,
    icon: React.ReactNode,
    key: keyof FXSettings,
  ) => (
    <button
      type="button"
      onClick={() => onToggleFX(key)}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
        active
          ? 'bg-slate-700/80 text-sky-300 border border-sky-400/40'
          : 'text-slate-500 hover:text-slate-300 border border-transparent hover:bg-slate-800/70'
      }`}
    >
      {icon}
    </button>
  );

  return (
    <header className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 z-20 flex flex-wrap items-center justify-between gap-2">
      {/* Left Bar: Navigation, Mode Info, Cash, Potions */}
      <div className="arena-panel pointer-events-auto flex items-center gap-2 rounded-lg px-2.5 py-1.5">
        <button
          type="button"
          onClick={onMenu}
          title="Main Menu"
          aria-label="Main Menu"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-4 h-4" />
        </button>

        <span className="font-display text-sm font-bold uppercase tracking-wider text-slate-200 whitespace-nowrap shrink-0">
          {modeLabel}
        </span>

        <span className="h-4 w-px bg-slate-700/70 shrink-0" aria-hidden="true" />

        <span className="font-mono-num text-xs font-semibold text-emerald-400 whitespace-nowrap shrink-0">
          ${playerState.money}
        </span>

        {hud.mode !== 'menu' && (
          <>
            <span className="hidden sm:inline h-4 w-px bg-slate-700/70 shrink-0" aria-hidden="true" />
            <div className="hidden sm:flex items-center gap-1 text-xs font-mono-num text-slate-300 whitespace-nowrap shrink-0">
              <span className="text-red-400">{hud.redAlive}</span>
              <span className="text-slate-600">vs</span>
              <span className="text-sky-400">{hud.blueAlive}</span>
            </div>
          </>
        )}

        <span className="hidden md:inline h-4 w-px bg-slate-700/70 shrink-0" aria-hidden="true" />

        <div className="hidden md:flex items-center gap-1">
          <button
            type="button"
            onClick={() => onUsePotion('heal')}
            title="Vital Elixir (Heal & Regrow Limbs)"
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-mono-num text-emerald-300 hover:bg-emerald-500/15 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Droplets className="w-3.5 h-3.5" />
            <span>{playerState.potions.heal}</span>
          </button>
          <button
            type="button"
            onClick={() => onUsePotion('rage')}
            title="Crimson Surge (10s Damage & Speed)"
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-mono-num text-orange-300 hover:bg-orange-500/15 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Flame className="w-3.5 h-3.5" />
            <span>{playerState.potions.rage}</span>
          </button>
          <button
            type="button"
            onClick={() => onUsePotion('shield')}
            title="Aegis Tonic (12s Damage Reduction)"
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-mono-num text-sky-300 hover:bg-sky-500/15 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>{playerState.potions.shield}</span>
          </button>
        </div>
      </div>

      {/* Right Bar: Actions & Graphics Pipeline Toggles */}
      <div className="arena-panel pointer-events-auto flex items-center gap-1 rounded-lg px-2 py-1.5">
        <button
          type="button"
          onClick={onOpenCards}
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-amber-500/20 border border-amber-400/50 px-3 text-xs font-bold text-amber-200 hover:bg-amber-500/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Cards &amp; Crates</span>
        </button>

        <button
          type="button"
          onClick={onTogglePause}
          title="Pause or Resume (Space)"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-700/70 bg-slate-800/70 px-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-700/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {hud.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          <span className="hidden lg:inline">{hud.isPaused ? 'Resume' : 'Pause'}</span>
        </button>

        <button
          type="button"
          onClick={onSpawnWave}
          title="Spawn 3v3 Wave"
          className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-700/70 bg-slate-800/70 px-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-700/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Zap className="w-3.5 h-3.5 text-amber-300" />
          <span className="hidden lg:inline">Wave</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          title="Reset Arena"
          aria-label="Reset Arena"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-700/70 bg-slate-800/70 text-slate-200 hover:bg-slate-700/80 transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <span className="hidden sm:inline h-4 w-px bg-slate-700/70 mx-0.5 shrink-0" aria-hidden="true" />

        <div className="hidden sm:flex items-center gap-0.5">
          {fxBtn(fx.grading, 'Color Grading', <Contrast className="w-3.5 h-3.5" />, 'grading')}
          {fxBtn(fx.reflections, 'Planar Reflections', <Layers className="w-3.5 h-3.5" />, 'reflections')}
          {fxBtn(fx.volumetrics, 'Volumetric Lights', <Sun className="w-3.5 h-3.5" />, 'volumetrics')}
          {fxBtn(fx.bloom, 'Clear Coat & Bloom', <Sparkles className="w-3.5 h-3.5" />, 'bloom')}
          {fxBtn(
            fx.sound,
            fx.sound ? 'Mute Audio' : 'Enable Audio',
            fx.sound ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />,
            'sound',
          )}
        </div>
      </div>
    </header>
  );
}
