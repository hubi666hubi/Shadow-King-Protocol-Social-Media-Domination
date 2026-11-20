import { SwarmProductionUnit, SwarmBatchRecord } from '../types/swarm';

export type TtsVoiceName = 'Charon' | 'Fenrir' | 'Kore' | 'Puck' | 'Zephyr';

export type SafeZonePlatform = 'TikTok' | 'Instagram Reels' | 'YouTube Shorts';

export interface KineticWordToken {
  index: number;
  word: string;
  startSec: number;
  endSec: number;
  shotIndex: number;
  phraseGroupIndex: number;
}

export interface KineticPhraseChunk {
  index: number;
  text: string;
  words: KineticWordToken[];
  startSec: number;
  endSec: number;
  shotIndex: number;
}

/**
 * Estimates total duration in seconds from voiceover text (150 words/min default)
 * or uses the exact measured WAV duration when available.
 */
export function resolveUnitDurationSec(
  unit: SwarmProductionUnit,
  measuredWavDurationSec?: number
): number {
  if (measuredWavDurationSec && measuredWavDurationSec > 1) {
    return measuredWavDurationSec;
  }
  const words = (unit.voiceover_30_45s || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return Math.max(8, Number(((words.length / 150) * 60).toFixed(2)));
}

/**
 * Builds word-level kinetic tokens and 2-4 word phrase chunks synchronized
 * across the unit's total duration and mapped to shot indexes.
 */
export function buildKineticTimeline(
  unit: SwarmProductionUnit,
  measuredWavDurationSec?: number
): {
  totalDurationSec: number;
  words: KineticWordToken[];
  phrases: KineticPhraseChunk[];
} {
  const totalDurationSec = resolveUnitDurationSec(unit, measuredWavDurationSec);
  const rawWords = (unit.voiceover_30_45s || unit.hook || '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);

  if (rawWords.length === 0) {
    return { totalDurationSec, words: [], phrases: [] };
  }

  // Weight each word slightly by character length + punctuation pause
  const weights = rawWords.map((w) => {
    const base = Math.max(2, w.length);
    const pauseBonus = /[.!?]$/.test(w) ? 3.5 : /[,;:—-]$/.test(w) ? 1.8 : 0;
    return base + pauseBonus;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;

  const shotCount = Math.max(1, unit.shots?.length || 1);
  let cursorSec = 0;

  const words: KineticWordToken[] = rawWords.map((w, idx) => {
    const dur = (weights[idx] / totalWeight) * totalDurationSec;
    const startSec = Number(cursorSec.toFixed(3));
    cursorSec += dur;
    const endSec = Number(Math.min(totalDurationSec, cursorSec).toFixed(3));
    const progressRatio = idx / rawWords.length;
    const shotIndex = Math.min(shotCount - 1, Math.floor(progressRatio * shotCount));
    const phraseGroupIndex = Math.floor(idx / 3); // 3 words per kinetic caption card

    return {
      index: idx,
      word: w,
      startSec,
      endSec,
      shotIndex,
      phraseGroupIndex,
    };
  });

  // Group into 3-word kinetic caption cards (optimal for 9:16 short-form retention)
  const phrasesMap = new Map<number, KineticWordToken[]>();
  words.forEach((tok) => {
    const arr = phrasesMap.get(tok.phraseGroupIndex) || [];
    arr.push(tok);
    phrasesMap.set(tok.phraseGroupIndex, arr);
  });

  const phrases: KineticPhraseChunk[] = Array.from(phrasesMap.entries()).map(
    ([groupIdx, groupWords], idx) => ({
      index: idx + 1,
      text: groupWords.map((w) => w.word).join(' '),
      words: groupWords,
      startSec: groupWords[0].startSec,
      endSec: groupWords[groupWords.length - 1].endSec,
      shotIndex: groupWords[0].shotIndex,
    })
  );

  return {
    totalDurationSec,
    words,
    phrases,
  };
}

function formatSrtTimestamp(sec: number): string {
  const totalMs = Math.max(0, Math.round(sec * 1000));
  const hours = Math.floor(totalMs / 3600000);
  const mins = Math.floor((totalMs % 3600000) / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(
    secs
  ).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

function formatVttTimestamp(sec: number): string {
  return formatSrtTimestamp(sec).replace(',', '.');
}

function formatSmpte24Fps(sec: number, hourOffset = 1): string {
  const totalFrames = Math.max(0, Math.round(sec * 24));
  const hours = hourOffset + Math.floor(totalFrames / (3600 * 24));
  const mins = Math.floor((totalFrames % (3600 * 24)) / (60 * 24));
  const secs = Math.floor((totalFrames % (60 * 24)) / 24);
  const frames = totalFrames % 24;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(
    secs
  ).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
}

/**
 * Generates an industry-standard SubRip (.srt) file synchronized with the TTS voiceover.
 */
export function buildSrtSubtitles(
  unit: SwarmProductionUnit,
  measuredWavDurationSec?: number
): string {
  const { phrases } = buildKineticTimeline(unit, measuredWavDurationSec);
  return phrases
    .map((p) => {
      return [
        String(p.index),
        `${formatSrtTimestamp(p.startSec)} --> ${formatSrtTimestamp(p.endSec)}`,
        p.text,
      ].join('\n');
    })
    .join('\n\n');
}

/**
 * Generates a WebVTT (.vtt) file with 9:16 Safe-Zone positioning metadata (line:72%).
 */
export function buildWebVttSubtitles(
  unit: SwarmProductionUnit,
  measuredWavDurationSec?: number
): string {
  const { phrases } = buildKineticTimeline(unit, measuredWavDurationSec);
  const cues = phrases
    .map((p) => {
      return [
        `${p.index}`,
        `${formatVttTimestamp(p.startSec)} --> ${formatVttTimestamp(
          p.endSec
        )} line:72% position:50% align:middle`,
        p.text,
      ].join('\n');
    })
    .join('\n\n');

  return `WEBVTT - ${unit.code} (${unit.title_pl})\nKind: captions\nLanguage: pl\n\n${cues}\n`;
}

export interface StudioScriptCaptionMetadata {
  title: string;
  channel: string;
  hookText: string;
  bodyText: string;
  ctaText: string;
  wordsPerMinute?: number; // Defaults strictly to 150 words/min pace model (0.400s per word)
  wordsPerCue?: number; // Defaults to 3 words per retention cue
}

export interface StudioCaptionCue {
  index: number;
  section: 'HOOK' | 'BODY' | 'CTA';
  text: string;
  wordCount: number;
  startSec: number;
  endSec: number;
  srtTimecode: string;
  vttTimecode: string;
}

/**
 * Helper function for the Studio section that generates synchronized .srt and .webvtt
 * caption files from script metadata (Title, Channel, Hook, Body, CTA), strictly aligned
 * with the 150 words/min pace model (60 / 150 = 0.400 seconds per word).
 */
export function generateStudioScriptCaptions150Wpm(
  meta: StudioScriptCaptionMetadata
): {
  wpm: number;
  secondsPerWord: number;
  totalWords: number;
  totalDurationSec: number;
  cues: StudioCaptionCue[];
  srtContent: string;
  webvttContent: string;
} {
  const wpm = meta.wordsPerMinute && meta.wordsPerMinute > 0 ? meta.wordsPerMinute : 150;
  const secondsPerWord = 60 / wpm; // 0.400s at 150 WPM
  const wordsPerCue = meta.wordsPerCue && meta.wordsPerCue > 0 ? meta.wordsPerCue : 3;

  const sections: Array<{ label: 'HOOK' | 'BODY' | 'CTA'; raw: string }> = [
    { label: 'HOOK', raw: meta.hookText || '' },
    { label: 'BODY', raw: meta.bodyText || '' },
    { label: 'CTA', raw: meta.ctaText || '' },
  ];

  const cues: StudioCaptionCue[] = [];
  let globalWordCursor = 0;
  let cueIndex = 1;

  sections.forEach((sec) => {
    const cleanWords = sec.raw
      .replace(/\[.*?\]|\(.*?\)/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .filter(Boolean);

    for (let i = 0; i < cleanWords.length; i += wordsPerCue) {
      const slice = cleanWords.slice(i, i + wordsPerCue);
      if (slice.length === 0) continue;

      const startWordIdx = globalWordCursor;
      const endWordIdx = globalWordCursor + slice.length;
      globalWordCursor = endWordIdx;

      const startSec = Number((startWordIdx * secondsPerWord).toFixed(3));
      const endSec = Number((endWordIdx * secondsPerWord).toFixed(3));
      const srtTimecode = `${formatSrtTimestamp(startSec)} --> ${formatSrtTimestamp(endSec)}`;
      const vttTimecode = `${formatVttTimestamp(startSec)} --> ${formatVttTimestamp(
        endSec
      )} line:72% position:50% align:middle`;

      cues.push({
        index: cueIndex++,
        section: sec.label,
        text: slice.join(' '),
        wordCount: slice.length,
        startSec,
        endSec,
        srtTimecode,
        vttTimecode,
      });
    }
  });

  const totalWords = globalWordCursor;
  const totalDurationSec = Number((totalWords * secondsPerWord).toFixed(2));

  const srtContent = cues
    .map((c) => `${c.index}\n${c.srtTimecode}\n${c.text}`)
    .join('\n\n');

  const safeTitle = (meta.title || 'Studio Script').replace(/\r?\n/g, ' ').trim();
  const webvttContent = [
    `WEBVTT - ${safeTitle}`,
    `Kind: captions`,
    `Language: pl`,
    `NOTE Channel: ${meta.channel || '9:16 Vertical'} | Pace Model: ${wpm} WPM (${secondsPerWord.toFixed(
      3
    )}s/word) | Total Words: ${totalWords} | Total Duration: ${totalDurationSec}s`,
    ``,
    ...cues.map((c) => `${c.index}\n${c.vttTimecode}\n${c.text}\n`),
  ].join('\n');

  return {
    wpm,
    secondsPerWord,
    totalWords,
    totalDurationSec,
    cues,
    srtContent,
    webvttContent,
  };
}

/**
 * Generates an industry-standard CMX 3600 Edit Decision List (.edl) at 24fps
 * compatible with DaVinci Resolve, Adobe Premiere Pro, and Final Cut Pro.
 */
export function buildCmx3600Edl(
  unit: SwarmProductionUnit,
  measuredWavDurationSec?: number
): string {
  const totalDur = resolveUnitDurationSec(unit, measuredWavDurationSec);
  const shots = unit.shots && unit.shots.length > 0 ? unit.shots : [];
  const shotCount = Math.max(1, shots.length);

  const lines: string[] = [
    `TITLE: ${unit.code}_${unit.title_en.replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 32)}`,
    `FCM: NON-DROP FRAME`,
    ``,
  ];

  let recordCursorSec = 0;

  shots.forEach((shot, idx) => {
    const eventNum = String(idx + 1).padStart(3, '0');
    const reelName = `CEX11_${String(idx + 1).padStart(2, '0')}`;

    // Parse "00:00 - 00:03" if possible, else distribute proportionally
    const match = shot.time.match(/(\d+):(\d+)\s*-\s*(\d+):(\d+)/);
    let shotDur = totalDur / shotCount;
    if (match) {
      const s1 = Number(match[1]) * 60 + Number(match[2]);
      const s2 = Number(match[3]) * 60 + Number(match[4]);
      if (s2 > s1) {
        shotDur = s2 - s1;
      }
    }
    if (idx === shots.length - 1 && recordCursorSec < totalDur) {
      shotDur = Math.max(2, totalDur - recordCursorSec);
    }

    const srcIn = formatSmpte24Fps(0, 0);
    const srcOut = formatSmpte24Fps(shotDur, 0);
    const recIn = formatSmpte24Fps(recordCursorSec, 1);
    const recOut = formatSmpte24Fps(recordCursorSec + shotDur, 1);
    recordCursorSec += shotDur;

    lines.push(`${eventNum}  ${reelName} V     C        ${srcIn} ${srcOut} ${recIn} ${recOut}`);
    lines.push(`* FROM CLIP NAME: ${unit.code}_SHOT_${String(idx + 1).padStart(2, '0')}_9x16.MP4`);
    lines.push(`* COMMENT: VISUAL 9:16 SAFE-ZONE: ${shot.visual}`);
    lines.push(`* COMMENT: AUDIO CUE: ${shot.audio}`);
    lines.push(`* COMMENT: TTS SEGMENT: ${shot.voiceover}`);
    lines.push(``);
  });

  // Master TTS Audio Track Event (A1)
  const fullSrcIn = formatSmpte24Fps(0, 0);
  const fullSrcOut = formatSmpte24Fps(recordCursorSec, 0);
  const fullRecIn = formatSmpte24Fps(0, 1);
  const fullRecOut = formatSmpte24Fps(recordCursorSec, 1);
  const audioEventNum = String(shots.length + 1).padStart(3, '0');

  lines.push(
    `${audioEventNum}  TTS_WAV  A     C        ${fullSrcIn} ${fullSrcOut} ${fullRecIn} ${fullRecOut}`
  );
  lines.push(`* FROM CLIP NAME: ${unit.code.toLowerCase()}_tts_24khz.wav`);
  lines.push(`* COMMENT: MASTER GEMINI TTS VOICEOVER NORMALIZED TO -14.0 LUFS`);
  lines.push(``);

  return lines.join('\n');
}

/**
 * Generates an executable Python 3 + FFmpeg pipeline script with -14 LUFS loudness
 * normalization, sidechain audio ducking, 9:16 Safe-Zone scaling, and SRT subtitle burn-in.
 */
export function buildPythonFfmpegPipelineScript(batch: SwarmBatchRecord): string {
  const unitsJson = JSON.stringify(
    batch.items.map((u) => ({
      code: u.code,
      title_pl: u.title_pl,
      title_en: u.title_en,
      pillar: u.pillar,
      visual_9_16_prompt: u.visual_9_16_prompt,
      voiceover_tts: u.voiceover_30_45s,
    })),
    null,
    2
  );

  return `#!/usr/bin/env python3
"""
SHADOW KING PROTOCOL // CEX11 — AUTOMATED FFMPEG & -14 LUFS RENDERING PIPELINE
Batch: ${batch.batch_title}
Verification Verdict: ${batch.verdict}
Generated: ${batch.timestamp}

Wymagania:
  - Python 3.9+
  - Zainstalowany pakiet FFmpeg w PATH (z obsługą filtrów loudnorm, sidechaincompress, subtitles)

Funkcje potoku:
  1. Normalizacja ścieżki lektorskiej Gemini TTS (.wav) do standardu broadcast/social -14.0 LUFS (True Peak -1.5 dBTP).
  2. Automatyczny Audio Ducking (sidechaincompress) ściszający mroczny podkład synth podczas mówienia lektora.
  3. Kadrowanie i skalowanie wideo źródłowego do pionowego formatu 9:16 (1080x1920, 24fps, H.264 High Profile).
  4. Wypalanie napisów kinetycznych (.srt) w centralnej strefie bezpiecznej (Safe Zone 9:16, MarginV=420).
"""

import json
import subprocess
import sys
from pathlib import Path

BATCH_UNITS = ${unitsJson}

def run_ffmpeg_unit(code: str, raw_video: Path, tts_wav: Path, srt_file: Path, bgm_wav: Path, out_mp4: Path) -> None:
    """Składa pojedynczą jednostkę 9:16 z normalizacją -14 LUFS i audio duckingiem."""
    filter_complex = (
        # 1. Normalizacja głosu TTS do -14.0 LUFS
        "[1:a]loudnorm=I=-14.0:TP=-1.5:LRA=11.0,asplit=2[vo_norm][vo_sc];"
        # 2. Podkład muzyczny BGM + Sidechain Audio Ducking sterowany głosem lektora
        "[2:a]volume=0.28[bgm_low];"
        "[bgm_low][vo_sc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=280[bgm_ducked];"
        # 3. Miksowanie lektora i podkładu + finalny limiter
        "[vo_norm][bgm_ducked]amix=inputs=2:duration=first:dropout_transition=2,"
        "loudnorm=I=-14.0:TP=-1.5:LRA=11.0[a_final];"
        # 4. Skalowanie obrazu do 1080x1920 (9:16) + kontrast CEX11 + napisy w Safe Zone
        f"[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,"
        f"eq=contrast=1.08:brightness=-0.03:saturation=0.92,"
        f"subtitles='{srt_file.as_posix()}':force_style='Fontname=Plus Jakarta Sans,Fontsize=18,"
        f"PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=2,Alignment=2,MarginV=420'[v_final]"
    )

    cmd = [
        "ffmpeg", "-y",
        "-i", str(raw_video),
        "-i", str(tts_wav),
        "-i", str(bgm_wav),
        "-filter_complex", filter_complex,
        "-map", "[v_final]",
        "-map", "[a_final]",
        "-c:v", "libx264", "-profile:v", "high", "-pix_fmt", "yuv420p", "-r", "24", "-crf", "18",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        str(out_mp4),
    ]
    print(f"[CEX11 FFmpeg] Renderowanie jednostki {code} -> {out_mp4} (-14.0 LUFS)...")
    subprocess.run(cmd, check=True)


def main() -> int:
    work_dir = Path("./cex11_render_workspace")
    work_dir.mkdir(parents=True, exist_ok=True)
    print(f"[SHADOW KING PROTOCOL] Katalog roboczy: {work_dir.resolve()}")
    print(f"[SHADOW KING PROTOCOL] Załadowano {len(BATCH_UNITS)} jednostek z paczki.")

    for unit in BATCH_UNITS:
        code = unit["code"].lower()
        raw_video = work_dir / f"{code}_raw_9x16.mp4"
        tts_wav = work_dir / f"{code}_tts_24khz.wav"
        srt_file = work_dir / f"{code}_captions.srt"
        bgm_wav = work_dir / "dark_synth_drone.wav"
        out_mp4 = work_dir / f"{code}_MASTER_9x16_14LUFS.mp4"

        print(f"  -> Jednostka [{unit['code']}]: {unit['title_pl']}")
        if raw_video.exists() and tts_wav.exists() and srt_file.exists() and bgm_wav.exists():
            run_ffmpeg_unit(unit["code"], raw_video, tts_wav, srt_file, bgm_wav, out_mp4)
        else:
            print(f"     [INFO] Oczekiwanie na pliki wejściowe w {work_dir}: {tts_wav.name}, {srt_file.name}, {raw_video.name}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
`;
}

export interface ProductionItemCmx3600Input {
  id: string;
  code: string;
  title: string;
  channel: string;
  format: string;
  durationSec: number;
  hookText: string;
  bodyText?: string;
  ctaText: string;
  owner?: string;
  scheduledDate?: string;
  measuredWavDurationSec?: number;
  voiceName?: string;
  mappedShots?: Array<{
    shotIndex: number;
    startSec: number;
    endSec: number;
    time: string;
  }>;
}

export interface Cmx3600EdlOptions {
  fps?: 24 | 25 | 30 | 60;
  startHourRecord?: number;
  includeBgmTrack?: boolean;
  includeMarkers?: boolean;
}

function formatSmpteTimecode(sec: number, fps: number, hourOffset = 0): string {
  const safeFps = fps > 0 ? fps : 24;
  const totalFrames = Math.max(0, Math.round(sec * safeFps));
  const framesPerHour = 3600 * safeFps;
  const framesPerMin = 60 * safeFps;

  const hours = hourOffset + Math.floor(totalFrames / framesPerHour);
  const mins = Math.floor((totalFrames % framesPerHour) / framesPerMin);
  const secs = Math.floor((totalFrames % framesPerMin) / safeFps);
  const frames = totalFrames % safeFps;

  return [
    String(hours).padStart(2, '0'),
    String(mins).padStart(2, '0'),
    String(secs).padStart(2, '0'),
    String(frames).padStart(2, '0'),
  ].join(':');
}

function sanitizeAsciiEdlString(input: string, maxLen = 68): string {
  const mapDiacritics: Record<string, string> = {
    ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z',
    Ą: 'A', Ć: 'C', Ę: 'E', Ł: 'L', Ń: 'N', Ó: 'O', Ś: 'S', Ź: 'Z', Ż: 'Z',
  };
  return input
    .split('')
    .map((ch) => mapDiacritics[ch] || ch)
    .join('')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function format8CharReelName(rawReel: string): string {
  const cleaned = sanitizeAsciiEdlString(rawReel, 8)
    .toUpperCase()
    .replace(/[^A-Z0-9_]/g, '');
  return (cleaned || 'AX').slice(0, 8).padEnd(8, ' ');
}

/**
 * Helper function to export any ProductionItem (or Studio script item) as an industry-standard
 * CMX 3600 EDL (.edl) file for cross-compatibility with DaVinci Resolve and Adobe Premiere Pro.
 *
 * Includes:
 * - Standard 8-character Reel IDs and strict CMX 3600 column alignment
 * - Video Cut Events (V C) for Hook (0:00-0:03), Core Narrative Body, and CTA Close
 *   (or exact Gemini TTS mappedShots windows when synthesized audio is present)
 * - Audio Track 1 (A C) linked to the 24kHz Gemini TTS Master WAV file (-14.0 LUFS)
 * - Audio Track 2 (A2 C) linked to the Sidechain-Ducked Dark Synth BGM stem
 * - DaVinci Resolve & Premiere Pro timeline markers (* LOC:) for Hook, Retention Pivot, and CTA
 */
export function generateProductionItemCmx3600Edl(
  item: ProductionItemCmx3600Input,
  options: Cmx3600EdlOptions = {}
): {
  filename: string;
  edlContent: string;
  eventCount: number;
  totalDurationSec: number;
  fps: number;
} {
  const fps = options.fps || 24;
  const startHourRecord = options.startHourRecord ?? 1;
  const includeBgmTrack = options.includeBgmTrack ?? true;
  const includeMarkers = options.includeMarkers ?? true;

  const totalDurationSec = Math.max(
    6,
    Number(
      (item.measuredWavDurationSec && item.measuredWavDurationSec > 1
        ? item.measuredWavDurationSec
        : item.durationSec || 45
      ).toFixed(2)
    )
  );

  const safeCode = sanitizeAsciiEdlString(item.code || 'SKP-2026', 16).replace(/\s+/g, '_');
  const safeTitle = sanitizeAsciiEdlString(item.title || 'SHADOW_KING_PRODUCTION', 48);

  // Build shot segments either from Gemini TTS mappedShots or deterministic 3-stage structure (Hook / Body / CTA)
  const segments: Array<{
    index: number;
    phase: 'HOOK_3S' | 'CORE_BODY' | 'CTA_OUTRO';
    startSec: number;
    endSec: number;
    dialogueText: string;
    markerColor: 'RED' | 'YELLOW' | 'GREEN';
  }> = [];

  if (item.mappedShots && item.mappedShots.length > 0) {
    item.mappedShots.forEach((ms, idx) => {
      const phase: 'HOOK_3S' | 'CORE_BODY' | 'CTA_OUTRO' =
        idx === 0
          ? 'HOOK_3S'
          : idx === item.mappedShots!.length - 1
          ? 'CTA_OUTRO'
          : 'CORE_BODY';
      const dialogueText =
        phase === 'HOOK_3S'
          ? item.hookText
          : phase === 'CTA_OUTRO'
          ? item.ctaText
          : item.bodyText || item.title;

      segments.push({
        index: idx + 1,
        phase,
        startSec: ms.startSec,
        endSec: ms.endSec,
        dialogueText: sanitizeAsciiEdlString(dialogueText, 64),
        markerColor: phase === 'HOOK_3S' ? 'RED' : phase === 'CORE_BODY' ? 'YELLOW' : 'GREEN',
      });
    });
  } else {
    const hookDur = Math.min(3.0, Number((totalDurationSec * 0.15).toFixed(2)));
    const ctaDur = Math.min(4.0, Number((totalDurationSec * 0.18).toFixed(2)));
    const bodyDur = Math.max(1.0, Number((totalDurationSec - hookDur - ctaDur).toFixed(2)));

    segments.push(
      {
        index: 1,
        phase: 'HOOK_3S',
        startSec: 0,
        endSec: hookDur,
        dialogueText: sanitizeAsciiEdlString(item.hookText, 64),
        markerColor: 'RED',
      },
      {
        index: 2,
        phase: 'CORE_BODY',
        startSec: hookDur,
        endSec: Number((hookDur + bodyDur).toFixed(2)),
        dialogueText: sanitizeAsciiEdlString(item.bodyText || item.title, 64),
        markerColor: 'YELLOW',
      },
      {
        index: 3,
        phase: 'CTA_OUTRO',
        startSec: Number((hookDur + bodyDur).toFixed(2)),
        endSec: totalDurationSec,
        dialogueText: sanitizeAsciiEdlString(item.ctaText, 64),
        markerColor: 'GREEN',
      }
    );
  }

  const lines: string[] = [
    `TITLE: ${safeCode} - ${safeTitle}`,
    `FCM: NON-DROP FRAME`,
    ``,
  ];

  let eventCounter = 1;
  const compactReelPrefix = safeCode.replace(/[^A-Z0-9]/gi, '').slice(-5) || 'SKP01';

  // 1. Video Track V1 Events
  segments.forEach((seg) => {
    const evNum = String(eventCounter++).padStart(3, '0');
    const reelId = format8CharReelName(`${compactReelPrefix}V${seg.index}`);
    const segDur = Math.max(0.5, seg.endSec - seg.startSec);

    const srcIn = formatSmpteTimecode(0, fps, 0);
    const srcOut = formatSmpteTimecode(segDur, fps, 0);
    const recIn = formatSmpteTimecode(seg.startSec, fps, startHourRecord);
    const recOut = formatSmpteTimecode(seg.endSec, fps, startHourRecord);

    const clipFilename = `${safeCode.toLowerCase()}_shot_${String(seg.index).padStart(
      2,
      '0'
    )}_${seg.phase.toLowerCase()}_9x16.mp4`;

    lines.push(`${evNum}  ${reelId} V     C        ${srcIn} ${srcOut} ${recIn} ${recOut}`);
    lines.push(`* FROM CLIP NAME: ${clipFilename}`);
    lines.push(`* SOURCE FILE: ${clipFilename}`);
    lines.push(
      `* COMMENT: [${seg.phase}] CHANNEL: ${sanitizeAsciiEdlString(
        item.channel,
        24
      )} | FORMAT: ${sanitizeAsciiEdlString(item.format, 24)}`
    );
    lines.push(`* COMMENT: DIALOGUE: ${seg.dialogueText}`);
    if (includeMarkers) {
      lines.push(`* LOC: ${recIn} ${seg.markerColor} ${seg.phase}_${safeCode}`);
    }
    lines.push(``);
  });

  // 2. Audio Track A1 Event (Gemini TTS 24kHz WAV Master Voiceover)
  const voEvNum = String(eventCounter++).padStart(3, '0');
  const voReel = format8CharReelName('TTS_WAV');
  const fullSrcIn = formatSmpteTimecode(0, fps, 0);
  const fullSrcOut = formatSmpteTimecode(totalDurationSec, fps, 0);
  const fullRecIn = formatSmpteTimecode(0, fps, startHourRecord);
  const fullRecOut = formatSmpteTimecode(totalDurationSec, fps, startHourRecord);
  const voiceTag = sanitizeAsciiEdlString(item.voiceName || 'Charon', 12);
  const wavFilename = `${safeCode.toLowerCase()}_${voiceTag.toLowerCase()}_24khz.wav`;

  lines.push(
    `${voEvNum}  ${voReel} A     C        ${fullSrcIn} ${fullSrcOut} ${fullRecIn} ${fullRecOut}`
  );
  lines.push(`* FROM CLIP NAME: ${wavFilename}`);
  lines.push(`* SOURCE FILE: ${wavFilename}`);
  lines.push(
    `* COMMENT: GEMINI TTS 24000HZ 16-BIT MONO WAV | TARGET LOUDNESS: -14.0 LUFS | VOICE: ${voiceTag}`
  );
  lines.push(``);

  // 3. Audio Track A2 Event (Sidechain-Ducked Dark Synth BGM Stem)
  if (includeBgmTrack) {
    const bgmEvNum = String(eventCounter++).padStart(3, '0');
    const bgmReel = format8CharReelName('BGM_DRN');
    const bgmFilename = `cex11_dark_synth_drone_sidechain_ducked.wav`;

    lines.push(
      `${bgmEvNum}  ${bgmReel} A2    C        ${fullSrcIn} ${fullSrcOut} ${fullRecIn} ${fullRecOut}`
    );
    lines.push(`* FROM CLIP NAME: ${bgmFilename}`);
    lines.push(`* SOURCE FILE: ${bgmFilename}`);
    lines.push(
      `* COMMENT: BGM BED DUCKED VIA SIDECHAINCOMPRESS (RATIO 6:1, ATTACK 15MS, RELEASE 280MS)`
    );
    lines.push(``);
  }

  return {
    filename: `${safeCode}_CMX3600_${fps}fps.edl`,
    edlContent: lines.join('\n'),
    eventCount: eventCounter - 1,
    totalDurationSec,
    fps,
  };
}

/**
 * Helper function to export an entire sequence of ProductionItems into a single
 * multi-item master assembly CMX 3600 EDL timeline for DaVinci Resolve & Premiere Pro.
 */
export function exportProductionItemsBatchCmx3600Edl(
  items: ProductionItemCmx3600Input[],
  batchTitle = 'SHADOW_KING_MASTER_TIMELINE',
  fps: 24 | 25 | 30 | 60 = 24
): {
  filename: string;
  edlContent: string;
  eventCount: number;
  totalDurationSec: number;
} {
  const safeBatchTitle = sanitizeAsciiEdlString(batchTitle, 52);
  const lines: string[] = [
    `TITLE: ${safeBatchTitle}`,
    `FCM: NON-DROP FRAME`,
    ``,
  ];

  let eventCounter = 1;
  let timelineRecordCursorSec = 0;
  const gapBetweenItemsSec = 2.0; // 2-second slate spacing between items on master timeline

  items.forEach((item, itemIdx) => {
    const itemDur = Math.max(
      6,
      Number(
        (item.measuredWavDurationSec && item.measuredWavDurationSec > 1
          ? item.measuredWavDurationSec
          : item.durationSec || 45
        ).toFixed(2)
      )
    );
    const safeCode = sanitizeAsciiEdlString(item.code || `UNIT_${itemIdx + 1}`, 14).replace(
      /\s+/g,
      '_'
    );
    const reelV = format8CharReelName(`U${String(itemIdx + 1).padStart(2, '0')}_V1`);
    const reelA = format8CharReelName(`U${String(itemIdx + 1).padStart(2, '0')}_VO`);

    const srcIn = formatSmpteTimecode(0, fps, 0);
    const srcOut = formatSmpteTimecode(itemDur, fps, 0);
    const recIn = formatSmpteTimecode(timelineRecordCursorSec, fps, 1);
    const recOut = formatSmpteTimecode(timelineRecordCursorSec + itemDur, fps, 1);

    const vEvNum = String(eventCounter++).padStart(3, '0');
    lines.push(`${vEvNum}  ${reelV} V     C        ${srcIn} ${srcOut} ${recIn} ${recOut}`);
    lines.push(`* FROM CLIP NAME: ${safeCode.toLowerCase()}_master_9x16.mp4`);
    lines.push(
      `* COMMENT: UNIT #${itemIdx + 1} [${safeCode}] ${sanitizeAsciiEdlString(item.title, 48)}`
    );
    lines.push(`* LOC: ${recIn} CYAN ${safeCode}_START`);
    lines.push(``);

    const aEvNum = String(eventCounter++).padStart(3, '0');
    lines.push(`${aEvNum}  ${reelA} A     C        ${srcIn} ${srcOut} ${recIn} ${recOut}`);
    lines.push(`* FROM CLIP NAME: ${safeCode.toLowerCase()}_tts_24khz.wav`);
    lines.push(`* COMMENT: GEMINI TTS WAV (-14.0 LUFS) FOR ${safeCode}`);
    lines.push(``);

    timelineRecordCursorSec += itemDur + gapBetweenItemsSec;
  });

  return {
    filename: `ShadowKing_Pipeline_Master_CMX3600_${fps}fps.edl`,
    edlContent: lines.join('\n'),
    eventCount: eventCounter - 1,
    totalDurationSec: Number(timelineRecordCursorSec.toFixed(2)),
  };
}

