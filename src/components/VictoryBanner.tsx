import React from 'react';
import type { VictoryInfo } from '../game/types';

interface VictoryBannerProps {
  victory: VictoryInfo | null;
  isCampaign: boolean;
  onNextStage: () => void;
  onOpenCards: () => void;
}

export function VictoryBanner({
  victory,
  isCampaign,
  onNextStage,
  onOpenCards,
}: VictoryBannerProps) {
  if (!victory || !isCampaign) return null;
  const won = victory.winner === 'red';

  return (
    <div className="arena-panel fixed top-20 left-1/2 z-30 -translate-x-1/2 rounded-xl px-6 py-4 text-center">
      <div
        className={`font-display text-2xl font-extrabold uppercase tracking-wide ${
          won ? 'text-emerald-400' : 'text-red-400'
        }`}
      >
        {won ? `Victory · +$${victory.reward}` : 'Defeated'}
      </div>
      <p className="mt-1 text-xs text-slate-300">
        {won
          ? 'Surviving fighters stood down and healed to full health.'
          : 'Upgrade your squad with crates or retry the stage.'}
      </p>
      <div className="mt-3 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={onNextStage}
          className="rounded-md bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
        >
          {won ? 'Next Stage' : 'Retry Stage'}
        </button>
        <button
          type="button"
          onClick={onOpenCards}
          className="rounded-md bg-amber-500 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
        >
          Cards &amp; Crates
        </button>
      </div>
    </div>
  );
}
