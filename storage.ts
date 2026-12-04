import {PersistentSave} from './gameTypes';

const STORAGE_KEY = 'cat_commando_save_v1';

export const DEFAULT_SAVE: PersistentSave = {
  coins: 60,
  unlockedWeapons: ['pistol'],
  equippedWeapon: 'pistol',
  weaponTiers: {
    pistol: 1,
    shotgun: 1,
    machinegun: 1,
  },
  unlockedCostumes: ['commando'],
  equippedCostume: 'commando',
  permHpLevel: 0,
  permSpeedLevel: 0,
  bestScore: 0,
  bestEndlessWave: 0,
  hapticsEnabled: true,
  missions: {
    kills: 0,
    cratesSmashed: 0,
    barrelsDetonated: 0,
    bossesDefeated: 0,
    coinsEarned: 0,
    bestEndlessWave: 0,
    claimedIds: [],
  },
};

export function loadSave(): PersistentSave {
  if (typeof window === 'undefined') return {...DEFAULT_SAVE};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredCloneSave(DEFAULT_SAVE);
    const parsed = JSON.parse(raw) as Partial<PersistentSave>;
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      weaponTiers: {
        ...DEFAULT_SAVE.weaponTiers,
        ...(parsed.weaponTiers ?? {}),
      },
      missions: {
        ...DEFAULT_SAVE.missions,
        ...(parsed.missions ?? {}),
        claimedIds: Array.isArray(parsed.missions?.claimedIds)
          ? parsed.missions.claimedIds
          : [],
      },
      unlockedWeapons: Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
        ? parsed.unlockedWeapons
        : ['pistol'],
      unlockedCostumes: Array.isArray(parsed.unlockedCostumes) && parsed.unlockedCostumes.length > 0
        ? parsed.unlockedCostumes
        : ['commando'],
    };
  } catch {
    return structuredCloneSave(DEFAULT_SAVE);
  }
}

export function persistSave(save: PersistentSave): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function structuredCloneSave(s: PersistentSave): PersistentSave {
  return {
    ...s,
    unlockedWeapons: [...s.unlockedWeapons],
    unlockedCostumes: [...s.unlockedCostumes],
    weaponTiers: {...s.weaponTiers},
    missions: {
      ...s.missions,
      claimedIds: [...s.missions.claimedIds],
    },
  };
}
