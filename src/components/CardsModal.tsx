import React, { useMemo, useState } from 'react';
import { Check, Droplets, Flame, Lock, Shield, X } from 'lucide-react';
import {
  CARD_POOL,
  CRATE_DEFS,
  ELEMENT_META,
  getCard,
  getCardLevel,
  getCardScaledStats,
  POTION_DEFS,
  RARITY_META,
  WEAPON_SPECS,
} from '../game/data';
import type { CrateDef, ElementType, PlayerState, PotionType, Rarity } from '../game/types';
import { CrateIcon, ElementIcon } from './Icons';
import { WeaponArt } from './WeaponPreview';

interface CardsModalProps {
  open: boolean;
  playerState: PlayerState;
  onClose: () => void;
  onOpenCrate: (crate: CrateDef) => void;
  onToggleEquip: (cardId: string) => void;
  onUsePotion: (type: PotionType) => void;
}

type ModalTab = 'crates' | 'roster' | 'elements' | 'potions';

const ELEMENT_ORDER: ElementType[] = [
  'necromancy',
  'fire',
  'ice',
  'water',
  'sand',
  'telekinesis',
];

export function CardsModal({
  open,
  playerState,
  onClose,
  onOpenCrate,
  onToggleEquip,
  onUsePotion,
}: CardsModalProps) {
  const [tab, setTab] = useState<ModalTab>('crates');
  const [rarityFilter, setRarityFilter] = useState<Rarity | 'All'>('All');

  const filteredOwned = useMemo(() => {
    return playerState.owned
      .map((id) => getCard(id))
      .filter((c) => rarityFilter === 'All' || c.rarity === rarityFilter)
      .sort((a, b) => RARITY_META[b.rarity].rank - RARITY_META[a.rarity].rank);
  }, [playerState.owned, rarityFilter]);

  if (!open) return null;

  const tabCls = (t: ModalTab) =>
    `px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
      tab === t
        ? 'bg-slate-700/90 text-white'
        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
    }`;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/78 p-4 backdrop-blur-sm">
      <div className="arena-panel flex max-h-[88vh] w-full max-w-5xl flex-col rounded-xl p-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/60 pb-3.5">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
              Cards, Crates &amp; Potions
            </h2>
            <p className="text-xs text-slate-400">
              Only crate fighters wield elemental powers. Equip up to 3 units for your arena squad.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-sm font-bold text-emerald-400">
              ${playerState.money}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Segmented Navigation Tabs */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-950/60 p-1 border border-slate-800">
            <button type="button" onClick={() => setTab('crates')} className={tabCls('crates')}>
              Packs &amp; Crates
            </button>
            <button type="button" onClick={() => setTab('roster')} className={tabCls('roster')}>
              Collection ({playerState.owned.length}/{CARD_POOL.length})
            </button>
            <button type="button" onClick={() => setTab('elements')} className={tabCls('elements')}>
              Elemental Codex
            </button>
            <button type="button" onClick={() => setTab('potions')} className={tabCls('potions')}>
              Potions
            </button>
          </div>

          <div className="text-xs text-slate-400">
            Squad ({playerState.equipped.length}/3):{' '}
            <span className="font-semibold text-amber-300">
              {playerState.equipped.map((id) => getCard(id).name).join(', ')}
            </span>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="arena-scroll mt-4 flex-1 pr-1">
          {/* TAB 1: Packs & Crates */}
          {tab === 'crates' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {CRATE_DEFS.map((crate) => {
                const canAfford = playerState.money >= crate.cost;
                const oddsText = Object.entries(crate.rarityWeights)
                  .map(([r, w]) => `${r} ${w}%`)
                  .join(' · ');

                return (
                  <div
                    key={crate.id}
                    className="flex flex-col justify-between rounded-lg border bg-slate-900/75 p-4"
                    style={{
                      borderColor: `${crate.accent}55`,
                      boxShadow: `inset 0 0 28px ${crate.glow}22`,
                    }}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="flex h-10 w-10 items-center justify-center rounded-lg border bg-slate-950/80"
                            style={{ borderColor: crate.accent, color: crate.accent }}
                          >
                            <CrateIcon className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="font-display text-lg font-bold text-white leading-tight">
                              {crate.name}
                            </h3>
                            <span
                              className="text-[11px] font-semibold"
                              style={{ color: crate.accent }}
                            >
                              {crate.guaranteedElement
                                ? 'Crate-exclusive elemental fighters'
                                : 'Non-powered infantry only'}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono-num text-sm font-bold text-emerald-400">
                          ${crate.cost}
                        </span>
                      </div>

                      <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                        {crate.subtitle}
                      </p>

                      <div className="mt-2.5 space-y-1 border-t border-slate-800 pt-2 text-[11px] text-slate-400">
                        <div>
                          <span className="text-slate-300">Odds:</span> {oddsText}
                        </div>
                        <div>
                          <span className="text-slate-300">Potion drop:</span>{' '}
                          {Math.round(crate.potionChance * 100)}% chance for {crate.potionCount}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onOpenCrate(crate)}
                      className={`mt-4 w-full rounded-md py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                        canAfford
                          ? 'bg-slate-100 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {canAfford ? `Open ${crate.name}` : `Need $${crate.cost - playerState.money} more`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: Collection & Squad */}
          {tab === 'roster' && (
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-1.5">
                {(['All', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRarityFilter(r)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      rarityFilter === r
                        ? 'bg-slate-200 text-slate-950'
                        : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredOwned.map((card) => {
                  const rm = RARITY_META[card.rarity];
                  const em = ELEMENT_META[card.element];
                  const copies = playerState.copies[card.id] ?? 1;
                  const level = getCardLevel(copies);
                  const stats = getCardScaledStats(card, level);
                  const equipped = playerState.equipped.includes(card.id);

                  return (
                    <div
                      key={card.id}
                      className="flex flex-col justify-between rounded-lg border bg-slate-900/80 p-3.5"
                      style={{ borderColor: rm.border }}
                    >
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-semibold">
                          <span style={{ color: rm.color }}>{card.rarity}</span>
                          <span className="font-mono-num text-slate-400">
                            LVL {level} · x{copies}
                          </span>
                        </div>

                        <div className="mt-2 overflow-hidden rounded border border-slate-800 bg-slate-950">
                          <WeaponArt card={card} className="h-20 w-full" />
                        </div>

                        <div className="mt-2.5 font-display text-lg font-bold text-white leading-tight">
                          {card.name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                          <span>{WEAPON_SPECS[card.weapon].name}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className="inline-flex items-center gap-1 font-semibold"
                            style={{ color: em.color }}
                          >
                            <ElementIcon type={card.element} className="w-3 h-3" />
                            {em.name}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center gap-2 font-mono-num text-[11px] text-slate-300">
                          <span>HP {stats.hp}</span>
                          <span className="text-slate-600">/</span>
                          <span>DMG {Math.round(stats.dmg * 100)}%</span>
                          <span className="text-slate-600">/</span>
                          <span>ARM {Math.round(stats.armor * 100)}%</span>
                        </div>

                        <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
                          {card.element !== 'none' ? (
                            <>
                              <span className="font-semibold text-slate-200">{card.abilityName}:</span>{' '}
                              {card.abilityDesc}
                            </>
                          ) : (
                            card.abilityDesc
                          )}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleEquip(card.id)}
                        className={`mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                          equipped
                            ? 'bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/30'
                            : 'bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        {equipped && <Check className="w-3.5 h-3.5" />}
                        <span>{equipped ? 'Equipped' : 'Equip to Squad'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: Elemental Codex (Shows the 2 exclusive fighters per crate element) */}
          {tab === 'elements' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                Only 12 fighters hold elemental powers, strictly locked inside Relic, Brutal, and
                Sovereign crates — two champions per element.
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {ELEMENT_ORDER.map((elKey) => {
                  const em = ELEMENT_META[elKey];
                  const fighters = CARD_POOL.filter((c) => c.element === elKey);
                  return (
                    <div
                      key={elKey}
                      className="rounded-lg border border-slate-800 bg-slate-900/75 p-3.5"
                    >
                      <div className="flex items-center gap-2">
                        <span style={{ color: em.color }}>
                          <ElementIcon type={elKey} className="w-4 h-4" />
                        </span>
                        <h3 className="font-display text-base font-bold uppercase text-white">
                          {em.name}
                        </h3>
                        <span className="text-[11px] text-slate-500">· {fighters.length} fighters</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{em.desc}</p>

                      <div className="mt-3 space-y-2 border-t border-slate-800 pt-2.5">
                        {fighters.map((f) => {
                          const owned = playerState.owned.includes(f.id);
                          const rm = RARITY_META[f.rarity];
                          return (
                            <div
                              key={f.id}
                              className="flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {owned ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                ) : (
                                  <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                )}
                                <span
                                  className={`font-semibold truncate ${
                                    owned ? 'text-white' : 'text-slate-400'
                                  }`}
                                >
                                  {f.name}
                                </span>
                                <span className="text-[11px] text-slate-500 shrink-0">
                                  {WEAPON_SPECS[f.weapon].name}
                                </span>
                              </div>
                              <span
                                className="text-[11px] font-bold shrink-0"
                                style={{ color: rm.color }}
                              >
                                {f.rarity}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: Potions */}
          {tab === 'potions' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {POTION_DEFS.map((p) => {
                const count = playerState.potions[p.key];
                return (
                  <div
                    key={p.key}
                    className="flex flex-col justify-between rounded-lg border border-slate-800 bg-slate-900/80 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span style={{ color: p.color }}>
                          {p.key === 'heal' ? (
                            <Droplets className="w-6 h-6" />
                          ) : p.key === 'rage' ? (
                            <Flame className="w-6 h-6" />
                          ) : (
                            <Shield className="w-6 h-6" />
                          )}
                        </span>
                        <span className="font-mono-num text-xs text-slate-400">
                          {p.durationLabel}
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-lg font-bold text-white">{p.name}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">{p.desc}</p>
                      <div className="mt-3 font-mono-num text-xs text-slate-300">
                        Owned: <span className="font-bold text-white">{count}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={count <= 0}
                      onClick={() => onUsePotion(p.key)}
                      className={`mt-4 w-full rounded-md py-2 text-xs font-bold transition-colors ${
                        count > 0
                          ? 'bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Use Now
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
