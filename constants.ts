import {SpriteConfig} from './utils/helper';
import {CostumeId, UpgradeId, WeaponId} from './gameTypes';

/**
 * Thematic palette and typography enforcing the vibrant cartoon urban-tactical aesthetic.
 */
export const THEME = {
  fontDisplay: "'Bangers', 'Impact', cursive, sans-serif",
  fontBody: "'Fredoka', 'Trebuchet MS', sans-serif",
  fontHud: "'Chakra Petch', 'Rajdhani', 'Fredoka', sans-serif",
  colors: {
    asphaltDark: '#232A35',
    asphaltMid: '#2D3644',
    asphaltLight: '#384354',
    sidewalk: '#545F70',
    sidewalkBorder: '#3C4655',
    roadLine: '#D6B85A',
    primaryOrange: '#FF6B2B',
    tacticalOlive: '#4C6B3B',
    xpCyan: '#22E5F6',
    goldCoin: '#FFC93C',
    hazardRed: '#EF3340',
    healEmerald: '#2EE58B',
    shieldBlue: '#38BDF8',
    venomLime: '#A3E635',
    plasmaMagenta: '#F43F9E',
    inkOutline: '#12161F',
  },
};

/**
 * Configuration for Cat Commando.
 */
export const CONFIG = {
  // Core template keys preserved
  playerSprite: {
    value: undefined as SpriteConfig | undefined,
    type: 'sprite',
    label: 'Player Sprite',
    group: 'Visuals',
  },
  title: {
    value: 'Cat Commando',
    type: 'string',
    label: 'Game Title',
    group: 'GAME',
  },
  baseCanvasWidth: {
    value: 1280,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'GAME',
  },
  baseCanvasHeight: {
    value: 720,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'GAME',
  },
  arenaSize: {
    value: 2200,
    type: 'number',
    label: 'Arena Size',
    group: 'WORLD',
  },

  // System Constants
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'SYSTEM',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'SYSTEM',
  },
  maxSubSteps: {
    value: 5,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'SYSTEM',
  },

  // Theme Config
  backgroundColor: {
    value: '#232A35',
    type: 'color',
    label: 'Background Color',
    group: 'THEME',
  },
  primaryColor: {
    value: '#FF6B2B',
    type: 'color',
    label: 'Primary Color',
    group: 'THEME',
  },
  fontFamily: {
    value: "'Fredoka', sans-serif",
    type: 'string',
    label: 'Font Family',
    group: 'THEME',
  },

  // Gameplay & Difficulty Rules (exposed subset in playground_config.json)
  playerBaseHp: {
    value: 120,
    type: 'number',
    label: 'Player Base HP',
    group: 'Rules',
  },
  playerMoveSpeed: {
    value: 295,
    type: 'number',
    label: 'Player Move Speed',
    group: 'Rules',
  },
  enemySpeedScale: {
    value: 1.0,
    type: 'number',
    label: 'Enemy Speed Scale',
    group: 'Rules',
  },
  enemyDamageScale: {
    value: 1.0,
    type: 'number',
    label: 'Enemy Damage Scale',
    group: 'Rules',
  },
  magnetBaseRadius: {
    value: 145,
    type: 'number',
    label: 'Loot Magnet Radius',
    group: 'Rules',
  },
  bossBaseHp: {
    value: 2400,
    type: 'number',
    label: 'Rat King Boss HP',
    group: 'Rules',
  },
  campaignTotalWaves: {
    value: 10,
    type: 'number',
    label: 'Campaign Waves',
    group: 'Rules',
  },
  specialChargePerKill: {
    value: 6.5,
    type: 'number',
    label: 'Blast Charge Per Kill',
    group: 'Rules',
  },
  invulnDuration: {
    value: 0.65,
    type: 'number',
    label: 'Hit Invulnerability (s)',
    group: 'Rules',
  },
  launchReadySeconds: {
    value: 1.5,
    type: 'number',
    label: 'Launch Ready Beat (s)',
    group: 'Rules',
  },

  // Analog Controls & Input Tuning (constants.ts only, not playground_config.json)
  touchDeadZone: {
    value: 0.14,
    type: 'number',
    label: 'Touch Dead Zone',
    group: 'CONTROLS',
  },
  touchSteerExpo: {
    value: 1.55,
    type: 'number',
    label: 'Touch Stick Expo',
    group: 'CONTROLS',
  },
  moveAccelRate: {
    value: 14,
    type: 'number',
    label: 'Move Acceleration Rate',
    group: 'CONTROLS',
  },
  moveStopRate: {
    value: 18,
    type: 'number',
    label: 'Move Stop Damping Rate',
    group: 'CONTROLS',
  },
  stickRadiusPx: {
    value: 58,
    type: 'number',
    label: 'Touch Stick Radius (px)',
    group: 'CONTROLS',
  },
  aimAssistRangeBonus: {
    value: 1.15,
    type: 'number',
    label: 'Touch Aim Assist Range Bonus',
    group: 'CONTROLS',
  },

  // Audio Defaults
  defaultMusicVolume: {
    value: 0.45,
    type: 'number',
    label: 'Default Music Volume',
    group: 'AUDIO',
  },
  defaultSfxVolume: {
    value: 0.65,
    type: 'number',
    label: 'Default SFX Volume',
    group: 'AUDIO',
  },

  // Asset Dimensions & Exact Aspect Ratios from read_assets_metadata
  assetPlayerFrameWidth: {
    value: 512,
    type: 'number',
    label: 'Player Frame Width',
    group: 'ASSETS',
  },
  assetPlayerFrameHeight: {
    value: 512,
    type: 'number',
    label: 'Player Frame Height',
    group: 'ASSETS',
  },
  assetPlayerAspectRatio: {
    value: 1.0,
    type: 'number',
    label: 'Player Aspect Ratio',
    group: 'ASSETS',
  },
  assetPlayerDrawHeight: {
    value: 124,
    type: 'number',
    label: 'Player Draw Height',
    group: 'ASSETS',
  },

  assetAttackBotFrameWidth: {
    value: 512,
    type: 'number',
    label: 'Attack Bot Frame Width',
    group: 'ASSETS',
  },
  assetAttackBotFrameHeight: {
    value: 512,
    type: 'number',
    label: 'Attack Bot Frame Height',
    group: 'ASSETS',
  },
  assetAttackBotAspectRatio: {
    value: 1.0,
    type: 'number',
    label: 'Attack Bot Aspect Ratio',
    group: 'ASSETS',
  },
  assetAttackBotDrawHeight: {
    value: 86,
    type: 'number',
    label: 'Attack Bot Draw Height',
    group: 'ASSETS',
  },

  assetBossRatKingAspectRatio: {
    value: 772 / 666,
    type: 'number',
    label: 'Boss Rat King Aspect Ratio',
    group: 'ASSETS',
  },
  assetBossRatKingHeight: {
    value: 196,
    type: 'number',
    label: 'Boss Rat King Draw Height',
    group: 'ASSETS',
  },
  assetBossRatKingWidth: {
    value: Math.round(196 * (772 / 666)),
    type: 'number',
    label: 'Boss Rat King Draw Width',
    group: 'ASSETS',
  },

  assetMutantRatAspectRatio: {
    value: 737 / 527,
    type: 'number',
    label: 'Mutant Rat Aspect Ratio',
    group: 'ASSETS',
  },
  assetMutantRatHeight: {
    value: 54,
    type: 'number',
    label: 'Mutant Rat Draw Height',
    group: 'ASSETS',
  },
  assetMutantRatWidth: {
    value: Math.round(54 * (737 / 527)),
    type: 'number',
    label: 'Mutant Rat Draw Width',
    group: 'ASSETS',
  },

  assetFastRatAspectRatio: {
    value: 898 / 367,
    type: 'number',
    label: 'Fast Rat Aspect Ratio',
    group: 'ASSETS',
  },
  assetFastRatHeight: {
    value: 38,
    type: 'number',
    label: 'Fast Rat Draw Height',
    group: 'ASSETS',
  },
  assetFastRatWidth: {
    value: Math.round(38 * (898 / 367)),
    type: 'number',
    label: 'Fast Rat Draw Width',
    group: 'ASSETS',
  },

  assetGiantSpiderAspectRatio: {
    value: 880 / 557,
    type: 'number',
    label: 'Giant Spider Aspect Ratio',
    group: 'ASSETS',
  },
  assetGiantSpiderHeight: {
    value: 70,
    type: 'number',
    label: 'Giant Spider Draw Height',
    group: 'ASSETS',
  },
  assetGiantSpiderWidth: {
    value: Math.round(70 * (880 / 557)),
    type: 'number',
    label: 'Giant Spider Draw Width',
    group: 'ASSETS',
  },

  assetArmoredRoachAspectRatio: {
    value: 824 / 534,
    type: 'number',
    label: 'Armored Roach Aspect Ratio',
    group: 'ASSETS',
  },
  assetArmoredRoachHeight: {
    value: 66,
    type: 'number',
    label: 'Armored Roach Draw Height',
    group: 'ASSETS',
  },
  assetArmoredRoachWidth: {
    value: Math.round(66 * (824 / 534)),
    type: 'number',
    label: 'Armored Roach Draw Width',
    group: 'ASSETS',
  },

  assetCompanionDroneAspectRatio: {
    value: 484 / 616,
    type: 'number',
    label: 'Companion Drone Aspect Ratio',
    group: 'ASSETS',
  },
  assetCompanionDroneHeight: {
    value: 46,
    type: 'number',
    label: 'Companion Drone Draw Height',
    group: 'ASSETS',
  },
  assetCompanionDroneWidth: {
    value: Math.round(46 * (484 / 616)),
    type: 'number',
    label: 'Companion Drone Draw Width',
    group: 'ASSETS',
  },

  assetBarricadeAspectRatio: {
    value: 732 / 589,
    type: 'number',
    label: 'Barricade Aspect Ratio',
    group: 'ASSETS',
  },
  assetBarricadeHeight: {
    value: 84,
    type: 'number',
    label: 'Barricade Draw Height',
    group: 'ASSETS',
  },
  assetBarricadeWidth: {
    value: Math.round(84 * (732 / 589)),
    type: 'number',
    label: 'Barricade Draw Width',
    group: 'ASSETS',
  },

  assetBarrelAspectRatio: {
    value: 432 / 674,
    type: 'number',
    label: 'Barrel Aspect Ratio',
    group: 'ASSETS',
  },
  assetBarrelHeight: {
    value: 70,
    type: 'number',
    label: 'Barrel Draw Height',
    group: 'ASSETS',
  },
  assetBarrelWidth: {
    value: Math.round(70 * (432 / 674)),
    type: 'number',
    label: 'Barrel Draw Width',
    group: 'ASSETS',
  },

  assetCrateAspectRatio: {
    value: 691 / 724,
    type: 'number',
    label: 'Crate Aspect Ratio',
    group: 'ASSETS',
  },
  assetCrateHeight: {
    value: 66,
    type: 'number',
    label: 'Crate Draw Height',
    group: 'ASSETS',
  },
  assetCrateWidth: {
    value: Math.round(66 * (691 / 724)),
    type: 'number',
    label: 'Crate Draw Width',
    group: 'ASSETS',
  },

  assetCoinAspectRatio: {
    value: 689 / 632,
    type: 'number',
    label: 'Coin Aspect Ratio',
    group: 'ASSETS',
  },
  assetCoinHeight: {
    value: 28,
    type: 'number',
    label: 'Coin Draw Height',
    group: 'ASSETS',
  },
  assetCoinWidth: {
    value: Math.round(28 * (689 / 632)),
    type: 'number',
    label: 'Coin Draw Width',
    group: 'ASSETS',
  },

  assetXpCrystalAspectRatio: {
    value: 548 / 654,
    type: 'number',
    label: 'XP Crystal Aspect Ratio',
    group: 'ASSETS',
  },
  assetXpCrystalHeight: {
    value: 32,
    type: 'number',
    label: 'XP Crystal Draw Height',
    group: 'ASSETS',
  },
  assetXpCrystalWidth: {
    value: Math.round(32 * (548 / 654)),
    type: 'number',
    label: 'XP Crystal Draw Width',
    group: 'ASSETS',
  },

  assetMedkitAspectRatio: {
    value: 715 / 710,
    type: 'number',
    label: 'Medkit Aspect Ratio',
    group: 'ASSETS',
  },
  assetMedkitHeight: {
    value: 34,
    type: 'number',
    label: 'Medkit Draw Height',
    group: 'ASSETS',
  },
  assetMedkitWidth: {
    value: Math.round(34 * (715 / 710)),
    type: 'number',
    label: 'Medkit Draw Width',
    group: 'ASSETS',
  },

  assetWeaponPistolAspectRatio: {
    value: 715 / 546,
    type: 'number',
    label: 'Weapon Pistol Aspect Ratio',
    group: 'ASSETS',
  },
  assetWeaponPistolHeight: {
    value: 26,
    type: 'number',
    label: 'Weapon Pistol Draw Height',
    group: 'ASSETS',
  },
  assetWeaponPistolWidth: {
    value: Math.round(26 * (715 / 546)),
    type: 'number',
    label: 'Weapon Pistol Draw Width',
    group: 'ASSETS',
  },

  assetWeaponShotgunAspectRatio: {
    value: 886 / 308,
    type: 'number',
    label: 'Weapon Shotgun Aspect Ratio',
    group: 'ASSETS',
  },
  assetWeaponShotgunHeight: {
    value: 20,
    type: 'number',
    label: 'Weapon Shotgun Draw Height',
    group: 'ASSETS',
  },
  assetWeaponShotgunWidth: {
    value: Math.round(20 * (886 / 308)),
    type: 'number',
    label: 'Weapon Shotgun Draw Width',
    group: 'ASSETS',
  },

  assetWeaponMachinegunAspectRatio: {
    value: 888 / 499,
    type: 'number',
    label: 'Weapon Machinegun Aspect Ratio',
    group: 'ASSETS',
  },
  assetWeaponMachinegunHeight: {
    value: 28,
    type: 'number',
    label: 'Weapon Machinegun Draw Height',
    group: 'ASSETS',
  },
  assetWeaponMachinegunWidth: {
    value: Math.round(28 * (888 / 499)),
    type: 'number',
    label: 'Weapon Machinegun Draw Width',
    group: 'ASSETS',
  },

  // Newly Integrated Abandoned City Environment & Backdrop Assets (exact metadata ratios)
  assetCityAsphaltAspectRatio: {
    value: 1024 / 1024,
    type: 'number',
    label: 'City Asphalt Tile Aspect Ratio',
    group: 'ASSETS',
  },
  assetHomeBackdropAspectRatio: {
    value: 1376 / 768,
    type: 'number',
    label: 'Home Backdrop Aspect Ratio',
    group: 'ASSETS',
  },
  assetAbandonedCarAspectRatio: {
    value: 849 / 580,
    type: 'number',
    label: 'Abandoned Car Aspect Ratio',
    group: 'ASSETS',
  },
  assetAbandonedCarHeight: {
    value: 118,
    type: 'number',
    label: 'Abandoned Car Draw Height',
    group: 'ASSETS',
  },
  assetAbandonedCarWidth: {
    value: Math.round(118 * (849 / 580)),
    type: 'number',
    label: 'Abandoned Car Draw Width',
    group: 'ASSETS',
  },
  assetBuildingRuinAspectRatio: {
    value: 698 / 758,
    type: 'number',
    label: 'Building Ruin Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingRuinHeight: {
    value: 224,
    type: 'number',
    label: 'Building Ruin Draw Height',
    group: 'ASSETS',
  },
  assetBuildingRuinWidth: {
    value: Math.round(224 * (698 / 758)),
    type: 'number',
    label: 'Building Ruin Draw Width',
    group: 'ASSETS',
  },
  assetPlanterTreeAspectRatio: {
    value: 753 / 860,
    type: 'number',
    label: 'Planter Tree Aspect Ratio',
    group: 'ASSETS',
  },
  assetPlanterTreeHeight: {
    value: 136,
    type: 'number',
    label: 'Planter Tree Draw Height',
    group: 'ASSETS',
  },
  assetPlanterTreeWidth: {
    value: Math.round(136 * (753 / 860)),
    type: 'number',
    label: 'Planter Tree Draw Width',
    group: 'ASSETS',
  },
  assetStreetLampAspectRatio: {
    value: 264 / 843,
    type: 'number',
    label: 'Street Lamp Aspect Ratio',
    group: 'ASSETS',
  },
  assetStreetLampHeight: {
    value: 156,
    type: 'number',
    label: 'Street Lamp Draw Height',
    group: 'ASSETS',
  },
  assetStreetLampWidth: {
    value: Math.round(156 * (264 / 843)),
    type: 'number',
    label: 'Street Lamp Draw Width',
    group: 'ASSETS',
  },
};

// Merge customized config values if present (injected by Playground)
const {playgroundConfig} = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], {value});
    }
  }
}

export type ConfigKey = keyof typeof CONFIG;

export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

export const PRESETS = {};

// --- Game Data Catalogs ---

export interface WeaponDef {
  id: WeaponId;
  name: string;
  tagline: string;
  assetKey: string;
  unlockCost: number;
  baseDamage: number;
  damagePerTier: number;
  fireRate: number; // shots/sec
  pellets: number;
  spreadRad: number;
  bulletSpeed: number;
  range: number;
  knockback: number;
  critChance: number;
  bulletColor: string;
  glowColor: string;
  recoil: number;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  pistol: {
    id: 'pistol',
    name: 'Tactical Pistol',
    tagline: 'Balanced fire rate & sharp 25% crits',
    assetKey: 'weapon_pistol',
    unlockCost: 0,
    baseDamage: 26,
    damagePerTier: 7,
    fireRate: 3.3,
    pellets: 1,
    spreadRad: 0.04,
    bulletSpeed: 760,
    range: 540,
    knockback: 160,
    critChance: 0.25,
    bulletColor: '#FFE885',
    glowColor: '#FF8C1A',
    recoil: 6,
  },
  shotgun: {
    id: 'shotgun',
    name: 'Scatter Shotgun',
    tagline: '5-pellet blast with heavy crowd knockback',
    assetKey: 'weapon_shotgun',
    unlockCost: 140,
    baseDamage: 16,
    damagePerTier: 5,
    fireRate: 1.55,
    pellets: 5,
    spreadRad: 0.42,
    bulletSpeed: 680,
    range: 410,
    knockback: 310,
    critChance: 0.14,
    bulletColor: '#FFD275',
    glowColor: '#FF6A1A',
    recoil: 11,
  },
  machinegun: {
    id: 'machinegun',
    name: 'Rapid Machine Gun',
    tagline: 'Relentless high-RPM bullet stream',
    assetKey: 'weapon_machinegun',
    unlockCost: 260,
    baseDamage: 15,
    damagePerTier: 4,
    fireRate: 7.4,
    pellets: 1,
    spreadRad: 0.14,
    bulletSpeed: 820,
    range: 570,
    knockback: 105,
    critChance: 0.12,
    bulletColor: '#FFF1A8',
    glowColor: '#FF9822',
    recoil: 4,
  },
};

export interface CostumeDef {
  id: CostumeId;
  name: string;
  description: string;
  unlockCost: number;
  scarfColor: string;
  ringColor: string;
  canvasFilter: string;
  badgeText: string;
}

export const COSTUMES: Record<CostumeId, CostumeDef> = {
  commando: {
    id: 'commando',
    name: 'Standard Commando',
    description: 'Classic olive jacket & crimson scarf',
    unlockCost: 0,
    scarfColor: '#C82333',
    ringColor: '#FF8C1A',
    canvasFilter: 'none',
    badgeText: 'DEFAULT',
  },
  arctic: {
    id: 'arctic',
    name: 'Arctic Spec-Ops',
    description: 'Frosted white-cyan alpine gear',
    unlockCost: 120,
    scarfColor: '#38BDF8',
    ringColor: '#67E8F9',
    canvasFilter: 'hue-rotate(140deg) brightness(1.12) saturate(0.9)',
    badgeText: 'FROST',
  },
  stealth: {
    id: 'stealth',
    name: 'Midnight Stealth',
    description: 'Shadow ops indigo & violet visor',
    unlockCost: 200,
    scarfColor: '#A855F7',
    ringColor: '#C084FC',
    canvasFilter: 'hue-rotate(230deg) contrast(1.12) brightness(0.92)',
    badgeText: 'SHADOW',
  },
  veteran: {
    id: 'veteran',
    name: 'Golden Veteran',
    description: 'Sun-forged champion armor glow',
    unlockCost: 340,
    scarfColor: '#FACC15',
    ringColor: '#FDE047',
    canvasFilter: 'sepia(0.35) saturate(1.55) brightness(1.08)',
    badgeText: 'ELITE',
  },
};

export interface UpgradeCardDef {
  id: UpgradeId;
  name: string;
  desc: string;
  tag: string;
  accent: string;
  maxStacks: number;
}

export const UPGRADE_CARDS: UpgradeCardDef[] = [
  {
    id: 'bullet_damage',
    name: 'Heavy Rounds',
    desc: '+22% weapon damage per stack',
    tag: 'OFFENSE',
    accent: '#F97316',
    maxStacks: 6,
  },
  {
    id: 'fire_rate',
    name: 'Trigger Happy',
    desc: '+18% attack speed per stack',
    tag: 'OFFENSE',
    accent: '#EAB308',
    maxStacks: 6,
  },
  {
    id: 'swift_paws',
    name: 'Swift Paws',
    desc: '+14% movement speed & agility',
    tag: 'MOBILITY',
    accent: '#10B981',
    maxStacks: 5,
  },
  {
    id: 'max_hp',
    name: 'Nine Lives',
    desc: '+30 Max HP & instantly heal 35 HP',
    tag: 'SURVIVAL',
    accent: '#F43F5E',
    maxStacks: 6,
  },
  {
    id: 'multi_shot',
    name: 'Multi-Shot',
    desc: '+1 extra projectile fired per volley',
    tag: 'SYNERGY',
    accent: '#F59E0B',
    maxStacks: 3,
  },
  {
    id: 'explosive_rounds',
    name: 'Explosive Rounds',
    desc: 'Shots detonate in cartoon blast AoE',
    tag: 'BLAST',
    accent: '#EF4444',
    maxStacks: 4,
  },
  {
    id: 'ricochet',
    name: 'Ricochet Bounce',
    desc: 'Bullets bounce to +1 nearby mutant',
    tag: 'SYNERGY',
    accent: '#38BDF8',
    maxStacks: 4,
  },
  {
    id: 'piercing',
    name: 'Armor Piercer',
    desc: 'Bullets pierce through +1 extra foe',
    tag: 'OFFENSE',
    accent: '#A855F7',
    maxStacks: 4,
  },
  {
    id: 'auto_heal',
    name: 'Catnap Regen',
    desc: 'Regenerate +2.5 HP every second',
    tag: 'SURVIVAL',
    accent: '#22C55E',
    maxStacks: 4,
  },
  {
    id: 'magnet_range',
    name: 'Loot Magnet',
    desc: '+45% coin & XP crystal pull radius',
    tag: 'UTILITY',
    accent: '#06B6D4',
    maxStacks: 4,
  },
  {
    id: 'energy_shield',
    name: 'Energy Shield',
    desc: 'Recharging shield absorbs +35 damage',
    tag: 'DEFENSE',
    accent: '#0EA5E9',
    maxStacks: 4,
  },
  {
    id: 'orbiting_blades',
    name: 'Orbiting Blades',
    desc: '+2 spinning sawblades around the cat',
    tag: 'ORBITAL',
    accent: '#EC4899',
    maxStacks: 4,
  },
  {
    id: 'chain_lightning',
    name: 'Chain Lightning',
    desc: 'Hits arc electric bolts to nearby foes',
    tag: 'TECH',
    accent: '#60A5FA',
    maxStacks: 4,
  },
  {
    id: 'frost_slow',
    name: 'Frost Rounds',
    desc: 'Chills & slows mutants by 35% on hit',
    tag: 'CONTROL',
    accent: '#67E8F9',
    maxStacks: 3,
  },
  {
    id: 'companion_drone',
    name: 'Mini-Drone Buddy',
    desc: 'Orbiting cat drone auto-fires plasma',
    tag: 'ALLY',
    accent: '#34D399',
    maxStacks: 4,
  },
];

export interface MissionDef {
  id: string;
  title: string;
  target: number;
  rewardCoins: number;
  statKey: 'kills' | 'cratesSmashed' | 'barrelsDetonated' | 'bossesDefeated' | 'coinsEarned' | 'bestEndlessWave';
}

export const MISSIONS_CATALOG: MissionDef[] = [
  {
    id: 'm_kills_30',
    title: 'Eliminate 30 Mutants',
    target: 30,
    rewardCoins: 60,
    statKey: 'kills',
  },
  {
    id: 'm_kills_120',
    title: 'Eliminate 120 Mutants',
    target: 120,
    rewardCoins: 140,
    statKey: 'kills',
  },
  {
    id: 'm_crates_8',
    title: 'Smash 8 Supply Crates',
    target: 8,
    rewardCoins: 55,
    statKey: 'cratesSmashed',
  },
  {
    id: 'm_barrels_6',
    title: 'Detonate 6 Hazard Barrels',
    target: 6,
    rewardCoins: 75,
    statKey: 'barrelsDetonated',
  },
  {
    id: 'm_coins_150',
    title: 'Collect 150 Gold Coins',
    target: 150,
    rewardCoins: 90,
    statKey: 'coinsEarned',
  },
  {
    id: 'm_boss_1',
    title: 'Topple the Giant Rat King',
    target: 1,
    rewardCoins: 200,
    statKey: 'bossesDefeated',
  },
  {
    id: 'm_endless_5',
    title: 'Reach Wave 5 in Endless',
    target: 5,
    rewardCoins: 120,
    statKey: 'bestEndlessWave',
  },
];
