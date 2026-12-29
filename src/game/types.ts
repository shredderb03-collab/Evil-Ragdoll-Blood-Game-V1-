export type Rarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';

export type ElementType =
  | 'none'
  | 'necromancy'
  | 'fire'
  | 'ice'
  | 'water'
  | 'sand'
  | 'telekinesis';

export type WeaponType =
  | 'sword'
  | 'axe'
  | 'mace'
  | 'hammer'
  | 'dagger'
  | 'spear'
  | 'thrower'
  | 'archer';

export type GameMode = 'menu' | 'campaign' | 'sandbox' | 'tutorial';

export type Team = 'red' | 'blue';

export type ToolType =
  | 'grab'
  | 'slash'
  | 'delete'
  | `npc_${WeaponType}`
  | `wpn_${Exclude<WeaponType, 'thrower' | 'archer'>}`
  | 'haz_tnt'
  | 'haz_saw'
  | 'haz_spikes';

export type PotionType = 'heal' | 'rage' | 'shield';

export type HelmetStyle =
  | 'sallet'
  | 'hood'
  | 'horned'
  | 'greathelm'
  | 'crown'
  | 'cowl'
  | 'band'
  | 'skull';

export interface WeaponSpec {
  id: WeaponType;
  name: string;
  len: number;
  dmg: number;
  cut: number;
  bruise: number;
  knock: number;
  ranged: boolean;
  range: number;
  swingStyle: 'slash' | 'overhead' | 'thrust' | 'bow' | 'throw';
  cooldown: number;
  accent: string;
}

export interface FighterCard {
  id: string;
  name: string;
  title: string;
  rarity: Rarity;
  element: ElementType;
  weapon: WeaponType;
  hp: number;
  dmg: number;
  spd: number;
  armor: number;
  scale: number;
  abilityName: string;
  abilityDesc: string;
  color: string;
  secondary: string;
  visor: string;
  helmet: HelmetStyle;
  cape: boolean;
  crateOnly: boolean;
  /** Which crate families can drop this card (empty = pack only) */
  sources: ('pack' | 'elemental' | 'brutal' | 'sovereign')[];
}

export interface CrateDef {
  id: 'pack' | 'elemental' | 'brutal' | 'sovereign';
  name: string;
  subtitle: string;
  cost: number;
  rarityWeights: Partial<Record<Rarity, number>>;
  potionChance: number;
  potionCount: number;
  refundBase: number;
  accent: string;
  glow: string;
  badgeText: string;
  guaranteedElement: boolean;
}

export interface UnboxingResult {
  crate: CrateDef;
  card: FighterCard;
  isNew: boolean;
  previousLevel: number;
  newLevel: number;
  refund: number;
  bonusPotions: PotionType[];
}

export interface PlayerState {
  money: number;
  stage: number;
  owned: string[];
  /** Duplicate copies invested into each card for level-ups */
  copies: Record<string, number>;
  equipped: string[];
  potions: Record<PotionType, number>;
}

export interface FXSettings {
  grading: boolean;
  reflections: boolean;
  volumetrics: boolean;
  bloom: boolean;
  sound: boolean;
}

export interface VictoryInfo {
  winner: Team;
  reward: number;
  stage: number;
}

export interface ToastInfo {
  id: number;
  message: string;
  accent: string;
}

export interface HudSnapshot {
  mode: GameMode;
  stage: number;
  isPaused: boolean;
  redAlive: number;
  blueAlive: number;
  victory: VictoryInfo | null;
  tutStep: number;
  tutDone: boolean[];
  activeTool: ToolType;
  spawnTeam: Team;
}
