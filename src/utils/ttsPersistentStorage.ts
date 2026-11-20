/**
 * Dual-Layer Persistent Memory Manager for Gemini TTS WAV Audio & Timeline Mappings
 * - Layer 1 (Client IndexedDB `skp_tts_wav_vault_v1`): Stores full binary WAV Data URLs and shot timeline mappings
 *   without triggering browser localStorage 5MB quota limits.
 * - Layer 2 (Server Disk Vault `/api/swarm/tts/vault`): Syncs persisted WAV records from backend disk storage
 *   (`shadow_king_tts_vault.json`) so synthesized audio survives across sessions and browser refreshes.
 */

export interface MappedShotTiming {
  shotIndex: number;
  startSec: number;
  endSec: number;
  time: string;
}

export interface PersistedTtsWavAsset {
  unitKey: string;
  batchId: string;
  unitId: number;
  unitCode: string;
  voiceName: string;
  mimeType: string;
  audioDataUrl: string;
  durationSec: number;
  sampleRate: number;
  targetLufs: number;
  synthesizedAt: string;
  mappedShots: MappedShotTiming[];
  isGenerating?: boolean;
}

const DB_NAME = 'skp_tts_wav_vault_v1';
const STORE_NAME = 'wav_assets';
const DB_VERSION = 1;

function openAudioIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'unitKey' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveWavAssetToIdb(asset: PersistedTtsWavAsset): Promise<void> {
  try {
    const db = await openAudioIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({ ...asset, isGenerating: false });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback to silent no-op if IDB is blocked in private iframe
  }
}

export async function loadAllWavAssetsFromIdb(): Promise<Record<string, PersistedTtsWavAsset>> {
  const result: Record<string, PersistedTtsWavAsset> = {};
  try {
    const db = await openAudioIdb();
    const items = await new Promise<PersistedTtsWavAsset[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    items.forEach((item) => {
      if (item && item.unitKey && item.audioDataUrl) {
        result[item.unitKey] = { ...item, isGenerating: false };
      }
    });
  } catch {
    // ignore IDB read errors
  }
  return result;
}

export async function hydrateWavVaultFromServerAndIdb(): Promise<
  Record<string, PersistedTtsWavAsset>
> {
  const localAssets = await loadAllWavAssetsFromIdb();

  try {
    const res = await fetch('/api/swarm/tts/vault');
    if (res.ok) {
      const data = await res.json();
      const serverRecords = data?.records || {};
      for (const [key, rec] of Object.entries<any>(serverRecords)) {
        if (rec && rec.audioBase64) {
          const audioDataUrl = `data:${rec.mimeType || 'audio/wav'};base64,${rec.audioBase64}`;
          const asset: PersistedTtsWavAsset = {
            unitKey: key,
            batchId: rec.batchId || 'default-batch',
            unitId: Number(rec.unitId) || 1,
            unitCode: rec.unitCode || 'CEX11-01',
            voiceName: rec.voiceName || 'Charon',
            mimeType: rec.mimeType || 'audio/wav',
            audioDataUrl,
            durationSec: Number(rec.durationSec) || 15,
            sampleRate: Number(rec.sampleRate) || 24000,
            targetLufs: Number(rec.targetLufs) || -14.0,
            synthesizedAt: rec.synthesizedAt || new Date().toISOString(),
            mappedShots: Array.isArray(rec.mappedShots) ? rec.mappedShots : [],
            isGenerating: false,
          };
          localAssets[key] = asset;
          await saveWavAssetToIdb(asset);
        }
      }
    }
  } catch {
    // Server vault unreachable; rely on IndexedDB assets
  }

  return localAssets;
}
