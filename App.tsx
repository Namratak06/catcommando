// tslint:disable
/* eslint-disable */
import {
  Activity,
  ArrowRight,
  Coins,
  Gamepad,
  Heart,
  HelpCircle,
  Menu,
  Package,
  Play,
  RotateCw,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {City3D, weaponPoints3D} from './city3D';
import {
  CityDistrictCache,
  createAbandonedCityDistrict,
  drawArenaWorld,
  drawHomeBackdropScene,
} from './cityRenderer';
import {
  COSTUMES,
  getConfig,
  MISSIONS_CATALOG,
  THEME,
  UPGRADE_CARDS,
  UpgradeCardDef,
  WEAPONS,
} from './constants';
import {
  CostumeId,
  DefeatPopSim,
  EnemyKind,
  EnemySim,
  FloatingTextSim,
  GameMode,
  LaserBeamSim,
  LightningArc,
  ParticleSim,
  PersistentSave,
  PickupSim,
  PlayerSim,
  ProjectileSim,
  PropKind,
  PropSim,
  RunHudSnapshot,
  ScorchMark,
  ShockwaveRing,
  TelegraphZone,
  UpgradeId,
  WeaponId,
} from './gameTypes';
import {
  ArmoryModal,
  GameMenuModal,
  HeroModal,
  HowToPlayModal,
  MissionsModal,
  ReviveModal,
  UpgradeDraftModal,
} from './HubModals';
import {
  approachAngle,
  getPlayerWeaponWorldPoints,
  HERO_VISUAL_SCALE,
} from './spritePolish';
import {SpriteActionConfig, SpriteRenderer} from './SpriteRenderer';
import {loadSave, persistSave} from './storage';
import {
  approach,
  createTouchState,
  FloatingStick,
  shapeStick,
  TapButton,
  useTouchMode,
  useTouchReset,
} from './TouchControls';
import BackgroundMusic from './utils/BackgroundMusic';
import {
  clamp,
  createFixedStepper,
  gameAudio,
  GameState,
  MenuOverlay,
  Overlay,
  prepareCanvas,
  shuffle,
  useAssets,
  useInput,
  useIsMobile,
} from './utils/helper';
import {
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
} from './utils/usePlayground';

const BACKGROUND_MUSIC_URL = 'assets/audio/bgm_city_battle.mp3';

const ASSETS_MANIFEST: Record<string, string> = {
  player_cat_commando_idle: 'assets/images/player_cat_commando_idle.png',
  player_cat_commando_walk: 'assets/images/player_cat_commando_walk.png',
  player_cat_commando_run: 'assets/images/player_cat_commando_run.png',
  player_cat_commando_shoot: 'assets/images/player_cat_commando_shoot.png',
  player_cat_commando_hurt: 'assets/images/player_cat_commando_hurt.png',
  player_cat_commando_death: 'assets/images/player_cat_commando_death.png',
  enemy_attack_bot_idle: 'assets/images/enemy_attack_bot_idle.png',
  enemy_attack_bot_walk: 'assets/images/enemy_attack_bot_walk.png',
  enemy_attack_bot_shoot: 'assets/images/enemy_attack_bot_shoot.png',
  boss_rat_king: 'assets/images/boss_rat_king.png',
  enemy_mutant_rat: 'assets/images/enemy_mutant_rat.png',
  enemy_fast_rat: 'assets/images/enemy_fast_rat.png',
  enemy_giant_spider: 'assets/images/enemy_giant_spider.png',
  enemy_armored_roach: 'assets/images/enemy_armored_roach.png',
  companion_drone: 'assets/images/companion_drone.png',
  prop_concrete_barricade: 'assets/images/prop_concrete_barricade.png',
  prop_explosive_barrel: 'assets/images/prop_explosive_barrel.png',
  prop_wooden_crate: 'assets/images/prop_wooden_crate.png',
  weapon_pistol: 'assets/images/weapon_pistol.png',
  weapon_shotgun: 'assets/images/weapon_shotgun.png',
  weapon_machinegun: 'assets/images/weapon_machinegun.png',
  item_gold_coin: 'assets/images/item_gold_coin.png',
  item_xp_crystal: 'assets/images/item_xp_crystal.png',
  item_medkit: 'assets/images/item_medkit.png',
  bg_city_asphalt_tile: 'assets/images/bg_city_asphalt_tile.png',
  bg_home_city_backdrop: 'assets/images/bg_home_city_backdrop.png',
  prop_abandoned_car: 'assets/images/prop_abandoned_car.png',
  prop_city_building_ruin: 'assets/images/prop_city_building_ruin.png',
  prop_city_planter_tree: 'assets/images/prop_city_planter_tree.png',
  prop_street_lamp: 'assets/images/prop_street_lamp.png',
};

const isIndestructibleProp = (kind: PropKind): boolean =>
  kind === 'barricade' || kind === 'car' || kind === 'planter' || kind === 'lamp';

interface CustomWindow extends Window {
  canHandleBackKey?: boolean;
}

interface SimWorld {
  player: PlayerSim;
  enemies: EnemySim[];
  defeatPops: DefeatPopSim[];
  props: PropSim[];
  pickups: PickupSim[];
  projectiles: ProjectileSim[];
  particles: ParticleSim[];
  rings: ShockwaveRing[];
  telegraphs: TelegraphZone[];
  scorchMarks: ScorchMark[];
  floatingTexts: FloatingTextSim[];
  lightningArcs: LightningArc[];
  laserBeams: LaserBeamSim[];
  camX: number;
  camY: number;
  camVx: number;
  camVy: number;
  camLookX: number;
  camLookY: number;
  shakeIntensity: number;
  hitStopTimer: number;
  bossCritHitStopCooldown: number;
  bossFinaleX: number;
  bossFinaleY: number;
  bossFinalePopTimer: number;
  timeSec: number;
  wave: number;
  spawnQueue: EnemyKind[];
  spawnTimer: number;
  waveClearDelay: number;
  waveBanner: string | null;
  waveBannerTimer: number;
  launchReadyTimer: number;
  victorySlowMoTimer: number;
  deathDelayTimer: number;
  runCoins: number;
  kills: number;
  score: number;
  reviveUsed: boolean;
  rerollUsed: boolean;
  bladeHitCooldowns: Map<string, number>;
  nextId: number;
  bossStartingDraftPending: boolean;
}

function createInitialPlayer(save: PersistentSave): PlayerSim {
  const arena = getConfig('arenaSize');
  const maxHp = getConfig('playerBaseHp') + save.permHpLevel * 20;
  const cx = arena / 2;
  const cy = arena / 2;
  return {
    x: cx,
    y: cy,
    vx: 0,
    vy: 0,
    radius: 22,
    hp: maxHp,
    maxHp,
    shieldHp: 0,
    maxShieldHp: 0,
    shieldRegenTimer: 0,
    shieldRippleTimer: 0,
    facingRight: true,
    facingLockTimer: 0,
    aimAngle: 0,
    visualAimAngle: 0,
    targetEnemyId: null,
    fireCooldown: 0,
    recoilOffset: 0,
    recoilVel: 0,
    recoilAngle: 0,
    muzzleFlashTimer: 0,
    muzzleFlashMax: 0.08,
    muzzleFlashSeed: 0,
    invulnTimer: 0,
    hurtAnimTimer: 0,
    shootAnimTimer: 0,
    celebrateTimer: 0,
    levelUpPillarTimer: 0,
    blastChargeTimer: 0,
    dustTimer: 0,
    runCycle: 0,
    moveSpeedRatio: 0,
    prevMoveDirX: 0,
    prevMoveDirY: 0,
    wasMoving: false,
    motionSquash: 0,
    motionSquashVel: 0,
    lastFootstepBeat: -1,
    reloadDipTimer: 0,
    burstShotCount: 0,
    sinceLastShotTimer: 1,
    earPerkTimer: 0,
    tailPhase: 0,
    dead: false,
    xp: 0,
    xpToNext: 45,
    playerLevel: 1,
    specialCharge: 35,
    blastFlashTimer: 0,
    bladeAngle: 0,
    droneAngle: 0,
    droneFireTimer: 0,
    autoHealAccum: 0,
    scarfTrail: Array.from({length: 9}, (_, i) => ({
      x: cx - 7 - i * 4.2,
      y: cy - 38,
    })),
    scarfVel: Array.from({length: 9}, () => ({x: 0, y: 0})),
    anim: {currentAction: 'IDLE', currentFrame: 0, timer: 0},
    upgrades: {},
  };
}

function buildWaveSpawnQueue(wave: number, mode: GameMode): EnemyKind[] {
  if (mode === 'boss') {
    return ['boss_rat_king', 'mutant_rat', 'mutant_rat', 'fast_rat', 'fast_rat'];
  }
  const queue: EnemyKind[] = [];
  const totalCount =
    mode === 'campaign'
      ? Math.min(46, 10 + wave * 4)
      : Math.min(72, 12 + wave * 5);

  if (mode === 'campaign' && wave === getConfig('campaignTotalWaves')) {
    queue.push('boss_rat_king');
    for (let i = 0; i < 14; i++) {
      queue.push(i % 3 === 0 ? 'fast_rat' : i % 4 === 0 ? 'giant_spider' : 'mutant_rat');
    }
    return queue;
  }

  if (mode === 'endless' && wave % 5 === 0) {
    queue.push('boss_rat_king');
  }

  for (let i = 0; i < totalCount; i++) {
    const r = Math.random();
    if (wave === 1) {
      queue.push('mutant_rat');
    } else if (wave === 2) {
      queue.push(r < 0.65 ? 'mutant_rat' : 'fast_rat');
    } else if (wave === 3) {
      queue.push(r < 0.45 ? 'mutant_rat' : r < 0.78 ? 'fast_rat' : 'giant_spider');
    } else if (wave === 4) {
      queue.push(
        r < 0.35
          ? 'mutant_rat'
          : r < 0.62
            ? 'fast_rat'
            : r < 0.82
              ? 'giant_spider'
              : 'armored_roach',
      );
    } else {
      queue.push(
        r < 0.28
          ? 'mutant_rat'
          : r < 0.5
            ? 'fast_rat'
            : r < 0.68
              ? 'giant_spider'
              : r < 0.84
                ? 'armored_roach'
                : 'attack_bot',
      );
    }
  }
  return queue;
}

function generateArenaProps(arenaSize: number): PropSim[] {
  const props: PropSim[] = [];
  const center = arenaSize / 2;
  let idNum = 1;

  const isTooClose = (x: number, y: number, minGap: number) => {
    if (Math.hypot(x - center, y - center) < 260) return true;
    for (const p of props) {
      if (Math.hypot(x - p.x, y - p.y) < minGap + p.radius * 0.65) return true;
    }
    return false;
  };

  // 1. Overgrown City Planter Trees anchoring the 4 urban plaza quadrants (organic cover)
  const planterSpots: Array<[number, number, boolean]> = [
    [720, 720, false],
    [1480, 720, true],
    [720, 1480, true],
    [1480, 1480, false],
    [430, 430, false],
    [1770, 430, true],
    [430, 1770, true],
    [1770, 1770, false],
  ];
  for (const [px, py, flipX] of planterSpots) {
    props.push({
      id: `prop_${idNum++}`,
      kind: 'planter',
      x: px,
      y: py,
      radius: 40,
      hp: 99999,
      maxHp: 99999,
      hitFlashTimer: 0,
      impactSquash: 0,
      fuseTimer: 0,
      sparkTimer: 0,
      destroyed: false,
      flipX,
    });
  }

  // 2. Abandoned Teal Cars parked along boulevards & outer ring avenues (solid tactical cover, wide kiting lanes)
  const carSpots: Array<[number, number, boolean]> = [
    [995, 510, false],
    [1205, 1690, true],
    [520, 1205, false],
    [1680, 995, true],
    [580, 185, false],
    [1620, 2015, true],
  ];
  for (const [cx, cy, flipX] of carSpots) {
    props.push({
      id: `prop_${idNum++}`,
      kind: 'car',
      x: cx,
      y: cy,
      radius: 42,
      hp: 99999,
      maxHp: 99999,
      hitFlashTimer: 0,
      impactSquash: 0,
      fuseTimer: 0,
      sparkTimer: 0,
      destroyed: false,
      flipX,
    });
  }

  // 3. Vintage Glowing Streetlamps lining sidewalk corners & boulevards (lantern overhangs roadway!)
  const lampSpots: Array<[number, number, boolean]> = [
    [872, 855, false],
    [1328, 855, true],
    [872, 1345, false],
    [1328, 1345, true],
    [872, 410, false],
    [1328, 410, true],
    [872, 1790, false],
    [1328, 1790, true],
    [410, 872, false],
    [1790, 872, true],
    [410, 1328, false],
    [1790, 1328, true],
  ];
  for (const [lx, ly, flipX] of lampSpots) {
    props.push({
      id: `prop_${idNum++}`,
      kind: 'lamp',
      x: lx,
      y: ly,
      radius: 13,
      hp: 99999,
      maxHp: 99999,
      hitFlashTimer: 0,
      impactSquash: 0,
      fuseTimer: 0,
      sparkTimer: 0,
      destroyed: false,
      flipX,
    });
  }

  // 4. Concrete Barricades placed at tactical street flanks with clean kiting clearance
  const barricadeSpots: Array<[number, number]> = [
    [center - 540, center - 115],
    [center + 540, center + 115],
    [center + 115, center - 540],
    [center - 115, center + 540],
    [575, 740],
    [1625, 740],
    [575, 1460],
    [1625, 1460],
  ];
  for (const [bx, by] of barricadeSpots) {
    props.push({
      id: `prop_${idNum++}`,
      kind: 'barricade',
      x: bx,
      y: by,
      radius: 36,
      hp: 99999,
      maxHp: 99999,
      hitFlashTimer: 0,
      impactSquash: 0,
      fuseTimer: 0,
      sparkTimer: 0,
      destroyed: false,
    });
  }

  // 5. Destructible Wooden Supply Crates
  for (let i = 0; i < 16; i++) {
    for (let tries = 0; tries < 30; tries++) {
      const x = 180 + Math.random() * (arenaSize - 360);
      const y = 180 + Math.random() * (arenaSize - 360);
      if (!isTooClose(x, y, 135)) {
        props.push({
          id: `prop_${idNum++}`,
          kind: 'crate',
          x,
          y,
          radius: 27,
          hp: 45,
          maxHp: 45,
          hitFlashTimer: 0,
          impactSquash: 0,
          fuseTimer: 0,
          sparkTimer: 0,
          destroyed: false,
        });
        break;
      }
    }
  }

  // 6. Explosive Hazard Barrels
  for (let i = 0; i < 12; i++) {
    for (let tries = 0; tries < 30; tries++) {
      const x = 190 + Math.random() * (arenaSize - 380);
      const y = 190 + Math.random() * (arenaSize - 380);
      if (!isTooClose(x, y, 145)) {
        props.push({
          id: `prop_${idNum++}`,
          kind: 'barrel',
          x,
          y,
          radius: 24,
          hp: 30,
          maxHp: 30,
          hitFlashTimer: 0,
          impactSquash: 0,
          fuseTimer: 0,
          sparkTimer: 0,
          destroyed: false,
        });
        break;
      }
    }
  }

  return props;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldCanvasRef = useRef<HTMLCanvasElement>(null);
  const world3DRef = useRef<City3D | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const stepperRef = useRef<ReturnType<typeof createFixedStepper>>();
  const districtCacheRef = useRef<CityDistrictCache | null>(null);
  const viewSizeRef = useRef({
    w: getConfig('baseCanvasWidth'),
    h: getConfig('baseCanvasHeight'),
  });

  // SpriteRenderers (exact 512x512 16-frame dimensions from read_assets_metadata)
  const playerRendererRef = useRef<SpriteRenderer | null>(null);
  const botRendererRef = useRef<SpriteRenderer | null>(null);

  if (!playerRendererRef.current) {
    const fw = getConfig('assetPlayerFrameWidth');
    const fh = getConfig('assetPlayerFrameHeight');
    const configs: Record<string, SpriteActionConfig> = {
      IDLE: {
        imageUrl: 'player_cat_commando_idle',
        startFrame: 9,
        totalFrames: 7,
        frameWidth: fw,
        frameHeight: fh,
        fps: 8,
        loop: true,
        pingPong: true,
      },
      WALK: {
        imageUrl: 'player_cat_commando_walk',
        totalFrames: 16,
        frameWidth: fw,
        frameHeight: fh,
        fps: 8,
        loop: true,
      },
      RUN: {
        imageUrl: 'player_cat_commando_run',
        totalFrames: 16,
        frameWidth: fw,
        frameHeight: fh,
        fps: 16,
        loop: true,
      },
      SHOOT: {
        imageUrl: 'player_cat_commando_shoot',
        totalFrames: 16,
        frameWidth: fw,
        frameHeight: fh,
        fps: 16,
        loop: true,
      },
      HURT: {
        imageUrl: 'player_cat_commando_hurt',
        totalFrames: 16,
        frameWidth: fw,
        frameHeight: fh,
        fps: 8,
        loop: false,
      },
      DEATH: {
        imageUrl: 'player_cat_commando_death',
        totalFrames: 16,
        frameWidth: fw,
        frameHeight: fh,
        fps: 8,
        loop: false,
      },
    };
    playerRendererRef.current = new SpriteRenderer(configs);
  }

  if (!botRendererRef.current) {
    const fw = getConfig('assetAttackBotFrameWidth');
    const fh = getConfig('assetAttackBotFrameHeight');
    const configs: Record<string, SpriteActionConfig> = {
      IDLE: {
        imageUrl: 'enemy_attack_bot_idle',
        totalFrames: 16,
        frameWidth: fw,
        frameHeight: fh,
        fps: 8,
        loop: true,
      },
      WALK: {
        imageUrl: 'enemy_attack_bot_walk',
        totalFrames: 16,
        frameWidth: fw,
        frameHeight: fh,
        fps: 10,
        loop: true,
      },
      SHOOT: {
        imageUrl: 'enemy_attack_bot_shoot',
        totalFrames: 16,
        frameWidth: fw,
        frameHeight: fh,
        fps: 16,
        loop: false,
      },
    };
    botRendererRef.current = new SpriteRenderer(configs);
  }

  // --- GLOBAL PAUSE STATE (Do not remove) ---
  const lastCancelRef = useRef(false);

  // --- PLAYGROUND SDK INTEGRATION ---
  const {sdk, isReady} = usePlayground();
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');
  const isMobile = useIsMobile();

  // --- ASSETS ---
  const {assets, isReady: assetsReady} = useAssets(ASSETS_MANIFEST);

  if (!stepperRef.current) {
    stepperRef.current = createFixedStepper(
      getConfig('stepMs'),
      getConfig('maxSubSteps'),
    );
  }

  // Touch state & mode (follows latest input, never gated on useIsMobile)
  const touchRef = useRef(createTouchState());
  const showTouchControls = useTouchMode(touchRef);

  // Persistent Meta Progression
  const [save, setSave] = useState<PersistentSave>(() => loadSave());
  const saveRef = useRef(save);
  saveRef.current = save;

  const updateSave = useCallback((updater: (prev: PersistentSave) => PersistentSave) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSave(next);
      return next;
    });
  }, []);

  // Game Mode & Hub Modals
  const [gameMode, setGameMode] = useState<GameMode>('campaign');
  const gameModeRef = useRef<GameMode>(gameMode);
  gameModeRef.current = gameMode;

  const [activeHubModal, setActiveHubModal] = useState<
    null | 'armory' | 'hero' | 'missions' | 'howtoplay'
  >(null);
  const [supplyClaimedThisSession, setSupplyClaimedThisSession] = useState(false);

  // Overlay states (Game Menu does NOT alter primary gameState.status!)
  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [upgradeChoices, setUpgradeChoices] = useState<UpgradeCardDef[] | null>(
    null,
  );
  const [isRevivePromptOpen, setIsRevivePromptOpen] = useState(false);

  // Audio & Assist Controls
  const [sfxMuted, setSfxMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [assistOn, setAssistOn] = useState(false);
  const assistOnRef = useRef(assistOn);
  assistOnRef.current = assistOn;

  useEffect(() => {
    gameAudio.setVolume(getConfig('defaultSfxVolume'));
  }, []);

  // Do not remove: Playground save/resume
  const {initialLevel, initialScore, persistenceEnabled, autoStartPending} =
    usePlaygroundResume({
      isReady,
      assetsReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START') {
          initGame();
        }
      },
    });

  const totalCampaignWaves = getConfig('campaignTotalWaves');
  const startLevel = clamp(initialLevel, 1, totalCampaignWaves);
  const startScore = initialScore;

  const levelStartScoreRef = useRef(startScore);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
  });

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  // Reset touch state safely (placed AFTER gameState & isGameMenuOpen)
  useTouchReset(touchRef, gameState.status, showTouchControls, isGameMenuOpen);

  // HUD snapshot state synced at ~12 Hz (never every frame!)
  const [hud, setHud] = useState<RunHudSnapshot>({
    hp: getConfig('playerBaseHp'),
    maxHp: getConfig('playerBaseHp'),
    shieldHp: 0,
    maxShieldHp: 0,
    xp: 0,
    xpToNext: 45,
    playerLevel: 1,
    wave: 1,
    totalWaves: totalCampaignWaves,
    enemiesRemaining: 0,
    specialCharge: 35,
    runCoins: 0,
    kills: 0,
    bossHp: 0,
    bossMaxHp: 0,
    bossActive: false,
    waveBanner: null,
    reviveAvailable: true,
    rerollAvailable: true,
    coinBoostUsed: false,
  });

  const [readyCountdown, setReadyCountdown] = useState<string | null>(null);
  const readyCountdownRef = useRef<string | null>(null);
  const [coinBump, setCoinBump] = useState(false);
  const [levelBump, setLevelBump] = useState(false);
  const [trailHpPct, setTrailHpPct] = useState(100);

  // Smooth animated trailing damage bar (snaps up on heal, eases down after brief hit hold)
  useEffect(() => {
    const nextPct = Math.max(
      0,
      Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100),
    );
    if (nextPct >= trailHpPct) {
      setTrailHpPct(nextPct);
      return;
    }
    const id = window.setTimeout(() => setTrailHpPct(nextPct), 160);
    return () => window.clearTimeout(id);
  }, [hud.hp, hud.maxHp, trailHpPct]);

  // Subtle snappy HUD counter bounce on coin pickup & level-up (zero layout shift)
  useEffect(() => {
    if (gameState.status !== 'PLAYING') return;
    setCoinBump(true);
    const id = window.setTimeout(() => setCoinBump(false), 180);
    return () => window.clearTimeout(id);
  }, [save.coins, gameState.status]);

  useEffect(() => {
    if (gameState.status !== 'PLAYING') return;
    setLevelBump(true);
    const id = window.setTimeout(() => setLevelBump(false), 260);
    return () => window.clearTimeout(id);
  }, [hud.playerLevel, gameState.status]);

  // Simulation world ref
  const simRef = useRef<SimWorld>({
    player: createInitialPlayer(save),
    enemies: [],
    defeatPops: [],
    props: generateArenaProps(getConfig('arenaSize')),
    pickups: [],
    projectiles: [],
    particles: [],
    rings: [],
    telegraphs: [],
    scorchMarks: [],
    floatingTexts: [],
    lightningArcs: [],
    laserBeams: [],
    camX: getConfig('arenaSize') / 2 - 640,
    camY: getConfig('arenaSize') / 2 - 360,
    camVx: 0,
    camVy: 0,
    camLookX: 0,
    camLookY: 0,
    shakeIntensity: 0,
    hitStopTimer: 0,
    bossCritHitStopCooldown: 0,
    bossFinaleX: getConfig('arenaSize') / 2,
    bossFinaleY: getConfig('arenaSize') / 2,
    bossFinalePopTimer: 0,
    timeSec: 0,
    wave: startLevel,
    spawnQueue: [],
    spawnTimer: 0,
    waveClearDelay: 0,
    waveBanner: null,
    waveBannerTimer: 0,
    launchReadyTimer: 0,
    victorySlowMoTimer: 0,
    deathDelayTimer: 0,
    runCoins: 0,
    kills: 0,
    score: startScore,
    reviveUsed: false,
    rerollUsed: false,
    bladeHitCooldowns: new Map(),
    nextId: 1,
    bossStartingDraftPending: false,
  });

  // Extra keyboard tracking (E for Special, P for Pause, Space edge)
  const specialKeyRef = useRef(false);
  const lastSpecialTriggerRef = useRef(false);
  const lastHudSyncRef = useRef(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyE' || e.code === 'Space') {
        specialKeyRef.current = true;
      }
      if (e.code === 'KeyP') {
        if (gameStateRef.current.status === 'PLAYING') {
          if (isHowToPlayOpen) {
            setIsHowToPlayOpen(false);
          } else {
            setIsGameMenuOpen((prev) => !prev);
          }
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyE' || e.code === 'Space') {
        specialKeyRef.current = false;
      }
    };
    const onBlur = () => {
      specialKeyRef.current = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [isHowToPlayOpen]);

  // Cached Hand-Painted Abandoned City District initialization (rebuilds once asphalt texture loads)
  useEffect(() => {
    const asphaltImg = assets['bg_city_asphalt_tile'];
    if (
      !districtCacheRef.current ||
      (assetsReady && !districtCacheRef.current.hasAsphaltTexture && asphaltImg)
    ) {
      districtCacheRef.current = createAbandonedCityDistrict(
        getConfig('arenaSize'),
        asphaltImg,
      );
    }
  }, [assetsReady, assets]);

  useEffect(() => {
    const canvas = worldCanvasRef.current;
    if (!assetsReady || !canvas) return;
    try {
      world3DRef.current = new City3D(canvas, getConfig('arenaSize'));
    } catch (error) {
      console.warn('3D graphics unavailable. Using the compatibility renderer.', error);
    }
    return () => {
      world3DRef.current?.dispose();
      world3DRef.current = null;
    };
  }, [assetsReady]);

  // Responsive Viewport ResizeObserver (fills 100% portrait & landscape cleanly)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const updateSize = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const minDim = Math.max(1, Math.min(rect.width, rect.height));
      const zoom = clamp(minDim / 560, 0.62, 1.05);
      viewSizeRef.current = {
        w: Math.max(360, Math.round(rect.width / zoom)),
        h: Math.max(360, Math.round(rect.height / zoom)),
      };
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(stage);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [assetsReady]);

  // Keep levelStartScoreRef synced on level changes
  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
    }
  }, [gameState.level]);

  // Mark victory & play stingers
  useEffect(() => {
    if (gameState.status === 'VICTORY') {
      runWonRef.current = true;
      gameAudio.playVictoryFanfare();
    } else if (gameState.status === 'GAME_OVER') {
      gameAudio.playDefeatMotif();
    }
  }, [gameState.status]);

  // Back key handshake
  useEffect(() => {
    const canHandleBackKey = gameState.status !== 'START';
    (window as CustomWindow).canHandleBackKey = canHandleBackKey;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'PLAYGROUND_CAN_HANDLE_BACK_KEY',
          value: canHandleBackKey,
        },
        '*',
      );
    }
  }, [gameState.status]);

  const inputRef = useInput(canvasRef, true, {
    width: viewSizeRef.current.w,
    height: viewSizeRef.current.h,
  });

  const vibrate = useCallback((ms: number) => {
    if (!saveRef.current.hapticsEnabled) return;
    try {
      navigator.vibrate?.(ms);
    } catch {
      // ignore
    }
  }, []);

  const rollUpgradeDraft = useCallback((player: PlayerSim): UpgradeCardDef[] => {
    const eligible = UPGRADE_CARDS.filter(
      (c) => (player.upgrades[c.id] ?? 0) < c.maxStacks,
    );
    const pool = eligible.length >= 3 ? eligible : UPGRADE_CARDS;
    return shuffle(pool).slice(0, 3);
  }, []);

  // --- Centralized Run Reset & Start ---
  const startRun = useCallback(
    (level: number, score: number, modeOverride?: GameMode) => {
      const activeMode = modeOverride ?? gameModeRef.current;
      if (modeOverride) {
        setGameMode(modeOverride);
        gameModeRef.current = modeOverride;
      }
      const effectiveWave =
        activeMode === 'boss'
          ? getConfig('campaignTotalWaves')
          : activeMode === 'campaign'
            ? clamp(level, 1, getConfig('campaignTotalWaves'))
            : Math.max(1, level);

      const arena = getConfig('arenaSize');
      const player = createInitialPlayer(saveRef.current);
      const vw = viewSizeRef.current.w;
      const vh = viewSizeRef.current.h;

      const queue = buildWaveSpawnQueue(effectiveWave, activeMode);

      simRef.current = {
        player,
        enemies: [],
        defeatPops: [],
        props: generateArenaProps(arena),
        pickups: [],
        projectiles: [],
        particles: [],
        rings: [],
        telegraphs: [],
        scorchMarks: [],
        floatingTexts: [],
        lightningArcs: [],
        laserBeams: [],
        camX: clamp(player.x - vw / 2, 0, Math.max(0, arena - vw)),
        camY: clamp(player.y - vh / 2, 0, Math.max(0, arena - vh)),
        camVx: 0,
        camVy: 0,
        camLookX: 0,
        camLookY: 0,
        shakeIntensity: 0,
        hitStopTimer: 0,
        bossCritHitStopCooldown: 0,
        bossFinaleX: player.x,
        bossFinaleY: player.y,
        bossFinalePopTimer: 0,
        timeSec: 0,
        wave: effectiveWave,
        spawnQueue: queue,
        spawnTimer: 0.25,
        waveClearDelay: 0,
        waveBanner:
          activeMode === 'boss'
            ? 'BOSS CHALLENGE: GIANT RAT KING!'
            : `WAVE ${effectiveWave}`,
        waveBannerTimer: 2.2,
        launchReadyTimer: getConfig('launchReadySeconds'),
        victorySlowMoTimer: 0,
        deathDelayTimer: 0,
        runCoins: 0,
        kills: 0,
        score,
        reviveUsed: false,
        rerollUsed: false,
        bladeHitCooldowns: new Map(),
        nextId: 1,
        bossStartingDraftPending: activeMode === 'boss',
      };

      levelStartScoreRef.current = score;
      prevLevelRef.current = effectiveWave;
      runWonRef.current = false;

      setIsGameMenuOpen(false);
      setIsHowToPlayOpen(false);
      setActiveHubModal(null);
      setUpgradeChoices(null);
      setIsRevivePromptOpen(false);
      readyCountdownRef.current = 'READY!';
      setReadyCountdown('READY!');

      setHud({
        hp: player.hp,
        maxHp: player.maxHp,
        shieldHp: 0,
        maxShieldHp: 0,
        xp: 0,
        xpToNext: player.xpToNext,
        playerLevel: 1,
        wave: effectiveWave,
        totalWaves:
          activeMode === 'endless' ? 999 : getConfig('campaignTotalWaves'),
        enemiesRemaining: queue.length,
        specialCharge: player.specialCharge,
        runCoins: 0,
        kills: 0,
        bossHp: 0,
        bossMaxHp: 0,
        bossActive: false,
        waveBanner: simRef.current.waveBanner,
        reviveAvailable: true,
        rerollAvailable: true,
        coinBoostUsed: false,
      });

      setGameState((prev) => ({
        ...prev,
        status: 'PLAYING',
        level: effectiveWave,
        score,
      }));

      gameAudio.playConfirmSelect();
      if (sdk) {
        sdk.startGame();
      }
    },
    [sdk],
  );

  const initGame = useCallback(() => {
    if (
      persistenceEnabled &&
      !runWonRef.current &&
      gameModeRef.current === 'campaign'
    ) {
      startRun(gameStateRef.current.level, levelStartScoreRef.current);
    } else {
      startRun(1, 0);
    }
  }, [startRun, persistenceEnabled]);

  const resetGame = useCallback(() => {
    startRun(1, 0);
  }, [startRun]);

  // --- PLAYGROUND SDK SCORE & LIFECYCLE REPORTING ---
  usePlaygroundGameLifecycle(gameState, sdk);

  // Auto-start when ?autoplay is in URL
  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      assetsReady &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      initGame();
    }
  }, [initGame, assetsReady]);

  // --- Upgrade Pick & Reroll Handlers ---
  const handlePickUpgrade = useCallback((id: UpgradeId) => {
    const sim = simRef.current;
    const p = sim.player;
    p.upgrades[id] = (p.upgrades[id] ?? 0) + 1;

    if (id === 'max_hp') {
      p.maxHp += 30;
      p.hp = Math.min(p.maxHp, p.hp + 35);
      sim.floatingTexts.push({
        x: p.x,
        y: p.y - 36,
        vy: -55,
        text: '+35 HP',
        color: THEME.colors.healEmerald,
        scale: 1.15,
        ttl: 0.9,
        maxTtl: 0.9,
      });
    } else if (id === 'energy_shield') {
      p.maxShieldHp = (p.upgrades.energy_shield ?? 1) * 35;
      p.shieldHp = p.maxShieldHp;
      p.shieldRegenTimer = 0;
    }

    // Celebratory level-up light pillar, bounce, double rings & golden-cyan sparkles
    p.levelUpPillarTimer = 1.1;
    p.celebrateTimer = 0.72;
    sim.rings.push({
      x: p.x,
      y: p.y,
      radius: 18,
      maxRadius: 168,
      color: '#22E5F6',
      lineWidth: 7,
      ttl: 0.45,
      maxTtl: 0.45,
    });
    sim.rings.push({
      x: p.x,
      y: p.y,
      radius: 12,
      maxRadius: 112,
      color: '#FACC15',
      lineWidth: 5,
      ttl: 0.34,
      maxTtl: 0.34,
    });
    for (let i = 0; i < 14; i++) {
      const ang = (Math.PI * 2 * i) / 14 + Math.random() * 0.2;
      const spd = 65 + Math.random() * 120;
      sim.particles.push({
        x: p.x + Math.cos(ang) * 14,
        y: p.y - 6 + Math.sin(ang) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 70,
        size: i % 2 === 0 ? 11 : 4.5,
        color: i % 2 === 0 ? '#FDE047' : '#22E5F6',
        alpha: 1,
        ttl: 0.55 + Math.random() * 0.25,
        maxTtl: 0.8,
        shape: i % 2 === 0 ? 'star' : 'ember',
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 12,
      });
    }

    gameAudio.playPowerupChime();
    setUpgradeChoices(null);
  }, []);

  const handleRerollUpgrades = useCallback(() => {
    const sim = simRef.current;
    if (sim.rerollUsed) return;
    sim.rerollUsed = true;
    gameAudio.playCrispClick();
    setUpgradeChoices(rollUpgradeDraft(sim.player));
  }, [rollUpgradeDraft]);

  // --- Tactical Revive Handlers ---
  const handleAcceptRevive = useCallback(() => {
    const sim = simRef.current;
    const p = sim.player;
    sim.reviveUsed = true;
    p.dead = false;
    p.hp = Math.round(p.maxHp * 0.7);
    p.invulnTimer = 2.0;
    p.anim = {currentAction: 'IDLE', currentFrame: 0, timer: 0};

    // Clear enemy projectiles & push enemies back safely
    sim.projectiles = sim.projectiles.filter((pr) => pr.fromPlayer);
    for (const e of sim.enemies) {
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      if (dist < 320) {
        e.knockVx += (dx / dist) * 520;
        e.knockVy += (dy / dist) * 520;
      }
    }
    sim.rings.push({
      x: p.x,
      y: p.y,
      radius: 24,
      maxRadius: 320,
      color: '#2EE58B',
      lineWidth: 10,
      ttl: 0.55,
      maxTtl: 0.55,
    });
    sim.shakeIntensity = 12;
    gameAudio.playPowerupChime();
    setIsRevivePromptOpen(false);
  }, []);

  const handleDeclineRevive = useCallback(() => {
    setIsRevivePromptOpen(false);
    setGameState((prev) => ({
      ...prev,
      status: 'GAME_OVER',
      score: simRef.current.score,
    }));
  }, []);

  // --- Simulation Helpers ---
  const addScorchMark = (
    sim: SimWorld,
    x: number,
    y: number,
    radius: number,
    kind: 'blast' | 'cracks' = 'blast',
  ) => {
    sim.scorchMarks.push({
      x,
      y,
      radius,
      ttl: 18,
      maxTtl: 18,
      hotTtl: 3.8,
      maxHotTtl: 3.8,
      rotation: Math.random() * Math.PI * 2,
      kind,
    });
    if (sim.scorchMarks.length > 22) {
      sim.scorchMarks.shift();
    }
  };

  const spawnExplosion = (
    sim: SimWorld,
    x: number,
    y: number,
    radius: number,
    damage: number,
    ringColor = '#FF6B2B',
    visualOnly = false,
  ) => {
    // Persistent pulsing hot scorch decal that cools smoothly
    addScorchMark(
      sim,
      x,
      y,
      Math.min(104, radius * 0.48),
      ringColor === '#22E5F6' ? 'cracks' : 'blast',
    );

    // Stage 1: Bright hot additive core flash frame
    sim.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: Math.min(110, radius * 0.62),
      color: ringColor,
      alpha: 1,
      ttl: 0.16,
      maxTtl: 0.16,
      shape: 'flash',
      rotation: 0,
      rotSpeed: 0,
    });

    // Stage 2: Double expanding shockwave rings (outer fire/energy + fast inner white-gold)
    sim.rings.push({
      x,
      y,
      radius: 14,
      maxRadius: radius,
      color: ringColor,
      lineWidth: 11,
      ttl: 0.4,
      maxTtl: 0.4,
    });
    sim.rings.push({
      x,
      y,
      radius: 6,
      maxRadius: radius * 0.64,
      color: '#FEF08A',
      lineWidth: 6.5,
      ttl: 0.25,
      maxTtl: 0.25,
    });

    // Stage 3: Layered cel-shaded billowing orange/yellow/gray cartoon smoke puffs with dark comic rims
    const smokePalette: Array<[string, string]> = [
      ['#F97316', 'rgba(254, 240, 138, 0.52)'],
      ['#FACC15', 'rgba(255, 255, 255, 0.55)'],
      ['#64748B', 'rgba(226, 232, 240, 0.34)'],
      ['#EF4444', 'rgba(254, 215, 170, 0.45)'],
    ];
    const puffCount = radius >= 150 ? 12 : 8;
    for (let i = 0; i < puffCount; i++) {
      const ang = (Math.PI * 2 * i) / puffCount + (Math.random() - 0.5) * 0.4;
      const spd = 45 + Math.random() * (radius * 0.82);
      const [col, hi] = smokePalette[i % smokePalette.length];
      const maxTtl = 0.44 + Math.random() * 0.28;
      sim.particles.push({
        x: x + Math.cos(ang) * (8 + Math.random() * 14),
        y: y + Math.sin(ang) * (8 + Math.random() * 14),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 26,
        size: 13 + Math.random() * 11,
        color: col,
        secondaryColor: hi,
        alpha: 1,
        ttl: maxTtl,
        maxTtl,
        shape: 'smoke',
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 3,
      });
    }

    // Stage 4: Rising glowing embers, comic stars & flying debris splinters
    const debrisCount = radius >= 150 ? 14 : 9;
    for (let i = 0; i < debrisCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 95 + Math.random() * 235;
      const roll = i % 3;
      const shape = roll === 0 ? 'ember' : roll === 1 ? 'star' : 'splinter';
      const maxTtl =
        shape === 'ember'
          ? 0.55 + Math.random() * 0.35
          : 0.34 + Math.random() * 0.22;
      sim.particles.push({
        x: x + Math.cos(ang) * 10,
        y: y + Math.sin(ang) * 10,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (shape === 'ember' ? 65 : 40),
        size: shape === 'star' ? 12 + Math.random() * 5 : shape === 'ember' ? 3.8 : 5.5,
        color:
          shape === 'star'
            ? '#FEF08A'
            : shape === 'ember'
              ? '#FDBA74'
              : '#78350F',
        alpha: 1,
        ttl: maxTtl,
        maxTtl,
        shape,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 16,
      });
    }

    sim.shakeIntensity = Math.min(20, sim.shakeIntensity + (radius >= 160 ? 11 : 7));
    if (!visualOnly && radius >= 165) {
      sim.hitStopTimer = Math.max(sim.hitStopTimer, 0.032);
    }
    gameAudio.playChiptuneExplosion();
    vibrate(35);

    if (visualOnly) return;

    // Damage enemies in radius
    for (const enemy of sim.enemies) {
      const dx = enemy.x - x;
      const dy = enemy.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist <= radius + enemy.radius) {
        const kb = enemy.kind === 'armored_roach' || enemy.kind === 'boss_rat_king' ? 120 : 390;
        const dSafe = Math.max(1, dist);
        enemy.knockVx += (dx / dSafe) * kb;
        enemy.knockVy += (dy / dSafe) * kb;
        damageEnemy(sim, enemy, damage, true, enemy.x, enemy.y);
      }
    }

    // Chain-detonate nearby explosive barrels & smash crates
    for (const prop of sim.props) {
      if (prop.destroyed || isIndestructibleProp(prop.kind)) continue;
      const dist = Math.hypot(prop.x - x, prop.y - y);
      if (dist <= radius + prop.radius) {
        if (prop.kind === 'barrel' && prop.fuseTimer <= 0) {
          prop.fuseTimer = 0.22;
        } else if (prop.kind === 'crate') {
          prop.hp = 0;
        }
      }
    }
  };

  const spawnEnemy = (sim: SimWorld, kind: EnemyKind, nearX?: number, nearY?: number) => {
    const arena = getConfig('arenaSize');
    const p = sim.player;
    const wave = sim.wave;
    const speedScale =
      getConfig('enemySpeedScale') * (assistOnRef.current ? 0.85 : 1.0);
    const dmgScale =
      getConfig('enemyDamageScale') * (assistOnRef.current ? 0.85 : 1.0);
    const waveHpMult = 1 + (wave - 1) * 0.16;

    // Spawn safely outside player buffer radius & clear of solid props
    let sx = nearX ?? p.x;
    let sy = nearY ?? p.y;
    if (nearX === undefined || nearY === undefined) {
      for (let attempt = 0; attempt < 8; attempt++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 490 + Math.random() * 240;
        const cx = clamp(p.x + Math.cos(ang) * dist, 115, arena - 115);
        const cy = clamp(p.y + Math.sin(ang) * dist, 115, arena - 115);
        const clearOfProps = !sim.props.some(
          (pr) => !pr.destroyed && Math.hypot(cx - pr.x, cy - pr.y) < pr.radius + 45,
        );
        sx = cx;
        sy = cy;
        if (Math.hypot(sx - p.x, sy - p.y) >= 340 && clearOfProps) break;
      }
      if (Math.hypot(sx - p.x, sy - p.y) < 340) {
        sx = p.x < arena / 2 ? arena - 150 : 150;
      }
    }

    const isElite =
      kind !== 'boss_rat_king' && wave >= 4 && Math.random() < 0.11;
    const eliteHp = isElite ? 2.1 : 1.0;

    let hp = 48 * waveHpMult * eliteHp;
    let speed = 122 * speedScale;
    let damage = 14 * dmgScale;
    let radius = 21;

    if (kind === 'fast_rat') {
      hp = 34 * waveHpMult * eliteHp;
      speed = 195 * speedScale;
      damage = 12 * dmgScale;
      radius = 18;
    } else if (kind === 'giant_spider') {
      hp = 78 * waveHpMult * eliteHp;
      speed = 112 * speedScale;
      damage = 16 * dmgScale;
      radius = 26;
    } else if (kind === 'armored_roach') {
      hp = 155 * waveHpMult * eliteHp;
      speed = 86 * speedScale;
      damage = 20 * dmgScale;
      radius = 27;
    } else if (kind === 'attack_bot') {
      hp = 115 * waveHpMult * eliteHp;
      speed = 104 * speedScale;
      damage = 16 * dmgScale;
      radius = 25;
    } else if (kind === 'boss_rat_king') {
      const endlessScale =
        gameModeRef.current === 'endless' ? 1 + (wave - 5) * 0.12 : 1;
      hp = getConfig('bossBaseHp') * endlessScale * (assistOnRef.current ? 0.82 : 1);
      speed = 126 * speedScale;
      damage = 26 * dmgScale;
      radius = 58;
    }

    const enemy: EnemySim = {
      id: `en_${sim.nextId++}`,
      kind,
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      knockVx: 0,
      knockVy: 0,
      radius: isElite ? Math.round(radius * 1.15) : radius,
      hp: Math.round(hp),
      maxHp: Math.round(hp),
      speed,
      damage: Math.round(damage),
      facingRight: p.x >= sx,
      hitFlashTimer: 0,
      hitWobbleTimer: 0,
      chillTimer: 0,
      frostSparkleTimer: 0,
      stompDustTimer: Math.random() * 0.5,
      aiTimer: 1.4 + Math.random() * 1.4,
      attackCooldown: 1.6 + Math.random() * 1.2,
      wobblePhase: Math.random() * Math.PI * 2,
      legCycle: Math.random() * Math.PI * 2,
      isElite,
      state: 'chase',
      stateTimer: 0,
      anim:
        kind === 'attack_bot'
          ? {currentAction: 'WALK', currentFrame: 0, timer: 0}
          : undefined,
      shootAnimTimer: 0,
    };

    sim.enemies.push(enemy);
  };

  const spawnImpactBurst = (
    sim: SimWorld,
    hx: number,
    hy: number,
    color: string,
    isCrit: boolean,
  ) => {
    // Crisp orange-gold hit impact starburst matching reference sheet combat VFX
    sim.particles.push({
      x: hx,
      y: hy,
      vx: 0,
      vy: 0,
      size: isCrit ? 17 : 12,
      color: isCrit ? '#FFF3B0' : '#FFD275',
      secondaryColor: '#FF6B1A',
      alpha: 1,
      ttl: isCrit ? 0.2 : 0.14,
      maxTtl: isCrit ? 0.2 : 0.14,
      shape: 'star',
      rotation: Math.random() * Math.PI,
      rotSpeed: (Math.random() < 0.5 ? -1 : 1) * 4.5,
    });

    // Expanding warm golden-orange impact ring
    sim.rings.push({
      x: hx,
      y: hy,
      radius: 4,
      maxRadius: isCrit ? 36 : 24,
      color: isCrit ? '#FFD275' : '#FF8C1A',
      lineWidth: isCrit ? 4.8 : 3.2,
      ttl: 0.17,
      maxTtl: 0.17,
    });

    // Soft creamy-warm cartoon smoke puffs
    for (let d = 0; d < (isCrit ? 3 : 2); d++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 34 + Math.random() * 62;
      sim.particles.push({
        x: hx + Math.cos(ang) * 4,
        y: hy + Math.sin(ang) * 4,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 16,
        size: isCrit ? 7.2 : 5.4,
        color: d === 0 ? '#EAE3D6' : '#CBD5E1',
        secondaryColor: 'rgba(255, 252, 244, 0.7)',
        alpha: 0.8,
        ttl: 0.24 + Math.random() * 0.08,
        maxTtl: 0.32,
        shape: 'smoke',
        rotation: 0,
        rotSpeed: 0,
      });
    }

    // Angled fiery golden-orange spark streaks
    const count = isCrit ? 7 : 4;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 135 + Math.random() * (isCrit ? 225 : 150);
      sim.particles.push({
        x: hx,
        y: hy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: isCrit ? 5.6 : 4.2,
        color: i === 0 ? '#FFFBEB' : i % 2 === 1 ? '#FFD275' : color || '#FF8C1A',
        alpha: 1,
        ttl: 0.14 + Math.random() * 0.08,
        maxTtl: 0.22,
        shape: 'spark',
        rotation: 0,
        rotSpeed: 0,
      });
    }
  };

  const damageEnemy = (
    sim: SimWorld,
    enemy: EnemySim,
    amount: number,
    isCrit: boolean,
    hitX?: number,
    hitY?: number,
  ) => {
    if (enemy.hp <= 0) return;
    const dmg = Math.max(1, Math.round(amount));
    enemy.hp -= dmg;
    enemy.hitFlashTimer = 0.11;
    enemy.hitWobbleTimer = 0.22;

    if (hitX !== undefined && hitY !== undefined) {
      spawnImpactBurst(sim, hitX, hitY, isCrit ? '#FFD275' : '#FF8C1A', isCrit);
    }

    // Subtle micro hit-stop on heavy Boss crits (rate-limited for silky 60 FPS)
    if (
      isCrit &&
      enemy.kind === 'boss_rat_king' &&
      sim.bossCritHitStopCooldown <= 0
    ) {
      sim.hitStopTimer = Math.max(sim.hitStopTimer, 0.028);
      sim.bossCritHitStopCooldown = 0.45;
    }

    // Springy elastic floating damage numbers with slight arc drift & golden crit starburst
    sim.floatingTexts.push({
      x: enemy.x + (Math.random() - 0.5) * 18,
      y: enemy.y - enemy.radius - 6,
      vx: (Math.random() - 0.5) * (isCrit ? 78 : 48),
      vy: isCrit ? -125 : -92,
      gravity: 210,
      text: isCrit ? `${dmg}!` : `${dmg}`,
      color: isCrit ? '#FEF08A' : '#FFFFFF',
      scale: isCrit ? 1.24 : 0.96,
      isCrit,
      ttl: isCrit ? 0.78 : 0.64,
      maxTtl: isCrit ? 0.78 : 0.64,
    });
    if (sim.floatingTexts.length > 45) {
      sim.floatingTexts.shift();
    }

    if (enemy.hp <= 0) {
      handleEnemyKilled(sim, enemy);
    }
  };

  const handleEnemyKilled = (sim: SimWorld, enemy: EnemySim) => {
    const isBoss = enemy.kind === 'boss_rat_king';
    sim.kills += 1;
    const pts = isBoss ? 1500 : enemy.isElite ? 120 : 35 + sim.wave * 5;
    sim.score += pts;

    // Charge Tactical Blast
    sim.player.specialCharge = Math.min(
      100,
      sim.player.specialCharge +
        (isBoss ? 50 : getConfig('specialChargePerKill')),
    );

    // Playful cartoon shrink-pop defeat actor instead of instant vanishing!
    sim.defeatPops.push({
      kind: enemy.kind,
      x: enemy.x,
      y: enemy.y,
      radius: enemy.radius,
      facingRight: enemy.facingRight,
      isElite: enemy.isElite,
      ttl: isBoss ? 0.45 : 0.24,
      maxTtl: isBoss ? 0.45 : 0.24,
    });
    if (sim.defeatPops.length > 24) {
      sim.defeatPops.shift();
    }

    // Cartoon pop burst: cel-shaded smoke puff + flying sparkles & stars
    const burstCount = isBoss ? 28 : 10;
    for (let i = 0; i < burstCount; i++) {
      const a = (Math.PI * 2 * i) / burstCount + Math.random() * 0.3;
      const spd = 65 + Math.random() * (isBoss ? 250 : 145);
      const roll = i % 3;
      const shape = roll === 0 ? 'star' : roll === 1 ? 'smoke' : 'spark';
      const maxTtl = 0.35 + Math.random() * 0.28;
      sim.particles.push({
        x: enemy.x + Math.cos(a) * 6,
        y: enemy.y + Math.sin(a) * 6,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (shape === 'smoke' ? 18 : 0),
        size: isBoss ? 15 : shape === 'smoke' ? 11 : shape === 'star' ? 9 : 4.5,
        color:
          shape === 'star'
            ? '#FEF08A'
            : shape === 'smoke'
              ? enemy.isElite
                ? '#FDE047'
                : '#E2E8F0'
              : '#A855F7',
        secondaryColor: 'rgba(255,255,255,0.45)',
        alpha: 1,
        ttl: maxTtl,
        maxTtl,
        shape,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 12,
      });
    }

    // Drop XP crystals & gold coins with lively spawn bounce
    const xpVal = isBoss ? 120 : enemy.isElite ? 35 : 14 + Math.floor(sim.wave * 1.5);
    sim.pickups.push({
      id: `pk_${sim.nextId++}`,
      kind: 'xp',
      x: enemy.x - 10,
      y: enemy.y,
      vx: (Math.random() - 0.5) * 90,
      vy: (Math.random() - 0.5) * 90,
      value: xpVal,
      magnetized: false,
      bobPhase: Math.random() * 6,
      spawnZ: 6,
      spawnVz: 145 + Math.random() * 45,
      spawnBounces: 0,
      ttl: 30,
    });

    const coinDrops = isBoss ? 12 : enemy.isElite ? 3 : Math.random() < 0.55 ? 1 : 0;
    for (let i = 0; i < coinDrops; i++) {
      sim.pickups.push({
        id: `pk_${sim.nextId++}`,
        kind: 'coin',
        x: enemy.x + (Math.random() - 0.5) * 28,
        y: enemy.y + (Math.random() - 0.5) * 28,
        vx: (Math.random() - 0.5) * 145,
        vy: (Math.random() - 0.5) * 145,
        value: isBoss ? 12 : 5,
        magnetized: false,
        bobPhase: Math.random() * 6,
        spawnZ: 8,
        spawnVz: 175 + Math.random() * 65,
        spawnBounces: 0,
        ttl: 30,
      });
    }

    if (enemy.isElite && Math.random() < 0.5) {
      sim.pickups.push({
        id: `pk_${sim.nextId++}`,
        kind: 'medkit',
        x: enemy.x + 12,
        y: enemy.y - 8,
        vx: 0,
        vy: 0,
        value: 35,
        magnetized: false,
        bobPhase: 0,
        ttl: 30,
      });
    }

    // Track mission progress cleanly
    updateSave((prev) => ({
      ...prev,
      bestScore: Math.max(prev.bestScore, sim.score),
      missions: {
        ...prev.missions,
        kills: prev.missions.kills + 1,
        bossesDefeated: prev.missions.bossesDefeated + (isBoss ? 1 : 0),
      },
    }));

    if (isBoss) {
      sim.hitStopTimer = 0.042;
      sim.shakeIntensity = 22;
      spawnExplosion(sim, enemy.x, enemy.y, 260, 0, '#FACC15', true);
      vibrate(80);

      // Celebratory confetti & golden star burst!
      const confettiColors = ['#FACC15', '#22E5F6', '#FF6B2B', '#2EE58B', '#F43F9E'];
      for (let c = 0; c < 34; c++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 280;
        sim.particles.push({
          x: enemy.x,
          y: enemy.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 95,
          size: 7 + Math.random() * 4,
          color: confettiColors[c % confettiColors.length],
          alpha: 1,
          ttl: 1.35 + Math.random() * 0.55,
          maxTtl: 1.9,
          shape: c % 4 === 0 ? 'star' : 'confetti',
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 14,
        });
      }

      if (
        gameModeRef.current === 'campaign' ||
        gameModeRef.current === 'boss'
      ) {
        // Trigger dramatic slow-motion chain-explosion firework finale before VICTORY!
        sim.victorySlowMoTimer = 1.55;
        sim.bossFinaleX = enemy.x;
        sim.bossFinaleY = enemy.y;
        sim.bossFinalePopTimer = 0.16;
        sim.player.celebrateTimer = 1.55;
        sim.enemies = sim.enemies.filter((e) => e.id === enemy.id);
        sim.projectiles = sim.projectiles.filter((pr) => pr.fromPlayer);
        sim.telegraphs = [];
      }
    } else {
      gameAudio.playMeleePunch();
    }
  };

  const executeTacticalBlast = (sim: SimWorld) => {
    const p = sim.player;
    p.invulnTimer = Math.max(p.invulnTimer, 0.7);
    p.blastFlashTimer = 0.45;

    // Clear enemy projectiles in 350px radius
    sim.projectiles = sim.projectiles.filter(
      (pr) => pr.fromPlayer || Math.hypot(pr.x - p.x, pr.y - p.y) > 350,
    );

    const blastDmg = 95 + p.playerLevel * 18;
    spawnExplosion(sim, p.x, p.y, 295, blastDmg, '#22E5F6');

    // Sweeping 3rd outer energy wave ring
    sim.rings.push({
      x: p.x,
      y: p.y,
      radius: 26,
      maxRadius: 345,
      color: '#A5F3FC',
      lineWidth: 6,
      ttl: 0.5,
      maxTtl: 0.5,
    });

    // Animated radial lightning-arc tendrils shooting out from the cat
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3 + (Math.random() - 0.5) * 0.25;
      const len = 170 + Math.random() * 95;
      sim.lightningArcs.push({
        points: [
          {x: p.x, y: p.y - 6},
          {x: p.x + Math.cos(ang) * len, y: p.y - 6 + Math.sin(ang) * len},
        ],
        color: '#22E5F6',
        ttl: 0.24,
        maxTtl: 0.24,
        seed: sim.nextId++,
      });
    }

    // Radial knockback cartoon dust wave
    for (let i = 0; i < 14; i++) {
      const ang = (i * Math.PI * 2) / 14;
      const spd = 210 + Math.random() * 90;
      sim.particles.push({
        x: p.x + Math.cos(ang) * 28,
        y: p.y + 8 + Math.sin(ang) * 28,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 11 + Math.random() * 5,
        color: '#CBD5E1',
        alpha: 0.85,
        ttl: 0.42,
        maxTtl: 0.42,
        shape: 'dust',
        rotation: 0,
        rotSpeed: 0,
      });
    }

    sim.floatingTexts.push({
      x: p.x,
      y: p.y - 48,
      vy: -62,
      text: 'TACTICAL BLAST!',
      color: '#22E5F6',
      scale: 1.32,
      ttl: 0.95,
      maxTtl: 0.95,
    });
  };

  const triggerTacticalBlast = (sim: SimWorld) => {
    const p = sim.player;
    if (p.specialCharge < 100 || p.dead || p.blastChargeTimer > 0) return;
    p.specialCharge = 0;
    p.invulnTimer = Math.max(p.invulnTimer, 0.85);
    // Dramatic brief charge-ring contraction before detonation!
    p.blastChargeTimer = 0.13;
    sim.rings.push({
      x: p.x,
      y: p.y - 4,
      radius: 95,
      maxRadius: 95,
      color: '#22E5F6',
      lineWidth: 8,
      ttl: 0.13,
      maxTtl: 0.13,
      contract: true,
    });
    gameAudio.playPowerupChime();
  };

  const hurtPlayer = (sim: SimWorld, rawDamage: number) => {
    const p = sim.player;
    if (p.dead || p.invulnTimer > 0 || sim.victorySlowMoTimer > 0) return;
    let remaining = Math.max(1, Math.round(rawDamage));

    // Energy Shield absorbs first (with ripple wave & dramatic shatter burst on break!)
    if (p.shieldHp > 0) {
      const absorbed = Math.min(p.shieldHp, remaining);
      p.shieldHp -= absorbed;
      remaining -= absorbed;
      p.shieldRegenTimer = 4.2;
      p.shieldRippleTimer = 0.32;
      gameAudio.playShieldBlock();

      sim.rings.push({
        x: p.x,
        y: p.y - 4,
        radius: 36,
        maxRadius: p.shieldHp <= 0 ? 115 : 68,
        color: '#38BDF8',
        lineWidth: p.shieldHp <= 0 ? 8 : 5,
        ttl: p.shieldHp <= 0 ? 0.32 : 0.22,
        maxTtl: p.shieldHp <= 0 ? 0.32 : 0.22,
      });

      // Shield shatter burst if broken!
      if (p.shieldHp <= 0) {
        for (let i = 0; i < 12; i++) {
          const ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.25;
          const spd = 135 + Math.random() * 145;
          sim.particles.push({
            x: p.x + Math.cos(ang) * 32,
            y: p.y - 4 + Math.sin(ang) * 32,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            size: i % 2 === 0 ? 9 : 5,
            color: i % 2 === 0 ? '#7DD3FC' : '#FFFFFF',
            alpha: 1,
            ttl: 0.38,
            maxTtl: 0.38,
            shape: i % 2 === 0 ? 'star' : 'spark',
            rotation: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 14,
          });
        }
        sim.floatingTexts.push({
          x: p.x,
          y: p.y - 44,
          vy: -65,
          text: 'SHIELD SHATTERED!',
          color: '#7DD3FC',
          scale: 1.05,
          ttl: 0.85,
          maxTtl: 0.85,
        });
      } else {
        sim.floatingTexts.push({
          x: p.x,
          y: p.y - 36,
          vy: -55,
          text: `BLOCKED -${absorbed}`,
          color: '#38BDF8',
          scale: 1.0,
          ttl: 0.7,
          maxTtl: 0.7,
        });
      }
      if (remaining <= 0) {
        p.invulnTimer = 0.35;
        return;
      }
    }

    p.hp = Math.max(0, p.hp - remaining);
    p.invulnTimer = getConfig('invulnDuration');
    p.hurtAnimTimer = 0.35;
    p.shieldRegenTimer = 4.2;
    sim.shakeIntensity = Math.min(16, sim.shakeIntensity + 8);
    gameAudio.playGeneralDamage();
    vibrate(45);

    sim.floatingTexts.push({
      x: p.x,
      y: p.y - 38,
      vy: -60,
      text: `-${remaining}`,
      color: '#EF3340',
      scale: 1.15,
      ttl: 0.8,
      maxTtl: 0.8,
    });

    if (p.hp <= 0) {
      p.dead = true;
      p.anim = {currentAction: 'DEATH', currentFrame: 0, timer: 0};
      sim.deathDelayTimer = 0.85;
    }
  };

  // --- Main Fixed-Step Update ---
  const update = (dt: number) => {
    const sim = simRef.current;

    // Live animated idle hero on Home Screen!
    if (gameStateRef.current.status === 'START') {
      sim.timeSec += dt;
      const arena = getConfig('arenaSize');
      const vw = viewSizeRef.current.w;
      const vh = viewSizeRef.current.h;
      sim.camX = clamp(sim.player.x - vw / 2, 0, Math.max(0, arena - vw));
      sim.camY = clamp(sim.player.y - vh / 2, 0, Math.max(0, arena - vh));
      if (playerRendererRef.current) {
        sim.player.anim = playerRendererRef.current.getNextState(
          sim.player.anim,
          dt,
        );
      }
      return;
    }

    // Pause simulation cleanly while any modal overlay is active
    if (
      gameStateRef.current.status !== 'PLAYING' ||
      isGameMenuOpen ||
      isHowToPlayOpen ||
      upgradeChoices !== null ||
      isRevivePromptOpen
    ) {
      return;
    }

    // Micro tactical hit-stop freeze-frame (25-42ms on big blasts, boss crits, boss defeat)
    if (sim.bossCritHitStopCooldown > 0) {
      sim.bossCritHitStopCooldown = Math.max(0, sim.bossCritHitStopCooldown - dt);
    }
    if (sim.hitStopTimer > 0) {
      sim.hitStopTimer = Math.max(0, sim.hitStopTimer - dt);
      return;
    }

    // Handle dramatic slow-motion chain-explosion firework finale on Boss Defeat
    let simDt = dt;
    if (sim.victorySlowMoTimer > 0) {
      sim.victorySlowMoTimer -= dt;
      sim.bossFinalePopTimer -= dt;
      if (sim.bossFinalePopTimer <= 0 && sim.victorySlowMoTimer > 0.2) {
        sim.bossFinalePopTimer = 0.22;
        const ox = (Math.random() - 0.5) * 145;
        const oy = (Math.random() - 0.5) * 125;
        const popColors = ['#FACC15', '#FF6B2B', '#22E5F6', '#F43F9E'];
        const col = popColors[Math.floor(Math.random() * popColors.length)];
        spawnExplosion(
          sim,
          sim.bossFinaleX + ox,
          sim.bossFinaleY + oy,
          125,
          0,
          col,
          true,
        );
        // Extra celebratory confetti & golden star firework bursts
        for (let c = 0; c < 10; c++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 90 + Math.random() * 190;
          sim.particles.push({
            x: sim.bossFinaleX + ox,
            y: sim.bossFinaleY + oy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 80,
            size: 7 + Math.random() * 3,
            color: popColors[c % popColors.length],
            alpha: 1,
            ttl: 1.0,
            maxTtl: 1.0,
            shape: c % 3 === 0 ? 'star' : 'confetti',
            rotation: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 14,
          });
        }
      }
      simDt = dt * 0.24;
      if (sim.victorySlowMoTimer <= 0) {
        setGameState((prev) => ({
          ...prev,
          status: 'VICTORY',
          score: sim.score,
        }));
        return;
      }
    }

    sim.timeSec += simDt;

    // Input reading (keyboard EVERY frame + analog touch stick)
    const input = inputRef.current;
    const t = touchRef.current;
    const kbX = (input.actions.right ? 1 : 0) - (input.actions.left ? 1 : 0);
    const kbY = (input.actions.down ? 1 : 0) - (input.actions.up ? 1 : 0);
    const kbLen = Math.hypot(kbX, kbY);

    let moveX = kbLen > 0 ? kbX / kbLen : 0;
    let moveY = kbLen > 0 ? kbY / kbLen : 0;

    if (t.stickActive) {
      const shaped = shapeStick(
        t.stickX,
        t.stickY,
        getConfig('touchDeadZone'),
        getConfig('touchSteerExpo'),
      );
      moveX = shaped.x;
      moveY = shaped.y;
    }

    // Post-start launch ready beat (freezes enemies & hazard damage for 1.5s, releases early after 0.5s on move!)
    if (sim.launchReadyTimer > 0) {
      const elapsed = getConfig('launchReadySeconds') - sim.launchReadyTimer;
      const movedEarly = elapsed >= 0.5 && Math.hypot(moveX, moveY) > 0.25;
      sim.launchReadyTimer = movedEarly ? 0 : Math.max(0, sim.launchReadyTimer - dt);

      const label =
        sim.launchReadyTimer <= 0
          ? null
          : sim.launchReadyTimer < 0.45
            ? 'GO!'
            : `WAVE ${sim.wave} · READY!`;
      if (label !== readyCountdownRef.current) {
        readyCountdownRef.current = label;
        setReadyCountdown(label);
      }

      if (playerRendererRef.current) {
        sim.player.anim = playerRendererRef.current.getNextState(
          sim.player.anim,
          dt,
        );
      }
      if (sim.launchReadyTimer > 0) return;

      // Boss Challenge immediate starting upgrade draft once ready beat finishes!
      if (sim.bossStartingDraftPending) {
        sim.bossStartingDraftPending = false;
        setUpgradeChoices(rollUpgradeDraft(sim.player));
        return;
      }
    } else if (readyCountdownRef.current !== null) {
      readyCountdownRef.current = null;
      setReadyCountdown(null);
    }

    const p = sim.player;
    const arena = getConfig('arenaSize');
    const weapon = WEAPONS[saveRef.current.equippedWeapon];
    const weaponTier = saveRef.current.weaponTiers[weapon.id] ?? 1;

    // Handle player death delay -> Tactical Revive or Game Over
    if (p.dead) {
      if (playerRendererRef.current) {
        p.anim = playerRendererRef.current.getNextState(p.anim, dt);
      }
      sim.deathDelayTimer -= dt;
      if (sim.deathDelayTimer <= 0) {
        if (!sim.reviveUsed) {
          setIsRevivePromptOpen(true);
        } else {
          setGameState((prev) => ({
            ...prev,
            status: 'GAME_OVER',
            score: sim.score,
          }));
        }
      }
      return;
    }

    // 1. Perfect 360° Player Movement Physics & Iterative Corner-Gliding Collision
    const speedStacks = p.upgrades.swift_paws ?? 0;
    const permSpeedMult = 1 + saveRef.current.permSpeedLevel * 0.06;
    const maxSpeed =
      getConfig('playerMoveSpeed') * permSpeedMult * (1 + speedStacks * 0.14);

    const inputMag = Math.hypot(moveX, moveY);
    const targetVx = moveX * maxSpeed;
    const targetVy = moveY * maxSpeed;
    const accel =
      inputMag > 0.05
        ? Math.max(14, getConfig('moveAccelRate'))
        : Math.max(16, getConfig('moveStopRate'));
    p.vx = approach(p.vx, targetVx, accel, simDt);
    p.vy = approach(p.vy, targetVy, accel, simDt);
    if (inputMag <= 0.05 && Math.hypot(p.vx, p.vy) < 4) {
      p.vx = 0;
      p.vy = 0;
    }

    p.x += p.vx * simDt;
    p.y += p.vy * simDt;

    // Iterative smooth corner-gliding collision solver (circle vs rounded-AABB for cars/barricades, circle vs circle for others)
    for (let iter = 0; iter < 3; iter++) {
      p.x = clamp(p.x, 92, arena - 92);
      p.y = clamp(p.y, 92, arena - 92);
      for (const prop of sim.props) {
        if (prop.destroyed) continue;

        if (prop.kind === 'car' || prop.kind === 'barricade') {
          // Rounded-AABB obstacle footprint lets player glide cleanly along wide vehicle/barricade sides & corners
          const halfW = prop.kind === 'car' ? 38 : 30;
          const halfH = prop.kind === 'car' ? 16 : 14;
          const cornerR = prop.kind === 'car' ? 14 : 11;
          const closestX = clamp(p.x, prop.x - halfW, prop.x + halfW);
          const closestY = clamp(p.y, prop.y - halfH, prop.y + halfH);
          const dx = p.x - closestX;
          const dy = p.y - closestY;
          const dist = Math.hypot(dx, dy);
          const minD = p.radius + cornerR;
          if (dist < minD) {
            if (dist < 0.001) {
              // Inside inner core box: eject along shallowest axis smoothly
              const penX = halfW + minD - Math.abs(p.x - prop.x);
              const penY = halfH + minD - Math.abs(p.y - prop.y);
              if (penX < penY) {
                p.x += p.x >= prop.x ? penX : -penX;
              } else {
                p.y += p.y >= prop.y ? penY : -penY;
              }
            } else {
              const nx = dx / dist;
              const ny = dy / dist;
              const push = minD - dist;
              p.x += nx * push;
              p.y += ny * push;
              // Remove only inward velocity component so tangential gliding stays 100% silky
              const vn = p.vx * nx + p.vy * ny;
              if (vn < 0) {
                p.vx -= vn * nx * 0.65;
                p.vy -= vn * ny * 0.65;
              }
            }
          }
        } else {
          const dx = p.x - prop.x;
          const dy = p.y - prop.y;
          const dist = Math.hypot(dx, dy);
          const minD = p.radius + prop.radius;
          if (dist < minD) {
            const push = minD - dist;
            if (dist < 0.01) {
              p.x += (dx >= 0 ? 1 : -1) * push;
            } else {
              const nx = dx / dist;
              const ny = dy / dist;
              p.x += nx * push;
              p.y += ny * push;
              const vn = p.vx * nx + p.vy * ny;
              if (vn < 0) {
                p.vx -= vn * nx * 0.65;
                p.vy -= vn * ny * 0.65;
              }
            }
          }
        }
      }
    }
    p.x = clamp(p.x, 92, arena - 92);
    p.y = clamp(p.y, 92, arena - 92);

    // Velocity-driven run cycle, spring start/stop/turn squash-stretch & sharp-turn dust streaks
    const currSpeed = Math.hypot(p.vx, p.vy);
    p.moveSpeedRatio = clamp(currSpeed / Math.max(1, maxSpeed), 0, 1);
    const isNowMoving = currSpeed > 18;

    // Subtle spring squash-and-stretch impulse on movement start / crisp stop
    if (isNowMoving && !p.wasMoving) {
      p.motionSquashVel += 1.45; // snappy launch stretch
    } else if (!isNowMoving && p.wasMoving) {
      p.motionSquashVel -= 1.25; // crisp landing settle
    }
    p.wasMoving = isNowMoving;

    const sqForce = -260 * p.motionSquash - 24 * p.motionSquashVel;
    p.motionSquashVel += sqForce * simDt;
    p.motionSquash = clamp(p.motionSquash + p.motionSquashVel * simDt, -0.14, 0.14);

    if (isNowMoving) {
      p.runCycle += (7.2 + p.moveSpeedRatio * 8.2) * simDt;
      const dirX = p.vx / currSpeed;
      const dirY = p.vy / currSpeed;
      const prevLen = Math.hypot(p.prevMoveDirX, p.prevMoveDirY);
      if (prevLen > 0.5 && p.moveSpeedRatio > 0.48) {
        const dot = dirX * p.prevMoveDirX + dirY * p.prevMoveDirY;
        if (dot < 0.14) {
          p.motionSquashVel += 1.3;
          for (let i = 0; i < 4; i++) {
            sim.particles.push({
              x: p.x - dirX * (6 + i * 4) + (Math.random() - 0.5) * 10,
              y: p.y + 18 + (Math.random() - 0.5) * 5,
              vx: p.prevMoveDirX * (90 + i * 28) + (Math.random() - 0.5) * 40,
              vy: p.prevMoveDirY * (90 + i * 28) - 18,
              size: 5.5 + Math.random() * 3.5,
              color: '#CBD5E1',
              alpha: 0.84,
              ttl: 0.26 + Math.random() * 0.12,
              maxTtl: 0.38,
              shape: 'dust',
              rotation: 0,
              rotSpeed: 0,
            });
          }
        }
      }
      p.prevMoveDirX = approach(p.prevMoveDirX, dirX, 9.5, simDt);
      p.prevMoveDirY = approach(p.prevMoveDirY, dirY, 9.5, simDt);
    } else {
      p.lastFootstepBeat = -1;
    }

    // Multi-segment dynamic split-scarf trail anchored cleanly behind chibi Hero neck collar
    p.tailPhase += (3.1 + p.moveSpeedRatio * 6.2) * simDt;
    const neckX = p.x + (p.facingRight ? -7 : 7);
    const neckY = p.y - 38;
    if (p.scarfTrail.length === 0) {
      p.scarfTrail = Array.from({length: 9}, (_, i) => ({
        x: neckX + (p.facingRight ? -1 : 1) * i * 4.2,
        y: neckY,
      }));
      p.scarfVel = Array.from({length: 9}, () => ({x: 0, y: 0}));
    } else {
      p.scarfTrail[0].x = neckX;
      p.scarfTrail[0].y = neckY;
      const windX = (p.facingRight ? -1 : 1) * (5.2 + p.moveSpeedRatio * 3.6) - p.vx * 0.012;
      const windY = 0.75 - p.vy * 0.008;
      const segLen = 5.4;
      for (let i = 1; i < p.scarfTrail.length; i++) {
        const prev = p.scarfTrail[i - 1];
        const curr = p.scarfTrail[i];
        const vel = p.scarfVel[i] ?? (p.scarfVel[i] = {x: 0, y: 0});
        const tx = prev.x + windX;
        const ty = prev.y + windY;
        const stiffness = 195;
        const damping = 18;
        vel.x += ((tx - curr.x) * stiffness - vel.x * damping) * simDt;
        vel.y += ((ty - curr.y) * stiffness - vel.y * damping) * simDt;
        curr.x += vel.x * simDt;
        curr.y += vel.y * simDt;
        // Distance constraint so scarf segments never over-stretch during sharp dashes
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        const d = Math.hypot(dx, dy);
        if (d > segLen * 1.45) {
          const k = (segLen * 1.45) / d;
          curr.x = prev.x + dx * k;
          curr.y = prev.y + dy * k;
        }
      }
    }

    // Update timers & snappy spring-damper barrel recoil recovery
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - simDt);
    if (p.hurtAnimTimer > 0) p.hurtAnimTimer = Math.max(0, p.hurtAnimTimer - simDt);
    if (p.shootAnimTimer > 0) p.shootAnimTimer = Math.max(0, p.shootAnimTimer - simDt);
    if (p.muzzleFlashTimer > 0) p.muzzleFlashTimer = Math.max(0, p.muzzleFlashTimer - simDt);
    if (p.blastFlashTimer > 0) p.blastFlashTimer = Math.max(0, p.blastFlashTimer - simDt);
    if (p.celebrateTimer > 0) p.celebrateTimer = Math.max(0, p.celebrateTimer - simDt);
    if (p.levelUpPillarTimer > 0) p.levelUpPillarTimer = Math.max(0, p.levelUpPillarTimer - simDt);
    if (p.shieldRippleTimer > 0) p.shieldRippleTimer = Math.max(0, p.shieldRippleTimer - simDt);
    if (p.earPerkTimer > 0) p.earPerkTimer = Math.max(0, p.earPerkTimer - simDt);
    if (p.reloadDipTimer > 0) p.reloadDipTimer = Math.max(0, p.reloadDipTimer - simDt);
    p.sinceLastShotTimer += simDt;

    // Purely visual tactical reload clip-drop & chamber dip cadence between firing bursts (zero DPS/fireRate impact!)
    if (p.sinceLastShotTimer >= 0.42 && p.burstShotCount >= 5 && !p.dead) {
      p.burstShotCount = 0;
      p.reloadDipTimer = 0.24;
      const dropPts = world3DRef.current ? weaponPoints3D(p, weapon.id) : getPlayerWeaponWorldPoints(
        p.x,
        p.y,
        p.visualAimAngle,
        0,
        0,
        0,
        weapon.id,
        HERO_VISUAL_SCALE,
      );
      sim.particles.push({
        x: dropPts.breechX,
        y: dropPts.breechY + 3,
        vx: (p.facingRight ? -1 : 1) * (24 + Math.random() * 20),
        vy: -32,
        size: 5,
        color: '#334155',
        alpha: 1,
        ttl: 0.78,
        maxTtl: 0.78,
        shape: 'clip',
        rotation: Math.random() * Math.PI,
        rotSpeed: (p.facingRight ? -1 : 1) * 11,
        groundY: p.y + 21,
        bounces: 0,
      });
    }

    // Tactical Blast charge contraction completion -> full shockwave detonation!
    if (p.blastChargeTimer > 0) {
      p.blastChargeTimer = Math.max(0, p.blastChargeTimer - simDt);
      if (p.blastChargeTimer <= 0) {
        executeTacticalBlast(sim);
      }
    }

    // Underdamped spring-recovery on weapon recoil & muzzle pitch kick
    const springForce = -240 * p.recoilOffset - 22 * p.recoilVel;
    p.recoilVel += springForce * simDt;
    p.recoilOffset = clamp(p.recoilOffset + p.recoilVel * simDt, -3, 18);
    if (Math.abs(p.recoilOffset) < 0.05 && Math.abs(p.recoilVel) < 0.2) {
      p.recoilOffset = 0;
      p.recoilVel = 0;
    }
    p.recoilAngle = approach(p.recoilAngle, 0, 22, simDt);

    // Passive Auto-Heal upgrade
    const healStacks = p.upgrades.auto_heal ?? 0;
    if (healStacks > 0 && p.hp < p.maxHp) {
      p.autoHealAccum += healStacks * 2.5 * simDt;
      if (p.autoHealAccum >= 5) {
        const amt = Math.floor(p.autoHealAccum);
        p.autoHealAccum -= amt;
        p.hp = Math.min(p.maxHp, p.hp + amt);
        sim.floatingTexts.push({
          x: p.x,
          y: p.y - 34,
          vy: -45,
          text: `+${amt}`,
          color: THEME.colors.healEmerald,
          scale: 0.85,
          ttl: 0.6,
          maxTtl: 0.6,
        });
      }
    }

    // Energy Shield Recharge
    if (p.maxShieldHp > 0 && p.shieldHp < p.maxShieldHp) {
      p.shieldRegenTimer -= simDt;
      if (p.shieldRegenTimer <= 0) {
        const rate = assistOnRef.current ? 18 : 13;
        p.shieldHp = Math.min(p.maxShieldHp, p.shieldHp + rate * simDt);
      }
    }

    // Passive special trickle during boss fight
    if (sim.enemies.some((e) => e.kind === 'boss_rat_king')) {
      p.specialCharge = Math.min(100, p.specialCharge + 3.2 * simDt);
    }

    // Tactical Blast Special Ability Trigger (Space / E / Touch TapButton)
    const tapSpecial = (t.taps.special ?? 0) > 0;
    if (tapSpecial) t.taps.special = 0;
    const kbSpecialEdge = specialKeyRef.current && !lastSpecialTriggerRef.current;
    lastSpecialTriggerRef.current = specialKeyRef.current;
    if (tapSpecial || kbSpecialEdge) {
      triggerTacticalBlast(sim);
    }

    // 2. Auto-Aim Target Selection (nearest enemy or shootable crate/barrel within range)
    const rangeBonus = t.usingTouch ? getConfig('aimAssistRangeBonus') : 1.0;
    const effectiveRange = weapon.range * rangeBonus;
    let bestEnemy: EnemySim | null = null;
    let bestEnemyDist = effectiveRange;

    for (const enemy of sim.enemies) {
      if (enemy.hp <= 0) continue;
      const d = Math.hypot(enemy.x - p.x, enemy.y - p.y);
      if (d < bestEnemyDist) {
        bestEnemyDist = d;
        bestEnemy = enemy;
      }
    }

    let aimProp: PropSim | null = null;
    if (!bestEnemy) {
      let bestPropDist = effectiveRange * 0.72;
      for (const prop of sim.props) {
        if (prop.destroyed || isIndestructibleProp(prop.kind)) continue;
        const d = Math.hypot(prop.x - p.x, prop.y - p.y);
        if (d < bestPropDist) {
          bestPropDist = d;
          aimProp = prop;
        }
      }
    }

    p.targetEnemyId = bestEnemy?.id ?? null;

    // Facing hysteresis deadzone (~14px) + brief flip-debounce (~90ms) prevents L/R flickering!
    if (p.facingLockTimer > 0) {
      p.facingLockTimer = Math.max(0, p.facingLockTimer - simDt);
    }
    const trySetFacing = (wantRight: boolean) => {
      if (wantRight !== p.facingRight && p.facingLockTimer <= 0) {
        p.facingRight = wantRight;
        p.facingLockTimer = 0.09;
      }
    };

    if (bestEnemy) {
      const dxT = bestEnemy.x - p.x;
      const dyT = bestEnemy.y - p.y;
      p.aimAngle = Math.atan2(dyT, dxT);
      if (Math.abs(dxT) > 14) {
        trySetFacing(dxT > 0);
      }
    } else if (aimProp) {
      const dxT = aimProp.x - p.x;
      const dyT = aimProp.y - p.y;
      p.aimAngle = Math.atan2(dyT, dxT);
      if (Math.abs(dxT) > 14) {
        trySetFacing(dxT > 0);
      }
    } else if (Math.hypot(p.vx, p.vy) > 16) {
      p.aimAngle = Math.atan2(p.vy, p.vx);
      if (Math.abs(p.vx) > 18) {
        trySetFacing(p.vx > 0);
      }
    }

    // Smooth shortest-angle interpolation so weapon rotation glides seamlessly between targets
    p.visualAimAngle = approachAngle(p.visualAimAngle, p.aimAngle, 22, simDt);

    // Auto-Fire Weapon!
    p.fireCooldown -= simDt;
    const fireRateStacks = p.upgrades.fire_rate ?? 0;
    const shotsPerSec = weapon.fireRate * (1 + fireRateStacks * 0.18);

    if ((bestEnemy || aimProp) && p.fireCooldown <= 0) {
      p.fireCooldown = 1 / Math.max(0.5, shotsPerSec);
      p.recoilOffset = weapon.recoil;
      p.recoilVel = weapon.recoil * 10;
      p.recoilAngle =
        weapon.id === 'shotgun' ? 0.24 : weapon.id === 'pistol' ? 0.13 : 0.07;
      p.muzzleFlashMax = weapon.id === 'shotgun' ? 0.105 : 0.078;
      p.muzzleFlashTimer = p.muzzleFlashMax;
      p.muzzleFlashSeed = (p.muzzleFlashSeed + 1) % 12;
      p.shootAnimTimer = 0.16;
      p.earPerkTimer = 0.14;
      p.burstShotCount += 1;
      p.sinceLastShotTimer = 0;

      // Exact barrel-tip & breech world coordinates matching +25% scaled hero weapon pose
      const wPts = world3DRef.current ? weaponPoints3D(p, weapon.id) : getPlayerWeaponWorldPoints(
        p.x,
        p.y,
        p.visualAimAngle,
        0,
        0,
        0,
        weapon.id,
        HERO_VISUAL_SCALE,
      );
      const muzzleX = wPts.muzzleX;
      const muzzleY = wPts.muzzleY;

      const sparkCount = weapon.id === 'shotgun' ? 6 : weapon.id === 'pistol' ? 3 : 2;
      for (let s = 0; s < sparkCount; s++) {
        const spread = (Math.random() - 0.5) * (weapon.id === 'shotgun' ? 0.72 : 0.36);
        const spd = 195 + Math.random() * 175;
        const sa = p.aimAngle + spread;
        sim.particles.push({
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(sa) * spd,
          vy: Math.sin(sa) * spd,
          size: weapon.id === 'shotgun' ? 4.4 : 3.4,
          color: s === 0 ? '#FFFBEB' : s % 2 === 0 ? '#FF8C1A' : '#FFD275',
          alpha: 1,
          ttl: 0.16 + Math.random() * 0.11,
          maxTtl: 0.27,
          shape: weapon.id === 'shotgun' && s % 2 === 0 ? 'ember' : 'spark',
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: 0,
        });
      }

      // Soft cartoon muzzle smoke puff matching reference sheet combat VFX
      if (weapon.id === 'shotgun' || p.burstShotCount % 2 === 0) {
        const puffCount = weapon.id === 'shotgun' ? 2 : 1;
        for (let m = 0; m < puffCount; m++) {
          const drift = (Math.random() - 0.5) * 0.45;
          const mSpd = 42 + Math.random() * 48;
          sim.particles.push({
            x: muzzleX + Math.cos(p.aimAngle) * 6,
            y: muzzleY + Math.sin(p.aimAngle) * 6,
            vx: Math.cos(p.aimAngle + drift) * mSpd,
            vy: Math.sin(p.aimAngle + drift) * mSpd - 18,
            size: weapon.id === 'shotgun' ? 7.5 : 5.2,
            color: '#ECE6DB',
            secondaryColor: 'rgba(255, 252, 245, 0.76)',
            alpha: 0.72,
            ttl: 0.26 + Math.random() * 0.1,
            maxTtl: 0.36,
            shape: 'smoke',
            rotation: Math.random() * Math.PI * 2,
            rotSpeed: 0,
          });
        }
      }

      const dmgStacks = p.upgrades.bullet_damage ?? 0;
      const multiStacks = p.upgrades.multi_shot ?? 0;
      const pierceStacks = p.upgrades.piercing ?? 0;
      const ricochetStacks = p.upgrades.ricochet ?? 0;
      const explosiveStacks = p.upgrades.explosive_rounds ?? 0;
      const frostStacks = p.upgrades.frost_slow ?? 0;
      const lightningStacks = p.upgrades.chain_lightning ?? 0;

      const baseDmg =
        (weapon.baseDamage + (weaponTier - 1) * weapon.damagePerTier) *
        (1 + dmgStacks * 0.22);
      const totalProjectiles = weapon.pellets + multiStacks;
      const fanSpread =
        weapon.pellets > 1
          ? weapon.spreadRad
          : Math.min(0.36, 0.08 * multiStacks);

      const target = bestEnemy ?? aimProp;
      const firingAngle = world3DRef.current && target
        ? Math.atan2(target.y - muzzleY, target.x - muzzleX)
        : p.aimAngle;
      for (let i = 0; i < totalProjectiles; i++) {
        const frac =
          totalProjectiles === 1 ? 0 : i / (totalProjectiles - 1) - 0.5;
        const jitter = (Math.random() - 0.5) * weapon.spreadRad * 0.35;
        const angle = firingAngle + frac * fanSpread + jitter;
        const isCrit = Math.random() < weapon.critChance;
        const finalDmg = isCrit ? baseDmg * 1.7 : baseDmg;

        sim.projectiles.push({
          id: `pr_${sim.nextId++}`,
          fromPlayer: true,
          x: muzzleX,
          y: muzzleY,
          prevX: muzzleX,
          prevY: muzzleY,
          vx: Math.cos(angle) * weapon.bulletSpeed,
          vy: Math.sin(angle) * weapon.bulletSpeed,
          radius: isCrit ? 6.5 : 5,
          damage: finalDmg,
          color: frostStacks > 0 ? '#67E8F9' : weapon.bulletColor,
          glowColor: explosiveStacks > 0 ? '#EF4444' : weapon.glowColor,
          ttl: effectiveRange / weapon.bulletSpeed + 0.12,
          pierceLeft: pierceStacks,
          ricochetLeft: ricochetStacks,
          explosiveRadius: explosiveStacks > 0 ? 78 + explosiveStacks * 18 : 0,
          frost: frostStacks > 0,
          lightning: lightningStacks > 0,
          knockback: weapon.knockback,
          isCrit,
          hitIds: new Set(),
          trail: [{x: muzzleX, y: muzzleY}],
        });
      }

      // Eject bouncing spinning brass shell casing directly from weapon breech
      const ejectAngle =
        p.visualAimAngle + (wPts.aimLeft ? Math.PI * 0.65 : -Math.PI * 0.65);
      sim.particles.push({
        x: wPts.breechX,
        y: wPts.breechY,
        vx: Math.cos(ejectAngle) * (75 + Math.random() * 55),
        vy: -95 - Math.random() * 45,
        size: 4,
        color: '#FDE047',
        alpha: 1,
        ttl: 0.72,
        maxTtl: 0.72,
        shape: 'shell',
        rotation: Math.random() * Math.PI,
        rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (16 + Math.random() * 10),
        groundY: p.y + 18 + (Math.random() - 0.5) * 6,
        bounces: 0,
      });

      gameAudio.playGunshotBlast();
    }

    // Silky-Smooth Commando Cat Animation State Machine: IDLE -> WALK (low/mid speed) -> RUN (normal/high speed)
    // Legs ALWAYS stay animated while moving even when firing; SHOOT plays when firing stationary!
    const desiredAction =
      p.hurtAnimTimer > 0
        ? 'HURT'
        : isNowMoving
          ? p.moveSpeedRatio < 0.56
            ? 'WALK'
            : 'RUN'
          : p.shootAnimTimer > 0
            ? 'SHOOT'
            : 'IDLE';
    if (p.anim.currentAction !== desiredAction) {
      // Preserve stride cycle frame phase when transitioning smoothly between WALK and RUN!
      const keepPhase =
        (p.anim.currentAction === 'WALK' && desiredAction === 'RUN') ||
        (p.anim.currentAction === 'RUN' && desiredAction === 'WALK');
      p.anim = {
        currentAction: desiredAction,
        currentFrame: keepPhase ? p.anim.currentFrame : 0,
        timer: keepPhase ? p.anim.timer : 0,
      };
    }
    if (playerRendererRef.current) {
      // Scale WALK and RUN playback FPS dynamically to ground velocity so paws NEVER slide!
      const fpsScale =
        desiredAction === 'WALK'
          ? clamp(p.moveSpeedRatio / 0.44, 0.55, 1.35)
          : desiredAction === 'RUN'
            ? clamp(p.moveSpeedRatio, 0.62, 1.35)
            : 1.0;
      p.anim = playerRendererRef.current.getNextState(p.anim, simDt, fpsScale);

      // Trigger crisp footstep dust puffs accurately on stride footfalls (frames 3 & 11)
      if ((desiredAction === 'RUN' || desiredAction === 'WALK') && p.moveSpeedRatio > 0.28) {
        const beat = p.anim.currentFrame >= 11 ? 1 : p.anim.currentFrame >= 3 ? 0 : -1;
        if (beat >= 0 && beat !== p.lastFootstepBeat) {
          p.lastFootstepBeat = beat;
          const dirX = currSpeed > 1 ? p.vx / currSpeed : 0;
          const dirY = currSpeed > 1 ? p.vy / currSpeed : 0;
          const footX = p.x - dirX * 10 + (beat === 0 ? -6 : 6);
          const footY = p.y + 21 + (Math.random() - 0.5) * 3;
          // Layered dust: a broad soft puff plus a couple of quick grains so the
          // footfall reads as weight hitting asphalt instead of a floating decal.
          sim.particles.push({
            x: footX,
            y: footY,
            vx: -dirX * (34 + Math.random() * 24) + (Math.random() - 0.5) * 18,
            vy: -dirY * (22 + Math.random() * 18) - 14,
            size: 5 + p.moveSpeedRatio * 3.0,
            color: '#CBD5E1',
            secondaryColor: '#94A3B8',
            alpha: 0.72,
            ttl: 0.24 + Math.random() * 0.08,
            maxTtl: 0.32,
            shape: 'dust',
            rotation: 0,
            rotSpeed: 0,
          });
          for (let g = 0; g < 2; g++) {
            const ga = Math.random() * Math.PI * 2;
            sim.particles.push({
              x: footX + (Math.random() - 0.5) * 10,
              y: footY - 1,
              vx: Math.cos(ga) * (40 + Math.random() * 60) - dirX * 20,
              vy: Math.sin(ga) * (18 + Math.random() * 26) - 34,
              size: 2 + Math.random() * 1.6,
              color: '#E2E8F0',
              alpha: 0.85,
              ttl: 0.2 + Math.random() * 0.1,
              maxTtl: 0.3,
              shape: 'spark',
              rotation: ga,
              rotSpeed: (Math.random() - 0.5) * 12,
            });
          }
          // Sprinting fast kicks a faint contact ring off the pavement.
          if (desiredAction === 'RUN' && p.moveSpeedRatio > 0.78 && sim.rings.length < 42) {
            sim.rings.push({
              x: footX,
              y: p.y + 20,
              radius: 4,
              maxRadius: 20 + p.moveSpeedRatio * 10,
              color: 'rgba(203,213,225,0.5)',
              lineWidth: 1.6,
              ttl: 0.24,
              maxTtl: 0.24,
            });
          }
        }
      }
    }

    // 3. Orbiting Sawblades
    const bladeStacks = p.upgrades.orbiting_blades ?? 0;
    if (bladeStacks > 0) {
      p.bladeAngle += (3.6 + bladeStacks * 0.5) * simDt;
      // Decay per-enemy blade hit cooldowns
      for (const [eid, cd] of sim.bladeHitCooldowns.entries()) {
        if (cd <= simDt) sim.bladeHitCooldowns.delete(eid);
        else sim.bladeHitCooldowns.set(eid, cd - simDt);
      }

      const bladeCount = bladeStacks * 2;
      const orbitR = 88;
      for (let i = 0; i < bladeCount; i++) {
        const a = p.bladeAngle + (i * Math.PI * 2) / bladeCount;
        const bx = p.x + Math.cos(a) * orbitR;
        const by = p.y + Math.sin(a) * orbitR;
        for (const enemy of sim.enemies) {
          if (enemy.hp <= 0 || sim.bladeHitCooldowns.has(enemy.id)) continue;
          if (Math.hypot(enemy.x - bx, enemy.y - by) < enemy.radius + 17) {
            sim.bladeHitCooldowns.set(enemy.id, 0.35);
            damageEnemy(sim, enemy, 22 + bladeStacks * 10, false, bx, by);
            // Crisp pink-white blade contact spark burst!
            for (let k = 0; k < 5; k++) {
              const sa = Math.random() * Math.PI * 2;
              const sp = 120 + Math.random() * 140;
              sim.particles.push({
                x: bx,
                y: by,
                vx: Math.cos(sa) * sp,
                vy: Math.sin(sa) * sp,
                size: 4.5,
                color: k % 2 === 0 ? '#F472B6' : '#FFFFFF',
                alpha: 1,
                ttl: 0.16,
                maxTtl: 0.16,
                shape: 'spark',
                rotation: 0,
                rotSpeed: 0,
              });
            }
          }
        }
      }
    }

    // 4. Companion Mini-Drone
    const droneStacks = p.upgrades.companion_drone ?? 0;
    if (droneStacks > 0) {
      p.droneAngle += 2.1 * simDt;
      p.droneFireTimer -= simDt;
      if (p.droneFireTimer <= 0 && sim.enemies.length > 0) {
        const dxPos = p.x + Math.cos(p.droneAngle) * 68;
        const dyPos = p.y + Math.sin(p.droneAngle) * 68 - 16;
        let closest: EnemySim | null = null;
        let bestD = 430;
        for (const e of sim.enemies) {
          if (e.hp <= 0) continue;
          const d = Math.hypot(e.x - dxPos, e.y - dyPos);
          if (d < bestD) {
            bestD = d;
            closest = e;
          }
        }
        if (closest) {
          p.droneFireTimer = Math.max(0.28, 0.85 - droneStacks * 0.14);
          const ang = Math.atan2(closest.y - dyPos, closest.x - dxPos);
          sim.projectiles.push({
            id: `pr_${sim.nextId++}`,
            fromPlayer: true,
            x: dxPos,
            y: dyPos,
            prevX: dxPos,
            prevY: dyPos,
            vx: Math.cos(ang) * 740,
            vy: Math.sin(ang) * 740,
            radius: 4.5,
            damage: 16 + droneStacks * 9,
            color: '#22E5F6',
            glowColor: '#0284C7',
            ttl: 0.7,
            pierceLeft: 0,
            ricochetLeft: 0,
            explosiveRadius: 0,
            frost: false,
            lightning: false,
            knockback: 70,
            isCrit: false,
            hitIds: new Set(),
            trail: [{x: dxPos, y: dyPos}],
          });
          // Crisp Companion Mini-Drone laser-pulse beam trail!
          sim.laserBeams.push({
            x1: dxPos,
            y1: dyPos,
            x2: dxPos + Math.cos(ang) * Math.min(bestD, 140),
            y2: dyPos + Math.sin(ang) * Math.min(bestD, 140),
            color: '#22E5F6',
            width: 5.5,
            ttl: 0.11,
            maxTtl: 0.11,
          });
          gameAudio.playArcadeLaser();
        }
      }
    }

    // 5. Wave Spawner & Progression
    if (sim.waveBannerTimer > 0) {
      sim.waveBannerTimer -= simDt;
      if (sim.waveBannerTimer <= 0) sim.waveBanner = null;
    }

    if (sim.spawnQueue.length > 0) {
      sim.spawnTimer -= simDt;
      const maxConcurrent = Math.min(34, 10 + sim.wave * 3);
      if (sim.spawnTimer <= 0 && sim.enemies.length < maxConcurrent) {
        const nextKind = sim.spawnQueue.shift()!;
        spawnEnemy(sim, nextKind);
        sim.spawnTimer = Math.max(0.26, 1.05 - sim.wave * 0.06);
      }
    } else if (sim.enemies.length === 0 && sim.victorySlowMoTimer <= 0) {
      sim.waveClearDelay += simDt;
      if (sim.waveClearDelay >= 1.1) {
        sim.waveClearDelay = 0;
        const nextWave = sim.wave + 1;
        const maxWaves = getConfig('campaignTotalWaves');

        if (gameModeRef.current === 'campaign' && sim.wave >= maxWaves) {
          setGameState((prev) => ({
            ...prev,
            status: 'VICTORY',
            score: sim.score,
          }));
          return;
        }

        sim.wave = nextWave;
        sim.spawnQueue = buildWaveSpawnQueue(nextWave, gameModeRef.current);
        sim.spawnTimer = 0.5;
        sim.waveBanner =
          gameModeRef.current === 'campaign' && nextWave === maxWaves
            ? 'FINAL WAVE · GIANT RAT KING!'
            : `WAVE ${nextWave}`;
        sim.waveBannerTimer = 2.4;

        // Spawn a few fresh supply crates & barrels each wave
        if (sim.props.filter((pr) => !pr.destroyed && pr.kind === 'crate').length < 6) {
          for (let i = 0; i < 3; i++) {
            sim.props.push({
              id: `prop_${sim.nextId++}`,
              kind: i === 2 ? 'barrel' : 'crate',
              x: clamp(p.x + (Math.random() - 0.5) * 900, 140, arena - 140),
              y: clamp(p.y + (Math.random() - 0.5) * 900, 140, arena - 140),
              radius: i === 2 ? 24 : 28,
              hp: i === 2 ? 30 : 45,
              maxHp: i === 2 ? 30 : 45,
              hitFlashTimer: 0,
              impactSquash: 0,
              fuseTimer: 0,
              sparkTimer: 0,
              destroyed: false,
            });
          }
        }

        gameAudio.playPowerupChime();

        if (gameModeRef.current === 'endless') {
          updateSave((prev) => ({
            ...prev,
            bestEndlessWave: Math.max(prev.bestEndlessWave, nextWave),
            missions: {
              ...prev.missions,
              bestEndlessWave: Math.max(prev.missions.bestEndlessWave, nextWave),
            },
          }));
        }

        setGameState((prev) => ({
          ...prev,
          level:
            gameModeRef.current === 'campaign'
              ? Math.min(nextWave, maxWaves)
              : nextWave,
          score: sim.score,
        }));
      }
    }

    // 6. Update Enemies & Boss AI
    for (const enemy of sim.enemies) {
      if (enemy.hp <= 0) continue;
      if (enemy.hitFlashTimer > 0) enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - simDt);
      if (enemy.hitWobbleTimer > 0) enemy.hitWobbleTimer = Math.max(0, enemy.hitWobbleTimer - simDt);
      if (enemy.chillTimer > 0) {
        enemy.chillTimer = Math.max(0, enemy.chillTimer - simDt);
        // Drifting Frost Slow snowflake sparkles around chilled foes
        enemy.frostSparkleTimer -= simDt;
        if (enemy.frostSparkleTimer <= 0) {
          enemy.frostSparkleTimer = 0.24 + Math.random() * 0.14;
          sim.particles.push({
            x: enemy.x + (Math.random() - 0.5) * enemy.radius * 1.6,
            y: enemy.y - 6 + (Math.random() - 0.5) * enemy.radius,
            vx: (Math.random() - 0.5) * 26,
            vy: -24 - Math.random() * 20,
            size: 5 + Math.random() * 2.5,
            color: '#67E8F9',
            alpha: 0.9,
            ttl: 0.48,
            maxTtl: 0.48,
            shape: 'snowflake',
            rotation: Math.random() * Math.PI,
            rotSpeed: (Math.random() - 0.5) * 4,
          });
        }
      }

      const chillMult = enemy.chillTimer > 0 ? 0.65 : 1.0;
      const dx = p.x - enemy.x;
      const dy = p.y - enemy.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const nx = dx / dist;
      const ny = dy / dist;

      // Decay knockback smoothly
      enemy.knockVx *= Math.exp(-9 * simDt);
      enemy.knockVy *= Math.exp(-9 * simDt);

      if (enemy.kind === 'boss_rat_king') {
        enemy.facingRight = dx >= 0;
        enemy.aiTimer -= simDt;

        // Boss heavy dust footstep rings when stomping or charging across asphalt
        const bossSpd = Math.hypot(enemy.vx, enemy.vy);
        if (bossSpd > 35) {
          enemy.stompDustTimer -= simDt;
          const stepInterval = enemy.state === 'charging' ? 0.16 : 0.48;
          if (enemy.stompDustTimer <= 0) {
            enemy.stompDustTimer = stepInterval;
            sim.rings.push({
              x: enemy.x,
              y: enemy.y + enemy.radius * 0.65,
              radius: 14,
              maxRadius: enemy.state === 'charging' ? 68 : 48,
              color: enemy.state === 'charging' ? '#F87171' : '#94A3B8',
              lineWidth: enemy.state === 'charging' ? 5 : 3.5,
              ttl: 0.32,
              maxTtl: 0.32,
            });
            for (let d = 0; d < 4; d++) {
              const da = Math.random() * Math.PI * 2;
              sim.particles.push({
                x: enemy.x + Math.cos(da) * 16,
                y: enemy.y + enemy.radius * 0.62 + Math.sin(da) * 8,
                vx: Math.cos(da) * 65,
                vy: Math.sin(da) * 45 - 18,
                size: 8 + Math.random() * 4,
                color: '#94A3B8',
                alpha: 0.68,
                ttl: 0.34,
                maxTtl: 0.34,
                shape: 'dust',
                rotation: 0,
                rotSpeed: 0,
              });
            }
          }
        }

        if (enemy.state === 'chase') {
          enemy.vx = nx * enemy.speed * chillMult;
          enemy.vy = ny * enemy.speed * chillMult;
          if (enemy.aiTimer <= 0) {
            const roll = Math.random();
            if (roll < 0.4) {
              // Charge Slam with 1.0s pulsing red line telegraph!
              enemy.state = 'telegraph_charge';
              enemy.stateTimer = 1.0;
              enemy.chargeDirX = nx;
              enemy.chargeDirY = ny;
              sim.telegraphs.push({
                id: `tz_${sim.nextId++}`,
                kind: 'line',
                x: enemy.x,
                y: enemy.y,
                endX: clamp(enemy.x + nx * 420, 60, arena - 60),
                endY: clamp(enemy.y + ny * 420, 60, arena - 60),
                width: 90,
                radius: 45,
                ttl: 1.0,
                maxTtl: 1.0,
                variant: 'charge',
              });
            } else if (roll < 0.78) {
              // Radial Shockwave with 1.0s pulsing red circle telegraph!
              enemy.state = 'telegraph_slam';
              enemy.stateTimer = 1.0;
              sim.telegraphs.push({
                id: `tz_${sim.nextId++}`,
                kind: 'circle',
                x: enemy.x,
                y: enemy.y,
                radius: 235,
                ttl: 1.0,
                maxTtl: 1.0,
                variant: 'slam',
              });
            } else {
              // Rat Swarm Summon
              enemy.state = 'telegraph_summon';
              enemy.stateTimer = 0.85;
              sim.telegraphs.push({
                id: `tz_${sim.nextId++}`,
                kind: 'circle',
                x: enemy.x,
                y: enemy.y,
                radius: 140,
                ttl: 0.85,
                maxTtl: 0.85,
                variant: 'summon',
              });
            }
          }
        } else if (enemy.state === 'telegraph_charge') {
          enemy.vx = 0;
          enemy.vy = 0;
          enemy.stateTimer = (enemy.stateTimer ?? 0) - simDt;
          if ((enemy.stateTimer ?? 0) <= 0) {
            enemy.state = 'charging';
            enemy.stateTimer = 0.62;
            gameAudio.playMeleePunch();
          }
        } else if (enemy.state === 'charging') {
          enemy.vx = (enemy.chargeDirX ?? nx) * 560 * chillMult;
          enemy.vy = (enemy.chargeDirY ?? ny) * 560 * chillMult;
          enemy.stateTimer = (enemy.stateTimer ?? 0) - simDt;
          if ((enemy.stateTimer ?? 0) <= 0) {
            enemy.state = 'chase';
            enemy.aiTimer = 2.4;
            sim.shakeIntensity = Math.max(sim.shakeIntensity, 8);
          }
        } else if (enemy.state === 'telegraph_slam') {
          enemy.vx = 0;
          enemy.vy = 0;
          enemy.stateTimer = (enemy.stateTimer ?? 0) - simDt;
          if ((enemy.stateTimer ?? 0) <= 0) {
            enemy.state = 'chase';
            enemy.aiTimer = 2.6;
            addScorchMark(sim, enemy.x, enemy.y, 92);
            sim.rings.push({
              x: enemy.x,
              y: enemy.y,
              radius: 20,
              maxRadius: 245,
              color: '#EF3340',
              lineWidth: 12,
              ttl: 0.42,
              maxTtl: 0.42,
            });
            sim.shakeIntensity = Math.max(sim.shakeIntensity, 12);
            gameAudio.playChiptuneExplosion();
            if (Math.hypot(p.x - enemy.x, p.y - enemy.y) < 235 + p.radius) {
              hurtPlayer(sim, enemy.damage * 1.15);
            }
            // Radial burst of plasma bolts
            for (let k = 0; k < 10; k++) {
              const ang = (k * Math.PI * 2) / 10;
              sim.projectiles.push({
                id: `epr_${sim.nextId++}`,
                fromPlayer: false,
                x: enemy.x,
                y: enemy.y,
                prevX: enemy.x,
                prevY: enemy.y,
                vx: Math.cos(ang) * 320,
                vy: Math.sin(ang) * 320,
                radius: 8,
                damage: Math.round(enemy.damage * 0.7),
                color: '#F43F9E',
                glowColor: '#EC4899',
                ttl: 2.2,
                pierceLeft: 0,
                ricochetLeft: 0,
                explosiveRadius: 0,
                frost: false,
                lightning: false,
                knockback: 0,
                isCrit: false,
                hitIds: new Set(),
                trail: [],
              });
            }
          }
        } else if (enemy.state === 'telegraph_summon') {
          enemy.vx = 0;
          enemy.vy = 0;
          enemy.stateTimer = (enemy.stateTimer ?? 0) - simDt;
          if ((enemy.stateTimer ?? 0) <= 0) {
            enemy.state = 'chase';
            enemy.aiTimer = 3.1;
            if (sim.enemies.length < 16) {
              for (let s = 0; s < 3; s++) {
                const sa = (s * Math.PI * 2) / 3;
                spawnEnemy(
                  sim,
                  s === 0 ? 'fast_rat' : 'mutant_rat',
                  clamp(enemy.x + Math.cos(sa) * 110, 80, arena - 80),
                  clamp(enemy.y + Math.sin(sa) * 110, 80, arena - 80),
                );
              }
            }
          }
        }
      } else if (enemy.kind === 'fast_rat') {
        const zig = Math.sin(sim.timeSec * 8 + enemy.wobblePhase) * 0.45;
        enemy.vx = (nx - ny * zig) * enemy.speed * chillMult;
        enemy.vy = (ny + nx * zig) * enemy.speed * chillMult;
        enemy.facingRight = enemy.vx >= 0;
      } else if (enemy.kind === 'giant_spider') {
        enemy.attackCooldown -= simDt;
        enemy.facingRight = dx >= 0;
        // Advance articulated leg tetrapod stepping phase strictly synced to travel velocity!
        const spiderSpeed = Math.hypot(enemy.vx, enemy.vy);
        if (spiderSpeed > 6 && enemy.state !== 'spit_windup') {
          enemy.legCycle += spiderSpeed * simDt * 0.165;
        }
        if (enemy.state === 'spit_windup') {
          enemy.vx *= Math.exp(-10 * simDt);
          enemy.vy *= Math.exp(-10 * simDt);
          enemy.stateTimer = (enemy.stateTimer ?? 0) - simDt;
          if ((enemy.stateTimer ?? 0) <= 0) {
            enemy.state = 'chase';
            enemy.attackCooldown = 2.4 + Math.random() * 0.9;
            const ang = Math.atan2(dy, dx);
            sim.projectiles.push({
              id: `epr_${sim.nextId++}`,
              fromPlayer: false,
              x: enemy.x + Math.cos(ang) * 14,
              y: enemy.y + Math.sin(ang) * 14,
              prevX: enemy.x,
              prevY: enemy.y,
              vx: Math.cos(ang) * 305,
              vy: Math.sin(ang) * 305,
              radius: 7.5,
              damage: enemy.damage,
              color: '#A3E635',
              glowColor: '#4ADE80',
              ttl: 2.0,
              pierceLeft: 0,
              ricochetLeft: 0,
              explosiveRadius: 0,
              frost: false,
              lightning: false,
              knockback: 0,
              isCrit: false,
              hitIds: new Set(),
              trail: [],
            });
          }
        } else {
          if (dist > 250) {
            enemy.vx = nx * enemy.speed * chillMult;
            enemy.vy = ny * enemy.speed * chillMult;
          } else {
            enemy.vx = nx * enemy.speed * 0.35 * chillMult;
            enemy.vy = ny * enemy.speed * 0.35 * chillMult;
          }
          if (enemy.attackCooldown <= 0 && dist < 440) {
            enemy.state = 'spit_windup';
            enemy.stateTimer = 0.38;
          }
        }
      } else if (enemy.kind === 'attack_bot') {
        enemy.attackCooldown -= simDt;
        enemy.chargeGlow =
          dist < 500 && enemy.attackCooldown < 0.48
            ? clamp((0.48 - enemy.attackCooldown) / 0.48, 0, 1)
            : 0;
        if (enemy.shootAnimTimer && enemy.shootAnimTimer > 0) {
          enemy.shootAnimTimer = Math.max(0, enemy.shootAnimTimer - simDt);
        }
        if (dist > 310) {
          enemy.vx = nx * enemy.speed * chillMult;
          enemy.vy = ny * enemy.speed * chillMult;
        } else if (dist < 190) {
          enemy.vx = -nx * enemy.speed * 0.65 * chillMult;
          enemy.vy = -ny * enemy.speed * 0.65 * chillMult;
        } else {
          enemy.vx = -ny * enemy.speed * 0.55 * chillMult;
          enemy.vy = nx * enemy.speed * 0.55 * chillMult;
        }
        enemy.facingRight = dx >= 0;

        if (enemy.attackCooldown <= 0 && dist < 500) {
          enemy.attackCooldown = 2.1 + Math.random() * 0.8;
          enemy.shootAnimTimer = 0.45;
          enemy.chargeGlow = 0;
          if (enemy.anim) {
            enemy.anim = {currentAction: 'SHOOT', currentFrame: 0, timer: 0};
          }
          const ang = Math.atan2(dy, dx);
          sim.projectiles.push({
            id: `epr_${sim.nextId++}`,
            fromPlayer: false,
            x: enemy.x + Math.cos(ang) * 20,
            y: enemy.y - 6 + Math.sin(ang) * 20,
            prevX: enemy.x,
            prevY: enemy.y - 6,
            vx: Math.cos(ang) * 360,
            vy: Math.sin(ang) * 360,
            radius: 7,
            damage: enemy.damage,
            color: '#F43F9E',
            glowColor: '#EC4899',
            ttl: 2.1,
            pierceLeft: 0,
            ricochetLeft: 0,
            explosiveRadius: 0,
            frost: false,
            lightning: false,
            knockback: 0,
            isCrit: false,
            hitIds: new Set(),
            trail: [],
          });
          gameAudio.playArcadeLaser();
        }

        if (enemy.anim && botRendererRef.current) {
          const botSpd = Math.hypot(enemy.vx, enemy.vy);
          const desired =
            (enemy.shootAnimTimer ?? 0) > 0
              ? 'SHOOT'
              : botSpd > 14
                ? 'WALK'
                : 'IDLE';
          if (enemy.anim.currentAction !== desired) {
            enemy.anim = {currentAction: desired, currentFrame: 0, timer: 0};
          }
          const botFpsScale =
            desired === 'WALK'
              ? clamp(botSpd / Math.max(1, enemy.speed), 0.55, 1.35)
              : 1.0;
          enemy.anim = botRendererRef.current.getNextState(
            enemy.anim,
            simDt,
            botFpsScale,
          );
        }
      } else {
        // Mutant Rat & Armored Cockroach steady swarm chasers
        enemy.vx = nx * enemy.speed * chillMult;
        enemy.vy = ny * enemy.speed * chillMult;
        enemy.facingRight = dx >= 0;
        if (enemy.kind === 'armored_roach') {
          enemy.stompDustTimer -= simDt;
          if (enemy.stompDustTimer <= 0) {
            enemy.stompDustTimer = 0.72;
            sim.particles.push({
              x: enemy.x + (Math.random() - 0.5) * 12,
              y: enemy.y + enemy.radius * 0.65,
              vx: (Math.random() - 0.5) * 26,
              vy: -12,
              size: 6,
              color: '#94A3B8',
              alpha: 0.6,
              ttl: 0.28,
              maxTtl: 0.28,
              shape: 'dust',
              rotation: 0,
              rotSpeed: 0,
            });
          }
        }
      }

      enemy.x = clamp(enemy.x + (enemy.vx + enemy.knockVx) * simDt, 92, arena - 92);
      enemy.y = clamp(enemy.y + (enemy.vy + enemy.knockVy) * simDt, 92, arena - 92);

      // Push enemy cleanly out of barricades/crates
      for (const prop of sim.props) {
        if (prop.destroyed) continue;
        const pdx = enemy.x - prop.x;
        const pdy = enemy.y - prop.y;
        const pd = Math.hypot(pdx, pdy);
        const minD = enemy.radius + prop.radius;
        if (pd < minD) {
          const push = minD - pd;
          if (pd < 0.01) {
            enemy.x += (pdx >= 0 ? 1 : -1) * push;
          } else {
            enemy.x += (pdx / pd) * push;
            enemy.y += (pdy / pd) * push;
          }
        }
      }

      // Enemy contact damage on Commando Cat
      if (Math.hypot(p.x - enemy.x, p.y - enemy.y) < p.radius + enemy.radius - 4) {
        hurtPlayer(sim, enemy.damage);
      }
    }

    // Soft enemy-to-enemy separation so swarms stay crisp & readable
    for (let i = 0; i < sim.enemies.length; i++) {
      const a = sim.enemies[i];
      for (let j = i + 1; j < sim.enemies.length; j++) {
        const b = sim.enemies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const minD = (a.radius + b.radius) * 0.78;
        if (d > 0.01 && d < minD) {
          const push = (minD - d) * 0.35;
          const ox = (dx / d) * push;
          const oy = (dy / d) * push;
          a.x -= ox;
          a.y -= oy;
          b.x += ox;
          b.y += oy;
        }
      }
    }

    sim.enemies = sim.enemies.filter((e) => e.hp > 0);

    // 7. Update Projectiles
    const keptProjectiles: ProjectileSim[] = [];
    for (const pr of sim.projectiles) {
      pr.prevX = pr.x;
      pr.prevY = pr.y;
      pr.x += pr.vx * simDt;
      pr.y += pr.vy * simDt;
      pr.ttl -= simDt;
      if (pr.fromPlayer) {
        pr.trail.unshift({x: pr.x, y: pr.y});
        if (pr.trail.length > 5) pr.trail.pop();
      }

      const hitWall =
        pr.x < 78 ||
        pr.x > arena - 78 ||
        pr.y < 78 ||
        pr.y > arena - 78;
      if (hitWall) {
        // Directional brick/concrete sparks & debris chips on perimeter wall hits
        for (let k = 0; k < 4; k++) {
          const isDebris = k >= 2;
          sim.particles.push({
            x: clamp(pr.x, 78, arena - 78),
            y: clamp(pr.y, 78, arena - 78),
            vx: -pr.vx * 0.2 + (Math.random() - 0.5) * 130,
            vy: -pr.vy * 0.2 + (Math.random() - 0.5) * 130 - (isDebris ? 35 : 0),
            size: isDebris ? 3.5 + Math.random() * 2 : 4.2,
            color: isDebris ? '#94A3B8' : '#FDE68A',
            alpha: 0.92,
            ttl: isDebris ? 0.3 : 0.16,
            maxTtl: isDebris ? 0.3 : 0.16,
            shape: isDebris ? 'debris' : 'spark',
            rotation: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 14,
          });
        }
        continue;
      }

      if (pr.ttl <= 0) {
        continue;
      }

      let alive = true;

      // Check prop hits (narrow streetlamp poles let gunfire pass cleanly while cars/planters/barricades block shots)
      for (const prop of sim.props) {
        if (prop.destroyed || prop.kind === 'lamp') continue;
        if (Math.hypot(pr.x - prop.x, pr.y - prop.y) < prop.radius + pr.radius) {
          if (isIndestructibleProp(prop.kind)) {
            alive = false;
            prop.impactSquash = Math.min(1, prop.impactSquash + 0.45);
            prop.hitFlashTimer = 0.06;
            // Directional metallic/concrete sparks & debris chips on cars, barricades, and stone planters
            for (let k = 0; k < 5; k++) {
              const isDebris = k >= 3;
              const isMetal = prop.kind === 'car';
              sim.particles.push({
                x: pr.x,
                y: pr.y,
                vx: -pr.vx * 0.22 + (Math.random() - 0.5) * 145,
                vy: -pr.vy * 0.22 + (Math.random() - 0.5) * 145 - (isDebris ? 38 : 0),
                size: isDebris ? 3.6 + Math.random() * 1.8 : isMetal ? 4.8 : 4.2,
                color: isDebris
                  ? isMetal
                    ? '#52797D'
                    : '#CBD5E1'
                  : isMetal
                    ? '#FEF08A'
                    : '#FDBA74',
                alpha: 0.95,
                ttl: isDebris ? 0.32 : 0.18,
                maxTtl: isDebris ? 0.32 : 0.18,
                shape: isDebris ? 'debris' : 'spark',
                rotation: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 16,
              });
            }
          } else if (pr.fromPlayer) {
            prop.hp -= pr.damage;
            prop.hitFlashTimer = 0.1;
            prop.impactSquash = 1.0;
            // Wood splinters + dust on crate hit, metallic sparks + chips on barrel hit
            for (let k = 0; k < 4; k++) {
              const isWood = prop.kind === 'crate';
              sim.particles.push({
                x: pr.x,
                y: pr.y,
                vx: -pr.vx * 0.18 + (Math.random() - 0.5) * 135,
                vy: -pr.vy * 0.18 - 35 + (Math.random() - 0.5) * 100,
                size: isWood ? 4.4 : k === 3 ? 3.5 : 4.2,
                color: isWood ? '#D97706' : k === 3 ? '#EF4444' : '#FEF08A',
                alpha: 0.95,
                ttl: isWood ? 0.3 : 0.2,
                maxTtl: isWood ? 0.3 : 0.2,
                shape: isWood ? 'splinter' : k === 3 ? 'debris' : 'spark',
                rotation: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 16,
              });
            }
            if (prop.kind === 'barrel' && prop.hp <= 0 && prop.fuseTimer <= 0) {
              prop.fuseTimer = 0.28;
            }
            alive = false;
          }
          break;
        }
      }

      if (!alive) continue;

      if (pr.fromPlayer) {
        for (const enemy of sim.enemies) {
          if (enemy.hp <= 0 || pr.hitIds.has(enemy.id)) continue;
          if (Math.hypot(pr.x - enemy.x, pr.y - enemy.y) < enemy.radius + pr.radius) {
            pr.hitIds.add(enemy.id);

            // Apply knockback (armored roach & boss resist knockback)
            const kbMult =
              enemy.kind === 'armored_roach'
                ? 0.18
                : enemy.kind === 'boss_rat_king'
                  ? 0.08
                  : 1.0;
            const speedLen = Math.max(1, Math.hypot(pr.vx, pr.vy));
            enemy.knockVx += (pr.vx / speedLen) * pr.knockback * kbMult;
            enemy.knockVy += (pr.vy / speedLen) * pr.knockback * kbMult;

            if (pr.frost) {
              enemy.chillTimer = 2.5;
            }

            damageEnemy(sim, enemy, pr.damage, pr.isCrit, pr.x, pr.y);

            // Explosive Rounds AoE
            if (pr.explosiveRadius > 0) {
              spawnExplosion(
                sim,
                pr.x,
                pr.y,
                pr.explosiveRadius,
                pr.damage * 0.55,
                '#EF4444',
              );
            }

            // Chain Lightning Arc (jagged multi-segment bolts + electric sparks on chained foes!)
            if (pr.lightning) {
              const stacks = p.upgrades.chain_lightning ?? 1;
              let currX = enemy.x;
              let currY = enemy.y;
              const pts = [{x: currX, y: currY}];
              const zapped = new Set<string>([enemy.id]);
              for (let c = 0; c < stacks + 1; c++) {
                let nextTarget: EnemySim | null = null;
                let bestD = 220;
                for (const other of sim.enemies) {
                  if (other.hp <= 0 || zapped.has(other.id)) continue;
                  const d = Math.hypot(other.x - currX, other.y - currY);
                  if (d < bestD) {
                    bestD = d;
                    nextTarget = other;
                  }
                }
                if (!nextTarget) break;
                zapped.add(nextTarget.id);
                pts.push({x: nextTarget.x, y: nextTarget.y});
                damageEnemy(sim, nextTarget, pr.damage * 0.48, false);
                // Electric crackle sparks on chained target
                for (let s = 0; s < 3; s++) {
                  const sa = Math.random() * Math.PI * 2;
                  sim.particles.push({
                    x: nextTarget.x,
                    y: nextTarget.y,
                    vx: Math.cos(sa) * 140,
                    vy: Math.sin(sa) * 140,
                    size: 4,
                    color: s === 0 ? '#FFFFFF' : '#60A5FA',
                    alpha: 1,
                    ttl: 0.16,
                    maxTtl: 0.16,
                    shape: 'spark',
                    rotation: 0,
                    rotSpeed: 0,
                  });
                }
                currX = nextTarget.x;
                currY = nextTarget.y;
              }
              if (pts.length > 1) {
                sim.lightningArcs.push({
                  points: pts,
                  color: '#38BDF8',
                  ttl: 0.22,
                  maxTtl: 0.22,
                  seed: sim.nextId++,
                });
              }
            }

            // Piercing vs Ricochet (with dramatic piercing streak & ricochet starbursts!)
            if (pr.pierceLeft > 0) {
              pr.pierceLeft -= 1;
              const spd = Math.max(1, Math.hypot(pr.vx, pr.vy));
              const dxN = pr.vx / spd;
              const dyN = pr.vy / spd;
              sim.laserBeams.push({
                x1: pr.x - dxN * 26,
                y1: pr.y - dyN * 26,
                x2: pr.x + dxN * 54,
                y2: pr.y + dyN * 54,
                color: '#C084FC',
                width: 6,
                ttl: 0.12,
                maxTtl: 0.12,
              });
            } else if (pr.ricochetLeft > 0) {
              pr.ricochetLeft -= 1;
              let bounceTarget: EnemySim | null = null;
              let bestD = 260;
              for (const other of sim.enemies) {
                if (other.hp <= 0 || pr.hitIds.has(other.id)) continue;
                const d = Math.hypot(other.x - pr.x, other.y - pr.y);
                if (d < bestD) {
                  bestD = d;
                  bounceTarget = other;
                }
              }
              if (bounceTarget) {
                const spd = Math.hypot(pr.vx, pr.vy);
                const ang = Math.atan2(bounceTarget.y - pr.y, bounceTarget.x - pr.x);
                pr.vx = Math.cos(ang) * spd;
                pr.vy = Math.sin(ang) * spd;
                pr.ttl = Math.max(pr.ttl, 0.45);
                // Lively ricochet spark starburst + bounce ring!
                sim.rings.push({
                  x: pr.x,
                  y: pr.y,
                  radius: 4,
                  maxRadius: 28,
                  color: '#38BDF8',
                  lineWidth: 4,
                  ttl: 0.18,
                  maxTtl: 0.18,
                });
                for (let k = 0; k < 5; k++) {
                  const sa = Math.random() * Math.PI * 2;
                  sim.particles.push({
                    x: pr.x,
                    y: pr.y,
                    vx: Math.cos(sa) * 165,
                    vy: Math.sin(sa) * 165,
                    size: k === 0 ? 9 : 4.5,
                    color: k % 2 === 0 ? '#38BDF8' : '#FEF08A',
                    alpha: 1,
                    ttl: 0.18,
                    maxTtl: 0.18,
                    shape: k === 0 ? 'star' : 'spark',
                    rotation: Math.random() * Math.PI * 2,
                    rotSpeed: 8,
                  });
                }
              } else {
                alive = false;
              }
            } else {
              alive = false;
            }
            if (!alive) break;
          }
        }
      } else {
        // Enemy projectile hitting Commando Cat
        if (Math.hypot(pr.x - p.x, pr.y - p.y) < p.radius + pr.radius - 2) {
          hurtPlayer(sim, pr.damage);
          alive = false;
        }
      }

      if (alive) keptProjectiles.push(pr);
    }
    sim.projectiles = keptProjectiles;

    // 8. Update Props (Elastic Impact Squash Recovery, Crates & Sizzling Explosive Barrels)
    for (const prop of sim.props) {
      if (prop.destroyed) continue;
      if (prop.hitFlashTimer > 0) {
        prop.hitFlashTimer = Math.max(0, prop.hitFlashTimer - simDt);
      }
      if (prop.impactSquash > 0) {
        prop.impactSquash = Math.max(0, prop.impactSquash - simDt * 6.5);
      }

      // Damaged or fusing explosive barrels hiss sizzling sparks & warning embers!
      if (prop.kind === 'barrel' && (prop.fuseTimer > 0 || prop.hp < prop.maxHp)) {
        prop.sparkTimer -= simDt;
        const interval = prop.fuseTimer > 0 ? 0.045 : 0.16;
        if (prop.sparkTimer <= 0) {
          prop.sparkTimer = interval;
          const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
          const spd = 70 + Math.random() * 95;
          sim.particles.push({
            x: prop.x + (Math.random() - 0.5) * 14,
            y: prop.y - 28,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 35,
            size: prop.fuseTimer > 0 ? 4.2 : 3.2,
            color: Math.random() < 0.5 ? '#FEF08A' : '#FB923C',
            alpha: 1,
            ttl: 0.26 + Math.random() * 0.14,
            maxTtl: 0.4,
            shape: 'ember',
            rotation: Math.random() * Math.PI * 2,
            rotSpeed: 0,
          });
        }
      }

      if (prop.kind === 'crate' && prop.hp <= 0) {
        prop.destroyed = true;
        gameAudio.playMeleePunch();
        // Tumbling wooden crate splinters + warm sawdust clouds
        for (let i = 0; i < 12; i++) {
          const a = Math.random() * Math.PI * 2;
          const isSplinter = i < 8;
          sim.particles.push({
            x: prop.x + (Math.random() - 0.5) * 14,
            y: prop.y + (Math.random() - 0.5) * 14,
            vx: Math.cos(a) * (75 + Math.random() * 150),
            vy: Math.sin(a) * (75 + Math.random() * 150) - (isSplinter ? 35 : 0),
            size: isSplinter ? 6 + Math.random() * 3 : 9,
            color: isSplinter
              ? i % 2 === 0
                ? '#B45309'
                : '#D97706'
              : '#FDE68A',
            alpha: 1,
            ttl: 0.36 + Math.random() * 0.22,
            maxTtl: 0.58,
            shape: isSplinter ? 'splinter' : 'smoke',
            rotation: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 18,
          });
        }
        // Drop Medkit, Magnet Surge, or Coins
        const roll = Math.random();
        if (roll < 0.38) {
          sim.pickups.push({
            id: `pk_${sim.nextId++}`,
            kind: 'medkit',
            x: prop.x,
            y: prop.y,
            vx: 0,
            vy: 0,
            value: 35,
            magnetized: false,
            bobPhase: 0,
            ttl: 30,
          });
        } else if (roll < 0.56) {
          sim.pickups.push({
            id: `pk_${sim.nextId++}`,
            kind: 'magnet',
            x: prop.x,
            y: prop.y,
            vx: 0,
            vy: 0,
            value: 1,
            magnetized: false,
            bobPhase: 0,
            ttl: 30,
          });
        } else {
          for (let c = 0; c < 3; c++) {
            sim.pickups.push({
              id: `pk_${sim.nextId++}`,
              kind: 'coin',
              x: prop.x + (Math.random() - 0.5) * 26,
              y: prop.y + (Math.random() - 0.5) * 26,
              vx: (Math.random() - 0.5) * 125,
              vy: (Math.random() - 0.5) * 125,
              value: 6,
              magnetized: false,
              bobPhase: Math.random() * 6,
              spawnZ: 8,
              spawnVz: 180 + Math.random() * 60,
              spawnBounces: 0,
              ttl: 30,
            });
          }
        }
        updateSave((prev) => ({
          ...prev,
          missions: {
            ...prev.missions,
            cratesSmashed: prev.missions.cratesSmashed + 1,
          },
        }));
      } else if (prop.kind === 'barrel' && prop.fuseTimer > 0) {
        prop.fuseTimer -= simDt;
        if (prop.fuseTimer <= 0) {
          prop.destroyed = true;
          spawnExplosion(sim, prop.x, prop.y, 185, 130 + sim.wave * 18, '#EF3340');
          updateSave((prev) => ({
            ...prev,
            missions: {
              ...prev.missions,
              barrelsDetonated: prev.missions.barrelsDetonated + 1,
            },
          }));
        }
      }
    }

    // 9. Update Pickups (Magnetic Curving Pull & Level Up)
    const magnetStacks = p.upgrades.magnet_range ?? 0;
    const magnetRadius =
      getConfig('magnetBaseRadius') *
      (1 + magnetStacks * 0.45) *
      (assistOnRef.current ? 1.25 : 1.0);

    let levelUpTriggered = false;
    const keptPickups: PickupSim[] = [];
    for (const pk of sim.pickups) {
      pk.ttl -= simDt;
      if (pk.ttl <= 0) continue;

      const dx = p.x - pk.x;
      const dy = p.y - pk.y;
      const dist = Math.hypot(dx, dy);

      if (dist < magnetRadius) {
        pk.magnetized = true;
      }

      if (pk.magnetized && dist > 1) {
        const pullSpd = 590;
        pk.vx = approach(pk.vx, (dx / dist) * pullSpd, 14, simDt);
        pk.vy = approach(pk.vy, (dy / dist) * pullSpd, 14, simDt);
        if (!pk.trail) pk.trail = [];
        pk.trail.unshift({x: pk.x, y: pk.y});
        if (pk.trail.length > 6) pk.trail.pop();
      } else {
        pk.vx *= Math.exp(-6 * simDt);
        pk.vy *= Math.exp(-6 * simDt);
      }

      // Lively coin & crystal spawn bounce arc physics
      if ((pk.spawnZ ?? 0) > 0 || (pk.spawnVz ?? 0) !== 0) {
        pk.spawnVz = (pk.spawnVz ?? 0) - 640 * simDt;
        pk.spawnZ = (pk.spawnZ ?? 0) + pk.spawnVz * simDt;
        if (pk.spawnZ <= 0) {
          pk.spawnZ = 0;
          const b = pk.spawnBounces ?? 0;
          if (b < 2 && Math.abs(pk.spawnVz) > 55) {
            pk.spawnVz = Math.abs(pk.spawnVz) * 0.44;
            pk.spawnBounces = b + 1;
          } else {
            pk.spawnVz = 0;
          }
        }
      }

      pk.x += pk.vx * simDt;
      pk.y += pk.vy * simDt;

      if (dist < p.radius + 16) {
        // Snappy pickup sparkle pop at the Commando Cat!
        const popColor =
          pk.kind === 'coin'
            ? '#FFC93C'
            : pk.kind === 'medkit'
              ? '#2EE58B'
              : '#22E5F6';
        for (let s = 0; s < 4; s++) {
          const sa = Math.random() * Math.PI * 2;
          sim.particles.push({
            x: p.x + Math.cos(sa) * 10,
            y: p.y - 6 + Math.sin(sa) * 10,
            vx: Math.cos(sa) * 95,
            vy: Math.sin(sa) * 95 - 35,
            size: s === 0 ? 8 : 3.5,
            color: s === 0 ? '#FFFFFF' : popColor,
            alpha: 1,
            ttl: 0.22,
            maxTtl: 0.22,
            shape: s === 0 ? 'star' : 'spark',
            rotation: Math.random() * Math.PI,
            rotSpeed: 8,
          });
        }
        if (pk.kind === 'xp') {
          p.xp += pk.value;
          gameAudio.playCoinPickup();
          if (p.xp >= p.xpToNext) {
            p.xp -= p.xpToNext;
            p.playerLevel += 1;
            p.xpToNext = Math.round(45 + p.playerLevel * 28);
            levelUpTriggered = true;
          }
        } else if (pk.kind === 'coin') {
          sim.runCoins += pk.value;
          sim.score += pk.value * 2;
          gameAudio.playCoinPickup();
          updateSave((prev) => ({
            ...prev,
            coins: prev.coins + pk.value,
            missions: {
              ...prev.missions,
              coinsEarned: prev.missions.coinsEarned + pk.value,
            },
          }));
        } else if (pk.kind === 'medkit') {
          const healAmt = Math.min(p.maxHp - p.hp, pk.value);
          p.hp = Math.min(p.maxHp, p.hp + pk.value);
          gameAudio.playPowerupChime();
          sim.floatingTexts.push({
            x: p.x,
            y: p.y - 38,
            vy: -55,
            text: `+${Math.max(pk.value, healAmt)} HP`,
            color: THEME.colors.healEmerald,
            scale: 1.15,
            ttl: 0.85,
            maxTtl: 0.85,
          });
        } else if (pk.kind === 'magnet') {
          // Vacuum ALL XP & Coins on the battlefield!
          for (const other of sim.pickups) {
            if (other.kind === 'xp' || other.kind === 'coin') {
              other.magnetized = true;
            }
          }
          gameAudio.playPowerupChime();
          sim.floatingTexts.push({
            x: p.x,
            y: p.y - 42,
            vy: -55,
            text: 'MAGNET SURGE!',
            color: '#38BDF8',
            scale: 1.2,
            ttl: 0.9,
            maxTtl: 0.9,
          });
        }
        continue;
      }
      keptPickups.push(pk);
    }
    sim.pickups = keptPickups;

    // 10. Update VFX arrays (particles, scorch marks, rings, telegraphs, floating texts, lightning, beams, defeat pops)
    const clinkSparks: ParticleSim[] = [];
    for (const pt of sim.particles) {
      pt.x += pt.vx * simDt;
      pt.y += pt.vy * simDt;
      if (pt.shape === 'shell' || pt.shape === 'clip') {
        pt.vy += 450 * simDt;
        if (pt.groundY !== undefined && pt.y >= pt.groundY) {
          pt.y = pt.groundY;
          const b = pt.bounces ?? 0;
          if (b < 2 && Math.abs(pt.vy) > 35) {
            pt.vy = -Math.abs(pt.vy) * 0.45;
            pt.vx *= 0.68;
            pt.rotSpeed *= 0.6;
            pt.bounces = b + 1;
            // Subtle fading brass clink glint on first ground bounce
            if (b === 0 && clinkSparks.length < 4) {
              clinkSparks.push({
                x: pt.x,
                y: pt.groundY,
                vx: pt.vx * 0.35 + (Math.random() - 0.5) * 30,
                vy: -38,
                size: 2.6,
                color: '#FEF9C3',
                alpha: 0.75,
                ttl: 0.12,
                maxTtl: 0.12,
                shape: 'spark',
                rotation: 0,
                rotSpeed: 0,
              });
            }
          } else {
            pt.vy = 0;
            pt.vx *= 0.85;
            pt.rotSpeed = 0;
          }
        }
      } else if (pt.shape === 'splinter' || pt.shape === 'debris') {
        pt.vy += 260 * simDt;
        pt.vx *= Math.exp(-3 * simDt);
      } else if (pt.shape === 'confetti') {
        pt.vy += 170 * simDt;
        pt.vx *= Math.exp(-2.2 * simDt);
      } else if (pt.shape === 'ember') {
        pt.vy -= 42 * simDt;
        pt.vx *= Math.exp(-2.8 * simDt);
      } else if (pt.shape === 'smoke' || pt.shape === 'dust') {
        pt.vx *= Math.exp(-4.2 * simDt);
        pt.vy *= Math.exp(-4.2 * simDt);
      }
      pt.rotation += pt.rotSpeed * simDt;
      pt.ttl -= simDt;
    }
    if (clinkSparks.length > 0) {
      sim.particles.push(...clinkSparks);
    }
    sim.particles = sim.particles.filter((pt) => pt.ttl > 0);
    if (sim.particles.length > 260) {
      sim.particles.splice(0, sim.particles.length - 260);
    }

    for (const sc of sim.scorchMarks) {
      sc.ttl -= simDt;
      if (sc.hotTtl > 0) sc.hotTtl = Math.max(0, sc.hotTtl - simDt);
    }
    sim.scorchMarks = sim.scorchMarks.filter((sc) => sc.ttl > 0);

    for (const r of sim.rings) {
      r.ttl -= simDt;
      const prog = 1 - Math.max(0, r.ttl / Math.max(0.01, r.maxTtl));
      r.radius = r.contract ? r.maxRadius * (1 - prog) : r.maxRadius * prog;
    }
    sim.rings = sim.rings.filter((r) => r.ttl > 0);
    if (sim.rings.length > 28) {
      sim.rings.splice(0, sim.rings.length - 28);
    }

    for (const tz of sim.telegraphs) {
      tz.ttl -= simDt;
    }
    sim.telegraphs = sim.telegraphs.filter((tz) => tz.ttl > 0);

    for (const ft of sim.floatingTexts) {
      if (ft.vx) ft.x += ft.vx * simDt;
      if (ft.gravity) ft.vy += ft.gravity * simDt;
      ft.y += ft.vy * simDt;
      ft.ttl -= simDt;
    }
    sim.floatingTexts = sim.floatingTexts.filter((ft) => ft.ttl > 0);

    for (const arc of sim.lightningArcs) {
      arc.ttl -= simDt;
    }
    sim.lightningArcs = sim.lightningArcs.filter((arc) => arc.ttl > 0);
    if (sim.lightningArcs.length > 16) {
      sim.lightningArcs.splice(0, sim.lightningArcs.length - 16);
    }

    for (const beam of sim.laserBeams) {
      beam.ttl -= simDt;
    }
    sim.laserBeams = sim.laserBeams.filter((beam) => beam.ttl > 0);
    if (sim.laserBeams.length > 12) {
      sim.laserBeams.splice(0, sim.laserBeams.length - 12);
    }

    for (const pop of sim.defeatPops) {
      pop.ttl -= simDt;
    }
    sim.defeatPops = sim.defeatPops.filter((pop) => pop.ttl > 0);

    // 11. Critically-Damped Smooth Follow Camera with Gentle Movement/Aim Look-Ahead & Silky Border Clamping
    const vw = viewSizeRef.current.w;
    const vh = viewSizeRef.current.h;
    const desiredLookX =
      (p.vx / Math.max(1, maxSpeed)) * 42 +
      (p.targetEnemyId ? Math.cos(p.visualAimAngle) * 24 : 0);
    const desiredLookY =
      (p.vy / Math.max(1, maxSpeed)) * 34 +
      (p.targetEnemyId ? Math.sin(p.visualAimAngle) * 20 : 0);
    sim.camLookX = approach(sim.camLookX, desiredLookX, 4.5, simDt);
    sim.camLookY = approach(sim.camLookY, desiredLookY, 4.5, simDt);

    const maxCamX = Math.max(0, arena - vw);
    const maxCamY = Math.max(0, arena - vh);
    const targetCamX = clamp(p.x + sim.camLookX - vw / 2, 0, maxCamX);
    const targetCamY = clamp(p.y + sim.camLookY - vh / 2, 0, maxCamY);

    // Critically damped spring (omega = 9.5/s) -> silky smooth follow with zero overshoot
    const omega = 9.5;
    const f = 1 + 2 * omega * simDt;
    const oo = omega * omega;
    const hoo = simDt * oo;
    const hhoo = simDt * hoo;
    const detInv = 1 / (f + hhoo);
    const newCamX = (f * sim.camX + simDt * sim.camVx + hhoo * targetCamX) * detInv;
    const newCamY = (f * sim.camY + simDt * sim.camVy + hhoo * targetCamY) * detInv;
    sim.camVx = (sim.camVx + hoo * (targetCamX - sim.camX)) * detInv;
    sim.camVy = (sim.camVy + hoo * (targetCamY - sim.camY)) * detInv;
    sim.camX = clamp(newCamX, 0, maxCamX);
    sim.camY = clamp(newCamY, 0, maxCamY);
    sim.shakeIntensity = Math.max(0, sim.shakeIntensity - 34 * simDt);

    // 12. Trigger Level-Up Card Draft Overlay!
    if (levelUpTriggered) {
      gameAudio.playLevelUpStinger();
      setUpgradeChoices(rollUpgradeDraft(p));
    }

    // 13. Throttled HUD & Score State Sync (~12 Hz)
    const now = performance.now();
    if (now - lastHudSyncRef.current > 85 || levelUpTriggered) {
      lastHudSyncRef.current = now;
      const boss = sim.enemies.find((e) => e.kind === 'boss_rat_king');
      setHud({
        hp: Math.ceil(p.hp),
        maxHp: p.maxHp,
        shieldHp: Math.ceil(p.shieldHp),
        maxShieldHp: p.maxShieldHp,
        xp: p.xp,
        xpToNext: p.xpToNext,
        playerLevel: p.playerLevel,
        wave: sim.wave,
        totalWaves:
          gameModeRef.current === 'endless'
            ? 999
            : getConfig('campaignTotalWaves'),
        enemiesRemaining: sim.enemies.length + sim.spawnQueue.length,
        specialCharge: Math.floor(p.specialCharge),
        runCoins: sim.runCoins,
        kills: sim.kills,
        bossHp: boss ? Math.max(0, Math.ceil(boss.hp)) : 0,
        bossMaxHp: boss ? boss.maxHp : 0,
        bossActive: Boolean(boss),
        waveBanner: sim.waveBanner,
        reviveAvailable: !sim.reviveUsed,
        rerollAvailable: !sim.rerollUsed,
        coinBoostUsed: supplyClaimedThisSession,
      });

      if (sim.score !== gameStateRef.current.score) {
        setGameState((prev) => ({...prev, score: sim.score}));
      }
    }
  };

  // --- Main Render ---
  const draw = (ctx: CanvasRenderingContext2D) => {
    const vw = viewSizeRef.current.w;
    const vh = viewSizeRef.current.h;
    prepareCanvas(ctx, vw, vh);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, vw, vh);

    const sim = simRef.current;
    const shakeX =
      sim.shakeIntensity > 0.2
        ? (Math.random() - 0.5) * sim.shakeIntensity * 2
        : 0;
    const shakeY =
      sim.shakeIntensity > 0.2
        ? (Math.random() - 0.5) * sim.shakeIntensity * 2
        : 0;

    if (!playerRendererRef.current || !botRendererRef.current) return;

    const frame = {
      ctx,
      viewW: vw,
      viewH: vh,
      camX: sim.camX + shakeX,
      camY: sim.camY + shakeY,
      arenaSize: getConfig('arenaSize'),
      districtCache: districtCacheRef.current,
      assets,
      playerRenderer: playerRendererRef.current,
      botRenderer: botRendererRef.current,
      player: sim.player,
      weaponId: saveRef.current.equippedWeapon,
      costumeId: saveRef.current.equippedCostume,
      enemies: sim.enemies,
      defeatPops: sim.defeatPops,
      props: sim.props,
      pickups: sim.pickups,
      projectiles: sim.projectiles,
      particles: sim.particles,
      rings: sim.rings,
      telegraphs: sim.telegraphs,
      scorchMarks: sim.scorchMarks,
      floatingTexts: sim.floatingTexts,
      lightningArcs: sim.lightningArcs,
      laserBeams: sim.laserBeams,
      timeSec: sim.timeSec,
    };
    const home = gameStateRef.current.status === 'START';
    if (world3DRef.current) {
      world3DRef.current.draw({
        ...frame,
        camX: sim.player.x + sim.camLookX + shakeX - vw / 2,
        camY: sim.player.y + sim.camLookY + shakeY - vh / 2,
      }, ctx, home);
      return;
    }
    // Render full-bleed Golden-Hour Sunset Abandoned City backdrop on the Home Screen!
    if (home) {
      drawHomeBackdropScene({
        ctx,
        viewW: vw,
        viewH: vh,
        assets,
        playerRenderer: playerRendererRef.current,
        player: sim.player,
        weaponId: saveRef.current.equippedWeapon,
        costumeId: saveRef.current.equippedCostume,
        timeSec: sim.timeSec,
      });
      return;
    }

    drawArenaWorld(frame);
  };

  // --- Ref-Cached Game Loop (never resubscribes on state changes) ---
  const updateRef = useRef(update);
  const drawRef = useRef(draw);
  updateRef.current = update;
  drawRef.current = draw;

  const isGameMenuOpenRef = useRef(isGameMenuOpen);
  isGameMenuOpenRef.current = isGameMenuOpen;
  const isHowToPlayOpenRef = useRef(isHowToPlayOpen);
  isHowToPlayOpenRef.current = isHowToPlayOpen;
  const activeHubModalRef = useRef(activeHubModal);
  activeHubModalRef.current = activeHubModal;

  useEffect(() => {
    let raf = 0;
    const loop = (time: number) => {
      // --- GLOBAL PAUSE LOGIC (Escape toggles Game Menu while keeping status === 'PLAYING') ---
      if (inputRef.current) {
        const cancelPressed = inputRef.current.actions.cancel;
        if (cancelPressed && !lastCancelRef.current) {
          const currentStatus = gameStateRef.current.status;
          if (currentStatus === 'PLAYING') {
            if (isHowToPlayOpenRef.current) {
              setIsHowToPlayOpen(false);
            } else {
              setIsGameMenuOpen((prev) => !prev);
            }
          } else if (currentStatus === 'START') {
            if (activeHubModalRef.current) {
              setActiveHubModal(null);
            } else {
              exitChat({}).catch(() => {});
            }
          } else if (
            ['GAME_OVER', 'VICTORY', 'LEVEL_COMPLETE'].includes(currentStatus)
          ) {
            setGameState((prev) => ({...prev, status: 'START'}));
          }
        }
        lastCancelRef.current = cancelPressed;
      }

      stepperRef.current?.(time, (dt) => updateRef.current(dt));

      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) drawRef.current(ctx);

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // --- Armory / Hero / Missions Handlers ---
  const handleUnlockWeapon = useCallback(
    (id: WeaponId) => {
      const cost = WEAPONS[id].unlockCost;
      if (saveRef.current.coins < cost) {
        gameAudio.playErrorBuzz();
        return;
      }
      gameAudio.playConfirmSelect();
      updateSave((prev) => ({
        ...prev,
        coins: prev.coins - cost,
        unlockedWeapons: prev.unlockedWeapons.includes(id)
          ? prev.unlockedWeapons
          : [...prev.unlockedWeapons, id],
        equippedWeapon: id,
      }));
    },
    [updateSave],
  );

  const handleEquipWeapon = useCallback(
    (id: WeaponId) => {
      gameAudio.playCrispClick();
      updateSave((prev) => ({...prev, equippedWeapon: id}));
    },
    [updateSave],
  );

  const handleUpgradeWeapon = useCallback(
    (id: WeaponId) => {
      const tier = saveRef.current.weaponTiers[id] ?? 1;
      if (tier >= 8) return;
      const cost = 55 + tier * 45;
      if (saveRef.current.coins < cost) {
        gameAudio.playErrorBuzz();
        return;
      }
      gameAudio.playPowerupChime();
      updateSave((prev) => ({
        ...prev,
        coins: prev.coins - cost,
        weaponTiers: {...prev.weaponTiers, [id]: tier + 1},
      }));
    },
    [updateSave],
  );

  const handleUnlockCostume = useCallback(
    (id: CostumeId) => {
      const cost = COSTUMES[id].unlockCost;
      if (saveRef.current.coins < cost) {
        gameAudio.playErrorBuzz();
        return;
      }
      gameAudio.playConfirmSelect();
      updateSave((prev) => ({
        ...prev,
        coins: prev.coins - cost,
        unlockedCostumes: prev.unlockedCostumes.includes(id)
          ? prev.unlockedCostumes
          : [...prev.unlockedCostumes, id],
        equippedCostume: id,
      }));
    },
    [updateSave],
  );

  const handleEquipCostume = useCallback(
    (id: CostumeId) => {
      gameAudio.playCrispClick();
      updateSave((prev) => ({...prev, equippedCostume: id}));
    },
    [updateSave],
  );

  const handleUpgradePermHp = useCallback(() => {
    const lv = saveRef.current.permHpLevel;
    if (lv >= 6) return;
    const cost = 50 + lv * 45;
    if (saveRef.current.coins < cost) {
      gameAudio.playErrorBuzz();
      return;
    }
    gameAudio.playPowerupChime();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      permHpLevel: prev.permHpLevel + 1,
    }));
  }, [updateSave]);

  const handleUpgradePermSpeed = useCallback(() => {
    const lv = saveRef.current.permSpeedLevel;
    if (lv >= 6) return;
    const cost = 50 + lv * 45;
    if (saveRef.current.coins < cost) {
      gameAudio.playErrorBuzz();
      return;
    }
    gameAudio.playPowerupChime();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      permSpeedLevel: prev.permSpeedLevel + 1,
    }));
  }, [updateSave]);

  const handleClaimMission = useCallback(
    (id: string) => {
      const m = MISSIONS_CATALOG.find((x) => x.id === id);
      if (!m || saveRef.current.missions.claimedIds.includes(id)) return;
      if ((saveRef.current.missions[m.statKey] ?? 0) < m.target) return;
      gameAudio.playPowerupChime();
      updateSave((prev) => ({
        ...prev,
        coins: prev.coins + m.rewardCoins,
        missions: {
          ...prev.missions,
          claimedIds: [...prev.missions.claimedIds, id],
        },
      }));
    },
    [updateSave],
  );

  const handleClaimSupplyCrate = useCallback(() => {
    if (supplyClaimedThisSession) return;
    setSupplyClaimedThisSession(true);
    gameAudio.playPowerupChime();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins + 50,
    }));
  }, [supplyClaimedThisSession, updateSave]);

  const claimableMissionCount = useMemo(() => {
    return MISSIONS_CATALOG.filter(
      (m) =>
        !save.missions.claimedIds.includes(m.id) &&
        (save.missions[m.statKey] ?? 0) >= m.target,
    ).length;
  }, [save.missions]);

  const isMusicPlaying =
    gameState.status === 'PLAYING' && !isGameMenuOpen;

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const shieldPct = Math.max(
    0,
    Math.min(100, (hud.shieldHp / Math.max(1, hud.maxShieldHp)) * 100),
  );
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));
  const blastReady = hud.specialCharge >= 100;
  const lowHp = hpPct <= 30;
  const equippedWeapon = WEAPONS[save.equippedWeapon];
  const equippedWeaponTier = save.weaponTiers[save.equippedWeapon] ?? 1;

  // Circular SVG progress ring math for Special Tactical Blast button
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset =
    ringCircumference * (1 - Math.max(0, Math.min(100, hud.specialCharge)) / 100);

  return (
    <div
      className="fixed inset-0 w-screen h-screen overflow-hidden touch-none flex flex-col bg-[#181E27] text-white select-none"
      style={{fontFamily: THEME.fontBody}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bangers&family=Chakra+Petch:wght@600;700&family=Fredoka:wght@500;600;700&family=Rajdhani:wght@600;700&display=swap');

        /* ============================================================
           CAT COMMANDO — premium tactical UI layer
           ============================================================ */
        :root {
          --cc-gold: #FFC93C;
          --cc-amber: #FF9E2C;
          --cc-cyan: #22E5F6;
          --cc-ink: #070C15;
          --cc-glass: rgba(10, 16, 28, 0.9);
        }
        @keyframes ccPanelIn {
          from { opacity: 0; transform: translate3d(0, 16px, 0) scale(0.975); }
          to   { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @keyframes ccShine {
          0%   { transform: translateX(-160%) skewX(-18deg); opacity: 0; }
          12%  { opacity: 1; }
          48%  { transform: translateX(220%) skewX(-18deg); opacity: 0; }
          100% { transform: translateX(220%) skewX(-18deg); opacity: 0; }
        }
        @keyframes ccHpPulse {
          0%, 100% { box-shadow: 0 0 10px -2px rgba(244, 63, 94, 0.45), inset 0 1px 0 rgba(255,255,255,0.08); }
          50%      { box-shadow: 0 0 20px 1px rgba(244, 63, 94, 0.8), inset 0 1px 0 rgba(255,255,255,0.12); }
        }
        @keyframes ccBossSheen {
          0% { transform: translateX(-110%); }
          100% { transform: translateX(210%); }
        }
        @keyframes ccReadyPulse {
          0%, 100% { box-shadow: 0 0 16px rgba(34,229,246,0.35), inset 0 0 12px rgba(34,229,246,0.18); }
          50% { box-shadow: 0 0 34px rgba(34,229,246,0.8), inset 0 0 22px rgba(34,229,246,0.32); }
        }
        @keyframes ccAura {
          0%   { transform: scale(0.92); opacity: 0.85; }
          70%  { transform: scale(1.16); opacity: 0; }
          100% { transform: scale(1.16); opacity: 0; }
        }
        @keyframes ccSpin {
          to { transform: rotate(360deg); }
        }
        @keyframes ccScan {
          0% { transform: translateY(-120%); opacity: 0; }
          25% { opacity: 0.9; }
          100% { transform: translateY(140%); opacity: 0; }
        }
        @keyframes ccFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        @keyframes ccBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }

        /* Shared premium panel shell */
        .cc-panel {
          position: relative;
          isolation: isolate;
          background:
            radial-gradient(140% 90% at 12% -12%, rgba(255,201,60,0.14), transparent 55%),
            radial-gradient(120% 80% at 108% 112%, rgba(34,229,246,0.12), transparent 56%),
            linear-gradient(158deg, rgba(24,34,51,0.97) 0%, rgba(12,18,30,0.975) 52%, rgba(16,14,24,0.98) 100%);
          box-shadow:
            0 30px 70px -24px rgba(0,0,0,0.92),
            0 1px 0 rgba(255,255,255,0.12) inset,
            0 0 0 1px rgba(255,255,255,0.05) inset,
            0 0 48px -18px rgba(255,158,44,0.5);
          animation: ccPanelIn 0.42s cubic-bezier(0.2, 0.85, 0.25, 1) both;
        }
        .cc-panel::before {
          content: '';
          position: absolute;
          inset: 0;
          z-index: -1;
          pointer-events: none;
          border-radius: inherit;
          background-image:
            linear-gradient(rgba(148, 197, 255, 0.035) 1px, transparent 1px),
            linear-gradient(90deg, rgba(148, 197, 255, 0.035) 1px, transparent 1px);
          background-size: 26px 26px;
          mask-image: radial-gradient(120% 90% at 50% 0%, #000 25%, transparent 78%);
          -webkit-mask-image: radial-gradient(120% 90% at 50% 0%, #000 25%, transparent 78%);
        }
        .cc-panel::after {
          content: '';
          position: absolute;
          inset: 0;
          z-index: -1;
          pointer-events: none;
          border-radius: inherit;
          background: repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0 1px, transparent 1px 3px);
          opacity: 0.22;
        }

        .cc-title-grad {
          background: linear-gradient(180deg, #FFF8E1 0%, #FFE08A 34%, #FFB13C 64%, #C2570B 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          filter:
            drop-shadow(0 3px 0 rgba(6, 9, 15, 0.95))
            drop-shadow(0 0 24px rgba(255, 158, 44, 0.34));
        }
        .cc-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          color: #7DD3FC;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.34em;
          text-transform: uppercase;
        }
        .cc-live-dot {
          width: 6px;
          height: 6px;
          border-radius: 9999px;
          background: #22E5F6;
          box-shadow: 0 0 10px #22E5F6;
          animation: ccBlink 1.7s ease-in-out infinite;
        }
        .cc-coin-chip {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.3rem 0.7rem;
          border-radius: 9999px;
          background: linear-gradient(180deg, rgba(255, 211, 92, 0.22), rgba(255, 158, 44, 0.08));
          border: 1px solid rgba(255, 201, 60, 0.6);
          color: #FFE6A0;
          font-weight: 800;
          letter-spacing: 0.1em;
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.16), 0 0 18px -8px rgba(255, 201, 60, 0.8);
          overflow: hidden;
          white-space: nowrap;
        }
        .cc-coin-chip::after {
          content: '';
          position: absolute;
          top: -60%;
          bottom: -60%;
          width: 38%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent);
          transform: translateX(-160%) skewX(-18deg);
          animation: ccShine 5.5s ease-in-out infinite;
        }

        /* Mode selector cards */
        .cc-mode-card {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.18rem;
          min-height: 58px;
          padding: 0.35rem 0.2rem;
          border-radius: 14px;
          border: 1px solid rgba(148, 163, 184, 0.26);
          background: linear-gradient(180deg, rgba(30, 41, 59, 0.86), rgba(13, 20, 33, 0.92));
          color: #CBD5E1;
          transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease, background 0.16s ease;
          overflow: hidden;
        }
        .cc-mode-card:hover { transform: translateY(-2px); border-color: rgba(255, 201, 60, 0.55); color: #fff; }
        .cc-mode-card.is-active {
          background: linear-gradient(165deg, rgba(255, 158, 44, 0.38), rgba(120, 53, 15, 0.24) 55%, rgba(13, 20, 33, 0.94));
          border-color: #FFD275;
          color: #FFF7E0;
          box-shadow: 0 0 0 1px rgba(255, 210, 117, 0.32) inset, 0 12px 24px -14px rgba(255, 158, 44, 0.9);
        }
        .cc-mode-card.is-active::after {
          content: '';
          position: absolute;
          left: 16%;
          right: 16%;
          bottom: 0;
          height: 2px;
          background: linear-gradient(90deg, transparent, #FFD275, transparent);
        }
        .cc-mode-card svg { filter: drop-shadow(0 0 8px rgba(255, 201, 60, 0.35)); }
        .cc-mode-label { font-size: 10px; font-weight: 800; letter-spacing: 0.1em; line-height: 1.1; }
        .cc-mode-sub { font-size: 8px; letter-spacing: 0.14em; color: #94A3B8; text-transform: uppercase; }
        .cc-mode-card.is-active .cc-mode-sub { color: #FFE6A0; }

        /* Primary CTA */
        .cc-cta {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.6rem;
          width: 100%;
          min-height: 52px;
          padding: 0.7rem 1.1rem;
          border-radius: 16px;
          border: 1px solid #FFF2C2;
          background: linear-gradient(180deg, #FFE897 0%, #FFD25E 38%, #F5A623 74%, #E0820F 100%);
          color: #1A1104;
          font-weight: 900;
          letter-spacing: 0.06em;
          text-shadow: 0 1px 0 rgba(255, 255, 255, 0.35);
          box-shadow:
            0 6px 0 #8A3D07,
            0 20px 34px -14px rgba(255, 158, 44, 0.85),
            inset 0 1px 0 rgba(255, 255, 255, 0.8),
            inset 0 -6px 14px rgba(146, 64, 14, 0.35);
          transition: transform 0.12s ease, box-shadow 0.12s ease, filter 0.12s ease;
          overflow: hidden;
        }
        .cc-cta:hover { filter: brightness(1.045); }
        .cc-cta:active {
          transform: translateY(3px);
          box-shadow: 0 3px 0 #8A3D07, 0 10px 22px -14px rgba(255, 158, 44, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.75);
        }
        .cc-cta::after {
          content: '';
          position: absolute;
          top: -50%;
          bottom: -50%;
          width: 34%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.75), transparent);
          transform: translateX(-160%) skewX(-18deg);
          animation: ccShine 3.9s ease-in-out infinite;
          pointer-events: none;
        }
        .cc-cta > * { position: relative; z-index: 1; }

        /* Secondary hub buttons */
        .cc-hub-btn {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          min-height: 48px;
          padding: 0.4rem 0.5rem;
          border-radius: 14px;
          border: 1px solid rgba(148, 163, 184, 0.26);
          background: linear-gradient(180deg, rgba(30, 41, 59, 0.92), rgba(13, 20, 33, 0.95));
          color: #E2E8F0;
          font-weight: 700;
          transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
          overflow: hidden;
        }
        .cc-hub-btn:hover {
          transform: translateY(-2px);
          border-color: var(--cc-accent, rgba(255, 201, 60, 0.6));
          box-shadow: 0 12px 22px -16px var(--cc-accent, rgba(255, 201, 60, 0.8)), inset 0 1px 0 rgba(255, 255, 255, 0.08);
        }
        .cc-hub-btn svg { color: var(--cc-accent, #FFC93C); filter: drop-shadow(0 0 6px rgba(255, 201, 60, 0.25)); }
        .cc-hub-btn small { display: block; font-size: 8px; letter-spacing: 0.12em; color: #94A3B8; text-transform: uppercase; }

        .cc-stat-strip {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
          padding: 0.45rem 0.65rem;
          border-radius: 12px;
          border: 1px solid rgba(148, 163, 184, 0.18);
          background: rgba(5, 9, 16, 0.55);
          color: #94A3B8;
          font-size: 10px;
          letter-spacing: 0.05em;
        }
        .cc-stat-strip b { color: #E2E8F0; font-variant-numeric: tabular-nums; }

        /* In-game HUD */
        .cc-header {
          background: linear-gradient(180deg, rgba(7, 12, 21, 0.95) 0%, rgba(10, 16, 28, 0.82) 100%);
          border-bottom: 1px solid rgba(34, 229, 246, 0.22);
          box-shadow: 0 12px 34px -20px rgba(0, 0, 0, 0.95), inset 0 1px 0 rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(14px) saturate(1.25);
        }
        .cc-chip {
          border-radius: 9px;
          border: 1px solid rgba(100, 116, 139, 0.32);
          background: linear-gradient(180deg, rgba(22, 32, 48, 0.88), rgba(8, 13, 23, 0.92));
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 4px 12px -8px rgba(0, 0, 0, 0.8);
        }
        .cc-chip-danger {
          border-color: rgba(244, 63, 94, 0.78) !important;
          animation: ccHpPulse 1.15s ease-in-out infinite;
        }
        .cc-bar {
          position: relative;
          border-radius: 3px;
          background: linear-gradient(180deg, #04080F, #0C1524);
          box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.95), 0 0 0 1px rgba(2, 6, 14, 0.9);
          overflow: hidden;
        }
        .cc-bar-fill {
          position: relative;
          height: 100%;
          border-radius: 2px;
          background: linear-gradient(180deg, #A7F3D0 0%, #34D399 38%, #059669 100%);
          box-shadow: 0 0 12px rgba(52, 211, 153, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.55);
          transition: width 0.15s ease;
        }
        .cc-bar-fill.is-low {
          background: linear-gradient(180deg, #FDA4AF 0%, #F43F5E 42%, #9F1239 100%);
          box-shadow: 0 0 16px rgba(244, 63, 94, 0.75), inset 0 1px 0 rgba(255, 255, 255, 0.5);
        }
        .cc-bar-trail {
          position: absolute;
          inset: 0 auto 0 0;
          background: linear-gradient(90deg, #F59E0B, #FB7185);
          transition: width 0.5s ease-out;
          opacity: 0.85;
        }
        .cc-bar-shield {
          position: absolute;
          inset: 0 auto 0 0;
          background: linear-gradient(180deg, rgba(186, 230, 253, 0.95), rgba(56, 189, 248, 0.7));
          border-right: 1px solid rgba(224, 242, 254, 0.9);
          box-shadow: 0 0 10px rgba(56, 189, 248, 0.7);
        }
        .cc-bar-sheen {
          position: absolute;
          inset: 0;
          pointer-events: none;
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.38), transparent 46%, rgba(0, 0, 0, 0.22));
          mix-blend-mode: overlay;
        }
        .cc-bar-ticks {
          position: absolute;
          inset: 0;
          pointer-events: none;
          opacity: 0.45;
          background-image: repeating-linear-gradient(90deg, transparent 0 8px, rgba(2, 6, 14, 0.75) 8px 9px);
        }
        .cc-xp-track {
          position: relative;
          border-radius: 9999px;
          background: linear-gradient(180deg, #03131A, #062430);
          box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.9), 0 0 0 1px rgba(34, 229, 246, 0.18);
          overflow: hidden;
        }
        .cc-xp-fill {
          height: 100%;
          border-radius: 9999px;
          background: linear-gradient(90deg, #0EA5E9, #22E5F6 55%, #A5F3FC);
          box-shadow: 0 0 10px rgba(34, 229, 246, 0.75);
          transition: width 0.15s ease;
        }
        .cc-menu-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          min-height: 34px;
          padding: 0.28rem 0.6rem;
          border-radius: 9px;
          border: 1px solid rgba(255, 201, 60, 0.55);
          background: linear-gradient(180deg, rgba(30, 41, 59, 0.95), rgba(10, 15, 25, 0.95));
          color: #FFD275;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 0 16px -8px rgba(255, 201, 60, 0.8);
          transition: transform 0.12s ease, border-color 0.12s ease;
        }
        .cc-menu-btn:hover { transform: translateY(-1px); border-color: #FFE08A; }

        .cc-bossbar {
          background: linear-gradient(180deg, rgba(20, 6, 12, 0.92), rgba(8, 6, 14, 0.86));
          border-bottom: 1px solid rgba(244, 63, 94, 0.4);
          box-shadow: 0 10px 26px -20px rgba(0, 0, 0, 0.9), inset 0 1px 0 rgba(255, 255, 255, 0.04);
          backdrop-filter: blur(12px);
        }
        .cc-boss-track {
          position: relative;
          border-radius: 3px;
          background: linear-gradient(180deg, #150407, #2A0910);
          box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.95), 0 0 0 1px rgba(244, 63, 94, 0.45);
          overflow: hidden;
        }
        .cc-boss-fill {
          position: relative;
          height: 100%;
          border-radius: 2px;
          background: linear-gradient(90deg, #9F1239, #EF4444 48%, #F59E0B 100%);
          box-shadow: 0 0 16px rgba(239, 68, 68, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.35);
          transition: width 0.2s ease;
          overflow: hidden;
        }
        .cc-boss-fill::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.42), transparent);
          animation: ccBossSheen 2.6s linear infinite;
        }
        .cc-boss-ticks {
          position: absolute;
          inset: 0;
          pointer-events: none;
          opacity: 0.3;
          background-image: repeating-linear-gradient(90deg, transparent 0 22px, rgba(255, 255, 255, 0.6) 22px 23px);
        }

        .cc-banner {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 0.35rem 1.5rem 0.45rem;
          border-radius: 9999px;
          border: 1px solid rgba(255, 201, 60, 0.55);
          background: linear-gradient(180deg, rgba(8, 13, 22, 0.94), rgba(23, 15, 8, 0.92));
          box-shadow: 0 0 34px -10px rgba(255, 158, 44, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.08);
          overflow: hidden;
        }
        .cc-banner::before,
        .cc-banner::after {
          content: '';
          position: absolute;
          top: 50%;
          width: 34px;
          height: 1px;
          background: linear-gradient(90deg, transparent, #FFD275);
        }
        .cc-banner::before { left: 6px; }
        .cc-banner::after { right: 6px; transform: rotate(180deg); }
        .cc-banner-kicker {
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 0.36em;
          color: #67E8F9;
          text-transform: uppercase;
          line-height: 1;
        }

        .cc-special-btn {
          border: 1px solid rgba(34, 229, 246, 0.38);
          background: radial-gradient(circle at 50% 28%, rgba(34, 229, 246, 0.24), rgba(2, 8, 18, 0.94) 68%);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 12px 28px -14px rgba(0, 0, 0, 0.95), inset 0 0 18px rgba(34, 229, 246, 0.08);
          transition: transform 0.12s ease, box-shadow 0.2s ease, border-color 0.2s ease;
        }
        .cc-special-btn.is-ready {
          border-color: #A5F3FC;
          animation: ccReadyPulse 1.8s ease-in-out infinite;
        }
        .cc-special-btn:active { transform: scale(0.94); }
        .cc-blast-aura {
          position: absolute;
          inset: -9px;
          border-radius: 9999px;
          border: 1px solid rgba(103, 232, 249, 0.6);
          box-shadow: 0 0 26px rgba(34, 229, 246, 0.45), inset 0 0 24px rgba(34, 229, 246, 0.18);
          animation: ccAura 2.2s ease-out infinite;
          pointer-events: none;
        }

        /* Upgrade cards */
        .cc-card {
          position: relative;
          border-radius: 16px;
          border: 1px solid var(--cc-accent, #22E5F6);
          background:
            radial-gradient(120% 100% at 50% 0%, rgba(255, 255, 255, 0.07), transparent 58%),
            linear-gradient(180deg, rgba(24, 34, 52, 0.96), rgba(8, 13, 23, 0.98));
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 16px 32px -24px #000;
          overflow: hidden;
          transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
        }
        .cc-card::before {
          content: '';
          position: absolute;
          inset: 0;
          pointer-events: none;
          background: radial-gradient(90% 70% at 50% 110%, var(--cc-accent, #22E5F6), transparent 62%);
          opacity: 0.16;
        }
        .cc-card::after {
          content: '';
          position: absolute;
          top: -70%;
          bottom: -70%;
          width: 40%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.22), transparent);
          transform: translateX(-180%) skewX(-18deg);
          pointer-events: none;
          transition: transform 0.5s ease;
        }
        .cc-card:hover {
          transform: translateY(-4px) scale(1.012);
          box-shadow: 0 24px 40px -24px var(--cc-accent, #22E5F6), inset 0 1px 0 rgba(255, 255, 255, 0.12);
        }
        .cc-card:hover::after { transform: translateX(260%) skewX(-18deg); }
        .cc-card > * { position: relative; z-index: 1; }

        .cc-icon-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 34px;
          height: 34px;
          border-radius: 11px;
          border: 1px solid rgba(255, 255, 255, 0.18);
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.02));
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16);
          color: var(--cc-accent, #FFC93C);
        }

        /* Loading state */
        .cc-loader { position: relative; width: 84px; height: 84px; }
        .cc-loader::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: 9999px;
          border: 2px solid rgba(34, 229, 246, 0.16);
          border-top-color: #22E5F6;
          border-right-color: rgba(255, 201, 60, 0.85);
          animation: ccSpin 1.5s linear infinite;
          box-shadow: 0 0 22px rgba(34, 229, 246, 0.25);
        }
        .cc-loader::after {
          content: '';
          position: absolute;
          inset: 16px;
          border-radius: 9999px;
          border: 1px solid rgba(255, 201, 60, 0.45);
          background: radial-gradient(circle, rgba(255, 201, 60, 0.18), transparent 70%);
          animation: ccBlink 1.2s ease-in-out infinite;
        }
        .cc-loader-scan {
          position: absolute;
          inset: 8px;
          border-radius: 9999px;
          overflow: hidden;
        }
        .cc-loader-scan::after {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          height: 30%;
          background: linear-gradient(180deg, transparent, rgba(34, 229, 246, 0.45), transparent);
          animation: ccScan 1.8s ease-in-out infinite;
        }

        @media (max-height: 450px) {
          .cc-mode-card { min-height: 40px; padding: 0.22rem 0.2rem; }
          .cc-mode-sub { display: none; }
          .cc-cta { min-height: 46px; padding: 0.5rem 1rem; }
        }

        @media (prefers-reduced-motion: reduce) {
          .cc-panel, .cc-cta::after, .cc-coin-chip::after, .cc-loader::before,
          .cc-loader::after, .cc-loader-scan::after, .cc-live-dot,
          .cc-boss-fill::after, .cc-special-btn.is-ready, .cc-blast-aura {
            animation: none !important;
          }
        }
      `}</style>

      {!assetsReady && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#070C15] text-amber-300 gap-5 overflow-hidden">
          <div className="absolute inset-0 opacity-60 pointer-events-none"
            style={{
              background:
                'radial-gradient(120% 90% at 50% 0%, rgba(255,158,44,0.16), transparent 60%), radial-gradient(90% 80% at 50% 110%, rgba(34,229,246,0.12), transparent 60%)',
            }}
          />
          <div className="cc-loader">
            <div className="cc-loader-scan" />
          </div>
          <div className="flex flex-col items-center gap-1.5 relative z-10">
            <div
              className="text-4xl sm:text-5xl tracking-[0.18em] cc-title-grad"
              style={{fontFamily: THEME.fontDisplay}}>
              CAT COMMANDO
            </div>
            <div className="cc-eyebrow">
              <span className="cc-live-dot" /> Loading Tactical Gear
            </div>
          </div>
          <div className="w-48 h-1 rounded-full bg-slate-900 border border-slate-800 overflow-hidden relative z-10">
            <div className="cc-xp-fill" style={{width: '64%'}} />
          </div>
        </div>
      )}

      <BackgroundMusic
        url={BACKGROUND_MUSIC_URL}
        isPlaying={isMusicPlaying}
        isMuted={musicMuted}
        volume={getConfig('defaultMusicVolume')}
      />

      {/* Premium Tactical Military Top HUD Header (<= 56px landscape, max 2 compact rows portrait, 0px overflow at 360px) */}
      {gameState.status === 'PLAYING' && (
        <header
          className="cc-header w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 px-2 sm:px-3 py-1.5 z-20 shrink-0"
          style={{fontFamily: THEME.fontHud}}>
          <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
            {/* Modern Tactical Health Bar with Smooth Trailing Damage Catchup Bar & Low-HP Pulse */}
            <div
              className={`cc-chip ${lowHp ? 'cc-chip-danger' : ''} flex items-center gap-1.5 px-1.5 py-0.5 shrink-0`}>
              <Heart
                size={12}
                className={`${lowHp ? 'text-rose-500 animate-pulse' : 'text-emerald-400'} shrink-0`}
              />
              <div className="cc-bar w-14 sm:w-28 h-3">
                {/* Delayed animated trailing damage catchup bar */}
                <div className="cc-bar-trail" style={{width: `${trailHpPct}%`}} />
                {/* Crisp current HP fill */}
                <div
                  className={`cc-bar-fill ${lowHp ? 'is-low' : ''}`}
                  style={{width: `${hpPct}%`}}
                />
                {/* Energy Shield overlay bar */}
                {hud.shieldHp > 0 && (
                  <div className="cc-bar-shield" style={{width: `${shieldPct}%`}} />
                )}
                <div className="cc-bar-sheen" />
                <div className="cc-bar-ticks" />
              </div>
              <span className="text-[10px] sm:text-xs font-bold tabular-nums tracking-wide whitespace-nowrap text-slate-100">
                {hud.hp}/{hud.maxHp}
              </span>
            </div>

            {/* Bold LVL Badge, Slim Cyan XP Gauge & WAVE Tactical Readout */}
            <div className="cc-chip flex items-center gap-1 px-1.5 py-0.5 text-[10px] sm:text-xs font-bold whitespace-nowrap">
              <span
                className={`px-1 py-0 rounded-sm bg-cyan-500/20 border border-cyan-400/60 text-cyan-300 tracking-wider transition-all duration-150 ${
                  levelBump
                    ? 'scale-125 text-amber-300 border-amber-300 shadow-[0_0_12px_rgba(255,201,60,0.7)]'
                    : 'scale-100'
                }`}>
                LV{hud.playerLevel}
              </span>
              <div className="cc-xp-track w-8 sm:w-14 h-1.5">
                <div className="cc-xp-fill" style={{width: `${xpPct}%`}} />
              </div>
              <span className="text-slate-600">|</span>
              <span className="text-amber-300 tracking-wider tabular-nums">
                {gameMode === 'endless'
                  ? `W${hud.wave}`
                  : `W${hud.wave}/${hud.totalWaves}`}
              </span>
            </div>

            {/* Equipped Weapon Tactical Badge (Icon + Name/Tier in top bar, 0px touch overlap) */}
            <div className="cc-chip flex items-center gap-1 px-1.5 py-0.5 text-[10px] sm:text-xs font-bold whitespace-nowrap">
              <img
                src={`assets/images/${equippedWeapon.assetKey}.png`}
                alt={equippedWeapon.name}
                className="w-5 h-3.5 sm:w-6 sm:h-4 object-contain shrink-0 drop-shadow-[0_0_6px_rgba(255,201,60,0.45)]"
              />
              <span className="text-slate-200 tracking-wide uppercase max-[480px]:hidden">
                {equippedWeapon.name.split(' ').slice(-1)[0]}
              </span>
              <span className="px-1 rounded-sm bg-amber-400/20 text-amber-300 text-[9px] sm:text-[10px] leading-tight">
                T{equippedWeaponTier}
              </span>
            </div>

            {/* Clean Score / Eliminations / Coins Tactical Counters */}
            <div className="cc-chip flex items-center gap-1.5 px-1.5 py-0.5 text-[10px] sm:text-xs font-bold tabular-nums whitespace-nowrap">
              <span className="text-white">{gameState.score}</span>
              <span className="text-slate-500 text-[9px] max-[400px]:hidden">PTS</span>
              <span className="text-slate-600 max-[400px]:hidden">·</span>
              <span className="text-rose-300 max-[400px]:hidden">
                {hud.kills} KO
              </span>
              <span className="text-slate-600">·</span>
              <span
                className={`inline-block text-amber-300 transition-transform duration-150 ${
                  coinBump ? 'scale-125 text-yellow-200' : 'scale-100'
                }`}>
                {save.coins}c
              </span>
            </div>
          </div>

          {/* Top-right reserved EXCLUSIVELY for persistent Menu button */}
          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              setIsGameMenuOpen(true);
            }}
            aria-label="Open Game Menu"
            className="cc-menu-btn shrink-0 mr-0.5">
            <Menu size={14} />
            <span>Menu</span>
          </button>
        </header>
      )}

      {/* Boss Health Bar (sleek tactical crimson strip directly beneath header) */}
      {gameState.status === 'PLAYING' && hud.bossActive && (
        <div
          className="cc-bossbar w-full px-3 py-1 flex items-center justify-center gap-2 z-10 shrink-0 pointer-events-none"
          style={{fontFamily: THEME.fontHud}}>
          <span className="text-[11px] sm:text-xs font-bold tracking-widest text-rose-400 uppercase whitespace-nowrap drop-shadow-[0_0_8px_rgba(244,63,94,0.6)]">
            TARGET // GIANT RAT KING
          </span>
          <div className="cc-boss-track flex-1 max-w-md h-2.5">
            <div
              className="cc-boss-fill"
              style={{
                width: `${Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))}%`,
              }}
            />
            <div className="cc-boss-ticks" />
          </div>
          <span className="text-[10px] font-bold tabular-nums text-rose-200 whitespace-nowrap">
            {hud.bossHp}
          </span>
        </div>
      )}

      {/* Full-Viewport Responsive Game Stage */}
      <div
        ref={stageRef}
        className="flex-1 w-full min-h-0 relative flex items-center justify-center bg-[#181E27]">
        {assetsReady && (
          <>
            <canvas ref={worldCanvasRef} aria-hidden="true" className="absolute inset-0 w-full h-full block pointer-events-none" />
            <canvas ref={canvasRef} aria-label="Cat Commando game arena" className="relative w-full h-full block" />
          </>
        )}

        {/* Standalone Post-Start Ready / Wave Banner (pointer-events-none, auto-fades) */}
        {gameState.status === 'PLAYING' && (readyCountdown || hud.waveBanner) && (
          <div className="absolute top-4 inset-x-0 flex justify-center pointer-events-none z-20 px-4">
            <div className="cc-banner shadow-2xl">
              <span className="cc-banner-kicker">
                {readyCountdown ? 'DEPLOYING OPERATIVE' : 'INCOMING WAVE'}
              </span>
              <span
                className="text-lg sm:text-2xl tracking-widest text-amber-300"
                style={{fontFamily: THEME.fontDisplay}}>
                {readyCountdown ?? hud.waveBanner}
              </span>
            </div>
          </div>
        )}

        {/* Desktop-only Special Blast Ability Button with Circular SVG Progress Ring (gated strictly on !showTouchControls) */}
        {gameState.status === 'PLAYING' && !showTouchControls && (
          <div
            className="absolute bottom-4 right-4 pointer-events-none z-20 flex flex-col items-center gap-1"
            style={{fontFamily: THEME.fontHud}}>
            <button
              type="button"
              onClick={() => triggerTacticalBlast(simRef.current)}
              aria-label="Trigger Tactical Blast"
              className={`cc-special-btn pointer-events-auto relative w-16 h-16 rounded-full flex flex-col items-center justify-center shadow-2xl active:scale-95 ${
                blastReady ? 'is-ready' : ''
              }`}>
              {blastReady && <span className="cc-blast-aura" />}
              <svg
                viewBox="0 0 60 60"
                className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
                <circle
                  cx="30"
                  cy="30"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(51, 65, 85, 0.7)"
                  strokeWidth="4"
                />
                <circle
                  cx="30"
                  cy="30"
                  r={ringRadius}
                  fill="none"
                  stroke={blastReady ? '#67E8F9' : '#22E5F6'}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                  className="transition-[stroke-dashoffset] duration-150"
                />
              </svg>
              <Zap
                size={18}
                className={blastReady ? 'text-cyan-200 animate-pulse' : 'text-cyan-400/90'}
              />
              <span
                className={`text-[10px] font-bold leading-none mt-0.5 tabular-nums tracking-wider ${
                  blastReady ? 'text-cyan-200' : 'text-slate-200'
                }`}>
                {blastReady ? 'READY' : `${hud.specialCharge}%`}
              </span>
            </button>
            <span className="px-1.5 py-0.5 rounded bg-slate-950/75 border border-slate-700/80 text-[9px] font-bold tracking-widest text-slate-300">
              SPACE
            </span>
          </div>
        )}
      </div>

      {/* Multi-Touch Controls (Siblings outside canvas, safe margins left-8/right-8, gated strictly on showTouchControls) */}
      {showTouchControls &&
        gameState.status === 'PLAYING' &&
        !isGameMenuOpen &&
        !isHowToPlayOpen &&
        !upgradeChoices &&
        !isRevivePromptOpen && (
          <div className="absolute inset-0 z-30 pointer-events-none">
            <FloatingStick
              touch={touchRef}
              radius={getConfig('stickRadiusPx')}
              axis="xy"
              className="left-8 w-[calc(50%-40px)] max-w-[230px] h-[45%] max-h-[200px] min-h-[120px]"
              style={{
                bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))',
              }}
            />

            <div
              className="absolute right-8 flex flex-wrap justify-end items-end gap-3 max-w-[calc(50%-40px)]"
              style={{
                bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))',
                fontFamily: THEME.fontHud,
              }}>
              <TapButton
                touch={touchRef}
                name="special"
                className={`cc-special-btn relative w-16 h-16 sm:w-20 sm:h-20 min-w-[48px] min-h-[48px] rounded-full font-black text-xs flex flex-col items-center justify-center shadow-2xl ${
                  blastReady ? 'is-ready' : ''
                }`}>
                {blastReady && <span className="cc-blast-aura" />}
                <svg
                  viewBox="0 0 60 60"
                  className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
                  <circle
                    cx="30"
                    cy="30"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(51, 65, 85, 0.75)"
                    strokeWidth="4.2"
                  />
                  <circle
                    cx="30"
                    cy="30"
                    r={ringRadius}
                    fill="none"
                    stroke={blastReady ? '#A5F3FC' : '#22E5F6'}
                    strokeWidth="4.6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringDashOffset}
                    className="transition-[stroke-dashoffset] duration-150"
                  />
                </svg>
                <Zap size={20} className={blastReady ? 'text-cyan-200' : 'text-cyan-400'} />
                <span className="leading-none mt-0.5 text-[10px] tracking-wider tabular-nums">
                  {blastReady ? 'BLAST!' : `${hud.specialCharge}%`}
                </span>
              </TapButton>
            </div>
          </div>
        )}

      {/* START HOME HUB (Mounted at root; primary PLAY CTA always above secondary buttons; fits 800x360!) */}
      {gameState.status === 'START' && !autoStartPending && assetsReady && (
        <MenuOverlay
          tone="neutral"
          zIndex={40}
          backdropClassName="bg-gradient-to-b from-slate-950/35 via-slate-950/15 to-slate-950/55">
          <div className="cc-panel w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center border border-amber-400/60 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 text-white">
            <div className="w-full flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded-md bg-orange-500 text-slate-950 font-black text-[10px] tracking-wider shadow-[0_0_14px_-4px_rgba(249,115,22,0.9)]">
                  {WEAPONS[save.equippedWeapon].name.toUpperCase()}
                </span>
              </div>
              <span className="cc-coin-chip text-xs">
                <Coins size={12} />
                {save.coins}
              </span>
            </div>

            <div className="w-full flex flex-col items-center gap-1">
              <span className="cc-eyebrow">
                <span className="cc-live-dot" /> Tactical Operations
              </span>
              <h1
                className="cc-title-grad text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl tracking-wider text-center leading-none"
                style={{fontFamily: THEME.fontDisplay}}>
                CAT COMMANDO
              </h1>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 text-center line-clamp-2 [@media(max-height:450px)]:hidden">
              Command an armed cartoon cat across the Abandoned City, draft wild upgrades, and topple the Giant Rat King!
            </p>

            {/* Mode Selector Pills */}
            <div className="w-full grid grid-cols-3 gap-1.5">
              {(
                [
                  ['campaign', 'CAMPAIGN', '3 ZONES'],
                  ['endless', 'ENDLESS', 'SURVIVE'],
                  ['boss', 'BOSS RUSH', 'ARENA'],
                ] as const
              ).map(([mId, label, sub]) => (
                <button
                  key={mId}
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setGameMode(mId);
                  }}
                  className={`cc-mode-card ${gameMode === mId ? 'is-active' : ''}`}>
                  <span className="cc-mode-label">{label}</span>
                  <span className="cc-mode-sub">{sub}</span>
                </button>
              ))}
            </div>

            {/* Primary START CTA always above secondary buttons */}
            <button
              type="button"
              onClick={() => {
                if (gameMode === 'campaign') initGame();
                else startRun(1, 0, gameMode);
              }}
              autoFocus
              data-testid="start-button"
              className="cc-cta mt-0.5">
              <Play size={20} className="fill-current" />
              <span className="text-lg [@media(max-height:450px)]:text-base tracking-wide">
                PLAY{' '}
                {gameMode === 'campaign'
                  ? 'CAMPAIGN'
                  : gameMode === 'endless'
                    ? 'ENDLESS'
                    : 'BOSS'}
              </span>
              <ArrowRight size={18} />
            </button>

            {/* Hub Modals Grid (Armory, Hero, Missions, How to Play) */}
            <div className="w-full grid grid-cols-2 [@media(max-height:450px)]:grid-cols-4 gap-2 [@media(max-height:450px)]:gap-1.5">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setActiveHubModal('armory');
                }}
                style={{'--cc-accent': '#FFC93C'} as React.CSSProperties}
                className="cc-hub-btn flex-col gap-0.5">
                <Zap size={16} />
                <span>Armory</span>
                <small>Weapons</small>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setActiveHubModal('hero');
                }}
                style={{'--cc-accent': '#22E5F6'} as React.CSSProperties}
                className="cc-hub-btn flex-col gap-0.5">
                <Shield size={16} />
                <span>Hero</span>
                <small>Costumes</small>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setActiveHubModal('missions');
                }}
                style={{'--cc-accent': '#34D399'} as React.CSSProperties}
                className="cc-hub-btn flex-col gap-0.5 relative">
                <Trophy size={16} />
                <span>Missions</span>
                <small>Rewards</small>
                {claimableMissionCount > 0 && (
                  <span className="absolute top-1 right-1 px-1.5 py-0.2 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-black shadow-[0_0_12px_rgba(52,211,153,0.9)]">
                    {claimableMissionCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setActiveHubModal('howtoplay');
                }}
                style={{'--cc-accent': '#94A3B8'} as React.CSSProperties}
                className="cc-hub-btn flex-col gap-0.5">
                <HelpCircle size={16} />
                <span>Guide</span>
                <small>Controls</small>
              </button>
            </div>

            {/* Compact best stats footer (hidden on short landscape) */}
            <div className="cc-stat-strip w-full [@media(max-height:450px)]:hidden">
              <span className="flex items-center gap-1">
                <Activity size={12} className="text-amber-300" />
                Best Score <b>{save.bestScore}</b>
              </span>
              <span className="flex items-center gap-1">
                <Gamepad size={12} className="text-cyan-300" />
                {isMobile ? 'Stick + Auto-Fire' : 'WASD + Space'}
              </span>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* Hub Modals */}
      {activeHubModal === 'armory' && (
        <ArmoryModal
          save={save}
          onUnlockWeapon={handleUnlockWeapon}
          onEquipWeapon={handleEquipWeapon}
          onUpgradeWeapon={handleUpgradeWeapon}
          onClose={() => setActiveHubModal(null)}
        />
      )}

      {activeHubModal === 'hero' && (
        <HeroModal
          save={save}
          onUnlockCostume={handleUnlockCostume}
          onEquipCostume={handleEquipCostume}
          onUpgradePermHp={handleUpgradePermHp}
          onUpgradePermSpeed={handleUpgradePermSpeed}
          onClose={() => setActiveHubModal(null)}
        />
      )}

      {activeHubModal === 'missions' && (
        <MissionsModal
          save={save}
          onClaimMission={handleClaimMission}
          onClaimSupplyCrate={handleClaimSupplyCrate}
          supplyClaimedThisSession={supplyClaimedThisSession}
          onClose={() => setActiveHubModal(null)}
        />
      )}

      {activeHubModal === 'howtoplay' && (
        <HowToPlayModal onClose={() => setActiveHubModal(null)} />
      )}

      {/* Level-Up Roguelite Card Draft */}
      {gameState.status === 'PLAYING' && upgradeChoices && !isGameMenuOpen && (
        <UpgradeDraftModal
          cards={upgradeChoices}
          currentStacks={simRef.current.player.upgrades}
          playerLevel={simRef.current.player.playerLevel}
          rerollAvailable={!simRef.current.rerollUsed}
          onPickCard={handlePickUpgrade}
          onReroll={handleRerollUpgrades}
        />
      )}

      {/* Free Tactical Revive Prompt (once per run) */}
      {gameState.status === 'PLAYING' && isRevivePromptOpen && !isGameMenuOpen && (
        <ReviveModal
          onAcceptRevive={handleAcceptRevive}
          onDeclineRevive={handleDeclineRevive}
        />
      )}

      {/* Pause / Game Menu Overlay (Does NOT change gameState.status from 'PLAYING') */}
      {gameState.status === 'PLAYING' && isGameMenuOpen && (
        <GameMenuModal
          sfxMuted={sfxMuted}
          musicMuted={musicMuted}
          assistOn={assistOn}
          hapticsEnabled={save.hapticsEnabled}
          onResume={() => {
            gameAudio.playCrispClick();
            setIsGameMenuOpen(false);
            setIsHowToPlayOpen(false);
          }}
          onTryAgain={() => {
            setIsGameMenuOpen(false);
            setIsHowToPlayOpen(false);
            startRun(gameStateRef.current.level, levelStartScoreRef.current);
          }}
          onToggleSfx={() => {
            const nextMuted = gameAudio.toggleMute();
            setSfxMuted(nextMuted);
          }}
          onToggleMusic={() => {
            setMusicMuted((prev) => !prev);
          }}
          onToggleAssist={() => {
            gameAudio.playCrispClick();
            setAssistOn((prev) => !prev);
          }}
          onToggleHaptics={() => {
            gameAudio.playCrispClick();
            updateSave((prev) => ({
              ...prev,
              hapticsEnabled: !prev.hapticsEnabled,
            }));
          }}
          onOpenHowToPlay={() => {
            gameAudio.playCrispClick();
            setIsHowToPlayOpen(true);
          }}
          onQuitToMenu={() => {
            gameAudio.playCrispClick();
            setIsGameMenuOpen(false);
            setIsHowToPlayOpen(false);
            setUpgradeChoices(null);
            setIsRevivePromptOpen(false);
            setGameState((prev) => ({...prev, status: 'START'}));
          }}
        />
      )}

      {/* How to Play stacked over Game Menu (zIndex 65 dims Game Menu at zIndex 50) */}
      {isHowToPlayOpen && (
        <HowToPlayModal onClose={() => setIsHowToPlayOpen(false)} />
      )}

      {/* GAME OVER Overlay */}
      {gameState.status === 'GAME_OVER' && (
        <Overlay
          title="MISSION FAILED"
          description={`Wave ${hud.wave} · Score: ${gameState.score} · +${hud.runCoins} Coins`}
          actionLabel="TRY AGAIN"
          onAction={initGame}
          icon={<RotateCw size={22} />}
          tone="danger">
          <div className="mt-2 flex gap-2 w-full max-w-xs">
            <button
              type="button"
              onClick={() => setGameState((prev) => ({...prev, status: 'START'}))}
              className="flex-1 min-h-[48px] rounded-full bg-slate-900/90 hover:bg-slate-800 border border-slate-500 text-white font-bold text-sm flex items-center justify-center gap-1.5">
              <Package size={16} /> ARMORY / HOME
            </button>
          </div>
        </Overlay>
      )}

      {/* VICTORY Overlay */}
      {gameState.status === 'VICTORY' && (
        <Overlay
          title="CITY SAVED!"
          description={`Rat King Defeated! Final Score: ${gameState.score} · +${hud.runCoins} Coins`}
          actionLabel="PLAY AGAIN"
          onAction={resetGame}
          icon={<Sparkles size={22} />}
          tone="victory">
          <div className="mt-2 flex gap-2 w-full max-w-xs">
            <button
              type="button"
              onClick={() => setGameState((prev) => ({...prev, status: 'START'}))}
              className="flex-1 min-h-[48px] rounded-full bg-slate-900/90 hover:bg-slate-800 border border-emerald-300 text-white font-bold text-sm flex items-center justify-center gap-1.5">
              <Trophy size={16} /> HOME HUB
            </button>
          </div>
        </Overlay>
      )}
    </div>
  );
}
