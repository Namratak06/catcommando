import {SpriteAnimationState} from './SpriteRenderer';

export type GameMode = 'campaign' | 'endless' | 'boss';

export type WeaponId = 'pistol' | 'shotgun' | 'machinegun';

export type CostumeId = 'commando' | 'arctic' | 'stealth' | 'veteran';

export type UpgradeId =
  | 'bullet_damage'
  | 'fire_rate'
  | 'swift_paws'
  | 'max_hp'
  | 'multi_shot'
  | 'explosive_rounds'
  | 'ricochet'
  | 'piercing'
  | 'auto_heal'
  | 'magnet_range'
  | 'energy_shield'
  | 'orbiting_blades'
  | 'chain_lightning'
  | 'frost_slow'
  | 'companion_drone';

export type EnemyKind =
  | 'mutant_rat'
  | 'fast_rat'
  | 'giant_spider'
  | 'armored_roach'
  | 'attack_bot'
  | 'boss_rat_king';

export type PropKind = 'barricade' | 'crate' | 'barrel' | 'car' | 'planter' | 'lamp';

export type PickupKind = 'xp' | 'coin' | 'medkit' | 'magnet';

export interface PlayerSim {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  shieldHp: number;
  maxShieldHp: number;
  shieldRegenTimer: number;
  shieldRippleTimer: number;
  facingRight: boolean;
  facingLockTimer: number;
  aimAngle: number;
  visualAimAngle: number;
  targetEnemyId: string | null;
  fireCooldown: number;
  recoilOffset: number;
  recoilVel: number;
  recoilAngle: number;
  muzzleFlashTimer: number;
  muzzleFlashMax: number;
  muzzleFlashSeed: number;
  invulnTimer: number;
  hurtAnimTimer: number;
  shootAnimTimer: number;
  celebrateTimer: number;
  levelUpPillarTimer: number;
  blastChargeTimer: number;
  dustTimer: number;
  runCycle: number;
  moveSpeedRatio: number;
  prevMoveDirX: number;
  prevMoveDirY: number;
  wasMoving: boolean;
  motionSquash: number;
  motionSquashVel: number;
  lastFootstepBeat: number;
  reloadDipTimer: number;
  burstShotCount: number;
  sinceLastShotTimer: number;
  earPerkTimer: number;
  tailPhase: number;
  dead: boolean;
  xp: number;
  xpToNext: number;
  playerLevel: number;
  specialCharge: number; // 0..100
  blastFlashTimer: number;
  bladeAngle: number;
  droneAngle: number;
  droneFireTimer: number;
  autoHealAccum: number;
  scarfTrail: Array<{x: number; y: number}>;
  scarfVel: Array<{x: number; y: number}>;
  anim: SpriteAnimationState;
  upgrades: Partial<Record<UpgradeId, number>>;
}

export interface EnemySim {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  knockVx: number;
  knockVy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  facingRight: boolean;
  hitFlashTimer: number;
  hitWobbleTimer: number;
  chillTimer: number;
  frostSparkleTimer: number;
  stompDustTimer: number;
  aiTimer: number;
  attackCooldown: number;
  wobblePhase: number;
  legCycle: number;
  isElite: boolean;
  // Attack bot spritesheet state
  anim?: SpriteAnimationState;
  shootAnimTimer?: number;
  chargeGlow?: number;
  // Spider & boss state machine
  state?: 'chase' | 'telegraph_charge' | 'charging' | 'telegraph_slam' | 'telegraph_summon' | 'spit_windup';
  stateTimer?: number;
  chargeDirX?: number;
  chargeDirY?: number;
}

export interface ProjectileSim {
  id: string;
  fromPlayer: boolean;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  glowColor: string;
  ttl: number;
  pierceLeft: number;
  ricochetLeft: number;
  explosiveRadius: number;
  frost: boolean;
  lightning: boolean;
  knockback: number;
  isCrit: boolean;
  hitIds: Set<string>;
  trail: Array<{x: number; y: number}>;
}

export interface PropSim {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  hitFlashTimer: number;
  impactSquash: number;
  fuseTimer: number; // >0 means barrel about to explode
  sparkTimer: number;
  destroyed: boolean;
  flipX?: boolean;
}

export interface ScorchMark {
  x: number;
  y: number;
  radius: number;
  ttl: number;
  maxTtl: number;
  hotTtl: number;
  maxHotTtl: number;
  rotation: number;
  kind?: 'blast' | 'cracks';
}

export interface PickupSim {
  id: string;
  kind: PickupKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  magnetized: boolean;
  bobPhase: number;
  ttl: number;
  spawnZ?: number;
  spawnVz?: number;
  spawnBounces?: number;
  trail?: Array<{x: number; y: number}>;
}

export interface ParticleSim {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  secondaryColor?: string;
  alpha: number;
  ttl: number;
  maxTtl: number;
  shape:
    | 'circle'
    | 'star'
    | 'smoke'
    | 'spark'
    | 'shell'
    | 'splinter'
    | 'flash'
    | 'dust'
    | 'ember'
    | 'snowflake'
    | 'confetti'
    | 'clip'
    | 'debris';
  rotation: number;
  rotSpeed: number;
  groundY?: number;
  bounces?: number;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  lineWidth: number;
  ttl: number;
  maxTtl: number;
  contract?: boolean;
}

export interface TelegraphZone {
  id: string;
  kind: 'circle' | 'line';
  x: number;
  y: number;
  radius: number;
  endX?: number;
  endY?: number;
  width?: number;
  ttl: number;
  maxTtl: number;
  variant?: 'slam' | 'summon' | 'charge';
}

export interface FloatingTextSim {
  x: number;
  y: number;
  vx?: number;
  vy: number;
  gravity?: number;
  text: string;
  color: string;
  scale: number;
  isCrit?: boolean;
  ttl: number;
  maxTtl: number;
}

export interface LightningArc {
  points: Array<{x: number; y: number}>;
  branches?: Array<Array<{x: number; y: number}>>;
  color?: string;
  ttl: number;
  maxTtl: number;
  seed: number;
}

export interface DefeatPopSim {
  kind: EnemyKind;
  x: number;
  y: number;
  radius: number;
  facingRight: boolean;
  isElite: boolean;
  ttl: number;
  maxTtl: number;
}

export interface LaserBeamSim {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  ttl: number;
  maxTtl: number;
}

export interface MissionProgress {
  kills: number;
  cratesSmashed: number;
  barrelsDetonated: number;
  bossesDefeated: number;
  coinsEarned: number;
  bestEndlessWave: number;
  claimedIds: string[];
}

export interface PersistentSave {
  coins: number;
  unlockedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  weaponTiers: Record<WeaponId, number>;
  unlockedCostumes: CostumeId[];
  equippedCostume: CostumeId;
  permHpLevel: number;
  permSpeedLevel: number;
  bestScore: number;
  bestEndlessWave: number;
  hapticsEnabled: boolean;
  missions: MissionProgress;
}

export interface RunHudSnapshot {
  hp: number;
  maxHp: number;
  shieldHp: number;
  maxShieldHp: number;
  xp: number;
  xpToNext: number;
  playerLevel: number;
  wave: number;
  totalWaves: number;
  enemiesRemaining: number;
  specialCharge: number;
  runCoins: number;
  kills: number;
  bossHp: number;
  bossMaxHp: number;
  bossActive: boolean;
  waveBanner: string | null;
  reviveAvailable: boolean;
  rerollAvailable: boolean;
  coinBoostUsed: boolean;
}
