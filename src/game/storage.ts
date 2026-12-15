import { SaveData } from './types';

const STORAGE_KEY = 'sheru_bhai_royal_hill_save_v1';

export function createDefaultSave(): SaveData {
  return {
    cash: 35000,
    respect: 100,
    unlockedVehicles: [
      'vice_infernus',
      'vice_convertible',
      'sheru_gt',
      'sheru_suv',
      'sheru_bike',
      'sheru_chopper',
      'vice_speedboat',
      'leonida_airboat',
    ],
    unlockedOutfits: ['royal_white', 'vice_floral'],
    activeOutfit: 'royal_white',
    hasCrown: false,
    vehiclePaint: 'gold',
    underglow: 'cyan',
    rimStyle: 'gold_spoke',
    speedUpgradeLevel: 1,
    handlingUpgradeLevel: 1,
    mansionLevel: 1,
    completedMissions: [],
    bestStuntAir: 0,
    timeOfDay: 'sunset',
    graphicsQuality:
      typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
        ? 'medium'
        : 'high',
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSave();
    return {
      ...defaults,
      ...parsed,
      unlockedVehicles: Array.isArray(parsed.unlockedVehicles)
        ? Array.from(new Set([...defaults.unlockedVehicles, ...parsed.unlockedVehicles]))
        : defaults.unlockedVehicles,
      unlockedOutfits: Array.isArray(parsed.unlockedOutfits)
        ? Array.from(new Set([...defaults.unlockedOutfits, ...parsed.unlockedOutfits]))
        : defaults.unlockedOutfits,
      completedMissions: Array.isArray(parsed.completedMissions) ? parsed.completedMissions : [],
      speedUpgradeLevel: Math.max(1, Math.min(4, Number(parsed.speedUpgradeLevel) || 1)),
      handlingUpgradeLevel: Math.max(1, Math.min(4, Number(parsed.handlingUpgradeLevel) || 1)),
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}

export function hasExistingSave(): boolean {
  try {
    return Boolean(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return false;
  }
}

export function resetSaveData(): SaveData {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors in sandboxed iframes
  }
  const fresh = createDefaultSave();
  persistSaveData(fresh);
  return fresh;
}
