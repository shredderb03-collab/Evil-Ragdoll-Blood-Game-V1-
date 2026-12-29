import React from 'react';
import { Check } from 'lucide-react';

interface TutorialDockProps {
  visible: boolean;
  step: number;
  done: boolean[];
  onBack: () => void;
  onNext: () => void;
  onExit: () => void;
}

const STEPS = [
  {
    title: 'Step 1 of 4: Ragdoll Grab',
    body: 'Select Grab in the left drawer and drag any fighter. They immediately turn limp under Verlet physics.',
    wait: 'Grab and drag a fighter limb...',
  },
  {
    title: 'Step 2 of 4: Slash & Dismember',
    body: 'Pick Slash and swipe across a limb. Repeated cuts sever joints with arterial blood spurts and bone chunks.',
    wait: 'Swipe across a fighter with Slash...',
  },
  {
    title: 'Step 3 of 4: Spawn or Erase',
    body: 'Spawn an Archer, Javelin, Warhammer, or TNT hazard from the drawer, or remove items with Erase.',
    wait: 'Spawn or erase an item...',
  },
  {
    title: 'Step 4 of 4: Crates & Waves',
    body: 'Open Cards & Crates to unlock elemental fighters, or trigger a 3v3 Wave from the top bar or drawer.',
    wait: 'Click Spawn 3v3 Wave...',
  },
];

export function TutorialDock({
  visible,
  step,
  done,
  onBack,
  onNext,
  onExit,
}: TutorialDockProps) {
  if (!visible) return null;
  const info = STEPS[step] ?? STEPS[0];
  const isDone = done[step];

  return (
    <div className="arena-panel fixed right-4 bottom-4 z-30 w-80 max-w-[90vw] rounded-xl p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {STEPS.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all ${
                idx === step
                  ? 'w-5 bg-red-500'
                  : done[idx]
                  ? 'w-2 bg-emerald-400'
                  : 'w-2 bg-slate-600'
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={onExit}
          className="text-[11px] font-semibold text-slate-400 hover:text-white cursor-pointer"
        >
          Exit
        </button>
      </div>

      <h3 className="mt-2.5 font-display text-lg font-bold text-white">{info.title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-slate-300">{info.body}</p>

      <div
        className={`mt-2 flex items-center gap-1 text-[11px] font-semibold ${
          isDone ? 'text-emerald-400' : 'text-amber-300'
        }`}
      >
        {isDone && <Check className="w-3.5 h-3.5" />}
        <span>{isDone ? 'Completed — click Next' : info.wait}</span>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={step === 0}
          className={`rounded-md border border-slate-700 px-3 py-1.5 text-xs font-semibold ${
            step === 0
              ? 'text-slate-500 cursor-not-allowed'
              : 'text-slate-200 hover:bg-slate-800 cursor-pointer'
          }`}
        >
          Back
        </button>
        <button
          type="button"
          onClick={onNext}
          className="rounded-md bg-amber-500 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
        >
          {step === 3 ? 'Finish' : 'Next'}
        </button>
      </div>
    </div>
  );
}
