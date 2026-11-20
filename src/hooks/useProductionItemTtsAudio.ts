import { useState, useEffect, useRef, useCallback } from 'react';
import { TtsVoiceName } from '../utils/postProductionExporters';
import {
  PersistedTtsWavAsset,
  MappedShotTiming,
  hydrateWavVaultFromServerAndIdb,
  saveWavAssetToIdb,
} from '../utils/ttsPersistentStorage';

export interface ProductionAudioProgress {
  currentTimeSec: number;
  durationSec: number;
  isPlaying: boolean;
}

export interface SynthesizeItemAudioParams {
  itemKey: string;
  batchId?: string;
  unitId?: number;
  unitCode?: string;
  text: string;
  voiceName?: TtsVoiceName;
  shots?: Array<{
    time?: string;
    visual?: string;
    audio?: string;
    voiceover?: string;
  }>;
}

/**
 * Custom State Management Hook (`useProductionItemTtsAudio`)
 * Tracks Gemini TTS studio-quality WAV files (24kHz, 16-bit mono, -14.0 LUFS target)
 * across all production items and the Studio Script Workbench, backed by IndexedDB
 * and the server-side persistent disk vault (`/api/swarm/tts` & `/api/swarm/tts/vault`).
 */
export function useProductionItemTtsAudio(onToast?: (msg: string) => void) {
  const [selectedVoice, setSelectedVoice] = useState<TtsVoiceName>('Charon');
  const [audioByKey, setAudioByKey] = useState<Record<string, PersistedTtsWavAsset>>({});
  const [progressByKey, setProgressByKey] = useState<Record<string, ProductionAudioProgress>>({});
  const audioRefs = useRef<Record<string, HTMLAudioElement | null>>({});

  // Hydrate all persisted WAV assets from IndexedDB + Backend Disk Vault on mount
  useEffect(() => {
    let mounted = true;
    hydrateWavVaultFromServerAndIdb().then((persistedMap) => {
      if (!mounted) return;
      if (Object.keys(persistedMap).length > 0) {
        setAudioByKey((prev) => ({ ...persistedMap, ...prev }));
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const registerAudioElement = useCallback(
    (itemKey: string, el: HTMLAudioElement | null) => {
      audioRefs.current[itemKey] = el;
    },
    []
  );

  const handleTimeUpdate = useCallback((itemKey: string, el: HTMLAudioElement) => {
    setProgressByKey((prev) => ({
      ...prev,
      [itemKey]: {
        currentTimeSec: el.currentTime,
        durationSec: Number.isFinite(el.duration)
          ? el.duration
          : prev[itemKey]?.durationSec || 0,
        isPlaying: !el.paused && !el.ended,
      },
    }));
  }, []);

  const playItemAudio = useCallback(
    (itemKey: string) => {
      const el = audioRefs.current[itemKey];
      if (!el) {
        onToast?.('Najpierw wygeneruj plik WAV (Gemini TTS), aby uruchomić odtwarzanie.');
        return;
      }
      el.play().catch(() => {});
    },
    [onToast]
  );

  const pauseItemAudio = useCallback((itemKey: string) => {
    const el = audioRefs.current[itemKey];
    if (el) {
      el.pause();
    }
  }, []);

  const togglePlayItemAudio = useCallback(
    (itemKey: string) => {
      const el = audioRefs.current[itemKey];
      if (!el) {
        onToast?.('Najpierw wygeneruj plik WAV (Gemini TTS), aby uruchomić odtwarzanie.');
        return;
      }
      if (el.paused || el.ended) {
        el.play().catch(() => {});
      } else {
        el.pause();
      }
    },
    [onToast]
  );

  const seekItemAudio = useCallback(
    (itemKey: string, timeSec: number, autoPlay = true) => {
      const el = audioRefs.current[itemKey];
      if (!el) {
        onToast?.('Najpierw wygeneruj plik WAV (Gemini TTS), aby przewijać oś czasu.');
        return;
      }
      el.currentTime = Math.max(0, timeSec);
      if (autoPlay) {
        el.play().catch(() => {});
      }
    },
    [onToast]
  );

  const synthesizeItemAudio = useCallback(
    async (
      params: SynthesizeItemAudioParams
    ): Promise<{
      asset: PersistedTtsWavAsset | null;
      mappedShots: MappedShotTiming[];
    }> => {
      const {
        itemKey,
        batchId = 'studio-workbench',
        unitId = 1,
        unitCode = 'SKP-STUDIO',
        text,
        voiceName,
        shots = [],
      } = params;

      const targetVoice = voiceName || selectedVoice;
      if (!text || !text.trim()) {
        onToast?.('Brak tekstu lektorskiego do syntezy Gemini TTS.');
        return { asset: null, mappedShots: [] };
      }

      setAudioByKey((prev) => ({
        ...prev,
        [itemKey]: {
          ...(prev[itemKey] || {
            unitKey: itemKey,
            batchId,
            unitId,
            unitCode,
            voiceName: targetVoice,
            mimeType: 'audio/wav',
            audioDataUrl: '',
            durationSec: 0,
            sampleRate: 24000,
            targetLufs: -14.0,
            synthesizedAt: new Date().toISOString(),
            mappedShots: [],
          }),
          isGenerating: true,
        },
      }));

      try {
        const res = await fetch('/api/swarm/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: text.trim(),
            voiceName: targetVoice,
            unitKey: itemKey,
            batchId,
            unitId,
            unitCode,
            shots,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Błąd syntezy Gemini TTS WAV');
        }

        const audioDataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
        const durationSec = Number(data.durationSec) || 15;
        const mappedShots: MappedShotTiming[] = Array.isArray(data.mappedShots)
          ? data.mappedShots
          : [];

        const asset: PersistedTtsWavAsset = {
          unitKey: itemKey,
          batchId,
          unitId,
          unitCode,
          voiceName: data.voiceName || targetVoice,
          mimeType: data.mimeType || 'audio/wav',
          audioDataUrl,
          durationSec,
          sampleRate: Number(data.sampleRate) || 24000,
          targetLufs: Number(data.targetLufs) || -14.0,
          synthesizedAt: data.synthesizedAt || new Date().toISOString(),
          mappedShots,
          isGenerating: false,
        };

        setAudioByKey((prev) => ({
          ...prev,
          [itemKey]: asset,
        }));

        setProgressByKey((prev) => ({
          ...prev,
          [itemKey]: {
            currentTimeSec: 0,
            durationSec,
            isPlaying: false,
          },
        }));

        await saveWavAssetToIdb(asset);
        onToast?.(
          `Wygenerowano plik WAV (${durationSec}s · 24kHz · Głos: ${asset.voiceName}) dla ${unitCode}`
        );

        return { asset, mappedShots };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Błąd syntezy Gemini TTS';
        setAudioByKey((prev) => ({
          ...prev,
          [itemKey]: {
            ...(prev[itemKey] || {
              unitKey: itemKey,
              batchId,
              unitId,
              unitCode,
              voiceName: targetVoice,
              mimeType: 'audio/wav',
              audioDataUrl: '',
              durationSec: 0,
              sampleRate: 24000,
              targetLufs: -14.0,
              synthesizedAt: new Date().toISOString(),
              mappedShots: [],
            }),
            isGenerating: false,
          },
        }));
        onToast?.(msg);
        return { asset: null, mappedShots: [] };
      }
    },
    [selectedVoice, onToast]
  );

  return {
    selectedVoice,
    setSelectedVoice,
    audioByKey,
    progressByKey,
    registerAudioElement,
    handleTimeUpdate,
    synthesizeItemAudio,
    playItemAudio,
    pauseItemAudio,
    togglePlayItemAudio,
    seekItemAudio,
  };
}
