import React, { useState, useEffect, useMemo } from 'react';
import { Play, Pause, RotateCcw, Volume2, Download, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { SwarmProductionUnit } from '../types/swarm';
import {
  SafeZonePlatform,
  buildKineticTimeline,
  buildSrtSubtitles,
  buildWebVttSubtitles,
  buildCmx3600Edl,
} from '../utils/postProductionExporters';

export interface SafeZone916SimulatorProps {
  unit: SwarmProductionUnit;
  audioDataUrl?: string;
  measuredWavDurationSec?: number;
  currentAudioTimeSec?: number;
  isAudioPlaying?: boolean;
  onSeekAudio?: (timeSec: number, autoPlay?: boolean) => void;
  onDownloadTextFile: (filename: string, content: string, mimeType: string) => void;
}

export const SafeZone916Simulator: React.FC<SafeZone916SimulatorProps> = ({
  unit,
  audioDataUrl,
  measuredWavDurationSec,
  currentAudioTimeSec = 0,
  isAudioPlaying = false,
  onSeekAudio,
  onDownloadTextFile,
}) => {
  const [platform, setPlatform] = useState<SafeZonePlatform>('TikTok');
  const [showSafeZoneMask, setShowSafeZoneMask] = useState<boolean>(true);
  const [simPlaying, setSimPlaying] = useState<boolean>(false);
  const [simClockSec, setSimClockSec] = useState<number>(0);

  const timeline = useMemo(() => {
    return buildKineticTimeline(unit, measuredWavDurationSec);
  }, [unit, measuredWavDurationSec]);

  // Use real WAV audio playback time when audio is playing or seeked, otherwise internal simulation clock
  const effectiveTimeSec =
    isAudioPlaying || (audioDataUrl && currentAudioTimeSec > 0)
      ? currentAudioTimeSec
      : simClockSec;

  useEffect(() => {
    if (isAudioPlaying) {
      setSimPlaying(false);
    }
  }, [isAudioPlaying]);

  useEffect(() => {
    if (!simPlaying) return;
    const interval = setInterval(() => {
      setSimClockSec((prev) => {
        if (prev + 0.1 >= timeline.totalDurationSec) {
          setSimPlaying(false);
          return 0;
        }
        return Number((prev + 0.1).toFixed(2));
      });
    }, 100);
    return () => clearInterval(interval);
  }, [simPlaying, timeline.totalDurationSec]);

  // Identify active phrase and active word for word-by-word kinetic highlighting
  const activePhrase = useMemo(() => {
    if (timeline.phrases.length === 0) return null;
    return (
      timeline.phrases.find(
        (p) => effectiveTimeSec >= p.startSec && effectiveTimeSec <= p.endSec
      ) ||
      timeline.phrases[
        Math.min(
          timeline.phrases.length - 1,
          Math.floor((effectiveTimeSec / Math.max(1, timeline.totalDurationSec)) * timeline.phrases.length)
        )
      ]
    );
  }, [timeline, effectiveTimeSec]);

  const activeWordIndex = useMemo(() => {
    const found = timeline.words.find(
      (w) => effectiveTimeSec >= w.startSec && effectiveTimeSec <= w.endSec
    );
    return found ? found.index : -1;
  }, [timeline.words, effectiveTimeSec]);

  const activeShotIndex = useMemo(() => {
    if (Array.isArray(unit.shots)) {
      const idx = unit.shots.findIndex(
        (s) =>
          typeof s.startSec === 'number' &&
          typeof s.endSec === 'number' &&
          effectiveTimeSec >= s.startSec &&
          effectiveTimeSec <= s.endSec
      );
      if (idx !== -1) return idx;
    }
    return activePhrase?.shotIndex ?? 0;
  }, [unit.shots, effectiveTimeSec, activePhrase]);
  const activeShot = unit.shots?.[activeShotIndex] || unit.shots?.[0];

  const platformSpecs: Record<
    SafeZonePlatform,
    { topMaskPct: number; bottomMaskPct: number; rightRailLabel: string; lufsTarget: string }
  > = {
    TikTok: {
      topMaskPct: 15,
      bottomMaskPct: 24,
      rightRailLabel: 'TikTok Action Rail (Avatar / Like / Bookmark / Share)',
      lufsTarget: '-14.0 LUFS / -1.5 dBTP',
    },
    'Instagram Reels': {
      topMaskPct: 14,
      bottomMaskPct: 22,
      rightRailLabel: 'Reels Action Rail (Likes / Comments / Send / Audio)',
      lufsTarget: '-14.0 LUFS / -1.0 dBTP',
    },
    'YouTube Shorts': {
      topMaskPct: 13,
      bottomMaskPct: 23,
      rightRailLabel: 'Shorts Action Rail (Thumb Up / Dislike / Comments / Remix)',
      lufsTarget: '-14.0 LUFS / -1.5 dBTP',
    },
  };

  const spec = platformSpecs[platform];

  return (
    <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
      {/* Top QA Bar: Platform Switcher & Post-Production Export Triggers */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400">
              QA 9:16 SAFE-ZONE &amp; KINETIC CAPTIONS
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{spec.lufsTarget}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {timeline.phrases.length} plansz napisów ({timeline.words.length} słów)
            </span>
          </div>
          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
            Symulator Klatki 1080×1920 z Napisami Word-by-Word i Eksportem NLE
          </h4>
        </div>

        {/* Platform Switcher & Safe-Zone Overlay Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
            {(['TikTok', 'Instagram Reels', 'YouTube Shorts'] as SafeZonePlatform[]).map((pl) => (
              <button
                key={pl}
                type="button"
                onClick={() => setPlatform(pl)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  platform === pl
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {pl}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowSafeZoneMask((prev) => !prev)}
            className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              showSafeZoneMask
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            {showSafeZoneMask ? 'Safe Zone Overlay: WŁ.' : 'Safe Zone Overlay: WYŁ.'}
          </button>
        </div>
      </div>

      {/* Main 2-Column QA Layout: 9:16 Frame Simulator on Left + Timeline/NLE Exporters on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 5 Columns: 9:16 Vertical Viewport Frame */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="relative w-full max-w-[270px] aspect-[9/16] rounded-2xl overflow-hidden bg-slate-950 border-2 border-slate-800 shadow-lg flex flex-col justify-between select-none">
            {/* Background CEX11 Simulated Scene Visual */}
            <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-slate-950 to-black p-4 flex flex-col justify-center">
              <div className="text-[10px] font-mono uppercase tracking-wider text-amber-500/80 mb-1">
                Ujęcie #{activeShotIndex + 1} · {activeShot?.time || '00:00 - 00:05'}
              </div>
              <p className="text-[11px] text-slate-300 leading-snug line-clamp-4">
                {activeShot?.visual || unit.visual_9_16_prompt}
              </p>
              <div className="mt-2 pt-2 border-t border-slate-800/80 text-[10px] font-mono text-slate-400 line-clamp-2">
                Audio: {activeShot?.audio || 'Dark synth pulse -14 LUFS'}
              </div>
            </div>

            {/* TOP UI DANGER ZONE OVERLAY (Top 13-15%) */}
            {showSafeZoneMask && (
              <div
                style={{ height: `${spec.topMaskPct}%` }}
                className="relative z-10 w-full bg-red-500/15 border-b border-dashed border-red-400/60 px-3 py-2 flex items-center justify-between text-[10px] font-mono text-red-200"
              >
                <span>STREFA UI GÓRA ({spec.topMaskPct}%)</span>
                <span>{platform}</span>
              </div>
            )}

            {/* RIGHT ACTION RAIL DANGER ZONE */}
            {showSafeZoneMask && (
              <div
                title={spec.rightRailLabel}
                className="absolute right-1.5 top-[28%] bottom-[26%] z-10 w-11 bg-red-500/15 border border-dashed border-red-400/60 rounded-lg flex flex-col items-center justify-around py-2 text-[9px] font-mono text-red-200"
              >
                <span>IKONY</span>
                <span>LIKE</span>
                <span>COMM</span>
                <span>SHARE</span>
              </div>
            )}

            {/* SVG Geometric Safe Zone Lines Over the 9:16 Player */}
            {showSafeZoneMask && (
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 z-10 w-full h-full pointer-events-none"
              >
                <rect
                  x="6"
                  y={spec.topMaskPct}
                  width="77"
                  height={100 - spec.topMaskPct - spec.bottomMaskPct}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="0.5"
                />
                <line
                  x1="6"
                  y1="70"
                  x2="83"
                  y2="70"
                  stroke="#f59e0b"
                  strokeWidth="0.35"
                  strokeDasharray="1.2 1"
                />
              </svg>
            )}

            {/* CENTER SAFE ZONE: KINETIC WORD-BY-WORD CAPTION STAGE (line:72%) */}
            <div className="relative z-20 mt-auto mb-[36%] px-4 pr-14 text-center pointer-events-none">
              <div className="inline-block px-3 py-2 rounded-lg bg-black/80 backdrop-blur-xs border border-slate-700/80 shadow-md">
                {activePhrase ? (
                  <div className="flex flex-wrap items-center justify-center gap-1.5 text-sm font-bold tracking-tight leading-snug font-display">
                    {activePhrase.words.map((w) => {
                      const isCurrentWord = w.index === activeWordIndex;
                      return (
                        <span
                          key={w.index}
                          className={`transition-colors duration-100 ${
                            isCurrentWord
                              ? 'text-amber-400 underline decoration-2 underline-offset-4'
                              : 'text-white'
                          }`}
                        >
                          {w.word}
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <span className="text-xs font-bold text-white">{unit.hook}</span>
                )}
              </div>
            </div>

            {/* BOTTOM UI DANGER ZONE OVERLAY (Bottom 22-24%) */}
            {showSafeZoneMask && (
              <div
                style={{ height: `${spec.bottomMaskPct}%` }}
                className="relative z-10 w-full bg-red-500/15 border-t border-dashed border-red-400/60 px-3 py-2 flex flex-col justify-between text-[10px] font-mono text-red-200"
              >
                <div className="flex items-center justify-between">
                  <span>STREFA OPISU I CTA ({spec.bottomMaskPct}%)</span>
                  <span>NO SUBTITLES HERE</span>
                </div>
                <div className="truncate text-[10px] text-slate-300 font-sans">
                  @shadowking · {unit.title_pl}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right 7 Columns: Kinetic Timeline Scrubber, Audio LUFS Check & NLE Exporters */}
        <div className="lg:col-span-7 space-y-4">
          {/* Interactive Playback & Scrubber Bar */}
          <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSimPlaying((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer"
                >
                  {simPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pauza symulacji</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Testuj Napisy Kinetyczne</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSimPlaying(false);
                    setSimClockSec(0);
                  }}
                  className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 rounded-lg cursor-pointer"
                  title="Resetuj zegar"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                <span>{effectiveTimeSec.toFixed(1)}s</span>
                <span className="text-slate-400"> / </span>
                <span>{timeline.totalDurationSec.toFixed(1)}s</span>
                {audioDataUrl && (
                  <span className="ml-2 text-emerald-600 dark:text-emerald-400">
                    (Zsynchronizowano z WAV)
                  </span>
                )}
              </div>
            </div>

            <input
              type="range"
              min={0}
              max={timeline.totalDurationSec}
              step={0.1}
              value={effectiveTimeSec}
              onChange={(e) => {
                const nextSec = Number(e.target.value);
                setSimPlaying(false);
                setSimClockSec(nextSec);
                if (audioDataUrl && onSeekAudio) {
                  onSeekAudio(nextSec, false);
                }
              }}
              className="w-full accent-amber-500 cursor-pointer"
            />

            {/* Phrase Cards Stream */}
            <div className="max-h-36 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
              {timeline.phrases.map((phr) => {
                const isCurrent = activePhrase?.index === phr.index;
                return (
                  <div
                    key={phr.index}
                    onClick={() => {
                      setSimPlaying(false);
                      setSimClockSec(phr.startSec);
                      if (audioDataUrl && onSeekAudio) {
                        onSeekAudio(phr.startSec, true);
                      }
                    }}
                    className={`px-3 py-2 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      isCurrent
                        ? 'bg-amber-500/10 text-slate-900 dark:text-white font-semibold'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono tabular-nums text-[11px] text-amber-600 dark:text-amber-400">
                        #{String(phr.index).padStart(2, '0')}
                      </span>
                      <span>{phr.text}</span>
                    </div>
                    <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
                      {phr.startSec.toFixed(1)}s – {phr.endSec.toFixed(1)}s
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Direct NLE & Subtitle Interchange Exporters for this Unit */}
          <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Eksport Kompatybilności NLE (DaVinci Resolve / Premiere / CapCut / FFmpeg)
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>24fps SMPTE &amp; UTF-8</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const srt = buildSrtSubtitles(unit, measuredWavDurationSec);
                  onDownloadTextFile(
                    `${unit.code.toLowerCase()}_captions.srt`,
                    srt,
                    'text/plain;charset=utf-8'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-amber-500 hover:text-slate-950 rounded-lg transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Pobierz .SRT (SubRip)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const vtt = buildWebVttSubtitles(unit, measuredWavDurationSec);
                  onDownloadTextFile(
                    `${unit.code.toLowerCase()}_safezone.vtt`,
                    vtt,
                    'text/vtt;charset=utf-8'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-amber-500 hover:text-slate-950 rounded-lg transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Pobierz .VTT (WebVTT Safe-Zone)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const edl = buildCmx3600Edl(unit, measuredWavDurationSec);
                  onDownloadTextFile(
                    `${unit.code.toLowerCase()}_timeline_24fps.edl`,
                    edl,
                    'text/plain;charset=utf-8'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-amber-500 hover:text-slate-950 rounded-lg transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Pobierz .EDL (CMX 3600 DaVinci / Premiere)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
