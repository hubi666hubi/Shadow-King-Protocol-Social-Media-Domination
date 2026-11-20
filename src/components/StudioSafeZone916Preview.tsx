import React, { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  ShieldCheck,
  Eye,
  EyeOff,
  Crosshair,
  Film,
  Volume2,
} from 'lucide-react';
import {
  SafeZonePlatform,
  StudioCaptionCue,
} from '../utils/postProductionExporters';
import { GeneratedCex11Scene } from '../utils/cex11PromptGenerator';

export interface StudioSafeZone916PreviewProps {
  title: string;
  channel: string;
  hookText: string;
  bodyText: string;
  ctaText: string;
  cues: StudioCaptionCue[];
  totalDurationSec: number;
  scenes: GeneratedCex11Scene[];
  thumbnailUrl?: string;
  activeAudioTimeSec?: number;
  isAudioPlaying?: boolean;
  hasSynthesizedWav?: boolean;
  onToggleWavPlay?: () => void;
  onSeekWav?: (sec: number) => void;
}

interface PlatformSafeZoneGeometry {
  label: SafeZonePlatform;
  topDangerPct: number;
  topDangerPx: number;
  bottomDangerPct: number;
  bottomDangerPx: number;
  rightDangerPct: number;
  rightDangerPx: number;
  leftMarginPct: number;
  leftMarginPx: number;
  safeBoxDimensionLabel: string;
  topReason: string;
  bottomReason: string;
  rightReason: string;
}

const PLATFORM_GEOMETRY: Record<SafeZonePlatform, PlatformSafeZoneGeometry> = {
  TikTok: {
    label: 'TikTok',
    topDangerPct: 15,
    topDangerPx: 288,
    bottomDangerPct: 24,
    bottomDangerPx: 461,
    rightDangerPct: 17,
    rightDangerPx: 184,
    leftMarginPct: 6,
    leftMarginPx: 64,
    safeBoxDimensionLabel: '832×1171 px (X: 64..896 · Y: 288..1459)',
    topReason: 'LIVE / Following / For You / Search Bar',
    bottomReason: '@handle, Opis, Hashtagi, Pasek Muzyki & Shop CTA',
    rightReason: 'Avatar, Like, Komentarze, Zapisz, Udostępnij, Dźwięk',
  },
  'Instagram Reels': {
    label: 'Instagram Reels',
    topDangerPct: 14,
    topDangerPx: 268,
    bottomDangerPct: 22,
    bottomDangerPx: 422,
    rightDangerPct: 16,
    rightDangerPx: 172,
    leftMarginPct: 6,
    leftMarginPx: 64,
    safeBoxDimensionLabel: '844×1230 px (X: 64..908 · Y: 268..1498)',
    topReason: 'Reels Header / Camera Icon / Status Bar',
    bottomReason: 'Profil, Podpis Reels, Audio Scroller & Sponsored Tag',
    rightReason: 'Serce, Komentarze, Wyślij DM, Menu (...), Okładka Audio',
  },
  'YouTube Shorts': {
    label: 'YouTube Shorts',
    topDangerPct: 13,
    topDangerPx: 250,
    bottomDangerPct: 23,
    bottomDangerPx: 442,
    rightDangerPct: 16,
    rightDangerPx: 172,
    leftMarginPct: 6,
    leftMarginPx: 64,
    safeBoxDimensionLabel: '844×1228 px (X: 64..908 · Y: 250..1478)',
    topReason: 'Subscriptions / Search / Camera / Cast Icons',
    bottomReason: '@Kanał, Przycisk Subskrybuj, Tytuł Shorts & Sound Remix',
    rightReason: 'Like, Dislike, Komentarze, Udostępnij, Remix',
  },
};

export const StudioSafeZone916Preview: React.FC<StudioSafeZone916PreviewProps> = ({
  title,
  channel,
  hookText,
  cues,
  totalDurationSec,
  scenes,
  thumbnailUrl,
  activeAudioTimeSec = 0,
  isAudioPlaying = false,
  hasSynthesizedWav = false,
  onToggleWavPlay,
  onSeekWav,
}) => {
  // Default platform mapped from active studio channel if matching
  const [platform, setPlatform] = useState<SafeZonePlatform>(
    channel === 'Instagram Reels'
      ? 'Instagram Reels'
      : channel === 'YouTube Shorts'
      ? 'YouTube Shorts'
      : 'TikTok'
  );
  const [safeZoneOverlayEnabled, setSafeZoneOverlayEnabled] = useState<boolean>(true);
  const [showCenterCrosshair, setShowCenterCrosshair] = useState<boolean>(true);
  const [simPlaying, setSimPlaying] = useState<boolean>(false);
  const [simTimeSec, setSimTimeSec] = useState<number>(0);
  const [imageError, setImageError] = useState<boolean>(false);

  // Sync platform when studioChannel changes to a vertical platform
  useEffect(() => {
    if (
      channel === 'TikTok' ||
      channel === 'Instagram Reels' ||
      channel === 'YouTube Shorts'
    ) {
      setPlatform(channel);
    }
  }, [channel]);

  // Stop internal simulation timer if real WAV playback starts
  useEffect(() => {
    if (isAudioPlaying) {
      setSimPlaying(false);
    }
  }, [isAudioPlaying]);

  const effectiveDuration = Math.max(4, totalDurationSec || 15);
  const currentTimeSec =
    isAudioPlaying || (hasSynthesizedWav && activeAudioTimeSec > 0)
      ? activeAudioTimeSec
      : simTimeSec;

  useEffect(() => {
    if (!simPlaying) return;
    const timer = setInterval(() => {
      setSimTimeSec((prev) => {
        if (prev + 0.1 >= effectiveDuration) {
          setSimPlaying(false);
          return 0;
        }
        return Number((prev + 0.1).toFixed(2));
      });
    }, 100);
    return () => clearInterval(timer);
  }, [simPlaying, effectiveDuration]);

  const activeCue = useMemo(() => {
    if (!cues || cues.length === 0) return null;
    return (
      cues.find((c) => currentTimeSec >= c.startSec && currentTimeSec <= c.endSec) ||
      cues[
        Math.min(
          cues.length - 1,
          Math.floor((currentTimeSec / Math.max(0.1, effectiveDuration)) * cues.length)
        )
      ]
    );
  }, [cues, currentTimeSec, effectiveDuration]);

  const activeScene = useMemo(() => {
    if (!scenes || scenes.length === 0) return null;
    const idx = Math.min(
      scenes.length - 1,
      Math.floor((currentTimeSec / Math.max(0.1, effectiveDuration)) * scenes.length)
    );
    return scenes[idx] || scenes[0];
  }, [scenes, currentTimeSec, effectiveDuration]);

  const geom = PLATFORM_GEOMETRY[platform];
  const safeTopY = geom.topDangerPct;
  const safeBottomY = 100 - geom.bottomDangerPct;
  const safeLeftX = geom.leftMarginPct;
  const safeRightX = 100 - geom.rightDangerPct;

  const handlePlayToggle = () => {
    if (hasSynthesizedWav && onToggleWavPlay) {
      onToggleWavPlay();
    } else {
      setSimPlaying((prev) => !prev);
    }
  };

  const handleScrub = (nextSec: number) => {
    if (hasSynthesizedWav && onSeekWav) {
      onSeekWav(nextSec);
    } else {
      setSimTimeSec(nextSec);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
      {/* Header & Safe Zone Overlay Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
            <span className="font-bold text-amber-600 dark:text-amber-400">
              PODGLĄD WIZUALNY 9:16 (1080×1920)
            </span>
            <span aria-hidden="true">·</span>
            <span>{geom.label} UI Grid</span>
          </div>
          <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white font-display">
            Symulator Klatki 9:16 &amp; Safe Zone Overlay
          </h2>
        </div>

        {/* Dedicated 'Safe Zone Overlay' Toggle Button */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSafeZoneOverlayEnabled((prev) => !prev)}
            aria-pressed={safeZoneOverlayEnabled}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              safeZoneOverlayEnabled
                ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-500/60'
            }`}
          >
            {safeZoneOverlayEnabled ? (
              <Eye className="w-3.5 h-3.5" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
            <span>
              Safe Zone Overlay: {safeZoneOverlayEnabled ? 'WŁ.' : 'WYŁ.'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowCenterCrosshair((prev) => !prev)}
            title="Przełącz celownik optyczny i osie środka klatki"
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              showCenterCrosshair && safeZoneOverlayEnabled
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-500'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Platform Profile Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
          {(['TikTok', 'Instagram Reels', 'YouTube Shorts'] as SafeZonePlatform[]).map((pl) => (
            <button
              key={pl}
              type="button"
              onClick={() => setPlatform(pl)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                platform === pl
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {pl}
            </button>
          ))}
        </div>

        <span className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
          Safe Box: {geom.safeBoxDimensionLabel}
        </span>
      </div>

      {/* 9:16 Vertical Visual Preview Player with Drawn Safe Zone Overlay Lines */}
      <div className="flex flex-col items-center">
        <div className="relative w-full max-w-[300px] aspect-[9/16] rounded-2xl overflow-hidden bg-slate-950 border-2 border-slate-800 shadow-xl select-none">
          {/* Layer 1: Visual Scene Background (Thumbnail or CEX11 Cyberpunk Scene Preview) */}
          {thumbnailUrl && !imageError ? (
            <img
              src={thumbnailUrl}
              alt={title}
              onError={() => setImageError(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-45"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900/90 via-slate-950/85 to-black/95" />

          {/* Layer 2: Active CEX11 Shot & Optical Focal Metadata inside the Safe Area */}
          <div
            style={{
              top: `${safeTopY + 3}%`,
              left: `${safeLeftX + 2}%`,
              right: `${geom.rightDangerPct + 3}%`,
            }}
            className="absolute z-10 pointer-events-none space-y-1.5"
          >
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700/80 text-[10px] font-mono text-amber-400">
              <Film className="w-3 h-3" />
              <span>
                {activeScene
                  ? `SCENA #${activeScene.sceneNumber} (${activeScene.timecodeStart}–${activeScene.timecodeEnd})`
                  : 'KADR 9:16 · 24FPS'}
              </span>
            </div>

            {activeScene && (
              <p className="text-[10px] font-mono text-slate-300/90 leading-snug line-clamp-3 bg-black/55 p-2 rounded border border-slate-800/80">
                {activeScene.promptText}
              </p>
            )}
          </div>

          {/* Layer 3: Synchronized Kinetic Caption Card inside the Safe Text Zone (Y = 66-72%) */}
          <div
            style={{
              bottom: `${geom.bottomDangerPct + 5}%`,
              left: `${safeLeftX + 2}%`,
              right: `${geom.rightDangerPct + 3}%`,
            }}
            className="absolute z-20 text-center pointer-events-none"
          >
            <div className="inline-block px-3 py-2 rounded-xl bg-black/85 border border-amber-500/60 shadow-lg">
              <div className="text-[9px] font-mono uppercase tracking-wider text-amber-400 mb-0.5">
                {activeCue ? `SEKCJA: ${activeCue.section} · #${activeCue.index}` : 'HOOK (0:00–0:03)'}
              </div>
              <p className="text-xs font-extrabold tracking-tight text-white font-display leading-snug">
                {activeCue ? activeCue.text : hookText}
              </p>
            </div>
          </div>

          {/* Layer 4: SAFE ZONE OVERLAY LINES & UI DANGER REGIONS (Toggled by 'Safe Zone Overlay') */}
          {safeZoneOverlayEnabled && (
            <div className="absolute inset-0 z-30 pointer-events-none">
              {/* Top UI Exclusion Zone Shading */}
              <div
                style={{ height: `${geom.topDangerPct}%` }}
                className="absolute inset-x-0 top-0 bg-rose-500/15 px-2.5 py-1.5 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-[9px] font-mono font-bold text-rose-300">
                  <span>TOP UI DANGER ZONE ({geom.topDangerPct}% / {geom.topDangerPx}px)</span>
                  <span>{geom.label}</span>
                </div>
                <div className="text-[8px] font-mono text-rose-200/80 truncate">
                  {geom.topReason}
                </div>
              </div>

              {/* Bottom Caption/Audio UI Exclusion Zone Shading */}
              <div
                style={{ height: `${geom.bottomDangerPct}%` }}
                className="absolute inset-x-0 bottom-0 bg-rose-500/15 px-2.5 py-1.5 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-[9px] font-mono font-bold text-rose-300">
                  <span>BOTTOM UI ZONE ({geom.bottomDangerPct}% / {geom.bottomDangerPx}px)</span>
                  <span>Y: {1920 - geom.bottomDangerPx}px</span>
                </div>
                <div className="text-[8px] font-mono text-rose-200/80 truncate">
                  {geom.bottomReason}
                </div>
              </div>

              {/* Right Action Rail Exclusion Zone Shading */}
              <div
                style={{
                  top: `${safeTopY}%`,
                  bottom: `${geom.bottomDangerPct}%`,
                  width: `${geom.rightDangerPct}%`,
                }}
                className="absolute right-0 bg-rose-500/15 flex flex-col items-center justify-around py-3 text-[8px] font-mono font-bold text-rose-200"
              >
                <span className="rotate-90 whitespace-nowrap tracking-wider">
                  RIGHT RAIL ({geom.rightDangerPx}px)
                </span>
                <div className="flex flex-col items-center gap-1.5 opacity-85">
                  <span className="w-5 h-5 rounded-full border border-rose-300/70 flex items-center justify-center">
                    AV
                  </span>
                  <span className="w-5 h-5 rounded-full border border-rose-300/70 flex items-center justify-center">
                    ♥
                  </span>
                  <span className="w-5 h-5 rounded-full border border-rose-300/70 flex items-center justify-center">
                    💬
                  </span>
                  <span className="w-5 h-5 rounded-full border border-rose-300/70 flex items-center justify-center">
                    ↗
                  </span>
                </div>
              </div>

              {/* Left Edge Margin Shading */}
              <div
                style={{
                  top: `${safeTopY}%`,
                  bottom: `${geom.bottomDangerPct}%`,
                  width: `${geom.leftMarginPct}%`,
                }}
                className="absolute left-0 bg-amber-500/10"
              />

              {/* Crisp Vector SVG Safe Zone Lines & Corner Registration Guides over the 9:16 Frame */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full"
              >
                {/* Horizontal Top Safe Line (Y = topDangerPct) */}
                <line
                  x1="0"
                  y1={safeTopY}
                  x2="100"
                  y2={safeTopY}
                  stroke="#f43f5e"
                  strokeWidth="0.45"
                  strokeDasharray="1.8 1.2"
                />
                {/* Horizontal Bottom Safe Line (Y = 100 - bottomDangerPct) */}
                <line
                  x1="0"
                  y1={safeBottomY}
                  x2="100"
                  y2={safeBottomY}
                  stroke="#f43f5e"
                  strokeWidth="0.45"
                  strokeDasharray="1.8 1.2"
                />
                {/* Vertical Right Action Rail Line (X = 100 - rightDangerPct) */}
                <line
                  x1={safeRightX}
                  y1={safeTopY}
                  x2={safeRightX}
                  y2={safeBottomY}
                  stroke="#f43f5e"
                  strokeWidth="0.45"
                  strokeDasharray="1.8 1.2"
                />
                {/* Vertical Left Safe Margin Line (X = leftMarginPct) */}
                <line
                  x1={safeLeftX}
                  y1={safeTopY}
                  x2={safeLeftX}
                  y2={safeBottomY}
                  stroke="#f59e0b"
                  strokeWidth="0.4"
                  strokeDasharray="1.5 1.2"
                />

                {/* Inner Safe Zone Green Perimeter Box for Text & Key Elements */}
                <rect
                  x={safeLeftX}
                  y={safeTopY}
                  width={safeRightX - safeLeftX}
                  height={safeBottomY - safeTopY}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="0.5"
                />

                {/* Optimal Kinetic Subtitle Baseline Guide (Y = 70%) */}
                <line
                  x1={safeLeftX}
                  y1="70"
                  x2={safeRightX}
                  y2="70"
                  stroke="#f59e0b"
                  strokeWidth="0.35"
                  strokeDasharray="1 1"
                />

                {/* Optional Optical Center Crosshair & Rule-of-Thirds Guides */}
                {showCenterCrosshair && (
                  <>
                    <line
                      x1={(safeLeftX + safeRightX) / 2}
                      y1={safeTopY}
                      x2={(safeLeftX + safeRightX) / 2}
                      y2={safeBottomY}
                      stroke="#10b981"
                      strokeOpacity="0.35"
                      strokeWidth="0.3"
                      strokeDasharray="1 1.5"
                    />
                    <line
                      x1={safeLeftX}
                      y1={(safeTopY + safeBottomY) / 2}
                      x2={safeRightX}
                      y2={(safeTopY + safeBottomY) / 2}
                      stroke="#10b981"
                      strokeOpacity="0.35"
                      strokeWidth="0.3"
                      strokeDasharray="1 1.5"
                    />
                  </>
                )}
              </svg>

              {/* Safe Zone Label Badge Inside Top-Left of Green Safe Boundary */}
              <div
                style={{
                  top: `${safeTopY + 0.6}%`,
                  left: `${safeLeftX + 1.2}%`,
                }}
                className="absolute px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-500/60 text-[8px] font-mono font-bold text-emerald-300 flex items-center gap-1"
              >
                <ShieldCheck className="w-2.5 h-2.5 text-emerald-400" />
                <span>TEXT &amp; KEY ELEMENTS SAFE ZONE</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Transport & Timeline Scrubber Bar for 9:16 Visual Preview */}
      <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePlayToggle}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer"
            >
              {isAudioPlaying || simPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pauza</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>{hasSynthesizedWav ? 'Odtwórz z WAV' : 'Symuluj 9:16'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setSimPlaying(false);
                handleScrub(0);
              }}
              title="Resetuj czas podglądu do 0:00"
              className="p-1.5 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-amber-500 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
            {hasSynthesizedWav && <Volume2 className="w-3.5 h-3.5 text-emerald-500" />}
            <span className="font-bold text-slate-900 dark:text-white">
              {currentTimeSec.toFixed(1)}s
            </span>
            <span>/ {effectiveDuration.toFixed(1)}s</span>
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={effectiveDuration}
          step={0.1}
          value={Math.min(currentTimeSec, effectiveDuration)}
          onChange={(e) => handleScrub(Number(e.target.value))}
          aria-label="Przewijanie podglądu 9:16 Safe Zone"
          className="w-full accent-amber-500 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg"
        />

        {/* Quick Legend of Drawn Safe Zone Lines */}
        <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-0.5 bg-emerald-500" />
            <span>Ramka bezpieczna tekstu</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-0.5 bg-rose-500" />
            <span>Linie kolizji UI ({geom.label})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-0.5 bg-amber-500" />
            <span>Linia bazowa napisów (Y: 70%)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
