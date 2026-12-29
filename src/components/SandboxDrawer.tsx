import React from 'react';
import {
  Bomb,
  ChevronLeft,
  ChevronRight,
  Cog,
  Droplets,
  Flame,
  Grab,
  Layers,
  Scissors,
  Shield,
  Trash2,
  TriangleAlert,
  X,
  Zap,
} from 'lucide-react';
import { WeaponIcon } from './Icons';
import type { PotionType, Team, ToolType, WeaponType } from '../game/types';

interface SandboxDrawerProps {
  visible: boolean;
  open: boolean;
  activeTool: ToolType;
  spawnTeam: Team;
  onToggleOpen: () => void;
  onSelectTool: (tool: ToolType) => void;
  onSelectTeam: (team: Team) => void;
  onSpawnWave: () => void;
  onDeploySquad: () => void;
  onClearBlood: () => void;
  onUsePotion: (type: PotionType) => void;
}

const NPC_LIST: { id: WeaponType; label: string }[] = [
  { id: 'sword', label: 'Longsword' },
  { id: 'axe', label: 'Battleaxe' },
  { id: 'mace', label: 'Flanged Mace' },
  { id: 'hammer', label: 'Warhammer' },
  { id: 'dagger', label: 'Stiletto' },
  { id: 'spear', label: 'Pike Spear' },
  { id: 'thrower', label: 'Javelin' },
  { id: 'archer', label: 'Archer' },
];

const LOOSE_WEAPONS: { id: Exclude<WeaponType, 'thrower' | 'archer'>; label: string }[] = [
  { id: 'sword', label: 'Sword' },
  { id: 'axe', label: 'Axe' },
  { id: 'mace', label: 'Mace' },
  { id: 'hammer', label: 'Hammer' },
  { id: 'dagger', label: 'Dagger' },
  { id: 'spear', label: 'Spear' },
];

export function SandboxDrawer({
  visible,
  open,
  activeTool,
  spawnTeam,
  onToggleOpen,
  onSelectTool,
  onSelectTeam,
  onSpawnWave,
  onDeploySquad,
  onClearBlood,
  onUsePotion,
}: SandboxDrawerProps) {
  if (!visible) return null;

  const toolClass = (tool: ToolType, isDelete = false) =>
    `flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer text-left ${
      activeTool === tool
        ? isDelete
          ? 'bg-rose-500/25 border-rose-400 text-rose-100'
          : 'bg-red-500/25 border-red-400 text-white'
        : 'bg-slate-900/70 border-slate-700/50 text-slate-300 hover:bg-slate-800/90 hover:text-white'
    }`;

  return (
    <>
      <aside
        className={`arena-panel fixed top-0 left-0 z-25 flex h-full w-60 max-w-[82vw] flex-col transition-transform duration-200 ease-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-700/60 px-3.5 py-3">
          <div>
            <h2 className="font-display text-base font-bold uppercase tracking-wider text-slate-100">
              Sandbox Tools
            </h2>
            <p className="text-[11px] text-slate-400">Units, weapons, and hazards</p>
          </div>
          <button
            type="button"
            onClick={onToggleOpen}
            aria-label="Close drawer"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="arena-scroll flex-1 space-y-4 p-3">
          {/* Core Interaction Tools */}
          <section>
            <h3 className="mb-1.5 text-[11px] font-semibold text-slate-400">Tools</h3>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => onSelectTool('grab')}
                className={`${toolClass('grab')} flex-col justify-center gap-1 py-2`}
              >
                <Grab className="w-3.5 h-3.5" />
                <span>Grab</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectTool('slash')}
                className={`${toolClass('slash')} flex-col justify-center gap-1 py-2`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>Slash</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectTool('delete')}
                className={`${toolClass('delete', true)} flex-col justify-center gap-1 py-2`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Erase</span>
              </button>
            </div>
          </section>

          {/* NPC Spawner */}
          <section>
            <div className="mb-1.5 flex items-center justify-between">
              <h3 className="text-[11px] font-semibold text-slate-400">Fighters</h3>
              <div className="flex items-center gap-1 rounded bg-slate-900/80 p-0.5 border border-slate-700/60">
                <button
                  type="button"
                  onClick={() => onSelectTeam('red')}
                  className={`rounded px-2 py-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                    spawnTeam === 'red' ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Red
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTeam('blue')}
                  className={`rounded px-2 py-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                    spawnTeam === 'blue' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Blue
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1">
              {NPC_LIST.map((npc) => {
                const tool = `npc_${npc.id}` as ToolType;
                return (
                  <button
                    key={npc.id}
                    type="button"
                    onClick={() => onSelectTool(tool)}
                    className={toolClass(tool)}
                  >
                    <WeaponIcon type={npc.id} className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{npc.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Loose Weapons */}
          <section>
            <h3 className="mb-1.5 text-[11px] font-semibold text-slate-400">Loose Weapons</h3>
            <div className="grid grid-cols-2 gap-1">
              {LOOSE_WEAPONS.map((wpn) => {
                const tool = `wpn_${wpn.id}` as ToolType;
                return (
                  <button
                    key={wpn.id}
                    type="button"
                    onClick={() => onSelectTool(tool)}
                    className={toolClass(tool)}
                  >
                    <WeaponIcon type={wpn.id} className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{wpn.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Hazards */}
          <section>
            <h3 className="mb-1.5 text-[11px] font-semibold text-slate-400">Hazards</h3>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => onSelectTool('haz_tnt')}
                className={`${toolClass('haz_tnt')} flex-col justify-center gap-1 py-2`}
              >
                <Bomb className="w-3.5 h-3.5" />
                <span>TNT</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectTool('haz_saw')}
                className={`${toolClass('haz_saw')} flex-col justify-center gap-1 py-2`}
              >
                <Cog className="w-3.5 h-3.5" />
                <span>Saw</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectTool('haz_spikes')}
                className={`${toolClass('haz_spikes')} flex-col justify-center gap-1 py-2`}
              >
                <TriangleAlert className="w-3.5 h-3.5" />
                <span>Spikes</span>
              </button>
            </div>
          </section>

          {/* Arena Actions */}
          <section className="space-y-1.5">
            <h3 className="text-[11px] font-semibold text-slate-400">Arena Actions</h3>
            <button
              type="button"
              onClick={onSpawnWave}
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/15 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Spawn 3v3 Wave</span>
            </button>
            <button
              type="button"
              onClick={onDeploySquad}
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/15 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Deploy Squad</span>
            </button>
            <button
              type="button"
              onClick={onClearBlood}
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-700/70 bg-slate-900/70 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <span>Clear Blood &amp; Decals</span>
            </button>

            <div className="grid grid-cols-3 gap-1 pt-1">
              <button
                type="button"
                onClick={() => onUsePotion('heal')}
                className="flex flex-col items-center justify-center gap-0.5 rounded-md border border-emerald-500/30 bg-slate-900/70 py-1.5 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/15 cursor-pointer"
              >
                <Droplets className="w-3.5 h-3.5" />
                <span>Heal</span>
              </button>
              <button
                type="button"
                onClick={() => onUsePotion('rage')}
                className="flex flex-col items-center justify-center gap-0.5 rounded-md border border-orange-500/30 bg-slate-900/70 py-1.5 text-[10px] font-semibold text-orange-300 hover:bg-orange-500/15 cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Rage</span>
              </button>
              <button
                type="button"
                onClick={() => onUsePotion('shield')}
                className="flex flex-col items-center justify-center gap-0.5 rounded-md border border-sky-500/30 bg-slate-900/70 py-1.5 text-[10px] font-semibold text-sky-300 hover:bg-sky-500/15 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Shield</span>
              </button>
            </div>
          </section>
        </div>
      </aside>

      {/* Edge Toggle Handle */}
      <button
        type="button"
        onClick={onToggleOpen}
        style={{ left: open ? '248px' : '10px' }}
        className="arena-panel fixed top-16 z-26 inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-[11px] font-semibold text-slate-200 hover:text-white transition-all duration-200 cursor-pointer"
      >
        {open ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        <span>Tools</span>
      </button>
    </>
  );
}
