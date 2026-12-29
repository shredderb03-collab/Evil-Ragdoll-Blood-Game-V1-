import React, { useEffect, useState } from 'react';
import { Globe, Loader2 } from 'lucide-react';

interface PvpModalProps {
  open: boolean;
  onClose: () => void;
  onCampaign: () => void;
  onSandbox: () => void;
}

export function PvpModal({ open, onClose, onCampaign, onSandbox }: PvpModalProps) {
  const [searching, setSearching] = useState(true);

  useEffect(() => {
    if (!open) return;
    setSearching(true);
    const t = window.setTimeout(() => setSearching(false), 1400);
    return () => window.clearTimeout(t);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="arena-panel w-full max-w-sm rounded-xl p-6 text-center">
        <h2 className="font-display text-2xl font-bold uppercase text-white">Online PvP Queue</h2>

        {searching ? (
          <div className="py-6">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-red-400" />
            <p className="mt-3 text-xs font-semibold text-slate-300">
              Searching for live challengers...
            </p>
          </div>
        ) : (
          <div className="py-4">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-amber-400/40 bg-amber-500/10 text-amber-300">
              <Globe className="h-5 w-5" />
            </div>
            <p className="text-sm font-bold text-amber-300">No players online right now</p>
            <p className="mt-1 mb-4 text-xs text-slate-400">
              Try Campaign or Sandbox while the queue is empty.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onCampaign}
                className="rounded-md bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-500 cursor-pointer"
              >
                Campaign
              </button>
              <button
                type="button"
                onClick={onSandbox}
                className="rounded-md bg-sky-600 py-2 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
              >
                Sandbox
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full rounded-md bg-slate-800 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
        >
          Back to Menu
        </button>
      </div>
    </div>
  );
}
