export type DoctrinePillar =
  | 'Aesthetic Temple (35%)'
  | 'Gnosis of Power (35%)'
  | 'Shadow Integration (20%)'
  | 'Manifested Reality (10%)';

export type SwarmAgentId = 'strategist' | 'director' | 'critic' | 'iron_gate';

export type SwarmAgentStatus = 'idle' | 'running' | 'completed' | 'repaired' | 'failed';

export type IronGateVerdict = 'VERIFIED' | 'REPAIRED' | 'FAILED' | 'PENDING';

export type EdgeRegenerateMode =
  | 'sharpen_hook'
  | 'condense_tts'
  | 'amplify_cex11_darkness'
  | 'full_unit_rewrite';

export interface ShotTimelineEntry {
  time: string; // e.g., "00:00 - 00:03"
  visual: string; // 9:16 framing with safe UI zones
  audio: string; // SFX / dark synth music / pauses
  voiceover: string; // pure TTS text without stage directions
  startSec?: number; // Exact mapped start time in seconds on the WAV timeline
  endSec?: number; // Exact mapped end time in seconds on the WAV timeline
}

export interface PersistedUnitTtsMeta {
  voiceName: string;
  durationSec: number;
  sampleRate: number;
  targetLufs: number;
  synthesizedAt: string;
}

export interface SwarmProductionUnit {
  id: number;
  code: string;
  pillar: DoctrinePillar | string;
  format: string; // e.g. "Short/Reel 9:16 (45s)" or "Story Sequence 9:16"
  hook: string; // Challenge + Intrigue
  voiceover_30_45s: string; // Full pure TTS voiceover
  shots: ShotTimelineEntry[];
  visual_9_16_prompt: string; // 1080x1920 CEX11 dark cyberpunk prompt
  visual_16_9_prompt: string; // 1920x1080 widescreen CEX11 prompt
  caption: string; // Statement + Deepening + Question to the Self
  title_pl: string; // < 60 chars
  title_en: string; // < 60 chars
  tags: string[];
  critic_note?: string;
  tts_audio?: PersistedUnitTtsMeta;
}

export interface StrategistPlanItem {
  id: number;
  pillar: string;
  format: string;
  core_angle: string;
  target_hook_direction: string;
}

export interface StrategistPlanOutput {
  batch_title: string;
  strategic_doctrine_summary: string;
  pillar_distribution: {
    aesthetic_temple_pct: number;
    gnosis_of_power_pct: number;
    shadow_integration_pct: number;
    manifested_reality_pct: number;
  };
  planned_units: StrategistPlanItem[];
}

export interface CriticAuditOutput {
  batch_title: string;
  critic_summary: string;
  slop_phrases_purged: number;
  items: SwarmProductionUnit[];
}

export interface SwarmTelemetryLog {
  id: string;
  timestamp: string;
  agent: SwarmAgentId;
  agentLabel: string;
  level: 'info' | 'success' | 'warn' | 'error';
  message: string;
  detail?: string;
}

export interface IronGateValidationResult {
  isValid: boolean;
  verdict: IronGateVerdict;
  issues: string[];
  checkedFieldsCount: number;
  autoRepairedCount: number;
}

export interface SwarmBatchRecord {
  id: string;
  timestamp: string;
  directivePrompt: string;
  modeLabel: string;
  batch_title: string;
  strategic_doctrine_summary: string;
  critic_summary: string;
  slop_phrases_purged: number;
  verdict: IronGateVerdict;
  validationIssues: string[];
  repairAttempts: number;
  items: SwarmProductionUnit[];
}

/**
 * Agent 4: IRON VERIFICATION GATE — Deterministic Validator
 * Checks JSON schema completeness, <60 char bilingual titles, non-empty shots,
 * pure TTS voiceover rules, and 4-pillar adherence.
 */
export function runIronVerificationGate(
  items: SwarmProductionUnit[]
): {
  validation: IronGateValidationResult;
  normalizedItems: SwarmProductionUnit[];
  needsLlmRepair: boolean;
} {
  const issues: string[] = [];
  let checkedFieldsCount = 0;
  let autoRepairedCount = 0;
  let needsLlmRepair = false;

  if (!Array.isArray(items) || items.length === 0) {
    return {
      validation: {
        isValid: false,
        verdict: 'FAILED',
        issues: ['Brak wygenerowanych jednostek w tablicy wyjściowej JSON.'],
        checkedFieldsCount: 0,
        autoRepairedCount: 0,
      },
      normalizedItems: [],
      needsLlmRepair: true,
    };
  }

  const validPillars = [
    'Aesthetic Temple',
    'Gnosis of Power',
    'Shadow Integration',
    'Manifested Reality',
  ];

  const normalizedItems: SwarmProductionUnit[] = items.map((raw, idx) => {
    const unitNum = idx + 1;
    checkedFieldsCount += 11;

    let titlePl = (raw.title_pl || '').trim();
    let titleEn = (raw.title_en || '').trim();

    if (!titlePl) {
      issues.push(`Jednostka #${unitNum}: Brak tytułu PL.`);
      needsLlmRepair = true;
    } else if (titlePl.length > 60) {
      issues.push(
        `Jednostka #${unitNum}: Tytuł PL przekroczył limit 60 znaków (${titlePl.length} zn.) — przycięto deterministycznie.`
      );
      titlePl = titlePl.slice(0, 57).trim() + '...';
      autoRepairedCount++;
    }

    if (!titleEn) {
      issues.push(`Jednostka #${unitNum}: Brak tytułu EN.`);
      needsLlmRepair = true;
    } else if (titleEn.length > 60) {
      issues.push(
        `Jednostka #${unitNum}: Tytuł EN przekroczył limit 60 znaków (${titleEn.length} zn.) — przycięto deterministycznie.`
      );
      titleEn = titleEn.slice(0, 57).trim() + '...';
      autoRepairedCount++;
    }

    let hook = (raw.hook || '').trim();
    if (!hook || hook.length < 12) {
      issues.push(`Jednostka #${unitNum}: Hook jest pusty lub zbyt krótki (<12 zn.).`);
      needsLlmRepair = true;
    }

    // Strip any accidental stage directions [w nawiasach] from pure TTS voiceover
    let voiceover = (raw.voiceover_30_45s || '').trim();
    if (/\[.*?\]|\(.*?\)/.test(voiceover)) {
      voiceover = voiceover.replace(/\[.*?\]|\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
      issues.push(
        `Jednostka #${unitNum}: Usunięto didaskalia z pola voiceover_30_45s dla czystości silnika TTS.`
      );
      autoRepairedCount++;
    }
    if (!voiceover || voiceover.length < 25) {
      issues.push(`Jednostka #${unitNum}: Brak kompletnej ścieżki lektorskiej TTS.`);
      needsLlmRepair = true;
    }

    let pillar = (raw.pillar || '').trim();
    const matchesPillar = validPillars.some((p) =>
      pillar.toLowerCase().includes(p.toLowerCase())
    );
    if (!matchesPillar) {
      const fallbackPillar =
        idx % 4 === 0
          ? 'Aesthetic Temple (35%)'
          : idx % 4 === 1
          ? 'Gnosis of Power (35%)'
          : idx % 4 === 2
          ? 'Shadow Integration (20%)'
          : 'Manifested Reality (10%)';
      issues.push(
        `Jednostka #${unitNum}: Nierozpoznany filar "${pillar}" — przypisano ${fallbackPillar}.`
      );
      pillar = fallbackPillar;
      autoRepairedCount++;
    }

    let shots = Array.isArray(raw.shots) ? raw.shots : [];
    if (shots.length === 0) {
      issues.push(
        `Jednostka #${unitNum}: Brak rozbicia ujęć (shots) — zrekonstruowano oś czasu 9:16 z tekstu TTS.`
      );
      shots = [
        {
          time: '00:00 - 00:03',
          visual: `9:16 Safe-Zone Macro Frame: ${raw.visual_9_16_prompt || 'High-contrast obsidian shadow subject'}`,
          audio: 'Sub-bass impact 40Hz + metallic transient pause',
          voiceover: hook,
        },
        {
          time: '00:03 - 00:32',
          visual: '9:16 Anamorphic tracking shot through dark brutalist studio architecture, UI safe margins top 15% / bottom 22%',
          audio: 'Dark industrial synth pulse 92 BPM, low-pass filter',
          voiceover: voiceover,
        },
      ];
      autoRepairedCount++;
    } else {
      shots = shots.map((s) => ({
        time: (s.time || '00:00 - 00:05').trim(),
        visual: (s.visual || '9:16 Dark Cyberpunk Framing (Safe UI Zones)').trim(),
        audio: (s.audio || 'Dark industrial drone + crisp room reverb').trim(),
        voiceover: (s.voiceover || '').replace(/\[.*?\]/g, '').trim(),
        startSec: typeof s.startSec === 'number' ? s.startSec : undefined,
        endSec: typeof s.endSec === 'number' ? s.endSec : undefined,
      }));
    }

    const visual916 =
      (raw.visual_9_16_prompt || '').trim() ||
      '1080x1920 9:16 vertical cinema, CEX11 dark cyberpunk realism, obsidian brutalist interior, rain-streaked glass, amber rim light, UI-safe center composition, 8k RAW';
    const visual169 =
      (raw.visual_16_9_prompt || '').trim() ||
      '1920x1080 16:9 widescreen anamorphic cinema, CEX11 dark cyberpunk realism, monolithic command deck, volumetric fog, deep chiaroscuro shadows, 8k RAW';

    const caption = (raw.caption || '').trim();
    if (!caption) {
      issues.push(`Jednostka #${unitNum}: Brak opisu (Caption).`);
      needsLlmRepair = true;
    }

    const tags =
      Array.isArray(raw.tags) && raw.tags.length > 0
        ? raw.tags.map((t) => (t.startsWith('#') ? t : `#${t.replace(/\s+/g, '')}`))
        : ['#ShadowKingProtocol', '#CEX11', '#GnosisOfPower', '#DarkAesthetics'];

    return {
      id: unitNum,
      code: raw.code || `CEX11-${String(unitNum).padStart(2, '0')}`,
      pillar,
      format: (raw.format || 'Short / Reel 9:16 (45s)').trim(),
      hook,
      voiceover_30_45s: voiceover,
      shots,
      visual_9_16_prompt: visual916,
      visual_16_9_prompt: visual169,
      caption,
      title_pl: titlePl,
      title_en: titleEn,
      tags,
      critic_note: raw.critic_note || 'Wyeliminowano bierną składnię i wzmocniono kontrast otwarcia.',
      tts_audio: raw.tts_audio,
    };
  });

  const verdict: IronGateVerdict = needsLlmRepair
    ? 'FAILED'
    : autoRepairedCount > 0
    ? 'REPAIRED'
    : 'VERIFIED';

  return {
    validation: {
      isValid: !needsLlmRepair,
      verdict,
      issues,
      checkedFieldsCount,
      autoRepairedCount,
    },
    normalizedItems,
    needsLlmRepair,
  };
}

/**
 * Formats a SwarmBatchRecord into a clean Master Playbook Markdown file (.md)
 */
export function buildMasterPlaybookMarkdown(batch: SwarmBatchRecord): string {
  const lines: string[] = [
    `# SHADOW KING PROTOCOL // CEX11 MASTER PLAYBOOK`,
    ``,
    `- **Tytuł Operacji (Batch):** ${batch.batch_title}`,
    `- **Data Wygenerowania:** ${batch.timestamp}`,
    `- **Tryb Produkcyjny:** ${batch.modeLabel}`,
    `- **Status Iron Verification Gate:** ${batch.verdict} (Próby naprawcze: ${batch.repairAttempts})`,
    `- **Audyt Ruthless Critic:** ${batch.critic_summary} (Wyczyszczone frazesy: ${batch.slop_phrases_purged})`,
    ``,
    `## Doktryna Strategiczna (Shadow Strategist)`,
    `${batch.strategic_doctrine_summary}`,
    ``,
    `---`,
    ``,
  ];

  batch.items.forEach((unit) => {
    lines.push(`## [${unit.code}] ${unit.title_pl} / ${unit.title_en}`);
    lines.push(`- **Filar Doktryny:** ${unit.pillar}`);
    lines.push(`- **Format:** ${unit.format}`);
    if (unit.critic_note) {
      lines.push(`- **Korekta Ruthless Critic:** ${unit.critic_note}`);
    }
    lines.push(``);
    lines.push(`### 1. Hook (Challenge + Intrigue)`);
    lines.push(`> ${unit.hook}`);
    lines.push(``);
    lines.push(`### 2. Czysty Skrypt Lektorski TTS (30–45s)`);
    lines.push(`${unit.voiceover_30_45s}`);
    lines.push(``);
    lines.push(`### 3. Scenopis Ujęcie po Ujęciu (9:16 Safe Zones + Audio + TTS)`);
    lines.push(`| Czas | Obraz (9:16 Framing & Safe Zones) | Audio (SFX / Muzyka / Pauzy) | Lektor (Czysty TTS) |`);
    lines.push(`| :--- | :--- | :--- | :--- |`);
    unit.shots.forEach((s) => {
      lines.push(
        `| \`${s.time}\` | ${s.visual.replace(/\|/g, '/')} | ${s.audio.replace(/\|/g, '/')} | ${s.voiceover.replace(/\|/g, '/')} |`
      );
    });
    lines.push(``);
    lines.push(`### 4. Prompty Wizualne (Dark Realism / CEX11 Cyberpunk)`);
    lines.push(`- **Prompt 9:16 (1080x1920 Vertical):** \`${unit.visual_9_16_prompt}\``);
    lines.push(`- **Prompt 16:9 (1920x1080 Widescreen):** \`${unit.visual_16_9_prompt}\``);
    lines.push(``);
    lines.push(`### 5. Caption (Statement + Deepening + Question to the Self)`);
    lines.push(`${unit.caption}`);
    lines.push(``);
    lines.push(`### 6. Metadane Publikacyjne (PL / EN)`);
    lines.push(`- **PL (<60 zn.):** ${unit.title_pl} (${unit.title_pl.length} zn.)`);
    lines.push(`- **EN (<60 zn.):** ${unit.title_en} (${unit.title_en.length} zn.)`);
    lines.push(`- **Tagi:** ${unit.tags.join(' ')}`);
    lines.push(``);
    lines.push(`---`);
    lines.push(``);
  });

  return lines.join('\n');
}

/**
 * Formats a single unit or full batch into a Ready-to-Publish text block
 */
export function buildReadyToPublishPackText(unit: SwarmProductionUnit): string {
  const shotsBlock = unit.shots
    .map(
      (s, i) =>
        `  [${i + 1}] ${s.time} | OBRAZ: ${s.visual} | AUDIO: ${s.audio} | TTS: "${s.voiceover}"`
    )
    .join('\n');

  return [
    `=== [${unit.code}] ${unit.pillar} | ${unit.format} ===`,
    `TYTUŁ PL: ${unit.title_pl}`,
    `TYTUŁ EN: ${unit.title_en}`,
    ``,
    `HOOK (0-3s):`,
    unit.hook,
    ``,
    `VOICEOVER (CZYSTY TTS 30-45s):`,
    unit.voiceover_30_45s,
    ``,
    `OŚ CZASU UJĘĆ (9:16):`,
    shotsBlock,
    ``,
    `PROMPT 9:16 (1080x1920):`,
    unit.visual_9_16_prompt,
    ``,
    `PROMPT 16:9 (1920x1080):`,
    unit.visual_16_9_prompt,
    ``,
    `CAPTION (Statement + Deepening + Question to the Self):`,
    unit.caption,
    ``,
    `TAGI:`,
    unit.tags.join(' '),
  ].join('\n');
}
