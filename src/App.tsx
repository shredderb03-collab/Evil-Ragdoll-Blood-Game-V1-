import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CardsModal } from './components/CardsModal';
import { CrateUnboxOverlay } from './components/CrateUnboxOverlay';
import { MainMenu } from './components/MainMenu';
import { PvpModal } from './components/PvpModal';
import { SandboxDrawer } from './components/SandboxDrawer';
import { TopHud } from './components/TopHud';
import { TutorialDock } from './components/TutorialDock';
import { VictoryBanner } from './components/VictoryBanner';
import { AudioEngine } from './game/audio';
import {
  getCardLevel,
  loadPlayerState,
  rollCrateCard,
  savePlayerState,
} from './game/data';
import { RagdollArenaEngine } from './game/engine';
import type {
  CrateDef,
  FXSettings,
  HudSnapshot,
  PlayerState,
  PotionType,
  Team,
  ToastInfo,
  ToolType,
  UnboxingResult,
} from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<RagdollArenaEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastSeqRef = useRef(0);

  const [playerState, setPlayerState] = useState<PlayerState>(() => loadPlayerState());
  const [fx, setFx] = useState<FXSettings>({
    grading: true,
    reflections: true,
    volumetrics: true,
    bloom: true,
    sound: true,
  });

  const [hud, setHud] = useState<HudSnapshot>({
    mode: 'menu',
    stage: 1,
    isPaused: false,
    redAlive: 0,
    blueAlive: 0,
    victory: null,
    tutStep: 0,
    tutDone: [false, false, false, false],
    activeTool: 'grab',
    spawnTeam: 'red',
  });

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cardsOpen, setCardsOpen] = useState(false);
  const [pvpOpen, setPvpOpen] = useState(false);
  const [unboxResult, setUnboxResult] = useState<UnboxingResult | null>(null);
  const [toast, setToast] = useState<ToastInfo | null>(null);
  const modalOpenRef = useRef(false);

  useEffect(() => {
    modalOpenRef.current = cardsOpen || pvpOpen || unboxResult !== null;
  }, [cardsOpen, pvpOpen, unboxResult]);

  const showToast = useCallback((message: string, accent = '#34d399') => {
    const id = ++toastSeqRef.current;
    setToast({ id, message, accent });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 2200);
  }, []);

  // Persist player progress in localStorage & keep engine synced
  useEffect(() => {
    savePlayerState(playerState);
    engineRef.current?.syncPlayerState(playerState);
  }, [playerState]);

  useEffect(() => {
    engineRef.current?.setFX(fx);
  }, [fx]);

  // Mount canvas engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new RagdollArenaEngine(canvas, loadPlayerState(), {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onMoneyChange: (delta) => {
        setPlayerState((prev) => ({
          ...prev,
          money: Math.max(0, prev.money + delta),
        }));
      },
      onToast: showToast,
      onTutorialProgress: () => {},
    });
    engineRef.current = engine;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !modalOpenRef.current) {
        e.preventDefault();
        engine.togglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleFX = useCallback((key: keyof FXSettings) => {
    setFx((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleStartMenu = useCallback(() => {
    setDrawerOpen(false);
    setCardsOpen(false);
    setPvpOpen(false);
    engineRef.current?.startMenu();
  }, []);

  const handleStartCampaign = useCallback(
    (targetStage?: number) => {
      AudioEngine.init();
      setDrawerOpen(false);
      setPvpOpen(false);
      setCardsOpen(false);
      const st = targetStage ?? playerState.stage;
      setPlayerState((prev) => ({ ...prev, stage: st }));
      engineRef.current?.startCampaign(st);
    },
    [playerState.stage],
  );

  const handleStartSandbox = useCallback(() => {
    AudioEngine.init();
    setPvpOpen(false);
    setCardsOpen(false);
    setDrawerOpen(true);
    engineRef.current?.startSandbox();
  }, []);

  const handleStartTutorial = useCallback(() => {
    AudioEngine.init();
    setDrawerOpen(true);
    engineRef.current?.startTutorial();
  }, []);

  const handleUsePotion = useCallback(
    (type: PotionType) => {
      if (playerState.potions[type] <= 0) {
        showToast('No potions left — open crates for drops', '#f87171');
        return;
      }
      const applied = engineRef.current?.usePotion(type);
      if (applied) {
        setPlayerState((prev) => ({
          ...prev,
          potions: {
            ...prev.potions,
            [type]: Math.max(0, prev.potions[type] - 1),
          },
        }));
      }
    },
    [playerState.potions, showToast],
  );

  const handleOpenCrate = useCallback(
    (crate: CrateDef) => {
      if (playerState.money < crate.cost) {
        showToast('Not enough cash for this crate', '#f87171');
        return;
      }
      const won = rollCrateCard(crate);
      const isNew = !playerState.owned.includes(won.id);
      const prevCopies = playerState.copies[won.id] ?? 0;
      const nextCopies = prevCopies + 1;
      const previousLevel = getCardLevel(Math.max(1, prevCopies));
      const newLevel = getCardLevel(nextCopies);
      const refund = isNew ? 0 : crate.refundBase;

      const bonusPotions: PotionType[] = [];
      const potionKeys: PotionType[] = ['heal', 'rage', 'shield'];
      if (Math.random() < crate.potionChance) {
        for (let i = 0; i < crate.potionCount; i++) {
          bonusPotions.push(potionKeys[Math.floor(Math.random() * potionKeys.length)]);
        }
      }

      setPlayerState((prev) => {
        const nextPotions = { ...prev.potions };
        for (const p of bonusPotions) nextPotions[p] += 1;
        return {
          ...prev,
          money: prev.money - crate.cost + refund,
          owned: isNew ? [...prev.owned, won.id] : prev.owned,
          copies: { ...prev.copies, [won.id]: nextCopies },
          potions: nextPotions,
        };
      });

      setUnboxResult({
        crate,
        card: won,
        isNew,
        previousLevel,
        newLevel,
        refund,
        bonusPotions,
      });
    },
    [playerState, showToast],
  );

  const handleToggleEquip = useCallback((cardId: string) => {
    AudioEngine.pop();
    setPlayerState((prev) => {
      const exists = prev.equipped.includes(cardId);
      if (exists) {
        if (prev.equipped.length <= 1) return prev;
        return { ...prev, equipped: prev.equipped.filter((id) => id !== cardId) };
      }
      const next = [...prev.equipped];
      if (next.length >= 3) next.shift();
      next.push(cardId);
      return { ...prev, equipped: next };
    });
  }, []);

  const handleSelectTool = useCallback((tool: ToolType) => {
    engineRef.current?.setTool(tool);
  }, []);

  const handleSelectTeam = useCallback((team: Team) => {
    engineRef.current?.setSpawnTeam(team);
  }, []);

  const showDrawer = hud.mode === 'sandbox' || hud.mode === 'tutorial';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#07090e]">
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-crosshair touch-none"
      />

      {/* Cinematic Split-Tone Color Grading Pass */}
      <div
        className="color-grade-layer"
        style={{ opacity: fx.grading ? 1 : 0 }}
        aria-hidden="true"
      />

      <TopHud
        hud={hud}
        playerState={playerState}
        fx={fx}
        onMenu={handleStartMenu}
        onOpenCards={() => {
          AudioEngine.init();
          setCardsOpen(true);
        }}
        onTogglePause={() => engineRef.current?.togglePause()}
        onSpawnWave={() => {
          AudioEngine.init();
          engineRef.current?.spawnProceduralWave();
        }}
        onReset={() => engineRef.current?.resetCurrentMode()}
        onUsePotion={handleUsePotion}
        onToggleFX={handleToggleFX}
      />

      <SandboxDrawer
        visible={showDrawer}
        open={drawerOpen}
        activeTool={hud.activeTool}
        spawnTeam={hud.spawnTeam}
        onToggleOpen={() => setDrawerOpen((o) => !o)}
        onSelectTool={handleSelectTool}
        onSelectTeam={handleSelectTeam}
        onSpawnWave={() => {
          AudioEngine.init();
          engineRef.current?.spawnProceduralWave();
        }}
        onDeploySquad={() => {
          AudioEngine.init();
          engineRef.current?.spawnEquippedSquad(true);
        }}
        onClearBlood={() => engineRef.current?.clearBlood()}
        onUsePotion={handleUsePotion}
      />

      {/* Transient Toast */}
      {toast && (
        <div
          key={toast.id}
          className="arena-panel pointer-events-none fixed top-16 left-1/2 z-40 -translate-x-1/2 rounded-md px-4 py-1.5 text-xs font-semibold tracking-wide"
          style={{ color: toast.accent, borderColor: `${toast.accent}66` }}
        >
          {toast.message}
        </div>
      )}

      <VictoryBanner
        victory={hud.victory}
        isCampaign={hud.mode === 'campaign'}
        onNextStage={() => {
          if (!hud.victory) return;
          handleStartCampaign(
            hud.victory.winner === 'red' ? hud.stage + 1 : hud.stage,
          );
        }}
        onOpenCards={() => setCardsOpen(true)}
      />

      {hud.mode === 'menu' && (
        <MainMenu
          onCampaign={() => handleStartCampaign(playerState.stage)}
          onSandbox={handleStartSandbox}
          onCards={() => {
            AudioEngine.init();
            setCardsOpen(true);
          }}
          onPvp={() => {
            AudioEngine.init();
            setPvpOpen(true);
          }}
          onTutorial={handleStartTutorial}
        />
      )}

      <CardsModal
        open={cardsOpen}
        playerState={playerState}
        onClose={() => setCardsOpen(false)}
        onOpenCrate={handleOpenCrate}
        onToggleEquip={handleToggleEquip}
        onUsePotion={handleUsePotion}
      />

      {unboxResult && (
        <CrateUnboxOverlay
          result={unboxResult}
          onClose={() => setUnboxResult(null)}
          onOpenAnother={() => handleOpenCrate(unboxResult.crate)}
          canAffordAnother={playerState.money >= unboxResult.crate.cost}
        />
      )}

      <PvpModal
        open={pvpOpen}
        onClose={() => setPvpOpen(false)}
        onCampaign={() => handleStartCampaign(playerState.stage)}
        onSandbox={handleStartSandbox}
      />

      <TutorialDock
        visible={hud.mode === 'tutorial'}
        step={hud.tutStep}
        done={hud.tutDone}
        onBack={() => engineRef.current?.setTutorialStep(hud.tutStep - 1)}
        onNext={() => {
          if (hud.tutStep < 3) {
            engineRef.current?.setTutorialStep(hud.tutStep + 1);
          } else {
            showToast('Tutorial completed', '#34d399');
            handleStartSandbox();
          }
        }}
        onExit={handleStartMenu}
      />
    </div>
  );
}
