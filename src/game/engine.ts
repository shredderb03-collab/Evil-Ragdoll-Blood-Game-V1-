import { AudioEngine } from './audio';
import {
  CARD_POOL,
  getCard,
  getCardLevel,
  getCardScaledStats,
  WEAPON_SPECS,
} from './data';
import { buildPBRTextures, type PBRTextureSet } from './textures';
import type {
  ElementType,
  FighterCard,
  FXSettings,
  GameMode,
  HudSnapshot,
  PlayerState,
  PotionType,
  Team,
  ToolType,
  VictoryInfo,
  WeaponSpec,
  WeaponType,
} from './types';

const GRAVITY = 1620;
const FLOOR_FRICTION = 0.84;
const SKIN_TONES = ['#ebbda0', '#d8a482', '#c38b68', '#a67252'];

interface VecPoint {
  name: string;
  x: number;
  y: number;
  ox: number;
  oy: number;
  radius: number;
  mass: number;
  ragdoll: Ragdoll;
  spurtTimer: number;
  wetBlood: number;
}

interface LimbStick {
  a: VecPoint;
  b: VecPoint;
  len: number;
  w1: number;
  w2: number;
  severable: boolean;
  part: 'neck' | 'torso' | 'arm' | 'forearm' | 'thigh' | 'shin';
  severed: boolean;
  cuts: number;
  bruise: number;
  bloodCoat: number;
}

interface TrailNode {
  x: number;
  y: number;
  hx: number;
  hy: number;
  age: number;
}

interface BloodDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  kind: 'mist' | 'drop' | 'glob' | 'smear';
  color: string;
}

interface BloodPool {
  x: number;
  radius: number;
  targetRadius: number;
  depth: number;
  age: number;
  seed: number;
}

interface ElementalParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
  glow: boolean;
  element: ElementType | 'spark' | 'smoke' | 'dust';
}

interface GoreChunk {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ang: number;
  va: number;
  w: number;
  h: number;
  color: string;
  life: number;
}

interface GlowFlash {
  x: number;
  y: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
}

interface GroundRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

interface InstancedBeamRivet {
  x: number;
  y: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
}

class Weapon {
  public type: WeaponType;
  public spec: WeaponSpec;
  public len: number;
  public handle: { x: number; y: number; ox: number; oy: number; mass: number; radius: number };
  public tip: { x: number; y: number; ox: number; oy: number; mass: number; radius: number };
  public owner: Ragdoll | null = null;
  public bloodCoat = 0;
  public lastHit = 0;
  public trail: TrailNode[] = [];
  public drawRatio = 0;
  public ribbonPhase = Math.random() * Math.PI * 2;
  public dripTimer = 0;

  constructor(x: number, y: number, type: WeaponType = 'sword', scale = 1) {
    this.type = type;
    this.spec = WEAPON_SPECS[type] ?? WEAPON_SPECS.sword;
    this.len = this.spec.len * scale;
    this.handle = { x, y, ox: x, oy: y, mass: 1.0, radius: 6 };
    this.tip = { x: x + this.len, y: y - 10, ox: x + this.len, oy: y - 10, mass: 1.25, radius: 7 };
  }
}

class Projectile {
  public x: number;
  public y: number;
  public vx: number;
  public vy: number;
  public kind: 'arrow' | 'spear' | 'fireball' | 'iceshard' | 'waterlance' | 'sandblast';
  public owner: Ragdoll;
  public team: Team;
  public dmg: number;
  public cut: number;
  public stuck = false;
  public life = 4.5;
  public element: ElementType;
  public deflected = false;

  constructor(
    x: number,
    y: number,
    vx: number,
    vy: number,
    kind: Projectile['kind'],
    owner: Ragdoll,
    dmg: number,
    cut: number,
    element: ElementType = 'none',
  ) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.kind = kind;
    this.owner = owner;
    this.team = owner.team;
    this.dmg = dmg;
    this.cut = cut;
    this.element = element;
  }
}

class Hazard {
  public x: number;
  public y: number;
  public type: 'tnt' | 'saw' | 'spikes';
  public ang = 0;
  public radius: number;
  public timer: number;
  public exploded = false;
  public bloodCoat = 0;

  constructor(x: number, y: number, type: 'tnt' | 'saw' | 'spikes') {
    this.x = x;
    this.y = y;
    this.type = type;
    this.radius = type === 'saw' ? 32 : 24;
    this.timer = type === 'tnt' ? 2.1 : 0;
  }
}

interface CapeNode {
  x: number;
  y: number;
  ox: number;
  oy: number;
}

class Ragdoll {
  public team: Team;
  public card: FighterCard;
  public s: number;
  public maxHp: number;
  public hp: number;
  public dmgMult: number;
  public armor: number;
  public alive = true;
  public isSkeleton = false;
  public isGrabbed = false;
  public recoverTimer = 0;
  public victoryIdle = false;
  public rageTimer = 0;
  public shieldTimer = 0;
  public healGlow = 0;
  public burnTimer = 0;
  public burnTick = 0;
  public chillTimer = 0;
  public freezeTimer = 0;
  public stunTimer = 0;
  public teleLiftTimer = 0;
  public teleCaster: Ragdoll | null = null;
  public castAnimTimer = 0;
  public elementCd: number;
  public facing: 1 | -1;
  public gaitPhase: number;
  public patrolOffset: number;
  public plantX: { l: number; r: number };
  public attackCd: number;
  public windupTimer = 0;
  public windupDur = 0.22;
  public pendingStrike = false;
  public swingActive = 0;
  public swingStyle: WeaponSpec['swingStyle'] = 'slash';
  public bowDrawing = false;
  public bowDrawTime = 0;
  public bowTarget: Ragdoll | null = null;
  public jumpCd = 1.2;
  public airbornePeakVy = 0;
  public isAirborne = false;
  public skin: string;
  public wetStepsLeft = 0;
  public footprintCooldown = 0;

  public head: VecPoint;
  public neck: VecPoint;
  public chest: VecPoint;
  public hip: VecPoint;
  public lElbow: VecPoint;
  public lHand: VecPoint;
  public rElbow: VecPoint;
  public rHand: VecPoint;
  public lKnee: VecPoint;
  public lFoot: VecPoint;
  public rKnee: VecPoint;
  public rFoot: VecPoint;
  public points: VecPoint[];
  public sticks: LimbStick[];
  public weapon: Weapon | null = null;
  public capeNodes: CapeNode[] = [];
  public raisedFromEnemy = false;

  constructor(
    x: number,
    y: number,
    team: Team,
    card: FighterCard,
    level = 1,
    isSkeleton = false,
  ) {
    this.team = team;
    this.card = card;
    this.isSkeleton = isSkeleton;
    this.s = card.scale || 1;
    const scaled = getCardScaledStats(card, level);
    this.maxHp = isSkeleton ? 68 : scaled.hp;
    this.hp = this.maxHp;
    this.dmgMult = isSkeleton ? 0.72 : scaled.dmg;
    this.armor = isSkeleton ? 0.08 : scaled.armor;
    this.facing = team === 'red' ? 1 : -1;
    this.gaitPhase = Math.random() * Math.PI * 2;
    this.patrolOffset = Math.random() * Math.PI * 2;
    this.plantX = { l: x - 12 * this.s, r: x + 12 * this.s };
    this.attackCd = 0.45 + Math.random() * 0.45;
    this.elementCd = 2.1 + Math.random() * 1.4;
    this.skin = isSkeleton
      ? '#e2e0d4'
      : SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)];

    const mk = (name: string, dx: number, dy: number, rad: number, mass: number): VecPoint => ({
      name,
      x: x + dx * this.s,
      y: y + dy * this.s,
      ox: x + dx * this.s,
      oy: y + dy * this.s,
      radius: rad * this.s,
      mass,
      ragdoll: this,
      spurtTimer: 0,
      wetBlood: 0,
    });

    this.head = mk('head', 0, -84, 13.5, 1.4);
    this.neck = mk('neck', 0, -66, 7, 1.0);
    this.chest = mk('chest', 0, -41, 13, 2.0);
    this.hip = mk('hip', 0, -10, 11.5, 2.2);
    this.lElbow = mk('lElbow', -18, -38, 6, 0.8);
    this.lHand = mk('lHand', -31, -20, 6, 0.75);
    this.rElbow = mk('rElbow', 18, -38, 6, 0.8);
    this.rHand = mk('rHand', 31, -20, 6, 0.75);
    this.lKnee = mk('lKnee', -11, 22, 7, 1.2);
    this.lFoot = mk('lFoot', -12, 55, 7.5, 1.15);
    this.rKnee = mk('rKnee', 11, 22, 7, 1.2);
    this.rFoot = mk('rFoot', 12, 55, 7.5, 1.15);

    this.points = [
      this.head,
      this.neck,
      this.chest,
      this.hip,
      this.lElbow,
      this.lHand,
      this.rElbow,
      this.rHand,
      this.lKnee,
      this.lFoot,
      this.rKnee,
      this.rFoot,
    ];

    const st = (
      a: VecPoint,
      b: VecPoint,
      w1: number,
      w2: number,
      severable: boolean,
      part: LimbStick['part'],
    ): LimbStick => ({
      a,
      b,
      len: Math.hypot(b.x - a.x, b.y - a.y),
      w1: (isSkeleton ? w1 * 0.62 : w1) * this.s,
      w2: (isSkeleton ? w2 * 0.62 : w2) * this.s,
      severable,
      part,
      severed: false,
      cuts: 0,
      bruise: 0,
      bloodCoat: 0,
    });

    this.sticks = [
      st(this.head, this.neck, 9.5, 8.5, true, 'neck'),
      st(this.neck, this.chest, 16, 21, false, 'torso'),
      st(this.chest, this.hip, 19, 15.5, false, 'torso'),
      st(this.chest, this.lElbow, 10.5, 8.5, true, 'arm'),
      st(this.lElbow, this.lHand, 8.5, 6.5, true, 'forearm'),
      st(this.chest, this.rElbow, 10.5, 8.5, true, 'arm'),
      st(this.rElbow, this.rHand, 8.5, 6.5, true, 'forearm'),
      st(this.hip, this.lKnee, 13.5, 10.5, true, 'thigh'),
      st(this.lKnee, this.lFoot, 10.5, 8.5, true, 'shin'),
      st(this.hip, this.rKnee, 13.5, 10.5, true, 'thigh'),
      st(this.rKnee, this.rFoot, 10.5, 8.5, true, 'shin'),
    ];

    if (card.cape && !isSkeleton) {
      for (let i = 0; i < 4; i++) {
        this.capeNodes.push({
          x: this.neck.x - this.facing * i * 9,
          y: this.neck.y + i * 16 * this.s,
          ox: this.neck.x - this.facing * i * 9,
          oy: this.neck.y + i * 16 * this.s,
        });
      }
    }
  }

  public healFull(): void {
    this.hp = this.maxHp;
    this.alive = true;
    this.healGlow = 2.0;
    this.burnTimer = 0;
    this.chillTimer = 0;
    this.freezeTimer = 0;
    this.stunTimer = 0;
    this.teleLiftTimer = 0;
    for (const s of this.sticks) {
      s.severed = false;
      s.cuts = 0;
      s.bruise = 0;
      s.bloodCoat = Math.max(0, s.bloodCoat - 0.5);
    }
    for (const p of this.points) {
      p.spurtTimer = 0;
    }
  }
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMoneyChange: (delta: number) => void;
  onToast: (message: string, accent: string) => void;
  onTutorialProgress: (step: number) => void;
}

export class RagdollArenaEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private decalCanvas: HTMLCanvasElement;
  private decalCtx: CanvasRenderingContext2D;
  private bloomCanvas: HTMLCanvasElement;
  private bloomCtx: CanvasRenderingContext2D;
  private pbr: PBRTextureSet;

  private W = 1280;
  private H = 720;
  private DPR = 1;
  private FLOOR_Y = 640;
  private WALL_L = 16;
  private WALL_R = 1264;
  private CEIL_Y = 16;

  private rafId = 0;
  private lastTime = 0;
  private hudSyncTimer = 0;
  private elapsed = 0;

  private mode: GameMode = 'menu';
  private isPaused = false;
  private activeTool: ToolType = 'grab';
  private spawnTeam: Team = 'red';
  private stage = 1;
  private victory: VictoryInfo | null = null;
  private tutStep = 0;
  private tutDone = [false, false, false, false];

  private fx: FXSettings = {
    grading: true,
    reflections: true,
    volumetrics: true,
    bloom: true,
    sound: true,
  };

  private hitstopTimer = 0;
  private screenShake = 0;

  private ragdolls: Ragdoll[] = [];
  private weapons: Weapon[] = [];
  private hazards: Hazard[] = [];
  private projectiles: Projectile[] = [];
  private bloodDrops: BloodDrop[] = [];
  private bloodPools: BloodPool[] = [];
  private elemParticles: ElementalParticle[] = [];
  private goreChunks: GoreChunk[] = [];
  private glowFlashes: GlowFlash[] = [];
  private groundRings: GroundRing[] = [];
  private beamRivets: InstancedBeamRivet[] = [];
  private dustMotes: DustMote[] = [];

  private pointer = {
    x: 0,
    y: 0,
    lx: 0,
    ly: 0,
    down: false,
    grabbed: null as VecPoint | null,
    grabbedRagdoll: null as Ragdoll | null,
  };

  private playerState: PlayerState;
  private cb: EngineCallbacks;

  constructor(canvas: HTMLCanvasElement, initialState: PlayerState, cb: EngineCallbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.decalCanvas = document.createElement('canvas');
    this.decalCtx = this.decalCanvas.getContext('2d')!;
    this.bloomCanvas = document.createElement('canvas');
    this.bloomCtx = this.bloomCanvas.getContext('2d')!;
    this.playerState = initialState;
    this.cb = cb;

    this.pbr = buildPBRTextures(this.ctx);
    this.resize();
    this.initAmbient();
    this.bindEvents();
    this.startMenu();
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private initAmbient(): void {
    this.dustMotes = Array.from({ length: 58 }, () => ({
      x: Math.random() * this.W,
      y: Math.random() * this.FLOOR_Y,
      vx: (Math.random() - 0.5) * 14,
      vy: -4 - Math.random() * 11,
      r: 1.5 + Math.random() * 3.5,
      a: 0.12 + Math.random() * 0.3,
    }));
    this.rebuildInstancedRivets();
  }

  private rebuildInstancedRivets(): void {
    this.beamRivets = [];
    // Vertical structural steel columns
    const colPositions = [this.W * 0.14, this.W * 0.5, this.W * 0.86];
    for (const cx of colPositions) {
      for (let y = 52; y < this.FLOOR_Y - 10; y += 44) {
        this.beamRivets.push({ x: cx - 14, y });
        this.beamRivets.push({ x: cx + 14, y });
      }
    }
    // Floor steel plate edge rivets
    for (let x = 32; x < this.W - 24; x += 48) {
      this.beamRivets.push({ x, y: this.FLOOR_Y + 6 });
    }
  }

  public syncPlayerState(next: PlayerState): void {
    this.playerState = next;
  }

  public setFX(fx: FXSettings): void {
    this.fx = fx;
    AudioEngine.enabled = fx.sound;
  }

  public setTool(tool: ToolType): void {
    this.activeTool = tool;
    this.emitHud();
  }

  public setSpawnTeam(team: Team): void {
    this.spawnTeam = team;
    this.emitHud();
  }

  public togglePause(): void {
    this.isPaused = !this.isPaused;
    this.emitHud();
  }

  public setPaused(p: boolean): void {
    this.isPaused = p;
    this.emitHud();
  }

  public clearBlood(): void {
    this.decalCtx.clearRect(0, 0, this.W, this.H);
    this.bloodDrops = [];
    this.bloodPools = [];
    this.goreChunks = [];
    for (const r of this.ragdolls) {
      r.wetStepsLeft = 0;
      for (const s of r.sticks) s.bloodCoat = 0;
    }
    for (const w of this.weapons) w.bloodCoat = 0;
    for (const h of this.hazards) h.bloodCoat = 0;
    this.cb.onToast('Arena decals cleared', '#94a3b8');
  }

  public resize = (): void => {
    this.DPR = Math.min(2, window.devicePixelRatio || 1);
    this.W = Math.max(360, window.innerWidth);
    this.H = Math.max(360, window.innerHeight);
    this.canvas.width = Math.floor(this.W * this.DPR);
    this.canvas.height = Math.floor(this.H * this.DPR);
    this.ctx.setTransform(this.DPR, 0, 0, this.DPR, 0, 0);

    // Preserve wall decals on resize best effort
    this.decalCanvas.width = this.W;
    this.decalCanvas.height = this.H;

    // Half-resolution offscreen bloom buffer
    this.bloomCanvas.width = Math.max(180, Math.floor(this.W * 0.5));
    this.bloomCanvas.height = Math.max(180, Math.floor(this.H * 0.5));

    this.FLOOR_Y = this.H - Math.max(76, Math.min(108, this.H * 0.13));
    this.WALL_L = 16;
    this.WALL_R = this.W - 16;
    this.CEIL_Y = 16;
    this.rebuildInstancedRivets();
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.resize);
    this.canvas.addEventListener('mousedown', this.onDown);
    this.canvas.addEventListener('touchstart', this.onDown, { passive: true });
    window.addEventListener('mousemove', this.onMove);
    window.addEventListener('touchmove', this.onMove, { passive: true });
    window.addEventListener('mouseup', this.onUp);
    window.addEventListener('touchend', this.onUp);
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resize);
    this.canvas.removeEventListener('mousedown', this.onDown);
    this.canvas.removeEventListener('touchstart', this.onDown);
    window.removeEventListener('mousemove', this.onMove);
    window.removeEventListener('touchmove', this.onMove);
    window.removeEventListener('mouseup', this.onUp);
    window.removeEventListener('touchend', this.onUp);
  }

  private getPointerPos(e: MouseEvent | TouchEvent): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    const touch = 'touches' in e && e.touches.length > 0 ? e.touches[0] : null;
    const cx = touch ? touch.clientX : (e as MouseEvent).clientX;
    const cy = touch ? touch.clientY : (e as MouseEvent).clientY;
    return { x: cx - r.left, y: cy - r.top };
  }

  private onDown = (e: MouseEvent | TouchEvent): void => {
    if (e.target !== this.canvas) return;
    AudioEngine.init();
    const pos = this.getPointerPos(e);
    this.pointer.x = this.pointer.lx = pos.x;
    this.pointer.y = this.pointer.ly = pos.y;
    this.pointer.down = true;

    if (this.mode !== 'sandbox' && this.mode !== 'tutorial') return;

    if (this.activeTool === 'grab') {
      let best: VecPoint | null = null;
      let bd = 48;
      for (const r of this.ragdolls) {
        for (const p of r.points) {
          const d = Math.hypot(p.x - pos.x, p.y - pos.y);
          if (d < bd) {
            bd = d;
            best = p;
          }
        }
      }
      if (best) {
        this.pointer.grabbed = best;
        this.pointer.grabbedRagdoll = best.ragdoll;
        best.ragdoll.isGrabbed = true;
        best.ragdoll.bowDrawing = false;
        best.ragdoll.pendingStrike = false;
        this.markTut(0);
      }
    } else if (this.activeTool === 'delete') {
      if (this.deleteAt(pos.x, pos.y)) {
        this.markTut(2);
      }
    } else if (this.activeTool.startsWith('npc_')) {
      const wt = this.activeTool.slice(4) as WeaponType;
      this.spawnSandboxNpc(pos.x, Math.min(pos.y, this.FLOOR_Y - 78), this.spawnTeam, wt);
      AudioEngine.pop();
      this.markTut(2);
    } else if (this.activeTool.startsWith('wpn_')) {
      const wt = this.activeTool.slice(4) as WeaponType;
      this.weapons.push(new Weapon(pos.x, pos.y, wt));
      AudioEngine.pop();
    } else if (this.activeTool.startsWith('haz_')) {
      const ht = this.activeTool.slice(4) as Hazard['type'];
      this.hazards.push(new Hazard(pos.x, ht === 'spikes' ? this.FLOOR_Y - 8 : pos.y, ht));
      AudioEngine.pop();
      this.markTut(2);
    }
  };

  private onMove = (e: MouseEvent | TouchEvent): void => {
    const pos = this.getPointerPos(e);
    this.pointer.lx = this.pointer.x;
    this.pointer.ly = this.pointer.y;
    this.pointer.x = pos.x;
    this.pointer.y = pos.y;

    if (
      this.pointer.down &&
      this.activeTool === 'slash' &&
      (this.mode === 'sandbox' || this.mode === 'tutorial')
    ) {
      const dist = Math.hypot(this.pointer.x - this.pointer.lx, this.pointer.y - this.pointer.ly);
      if (dist > 4) {
        const vx = (this.pointer.x - this.pointer.lx) * 16;
        const vy = (this.pointer.y - this.pointer.ly) * 16;
        for (const r of this.ragdolls) {
          for (const p of r.points) {
            if (Math.hypot(p.x - this.pointer.x, p.y - this.pointer.y) < p.radius + 17) {
              this.damageRagdoll(r, 15, p, vx, vy, 1.45, 0.12, null, 'none');
              AudioEngine.splat();
              this.markTut(1);
            }
          }
        }
      }
    }
  };

  private onUp = (): void => {
    if (this.pointer.grabbedRagdoll) {
      this.pointer.grabbedRagdoll.isGrabbed = false;
      this.pointer.grabbedRagdoll.recoverTimer = 0.52;
      this.pointer.grabbedRagdoll = null;
    }
    this.pointer.down = false;
    this.pointer.grabbed = null;
  };

  private markTut(step: number): void {
    if (this.mode === 'tutorial' && this.tutStep === step && !this.tutDone[step]) {
      this.tutDone[step] = true;
      AudioEngine.heal();
      this.cb.onTutorialProgress(step);
      this.emitHud();
    }
  }

  public setTutorialStep(step: number): void {
    this.tutStep = Math.max(0, Math.min(3, step));
    this.emitHud();
  }

  private deleteAt(x: number, y: number): boolean {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      if (Math.hypot(this.hazards[i].x - x, this.hazards[i].y - y) < this.hazards[i].radius + 16) {
        this.hazards.splice(i, 1);
        AudioEngine.pop();
        return true;
      }
    }
    for (let i = this.weapons.length - 1; i >= 0; i--) {
      const w = this.weapons[i];
      if (
        Math.hypot(w.handle.x - x, w.handle.y - y) < 28 ||
        Math.hypot(w.tip.x - x, w.tip.y - y) < 28
      ) {
        if (w.owner) w.owner.weapon = null;
        this.weapons.splice(i, 1);
        AudioEngine.pop();
        return true;
      }
    }
    for (let i = this.ragdolls.length - 1; i >= 0; i--) {
      const r = this.ragdolls[i];
      if (r.points.some((p) => Math.hypot(p.x - x, p.y - y) < p.radius + 18)) {
        if (r.weapon) {
          const wi = this.weapons.indexOf(r.weapon);
          if (wi >= 0) this.weapons.splice(wi, 1);
        }
        this.ragdolls.splice(i, 1);
        AudioEngine.pop();
        return true;
      }
    }
    return false;
  }

  // ---- SPAWNERS & MODES ----

  private clearArena(): void {
    this.ragdolls = [];
    this.weapons = [];
    this.hazards = [];
    this.projectiles = [];
    this.bloodDrops = [];
    this.bloodPools = [];
    this.elemParticles = [];
    this.goreChunks = [];
    this.glowFlashes = [];
    this.groundRings = [];
    this.decalCtx.clearRect(0, 0, this.W, this.H);
    this.victory = null;
  }

  private createRagdoll(
    x: number,
    y: number,
    team: Team,
    card: FighterCard,
    level = 1,
    isSkeleton = false,
  ): Ragdoll {
    const r = new Ragdoll(x, y, team, card, level, isSkeleton);
    if (card.weapon && WEAPON_SPECS[card.weapon]) {
      const w = new Weapon(r.rHand.x, r.rHand.y, card.weapon, r.s);
      w.owner = r;
      this.weapons.push(w);
      r.weapon = w;
    }
    this.ragdolls.push(r);
    return r;
  }

  private spawnSandboxNpc(x: number, y: number, team: Team, wt: WeaponType): void {
    const spec = WEAPON_SPECS[wt];
    const card: FighterCard = {
      id: `sb_${wt}_${team}`,
      name: spec.name,
      title: 'Sandbox Unit',
      rarity: 'Common',
      element: 'none',
      weapon: wt,
      hp: wt === 'hammer' ? 195 : 138,
      dmg: 1.05,
      spd: 1.05,
      armor: wt === 'hammer' ? 0.2 : 0.1,
      scale: wt === 'hammer' ? 1.13 : 1.0,
      abilityName: 'None',
      abilityDesc: '',
      color: team === 'red' ? '#b91c1c' : '#1d4ed8',
      secondary: '#1e293b',
      visor: team === 'red' ? '#fde047' : '#7dd3fc',
      helmet: wt === 'archer' ? 'hood' : wt === 'hammer' ? 'greathelm' : 'sallet',
      cape: false,
      crateOnly: false,
      sources: [],
    };
    this.createRagdoll(x, y, team, card, 1);
  }

  public spawnEquippedSquad(showMsg = true): void {
    const ids = this.playerState.equipped.slice(0, 3);
    ids.forEach((id, i) => {
      const card = getCard(id);
      const lvl = getCardLevel(this.playerState.copies[id] ?? 1);
      const x = this.W * (0.2 + i * 0.085);
      this.createRagdoll(x, this.FLOOR_Y - 84, 'red', card, lvl);
    });
    if (showMsg) {
      this.cb.onToast('Equipped squad deployed', '#34d399');
    }
    this.emitHud();
  }

  public spawnProceduralWave(): void {
    const types = Object.keys(WEAPON_SPECS) as WeaponType[];
    for (let i = 0; i < 3; i++) {
      this.spawnSandboxNpc(
        this.W * (0.16 + i * 0.08),
        this.FLOOR_Y - 84,
        'red',
        types[Math.floor(Math.random() * types.length)],
      );
      this.spawnSandboxNpc(
        this.W * (0.84 - i * 0.08),
        this.FLOOR_Y - 84,
        'blue',
        types[Math.floor(Math.random() * types.length)],
      );
    }
    this.victory = null;
    this.cb.onToast('3v3 wave deployed', '#fbbf24');
    this.markTut(3);
    this.emitHud();
  }

  public usePotion(type: PotionType): boolean {
    const reds = this.ragdolls.filter((r) => r.team === 'red' && r.alive);
    if (!reds.length) {
      this.cb.onToast('No living allied fighters', '#f87171');
      return false;
    }
    AudioEngine.heal();
    for (const r of reds) {
      if (type === 'heal') {
        r.healFull();
        this.addFlash(r.chest.x, r.chest.y, 100, '#34d399', 0.5);
        this.addGroundRing(r.hip.x, this.FLOOR_Y, 68, '#34d399');
      } else if (type === 'rage') {
        r.rageTimer = 10;
        this.addFlash(r.chest.x, r.chest.y, 85, '#fb923c', 0.42);
      } else if (type === 'shield') {
        r.shieldTimer = 12;
        this.addFlash(r.chest.x, r.chest.y, 85, '#38bdf8', 0.42);
      }
    }
    const label = type === 'heal' ? 'Vital Elixir' : type === 'rage' ? 'Crimson Surge' : 'Aegis Tonic';
    this.cb.onToast(`${label} applied to squad`, '#34d399');
    return true;
  }

  public startMenu(): void {
    this.mode = 'menu';
    this.isPaused = false;
    this.clearArena();
    const lead = getCard(this.playerState.equipped[0] ?? 'sol_iron_sword');
    const showcase =
      CARD_POOL.find((c) => c.id === 'el_fire_striker') ??
      CARD_POOL.find((c) => c.element !== 'none') ??
      lead;
    this.createRagdoll(this.W * 0.34, this.FLOOR_Y - 84, 'red', lead, 1);
    const blueCard: FighterCard = {
      ...showcase,
      color: '#1e3a8a',
      secondary: '#0f172a',
      visor: '#67e8f9',
    };
    this.createRagdoll(this.W * 0.66, this.FLOOR_Y - 84, 'blue', blueCard, 1);
    this.emitHud();
  }

  public startCampaign(stage: number): void {
    this.mode = 'campaign';
    this.isPaused = false;
    this.stage = Math.max(1, stage);
    this.clearArena();
    this.spawnEquippedSquad(false);

    const enemyCount = Math.min(4, 1 + Math.floor((this.stage - 1) / 2));
    const elementalPool = CARD_POOL.filter((c) => c.crateOnly);
    const stdTypes: WeaponType[] = ['sword', 'axe', 'mace', 'spear', 'archer', 'thrower', 'hammer', 'dagger'];

    for (let i = 0; i < enemyCount; i++) {
      const useElemental = this.stage >= 3 && i === 0;
      let enemyCard: FighterCard;
      if (useElemental) {
        const template = elementalPool[(this.stage + i) % elementalPool.length];
        enemyCard = {
          ...template,
          hp: Math.round(template.hp * (0.78 + this.stage * 0.08)),
          dmg: template.dmg * (0.76 + this.stage * 0.05),
          color: '#1d4ed8',
          secondary: '#0f172a',
          visor: '#7dd3fc',
        };
      } else {
        const wt = stdTypes[(this.stage + i) % stdTypes.length];
        enemyCard = {
          id: `camp_e_${this.stage}_${i}`,
          name: `Stage ${this.stage} ${WEAPON_SPECS[wt].name}`,
          title: 'Arena Challenger',
          rarity: 'Common',
          element: 'none',
          weapon: wt,
          hp: 96 + this.stage * 24,
          dmg: 0.85 + this.stage * 0.09,
          spd: 1.0,
          armor: Math.min(0.32, this.stage * 0.03),
          scale: wt === 'hammer' ? 1.12 : 1.0,
          abilityName: 'None',
          abilityDesc: '',
          color: '#1e40af',
          secondary: '#1e293b',
          visor: '#67e8f9',
          helmet: wt === 'archer' ? 'hood' : wt === 'hammer' ? 'greathelm' : 'sallet',
          cape: false,
          crateOnly: false,
          sources: [],
        };
      }
      this.createRagdoll(this.W * (0.72 + i * 0.055), this.FLOOR_Y - 84, 'blue', enemyCard, 1);
    }

    if (this.stage >= 2) this.hazards.push(new Hazard(this.W * 0.5, this.FLOOR_Y - 8, 'spikes'));
    if (this.stage >= 3) this.hazards.push(new Hazard(this.W * 0.5, this.FLOOR_Y - 135, 'saw'));
    this.emitHud();
  }

  public startSandbox(): void {
    this.mode = 'sandbox';
    this.isPaused = false;
    this.clearArena();
    this.spawnEquippedSquad(false);
    this.spawnSandboxNpc(this.W * 0.68, this.FLOOR_Y - 84, 'blue', 'archer');
    this.spawnSandboxNpc(this.W * 0.78, this.FLOOR_Y - 84, 'blue', 'hammer');
    this.hazards.push(new Hazard(this.W * 0.5, this.FLOOR_Y - 140, 'saw'));
    this.emitHud();
  }

  public startTutorial(): void {
    this.mode = 'tutorial';
    this.isPaused = false;
    this.tutStep = 0;
    this.tutDone = [false, false, false, false];
    this.clearArena();
    this.spawnSandboxNpc(this.W * 0.42, this.FLOOR_Y - 84, 'red', 'sword');
    this.spawnSandboxNpc(this.W * 0.66, this.FLOOR_Y - 84, 'blue', 'spear');
    this.emitHud();
  }

  public resetCurrentMode(): void {
    if (this.mode === 'campaign') this.startCampaign(this.stage);
    else if (this.mode === 'sandbox') this.startSandbox();
    else if (this.mode === 'tutorial') this.startTutorial();
    else this.startMenu();
  }

  private emitHud(): void {
    const redAlive = this.ragdolls.filter((r) => r.team === 'red' && r.alive).length;
    const blueAlive = this.ragdolls.filter((r) => r.team === 'blue' && r.alive).length;
    this.cb.onHudUpdate({
      mode: this.mode,
      stage: this.stage,
      isPaused: this.isPaused,
      redAlive,
      blueAlive,
      victory: this.victory,
      tutStep: this.tutStep,
      tutDone: [...this.tutDone],
      activeTool: this.activeTool,
      spawnTeam: this.spawnTeam,
    });
  }

  // ---- REALISTIC LIQUID BLOOD & VFX ----

  private spawnBlood(
    x: number,
    y: number,
    vx: number,
    vy: number,
    count = 10,
    power = 1,
  ): void {
    for (let i = 0; i < count; i++) {
      if (this.bloodDrops.length > 520) this.bloodDrops.shift();
      const baseAng = Math.atan2(vy, vx);
      const spread = (Math.random() - 0.5) * 1.45;
      const roll = Math.random();
      const kind: BloodDrop['kind'] =
        roll < 0.3 ? 'mist' : roll < 0.78 ? 'drop' : 'glob';
      const speedMult = kind === 'mist' ? 1.35 : kind === 'glob' ? 0.65 : 1.0;
      const spd = (75 + Math.random() * 270) * power * speedMult;
      const radius =
        kind === 'mist'
          ? 1.1 + Math.random() * 1.2
          : kind === 'glob'
          ? 3.2 + Math.random() * 2.1
          : 1.8 + Math.random() * 1.8;

      this.bloodDrops.push({
        x,
        y,
        vx: Math.cos(baseAng + spread) * spd + vx * 0.22,
        vy: Math.sin(baseAng + spread) * spd - 45 - Math.random() * 85,
        r: radius,
        life: kind === 'mist' ? 0.38 + Math.random() * 0.25 : 0.8 + Math.random() * 0.7,
        maxLife: 1.2,
        kind,
        color:
          kind === 'mist'
            ? 'rgba(185, 28, 28, 0.72)'
            : kind === 'glob'
            ? '#6b0c12'
            : Math.random() > 0.35
            ? '#a3161b'
            : '#7f1116',
      });
    }
    // Project occasional high-velocity wall droplets onto the concrete decal layer
    if (power >= 0.9 && Math.random() < 0.55) {
      this.stainWall(x + vx * 0.08 + (Math.random() - 0.5) * 28, y + (Math.random() - 0.5) * 32, 4 + Math.random() * 10);
    }
  }

  private addBloodToPool(x: number, amount: number): void {
    // Merge with existing nearby pool for cohesive liquid surface tension
    for (const pool of this.bloodPools) {
      if (Math.abs(pool.x - x) < pool.targetRadius + 16) {
        pool.targetRadius = Math.min(115, pool.targetRadius + amount * 0.58);
        pool.depth = Math.min(1, pool.depth + amount * 0.035);
        pool.x = pool.x + (x - pool.x) * 0.08;
        return;
      }
    }
    if (this.bloodPools.length > 42) this.bloodPools.shift();
    this.bloodPools.push({
      x: Math.max(this.WALL_L + 12, Math.min(this.WALL_R - 12, x)),
      radius: 4,
      targetRadius: Math.min(48, 8 + amount * 1.4),
      depth: 0.45,
      age: 0,
      seed: Math.random() * Math.PI * 2,
    });
  }

  private stainWall(x: number, y: number, size: number): void {
    if (y > this.FLOOR_Y - 2 || y < this.CEIL_Y + 4) return;
    const g = this.decalCtx;
    g.save();
    g.fillStyle = Math.random() > 0.4 ? 'rgba(110, 12, 18, 0.46)' : 'rgba(68, 8, 12, 0.54)';
    g.beginPath();
    g.ellipse(x, y, size * 0.52, size * 0.85, (Math.random() - 0.5) * 0.5, 0, Math.PI * 2);
    g.fill();
    // Vertical gravity drip streak down brutalist concrete
    if (Math.random() < 0.6) {
      const dripLen = 10 + Math.random() * 28;
      g.fillStyle = 'rgba(72, 8, 14, 0.36)';
      g.fillRect(x - 1, y, 2, dripLen);
    }
    g.restore();
  }

  private spawnGore(x: number, y: number, count = 6, isSkeleton = false): void {
    for (let i = 0; i < count; i++) {
      if (this.goreChunks.length > 85) this.goreChunks.shift();
      const isBone = isSkeleton || i % 3 === 0;
      this.goreChunks.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 380,
        vy: -130 - Math.random() * 240,
        ang: Math.random() * Math.PI * 2,
        va: (Math.random() - 0.5) * 14,
        w: isBone ? 10 : 6.5,
        h: isBone ? 3.4 : 5,
        color: isBone ? '#e7e5d8' : '#7f1d1d',
        life: 3.6,
      });
    }
  }

  private spawnElemParticles(
    x: number,
    y: number,
    count: number,
    color: string,
    element: ElementalParticle['element'],
    speed = 220,
    glow = true,
  ): void {
    for (let i = 0; i < count; i++) {
      if (this.elemParticles.length > 260) this.elemParticles.shift();
      const a = Math.random() * Math.PI * 2;
      const s = (0.3 + Math.random() * 0.85) * speed;
      const life = 0.25 + Math.random() * 0.4;
      this.elemParticles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - (element === 'fire' ? 85 : element === 'sand' ? 20 : 15),
        r: element === 'spark' ? 2.2 : 3 + Math.random() * 4.5,
        life,
        maxLife: life,
        color,
        glow,
        element,
      });
    }
  }

  private addFlash(x: number, y: number, r: number, color: string, life = 0.22): void {
    this.glowFlashes.push({ x, y, r, color, life, maxLife: life });
  }

  private addGroundRing(x: number, y: number, maxR: number, color: string, life = 0.45): void {
    this.groundRings.push({ x, y, r: 8, maxR, color, life, maxLife: life });
  }

  // ---- DAMAGE & DISMEMBERMENT ----

  private damageRagdoll(
    r: Ragdoll,
    amount: number,
    hitPoint: VecPoint,
    ivx: number,
    ivy: number,
    cutAmt: number,
    bruiseAmt: number,
    attacker: Ragdoll | null,
    element: ElementType,
  ): void {
    if (this.mode === 'menu' || r.victoryIdle) return;
    const shieldMult = r.shieldTimer > 0 ? 0.35 : 1.0;
    const sandArmor = r.card.element === 'sand' ? 0.84 : 1.0;
    const dmg = amount * (1 - r.armor) * shieldMult * sandArmor;
    r.hp -= dmg;

    // Elemental on-hit effects (only crate-exclusive fighters carry elements!)
    if (attacker && element !== 'none') {
      if (element === 'necromancy' && attacker.alive) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + dmg * 0.3);
        this.spawnElemParticles(hitPoint.x, hitPoint.y, 4, '#4ade80', 'necromancy', 110);
      } else if (element === 'fire') {
        r.burnTimer = Math.max(r.burnTimer, 3.6);
        this.spawnElemParticles(hitPoint.x, hitPoint.y, 8, '#fb923c', 'fire', 170);
      } else if (element === 'ice') {
        r.chillTimer = Math.max(r.chillTimer, 4.0);
        if (Math.random() < 0.28) {
          r.freezeTimer = Math.max(r.freezeTimer, 1.35);
          AudioEngine.elementCast('ice');
        }
        this.spawnElemParticles(hitPoint.x, hitPoint.y, 8, '#67e8f9', 'ice', 160);
      } else if (element === 'water') {
        hitPoint.ox -= Math.sign(ivx || attacker.facing) * 10;
        r.hip.ox -= Math.sign(ivx || attacker.facing) * 9;
        this.spawnElemParticles(hitPoint.x, hitPoint.y, 10, '#38bdf8', 'water', 210);
      } else if (element === 'sand') {
        r.stunTimer = Math.max(r.stunTimer, 0.35);
        r.hip.ox -= Math.sign(ivx || attacker.facing) * 7;
        this.spawnElemParticles(hitPoint.x, hitPoint.y, 12, '#e6b86a', 'sand', 210, false);
      }
    }

    if (r.isSkeleton) {
      this.spawnGore(hitPoint.x, hitPoint.y, 2, true);
    } else if (cutAmt > 0 || bruiseAmt > 0.32) {
      const bloodCount = Math.min(20, Math.ceil(5 + dmg * 0.34));
      this.spawnBlood(hitPoint.x, hitPoint.y, ivx * 0.38, ivy * 0.38, bloodCount, 1.05);
      hitPoint.wetBlood = Math.min(1, hitPoint.wetBlood + 0.45);
      if (hitPoint.y > this.FLOOR_Y - 120) {
        this.addBloodToPool(hitPoint.x, 2 + dmg * 0.18);
      }
    }

    for (const st of r.sticks) {
      if (st.severed) continue;
      if (st.a === hitPoint || st.b === hitPoint) {
        st.bruise = Math.min(1, st.bruise + bruiseAmt);
        if (!r.isSkeleton) st.bloodCoat = Math.min(1, st.bloodCoat + 0.25);
        if (cutAmt > 0) {
          st.cuts += cutAmt;
          if (st.severable && st.cuts >= 3.0) {
            this.severStick(r, st, ivx, ivy);
          }
        }
        break;
      }
    }

    if (r.hp <= 0 && r.alive) {
      r.alive = false;
      r.bowDrawing = false;
      r.pendingStrike = false;
      if (r.weapon && r.weapon.owner === r) {
        r.weapon.owner = null;
        r.weapon = null;
      }
      // Necromancer raises fallen enemy once as an allied skeleton
      if (
        attacker &&
        attacker.card.element === 'necromancy' &&
        attacker.alive &&
        !r.isSkeleton &&
        !r.raisedFromEnemy
      ) {
        r.raisedFromEnemy = true;
        this.summonSkeleton(attacker, r.hip.x);
      }
      if (this.mode === 'campaign' && r.team !== 'red' && !r.isSkeleton) {
        this.cb.onMoneyChange(45 + this.stage * 15);
      }
    }
  }

  private severStick(r: Ragdoll, st: LimbStick, ivx: number, ivy: number): void {
    st.severed = true;
    st.a.spurtTimer = r.isSkeleton ? 0 : 3.2;
    st.b.spurtTimer = r.isSkeleton ? 0 : 1.8;
    AudioEngine.sever();
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.055);
    this.screenShake = Math.max(this.screenShake, 13);

    const mx = (st.a.x + st.b.x) * 0.5;
    const my = (st.a.y + st.b.y) * 0.5;
    if (!r.isSkeleton) {
      this.spawnBlood(mx, my, ivx, ivy - 95, 30, 1.55);
      this.addBloodToPool(mx, 14);
      this.stainWall(mx, my, 16);
    }
    this.spawnGore(mx, my, 8, r.isSkeleton);
    this.addFlash(mx, my, 56, '#ef4444', 0.25);

    if (st.a === r.head || st.b === r.head) {
      r.hp = 0;
      r.alive = false;
    }
    if (r.weapon && (st.b === r.rHand || st.a === r.rElbow)) {
      r.weapon.owner = null;
      r.weapon = null;
    }
    if (this.mode === 'campaign' && r.team !== 'red' && !r.isSkeleton) {
      this.cb.onMoneyChange(25);
    }
  }

  private summonSkeleton(caster: Ragdoll, spawnX: number): void {
    const activeSkels = this.ragdolls.filter(
      (o) => o.isSkeleton && o.team === caster.team && o.alive,
    ).length;
    if (activeSkels >= 3) return;
    const wt: WeaponType = Math.random() > 0.45 ? 'sword' : 'spear';
    const skelCard: FighterCard = {
      id: 'skel_thrall',
      name: 'Skeletal Thrall',
      title: 'Summon',
      rarity: 'Common',
      element: 'none',
      weapon: wt,
      hp: 68,
      dmg: 0.72,
      spd: 1.05,
      armor: 0.08,
      scale: 0.96,
      abilityName: 'None',
      abilityDesc: '',
      color: '#3f3f46',
      secondary: '#18181b',
      visor: caster.team === 'red' ? '#4ade80' : '#67e8f9',
      helmet: 'skull',
      cape: false,
      crateOnly: false,
      sources: [],
    };
    this.createRagdoll(
      Math.max(this.WALL_L + 40, Math.min(this.WALL_R - 40, spawnX)),
      this.FLOOR_Y - 82,
      caster.team,
      skelCard,
      1,
      true,
    );
    this.addGroundRing(spawnX, this.FLOOR_Y, 64, '#4ade80', 0.65);
    this.spawnElemParticles(spawnX, this.FLOOR_Y - 24, 16, '#4ade80', 'necromancy', 180);
    AudioEngine.elementCast('necromancy');
  }

  private triggerElementalAbility(r: Ragdoll, target: Ragdoll, dist: number): void {
    const el = r.card.element;
    if (el === 'none') return;

    r.castAnimTimer = 0.45;

    if (el === 'necromancy' && r.card.id === 'el_necro_sovereign') {
      this.summonSkeleton(r, r.hip.x + r.facing * 52);
      r.elementCd = 5.4;
      return;
    }

    if (el === 'fire' && dist < 440) {
      const dx = target.chest.x - r.lHand.x;
      const dy = target.chest.y - r.lHand.y - 24;
      const d = Math.hypot(dx, dy) || 1;
      this.projectiles.push(
        new Projectile(
          r.lHand.x,
          r.lHand.y,
          (dx / d) * 560,
          (dy / d) * 560,
          'fireball',
          r,
          30 * r.dmgMult,
          0.6,
          'fire',
        ),
      );
      this.spawnElemParticles(r.lHand.x, r.lHand.y, 12, '#fb923c', 'fire', 190);
      this.addFlash(r.lHand.x, r.lHand.y, 60, '#fb923c', 0.25);
      AudioEngine.elementCast('fire');
      r.elementCd = r.card.rarity === 'Legendary' ? 2.8 : 4.2;
      return;
    }

    if (el === 'ice' && dist < 460) {
      const dx = target.chest.x - r.lHand.x;
      const dy = target.chest.y - r.lHand.y - 18;
      const d = Math.hypot(dx, dy) || 1;
      this.projectiles.push(
        new Projectile(
          r.lHand.x,
          r.lHand.y,
          (dx / d) * 690,
          (dy / d) * 690,
          'iceshard',
          r,
          24 * r.dmgMult,
          1.2,
          'ice',
        ),
      );
      this.spawnElemParticles(r.lHand.x, r.lHand.y, 10, '#67e8f9', 'ice', 180);
      AudioEngine.elementCast('ice');
      r.elementCd = 3.2;
      return;
    }

    if (el === 'water' && dist < 390) {
      const dx = target.chest.x - r.lHand.x;
      const dy = target.chest.y - r.lHand.y - 20;
      const d = Math.hypot(dx, dy) || 1;
      this.projectiles.push(
        new Projectile(
          r.lHand.x,
          r.lHand.y,
          (dx / d) * 590,
          (dy / d) * 590,
          'waterlance',
          r,
          26 * r.dmgMult,
          0.5,
          'water',
        ),
      );
      this.spawnElemParticles(r.lHand.x, r.lHand.y, 12, '#38bdf8', 'water', 200);
      AudioEngine.elementCast('water');
      r.elementCd = 3.4;
      return;
    }

    if (el === 'sand' && dist < 310) {
      // Sweeping pressurized sand gust that staggers and shoves foes
      const dir = r.facing;
      for (const foe of this.ragdolls) {
        if (!foe.alive || foe.team === r.team) continue;
        const dx = foe.hip.x - r.hip.x;
        if (Math.sign(dx) === dir && Math.abs(dx) < 320) {
          this.damageRagdoll(foe, 18 * r.dmgMult, foe.chest, dir * 320, -60, 0.25, 0.6, r, 'sand');
          foe.hip.ox -= dir * 18;
          foe.chest.ox -= dir * 16;
          foe.stunTimer = Math.max(foe.stunTimer, 0.45);
        }
      }
      for (let k = 0; k < 28; k++) {
        this.elemParticles.push({
          x: r.lHand.x + Math.random() * 22 * dir,
          y: r.lHand.y + (Math.random() - 0.5) * 44,
          vx: dir * (280 + Math.random() * 280),
          vy: (Math.random() - 0.5) * 90,
          r: 2.5 + Math.random() * 4,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          color: '#e6b86a',
          glow: false,
          element: 'sand',
        });
      }
      AudioEngine.elementCast('sand');
      r.elementCd = 3.5;
      return;
    }

    if (el === 'telekinesis' && dist < 410) {
      // Lift target straight up overhead then slam into concrete floor!
      target.teleLiftTimer = 1.05;
      target.teleCaster = r;
      target.bowDrawing = false;
      target.pendingStrike = false;
      this.addFlash(target.chest.x, target.chest.y, 75, '#c084fc', 0.45);
      this.addGroundRing(target.hip.x, this.FLOOR_Y, 54, '#d8b4fe', 0.6);
      AudioEngine.elementCast('telekinesis');
      r.elementCd = r.card.rarity === 'Legendary' ? 3.2 : 4.2;
    }
  }

  private explodeHazard(h: Hazard): void {
    if (h.exploded) return;
    h.exploded = true;
    AudioEngine.boom();
    this.screenShake = Math.max(this.screenShake, 24);
    this.addFlash(h.x, h.y, 210, '#fb923c', 0.45);
    this.addGroundRing(h.x, this.FLOOR_Y, 165, '#f97316', 0.55);
    this.spawnElemParticles(h.x, h.y, 38, '#fde047', 'spark', 410, true);
    this.spawnElemParticles(h.x, h.y, 18, '#fb923c', 'fire', 260, true);
    this.spawnGore(h.x, h.y, 8, false);

    // Scorch decal on concrete floor
    const g = this.decalCtx;
    g.save();
    const scorch = g.createRadialGradient(h.x, this.FLOOR_Y + 4, 8, h.x, this.FLOOR_Y + 4, 92);
    scorch.addColorStop(0, 'rgba(6, 6, 8, 0.92)');
    scorch.addColorStop(1, 'rgba(6, 6, 8, 0)');
    g.fillStyle = scorch;
    g.beginPath();
    g.ellipse(h.x, this.FLOOR_Y + 4, 92, 16, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    for (const r of this.ragdolls) {
      for (const p of r.points) {
        const dx = p.x - h.x;
        const dy = p.y - h.y;
        const d = Math.hypot(dx, dy);
        if (d < 250) {
          const f = (1 - d / 250) * 35;
          const nx = dx / (d || 1);
          const ny = dy / (d || 1);
          p.ox -= nx * f;
          p.oy -= ny * f - 10;
          this.damageRagdoll(r, f * 2.2, p, nx * 420, ny * 420, 1.35, 0.85, null, 'fire');
        }
      }
    }
  }

  // ---- AI & ARTICULATED ANIMATIONS ----

  private updateFighterAI(r: Ragdoll, dt: number): void {
    if (r.rageTimer > 0) r.rageTimer -= dt;
    if (r.shieldTimer > 0) r.shieldTimer -= dt;
    if (r.healGlow > 0) r.healGlow -= dt;
    if (r.castAnimTimer > 0) r.castAnimTimer -= dt;
    if (r.chillTimer > 0) r.chillTimer -= dt;
    if (r.stunTimer > 0) r.stunTimer -= dt;
    if (r.footprintCooldown > 0) r.footprintCooldown -= dt;

    // Elemental passive: Water steady regen
    if (r.alive && r.card.element === 'water' && r.hp < r.maxHp) {
      r.hp = Math.min(r.maxHp, r.hp + dt * 4.5);
    }

    // Elemental burn DOT
    if (r.burnTimer > 0) {
      r.burnTimer -= dt;
      r.burnTick -= dt;
      if (Math.random() < 0.35) {
        this.spawnElemParticles(r.chest.x + (Math.random() - 0.5) * 18, r.chest.y, 1, '#fb923c', 'fire', 70);
      }
      if (r.burnTick <= 0 && r.alive && this.mode !== 'menu') {
        r.burnTick = 0.45;
        this.damageRagdoll(r, 6.5, r.chest, 0, -40, 0, 0.08, null, 'none');
      }
    }

    // Freeze lock
    if (r.freezeTimer > 0) {
      r.freezeTimer -= dt;
      for (const p of r.points) {
        p.ox = p.x;
        p.oy = p.y;
      }
      return;
    }

    // Telekinesis lift & brutal floor slam
    if (r.teleLiftTimer > 0) {
      r.teleLiftTimer -= dt;
      if (r.teleLiftTimer > 0.25) {
        const hoverY = this.FLOOR_Y - 260;
        r.chest.y += (hoverY - r.chest.y) * 0.14;
        r.hip.y += (hoverY + 32 - r.hip.y) * 0.12;
        r.head.y += (hoverY - 36 - r.head.y) * 0.12;
        r.chest.ox = r.chest.x;
        r.chest.oy = r.chest.y;
        if (Math.random() < 0.4) {
          this.spawnElemParticles(r.hip.x, r.hip.y, 1, '#d8b4fe', 'telekinesis', 90);
        }
      } else if (r.teleLiftTimer <= 0.25 && r.teleLiftTimer > 0.18) {
        // Brutal downward slam
        for (const p of r.points) {
          p.oy = p.y - 36;
        }
        r.isAirborne = true;
        r.airbornePeakVy = 36;
        this.addFlash(r.chest.x, r.chest.y, 70, '#c084fc', 0.25);
        AudioEngine.whoosh();
      }
      return;
    }

    // Immediate limp ragdoll when dead, grabbed, stunned, or recovering
    if (!r.alive || r.isGrabbed || r.stunTimer > 0) return;
    if (r.recoverTimer > 0) {
      r.recoverTimer -= dt;
      return;
    }

    // Find closest living enemy
    let target: Ragdoll | null = null;
    let bestD = Infinity;
    for (const o of this.ragdolls) {
      if (o === r || !o.alive || o.team === r.team) continue;
      const d = Math.abs(o.hip.x - r.hip.x);
      if (d < bestD) {
        bestD = d;
        target = o;
      }
    }

    const headOk = !r.sticks[0].severed;
    const lLegOk = !r.sticks[7].severed && !r.sticks[8].severed;
    const rLegOk = !r.sticks[9].severed && !r.sticks[10].severed;
    const legsCount = (lLegOk ? 1 : 0) + (rLegOk ? 1 : 0);
    if (!headOk || legsCount === 0) return;

    const wSpec = r.weapon ? r.weapon.spec : WEAPON_SPECS.sword;
    const isRanged = wSpec.ranged && !!r.weapon;
    let moveDir = 0;

    if (r.victoryIdle) {
      moveDir = 0;
    } else if (this.mode === 'menu' || this.mode === 'tutorial') {
      const cycle = Math.sin(this.elapsed * 0.45 + r.patrolOffset);
      moveDir = Math.abs(cycle) > 0.25 ? Math.sign(cycle) : 0;
      if (moveDir !== 0) r.facing = moveDir > 0 ? 1 : -1;
    } else if (target) {
      r.facing = target.hip.x > r.hip.x ? 1 : -1;
      if (isRanged) {
        if (bestD < 225) {
          moveDir = -r.facing;
          r.jumpCd -= dt;
          if (r.jumpCd <= 0 && r.lFoot.y >= this.FLOOR_Y - r.lFoot.radius - 10) {
            r.hip.oy += 19;
            r.hip.ox += r.facing * 12;
            r.jumpCd = 1.5;
          }
        } else if (bestD > 410) {
          moveDir = r.facing;
        }
      } else {
        const stopDist = wSpec.range * 0.72 * r.s;
        if (bestD > stopDist) moveDir = r.facing;
        else if (bestD < 48 * r.s) moveDir = -r.facing * 0.35;
      }
    }

    // Grounded, foot-planted walking animation with chill/rage cadence
    const chillMult = r.chillTimer > 0 ? 0.5 : 1.0;
    const legSupport = legsCount === 2 ? 1.0 : 0.55;
    const spdMult = (r.card.spd || 1) * (r.rageTimer > 0 ? 1.3 : 1) * chillMult;
    const gaitRate = (Math.abs(moveDir) > 0.05 ? 4.1 : 1.1) * (0.85 + 0.15 * spdMult) * legSupport;
    r.gaitPhase = (r.gaitPhase + dt * gaitRate) % (Math.PI * 2);

    const bob =
      Math.abs(Math.sin(r.gaitPhase)) * (Math.abs(moveDir) > 0.05 ? 7.2 : 2.1) * r.s;
    const lean =
      (r.windupTimer > 0 ? -r.facing * 9 : moveDir * 10.5) * r.s * legSupport;
    const hipTargetY = this.FLOOR_Y - 63 * r.s - bob;

    r.hip.y += (hipTargetY - r.hip.y) * 0.22;
    r.chest.x += (r.hip.x + lean * 0.65 - r.chest.x) * 0.2;
    r.chest.y += (r.hip.y - 31 * r.s - r.chest.y) * 0.24;
    r.neck.x += (r.hip.x + lean * 0.85 - r.neck.x) * 0.2;
    r.neck.y += (r.chest.y - 24 * r.s - r.neck.y) * 0.24;
    r.head.x += (r.hip.x + lean - r.head.x) * 0.18;
    r.head.y += (r.neck.y - 18 * r.s - r.head.y) * 0.24;

    // Two-leg articulated IK gait solver + wet blood footprint tracking
    const solveLeg = (
      knee: VecPoint,
      foot: VecPoint,
      offset: number,
      key: 'l' | 'r',
      intact: boolean,
    ) => {
      if (!intact) return;
      const p = (r.gaitPhase + offset) % (Math.PI * 2);
      const stepSign = Math.sign(moveDir || r.facing);
      const span = (Math.abs(moveDir) > 0.05 ? 24 : 6) * r.s * stepSign;

      if (p < Math.PI) {
        const t = p / Math.PI;
        if (t < 0.16 || Math.abs(r.plantX[key] - r.hip.x) > 50 * r.s) {
          r.plantX[key] = r.hip.x + span * 0.56;
          // Wet boot steps in blood pool
          if (r.wetStepsLeft > 0 && r.footprintCooldown <= 0) {
            r.wetStepsLeft--;
            r.footprintCooldown = 0.26;
            this.addBloodToPool(foot.x, 0.9);
          }
        }
        foot.x += (r.plantX[key] - foot.x) * 0.55;
        foot.y += (this.FLOOR_Y - foot.radius - foot.y) * 0.55;
        foot.ox = foot.x;
        foot.oy = foot.y;
        if (Math.abs(moveDir) > 0.05) {
          r.hip.ox -= moveDir * 0.98 * (0.85 + 0.15 * spdMult) * legSupport;
        }
      } else {
        const st = (p - Math.PI) / Math.PI;
        const tx = r.hip.x + (st - 0.5) * 2 * Math.abs(span) * stepSign;
        const ty =
          this.FLOOR_Y -
          foot.radius -
          (Math.abs(moveDir) > 0.05 ? 21 : 3) * r.s * Math.sin(st * Math.PI);
        foot.x += (tx - foot.x) * 0.3;
        foot.y += (ty - foot.y) * 0.36;
      }

      knee.x += ((r.hip.x + foot.x) * 0.5 + r.facing * 7 * r.s - knee.x) * 0.28;
      knee.y += ((r.hip.y + foot.y) * 0.5 - 3.5 * r.s - knee.y) * 0.28;
    };

    solveLeg(r.lKnee, r.lFoot, 0, 'l', lLegOk);
    solveLeg(r.rKnee, r.rFoot, Math.PI, 'r', rLegOk);

    // Off-hand arm counterbalance or elemental cast pose
    if (r.castAnimTimer > 0) {
      r.lElbow.x += (r.chest.x + r.facing * 16 * r.s - r.lElbow.x) * 0.25;
      r.lElbow.y += (r.chest.y - 10 * r.s - r.lElbow.y) * 0.25;
      r.lHand.x += (r.chest.x + r.facing * 36 * r.s - r.lHand.x) * 0.3;
      r.lHand.y += (r.chest.y - 14 * r.s - r.lHand.y) * 0.3;
    } else if (!r.bowDrawing) {
      const armSwing = Math.sin(r.gaitPhase + Math.PI) * 14 * r.s * (Math.abs(moveDir) > 0.05 ? 1 : 0.25);
      r.lElbow.x += (r.chest.x - r.facing * 12 * r.s + armSwing * 0.45 - r.lElbow.x) * 0.16;
      r.lElbow.y += (r.chest.y + 8 * r.s - r.lElbow.y) * 0.18;
      r.lHand.x += (r.chest.x - r.facing * 10 * r.s + armSwing - r.lHand.x) * 0.16;
      r.lHand.y += (r.hip.y + 2 * r.s - r.lHand.y) * 0.18;
    }

    // Bind weapon handle cleanly to right hand
    if (r.weapon && r.weapon.owner === r) {
      r.weapon.handle.x = r.rHand.x;
      r.weapon.handle.y = r.rHand.y;
      r.weapon.handle.ox = r.rHand.ox;
      r.weapon.handle.oy = r.rHand.oy;
      r.weapon.ribbonPhase += dt * (4 + Math.abs(moveDir) * 5);

      if (r.victoryIdle) {
        r.weapon.drawRatio = 0;
        r.rHand.x += (r.chest.x + r.facing * 14 * r.s - r.rHand.x) * 0.18;
        r.rHand.y += (r.hip.y + 4 * r.s - r.rHand.y) * 0.18;
        r.weapon.tip.x += (r.rHand.x + r.facing * 14 - r.weapon.tip.x) * 0.18;
        r.weapon.tip.y += (r.rHand.y - 34 - r.weapon.tip.y) * 0.18;
      }
    }

    if (r.victoryIdle || this.mode === 'menu' || this.mode === 'tutorial' || !target) {
      return;
    }

    // ---- ELEMENTAL POWER COOLDOWN ----
    if (r.card.element !== 'none') {
      r.elementCd -= dt * chillMult;
      if (r.elementCd <= 0) {
        this.triggerElementalAbility(r, target, bestD);
      }
    }

    // ---- TELEKINESIS PROJECTILE DEFLECTION ----
    if (r.card.id === 'el_psi_archon') {
      for (const pr of this.projectiles) {
        if (pr.stuck || pr.team === r.team || pr.deflected) continue;
        if (Math.hypot(pr.x - r.chest.x, pr.y - r.chest.y) < 115) {
          pr.deflected = true;
          pr.team = r.team;
          pr.owner = r;
          pr.vx = -pr.vx * 1.15;
          pr.vy -= 40;
          this.addFlash(pr.x, pr.y, 44, '#d8b4fe', 0.25);
          AudioEngine.elementCast('telekinesis');
        }
      }
    }

    // ---- BOW DRAWING ANIMATION ----
    if (r.bowDrawing && r.weapon && r.weapon.type === 'archer') {
      const aimTarget = r.bowTarget && r.bowTarget.alive ? r.bowTarget : target;
      const dx = aimTarget.chest.x - r.chest.x;
      const dy = aimTarget.chest.y - r.chest.y - Math.min(88, Math.abs(dx) * 0.22);
      const ang = Math.atan2(dy, dx);
      r.bowDrawTime += dt * chillMult;
      const drawDur = 0.56 / (r.rageTimer > 0 ? 1.35 : 1);
      r.weapon.drawRatio = Math.min(1, r.bowDrawTime / drawDur);

      // Front bow hand aimed directly at target; off-hand pulls string back!
      r.rHand.x += (r.chest.x + Math.cos(ang) * 28 * r.s - r.rHand.x) * 0.35;
      r.rHand.y += (r.chest.y + Math.sin(ang) * 28 * r.s - r.rHand.y) * 0.35;
      r.weapon.tip.x = r.rHand.x + Math.cos(ang) * r.weapon.len * 0.72;
      r.weapon.tip.y = r.rHand.y + Math.sin(ang) * r.weapon.len * 0.72;
      r.lHand.x += (r.rHand.x - Math.cos(ang) * (10 + 18 * r.weapon.drawRatio) - r.lHand.x) * 0.4;
      r.lHand.y += (r.rHand.y - Math.sin(ang) * (10 + 18 * r.weapon.drawRatio) - r.lHand.y) * 0.4;

      if (r.bowDrawTime >= drawDur) {
        const d = Math.hypot(dx, dy) || 1;
        const speed = 710;
        const dmg = wSpec.dmg * r.dmgMult * (r.rageTimer > 0 ? 1.45 : 1);
        const kind = r.card.element === 'ice' ? 'iceshard' : 'arrow';
        this.projectiles.push(
          new Projectile(
            r.rHand.x,
            r.rHand.y,
            (dx / d) * speed,
            (dy / d) * speed,
            kind,
            r,
            dmg,
            wSpec.cut,
            r.card.element,
          ),
        );
        AudioEngine.twang();
        r.bowDrawing = false;
        r.bowDrawTime = 0;
        r.weapon.drawRatio = 0;
      }
      return;
    }

    // ---- MELEE WINDUP & FOLLOW-THROUGH ----
    if (r.windupTimer > 0) {
      r.windupTimer -= dt * chillMult;
      // Distinct weapon anticipation pose
      if (r.weapon) {
        if (r.swingStyle === 'overhead') {
          r.rHand.x += (r.head.x - r.facing * 12 * r.s - r.rHand.x) * 0.35;
          r.rHand.y += (r.head.y - 26 * r.s - r.rHand.y) * 0.35;
          r.weapon.tip.x += (r.rHand.x - r.facing * 38 - r.weapon.tip.x) * 0.35;
          r.weapon.tip.y += (r.rHand.y - 46 - r.weapon.tip.y) * 0.35;
        } else if (r.swingStyle === 'slash') {
          r.rHand.x += (r.chest.x - r.facing * 20 * r.s - r.rHand.x) * 0.32;
          r.rHand.y += (r.chest.y - 18 * r.s - r.rHand.y) * 0.32;
          r.weapon.tip.x += (r.rHand.x - r.facing * 42 - r.weapon.tip.x) * 0.3;
          r.weapon.tip.y += (r.rHand.y - 36 - r.weapon.tip.y) * 0.3;
        } else if (r.swingStyle === 'thrust' || r.swingStyle === 'throw') {
          r.rHand.x += (r.chest.x - r.facing * 28 * r.s - r.rHand.x) * 0.36;
          r.rHand.y += (r.chest.y - (r.swingStyle === 'throw' ? 22 : 2) * r.s - r.rHand.y) * 0.34;
          r.weapon.tip.x += (r.rHand.x + r.facing * r.weapon.len * 0.85 - r.weapon.tip.x) * 0.32;
          r.weapon.tip.y += (r.rHand.y - 6 - r.weapon.tip.y) * 0.32;
        }
      }
      if (r.windupTimer <= 0 && r.pendingStrike) {
        r.pendingStrike = false;
        if (r.swingStyle === 'throw') {
          // Whip forward to hurl javelin
          const dx = target.chest.x - r.rHand.x;
          const dy = target.chest.y - r.rHand.y - Math.min(92, Math.abs(dx) * 0.24);
          const d = Math.hypot(dx, dy) || 1;
          const dmg = wSpec.dmg * r.dmgMult * (r.rageTimer > 0 ? 1.45 : 1);
          const kind = r.card.element === 'water' ? 'waterlance' : 'spear';
          this.projectiles.push(
            new Projectile(
              r.rHand.x,
              r.rHand.y,
              (dx / d) * 610,
              (dy / d) * 610,
              kind,
              r,
              dmg,
              wSpec.cut,
              r.card.element,
            ),
          );
          r.rHand.ox -= (dx / d) * 28;
          AudioEngine.whoosh();
        } else {
          // Explosive melee strike impulse
          r.swingActive = 0.28;
          const dx = target.chest.x - r.rHand.x;
          const dy = target.chest.y - r.rHand.y;
          const d = Math.hypot(dx, dy) || 1;
          const isThrust = r.swingStyle === 'thrust';
          const isOverhead = r.swingStyle === 'overhead';
          const lunge = Math.min(10, (isThrust ? 8.5 : 6) * r.s);
          r.hip.ox -= r.facing * lunge;
          r.chest.ox -= r.facing * lunge * 0.85;
          const force = (isOverhead ? 48 : isThrust ? 44 : 40) * r.dmgMult;
          r.rHand.ox -= (dx / d) * force;
          r.rHand.oy -= (dy / d) * force + (isOverhead ? -16 : 6);
          if (r.weapon && r.weapon.owner === r) {
            r.weapon.tip.ox -= (dx / d) * force * 1.75;
            r.weapon.tip.oy -= (dy / d) * force * (isThrust ? 1.05 : 1.55) + (isOverhead ? -24 : 8);
          }
          AudioEngine.whoosh();
        }
      }
      return;
    }

    // ---- TRIGGER NEW ATTACK ----
    r.attackCd -= dt * chillMult;
    if (isRanged && bestD < wSpec.range && r.attackCd <= 0) {
      r.attackCd = wSpec.cooldown / (r.rageTimer > 0 ? 1.35 : 1);
      if (wSpec.swingStyle === 'bow') {
        r.bowDrawing = true;
        r.bowDrawTime = 0;
        r.bowTarget = target;
      } else {
        r.swingStyle = 'throw';
        r.windupTimer = 0.22;
        r.pendingStrike = true;
      }
    } else if (!isRanged && bestD < wSpec.range * r.s && r.attackCd <= 0) {
      r.attackCd = wSpec.cooldown / (r.rageTimer > 0 ? 1.35 : 1);
      r.swingStyle = wSpec.swingStyle;
      r.windupDur = wSpec.swingStyle === 'overhead' ? 0.26 : wSpec.id === 'dagger' ? 0.1 : 0.18;
      r.windupTimer = r.windupDur;
      r.pendingStrike = true;
    }
  }

  // ---- PHYSICS STEP ----

  private stepPhysics(dt: number): void {
    this.elapsed += dt;
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    const drag = 0.992;

    for (const r of this.ragdolls) {
      this.updateFighterAI(r, dt);
    }

    for (const r of this.ragdolls) {
      for (const p of r.points) {
        if (this.pointer.grabbed === p) continue;
        const vx = (p.x - p.ox) * drag;
        const vy = (p.y - p.oy) * drag;
        p.ox = p.x;
        p.oy = p.y;
        p.x += vx;
        p.y += vy + GRAVITY * dt * dt;

        // Arterial heartbeat spurt on severed limbs
        if (p.spurtTimer > 0) {
          p.spurtTimer -= dt;
          const beat = Math.pow(Math.max(0, Math.sin(this.elapsed * 10.5)), 4);
          if (Math.random() < 0.22 + beat * 0.55) {
            this.spawnBlood(
              p.x,
              p.y,
              (Math.random() - 0.5) * 90 + r.facing * 50,
              -120 - beat * 165,
              1,
              0.7 + beat * 0.55,
            );
          }
        }
      }

      // Update fluttering cape nodes
      if (r.capeNodes.length > 0) {
        r.capeNodes[0].x = r.neck.x - r.facing * 4 * r.s;
        r.capeNodes[0].y = r.neck.y + 4 * r.s;
        const wind = Math.sin(this.elapsed * 2.5 + r.patrolOffset) * 18;
        for (let i = 1; i < r.capeNodes.length; i++) {
          const n = r.capeNodes[i];
          const vx = (n.x - n.ox) * 0.94;
          const vy = (n.y - n.oy) * 0.94;
          n.ox = n.x;
          n.oy = n.y;
          n.x += vx + (wind - r.facing * 24) * dt * dt * 8;
          n.y += vy + GRAVITY * 0.35 * dt * dt;
        }
        for (let iter = 0; iter < 3; iter++) {
          for (let i = 1; i < r.capeNodes.length; i++) {
            const a = r.capeNodes[i - 1];
            const b = r.capeNodes[i];
            const seg = 16 * r.s;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy) || 0.001;
            if (d > seg) {
              const diff = (d - seg) / d;
              b.x -= dx * diff;
              b.y -= dy * diff;
            }
            if (b.y > this.FLOOR_Y - 2) b.y = this.FLOOR_Y - 2;
          }
        }
      }
    }

    for (const w of this.weapons) {
      for (const p of [w.handle, w.tip]) {
        if (w.owner && p === w.handle) continue;
        const vx = (p.x - p.ox) * drag;
        const vy = (p.y - p.oy) * drag;
        p.ox = p.x;
        p.oy = p.y;
        p.x += vx;
        p.y += vy + GRAVITY * dt * dt;
      }

      // Dripping blood off coated weapons
      if (w.bloodCoat > 0.35) {
        w.dripTimer -= dt;
        if (w.dripTimer <= 0) {
          w.dripTimer = 0.45 + Math.random() * 0.5;
          w.bloodCoat = Math.max(0.22, w.bloodCoat - 0.02);
          this.bloodDrops.push({
            x: w.tip.x,
            y: w.tip.y,
            vx: (Math.random() - 0.5) * 18,
            vy: 20,
            r: 2.1,
            life: 0.7,
            maxLife: 0.7,
            kind: 'drop',
            color: '#7f1116',
          });
        }
      }

      // Weapon swing trail recording
      for (let i = w.trail.length - 1; i >= 0; i--) {
        w.trail[i].age += dt;
        if (w.trail[i].age > 0.16) w.trail.splice(i, 1);
      }
      if (w.owner && w.owner.swingActive > 0) {
        w.trail.push({
          x: w.tip.x,
          y: w.tip.y,
          hx: w.handle.x,
          hy: w.handle.y,
          age: 0,
        });
      }
    }

    if (this.pointer.down && this.pointer.grabbed) {
      this.pointer.grabbed.x = this.pointer.x;
      this.pointer.grabbed.y = this.pointer.y;
    }

    const solveStick = (
      a: { x: number; y: number; mass: number },
      b: { x: number; y: number; mass: number },
      len: number,
    ) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.001;
      const diff = (d - len) / d;
      const invA = 1 / a.mass;
      const invB = 1 / b.mass;
      const sum = invA + invB;
      if (this.pointer.grabbed !== a) {
        a.x += dx * diff * (invA / sum);
        a.y += dy * diff * (invA / sum);
      }
      if (this.pointer.grabbed !== b) {
        b.x -= dx * diff * (invB / sum);
        b.y -= dy * diff * (invB / sum);
      }
    };

    // 8-iteration constraint solver
    for (let iter = 0; iter < 8; iter++) {
      for (const r of this.ragdolls) {
        for (const st of r.sticks) {
          if (!st.severed) solveStick(st.a, st.b, st.len);
        }
      }
      for (const w of this.weapons) {
        solveStick(w.handle, w.tip, w.len);
      }

      // Soft body-to-body separation
      for (let i = 0; i < this.ragdolls.length; i++) {
        for (let j = i + 1; j < this.ragdolls.length; j++) {
          const a = this.ragdolls[i];
          const b = this.ragdolls[j];
          const nodesA = [a.head, a.chest, a.hip];
          const nodesB = [b.head, b.chest, b.hip];
          for (const p1 of nodesA) {
            for (const p2 of nodesB) {
              const dx = p2.x - p1.x;
              const dy = p2.y - p1.y;
              const minD = (p1.radius + p2.radius) * 1.15;
              const d = Math.hypot(dx, dy) || 0.001;
              if (d < minD) {
                const push = (minD - d) * 0.22;
                const nx = dx / d;
                const ny = dy / d;
                if (this.pointer.grabbed !== p1) {
                  p1.x -= nx * push;
                  p1.y -= ny * push;
                }
                if (this.pointer.grabbed !== p2) {
                  p2.x += nx * push;
                  p2.y += ny * push;
                }
              }
            }
          }
        }
      }

      const bound = (
        p: { x: number; y: number; ox: number; oy: number; radius: number; name?: string; ragdoll?: Ragdoll },
        isRagdoll: boolean,
      ) => {
        const vx = p.x - p.ox;
        const vy = p.y - p.oy;
        const spd = Math.hypot(vx, vy);

        if (isRagdoll && p.ragdoll && (p === p.ragdoll.hip || p === p.ragdoll.chest)) {
          if (p.y + p.radius < this.FLOOR_Y - 18) {
            p.ragdoll.isAirborne = true;
            if (vy > p.ragdoll.airbornePeakVy) p.ragdoll.airbornePeakVy = vy;
          }
        }

        if (p.y + p.radius > this.FLOOR_Y) {
          p.y = this.FLOOR_Y - p.radius;
          p.ox = p.x - vx * FLOOR_FRICTION;

          if (isRagdoll && p.ragdoll && iter === 0) {
            const r = p.ragdoll;
            const isFoot = p.name === 'lFoot' || p.name === 'rFoot';
            const fallSpd = Math.max(vy, r.airbornePeakVy);

            // Detect stepping into liquid blood pool -> splash + wet boot tracks!
            for (const pool of this.bloodPools) {
              if (Math.abs(p.x - pool.x) < pool.radius) {
                if (isFoot) r.wetStepsLeft = 4;
                if (Math.abs(vx) > 2.4 && Math.random() < 0.35) {
                  this.bloodDrops.push({
                    x: p.x,
                    y: this.FLOOR_Y - 2,
                    vx: vx * 16 + (Math.random() - 0.5) * 45,
                    vy: -40 - Math.random() * 65,
                    r: 1.6 + Math.random() * 1.4,
                    life: 0.32,
                    maxLife: 0.32,
                    kind: 'drop',
                    color: '#a3161b',
                  });
                }
                break;
              }
            }

            if (r.isAirborne && fallSpd > 17 && this.mode !== 'menu') {
              const fallDmg = Math.min(100, (fallSpd - 15.5) * 3.2);
              this.damageRagdoll(
                r,
                fallDmg,
                p as VecPoint,
                vx * 14,
                -Math.abs(vy) * 16,
                fallSpd > 28 ? 0.55 : 0,
                0.78,
                r.teleCaster,
                'none',
              );
              r.teleCaster = null;
              if (!r.isSkeleton) {
                this.spawnBlood(
                  p.x,
                  this.FLOOR_Y - 2,
                  vx * 9,
                  -180,
                  Math.min(24, Math.floor(fallDmg * 0.4)),
                  1.35,
                );
                this.addBloodToPool(p.x, 4 + fallDmg * 0.25);
              }
              AudioEngine.thud(Math.min(1, fallSpd / 28));
              this.addGroundRing(p.x, this.FLOOR_Y, 36 + fallSpd * 1.4, 'rgba(148,163,184,0.45)', 0.38);
              this.screenShake = Math.max(this.screenShake, Math.min(20, fallSpd * 0.5));
              this.hitstopTimer = Math.max(this.hitstopTimer, 0.042);
              r.recoverTimer = Math.max(r.recoverTimer, 0.4);
            }

            if (p === r.hip || p === r.chest) {
              r.isAirborne = false;
              r.airbornePeakVy = 0;
            }
            if (!isFoot && this.mode !== 'menu' && spd > 22) {
              this.damageRagdoll(
                r,
                (spd - 18) * 1.85,
                p as VecPoint,
                vx * 10,
                -Math.abs(vy) * 10,
                0,
                0.35,
                null,
                'none',
              );
              AudioEngine.thud(Math.min(1, spd / 32));
            }
          }
        }
        if (p.y - p.radius < this.CEIL_Y) p.y = this.CEIL_Y + p.radius;
        if (p.x - p.radius < this.WALL_L) p.x = this.WALL_L + p.radius;
        if (p.x + p.radius > this.WALL_R) p.x = this.WALL_R - p.radius;
      };

      for (const r of this.ragdolls) for (const p of r.points) bound(p, true);
      for (const w of this.weapons) {
        bound(w.handle, false);
        bound(w.tip, false);
      }
    }

    // ---- MELEE WEAPON STRIKES ----
    if (this.mode !== 'menu') {
      const now = performance.now();
      for (const w of this.weapons) {
        if (w.owner && w.owner.victoryIdle) continue;
        if (w.owner && w.owner.swingActive > 0) {
          w.owner.swingActive = Math.max(0, w.owner.swingActive - dt);
        }
        const tvx = (w.tip.x - w.tip.ox) / Math.max(dt, 0.008);
        const tvy = (w.tip.y - w.tip.oy) / Math.max(dt, 0.008);
        const spd = Math.hypot(tvx, tvy);
        const isSwinging = !!w.owner && w.owner.swingActive > 0;
        if ((!isSwinging && spd < 120) || now - w.lastHit < 135) continue;

        const midX = (w.handle.x + w.tip.x) * 0.5;
        const midY = (w.handle.y + w.tip.y) * 0.5;
        const el: ElementType = w.owner ? w.owner.card.element : 'none';

        for (const r of this.ragdolls) {
          if (w.owner && (w.owner === r || w.owner.team === r.team)) continue;
          for (const p of r.points) {
            const dTip = Math.hypot(w.tip.x - p.x, w.tip.y - p.y);
            const dMid = Math.hypot(midX - p.x, midY - p.y);
            if (dTip < p.radius + 23 || dMid < p.radius + 17) {
              w.lastHit = now;
              if (!r.isSkeleton) w.bloodCoat = Math.min(1, w.bloodCoat + 0.42);
              const swingBoost = isSwinging ? 1.25 : 1.0;
              const mult =
                (w.owner ? w.owner.dmgMult : 1) *
                (w.owner && w.owner.rageTimer > 0 ? 1.45 : 1) *
                Math.max(0.85, Math.min(2.15, spd / 260)) *
                swingBoost;
              this.damageRagdoll(
                r,
                w.spec.dmg * mult,
                p,
                tvx * 0.45,
                tvy * 0.45,
                w.spec.cut * mult,
                w.spec.bruise * mult,
                w.owner,
                el,
              );
              p.ox -= (tvx / (spd || 1)) * w.spec.knock * 0.025;
              p.oy -= (tvy / (spd || 1)) * w.spec.knock * 0.025;
              this.spawnElemParticles(p.x, p.y, 9, w.spec.accent, 'spark', 250, true);
              this.addFlash(p.x, p.y, 38, w.spec.accent, 0.16);
              if (w.type === 'hammer' || w.type === 'mace') {
                this.screenShake = Math.max(this.screenShake, 8);
              }
              AudioEngine.splat();
              if (mult > 1.25) AudioEngine.clang();
              break;
            }
          }
        }
      }
    }

    // ---- PROJECTILES ----
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }
      if (pr.stuck) continue;

      const gravScale =
        pr.kind === 'fireball' ? 0.16 : pr.kind === 'waterlance' || pr.kind === 'iceshard' ? 0.25 : 0.56;
      pr.vy += GRAVITY * gravScale * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.kind === 'fireball' && Math.random() < 0.7) {
        this.spawnElemParticles(pr.x, pr.y, 1, '#fb923c', 'fire', 45);
      } else if (pr.kind === 'iceshard' && Math.random() < 0.55) {
        this.spawnElemParticles(pr.x, pr.y, 1, '#67e8f9', 'ice', 40);
      } else if (pr.kind === 'waterlance' && Math.random() < 0.6) {
        this.spawnElemParticles(pr.x, pr.y, 1, '#38bdf8', 'water', 45);
      }

      if (pr.y >= this.FLOOR_Y) {
        if (pr.kind === 'fireball') {
          this.addFlash(pr.x, this.FLOOR_Y, 110, '#fb923c', 0.3);
          this.addGroundRing(pr.x, this.FLOOR_Y, 72, '#fb923c', 0.4);
          this.spawnElemParticles(pr.x, this.FLOOR_Y - 4, 20, '#fb923c', 'fire', 220);
          AudioEngine.boom();
          this.projectiles.splice(i, 1);
        } else if (pr.kind === 'iceshard' || pr.kind === 'waterlance') {
          this.spawnElemParticles(
            pr.x,
            this.FLOOR_Y - 4,
            14,
            pr.kind === 'iceshard' ? '#67e8f9' : '#38bdf8',
            pr.kind === 'iceshard' ? 'ice' : 'water',
            180,
          );
          this.projectiles.splice(i, 1);
        } else {
          pr.y = this.FLOOR_Y;
          pr.stuck = true;
        }
        continue;
      }

      if (pr.x < this.WALL_L || pr.x > this.WALL_R) {
        this.projectiles.splice(i, 1);
        continue;
      }

      for (const r of this.ragdolls) {
        if (!r.alive || r.team === pr.team) continue;
        let hit = false;
        for (const p of r.points) {
          if (Math.hypot(pr.x - p.x, pr.y - p.y) < p.radius + (pr.kind === 'fireball' ? 16 : 11)) {
            this.damageRagdoll(r, pr.dmg, p, pr.vx * 0.34, pr.vy * 0.34, pr.cut, 0.2, pr.owner, pr.element);
            p.ox -= pr.vx * 0.014;
            if (pr.kind === 'fireball') {
              this.addFlash(pr.x, pr.y, 120, '#fb923c', 0.32);
              this.spawnElemParticles(pr.x, pr.y, 20, '#fb923c', 'fire', 240);
              this.screenShake = Math.max(this.screenShake, 9);
              AudioEngine.boom();
            } else {
              this.spawnElemParticles(pr.x, pr.y, 7, '#fde047', 'spark', 190, true);
              AudioEngine.splat();
            }
            this.projectiles.splice(i, 1);
            hit = true;
            break;
          }
        }
        if (hit) break;
      }
    }

    // ---- HAZARDS ----
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.type === 'saw') {
        h.ang += dt * 13.5;
        for (const r of this.ragdolls) {
          for (const p of r.points) {
            const dx = p.x - h.x;
            const dy = p.y - h.y;
            if (Math.hypot(dx, dy) < h.radius + p.radius) {
              p.ox -= (dx / (h.radius || 1)) * 10;
              this.damageRagdoll(r, 18, p, dx * 7, -140, 1.25, 0.22, null, 'none');
              if (!r.isSkeleton) h.bloodCoat = Math.min(1, h.bloodCoat + 0.08);
              this.spawnElemParticles(p.x, p.y, 3, '#fbbf24', 'spark', 200, true);
            }
          }
        }
      } else if (h.type === 'spikes') {
        for (const r of this.ragdolls) {
          for (const p of r.points) {
            if (Math.abs(p.x - h.x) < 36 && Math.abs(p.y - h.y) < 18) {
              this.damageRagdoll(r, 13, p, 0, -110, 0.72, 0.16, null, 'none');
              if (!r.isSkeleton) h.bloodCoat = Math.min(1, h.bloodCoat + 0.04);
            }
          }
        }
      } else if (h.type === 'tnt') {
        h.timer -= dt;
        if (h.timer <= 0) {
          this.explodeHazard(h);
          this.hazards.splice(i, 1);
        }
      }
    }

    // ---- LIQUID BLOOD DROPS & VISCOUS POOLS ----
    for (let i = this.bloodDrops.length - 1; i >= 0; i--) {
      const b = this.bloodDrops[i];
      b.vy += GRAVITY * (b.kind === 'mist' ? 0.28 : 0.78) * dt;
      b.vx *= b.kind === 'mist' ? 0.94 : 0.992;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.y >= this.FLOOR_Y) {
        if (b.kind !== 'mist') {
          this.addBloodToPool(b.x, b.kind === 'glob' ? 2.4 : 1.1);
        }
        this.bloodDrops.splice(i, 1);
      } else if (b.life <= 0) {
        this.bloodDrops.splice(i, 1);
      }
    }

    for (const pool of this.bloodPools) {
      pool.age += dt;
      // Viscous spreading ease toward target radius
      pool.radius += (pool.targetRadius - pool.radius) * Math.min(1, dt * 1.9);
    }

    // ---- PARTICLES, GORE, RINGS & DUST ----
    for (let i = this.goreChunks.length - 1; i >= 0; i--) {
      const g = this.goreChunks[i];
      g.vy += GRAVITY * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.ang += g.va * dt;
      g.life -= dt;
      if (g.y >= this.FLOOR_Y - g.h) {
        g.y = this.FLOOR_Y - g.h;
        g.vy *= -0.25;
        g.vx *= 0.68;
        g.va *= 0.6;
      }
      if (g.life <= 0) this.goreChunks.splice(i, 1);
    }

    for (let i = this.elemParticles.length - 1; i >= 0; i--) {
      const s = this.elemParticles[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += (s.element === 'fire' ? -140 : s.element === 'spark' ? 460 : 80) * dt;
      s.life -= dt;
      if (s.life <= 0) this.elemParticles.splice(i, 1);
    }

    for (let i = this.glowFlashes.length - 1; i >= 0; i--) {
      this.glowFlashes[i].life -= dt;
      if (this.glowFlashes[i].life <= 0) this.glowFlashes.splice(i, 1);
    }

    for (let i = this.groundRings.length - 1; i >= 0; i--) {
      const ring = this.groundRings[i];
      ring.life -= dt;
      const t = 1 - Math.max(0, ring.life / ring.maxLife);
      ring.r = 8 + (ring.maxR - 8) * (1 - Math.pow(1 - t, 3));
      if (ring.life <= 0) this.groundRings.splice(i, 1);
    }

    for (const m of this.dustMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < 0) {
        m.y = this.FLOOR_Y - 6;
        m.x = Math.random() * this.W;
      }
      if (m.x < 0) m.x = this.W;
      if (m.x > this.W) m.x = 0;
    }

    // ---- VICTORY STOP & HEAL ----
    if ((this.mode === 'campaign' || this.mode === 'sandbox') && !this.victory && this.ragdolls.length >= 2) {
      const reds = this.ragdolls.filter((r) => r.team === 'red' && r.alive);
      const blues = this.ragdolls.filter((r) => r.team === 'blue' && r.alive);
      if ((reds.length > 0 && blues.length === 0) || (blues.length > 0 && reds.length === 0)) {
        const winner: Team = reds.length > 0 ? 'red' : 'blue';
        const winners = winner === 'red' ? reds : blues;
        for (const w of winners) {
          w.victoryIdle = true;
          w.healFull();
          this.addFlash(w.chest.x, w.chest.y, 92, '#34d399', 0.45);
        }
        AudioEngine.heal();
        const reward = this.mode === 'campaign' && winner === 'red' ? 120 + this.stage * 40 : 0;
        if (reward > 0) this.cb.onMoneyChange(reward);
        this.victory = { winner, reward, stage: this.stage };
        if (this.mode === 'sandbox') {
          this.cb.onToast(
            winner === 'red' ? 'Red team wins — healed' : 'Blue team wins — healed',
            '#34d399',
          );
        }
        this.emitHud();
      }
    }

    this.screenShake *= 0.85;
  }

  // ---- RENDERING PIPELINE ----

  private drawLimb(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    w1: number,
    w2: number,
    fill: string | CanvasPattern,
  ): void {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * w1 * 0.5, y1 + ny * w1 * 0.5);
    ctx.lineTo(x2 + nx * w2 * 0.5, y2 + ny * w2 * 0.5);
    ctx.lineTo(x2 - nx * w2 * 0.5, y2 - ny * w2 * 0.5);
    ctx.lineTo(x1 - nx * w1 * 0.5, y1 - ny * w1 * 0.5);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x1, y1, w1 * 0.48, 0, Math.PI * 2);
    ctx.arc(x2, y2, w2 * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawRagdoll(ctx: CanvasRenderingContext2D, r: Ragdoll, reflectPass = false): void {
    // Fluttering cape behind body
    if (r.capeNodes.length > 2 && !reflectPass) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(r.capeNodes[0].x, r.capeNodes[0].y);
      for (let i = 1; i < r.capeNodes.length; i++) {
        ctx.lineTo(r.capeNodes[i].x, r.capeNodes[i].y);
      }
      for (let i = r.capeNodes.length - 1; i >= 0; i--) {
        ctx.lineTo(r.capeNodes[i].x - r.facing * (7 + i * 5) * r.s, r.capeNodes[i].y + 3 * r.s);
      }
      ctx.closePath();
      ctx.fillStyle = r.card.secondary || '#1e293b';
      ctx.fill();
      ctx.strokeStyle = r.card.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Contact shadow on concrete floor
    if (!reflectPass && r.hip.y < this.FLOOR_Y - 12) {
      const hFrac = Math.max(0.18, 1 - (this.FLOOR_Y - r.hip.y) / 260);
      ctx.save();
      ctx.fillStyle = `rgba(0,0,0,${0.48 * hFrac})`;
      ctx.beginPath();
      ctx.ellipse(r.hip.x, this.FLOOR_Y + 2, 26 * r.s * hFrac, 5 * hFrac, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Quiver on back for Archers
    if (r.weapon && r.weapon.type === 'archer' && !r.isSkeleton) {
      ctx.save();
      ctx.translate(r.chest.x - r.facing * 10 * r.s, r.chest.y - 4 * r.s);
      ctx.rotate(-r.facing * 0.45);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(-4, -14, 8, 22);
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-4, -14, 8, 22);
      // Arrow fletchings sticking out
      ctx.strokeStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-2, -14);
      ctx.lineTo(-4, -20);
      ctx.moveTo(2, -14);
      ctx.lineTo(4, -20);
      ctx.stroke();
      ctx.restore();
    }

    // Draw articulated limbs & armored torso
    for (const st of r.sticks) {
      if (st.severed) continue;
      const isTorso = st.part === 'torso';
      const isLeg = st.part === 'thigh' || st.part === 'shin';
      const fillColor = r.isSkeleton
        ? '#dedbd0'
        : isTorso
        ? r.card.color
        : isLeg
        ? r.card.secondary
        : r.skin;
      this.drawLimb(ctx, st.a.x, st.a.y, st.b.x, st.b.y, st.w1, st.w2, fillColor);

      // PBR ballistic diamond weave overlay on torso
      if (isTorso && !r.isSkeleton && this.pbr.armorWeave) {
        this.drawLimb(ctx, st.a.x, st.a.y, st.b.x, st.b.y, st.w1, st.w2, this.pbr.armorWeave);
      }

      // Forearm bracers / lower leg greaves for distinct soldier silhouette
      if (!r.isSkeleton && (st.part === 'forearm' || st.part === 'shin')) {
        const mx = st.a.x + (st.b.x - st.a.x) * 0.28;
        const my = st.a.y + (st.b.y - st.a.y) * 0.28;
        this.drawLimb(ctx, mx, my, st.b.x, st.b.y, st.w1 * 0.92, st.w2 * 0.94, r.card.secondary);
      }

      // Wet blood coating & bruise darkening
      if (st.bruise > 0.12) {
        ctx.save();
        ctx.strokeStyle = `rgba(68, 22, 92, ${Math.min(0.65, st.bruise * 0.6)})`;
        ctx.lineWidth = st.w1 * 0.85;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(st.a.x, st.a.y);
        ctx.lineTo(st.b.x, st.b.y);
        ctx.stroke();
        ctx.restore();
      }
      if (st.bloodCoat > 0.15 && !r.isSkeleton) {
        ctx.save();
        ctx.strokeStyle = `rgba(127, 17, 22, ${Math.min(0.75, st.bloodCoat * 0.65)})`;
        ctx.lineWidth = st.w1 * 0.62;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(st.a.x, st.a.y);
        ctx.lineTo(st.b.x, st.b.y);
        ctx.stroke();
        ctx.restore();
      }
      if (st.cuts >= 1.35 && !r.isSkeleton) {
        ctx.save();
        ctx.strokeStyle = '#f1f5f9';
        ctx.lineWidth = Math.max(2, st.w2 * 0.34);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(st.a.x, st.a.y);
        ctx.lineTo(st.b.x, st.b.y);
        ctx.stroke();
        ctx.restore();
      }

      // Clear-coat specular highlight ridge along armor & limbs
      if (this.fx.bloom && !reflectPass) {
        ctx.save();
        ctx.strokeStyle = isTorso ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.16)';
        ctx.lineWidth = Math.max(1.2, st.w2 * 0.22);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(st.a.x - 1.5, st.a.y - 2);
        ctx.lineTo(st.b.x - 1.5, st.b.y - 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Chest armor plates, belt & pauldrons
    if (!r.isSkeleton) {
      // Armored shoulder pauldrons
      for (const side of [-1, 1]) {
        const px = r.chest.x + side * 11 * r.s;
        const py = r.chest.y - 6 * r.s;
        ctx.fillStyle = r.card.color;
        ctx.beginPath();
        ctx.arc(px, py, 8 * r.s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(px - 1.5, py - 1.5, 6 * r.s, Math.PI * 1.1, Math.PI * 1.85);
        ctx.stroke();
      }
      // Belt with brass buckle
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(r.hip.x - 10 * r.s, r.hip.y - 4.5 * r.s, 20 * r.s, 7 * r.s);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(r.hip.x + r.facing * 2 - 3 * r.s, r.hip.y - 4 * r.s, 6 * r.s, 6 * r.s);
    } else {
      // Ribcage stripes for skeletons
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.8;
      for (let i = -2; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(r.chest.x - 7 * r.s, r.chest.y + i * 5 * r.s);
        ctx.lineTo(r.chest.x + 7 * r.s, r.chest.y + i * 5 * r.s);
        ctx.stroke();
      }
    }

    // Custom Head & Helmet Silhouette
    this.drawHelmet(ctx, r);

    // Freeze crystalline overlay
    if (r.freezeTimer > 0 && !reflectPass) {
      ctx.save();
      ctx.fillStyle = 'rgba(103, 232, 249, 0.28)';
      ctx.strokeStyle = '#cffafe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(r.hip.x - 24 * r.s, r.head.y - 20 * r.s, 48 * r.s, 152 * r.s, 12);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Buff / Status Auras
    if (!reflectPass) {
      if (r.shieldTimer > 0) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(r.chest.x, r.chest.y, 44 * r.s, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (r.rageTimer > 0) {
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.72)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(r.chest.x, r.chest.y, 39 * r.s, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (r.healGlow > 0) {
        ctx.strokeStyle = `rgba(52, 211, 153, ${Math.min(0.85, r.healGlow * 0.45)})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(r.chest.x, r.chest.y, (38 + (2 - r.healGlow) * 16) * r.s, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Subtle elemental cast ring
      if (r.castAnimTimer > 0 && r.card.element !== 'none') {
        const elColor = r.card.visor;
        ctx.save();
        ctx.strokeStyle = elColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(r.lHand.x, r.lHand.y, 12 + (0.45 - r.castAnimTimer) * 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // Telekinesis levitation tether
      if (r.teleLiftTimer > 0 && r.teleCaster) {
        ctx.save();
        ctx.strokeStyle = 'rgba(216, 180, 254, 0.65)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(r.teleCaster.lHand.x, r.teleCaster.lHand.y);
        ctx.quadraticCurveTo(
          (r.teleCaster.lHand.x + r.chest.x) * 0.5,
          r.chest.y - 45,
          r.chest.x,
          r.chest.y,
        );
        ctx.stroke();
        ctx.restore();
      }
    }

    // Minimalist HP Bar (only in active play)
    if (!reflectPass && r.alive && this.mode !== 'menu') {
      const bw = 42 * r.s;
      const bx = r.head.x - bw * 0.5;
      const by = r.head.y - r.head.radius - 15 * r.s;
      ctx.fillStyle = 'rgba(5, 8, 14, 0.85)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
      ctx.fillStyle = r.team === 'red' ? '#ef4444' : '#3b82f6';
      ctx.fillRect(bx, by, bw * Math.max(0, r.hp / r.maxHp), 4);
      if (r.card.element !== 'none') {
        ctx.fillStyle = r.card.visor;
        ctx.fillRect(bx, by - 3, 6, 2);
      }
    }
  }

  private drawHelmet(ctx: CanvasRenderingContext2D, r: Ragdoll): void {
    const { x, y, radius } = r.head;
    const f = r.facing;
    const s = r.s;

    ctx.save();
    // Base head / skull
    ctx.fillStyle = r.isSkeleton ? '#e7e5d8' : r.skin;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    if (r.isSkeleton || r.card.helmet === 'skull') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + (f * 3 - 5) * s, y - 3 * s, 4 * s, 4 * s);
      ctx.fillRect(x + (f * 3 + 1) * s, y - 3 * s, 4 * s, 4 * s);
      if (r.alive) {
        ctx.fillStyle = r.card.visor || '#4ade80';
        ctx.beginPath();
        ctx.arc(x + f * 4 * s, y - 1 * s, 2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    const helm = r.card.helmet;
    ctx.fillStyle = r.card.color;
    ctx.strokeStyle = 'rgba(15,23,42,0.85)';
    ctx.lineWidth = 1.4;

    if (helm === 'sallet' || helm === 'greathelm') {
      ctx.beginPath();
      ctx.arc(x, y - 1 * s, radius + 1.2 * s, Math.PI * 0.9, Math.PI * 2.1);
      ctx.lineTo(x + radius * 1.02 * f, y + radius * 0.45);
      ctx.lineTo(x - radius * 1.15 * f, y + radius * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (helm === 'hood' || helm === 'cowl') {
      ctx.beginPath();
      ctx.arc(x, y, radius + 1.8 * s, Math.PI * 0.65, Math.PI * 2.35);
      ctx.lineTo(x - radius * 1.45 * f, y + radius * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (helm === 'horned') {
      ctx.beginPath();
      ctx.arc(x, y - 1 * s, radius + 1 * s, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + side * 8 * s, y - 9 * s);
        ctx.lineTo(x + side * 16 * s, y - 22 * s);
        ctx.lineTo(x + side * 12 * s, y - 6 * s);
        ctx.closePath();
        ctx.fill();
      }
    } else if (helm === 'crown') {
      ctx.beginPath();
      ctx.arc(x, y - 1 * s, radius + 1.2 * s, Math.PI * 0.95, Math.PI * 2.05);
      ctx.fill();
      ctx.fillStyle = r.card.visor;
      for (const off of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.moveTo(x + (off - 3) * s, y - 9 * s);
        ctx.lineTo(x + off * s, y - (off === 0 ? 23 : 19) * s);
        ctx.lineTo(x + (off + 3) * s, y - 9 * s);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Headband / visor strip
      ctx.fillRect(x - radius, y - 7 * s, radius * 2, 5.5 * s);
    }

    // Glowing emissive visor slit
    if (r.alive) {
      ctx.fillStyle = r.card.visor;
      ctx.fillRect(x + (f * 3 - 4.5) * s, y - 3.2 * s, 9 * s, 3.2 * s);
    }
    // Clear-coat specular glint on helmet dome
    if (this.fx.bloom) {
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y - 1 * s, radius - 1.5 * s, Math.PI * 1.15, Math.PI * 1.75);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawWeaponModel(ctx: CanvasRenderingContext2D, w: Weapon, reflectPass = false): void {
    // Motion smear arc trail on active swing
    if (!reflectPass && w.trail.length >= 2) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(w.trail[0].x, w.trail[0].y);
      for (let i = 1; i < w.trail.length; i++) {
        ctx.lineTo(w.trail[i].x, w.trail[i].y);
      }
      for (let i = w.trail.length - 1; i >= 0; i--) {
        ctx.lineTo(w.trail[i].hx + (w.trail[i].x - w.trail[i].hx) * 0.35, w.trail[i].hy + (w.trail[i].y - w.trail[i].hy) * 0.35);
      }
      ctx.closePath();
      const elColor = w.owner && w.owner.card.element !== 'none' ? w.owner.card.visor : w.spec.accent;
      ctx.fillStyle = elColor;
      ctx.globalAlpha = 0.24;
      ctx.fill();
      ctx.restore();
    }

    const dx = w.tip.x - w.handle.x;
    const dy = w.tip.y - w.handle.y;
    const ang = Math.atan2(dy, dx);
    const len = Math.hypot(dx, dy) || 1;
    const steelFill = w.bloodCoat > 0.45 ? '#881317' : (this.pbr.brushedSteel ?? '#e2e8f0');
    const woodFill = this.pbr.ashWood ?? '#5c2d12';
    const ironFill = this.pbr.darkIron ?? '#334155';

    ctx.save();
    ctx.translate(w.handle.x, w.handle.y);
    ctx.rotate(ang);

    if (w.type === 'sword') {
      // Pommel + leather grip
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(-8, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(-5, -2.8, len * 0.25, 5.6);
      // Winged brass crossguard
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(len * 0.22 - 2.5, -13, 5, 26, 2);
      ctx.fill();
      // Tapered double-edged blade with fuller
      ctx.fillStyle = steelFill;
      ctx.beginPath();
      ctx.moveTo(len * 0.24, -5.2);
      ctx.lineTo(len - 14, -4);
      ctx.lineTo(len + 6, 0);
      ctx.lineTo(len - 14, 4);
      ctx.lineTo(len * 0.24, 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(len * 0.26, -4.6);
      ctx.lineTo(len - 12, -3.4);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(15,23,42,0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(len * 0.28, 0);
      ctx.lineTo(len - 22, 0);
      ctx.stroke();
    } else if (w.type === 'axe') {
      // Ashwood long haft + iron straps
      ctx.fillStyle = woodFill;
      ctx.fillRect(-10, -3.2, len * 0.94, 6.4);
      ctx.fillStyle = ironFill;
      ctx.fillRect(len * 0.65, -4.2, len * 0.16, 8.4);
      // Curved Norse bearded axe blade
      ctx.fillStyle = steelFill;
      ctx.beginPath();
      ctx.moveTo(len * 0.68, -4.5);
      ctx.quadraticCurveTo(len * 0.88, -22, len + 2, -26);
      ctx.quadraticCurveTo(len + 12, 0, len + 2, 26);
      ctx.quadraticCurveTo(len * 0.8, 18, len * 0.68, 5);
      ctx.closePath();
      ctx.fill();
      // Honed bright edge highlight
      ctx.strokeStyle = w.bloodCoat > 0.45 ? '#ef4444' : '#f8fafc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(len + 2, -25);
      ctx.quadraticCurveTo(len + 11, 0, len + 2, 25);
      ctx.stroke();
      // Counter spike on back of head
      ctx.fillStyle = ironFill;
      ctx.beginPath();
      ctx.moveTo(len * 0.68, -4);
      ctx.lineTo(len * 0.56, 0);
      ctx.lineTo(len * 0.68, 4);
      ctx.closePath();
      ctx.fill();
    } else if (w.type === 'mace') {
      ctx.fillStyle = woodFill;
      ctx.fillRect(-8, -3, len * 0.84, 6);
      // Leather grip wrap
      ctx.fillStyle = '#27272a';
      ctx.fillRect(-5, -3.4, 18, 6.8);
      // Brass collar
      ctx.fillStyle = '#d97706';
      ctx.fillRect(len * 0.7, -4.8, 6, 9.6);
      // Flanged gothic head
      ctx.fillStyle = ironFill;
      ctx.beginPath();
      ctx.arc(len * 0.87, 0, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = w.bloodCoat > 0.45 ? '#991b1b' : '#cbd5e1';
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(len * 0.87 + Math.cos(a - 0.35) * 8, Math.sin(a - 0.35) * 8);
        ctx.lineTo(len * 0.87 + Math.cos(a) * 17.5, Math.sin(a) * 17.5);
        ctx.lineTo(len * 0.87 + Math.cos(a + 0.35) * 8, Math.sin(a + 0.35) * 8);
        ctx.closePath();
        ctx.fill();
      }
    } else if (w.type === 'hammer') {
      // Heavy steel-banded shaft
      ctx.fillStyle = woodFill;
      ctx.fillRect(-10, -3.8, len * 0.96, 7.6);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(len * 0.6, -4.5, 6, 9);
      ctx.fillRect(len * 0.72, -4.5, 6, 9);
      // Massive double-headed chamfered warhammer
      ctx.fillStyle = ironFill;
      ctx.beginPath();
      ctx.roundRect(len * 0.73, -20, 24, 40, 3);
      ctx.fill();
      // Honed impact faces & brass inlay band
      ctx.fillStyle = w.bloodCoat > 0.45 ? '#991b1b' : '#cbd5e1';
      ctx.fillRect(len * 0.73, -22, 24, 4.5);
      ctx.fillRect(len * 0.73, 17.5, 24, 4.5);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(len * 0.82, -16, 4.5, 32);
    } else if (w.type === 'dagger') {
      ctx.fillStyle = '#27272a';
      ctx.fillRect(-5, -2.5, len * 0.3, 5);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(len * 0.28, -7, 3.5, 14);
      ctx.fillStyle = steelFill;
      ctx.beginPath();
      ctx.moveTo(len * 0.31, -3.6);
      ctx.lineTo(len + 6, 0);
      ctx.lineTo(len * 0.31, 3.6);
      ctx.closePath();
      ctx.fill();
    } else if (w.type === 'spear' || w.type === 'thrower') {
      ctx.fillStyle = woodFill;
      ctx.fillRect(-12, -2.4, len * 0.85 + 12, 4.8);
      // Brass ferrule socket
      ctx.fillStyle = '#d97706';
      ctx.fillRect(len * 0.74, -3.4, 9, 6.8);
      // Fluttering pennant on melee spear
      if (w.type === 'spear' && !reflectPass) {
        const wave = Math.sin(w.ribbonPhase) * 5;
        ctx.fillStyle = w.owner?.team === 'blue' ? '#2563eb' : '#dc2626';
        ctx.beginPath();
        ctx.moveTo(len * 0.74, 3);
        ctx.lineTo(len * 0.56, 11 + wave);
        ctx.lineTo(len * 0.64, 3);
        ctx.closePath();
        ctx.fill();
      }
      // Leaf-shaped socketed steel spearhead
      ctx.fillStyle = steelFill;
      ctx.beginPath();
      ctx.moveTo(len * 0.79, -5.5);
      ctx.lineTo(len + 12, 0);
      ctx.lineTo(len * 0.79, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(len * 0.8, 0);
      ctx.lineTo(len + 10, 0);
      ctx.stroke();
    } else if (w.type === 'archer') {
      // Laminated recurve bow flexing with drawRatio!
      const flex = w.drawRatio * 7.5;
      const limbY = 26 - w.drawRatio * 3.5;
      const tipX = -8 - flex;
      // Bowstring pulled back tautly
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.8)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(tipX, -limbY);
      ctx.lineTo(-10 - w.drawRatio * 20, 0);
      ctx.lineTo(tipX, limbY);
      ctx.stroke();

      // Carved wood bow limbs
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tipX, -limbY);
      ctx.quadraticCurveTo(10, -14, 4, 0);
      ctx.quadraticCurveTo(10, 14, tipX, limbY);
      ctx.stroke();

      // Metallic riser grip
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(4, -6);
      ctx.lineTo(4, 6);
      ctx.stroke();

      // Nocked arrow visible when drawing!
      if (w.drawRatio > 0.08) {
        const ax = -10 - w.drawRatio * 20;
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ax, 0);
        ctx.lineTo(ax + 38, 0);
        ctx.stroke();
        ctx.fillStyle = w.owner?.card.element === 'ice' ? '#67e8f9' : '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(ax + 44, 0);
        ctx.lineTo(ax + 36, -3.5);
        ctx.lineTo(ax + 36, 3.5);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawBloodPools(ctx: CanvasRenderingContext2D): void {
    for (const pool of this.bloodPools) {
      const rx = pool.radius;
      const ry = 3.2 + pool.depth * 4.4;
      ctx.save();
      // Outer bright crimson meniscus rim
      ctx.fillStyle = 'rgba(155, 22, 28, 0.88)';
      ctx.beginPath();
      ctx.ellipse(pool.x, this.FLOOR_Y + 2.5, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      // Deep oxidized maroon viscous core
      ctx.fillStyle = 'rgba(68, 6, 12, 0.94)';
      ctx.beginPath();
      ctx.ellipse(pool.x, this.FLOOR_Y + 2.8, rx * 0.72, ry * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      // Wet clear-coat specular reflection line responding to overhead lights
      if (this.fx.bloom) {
        ctx.strokeStyle = 'rgba(255, 196, 196, 0.34)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(pool.x - rx * 0.14, this.FLOOR_Y + 1.2, rx * 0.45, ry * 0.25, 0, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawArenaEnvironment(ctx: CanvasRenderingContext2D): void {
    // 1. PBR board-formed concrete background wall
    ctx.fillStyle = this.pbr.concreteWall ?? '#0b1017';
    ctx.fillRect(0, 0, this.W, this.FLOOR_Y);

    // Subtle atmospheric horizon falloff
    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.FLOOR_Y);
    bgGrad.addColorStop(0, 'rgba(3, 6, 11, 0.55)');
    bgGrad.addColorStop(0.55, 'rgba(10, 16, 24, 0.1)');
    bgGrad.addColorStop(1, 'rgba(4, 6, 10, 0.75)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.W, this.FLOOR_Y);

    // Structural brutalist steel columns (background instanced architecture)
    const cols = [this.W * 0.14, this.W * 0.5, this.W * 0.86];
    for (const cx of cols) {
      ctx.fillStyle = 'rgba(18, 24, 34, 0.92)';
      ctx.fillRect(cx - 22, 0, 44, this.FLOOR_Y);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.fillRect(cx - 22, 0, 3, this.FLOOR_Y);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(cx + 19, 0, 3, this.FLOOR_Y);
    }

    // Overhead steel gantry beam
    ctx.fillStyle = '#0e141e';
    ctx.fillRect(0, 0, this.W, 28);
    ctx.fillStyle = 'rgba(148,163,184,0.16)';
    ctx.fillRect(0, 27, this.W, 1.5);

    // Instanced rivet stamps across beams & floor lip
    const rivet = this.pbr.rivetStamp;
    for (let i = 0; i < this.beamRivets.length; i++) {
      const rv = this.beamRivets[i];
      ctx.drawImage(rivet, rv.x - 5, rv.y - 5);
    }

    // Wall decals (blood sprays & blast scorches)
    ctx.drawImage(this.decalCanvas, 0, 0);

    // Volumetric overhead floodlight cones + ambient dust motes
    if (this.fx.volumetrics) {
      const lampXs = [this.W * 0.22, this.W * 0.5, this.W * 0.78];
      const flicker = 0.94 + Math.sin(this.elapsed * 3.1) * 0.03 + Math.sin(this.elapsed * 19) * 0.015;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < lampXs.length; i++) {
        const lx = lampXs[i];
        const spread = 165 + (i === 1 ? 65 : 0);
        const coneGrad = ctx.createLinearGradient(lx, 20, lx, this.FLOOR_Y);
        const tone = i === 1 ? '186, 230, 253' : '254, 215, 170';
        coneGrad.addColorStop(0, `rgba(${tone}, ${0.19 * flicker})`);
        coneGrad.addColorStop(0.55, `rgba(${tone}, ${0.065 * flicker})`);
        coneGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(lx - 26, 22);
        ctx.lineTo(lx + 26, 22);
        ctx.lineTo(lx + spread, this.FLOOR_Y);
        ctx.lineTo(lx - spread, this.FLOOR_Y);
        ctx.closePath();
        ctx.fill();

        // Physical overhead lamp fixture
        ctx.fillStyle = `rgba(${tone}, 0.85)`;
        ctx.fillRect(lx - 22, 22, 44, 5);
      }

      // Instanced dust motes shimmering inside light beams
      const dustStamp = this.pbr.dustStamp;
      for (const m of this.dustMotes) {
        ctx.globalAlpha = m.a;
        const sz = m.r * 2.4;
        ctx.drawImage(dustStamp, m.x - sz * 0.5, m.y - sz * 0.5, sz, sz);
      }
      ctx.restore();
    }

    // 2. Industrial floor steel plate surface
    ctx.fillStyle = this.pbr.floorSteel ?? '#080c12';
    ctx.fillRect(0, this.FLOOR_Y, this.W, this.H - this.FLOOR_Y);
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    if (this.screenShake > 0.4) {
      ctx.translate(
        (Math.random() - 0.5) * this.screenShake,
        (Math.random() - 0.5) * this.screenShake,
      );
    }

    // Background + PBR concrete + instanced rivets + volumetric shafts
    this.drawArenaEnvironment(ctx);

    // Real-time planar reflections on polished dark steel floor
    if (this.fx.reflections) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, this.FLOOR_Y, this.W, this.H - this.FLOOR_Y);
      ctx.clip();
      ctx.translate(0, this.FLOOR_Y * 2);
      ctx.scale(1, -1);
      ctx.globalAlpha = 0.22;
      for (const r of this.ragdolls) this.drawRagdoll(ctx, r, true);
      for (const w of this.weapons) this.drawWeaponModel(ctx, w, true);
      ctx.restore();

      // Subtle Fresnel darkening attenuation over reflection
      const reflFade = ctx.createLinearGradient(0, this.FLOOR_Y, 0, this.H);
      reflFade.addColorStop(0, 'rgba(6, 9, 14, 0.15)');
      reflFade.addColorStop(1, 'rgba(4, 6, 10, 0.88)');
      ctx.fillStyle = reflFade;
      ctx.fillRect(0, this.FLOOR_Y, this.W, this.H - this.FLOOR_Y);
    }

    // Crisp specular steel floor lip
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, this.FLOOR_Y);
    ctx.lineTo(this.W, this.FLOOR_Y);
    ctx.stroke();

    // Expanding ground shockwave / summoning rings
    for (const ring of this.groundRings) {
      ctx.save();
      ctx.strokeStyle = ring.color;
      ctx.globalAlpha = Math.max(0, ring.life / ring.maxLife);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(ring.x, ring.y + 1, ring.r, ring.r * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Cohesive viscous liquid blood pools on concrete floor
    this.drawBloodPools(ctx);

    // Hazards
    for (const h of this.hazards) {
      ctx.save();
      ctx.translate(h.x, h.y);
      if (h.type === 'saw') {
        ctx.rotate(h.ang);
        ctx.fillStyle = this.pbr.brushedSteel ?? '#cbd5e1';
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          const rr = i % 2 === 0 ? h.radius + 7 : h.radius - 5;
          if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill();
        if (h.bloodCoat > 0.1) {
          ctx.strokeStyle = `rgba(153, 27, 27, ${Math.min(0.9, h.bloodCoat)})`;
          ctx.lineWidth = 4;
          ctx.stroke();
        }
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.type === 'spikes') {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-38, 6, 76, 6);
        for (let x = -30; x <= 30; x += 12) {
          ctx.fillStyle = h.bloodCoat > 0.25 ? '#991b1b' : '#94a3b8';
          ctx.beginPath();
          ctx.moveTo(x - 5.5, 6);
          ctx.lineTo(x, -16);
          ctx.lineTo(x + 5.5, 6);
          ctx.closePath();
          ctx.fill();
        }
      } else if (h.type === 'tnt') {
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(-15, -15, 30, 30);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.strokeRect(-15, -15, 30, 30);
        ctx.fillStyle = '#fef08a';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(h.timer.toFixed(1), 0, 4);
      }
      ctx.restore();
    }

    // Active Ragdolls & Handcrafted Weapons
    for (const r of this.ragdolls) this.drawRagdoll(ctx, r, false);
    for (const w of this.weapons) this.drawWeaponModel(ctx, w, false);

    // Projectiles (arrows, spears, fireballs, ice shards, water lances)
    for (const pr of this.projectiles) {
      const ang = Math.atan2(pr.vy, pr.vx);
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      if (pr.kind === 'arrow') {
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(9, -3.2);
        ctx.lineTo(9, 3.2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-16, -2.5, 5, 5);
      } else if (pr.kind === 'spear' || pr.kind === 'waterlance') {
        ctx.strokeStyle = pr.kind === 'waterlance' ? '#38bdf8' : '#78350f';
        ctx.lineWidth = pr.kind === 'waterlance' ? 4 : 3.2;
        ctx.beginPath();
        ctx.moveTo(-28, 0);
        ctx.lineTo(22, 0);
        ctx.stroke();
        ctx.fillStyle = pr.kind === 'waterlance' ? '#bae6fd' : '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(30, 0);
        ctx.lineTo(18, -4.5);
        ctx.lineTo(18, 4.5);
        ctx.closePath();
        ctx.fill();
      } else if (pr.kind === 'iceshard') {
        ctx.fillStyle = '#67e8f9';
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(-4, -5);
        ctx.lineTo(-14, 0);
        ctx.lineTo(-4, 5);
        ctx.closePath();
        ctx.fill();
      } else if (pr.kind === 'fireball') {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Gore chunks & bones
    for (const g of this.goreChunks) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.ang);
      ctx.fillStyle = g.color;
      ctx.fillRect(-g.w * 0.5, -g.h * 0.5, g.w, g.h);
      ctx.restore();
    }

    // Velocity-elongated liquid blood droplets (teardrop streaks!)
    for (const b of this.bloodDrops) {
      const spd = Math.hypot(b.vx, b.vy);
      if (b.kind === 'mist' || spd < 90) {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const ang = Math.atan2(b.vy, b.vx);
        const stretch = Math.min(3.6, 1 + spd / 210);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(ang);
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, b.r * stretch, b.r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        // Wet specular highlight on heavy globs
        if (b.kind === 'glob') {
          ctx.fillStyle = 'rgba(255, 190, 190, 0.45)';
          ctx.beginPath();
          ctx.arc(b.r * 0.4, -b.r * 0.25, b.r * 0.28, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // Elemental & spark particles
    for (const s of this.elemParticles) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (s.element === 'spark') {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.035, s.y - s.vy * 0.035);
        ctx.stroke();
      } else {
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * (0.6 + alpha * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Active slash tool cursor line
    if (this.pointer.down && this.activeTool === 'slash') {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.pointer.lx, this.pointer.ly);
      ctx.lineTo(this.pointer.x, this.pointer.y);
      ctx.stroke();
    }

    // ---- EMISSIVE BLOOM OFFSCREEN PASS ----
    if (this.fx.bloom && (this.glowFlashes.length > 0 || this.projectiles.some((p) => p.kind === 'fireball' || p.kind === 'iceshard' || p.kind === 'waterlance') || this.ragdolls.some((r) => r.alive && r.card.element !== 'none'))) {
      const bw = this.bloomCanvas.width;
      const bh = this.bloomCanvas.height;
      const bc = this.bloomCtx;
      bc.clearRect(0, 0, bw, bh);
      bc.save();
      bc.scale(0.5, 0.5);
      bc.globalCompositeOperation = 'lighter';

      for (const f of this.glowFlashes) {
        const g = bc.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        g.addColorStop(0, f.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        bc.globalAlpha = Math.max(0, f.life / f.maxLife) * 0.72;
        bc.fillStyle = g;
        bc.beginPath();
        bc.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        bc.fill();
      }

      // Soft emissive aura for elemental fighters & fireballs
      for (const r of this.ragdolls) {
        if (!r.alive || r.card.element === 'none') continue;
        const g = bc.createRadialGradient(r.head.x, r.head.y, 0, r.head.x, r.head.y, 38 * r.s);
        g.addColorStop(0, r.card.visor);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        bc.globalAlpha = 0.22;
        bc.fillStyle = g;
        bc.beginPath();
        bc.arc(r.head.x, r.head.y, 38 * r.s, 0, Math.PI * 2);
        bc.fill();
      }

      for (const pr of this.projectiles) {
        if (pr.kind !== 'fireball' && pr.kind !== 'iceshard' && pr.kind !== 'waterlance') continue;
        const color = pr.kind === 'fireball' ? '#fb923c' : pr.kind === 'iceshard' ? '#67e8f9' : '#38bdf8';
        const g = bc.createRadialGradient(pr.x, pr.y, 0, pr.x, pr.y, pr.kind === 'fireball' ? 46 : 28);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        bc.globalAlpha = 0.55;
        bc.fillStyle = g;
        bc.beginPath();
        bc.arc(pr.x, pr.y, pr.kind === 'fireball' ? 46 : 28, 0, Math.PI * 2);
        bc.fill();
      }

      bc.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(this.bloomCanvas, 0, 0, this.W, this.H);
      ctx.restore();
    }

    ctx.restore();
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.033, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    if (!this.isPaused) {
      this.stepPhysics(dt);
    }
    this.render();
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.22) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
    this.rafId = requestAnimationFrame(this.loop);
  };
}
