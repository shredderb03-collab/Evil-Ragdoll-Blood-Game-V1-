import React from 'react';
import { BookOpen, Globe, Layers, SlidersHorizontal, Swords } from 'lucide-react';

interface MainMenuProps {
  onCampaign: () => void;
  onSandbox: () => void;
  onCards: () => void;
  onPvp: () => void;
  onTutorial: () => void;
}

export function MainMenu({
  onCampaign,
  onSandbox,
  onCards,
  onPvp,
  onTutorial,
}: MainMenuProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/48 p-4 backdrop-blur-[2px]">
      <div className="arena-panel w-full max-w-md rounded-xl p-6 text-center">
        <h1 className="font-display text-5xl font-extrabold uppercase tracking-tight text-white">
          Ragdoll <span className="text-red-500">Arena</span>
        </h1>
        <p className="mt-1 mb-6 text-xs font-semibold uppercase tracking-[0.26em] text-slate-400">
          Brutal Cards &amp; Crates
        </p>

        <div className="grid grid-cols-2 gap-2.5 text-left">
          <button
            type="button"
            onClick={onCampaign}
            className="rounded-lg border border-red-500/45 bg-red-950/45 p-3.5 hover:bg-red-900/45 hover:border-red-400 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Swords className="w-4 h-4 text-red-400" />
              <span>Campaign</span>
            </div>
            <div className="mt-1 text-xs text-slate-300">Heal winners &amp; earn cash</div>
          </button>

          <button
            type="button"
            onClick={onSandbox}
            className="rounded-lg border border-slate-700 bg-slate-900/80 p-3.5 hover:bg-slate-800 hover:border-sky-400/60 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-sky-300">
              <SlidersHorizontal className="w-4 h-4" />
              <span>Sandbox</span>
            </div>
            <div className="mt-1 text-xs text-slate-400">Tools, weapons &amp; hazards</div>
          </button>

          <button
            type="button"
            onClick={onCards}
            className="rounded-lg border border-amber-500/40 bg-slate-900/80 p-3.5 hover:bg-slate-800 hover:border-amber-400 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
              <Layers className="w-4 h-4" />
              <span>Cards &amp; Crates</span>
            </div>
            <div className="mt-1 text-xs text-slate-400">Elemental elites &amp; potions</div>
          </button>

          <button
            type="button"
            onClick={onPvp}
            className="rounded-lg border border-slate-700 bg-slate-900/80 p-3.5 hover:bg-slate-800 hover:border-slate-500 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
              <Globe className="w-4 h-4 text-slate-300" />
              <span>Online PvP</span>
            </div>
            <div className="mt-1 text-xs text-slate-400">Matchmaking queue</div>
          </button>
        </div>

        <button
          type="button"
          onClick={onTutorial}
          className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700/80 bg-slate-800/70 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
        >
          <BookOpen className="w-4 h-4" />
          <span>Interactive Tutorial (4 Steps)</span>
        </button>
      </div>
    </div>
  );
}
