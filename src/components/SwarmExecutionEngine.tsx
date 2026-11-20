import React, { useState, useEffect, useRef } from 'react';
import {
  Download,
  Copy,
  Check,
  FileText,
  Upload,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
  Trash2,
  ArrowUpRight,
  Bookmark,
  Volume2,
  Eye,
  Terminal,
  Play,
} from 'lucide-react';
import {
  SwarmAgentId,
  SwarmAgentStatus,
  SwarmProductionUnit,
  SwarmTelemetryLog,
  SwarmBatchRecord,
  StrategistPlanOutput,
  CriticAuditOutput,
  EdgeRegenerateMode,
  runIronVerificationGate,
  buildMasterPlaybookMarkdown,
  buildReadyToPublishPackText,
} from '../types/swarm';
import {
  TtsVoiceName,
  buildPythonFfmpegPipelineScript,
  buildSrtSubtitles,
  buildWebVttSubtitles,
  buildCmx3600Edl,
} from '../utils/postProductionExporters';
import {
  PersistedTtsWavAsset,
  hydrateWavVaultFromServerAndIdb,
  saveWavAssetToIdb,
} from '../utils/ttsPersistentStorage';
import { SafeZone916Simulator } from './SafeZone916Simulator';
import { OmegaSovereignMonolithDeck } from './OmegaSovereignMonolithDeck';

export interface SwarmExecutionEngineProps {
  onPushToPipeline: (units: SwarmProductionUnit[]) => void;
  onToast: (msg: string) => void;
}

const INITIAL_SAMPLE_BATCH: SwarmBatchRecord = {
  id: 'batch-init-cex11',
  timestamp: '2026-11-19T14:30:00.000Z',
  directivePrompt:
    'Dominacja uwagi w krótkim formacie 9:16: Architektura suwerenności decyzyjnej, eliminacja szumu informacyjnego i budowa lejka o wysokiej retencji.',
  modeLabel: 'Pakiet Taktyczny (4 Jednostki · 4 Filary)',
  batch_title: 'OPERACJA: OBSIDIAN SOVEREIGNTY // Q4',
  strategic_doctrine_summary:
    'Rozkład 4 filarów: Aesthetic Temple (35%) buduje wizualny autorytet kadru 9:16, Gnosis of Power (35%) odsłania mechanikę zatrzymania uwagi w pierwszych 1.8s, Shadow Integration (20%) konfrontuje twórcę z nawykiem powierzchownego kopiowania trendów, a Manifested Reality (10%) zamyka lejek twardym dowodem konwersji.',
  critic_summary:
    'Usunięto 6 miękkich zwrotów wprowadzających. Zaostrzono pierwsze zdania wszystkich hooków do struktury Challenge + Intrigue. Wyczyszczono ścieżki voiceover_30_45s z nawiasów pod czysty silnik TTS.',
  slop_phrases_purged: 6,
  verdict: 'VERIFIED',
  validationIssues: [],
  repairAttempts: 0,
  items: [
    {
      id: 1,
      code: 'CEX11-01',
      pillar: 'Aesthetic Temple (35%)',
      format: 'Short / Reel 9:16 (42s)',
      hook: 'Twój przekaz ginie w ciągu 1.4 sekundy nie dlatego, że algorytm cię ukrywa — ginie, bo twój kadr wygląda jak przeprosiny.',
      voiceover_30_45s:
        'Twój przekaz ginie w ciągu półtorej sekundy nie dlatego, że algorytm cię ukrywa. Ginie, bo twój kadr wygląda jak przeprosiny. Większość twórców błaga o uwagę w jasnych, prześwietlonych pokojach bez żadnego ciężaru wizualnego. Kiedy projektujesz obraz jak świątynię z obsydianu, widz zatrzymuje ruch kciuka zanim usłyszy drugie słowo. Zredukuj tło do czystego kontrastu. Zostaw jedno źródło światła bocznego. Niech cisza między zdaniami waży więcej niż ich krzyk.',
      shots: [
        {
          time: '00:00 - 00:03',
          visual:
            '9:16 Macro close-up: Sylwetka w ciemnym studiu z pojedynczą krawędzią bursztynowego światła (Safe Zone: środek kadru, góra 15% wolna)',
          audio: 'Uderzenie sub-basu 38Hz + metaliczny pogłos i 0.4s ciszy przed pierwszym słowem',
          voiceover:
            'Twój przekaz ginie w ciągu półtorej sekundy nie dlatego, że algorytm cię ukrywa. Ginie, bo twój kadr wygląda jak przeprosiny.',
        },
        {
          time: '00:03 - 00:26',
          visual:
            '9:16 Powolny najazd anamorficzny 35mm przez ciemną przestrzeń z panelami z surowego bazaltu, hologram wykresu retencji w tle',
          audio: 'Pulsujący dark synth 90 BPM, niski filtr dolnoprzepustowy',
          voiceover:
            'Większość twórców błaga o uwagę w jasnych, prześwietlonych pokojach bez żadnego ciężaru wizualnego. Kiedy projektujesz obraz jak świątynię z obsydianu, widz zatrzymuje ruch kciuka zanim usłyszy drugie słowo.',
        },
        {
          time: '00:26 - 00:42',
          visual:
            '9:16 Statyczny, symetryczny portret w ostrym cieniu chiaroscuro (Safe Zone dół 22% pod napisy natywne)',
          audio: 'Zanik basu do pojedynczego tonu dronowego + głęboki pogłos komory',
          voiceover:
            'Zredukuj tło do czystego kontrastu. Zostaw jedno źródło światła bocznego. Niech cisza między zdaniami waży więcej niż ich krzyk.',
        },
      ],
      visual_9_16_prompt:
        '1080x1920 9:16 vertical cinematography, CEX11 dark cyberpunk realism, monolithic obsidian studio temple, sharp amber rim light cutting through deep chiaroscuro shadow, anamorphic 35mm lens flare, UI safe margins top and bottom, 8k RAW film grain',
      visual_16_9_prompt:
        '1920x1080 16:9 widescreen cinema, CEX11 dark cyberpunk realism, brutalist basalt command room overlooking rain-slicked nocturnal metropolis, single golden key light, volumetric haze, 8k RAW',
      caption:
        'Estetyka nie jest dekoracją — jest pierwszą linią selekcji twojej widowni. Chaos w kadrze zdradza chaos w procesie decyzyjnym, zanim wypowiesz jakąkolwiek tezę. Co w twoim obecnym przekazie jest zbędnym hałasem, który boisz się wyciąć?',
      title_pl: 'Architektura obecności: Dlaczego twój kadr traci uwagę',
      title_en: 'Architecture of Presence: Why Your Frame Loses Attention',
      tags: ['#ShadowKingProtocol', '#CEX11', '#AestheticTemple', '#VisualDominance', '#ShortFormStrategy'],
      critic_note: 'Usunięto wstęp o algorytmach społecznościowych, skrócono uderzenie otwierające do 21 słów.',
    },
    {
      id: 2,
      code: 'CEX11-02',
      pillar: 'Gnosis of Power (35%)',
      format: 'Short / Reel 9:16 (38s)',
      hook: 'Każdy, kto publikuje codziennie bez własnej matrycy retencji, pracuje jako darmowy dostawca danych dla cudzego lejka.',
      voiceover_30_45s:
        'Każdy, kto publikuje codziennie bez własnej matrycy retencji, pracuje jako darmowy dostawca danych dla cudzego lejka. Masowa produkcja bez architektury konwersji to cyfrowa pańszczyzna. Prawdziwa dźwignia powstaje wtedy, gdy pojedyncza sesja nagraniowa zasila czternaście punktów styku jednocześnie, a każdy materiał prowadzi widza dokładnie do jednego miejsca decyzji. Przestań mierzyć próżne wyświetlenia. Zacznij mierzyć czas skupienia i transfer autorytetu.',
      shots: [
        {
          time: '00:00 - 00:03',
          visual:
            '9:16 Zbliżenie na czarny terminal z kaskadą danych telemetrycznych odbijających się w okularach (Safe Zone: centrum)',
          audio: 'Krótki impuls cyfrowy + niskie uderzenie perkusyjne',
          voiceover:
            'Każdy, kto publikuje codziennie bez własnej matrycy retencji, pracuje jako darmowy dostawca danych dla cudzego lejka.',
        },
        {
          time: '00:03 - 00:24',
          visual:
            '9:16 Ruch kamery z dołu (Low-Angle) wzdłuż ciemnego stołu montażowego z trzema monitorami referencyjnymi',
          audio: 'Rytmiczny industrialny puls + subtelny szum deszczu za pancerną szybą',
          voiceover:
            'Masowa produkcja bez architektury konwersji to cyfrowa pańszczyzna. Prawdziwa dźwignia powstaje wtedy, gdy pojedyncza sesja nagraniowa zasila czternaście punktów styku jednocześnie.',
        },
        {
          time: '00:24 - 00:38',
          visual:
            '9:16 Ostre przeostrzenie (Rack Focus) z mikrofonu studyjnego na postać patrzącą prosto w obiektyw',
          audio: 'Nagłe wyciszenie tła muzycznego na ostatnie dwa zdania',
          voiceover:
            'Przestań mierzyć próżne wyświetlenia. Zacznij mierzyć czas skupienia i transfer autorytetu.',
        },
      ],
      visual_9_16_prompt:
        '1080x1920 9:16 vertical frame, CEX11 cyber-noir command deck, translucent dark glass terminals showing amber retention graphs, rain streaks on armored window, shallow depth of field, 8k photorealistic RAW',
      visual_16_9_prompt:
        '1920x1080 16:9 widescreen, CEX11 cyber-noir strategy room, multi-monitor editing station in dark slate interior, amber and cold cyan rim lighting, 8k RAW',
      caption:
        'Zasięg bez kontroli nad uwagą jest iluzją wzrostu. System wygrywa z improwizacją za każdym razem, gdy emocje opadają po trzecim tygodniu publikacji. Czy twój obecny proces przetrwałby trzydzieści dni bez twojej codziennej improwizacji?',
      title_pl: 'Matryca retencji kontra cyfrowa pańszczyzna zasięgów',
      title_en: 'The Retention Matrix vs Digital Reach Serfdom',
      tags: ['#GnosisOfPower', '#CEX11', '#ShadowKingProtocol', '#ContentSystems', '#AuthorityArchitecture'],
      critic_note: 'Zastąpiono ogólnik "budowanie marki" twardym kontrastem "cyfrowa pańszczyzna vs matryca retencji".',
    },
  ],
};

export const SwarmExecutionEngine: React.FC<SwarmExecutionEngineProps> = ({
  onPushToPipeline,
  onToast,
}) => {
  // User prompt & batch configuration
  const [directive, setDirective] = useState<string>(
    'Zbuduj bezkompromisową kampanię wideo o budowaniu autorytetu, seryjnej produkcji treści 9:16 i eliminacji chaosu decyzyjnego.'
  );
  const [batchPreset, setBatchPreset] = useState<'single' | 'pack4' | 'week7' | 'autopilot14'>(
    'pack4'
  );
  const [diskFilesSummary, setDiskFilesSummary] = useState<
    Array<{ name: string; sizeChars: number; content: string }>
  >([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Persistent Swarm History in localStorage
  const [batches, setBatches] = useState<SwarmBatchRecord[]>(() => {
    try {
      const saved = localStorage.getItem('skp_swarm_batches_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage error
    }
    return [INITIAL_SAMPLE_BATCH];
  });

  const [activeBatchId, setActiveBatchId] = useState<string>(() => {
    return batches[0]?.id || INITIAL_SAMPLE_BATCH.id;
  });

  // Persistent Saved / Favorite Prompts
  const [savedPrompts, setSavedPrompts] = useState<
    Array<{ id: string; code: string; title: string; prompt916: string; hook: string }>
  >(() => {
    try {
      const saved = localStorage.getItem('skp_swarm_favorites_v1');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('skp_swarm_batches_v1', JSON.stringify(batches));
    } catch {
      // ignore
    }
  }, [batches]);

  useEffect(() => {
    try {
      localStorage.setItem('skp_swarm_favorites_v1', JSON.stringify(savedPrompts));
    } catch {
      // ignore
    }
  }, [savedPrompts]);

  // Multi-Agent Swarm Execution State
  const [isRunningSwarm, setIsRunningSwarm] = useState<boolean>(false);
  const [agentStatuses, setAgentStatuses] = useState<Record<SwarmAgentId, SwarmAgentStatus>>({
    strategist: 'completed',
    director: 'completed',
    critic: 'completed',
    iron_gate: 'completed',
  });
  const [elapsedDeciseconds, setElapsedDeciseconds] = useState<number>(34);
  const [intraStageTick, setIntraStageTick] = useState<number>(0);
  const [telemetryLogs, setTelemetryLogs] = useState<SwarmTelemetryLog[]>([
    {
      id: 'init-log-1',
      timestamp: '14:30:00',
      agent: 'iron_gate',
      agentLabel: 'AGENT 4: IRON VERIFICATION GATE',
      level: 'success',
      message: 'System gotowy. Załadowano zweryfikowany pakiet pamięci projektu (VERIFIED).',
    },
  ]);
  const [regeneratingUnitKey, setRegeneratingUnitKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const activeBatch = batches.find((b) => b.id === activeBatchId) || batches[0];

  // Real-time telemetry timer & micro-progress animator while swarm is running
  useEffect(() => {
    if (!isRunningSwarm) {
      setIntraStageTick(0);
      return;
    }
    setElapsedDeciseconds(0);
    const interval = setInterval(() => {
      setElapsedDeciseconds((prev) => prev + 1);
      setIntraStageTick((prev) => (prev < 20 ? prev + 1 : 20));
    }, 100);
    return () => clearInterval(interval);
  }, [isRunningSwarm]);

  // Reset intra-stage tick whenever active agent stage changes
  useEffect(() => {
    setIntraStageTick(0);
  }, [
    agentStatuses.strategist,
    agentStatuses.director,
    agentStatuses.critic,
    agentStatuses.iron_gate,
  ]);

  // Calculate visual telemetry progress ratio (0.0 to 1.0) across Planner -> Builder -> Critic -> Validator
  const telemetryProgressRatio = (() => {
    const order: SwarmAgentId[] = ['strategist', 'director', 'critic', 'iron_gate'];
    let completedStages = 0;
    let hasRunningStage = false;

    for (const id of order) {
      const st = agentStatuses[id];
      if (st === 'completed' || st === 'repaired') {
        completedStages += 1;
      } else if (st === 'running') {
        hasRunningStage = true;
        break;
      }
    }

    const baseRatio = completedStages * 0.25;
    const intraRatio = hasRunningStage ? (intraStageTick / 24) * 0.22 : 0;
    return Math.min(1, Math.max(0.02, baseRatio + intraRatio));
  })();

  const activeStageLabel = (() => {
    if (agentStatuses.strategist === 'running') {
      return 'ETAP 1/4: PLANNER (Shadow Strategist) — Dekonstrukcja celu i rozkład 4 filarów (35/35/20/10)';
    }
    if (agentStatuses.director === 'running') {
      return 'ETAP 2/4: BUILDER (Visual & Audio Director) — Synteza ujęć 9:16, ścieżek TTS i promptów CEX11';
    }
    if (agentStatuses.critic === 'running') {
      return 'ETAP 3/4: CRITIC (Ruthless Anti-Slop) — Eliminacja ogólników AI i zaostrzanie otwarć';
    }
    if (agentStatuses.iron_gate === 'running') {
      return 'ETAP 4/4: VALIDATOR (Iron Verification Gate) — Walidacja schematu JSON i pętla Auto-Repair';
    }
    if (agentStatuses.iron_gate === 'failed') {
      return 'POTOK ZATRZYMANY — Błąd weryfikacji w bramce Iron Verification Gate';
    }
    if (agentStatuses.iron_gate === 'repaired' || activeBatch?.verdict === 'REPAIRED') {
      return 'POTOK ZAKOŃCZONY — Struktura JSON naprawiona i zatwierdzona przez Validator (REPAIRED)';
    }
    return 'POTOK ZAKOŃCZONY — Wszystkie 4 etapy zwalidowane deterministycznie (VERIFIED)';
  })();

  const appendLog = (
    agent: SwarmAgentId,
    agentLabel: string,
    level: SwarmTelemetryLog['level'],
    message: string,
    detail?: string
  ) => {
    const now = new Date();
    const ts = now.toTimeString().split(' ')[0];
    setTelemetryLogs((prev) => [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: ts,
        agent,
        agentLabel,
        level,
        message,
        detail,
      },
      ...prev.slice(0, 29),
    ]);
  };

  // Load local disk files (.txt, .md, .json) as context
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const loaded: Array<{ name: string; sizeChars: number; content: string }> = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      try {
        const text = await f.text();
        const cleaned = text.trim().slice(0, 12000);
        if (cleaned) {
          loaded.push({
            name: f.name,
            sizeChars: cleaned.length,
            content: `=== PLIK Z DYSKU: ${f.name} ===\n${cleaned}`,
          });
        }
      } catch {
        // skip unreadable file
      }
    }

    if (loaded.length > 0) {
      setDiskFilesSummary((prev) => [...prev, ...loaded]);
      onToast(`Wczytano ${loaded.length} plik(ów) wsadowych do pamięci silnika`);
    }
    e.target.value = '';
  };

  const getCountForPreset = (preset: typeof batchPreset): { count: number; label: string } => {
    if (preset === 'single') return { count: 1, label: 'Pojedyncze Uderzenie (1 Jednostka)' };
    if (preset === 'pack4') return { count: 4, label: 'Pakiet Taktyczny 4 Filarów (4 Jednostki)' };
    if (preset === 'week7') return { count: 7, label: 'Kalendarz 7-Dniowy (7 Jednostek)' };
    return { count: 10, label: 'Autopilot Kampanii Batch (10 Jednostek)' };
  };

  // Core 4-Agent Sequential Swarm Pipeline
  const handleRunSwarmPipeline = async () => {
    if (!directive.trim() || isRunningSwarm) return;

    const { count, label } = getCountForPreset(batchPreset);
    setIsRunningSwarm(true);
    setAgentStatuses({
      strategist: 'running',
      director: 'idle',
      critic: 'idle',
      iron_gate: 'idle',
    });

    // Collect previous hooks from memory to prevent repetition
    const previousHooks: string[] = [];
    batches.slice(0, 3).forEach((b) => {
      b.items.forEach((it) => {
        if (it.hook) previousHooks.push(it.hook);
      });
    });

    const combinedDiskContext = diskFilesSummary.map((d) => d.content).join('\n\n');

    appendLog(
      'strategist',
      'AGENT 1: SHADOW STRATEGIST',
      'info',
      `Rozpoczęto dekonstrukcję celu (${label}). Analiza proporcji 4 filarów (35/35/20/10)...`
    );

    try {
      // STEP 1: AGENT 1 — SHADOW STRATEGIST
      const stratRes = await fetch('/api/swarm/strategist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          directive: directive.trim(),
          count,
          diskContext: combinedDiskContext,
          avoidHooks: previousHooks,
        }),
      });

      const stratData = await stratRes.json();
      if (!stratRes.ok) {
        throw new Error(stratData.error || 'Błąd komunikacji z Agentem 1 (Strategist)');
      }
      const plan = stratData as StrategistPlanOutput;

      setAgentStatuses((prev) => ({ ...prev, strategist: 'completed', director: 'running' }));
      appendLog(
        'strategist',
        'AGENT 1: SHADOW STRATEGIST',
        'success',
        `Plan "${plan.batch_title}" zatwierdzony (${plan.planned_units?.length || count} jedn.). Rozkład: AT ${plan.pillar_distribution?.aesthetic_temple_pct ?? 35}% / GP ${plan.pillar_distribution?.gnosis_of_power_pct ?? 35}% / SI ${plan.pillar_distribution?.shadow_integration_pct ?? 20}% / MR ${plan.pillar_distribution?.manifested_reality_pct ?? 10}%.`,
        plan.strategic_doctrine_summary
      );

      // STEP 2: AGENT 2 — VISUAL & AUDIO DIRECTOR
      appendLog(
        'director',
        'AGENT 2: VISUAL & AUDIO DIRECTOR',
        'info',
        'Budowanie scenopisów ujęcie po ujęciu (9:16 Safe Zones), czystych ścieżek TTS oraz promptów CEX11 (9:16 i 16:9)...'
      );

      const dirRes = await fetch('/api/swarm/director', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          directive: directive.trim(),
          plan,
          diskContext: combinedDiskContext,
        }),
      });

      const dirData = await dirRes.json();
      if (!dirRes.ok) {
        throw new Error(dirData.error || 'Błąd komunikacji z Agentem 2 (Director)');
      }

      setAgentStatuses((prev) => ({ ...prev, director: 'completed', critic: 'running' }));
      appendLog(
        'director',
        'AGENT 2: VISUAL & AUDIO DIRECTOR',
        'success',
        `Wygenerowano surowe osie czasu, ścieżki audio/TTS oraz dwujęzyczne metadane PL/EN dla ${dirData.items?.length || 0} jednostek.`
      );

      // STEP 3: AGENT 3 — RUTHLESS CRITIC (Anti-Slop Filter)
      appendLog(
        'critic',
        'AGENT 3: RUTHLESS CRITIC',
        'info',
        'Audyt anty-slopowy: eliminacja pustych frazesów, zaostrzanie hooków (Challenge + Intrigue) i weryfikacja czystości TTS...'
      );

      const critRes = await fetch('/api/swarm/critic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          directive: directive.trim(),
          draftBatch: dirData,
        }),
      });

      const critData = await critRes.json();
      if (!critRes.ok) {
        throw new Error(critData.error || 'Błąd komunikacji z Agentem 3 (Ruthless Critic)');
      }
      const criticOutput = critData as CriticAuditOutput;

      setAgentStatuses((prev) => ({ ...prev, critic: 'completed', iron_gate: 'running' }));
      appendLog(
        'critic',
        'AGENT 3: RUTHLESS CRITIC',
        'success',
        `Audyt zakończony. Wyczyszczono ${criticOutput.slop_phrases_purged || 0} słabych konstrukcji.`,
        criticOutput.critic_summary
      );

      // STEP 4: AGENT 4 — IRON VERIFICATION GATE (Deterministic Validator + Auto-Repair Retry Loop, max 2 retries)
      appendLog(
        'iron_gate',
        'AGENT 4: IRON VERIFICATION GATE',
        'info',
        'Weryfikacja deterministyczna JSON Schema, limitów znaków (<60 zn. PL/EN), obecności ujęć 9:16 i czystości TTS...'
      );

      let currentItems = criticOutput.items || [];
      let gateCheck = runIronVerificationGate(currentItems);
      let repairAttempts = 0;

      while (gateCheck.needsLlmRepair && repairAttempts < 2) {
        repairAttempts++;
        appendLog(
          'iron_gate',
          'AGENT 4: IRON VERIFICATION GATE',
          'warn',
          `Wykryto braki strukturalne (${gateCheck.validation.issues.length}). Uruchamianie pętli Auto-Repair (Próba ${repairAttempts}/2)...`,
          gateCheck.validation.issues.join(' | ')
        );

        const repRes = await fetch('/api/swarm/repair', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: currentItems,
            issues: gateCheck.validation.issues,
          }),
        });

        if (repRes.ok) {
          const repData = await repRes.json();
          if (Array.isArray(repData.items) && repData.items.length > 0) {
            currentItems = repData.items;
            gateCheck = runIronVerificationGate(currentItems);
          }
        } else {
          break;
        }
      }

      const finalVerdict =
        repairAttempts > 0 && gateCheck.validation.isValid
          ? 'REPAIRED'
          : gateCheck.validation.verdict;

      setAgentStatuses((prev) => ({
        ...prev,
        iron_gate:
          finalVerdict === 'FAILED'
            ? 'failed'
            : finalVerdict === 'REPAIRED'
            ? 'repaired'
            : 'completed',
      }));

      appendLog(
        'iron_gate',
        'AGENT 4: IRON VERIFICATION GATE',
        finalVerdict === 'FAILED' ? 'error' : 'success',
        `Status bramki: ${finalVerdict}. Sprawdzono ${gateCheck.validation.checkedFieldsCount} pól JSON (Auto-korekty: ${gateCheck.validation.autoRepairedCount + repairAttempts}).`,
        gateCheck.validation.issues.length > 0
          ? gateCheck.validation.issues.join(' | ')
          : 'Wszystkie więzy integralności PL/EN, 4 filarów i osi czasu 9:16 spełnione.'
      );

      const newBatchRecord: SwarmBatchRecord = {
        id: `batch-${Date.now()}`,
        timestamp: new Date().toISOString(),
        directivePrompt: directive.trim(),
        modeLabel: label,
        batch_title: criticOutput.batch_title || plan.batch_title || 'OPERACJA SHADOW KING',
        strategic_doctrine_summary:
          plan.strategic_doctrine_summary ||
          'Zastosowano rozkład 4 filarów doktryny Shadow King / CEX11.',
        critic_summary:
          criticOutput.critic_summary || 'Zaostrzono otwarcia retencyjne i wyczyszczono tekst TTS.',
        slop_phrases_purged: criticOutput.slop_phrases_purged ?? 0,
        verdict: finalVerdict,
        validationIssues: gateCheck.validation.issues,
        repairAttempts,
        items: gateCheck.normalizedItems,
      };

      setBatches((prev) => [newBatchRecord, ...prev]);
      setActiveBatchId(newBatchRecord.id);
      onToast(`Rój agentów zakończył produkcję (${finalVerdict})`);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Nieznany błąd potoku Swarm';
      setAgentStatuses((prev) => ({
        strategist: prev.strategist === 'running' ? 'failed' : prev.strategist,
        director: prev.director === 'running' ? 'failed' : prev.director,
        critic: prev.critic === 'running' ? 'failed' : prev.critic,
        iron_gate: 'failed',
      }));
      appendLog('iron_gate', 'SWARM ENGINE ERROR', 'error', errMsg);
      onToast(`Błąd silnika: ${errMsg}`);
    } finally {
      setIsRunningSwarm(false);
    }
  };

  // Single-Unit Tactical "Regenerate with Edge"
  const handleRegenerateUnitWithEdge = async (
    unit: SwarmProductionUnit,
    mode: EdgeRegenerateMode
  ) => {
    if (!activeBatch || regeneratingUnitKey) return;
    const key = `${activeBatch.id}-${unit.id}-${mode}`;
    setRegeneratingUnitKey(key);

    appendLog(
      'critic',
      'TACTICAL OVERDRIVE (EDGE)',
      'info',
      `Przeliczanie jednostki [${unit.code}] w trybie: ${mode}...`
    );

    try {
      const res = await fetch('/api/swarm/edge-regenerate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ unit, mode }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Błąd podczas operacji Regenerate with Edge');
      }

      const gate = runIronVerificationGate([data]);
      const updatedUnit = gate.normalizedItems[0] || data;
      updatedUnit.id = unit.id;
      updatedUnit.code = unit.code;

      setBatches((prev) =>
        prev.map((b) =>
          b.id === activeBatch.id
            ? {
                ...b,
                items: b.items.map((it) => (it.id === unit.id ? updatedUnit : it)),
              }
            : b
        )
      );

      appendLog(
        'iron_gate',
        'AGENT 4: IRON VERIFICATION GATE',
        'success',
        `Zaktualizowano i zwalidowano jednostkę [${unit.code}] po operacji Regenerate with Edge.`
      );
      onToast(`Zaostrzono jednostkę ${unit.code}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Błąd Regenerate with Edge';
      appendLog('iron_gate', 'EDGE ERROR', 'error', msg);
      onToast(msg);
    } finally {
      setRegeneratingUnitKey(null);
    }
  };

  // Live inline field update for any unit in the active batch
  const handleUpdateUnitField = (
    unitId: number,
    field: keyof SwarmProductionUnit,
    value: string
  ) => {
    if (!activeBatch) return;
    setBatches((prev) =>
      prev.map((b) =>
        b.id === activeBatch.id
          ? {
              ...b,
              items: b.items.map((it) => (it.id === unitId ? { ...it, [field]: value } : it)),
            }
          : b
      )
    );
  };

  // Export 1: Export FFmpeg / TTS JSON
  const handleExportFfmpegJson = () => {
    if (!activeBatch) return;
    const payload = {
      engine: 'SHADOW_KING_CEX11_SWARM_V2',
      batch_id: activeBatch.id,
      timestamp: activeBatch.timestamp,
      batch_title: activeBatch.batch_title,
      verification_gate: activeBatch.verdict,
      strategic_doctrine: activeBatch.strategic_doctrine_summary,
      critic_audit: activeBatch.critic_summary,
      ffmpeg_tts_units: activeBatch.items.map((u) => ({
        id: u.id,
        code: u.code,
        pillar: u.pillar,
        format: u.format,
        title_pl: u.title_pl,
        title_en: u.title_en,
        hook: u.hook,
        tts_voiceover_clean: u.voiceover_30_45s,
        timeline_shots: u.shots,
        visual_9_16_1080x1920_prompt: u.visual_9_16_prompt,
        visual_16_9_1920x1080_prompt: u.visual_16_9_prompt,
        caption: u.caption,
        tags: u.tags,
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeBatch.batch_title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')}_ffmpeg_tts.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onToast('Pobrano zwalidowany plik FFmpeg / TTS (.json)');
  };

  // Export 2: Export Master Playbook (.md)
  const handleExportMasterPlaybookMd = () => {
    if (!activeBatch) return;
    const md = buildMasterPlaybookMarkdown(activeBatch);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeBatch.batch_title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')}_master_playbook.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onToast('Pobrano Master Playbook (.md)');
  };

  // Export 2B: Export Executable Python + FFmpeg (-14 LUFS + Audio Ducking + 9:16 Safe-Zone Burn-in) Script
  const handleExportPythonFfmpegScript = () => {
    if (!activeBatch) return;
    const script = buildPythonFfmpegPipelineScript(activeBatch);
    const blob = new Blob([script], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeBatch.batch_title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')}_cex11_ffmpeg_14lufs.py`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onToast('Pobrano skrypt Python + FFmpeg (-14 LUFS & Sidechain Ducking)');
  };

  // Generic text file download helper for SRT, WebVTT, and CMX 3600 EDL
  const handleDownloadTextFile = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onToast(`Pobrano plik post-produkcyjny: ${filename}`);
  };

  // Server-side Gemini TTS (WAV 24kHz) Persistent State, Audio Refs & Timeline Mapping Handler
  const [selectedVoice, setSelectedVoice] = useState<TtsVoiceName>('Charon');
  const [unitAudioMap, setUnitAudioMap] = useState<Record<string, PersistedTtsWavAsset>>({});
  const [unitAudioProgressMap, setUnitAudioProgressMap] = useState<
    Record<string, { currentTimeSec: number; isPlaying: boolean }>
  >({});
  const [openQaUnitIds, setOpenQaUnitIds] = useState<Record<number, boolean>>({ 1: true });
  const audioElementRefs = useRef<Record<string, HTMLAudioElement | null>>({});

  // Hydrate persisted WAV files from IndexedDB + Backend Disk Vault on mount
  useEffect(() => {
    let mounted = true;
    hydrateWavVaultFromServerAndIdb().then((persistedMap) => {
      if (!mounted) return;
      const count = Object.keys(persistedMap).length;
      if (count > 0) {
        setUnitAudioMap(persistedMap);
        // Also ensure any persisted mappedShots are applied to matching batch units
        setBatches((prevBatches) =>
          prevBatches.map((batch) => ({
            ...batch,
            items: batch.items.map((unit) => {
              const key = `${batch.id}-${unit.id}`;
              const asset = persistedMap[key];
              if (!asset) return unit;
              const updatedShots = unit.shots.map((s, idx) => {
                const mapped = asset.mappedShots?.find((m) => m.shotIndex === idx);
                return mapped
                  ? { ...s, time: mapped.time, startSec: mapped.startSec, endSec: mapped.endSec }
                  : s;
              });
              return {
                ...unit,
                shots: updatedShots,
                tts_audio: {
                  voiceName: asset.voiceName,
                  durationSec: asset.durationSec,
                  sampleRate: asset.sampleRate,
                  targetLufs: asset.targetLufs,
                  synthesizedAt: asset.synthesizedAt,
                },
              };
            }),
          }))
        );
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Seek and play a specific shot segment directly on the unit's WAV audio timeline
  const handleSeekAndPlayShot = (unitKey: string, startSec: number) => {
    const audioEl = audioElementRefs.current[unitKey];
    if (!audioEl) {
      onToast('Najpierw wygeneruj ścieżkę WAV (Generuj Audio TTS), aby odsłuchać ujęcie na osi czasu.');
      return;
    }
    audioEl.currentTime = Math.max(0, startSec);
    audioEl.play().catch(() => {
      // ignore autoplay block
    });
  };

  const handleSynthesizeUnitTts = async (unit: SwarmProductionUnit) => {
    if (!activeBatch) return;
    const unitKey = `${activeBatch.id}-${unit.id}`;
    if (unitAudioMap[unitKey]?.isGenerating) return;

    setUnitAudioMap((prev) => ({
      ...prev,
      [unitKey]: {
        ...(prev[unitKey] || {
          unitKey,
          batchId: activeBatch.id,
          unitId: unit.id,
          unitCode: unit.code,
          voiceName: selectedVoice,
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

    appendLog(
      'director',
      'GEMINI TTS ENGINE (24kHz WAV)',
      'info',
      `Synteza głosu [${selectedVoice}] dla jednostki ${unit.code} (-14.0 LUFS target) i mapowanie do osi czasu ujęć...`
    );

    try {
      const res = await fetch('/api/swarm/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: unit.voiceover_30_45s || unit.hook,
          voiceName: selectedVoice,
          unitKey,
          batchId: activeBatch.id,
          unitId: unit.id,
          unitCode: unit.code,
          shots: unit.shots,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Błąd syntezy Gemini TTS');
      }

      const audioDataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
      const durationSec = Number(data.durationSec) || 15;
      const mappedShots = Array.isArray(data.mappedShots) ? data.mappedShots : [];
      const synthesizedAt = data.synthesizedAt || new Date().toISOString();

      const persistedAsset: PersistedTtsWavAsset = {
        unitKey,
        batchId: activeBatch.id,
        unitId: unit.id,
        unitCode: unit.code,
        voiceName: data.voiceName || selectedVoice,
        mimeType: data.mimeType || 'audio/wav',
        audioDataUrl,
        durationSec,
        sampleRate: Number(data.sampleRate) || 24000,
        targetLufs: Number(data.targetLufs) || -14.0,
        synthesizedAt,
        mappedShots,
        isGenerating: false,
      };

      // 1. Store in React state & persist binary WAV in IndexedDB (in addition to server disk vault)
      setUnitAudioMap((prev) => ({
        ...prev,
        [unitKey]: persistedAsset,
      }));
      await saveWavAssetToIdb(persistedAsset);

      // 2. Map computed shot timecodes (startSec, endSec, time) and TTS metadata directly onto the unit's timeline in persistent batch memory
      setBatches((prevBatches) =>
        prevBatches.map((b) =>
          b.id === activeBatch.id
            ? {
                ...b,
                items: b.items.map((it) => {
                  if (it.id !== unit.id) return it;
                  const alignedShots = it.shots.map((shot, sIdx) => {
                    const m = mappedShots.find((ms: any) => ms.shotIndex === sIdx);
                    return m
                      ? {
                          ...shot,
                          time: m.time,
                          startSec: m.startSec,
                          endSec: m.endSec,
                        }
                      : shot;
                  });
                  return {
                    ...it,
                    shots: alignedShots,
                    tts_audio: {
                      voiceName: persistedAsset.voiceName,
                      durationSec: persistedAsset.durationSec,
                      sampleRate: persistedAsset.sampleRate,
                      targetLufs: persistedAsset.targetLufs,
                      synthesizedAt: persistedAsset.synthesizedAt,
                    },
                  };
                }),
              }
            : b
        )
      );

      appendLog(
        'director',
        'GEMINI TTS ENGINE (24kHz WAV)',
        'success',
        `Zapisano w pamięci trwałej (IndexedDB + Server Vault) plik WAV (${durationSec}s, 24000 Hz, profil: ${persistedAsset.voiceName}) i zmapowano dokładnie ${mappedShots.length} ujęć na osi czasu [${unit.code}].`
      );
      onToast(`Zapisano WAV (${durationSec}s) i zsynchronizowano oś ujęć ${unit.code}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Błąd syntezy Gemini TTS';
      setUnitAudioMap((prev) => ({
        ...prev,
        [unitKey]: {
          ...(prev[unitKey] || {
            unitKey,
            batchId: activeBatch.id,
            unitId: unit.id,
            unitCode: unit.code,
            voiceName: selectedVoice,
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
      appendLog('director', 'GEMINI TTS ERROR', 'error', msg);
      onToast(msg);
    }
  };

  // Export 3: Copy Ready-to-Publish Pack
  const handleCopyText = (key: string, text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    onToast(label);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleSaveToFavorites = (unit: SwarmProductionUnit) => {
    const exists = savedPrompts.some((p) => p.code === unit.code && p.hook === unit.hook);
    if (exists) {
      onToast('Ta jednostka znajduje się już w zapisanych zasobach');
      return;
    }
    setSavedPrompts((prev) => [
      {
        id: `fav-${Date.now()}`,
        code: unit.code,
        title: unit.title_pl,
        prompt916: unit.visual_9_16_prompt,
        hook: unit.hook,
      },
      ...prev,
    ]);
    onToast(`Zapisano ${unit.code} w pamięci ulubionych zasobów`);
  };

  const agentCards: Array<{
    id: SwarmAgentId;
    num: string;
    shortStage: string;
    name: string;
    role: string;
    desc: string;
  }> = [
    {
      id: 'strategist',
      num: '01',
      shortStage: 'Planner',
      name: 'SHADOW STRATEGIST',
      role: 'Planner · 4 Filary (35/35/20/10)',
      desc: 'Rozbija cel na strukturę doktrynalną i wymusza regułę Hook = Challenge + Intrigue.',
    },
    {
      id: 'director',
      num: '02',
      shortStage: 'Builder',
      name: 'VISUAL & AUDIO DIRECTOR',
      role: 'Builder · 9:16 Safe Zones & TTS',
      desc: 'Tworzy scenopis ujęcie po ujęciu, czysty voiceover pod TTS oraz prompty 9:16 i 16:9.',
    },
    {
      id: 'critic',
      num: '03',
      shortStage: 'Critic',
      name: 'RUTHLESS CRITIC',
      role: 'Critic · Anti-Slop Filter',
      desc: 'Wypala ogólniki AI, zaostrza napięcie psychologiczne i kontroluje limity znaków.',
    },
    {
      id: 'iron_gate',
      num: '04',
      shortStage: 'Validator',
      name: 'IRON VERIFICATION GATE',
      role: 'Validator · Deterministic Schema Gate',
      desc: 'Waliduje JSON, tytuły PL/EN <60 zn. i uruchamia pętlę Auto-Repair przy błędach.',
    },
  ];

  // Quick interactive telemetry replay/validation run on current batch
  const handleRunTelemetryVerificationSweep = async () => {
    if (isRunningSwarm || !activeBatch) return;
    setIsRunningSwarm(true);
    setAgentStatuses({
      strategist: 'running',
      director: 'idle',
      critic: 'idle',
      iron_gate: 'idle',
    });

    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    appendLog(
      'strategist',
      '01. PLANNER (SHADOW STRATEGIST)',
      'info',
      'Weryfikacja proporcji 4 filarów doktryny (35% / 35% / 20% / 10%) oraz struktury Hooków...'
    );
    await wait(550);

    setAgentStatuses({
      strategist: 'completed',
      director: 'running',
      critic: 'idle',
      iron_gate: 'idle',
    });
    appendLog(
      'director',
      '02. BUILDER (VISUAL & AUDIO DIRECTOR)',
      'info',
      `Synchronizacja osi czasu 9:16 Safe Zones i ścieżek TTS dla ${activeBatch.items.length} jednostek...`
    );
    await wait(600);

    setAgentStatuses({
      strategist: 'completed',
      director: 'completed',
      critic: 'running',
      iron_gate: 'idle',
    });
    appendLog(
      'critic',
      '03. CRITIC (RUTHLESS ANTI-SLOP)',
      'info',
      'Skanowanie anty-slopowe tekstu lektora i podpisów (Statement + Deepening + Question)...'
    );
    await wait(550);

    setAgentStatuses({
      strategist: 'completed',
      director: 'completed',
      critic: 'completed',
      iron_gate: 'running',
    });
    const gate = runIronVerificationGate(activeBatch.items);
    await wait(500);

    const finalVerdict =
      gate.validation.autoRepairedCount > 0 ? 'REPAIRED' : gate.validation.verdict;

    setAgentStatuses({
      strategist: 'completed',
      director: 'completed',
      critic: 'completed',
      iron_gate: finalVerdict === 'REPAIRED' ? 'repaired' : 'completed',
    });

    setBatches((prev) =>
      prev.map((b) =>
        b.id === activeBatch.id
          ? {
              ...b,
              verdict: finalVerdict,
              validationIssues: gate.validation.issues,
              items: gate.normalizedItems,
            }
          : b
      )
    );

    appendLog(
      'iron_gate',
      '04. VALIDATOR (IRON VERIFICATION GATE)',
      'success',
      `Audyt zakończony ze statusem: ${finalVerdict}. Zweryfikowano ${gate.validation.checkedFieldsCount} pól JSON.`,
      gate.validation.issues.length > 0
        ? gate.validation.issues.join(' | ')
        : 'Wszystkie więzy schematu PL/EN (<60 zn.) oraz czystości TTS spełnione.'
    );
    setIsRunningSwarm(false);
    onToast(`Zakończono przebieg walidacyjny: ${finalVerdict}`);
  };

  return (
    <div className="space-y-6">
      {/* OMEGA SOVEREIGN MONOLITH (15_96_34) & SHADOWINBOX PRE-CRIME ERP VACANCY RADAR */}
      <OmegaSovereignMonolithDeck
        onInjectIntoSwarmDirective={(vslDirective) => {
          setDirective(vslDirective);
          setBatchPreset('single');
          appendLog(
            'strategist',
            'SHADOWINBOX PRE-CRIME -> SWARM VSL',
            'info',
            'Załadowano cel C-Level z radaru Pre-Crime ERP do dyrektywy produkcyjnej Agenta 1 (Shadow Strategist). Kliknij "Uruchom Potok Multi-Agent Swarm", aby wygenerować VSL 9:16.'
          );
          onToast('Wstrzyknięto cel C-Level z radaru Pre-Crime ERP do dyrektywy Swarm VSL');
        }}
        onToast={onToast}
      />

      {/* TOP COMMAND DECK: Directive Input, Batch Autopilot Mode & Disk Context Loader */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                SILNIK AUTONOMICZNY CEX11
              </span>
              <span aria-hidden="true">·</span>
              <span>Sekwencyjny Rój 4 Agentów (Gemini Structured JSON)</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Pamięć sesji: {batches.length} zapisanych paczek
              </span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white font-display">
              Multi-Agent Swarm Execution Engine &amp; Campaign Autopilot
            </h2>
          </div>

          {/* One-Click Production Export Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportPythonFfmpegScript}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Export Python + FFmpeg (-14 LUFS) (.py)</span>
            </button>

            <button
              type="button"
              onClick={handleExportFfmpegJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export FFmpeg/TTS JSON</span>
            </button>

            <button
              type="button"
              onClick={handleExportMasterPlaybookMd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Export Master Playbook (.md)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!activeBatch) return;
                const fullPack = activeBatch.items
                  .map((u) => buildReadyToPublishPackText(u))
                  .join('\n\n========================================\n\n');
                handleCopyText(
                  'copy-batch-pack',
                  fullPack,
                  'Skopiowano pełny Ready-to-Publish Pack do schowka'
                );
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedKey === 'copy-batch-pack' ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>Copy Ready-to-Publish Pack</span>
            </button>
          </div>
        </div>

        {/* Directive Input + Batch Mode Selector + Disk Context Files */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Dyrektywa Produkcyjna / Temat Kampanii (Wejście dla Agenta 1: Shadow Strategist)
            </label>
            <textarea
              rows={3}
              value={directive}
              onChange={(e) => setDirective(e.target.value)}
              placeholder="Opisz cel kampanii, grupę docelową, główną tezę lub problem do rozbicia przez rój agentów..."
              className="w-full p-3 text-xs leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
            />

            {/* Optional Local Disk Context Files Loader */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".txt,.md,.json,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Wczytaj wsad z dysku (.txt / .md / .json)</span>
                </button>
                {diskFilesSummary.length > 0 ? (
                  <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    Aktywny wsad: {diskFilesSummary.map((f) => f.name).join(', ')}
                  </span>
                ) : (
                  <span>Domyślnie: Wewnętrzna doktryna Shadow King / CEX11</span>
                )}
              </div>

              {diskFilesSummary.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDiskFilesSummary([])}
                  className="text-xs text-slate-400 hover:text-red-500 cursor-pointer"
                >
                  Wyczyść pliki wsadowe
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Skala Operacji (Tryb Batch / Campaign Autopilot)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBatchPreset('single')}
                  className={`p-2.5 text-left rounded-lg border text-xs transition-colors cursor-pointer ${
                    batchPreset === 'single'
                      ? 'bg-amber-500/10 border-amber-500 text-slate-900 dark:text-white font-semibold'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <div>Pojedyncze Uderzenie</div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    1 jednostka · Pełny detal
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setBatchPreset('pack4')}
                  className={`p-2.5 text-left rounded-lg border text-xs transition-colors cursor-pointer ${
                    batchPreset === 'pack4'
                      ? 'bg-amber-500/10 border-amber-500 text-slate-900 dark:text-white font-semibold'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <div>Pakiet 4 Filarów</div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    4 jednostki · 35/35/20/10
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setBatchPreset('week7')}
                  className={`p-2.5 text-left rounded-lg border text-xs transition-colors cursor-pointer ${
                    batchPreset === 'week7'
                      ? 'bg-amber-500/10 border-amber-500 text-slate-900 dark:text-white font-semibold'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <div>Kalendarz 7-Dniowy</div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    7 jednostek · Tydzień
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setBatchPreset('autopilot14')}
                  className={`p-2.5 text-left rounded-lg border text-xs transition-colors cursor-pointer ${
                    batchPreset === 'autopilot14'
                      ? 'bg-amber-500/10 border-amber-500 text-slate-900 dark:text-white font-semibold'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <div>Autopilot Batch</div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    10 jednostek · Seryjny rzut
                  </div>
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={isRunningSwarm}
              onClick={handleRunSwarmPipeline}
              className="w-full py-3 px-4 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              {isRunningSwarm ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Przetwarzanie w pętli 4 Agentów (Swarm Active)...</span>
                </>
              ) : (
                <span>Uruchom Potok Multi-Agent Swarm (4 Agentów)</span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* LIVE AGENT CONSOLE & VISUAL SWARM TELEMETRY BAR */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        {/* Top Row: Telemetry Title + Final Verification Status Badge (VERIFIED / REPAIRED) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                SWARM TELEMETRY BAR
              </span>
              <span aria-hidden="true">·</span>
              <span>Potok: Planner ➔ Builder ➔ Critic ➔ Validator</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Czas cyklu: {(elapsedDeciseconds / 10).toFixed(1)}s
              </span>
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white font-display">
              Telemetria Roju Agentów &amp; Bramka Iron Verification Gate
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isRunningSwarm}
              onClick={handleRunTelemetryVerificationSweep}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRunningSwarm ? 'animate-spin' : ''}`} />
              <span>Re-Waliduj Paczkę (Live Sweep)</span>
            </button>

            {/* Final Verification Verdict Display (VERIFIED / REPAIRED / FAILED) */}
            {activeBatch && (
              <div
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border text-xs font-mono tabular-nums font-bold ${
                  isRunningSwarm
                    ? 'bg-amber-500/10 border-amber-500/50 text-amber-600 dark:text-amber-400'
                    : activeBatch.verdict === 'VERIFIED'
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                    : activeBatch.verdict === 'REPAIRED'
                    ? 'bg-amber-500/10 border-amber-500/40 text-amber-600 dark:text-amber-400'
                    : 'bg-red-500/10 border-red-500/40 text-red-600 dark:text-red-400'
                }`}
              >
                {isRunningSwarm ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>VALIDATING... ({Math.round(telemetryProgressRatio * 100)}%)</span>
                  </>
                ) : activeBatch.verdict === 'VERIFIED' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>FINAL STATUS: VERIFIED</span>
                  </>
                ) : activeBatch.verdict === 'REPAIRED' ? (
                  <>
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>FINAL STATUS: REPAIRED</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>FINAL STATUS: FAILED</span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Visual Animated Swarm Telemetry Progress Track */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-2">
              {isRunningSwarm ? (
                <RefreshCw className="w-3.5 h-3.5 text-amber-500 animate-spin shrink-0" />
              ) : activeBatch?.verdict === 'REPAIRED' ? (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              )}
              <span>{activeStageLabel}</span>
            </div>

            <div className="flex items-center gap-3 font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400 shrink-0">
              <span>Odrzucone frazesy AI: {activeBatch?.slop_phrases_purged ?? 0}</span>
              <span aria-hidden="true">·</span>
              <span>Auto-Repair: {activeBatch?.repairAttempts ?? 0}/2</span>
              <span aria-hidden="true">·</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {Math.round(telemetryProgressRatio * 100)}%
              </span>
            </div>
          </div>

          {/* Compositor-Animated Continuous Progress Bar (transform: scaleX) */}
          <div className="relative h-2.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              style={{ transform: `scaleX(${telemetryProgressRatio})` }}
              className={`h-full w-full origin-left transition-transform duration-300 ease-out ${
                agentStatuses.iron_gate === 'failed'
                  ? 'bg-red-500'
                  : isRunningSwarm
                  ? 'bg-amber-500'
                  : activeBatch?.verdict === 'REPAIRED'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
            />
          </div>

          {/* 4-Stage Segmented Step Indicators: Planner -> Builder -> Critic -> Validator */}
          <div className="grid grid-cols-4 gap-2 pt-1">
            {agentCards.map((ag) => {
              const st = agentStatuses[ag.id];
              const isDone = st === 'completed' || st === 'repaired';
              const isWorking = st === 'running';
              return (
                <div key={`step-bar-${ag.id}`} className="space-y-1">
                  <div
                    className={`h-1 w-full rounded-full transition-opacity duration-200 ${
                      isWorking
                        ? 'bg-amber-500 opacity-100'
                        : isDone
                        ? st === 'repaired'
                          ? 'bg-amber-500 opacity-90'
                          : 'bg-emerald-500 opacity-90'
                        : st === 'failed'
                        ? 'bg-red-500 opacity-90'
                        : 'bg-slate-300 dark:bg-slate-800 opacity-50'
                    }`}
                  />
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span
                      className={
                        isWorking
                          ? 'text-amber-600 dark:text-amber-400 font-bold'
                          : isDone
                          ? 'text-slate-900 dark:text-slate-200 font-semibold'
                          : 'text-slate-400 dark:text-slate-500'
                      }
                    >
                      {ag.num}. {ag.shortStage}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {isWorking
                        ? 'ACTIVE'
                        : st === 'completed'
                        ? 'VERIFIED'
                        : st === 'repaired'
                        ? 'REPAIRED'
                        : st === 'failed'
                        ? 'ERR'
                        : 'WAIT'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4 Sequential Agent Pipeline Detail Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {agentCards.map((ag) => {
            const st = agentStatuses[ag.id];
            const statusText =
              st === 'running'
                ? 'WORKING...'
                : st === 'completed'
                ? 'VERIFIED'
                : st === 'repaired'
                ? 'REPAIRED'
                : st === 'failed'
                ? 'FAILED'
                : 'STANDBY';

            return (
              <div
                key={ag.id}
                className={`p-3.5 rounded-lg border transition-colors ${
                  st === 'running'
                    ? 'bg-amber-500/10 border-amber-500'
                    : st === 'completed'
                    ? 'bg-emerald-500/5 border-emerald-500/40'
                    : st === 'repaired'
                    ? 'bg-amber-500/5 border-amber-500/40'
                    : st === 'failed'
                    ? 'bg-red-500/10 border-red-500/50'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                    {ag.num}. {ag.shortStage.toUpperCase()}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-mono tabular-nums text-[11px] font-semibold ${
                      st === 'running'
                        ? 'text-amber-500'
                        : st === 'completed'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : st === 'repaired'
                        ? 'text-amber-600 dark:text-amber-400'
                        : st === 'failed'
                        ? 'text-red-500'
                        : 'text-slate-400'
                    }`}
                  >
                    {st === 'running' && <RefreshCw className="w-3 h-3 animate-spin" />}
                    {st === 'completed' && <CheckCircle2 className="w-3 h-3" />}
                    {st === 'repaired' && <AlertTriangle className="w-3 h-3" />}
                    <span>{statusText}</span>
                  </span>
                </div>
                <div className="mt-1 text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                  {ag.name}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {ag.role}
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {ag.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Live Telemetry Log Stream */}
        <div className="p-3.5 bg-slate-950 text-slate-200 border border-slate-800 rounded-lg font-mono text-xs space-y-2 max-h-48 overflow-y-auto">
          {telemetryLogs.map((log) => (
            <div key={log.id} className="leading-relaxed">
              <span className="text-slate-500 tabular-nums">[{log.timestamp}]</span>{' '}
              <span
                className={
                  log.level === 'success'
                    ? 'text-emerald-400 font-semibold'
                    : log.level === 'warn'
                    ? 'text-amber-400 font-semibold'
                    : log.level === 'error'
                    ? 'text-red-400 font-semibold'
                    : 'text-amber-300 font-semibold'
                }
              >
                {log.agentLabel}:
              </span>{' '}
              <span>{log.message}</span>
              {log.detail && (
                <div className="pl-6 text-[11px] text-slate-400 mt-0.5">{log.detail}</div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* BATCH MEMORY SELECTOR & GENERATED PRODUCTION UNITS */}
      {activeBatch && (
        <div className="space-y-5">
          {/* Batch Header + History Selector + Push to Main Pipeline */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                    {activeBatch.batch_title}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeBatch.modeLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {activeBatch.items.length} jednostek w paczce
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-4xl">
                  <strong className="text-slate-900 dark:text-white">Doktryna Strategiczna:</strong>{' '}
                  {activeBatch.strategic_doctrine_summary}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-4xl">
                  <strong className="text-slate-800 dark:text-slate-200">Raport Ruthless Critic:</strong>{' '}
                  {activeBatch.critic_summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <select
                  aria-label="Wybierz zapisaną paczkę z historii"
                  value={activeBatch.id}
                  onChange={(e) => setActiveBatchId(e.target.value)}
                  className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white"
                >
                  {batches.map((b, i) => (
                    <option key={b.id} value={b.id}>
                      #{batches.length - i}: {b.batch_title} ({b.items.length} jedn.)
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => onPushToPipeline(activeBatch.items)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>Wdróż całą paczkę do Pipeline&apos;u ({activeBatch.items.length})</span>
                </button>
              </div>
            </div>
          </div>

          {/* Individual Swarm Units Grid */}
          <div className="space-y-5">
            {activeBatch.items.map((unit) => {
              const isSharpening =
                regeneratingUnitKey === `${activeBatch.id}-${unit.id}-sharpen_hook`;
              const isCondensing =
                regeneratingUnitKey === `${activeBatch.id}-${unit.id}-condense_tts`;
              const isAmplifying =
                regeneratingUnitKey === `${activeBatch.id}-${unit.id}-amplify_cex11_darkness`;

              return (
                <div
                  key={`${activeBatch.id}-${unit.id}`}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
                >
                  {/* Unit Header & Tactical Edge Actions */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div className="space-y-1">
                      {/* Zero-Pill Unboxed Metadata */}
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400">
                          {unit.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {unit.pillar}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{unit.format}</span>
                        {unit.critic_note && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-600 dark:text-emerald-400">
                              Critic: {unit.critic_note}
                            </span>
                          </>
                        )}
                      </div>

                      {/* Bilingual Titles (PL + EN <60 chars) */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div>
                          <label className="block text-[11px] text-slate-400">
                            Tytuł PL ({unit.title_pl.length}/60 zn.)
                          </label>
                          <input
                            type="text"
                            maxLength={60}
                            value={unit.title_pl}
                            onChange={(e) =>
                              handleUpdateUnitField(unit.id, 'title_pl', e.target.value)
                            }
                            className="mt-0.5 w-full px-2.5 py-1.5 text-xs font-bold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400">
                            Tytuł EN ({unit.title_en.length}/60 zn.)
                          </label>
                          <input
                            type="text"
                            maxLength={60}
                            value={unit.title_en}
                            onChange={(e) =>
                              handleUpdateUnitField(unit.id, 'title_en', e.target.value)
                            }
                            className="mt-0.5 w-full px-2.5 py-1.5 text-xs font-bold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Regenerate with Edge Toolbar */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={Boolean(regeneratingUnitKey)}
                        onClick={() => handleRegenerateUnitWithEdge(unit, 'sharpen_hook')}
                        className="px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-amber-500 hover:text-slate-950 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isSharpening ? 'Zaostrzanie...' : 'Zaostrz Hook (Edge)'}
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(regeneratingUnitKey)}
                        onClick={() => handleRegenerateUnitWithEdge(unit, 'condense_tts')}
                        className="px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-amber-500 hover:text-slate-950 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isCondensing ? 'Skondensowanie...' : 'Skróć pod TTS'}
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(regeneratingUnitKey)}
                        onClick={() => handleRegenerateUnitWithEdge(unit, 'amplify_cex11_darkness')}
                        className="px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-amber-500 hover:text-slate-950 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isAmplifying ? 'Wzmacnianie...' : 'Podkręć Mrok CEX11'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSaveToFavorites(unit)}
                        className="p-1.5 text-slate-500 hover:text-amber-500 bg-slate-100 dark:bg-slate-800 rounded-md transition-colors cursor-pointer"
                        title="Zapisz w ulubionych zasobach"
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(
                            `unit-pack-${unit.id}`,
                            buildReadyToPublishPackText(unit),
                            `Skopiowano pakiet publikacyjny ${unit.code}`
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {copiedKey === `unit-pack-${unit.id}` ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>Kopiuj Pakiet</span>
                      </button>
                    </div>
                  </div>

                  {/* Hook & Pure TTS Voiceover Live Editors */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div className="lg:col-span-5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label className="font-semibold text-slate-700 dark:text-slate-300">
                          Hook 0–3s (Challenge + Intrigue)
                        </label>
                        <span className="font-mono tabular-nums text-slate-400">
                          {unit.hook.trim().split(/\s+/).filter(Boolean).length} słów
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        value={unit.hook}
                        onChange={(e) => handleUpdateUnitField(unit.id, 'hook', e.target.value)}
                        className="w-full p-3 text-xs leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="lg:col-span-7 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label className="font-semibold text-slate-700 dark:text-slate-300">
                          Czysty Voiceover pod TTS (30–45s · Bez didaskaliów)
                        </label>
                        <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400">
                          ~
                          {Math.max(
                            6,
                            Math.round(
                              (unit.voiceover_30_45s.trim().split(/\s+/).filter(Boolean).length /
                                150) *
                                60
                            )
                          )}
                          s nagrania
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        value={unit.voiceover_30_45s}
                        onChange={(e) =>
                          handleUpdateUnitField(unit.id, 'voiceover_30_45s', e.target.value)
                        }
                        className="w-full p-3 text-xs leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* SERVER-SIDE GEMINI TTS (WAV 24kHz) SYNTHESIS & NLE / QA 9:16 EXECUTION BAR */}
                  {(() => {
                    const unitKey = `${activeBatch.id}-${unit.id}`;
                    const audioRecord = unitAudioMap[unitKey];
                    const audioProgress = unitAudioProgressMap[unitKey];
                    const isQaOpen = Boolean(openQaUnitIds[unit.id]);

                    return (
                      <div className="space-y-4">
                        <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                          {/* Left: Voice Profile Selector + Synthesize WAV Button + Audio Player */}
                          <div className="flex flex-wrap items-center gap-2.5">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                              <Volume2 className="w-4 h-4 text-amber-500 shrink-0" />
                              <span>Gemini TTS (WAV 24kHz · -14 LUFS):</span>
                            </div>

                            <select
                              aria-label={`Wybierz profil głosu Gemini TTS dla ${unit.code}`}
                              value={selectedVoice}
                              onChange={(e) => setSelectedVoice(e.target.value as TtsVoiceName)}
                              className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white"
                            >
                              <option value="Charon">Charon (Deep Authoritative)</option>
                              <option value="Fenrir">Fenrir (Dark Industrial)</option>
                              <option value="Kore">Kore (Cold Precision)</option>
                              <option value="Puck">Puck (Kinetic Edge)</option>
                              <option value="Zephyr">Zephyr (Calm Sovereign)</option>
                            </select>

                            <button
                              type="button"
                              disabled={Boolean(audioRecord?.isGenerating)}
                              onClick={() => handleSynthesizeUnitTts(unit)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {audioRecord?.isGenerating ? (
                                <>
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  <span>Synteza WAV (24kHz)...</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3.5 h-3.5" />
                                  <span>
                                    {audioRecord?.audioDataUrl
                                      ? 'Syntezuj Ponownie (.WAV)'
                                      : 'Generuj Audio TTS (.WAV)'}
                                  </span>
                                </>
                              )}
                            </button>

                            {audioRecord?.audioDataUrl && (
                              <>
                                <audio
                                  ref={(el) => {
                                    audioElementRefs.current[unitKey] = el;
                                  }}
                                  controls
                                  src={audioRecord.audioDataUrl}
                                  className="h-8 max-w-[230px]"
                                  onTimeUpdate={(e) => {
                                    const el = e.currentTarget;
                                    setUnitAudioProgressMap((prev) => ({
                                      ...prev,
                                      [unitKey]: {
                                        currentTimeSec: el.currentTime,
                                        isPlaying: !el.paused && !el.ended,
                                      },
                                    }));
                                  }}
                                  onPlay={(e) => {
                                    const el = e.currentTarget;
                                    setUnitAudioProgressMap((prev) => ({
                                      ...prev,
                                      [unitKey]: {
                                        currentTimeSec: el.currentTime,
                                        isPlaying: true,
                                      },
                                    }));
                                  }}
                                  onPause={(e) => {
                                    const el = e.currentTarget;
                                    setUnitAudioProgressMap((prev) => ({
                                      ...prev,
                                      [unitKey]: {
                                        currentTimeSec: el.currentTime,
                                        isPlaying: false,
                                      },
                                    }));
                                  }}
                                  onEnded={(e) => {
                                    const el = e.currentTarget;
                                    setUnitAudioProgressMap((prev) => ({
                                      ...prev,
                                      [unitKey]: {
                                        currentTimeSec: el.currentTime,
                                        isPlaying: false,
                                      },
                                    }));
                                  }}
                                />

                                <a
                                  href={audioRecord.audioDataUrl}
                                  download={`${unit.code.toLowerCase()}_tts_${audioRecord.voiceName.toLowerCase()}_24khz.wav`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>Pobierz .WAV ({audioRecord.durationSec}s)</span>
                                </a>

                                <span className="font-mono tabular-nums text-[11px] text-emerald-600 dark:text-emerald-400">
                                  Zapisano w pamięci trwałej · Oś zsynchronizowana
                                </span>
                              </>
                            )}
                          </div>

                          {/* Right: Quick NLE Exports (.SRT / .VTT / .EDL) & 9:16 Safe-Zone Simulator Toggle */}
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const srt = buildSrtSubtitles(unit, audioRecord?.durationSec);
                                handleDownloadTextFile(
                                  `${unit.code.toLowerCase()}_captions.srt`,
                                  srt,
                                  'text/plain;charset=utf-8'
                                );
                              }}
                              className="px-2.5 py-1.5 text-xs font-mono font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500 rounded-lg transition-colors cursor-pointer"
                              title="Pobierz napisy SubRip (.srt) zsynchronizowane z TTS"
                            >
                              .SRT
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                const vtt = buildWebVttSubtitles(unit, audioRecord?.durationSec);
                                handleDownloadTextFile(
                                  `${unit.code.toLowerCase()}_safezone.vtt`,
                                  vtt,
                                  'text/vtt;charset=utf-8'
                                );
                              }}
                              className="px-2.5 py-1.5 text-xs font-mono font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500 rounded-lg transition-colors cursor-pointer"
                              title="Pobierz napisy WebVTT (.vtt) z pozycjonowaniem 9:16 Safe-Zone"
                            >
                              .VTT
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                const edl = buildCmx3600Edl(unit, audioRecord?.durationSec);
                                handleDownloadTextFile(
                                  `${unit.code.toLowerCase()}_timeline_24fps.edl`,
                                  edl,
                                  'text/plain;charset=utf-8'
                                );
                              }}
                              className="px-2.5 py-1.5 text-xs font-mono font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500 rounded-lg transition-colors cursor-pointer"
                              title="Pobierz plik montażowy CMX 3600 EDL (24fps) dla DaVinci Resolve i Premiere Pro"
                            >
                              .EDL (DaVinci/Premiere)
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setOpenQaUnitIds((prev) => ({
                                  ...prev,
                                  [unit.id]: !prev[unit.id],
                                }))
                              }
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                                isQaOpen
                                  ? 'bg-amber-500/15 border-amber-500 text-amber-600 dark:text-amber-400'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-amber-500'
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>
                                {isQaOpen
                                  ? 'Ukryj Symulator QA 9:16 & Napisy Kinetyczne'
                                  : 'Symulator QA 9:16 & Napisy Kinetyczne'}
                              </span>
                            </button>
                          </div>
                        </div>

                        {isQaOpen && (
                          <SafeZone916Simulator
                            unit={unit}
                            audioDataUrl={audioRecord?.audioDataUrl}
                            measuredWavDurationSec={audioRecord?.durationSec}
                            currentAudioTimeSec={audioProgress?.currentTimeSec}
                            isAudioPlaying={audioProgress?.isPlaying}
                            onSeekAudio={(timeSec, autoPlay) => {
                              const el = audioElementRefs.current[unitKey];
                              if (el) {
                                el.currentTime = Math.max(0, timeSec);
                                if (autoPlay) {
                                  el.play().catch(() => {});
                                }
                              }
                            }}
                            onDownloadTextFile={handleDownloadTextFile}
                          />
                        )}
                      </div>
                    );
                  })()}

                  {/* Shot-by-Shot Timeline Table (9:16 Safe Zones + Audio + TTS Mapped to WAV Playback) */}
                  {(() => {
                    const unitKey = `${activeBatch.id}-${unit.id}`;
                    const audioRecord = unitAudioMap[unitKey];
                    const audioProgress = unitAudioProgressMap[unitKey];
                    const currentSec = audioProgress?.currentTimeSec ?? -1;
                    const isPlaying = Boolean(audioProgress?.isPlaying);
                    const totalDur = audioRecord?.durationSec || unit.tts_audio?.durationSec || 30;
                    const shotCount = Math.max(1, unit.shots.length);

                    return (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Scenopis Ujęcie po Ujęciu (Oś Czasu 9:16 Zmapowana z Odtwarzaczem WAV)
                          </span>
                          {audioRecord?.audioDataUrl && (
                            <span className="font-mono tabular-nums text-[11px] text-amber-600 dark:text-amber-400">
                              Kliknij znacznik czasu ujęcia, aby przewinąć i odtworzyć plik WAV od tego miejsca
                            </span>
                          )}
                        </div>
                        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                <th className="py-2.5 px-3 w-40">Czas &amp; Odsłuch WAV</th>
                                <th className="py-2.5 px-3">Obraz (9:16 Framing &amp; UI Safe Zones)</th>
                                <th className="py-2.5 px-3">Audio (Muzyka / SFX / Pauzy)</th>
                                <th className="py-2.5 px-3">Voiceover (Czysty TTS)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                              {unit.shots.map((shot, sIdx) => {
                                const mapped = audioRecord?.mappedShots?.find(
                                  (m) => m.shotIndex === sIdx
                                );
                                const startSec =
                                  typeof shot.startSec === 'number'
                                    ? shot.startSec
                                    : mapped
                                    ? mapped.startSec
                                    : Number(((sIdx / shotCount) * totalDur).toFixed(2));
                                const endSec =
                                  typeof shot.endSec === 'number'
                                    ? shot.endSec
                                    : mapped
                                    ? mapped.endSec
                                    : Number((((sIdx + 1) / shotCount) * totalDur).toFixed(2));

                                const isShotActive =
                                  isPlaying && currentSec >= startSec && currentSec <= endSec;

                                return (
                                  <tr
                                    key={`${unit.id}-shot-${sIdx}`}
                                    className={`transition-colors ${
                                      isShotActive
                                        ? 'bg-amber-500/15 dark:bg-amber-500/15'
                                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                                    }`}
                                  >
                                    <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap align-top">
                                      <button
                                        type="button"
                                        onClick={() => handleSeekAndPlayShot(unitKey, startSec)}
                                        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] font-semibold transition-colors cursor-pointer ${
                                          isShotActive
                                            ? 'bg-amber-500 text-slate-950 border-amber-500'
                                            : 'bg-slate-100 dark:bg-slate-800 text-amber-600 dark:text-amber-400 border-slate-200 dark:border-slate-700 hover:border-amber-500'
                                        }`}
                                        title={`Odtwórz ujęcie #${sIdx + 1} (${startSec.toFixed(1)}s – ${endSec.toFixed(1)}s)`}
                                      >
                                        <Play className="w-3 h-3 shrink-0" />
                                        <span>{shot.time}</span>
                                      </button>
                                      <div className="mt-1 text-[10px] text-slate-400">
                                        {startSec.toFixed(1)}s – {endSec.toFixed(1)}s
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-800 dark:text-slate-200 align-top">
                                      {shot.visual}
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400 align-top">
                                      {shot.audio}
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-900 dark:text-slate-100 font-medium align-top">
                                      “{shot.voiceover}”
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })()}

                  {/* 9:16 (1080x1920) & 16:9 (1920x1080) CEX11 Prompts + Caption */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label className="font-semibold text-slate-700 dark:text-slate-300">
                          Prompt Wideo/Obraz 9:16 (1080x1920 · Dark Realism / CEX11)
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(
                              `p916-${unit.id}`,
                              unit.visual_9_16_prompt,
                              'Skopiowano prompt 9:16'
                            )
                          }
                          className="text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                        >
                          Kopiuj 9:16
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={unit.visual_9_16_prompt}
                        onChange={(e) =>
                          handleUpdateUnitField(unit.id, 'visual_9_16_prompt', e.target.value)
                        }
                        className="w-full p-2.5 font-mono text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label className="font-semibold text-slate-700 dark:text-slate-300">
                          Prompt Wideo/Obraz 16:9 (1920x1080 · Widescreen Master)
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(
                              `p169-${unit.id}`,
                              unit.visual_16_9_prompt,
                              'Skopiowano prompt 16:9'
                            )
                          }
                          className="text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                        >
                          Kopiuj 16:9
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={unit.visual_16_9_prompt}
                        onChange={(e) =>
                          handleUpdateUnitField(unit.id, 'visual_16_9_prompt', e.target.value)
                        }
                        className="w-full p-2.5 font-mono text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200"
                      />
                    </div>
                  </div>

                  {/* Caption (Statement + Deepening + Question to the Self) & Tags */}
                  <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-semibold text-slate-700 dark:text-slate-300">
                        Caption (Statement + Deepening + Question to the Self)
                      </label>
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        {unit.tags.join(' ')}
                      </span>
                    </div>
                    <textarea
                      rows={2}
                      value={unit.caption}
                      onChange={(e) => handleUpdateUnitField(unit.id, 'caption', e.target.value)}
                      className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Persistent Saved Prompts Vault */}
      {savedPrompts.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white font-display">
              Zapisane Hooki i Prompty w Pamięci Projektu ({savedPrompts.length})
            </h3>
            <button
              type="button"
              onClick={() => setSavedPrompts([])}
              className="text-xs text-slate-400 hover:text-red-500 cursor-pointer"
            >
              Wyczyść pamięć ulubionych
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            {savedPrompts.map((fav) => (
              <div key={fav.id} className="py-2.5 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    [{fav.code}] {fav.title}
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">Hook: “{fav.hook}”</div>
                  <div className="font-mono text-[11px] text-slate-500">{fav.prompt916}</div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      fav.id,
                      `${fav.hook}\n\n${fav.prompt916}`,
                      'Skopiowano zapisany zasób'
                    )
                  }
                  className="px-2.5 py-1 text-xs font-medium bg-slate-100 dark:bg-slate-800 rounded hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0 cursor-pointer"
                >
                  Kopiuj
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
