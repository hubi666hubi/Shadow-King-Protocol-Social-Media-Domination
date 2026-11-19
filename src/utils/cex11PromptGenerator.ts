import { Channel } from '../data/campaigns';

export type Cex11LightingPreset =
  | 'Obsidian Neon & Amber Rim'
  | 'Bio-Digital Emerald & Wet Asphalt'
  | 'High-Contrast Monochrome Cyber-Noir'
  | 'Crimson Telemetry & Volumetric Fog';

export type Cex11CameraRig =
  | 'Anamorphic 35mm Low-Angle Push-In'
  | 'FPV Micro-Drone Precision Orbit'
  | 'Macro Probe Lens Rack Focus'
  | 'Steadicam Tracking Shot 50mm T1.4';

export type VideoEngineTarget = 'Universal (Veo / Sora)' | 'Runway Gen-3 Alpha' | 'Kling 1.6 Pro' | 'Luma Dream Machine';

export interface Cex11GeneratorConfig {
  lighting: Cex11LightingPreset;
  cameraRig: Cex11CameraRig;
  engine: VideoEngineTarget;
  motionIntensity: number; // 1 to 10
  includeNegativePrompt: boolean;
}

export interface GeneratedCex11Scene {
  id: string;
  sceneNumber: number;
  timecodeStart: string;
  timecodeEnd: string;
  durationSec: number;
  sourceSegment: string;
  visualAnchor: string;
  cameraDirective: string;
  promptText: string;
  negativePrompt: string;
}

const KEYWORD_VISUAL_MAP: Array<{ keywords: string[]; visual: string }> = [
  {
    keywords: ['uwag', 'zatrzym', 'sekund', 'hook', 'otwarc', 'wzrok', 'widz'],
    visual:
      'macro extreme close-up of a cybernetic optical iris dilating in dark obsidian void, holographic retention waveform spikes reflecting on glass cornea',
  },
  {
    keywords: ['lejek', 'architektur', 'system', 'skalowan', 'proces', 'matryc', 'schemat'],
    visual:
      'monolithic brutalist server citadel in rain-drenched Neo-Warsaw metropolis, suspended fiber-optic conduits pulsing with golden data packets',
  },
  {
    keywords: ['kadr', 'dynamik', 'montaż', 'cięci', 'wideo', 'rolk', 'kamer'],
    visual:
      'high-speed robotic cinema arm gliding across a dark carbon-fiber studio console, floating holographic timeline tracks splitting in mid-air',
  },
  {
    keywords: ['dźwięk', 'mikrofon', 'audio', 'szum', 'głos'],
    visual:
      'matte-black acoustic chamber with levitating ferrofluid soundwaves reacting to low-frequency bass, subtle amber laser grid scanning the waveform',
  },
  {
    keywords: ['konwersj', 'wynik', 'przychód', 'sprzedaż', 'b2b', 'lead', 'zasięg', 'algorytm'],
    visual:
      'futuristic underground command deck with translucent obsidian terminals displaying cascading biometric telemetry and neural network nodes',
  },
  {
    keywords: ['cta', 'działan', 'link', 'bio', 'pobierz', 'sprawdź', 'końc'],
    visual:
      'minimalist dark monolith portal illuminating in deep volumetric mist, sharp geometric light beam converging on a central focal emblem',
  },
];

function inferVisualSubject(text: string, fallbackIndex: number): string {
  const lower = text.toLowerCase();
  for (const entry of KEYWORD_VISUAL_MAP) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry.visual;
    }
  }

  const fallbacks = [
    'cyberpunk command studio bathed in deep shadows, rain streaking down armored panoramic glass over a dark megacity skyline',
    'precision hardware terminal on wet basalt surface, holographic wireframes projecting above matte carbon casing',
    'lone strategist silhouette standing before a towering dark-grid data wall, volumetric light rays cutting through nocturnal haze',
    'high-contrast cyber-noir corridor with brushed titanium panels and subtle amber optical fibers pulsing in sync',
  ];
  return fallbacks[fallbackIndex % fallbacks.length];
}

function formatTimecode(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getChannelAspectRatio(channel: Channel): string {
  if (channel === 'LinkedIn Video') return '4:5';
  if (channel === 'X / Twitter') return '16:9';
  return '9:16';
}

export function generateCex11Prompts(
  title: string,
  body: string,
  channel: Channel,
  totalDurationSec: number,
  config: Cex11GeneratorConfig
): {
  masterPrompt: string;
  scenes: GeneratedCex11Scene[];
  aspectRatio: string;
} {
  const cleanTitle = title.trim() || 'Bez tytułu — sekwencja produkcyjna';
  const aspectRatio = getChannelAspectRatio(channel);

  // Split body into meaningful segments (by newline or numbered bullets)
  const rawSegments = body
    .split(/\n+/)
    .map((line) => line.replace(/^\s*\d+[.)]\s*/, '').trim())
    .filter((line) => line.length > 0);

  const segments =
    rawSegments.length > 0
      ? rawSegments
      : ['Główna ekspozycja wizualna tematu w estetyce CEX11 dark cyberpunk'];

  // Combine title as Scene 1 (Opening / Hook Context) + body segments
  const allBeats = [
    `[Kontekst Tytułu] ${cleanTitle}`,
    ...segments.map((seg, idx) => `[Sekcja Body #${idx + 1}] ${seg}`),
  ];

  const safeDuration = Math.max(12, totalDurationSec || 45);
  const sceneCount = allBeats.length;

  // Allocate 3 seconds to Scene 1 (Opening Title Visual) and distribute remaining time across body segments
  const firstSceneDur = Math.min(4, Math.max(3, Math.round(safeDuration * 0.12)));
  const remainingDur = Math.max(sceneCount - 1, safeDuration - firstSceneDur);
  const perBodySceneDur =
    sceneCount > 1 ? Math.max(3, Math.floor(remainingDur / (sceneCount - 1))) : safeDuration;

  const cameraVariations = [
    config.cameraRig,
    'Slow lateral dolly across dark foreground occluders, 40mm anamorphic T2.0',
    'Dynamic low-angle tilt up with subtle handheld micro-parallax, shallow depth of field',
    'Precision macro push-in through volumetric haze, crisp optical bokeh highlights',
    'Locked-off architectural symmetry shot with high-velocity light trails in background',
  ];

  const negativePrompt =
    'bright daylight, oversaturated cartoon colors, flat lighting, low resolution, blurry faces, deformed geometry, watermark, text overlay gibberish, washed-out shadows';

  let currentSec = 0;

  const scenes: GeneratedCex11Scene[] = allBeats.map((beat, idx) => {
    const isLast = idx === allBeats.length - 1;
    const dur =
      idx === 0
        ? firstSceneDur
        : isLast
        ? Math.max(3, safeDuration - currentSec)
        : perBodySceneDur;

    const startTc = formatTimecode(currentSec);
    const endTc = formatTimecode(currentSec + dur);
    currentSec += dur;

    const rawText = beat.replace(/^\[.*?\]\s*/, '');
    const visualSubject = inferVisualSubject(rawText, idx);
    const cameraDirective = cameraVariations[idx % cameraVariations.length];

    const enginePrefix =
      config.engine === 'Runway Gen-3 Alpha'
        ? '[Gen-3 Alpha · CEX11 Protocol]'
        : config.engine === 'Kling 1.6 Pro'
        ? '[Kling 1.6 Pro · High-Dynamic Motion]'
        : config.engine === 'Luma Dream Machine'
        ? '[Luma Keyframe · CEX11]'
        : '[CEX11 Dark/Cyberpunk Master]';

    const promptText = `${enginePrefix} Style: CEX11 dark dystopian cyberpunk cinematography. Subject inspired by "${rawText}": ${visualSubject}. Camera: ${cameraDirective}, motion dynamics ${config.motionIntensity}/10. Lighting: ${config.lighting}, deep crushed blacks, raytraced reflections on wet carbon and brushed titanium, atmospheric subsurface scattering. Format: ${aspectRatio} vertical/social cinema, 8k photorealistic RAW, 24fps film grain.`;

    return {
      id: `cex11-scene-${idx + 1}`,
      sceneNumber: idx + 1,
      timecodeStart: startTc,
      timecodeEnd: endTc,
      durationSec: dur,
      sourceSegment: beat,
      visualAnchor: visualSubject,
      cameraDirective,
      promptText,
      negativePrompt,
    };
  });

  const masterVisual = inferVisualSubject(`${cleanTitle} ${body}`, 0);
  const masterPrompt = `[CEX11 MASTER SEQUENCE · ${aspectRatio}] Dark cyberpunk cinematic production for "${cleanTitle}". Core visual motif: ${masterVisual}. Aesthetic signature: CEX11 protocol, ${config.lighting}, ${config.cameraRig}, motion scale ${config.motionIntensity}/10, obsidian brutalist textures, high-contrast chiaroscuro shadow grading, anamorphic lens characteristics, 8k cinema RAW.`;

  return {
    masterPrompt,
    scenes,
    aspectRatio,
  };
}
