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
    cameraSensitivity: 1.0,
    autoTimeCycle: false,
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSave();
    const rawSens = Number(parsed.cameraSensitivity);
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
      cameraSensitivity: Number.isFinite(rawSens) ? Math.max(0.4, Math.min(2.2, rawSens)) : 1.0,
      autoTimeCycle: Boolean(parsed.autoTimeCycle),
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

const CUSTOM_GLB_DB = 'sheru_bhai_assets_db';
const CUSTOM_GLB_STORE = 'models';
const CUSTOM_GLB_KEY = 'sheru_custom_character';

export interface StoredCustomGlb {
  name: string;
  data: ArrayBuffer;
}

function openAssetsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(CUSTOM_GLB_DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(CUSTOM_GLB_STORE)) {
        req.result.createObjectStore(CUSTOM_GLB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function saveCustomGlbModel(name: string, data: ArrayBuffer): Promise<void> {
  try {
    const db = await openAssetsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(CUSTOM_GLB_STORE, 'readwrite');
      tx.objectStore(CUSTOM_GLB_STORE).put({ name, data }, CUSTOM_GLB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IndexedDB quota/private-mode errors gracefully
  }
}

export async function loadCustomGlbModel(): Promise<StoredCustomGlb | null> {
  try {
    const db = await openAssetsDb();
    const record = await new Promise<StoredCustomGlb | null>((resolve, reject) => {
      const tx = db.transaction(CUSTOM_GLB_STORE, 'readonly');
      const req = tx.objectStore(CUSTOM_GLB_STORE).get(CUSTOM_GLB_KEY);
      req.onsuccess = () => resolve((req.result as StoredCustomGlb | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return record;
  } catch {
    return null;
  }
}

export async function clearCustomGlbModel(): Promise<void> {
  try {
    const db = await openAssetsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(CUSTOM_GLB_STORE, 'readwrite');
      tx.objectStore(CUSTOM_GLB_STORE).delete(CUSTOM_GLB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IndexedDB errors
  }
}

