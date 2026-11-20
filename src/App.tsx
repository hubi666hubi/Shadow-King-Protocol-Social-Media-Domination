import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Plus,
  Search,
  Download,
  SlidersHorizontal,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Film,
  Sparkles,
  Calendar,
  BarChart3,
  Sun,
  Moon,
  Trash2,
  ChevronRight,
  Copy,
  Check,
  Play,
  Pause,
  Volume2,
  RefreshCw,
  FileText,
  X
} from 'lucide-react';
import {
  INITIAL_PRODUCTION_ITEMS,
  HOOK_TEMPLATES,
  CHANNEL_PERFORMANCE,
  ProductionItem,
  ProductionStage,
  Channel,
} from './data/campaigns';
import {
  generateCex11Prompts,
  Cex11LightingPreset,
  Cex11CameraRig,
  VideoEngineTarget,
} from './utils/cex11PromptGenerator';
import { SwarmExecutionEngine } from './components/SwarmExecutionEngine';
import { D3ReachProjectionChart } from './components/D3ReachProjectionChart';
import { SwarmProductionUnit } from './types/swarm';
import {
  generateStudioScriptCaptions150Wpm,
  generateProductionItemCmx3600Edl,
  exportProductionItemsBatchCmx3600Edl,
  TtsVoiceName,
} from './utils/postProductionExporters';
import { useProductionItemTtsAudio } from './hooks/useProductionItemTtsAudio';
import { StudioSafeZone916Preview } from './components/StudioSafeZone916Preview';
import {
  StudioPreCrimeRadarPanel,
  PreCrimeStudioPayload,
} from './components/StudioPreCrimeRadarPanel';

type ActiveSection = 'pipeline' | 'studio' | 'schedule' | 'analytics';

const STAGES: ProductionStage[] = [
  'Scenariusz',
  'Nagranie & Montaż',
  'Gotowe do publikacji',
  'Opublikowane',
];

const CHANNELS: Channel[] = [
  'TikTok',
  'Instagram Reels',
  'YouTube Shorts',
  'LinkedIn Video',
  'X / Twitter',
];

export default function App() {
  // Theme state synced with document.documentElement
  const [isDark, setIsDark] = useState<boolean>(() => {
    return document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Navigation section
  const [activeSection, setActiveSection] = useState<ActiveSection>('pipeline');

  // Production items persisted on Server (SQLite + shadow_king_memory.json) with local cache fallback
  const [items, setItems] = useState<ProductionItem[]>(() => {
    try {
      const saved = localStorage.getItem('skp_production_items_cex11_v4');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          Array.isArray(parsed) &&
          parsed.length > 0 &&
          !parsed.some(
            (i: ProductionItem) => i.owner === 'Marta Kowalska' || i.id === 'cex11-101'
          )
        ) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_PRODUCTION_ITEMS;
  });

  useEffect(() => {
    try {
      localStorage.setItem('skp_production_items_cex11_v4', JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  // Synchronize Pipeline items from Server (SQLite + shadow_king_memory.json)
  useEffect(() => {
    const syncFromServer = () => {
      fetch('/api/state')
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data?.pipelineItems) && data.pipelineItems.length > 0) {
            setItems(data.pipelineItems);
          }
        })
        .catch(() => {
          // Server unreachable fallback
        });
    };

    syncFromServer();
    window.addEventListener('skp-pipeline-updated', syncFromServer);
    return () => {
      window.removeEventListener('skp-pipeline-updated', syncFromServer);
    };
  }, []);

  // Filter & Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStage, setSelectedStage] = useState<ProductionStage | 'ALL'>('ALL');
  const [selectedChannel, setSelectedChannel] = useState<Channel | 'ALL'>('ALL');

  // Selected item for inspection / script editing
  const [activeItemId, setActiveItemId] = useState<string>(INITIAL_PRODUCTION_ITEMS[0].id);

  // Studio Hook builder state
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(HOOK_TEMPLATES[0].id);
  const [studioTitle, setStudioTitle] = useState(
    'Paradoks Gotującej się Żaby w ERP: 148 000 PLN wycieku w dziale AP'
  );
  const [studioChannel, setStudioChannel] = useState<Channel>('TikTok');
  const [studioDuration, setStudioDuration] = useState<number>(45);
  const [studioHook, setStudioHook] = useState(HOOK_TEMPLATES[0].example);
  const [studioBody, setStudioBody] = useState(
    '1. 0:03–0:14 (Aesthetic Temple): Zbliżenie na surowe logi transakcyjne T-SQL i 18 ręcznych obejść w Excelu blokujących zamknięcie miesiąca.\n2. 0:14–0:32 (Gnosis of Power): Architektura Pre-Crime uderza 18 miesięcy przed oficjalnym zapytaniem RFP — zanim zarząd zrozumie koszt bezwładności.\n3. 0:32–0:45 (Manifested Reality): Odcięcie ręcznego klejenia CSV pod KSeF i automatyczna walidacja marży w czasie rzeczywistym.'
  );
  const [studioCta, setStudioCta] = useState(
    'Pobierz raport Pre-Crime ERP Radar i macierz migracji z linku w bio'
  );
  const [studioDraftStatus, setStudioDraftStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>(
    'idle'
  );
  const [studioDraftSavedAt, setStudioDraftSavedAt] = useState<string | null>(null);
  const isDraftHydratedRef = useRef<boolean>(false);
  const lastSavedDraftSignatureRef = useRef<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Hydrate Studio Workbench draft from server-side hidden 'drafts' object on mount
  useEffect(() => {
    fetch('/api/studio/drafts')
      .then((res) => res.json())
      .then((data) => {
        const draft = data?.activeDraft || data?.drafts?.studio_workbench;
        if (draft && typeof draft === 'object' && (draft.title || draft.hook || draft.body)) {
          if (typeof draft.title === 'string') setStudioTitle(draft.title);
          if (typeof draft.hook === 'string') setStudioHook(draft.hook);
          if (typeof draft.body === 'string') setStudioBody(draft.body);
          if (typeof draft.cta === 'string') setStudioCta(draft.cta);
          if (typeof draft.channel === 'string' && CHANNELS.includes(draft.channel as Channel)) {
            setStudioChannel(draft.channel as Channel);
          }
          if (typeof draft.durationSec === 'number') setStudioDuration(draft.durationSec);
          if (typeof draft.updatedAt === 'string') {
            setStudioDraftSavedAt(draft.updatedAt);
            setStudioDraftStatus('saved');
          }
          lastSavedDraftSignatureRef.current = JSON.stringify({
            title: draft.title ?? '',
            hook: draft.hook ?? '',
            body: draft.body ?? '',
            cta: draft.cta ?? '',
            channel: draft.channel ?? 'TikTok',
            durationSec: Number(draft.durationSec) || 45,
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        isDraftHydratedRef.current = true;
      });
  }, []);

  // Debounced auto-save function persisting current Studio Workbench script state (title, hook, body, cta)
  // to hidden 'drafts' object in server-side memory without pushing to active pipeline
  useEffect(() => {
    if (!isDraftHydratedRef.current) return;

    const currentSignature = JSON.stringify({
      title: studioTitle,
      hook: studioHook,
      body: studioBody,
      cta: studioCta,
      channel: studioChannel,
      durationSec: studioDuration,
    });

    if (currentSignature === lastSavedDraftSignatureRef.current) {
      return;
    }

    setStudioDraftStatus('saving');
    const debounceTimer = window.setTimeout(() => {
      fetch('/api/studio/drafts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draftKey: 'studio_workbench',
          title: studioTitle,
          hook: studioHook,
          body: studioBody,
          cta: studioCta,
          channel: studioChannel,
          durationSec: studioDuration,
        }),
      })
        .then((res) => {
          if (!res.ok) throw new Error('Draft auto-save error');
          return res.json();
        })
        .then((data) => {
          lastSavedDraftSignatureRef.current = currentSignature;
          setStudioDraftStatus('saved');
          setStudioDraftSavedAt(data?.draft?.updatedAt || new Date().toISOString());
        })
        .catch(() => {
          setStudioDraftStatus('error');
        });
    }, 850);

    return () => {
      window.clearTimeout(debounceTimer);
    };
  }, [studioTitle, studioHook, studioBody, studioCta, studioChannel, studioDuration]);

  // CEX11 Text-to-Video Prompt Generator state (Studio section)
  const [cex11Engine, setCex11Engine] = useState<VideoEngineTarget>('Universal (Veo / Sora)');
  const [cex11Lighting, setCex11Lighting] = useState<Cex11LightingPreset>(
    'Obsidian Neon & Amber Rim'
  );
  const [cex11CameraRig, setCex11CameraRig] = useState<Cex11CameraRig>(
    'Anamorphic 35mm Low-Angle Push-In'
  );
  const [cex11MotionIntensity, setCex11MotionIntensity] = useState<number>(7);
  const [cex11IncludeNegative, setCex11IncludeNegative] = useState<boolean>(true);

  const cex11Generated = useMemo(() => {
    return generateCex11Prompts(
      studioTitle,
      studioBody,
      studioChannel,
      studioDuration,
      {
        lighting: cex11Lighting,
        cameraRig: cex11CameraRig,
        engine: cex11Engine,
        motionIntensity: cex11MotionIntensity,
        includeNegativePrompt: cex11IncludeNegative,
      }
    );
  }, [
    studioTitle,
    studioBody,
    studioChannel,
    studioDuration,
    cex11Lighting,
    cex11CameraRig,
    cex11Engine,
    cex11MotionIntensity,
    cex11IncludeNegative,
  ]);

  const handleExportCex11Json = () => {
    const payload = {
      protocol: 'CEX11-DARK-CYBERPUNK',
      scriptTitle: studioTitle,
      targetChannel: studioChannel,
      aspectRatio: cex11Generated.aspectRatio,
      totalDurationSec: studioDuration,
      engine: cex11Engine,
      lighting: cex11Lighting,
      cameraRig: cex11CameraRig,
      motionIntensity: cex11MotionIntensity,
      masterPrompt: cex11Generated.masterPrompt,
      scenes: cex11Generated.scenes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cex11_video_prompts.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast('Wyeksportowano pakiet promptów CEX11 (JSON)');
  };

  // Synchronized .srt and .webvtt captions generated from Studio script metadata (150 words/min pace model)
  const [showStudioCaptionPreview, setShowStudioCaptionPreview] = useState<boolean>(false);
  const studioCaptions150Wpm = useMemo(() => {
    return generateStudioScriptCaptions150Wpm({
      title: studioTitle,
      channel: studioChannel,
      hookText: studioHook,
      bodyText: studioBody,
      ctaText: studioCta,
      wordsPerMinute: 150,
      wordsPerCue: 3,
    });
  }, [studioTitle, studioChannel, studioHook, studioBody, studioCta]);

  const handleExportStudioCaptions = (format: 'srt' | 'webvtt') => {
    const slug =
      studioTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 36) || 'studio_script';
    const content =
      format === 'srt' ? studioCaptions150Wpm.srtContent : studioCaptions150Wpm.webvttContent;
    const mime =
      format === 'srt' ? 'text/plain;charset=utf-8' : 'text/vtt;charset=utf-8';
    const ext = format === 'srt' ? 'srt' : 'webvtt';

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slug}_150wpm.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast(
      `Wyeksportowano zsynchronizowany plik napisów .${ext.toUpperCase()} (Model 150 słów/min · ${studioCaptions150Wpm.totalDurationSec}s)`
    );
  };

  // New Campaign Modal state
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newChannel, setNewChannel] = useState<Channel>('TikTok');
  const [newStage, setNewStage] = useState<ProductionStage>('Scenariusz');
  const [newDuration, setNewDuration] = useState(45);
  const [newDate, setNewDate] = useState('2026-11-24 18:00');
  const [newOwner, setNewOwner] = useState('Shadow Strategist (CEX11)');
  const [newHook, setNewHook] = useState('');
  const [newCta, setNewCta] = useState('Sprawdź raport Pre-Crime ERP w opisie profilu');

  // ROI / Production Volume Simulator state in Analytics
  const [simVideosPerWeek, setSimVideosPerWeek] = useState<number>(12);
  const [simAvgViews, setSimAvgViews] = useState<number>(85000);
  const [simCtrPercent, setSimCtrPercent] = useState<number>(2.4);
  const [simOfferValuePLN, setSimOfferValuePLN] = useState<number>(450);

  // Image error resilience state
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // State management hook for Gemini TTS WAV audio per production item & Studio workbench
  const ttsAudio = useProductionItemTtsAudio(triggerToast);
  const [studioAudioTargetKey, setStudioAudioTargetKey] = useState<string>('studio-workbench');

  const handleLoadProductionItemIntoStudio = (item: ProductionItem) => {
    setStudioTitle(item.title);
    setStudioChannel(item.channel);
    setStudioHook(item.hookText);
    setStudioCta(item.ctaText);
    setStudioDuration(item.durationSec);
    setStudioAudioTargetKey(item.id);
    triggerToast(`Wczytano jednostkę ${item.code} do Warsztatu Studio`);
  };

  const handleSynthesizeStudioTargetWav = async (targetKey: string) => {
    if (targetKey === 'studio-workbench') {
      const fullVoiceover = [studioHook.trim(), studioBody.trim(), studioCta.trim()]
        .filter(Boolean)
        .join(' ');
      await ttsAudio.synthesizeItemAudio({
        itemKey: 'studio-workbench',
        unitCode: 'SKP-STUDIO',
        text: fullVoiceover,
        shots: [
          {
            time: '0:00-0:03',
            visual: 'Hook Opening',
            audio: 'Sub-bass hit',
            voiceover: studioHook.trim(),
          },
          {
            time: `0:03-0:${Math.max(4, studioDuration - 4)}`,
            visual: 'Core Narrative',
            audio: 'Dark Industrial Pulse',
            voiceover: studioBody.trim(),
          },
          {
            time: `0:${Math.max(4, studioDuration - 4)}-0:${studioDuration}`,
            visual: 'Final Call To Action',
            audio: 'Cutoff silence',
            voiceover: studioCta.trim(),
          },
        ],
      });
      return;
    }

    const foundItem = items.find((i) => i.id === targetKey);
    if (!foundItem) return;

    const itemScriptText = [
      foundItem.hookText.trim(),
      foundItem.id === studioAudioTargetKey ? studioBody.trim() : '',
      foundItem.ctaText.trim(),
    ]
      .filter(Boolean)
      .join(' ');

    await ttsAudio.synthesizeItemAudio({
      itemKey: foundItem.id,
      unitCode: foundItem.code,
      text: itemScriptText,
      shots: [
        {
          time: '0:00-0:03',
          visual: `${foundItem.format} Hook`,
          audio: 'Impact SFX',
          voiceover: foundItem.hookText,
        },
        ...(foundItem.id === studioAudioTargetKey && studioBody.trim()
          ? [
              {
                time: `0:03-0:${Math.max(4, foundItem.durationSec - 4)}`,
                visual: `${foundItem.format} Body`,
                audio: 'Atmospheric Drone',
                voiceover: studioBody.trim(),
              },
            ]
          : []),
        {
          time: `0:${Math.max(4, foundItem.durationSec - 4)}-0:${foundItem.durationSec}`,
          visual: `${foundItem.format} CTA`,
          audio: 'Sub Drop',
          voiceover: foundItem.ctaText,
        },
      ],
    });
  };

  // Export single ProductionItem as CMX 3600 EDL (.edl) for DaVinci Resolve & Premiere Pro
  const handleExportProductionItemEdl = (item: ProductionItem) => {
    const itemAudio = ttsAudio.audioByKey[item.id];
    const edlResult = generateProductionItemCmx3600Edl(
      {
        id: item.id,
        code: item.code,
        title: item.title,
        channel: item.channel,
        format: item.format,
        durationSec: item.durationSec,
        hookText: item.hookText,
        bodyText: item.id === studioAudioTargetKey ? studioBody : item.title,
        ctaText: item.ctaText,
        owner: item.owner,
        scheduledDate: item.scheduledDate,
        measuredWavDurationSec: itemAudio?.durationSec,
        voiceName: itemAudio?.voiceName || ttsAudio.selectedVoice,
        mappedShots: itemAudio?.mappedShots,
      },
      { fps: 24, startHourRecord: 1, includeBgmTrack: true, includeMarkers: true }
    );

    const blob = new Blob([edlResult.edlContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = edlResult.filename;
    link.click();
    URL.revokeObjectURL(url);
    triggerToast(
      `Wyeksportowano plik montażowy ${edlResult.filename} (CMX 3600 · ${edlResult.eventCount} zdarzeń · DaVinci / Premiere)`
    );
  };

  // Export active Studio Workbench script as CMX 3600 EDL (.edl)
  const handleExportStudioWorkbenchEdl = () => {
    const studioAudio = ttsAudio.audioByKey['studio-workbench'];
    const edlResult = generateProductionItemCmx3600Edl(
      {
        id: 'studio-workbench',
        code: 'SKP-STUDIO',
        title: studioTitle || 'Studio Workbench Script',
        channel: studioChannel,
        format: 'Wideo 9:16 · 4K 24fps',
        durationSec: studioCaptions150Wpm.totalDurationSec || studioDuration,
        hookText: studioHook,
        bodyText: studioBody,
        ctaText: studioCta,
        measuredWavDurationSec: studioAudio?.durationSec,
        voiceName: studioAudio?.voiceName || ttsAudio.selectedVoice,
        mappedShots: studioAudio?.mappedShots,
      },
      { fps: 24, startHourRecord: 1, includeBgmTrack: true, includeMarkers: true }
    );

    const blob = new Blob([edlResult.edlContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = edlResult.filename;
    link.click();
    URL.revokeObjectURL(url);
    triggerToast(
      `Wyeksportowano scenariusz Studio jako ${edlResult.filename} (CMX 3600 · DaVinci Resolve / Premiere Pro)`
    );
  };

  // Export all production items as a multi-unit Master Assembly CMX 3600 EDL
  const handleExportAllItemsBatchEdl = () => {
    const batchResult = exportProductionItemsBatchCmx3600Edl(
      items.map((item) => {
        const itemAudio = ttsAudio.audioByKey[item.id];
        return {
          id: item.id,
          code: item.code,
          title: item.title,
          channel: item.channel,
          format: item.format,
          durationSec: item.durationSec,
          hookText: item.hookText,
          ctaText: item.ctaText,
          owner: item.owner,
          scheduledDate: item.scheduledDate,
          measuredWavDurationSec: itemAudio?.durationSec,
          voiceName: itemAudio?.voiceName || ttsAudio.selectedVoice,
          mappedShots: itemAudio?.mappedShots,
        };
      }),
      'SHADOW_KING_PIPELINE_MASTER_24FPS',
      24
    );

    const blob = new Blob([batchResult.edlContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = batchResult.filename;
    link.click();
    URL.revokeObjectURL(url);
    triggerToast(
      `Wyeksportowano Master Timeline ${batchResult.filename} (${items.length} jednostek · ${batchResult.eventCount} cięć CMX 3600)`
    );
  };

  // Filtered production items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesStage = selectedStage === 'ALL' || item.stage === selectedStage;
      const matchesChannel = selectedChannel === 'ALL' || item.channel === selectedChannel;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.owner.toLowerCase().includes(q) ||
        item.hookText.toLowerCase().includes(q);
      return matchesStage && matchesChannel && matchesQuery;
    });
  }, [items, selectedStage, selectedChannel, searchQuery]);

  const activeItem = useMemo(() => {
    return items.find((i) => i.id === activeItemId) || filteredItems[0] || items[0] || null;
  }, [items, activeItemId, filteredItems]);

  // Aggregate KPI metrics
  const metrics = useMemo(() => {
    const totalProjectedViews = items.reduce((acc, item) => acc + item.projectedViews, 0);
    const totalRevenuePLN = items.reduce((acc, item) => acc + item.revenuePLN, 0);
    const avgRetention =
      items.length > 0
        ? items.reduce((acc, item) => acc + item.retention3s, 0) / items.length
        : 0;
    const readyOrPublishedCount = items.filter(
      (i) => i.stage === 'Gotowe do publikacji' || i.stage === 'Opublikowane'
    ).length;

    return {
      totalProjectedViews,
      totalRevenuePLN,
      avgRetention,
      readyOrPublishedCount,
      totalCount: items.length,
    };
  }, [items]);

  // Advance or change stage handler (persisted to server SQLite + shadow_king_memory.json)
  const handleStageChange = (id: string, nextStage: ProductionStage) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, stage: nextStage } : item))
    );
    fetch(`/api/pipeline/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: nextStage }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.pipelineItems)) {
          setItems(data.pipelineItems);
        }
      })
      .catch(() => {});
    triggerToast(`Zaktualizowano status w bazie serwera: ${nextStage}`);
  };

  // Delete item handler (persisted to server SQLite + shadow_king_memory.json)
  const handleDeleteItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    fetch(`/api/pipeline/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.pipelineItems)) {
          setItems(data.pipelineItems);
        }
      })
      .catch(() => {});
    triggerToast('Usunięto jednostkę z bazy serwerowej Pipeline');
  };

  // Add item from modal (persisted to server SQLite + shadow_king_memory.json)
  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const nextNumber = items.length + 1;
    const newItem: ProductionItem = {
      id: `cex11-${Date.now()}`,
      code: `CEX11-2026-${String(nextNumber).padStart(2, '0')}`,
      title: newTitle.trim(),
      channel: newChannel,
      format: newChannel === 'LinkedIn Video' ? 'Wideo 4:5 · Napisy PL' : 'Wideo 9:16 · 4K 24fps',
      durationSec: Number(newDuration) || 45,
      stage: newStage,
      scheduledDate: newDate,
      owner: newOwner.trim() || 'Shadow Strategist (CEX11)',
      hookText:
        newHook.trim() ||
        'Zanim wdrożysz kolejny proces, spójrz na surowe logi transakcyjne swojego systemu.',
      ctaText: newCta.trim() || 'Sprawdź raport Pre-Crime ERP w opisie profilu',
      retention3s: 82.0,
      projectedViews: 175000,
      conversionRate: 4.1,
      revenuePLN: 24500,
    };

    setItems((prev) => [newItem, ...prev]);
    fetch('/api/pipeline', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item: newItem }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.pipelineItems)) {
          setItems(data.pipelineItems);
        }
      })
      .catch(() => {});

    setActiveItemId(newItem.id);
    setNewTitle('');
    setNewHook('');
    setIsNewModalOpen(false);
    triggerToast(`Zapisano jednostkę ${newItem.code} w bazie serwerowej`);
  };

  // Push script from Studio directly to Pipeline (persisted to server)
  const handleSaveStudioToPipeline = () => {
    if (!studioTitle.trim()) return;
    const nextNumber = items.length + 1;
    const created: ProductionItem = {
      id: `cex11-studio-${Date.now()}`,
      code: `CEX11-2026-${String(nextNumber).padStart(2, '0')}`,
      title: studioTitle.trim(),
      channel: studioChannel,
      format: 'Wideo 9:16 · CEX11 Studio Master',
      durationSec: studioDuration,
      stage: 'Gotowe do publikacji',
      scheduledDate: '2026-11-25 18:30',
      owner: 'Visual & Audio Director (CEX11)',
      hookText: studioHook.trim(),
      ctaText: studioCta.trim(),
      retention3s: 84.5,
      projectedViews: 210000,
      conversionRate: 4.3,
      revenuePLN: 28900,
    };
    setItems((prev) => [created, ...prev]);
    fetch('/api/pipeline', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item: created }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.pipelineItems)) {
          setItems(data.pipelineItems);
        }
      })
      .catch(() => {});

    setActiveItemId(created.id);
    setActiveSection('pipeline');
    triggerToast(`Scenariusz ${created.code} zapisany w serwerowym Pipeline`);
  };

  // Push entire Multi-Agent Swarm batch into the main Production Pipeline (persisted to server)
  const handlePushSwarmUnitsToPipeline = (units: SwarmProductionUnit[]) => {
    if (!Array.isArray(units) || units.length === 0) return;
    const channelsPool: Channel[] = [
      'TikTok',
      'Instagram Reels',
      'YouTube Shorts',
      'LinkedIn Video',
      'X / Twitter',
    ];
    const mapped: ProductionItem[] = units.map((u, idx) => ({
      id: `cex11-swarm-${Date.now()}-${idx}`,
      code: u.code || `CEX11-${String(items.length + idx + 1).padStart(2, '0')}`,
      title: `${u.title_pl} (${u.pillar})`,
      channel: channelsPool[idx % channelsPool.length],
      format: u.format || 'Wideo 9:16 · CEX11 Swarm',
      durationSec: 42,
      stage: 'Gotowe do publikacji',
      scheduledDate: `2026-11-${String(20 + (idx % 9)).padStart(2, '0')} 18:30`,
      owner: 'Swarm Autopilot (CEX11)',
      hookText: u.hook,
      ctaText: u.caption,
      retention3s: 83.2,
      projectedViews: 195000,
      conversionRate: 4.1,
      revenuePLN: 23400,
    }));

    setItems((prev) => [...mapped, ...prev]);
    fetch('/api/pipeline', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: mapped }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.pipelineItems)) {
          setItems(data.pipelineItems);
        }
      })
      .catch(() => {});

    setActiveItemId(mapped[0].id);
    setActiveSection('pipeline');
    triggerToast(`Zapisano ${mapped.length} jednostek ze Swarm Engine w bazie serwera`);
  };

  // Export CSV handler
  const handleExportCSV = () => {
    const headers = [
      'Kod',
      'Tytul',
      'Kanal',
      'Etap',
      'Data_Publikacji',
      'Czas_Sek',
      'Retencja_3s_Proc',
      'Prognoza_Wyswietlen',
      'Konwersja_Proc',
      'Przychod_PLN',
    ];
    const rows = filteredItems.map((i) => [
      i.code,
      `"${i.title.replace(/"/g, '""')}"`,
      i.channel,
      i.stage,
      i.scheduledDate,
      i.durationSec,
      i.retention3s,
      i.projectedViews,
      i.conversionRate,
      i.revenuePLN,
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'shadow_king_protocol_produkcja.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast('Wyeksportowano raport produkcyjny CSV');
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    triggerToast('Skopiowano do schowka');
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Mandatory 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-6 py-3.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#pipeline"
          onClick={(e) => {
            e.preventDefault();
            setActiveSection('pipeline');
          }}
          className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 font-display"
        >
          Shadow King Protocol
        </a>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-400">
          <a
            href="#pipeline"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('pipeline');
            }}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
              activeSection === 'pipeline'
                ? 'text-slate-900 dark:text-white border-amber-500'
                : 'border-transparent hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Pipeline Produkcyjny
          </a>
          <a
            href="#studio"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('studio');
            }}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
              activeSection === 'studio'
                ? 'text-slate-900 dark:text-white border-amber-500'
                : 'border-transparent hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Studio Scenariuszy
          </a>
          <a
            href="#schedule"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('schedule');
            }}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
              activeSection === 'schedule'
                ? 'text-slate-900 dark:text-white border-amber-500'
                : 'border-transparent hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Harmonogram Publikacji
          </a>
          <a
            href="#analytics"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('analytics');
            }}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
              activeSection === 'analytics'
                ? 'text-slate-900 dark:text-white border-amber-500'
                : 'border-transparent hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Analityka & ROI
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setIsNewModalOpen(true)}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Nowa Kampania
          </button>
        </div>
      </header>

      {/* Main Content Container (1440px baseline presence) */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Workspace Context Bar & Theme Switcher (placed below header per Top Bar Contract) */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Kampanie Q4 2026</span>
              <span aria-hidden="true">·</span>
              <span>Seryjna produkcja wideo (Short-Form & B2B)</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{items.length} aktywnych jednostek</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-display">
              Centrum Produkcji i Dystrybucji Treści
            </h1>
          </div>

          {/* Mobile section switcher + Utility controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex md:hidden items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveSection('pipeline')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                  activeSection === 'pipeline'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Pipeline
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('studio')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                  activeSection === 'studio'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Studio
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('schedule')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                  activeSection === 'schedule'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Kalendarz
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('analytics')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                  activeSection === 'analytics'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Analityka
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Eksportuj CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label="Przełącz motyw kolorystyczny"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? 'Tryb jasny' : 'Tryb ciemny'}</span>
            </button>
          </div>
        </div>

        {/* Full-Width 4-Column Quantitative KPI Strip (Single-level elevation, tabular numerals) */}
        <section
          aria-label="Kluczowe wskaźniki produkcji"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Prognozowany zasięg (aktywny rzut)
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-mono tabular-nums">
                {metrics.totalProjectedViews.toLocaleString('pl-PL')}
              </span>
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                +18.4% m/m
              </span>
            </div>
            <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Suma dla {metrics.totalCount} materiałów w kolejce
            </div>
          </div>

          <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Średnia retencja otwarcia (3 sekundy)
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-mono tabular-nums">
                {metrics.avgRetention.toFixed(1)}%
              </span>
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                Cel &ge; 75.0%
              </span>
            </div>
            <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Próg utrzymania uwagi powyżej benchmarku
            </div>
          </div>

          <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Gotowość wydawnicza (Ready / Live)
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-mono tabular-nums">
                {metrics.readyOrPublishedCount} / {metrics.totalCount}
              </span>
              <span className="text-xs font-medium text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                5 dni buforu
              </span>
            </div>
            <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Zabezpieczona ciągłość codziennej publikacji
            </div>
          </div>

          <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Estymowany przychód z atrybucji
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-mono tabular-nums">
                {metrics.totalRevenuePLN.toLocaleString('pl-PL')} PLN
              </span>
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                ROAS 4.8x
              </span>
            </div>
            <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Konwersja bezpośrednia z linków bio i DM
            </div>
          </div>
        </section>

        {/* SECTION 1: PIPELINE PRODUKCYJNY */}
        {activeSection === 'pipeline' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 Columns: Filter Bar + High-Density Production Table */}
            <div className="lg:col-span-8 space-y-4">
              {/* Interactive Filter Controls */}
              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {/* Search input */}
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Szukaj po kodzie (np. SKP-2026), tytule, osobie lub treści otwarcia..."
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  {/* Channel select */}
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <select
                      aria-label="Filtruj według kanału"
                      value={selectedChannel}
                      onChange={(e) => setSelectedChannel(e.target.value as Channel | 'ALL')}
                      className="px-3 py-2 text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
                    >
                      <option value="ALL">Wszystkie kanały ({items.length})</option>
                      {CHANNELS.map((ch) => (
                        <option key={ch} value={ch}>
                          {ch}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Segmented Stage Filter Buttons (functional buttons allowed per Zero-Pill policy) */}
                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200/60 dark:border-slate-800/60">
                  <button
                    type="button"
                    onClick={() => setSelectedStage('ALL')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedStage === 'ALL'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Wszystkie etapy ({items.length})
                  </button>
                  {STAGES.map((stage) => {
                    const count = items.filter((i) => i.stage === stage).length;
                    return (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => setSelectedStage(stage)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          selectedStage === stage
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {stage} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* High-Density Production Table */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {filteredItems.length === 0 ? (
                  <div className="p-12 text-center space-y-3">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Brak materiałów spełniających wybrane kryteria filtrowania
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                      Zmień filtr etapu produkcyjnego, wyczyść pole wyszukiwania lub dodaj nową jednostkę kampanii do kolejki.
                    </p>
                    <div className="pt-2 flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedStage('ALL');
                          setSelectedChannel('ALL');
                        }}
                        className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      >
                        Resetuj filtry
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsNewModalOpen(true)}
                        className="px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer"
                      >
                        Dodaj pierwszy materiał
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-950/50">
                          <th className="py-3 px-4">Jednostka & Kanał</th>
                          <th className="py-3 px-4">Etap produkcji</th>
                          <th className="py-3 px-4 text-right">Retencja 3s</th>
                          <th className="py-3 px-4 text-right">Prognoza</th>
                          <th className="py-3 px-4 text-right">Przychód</th>
                          <th className="py-3 px-4 text-right">Akcja</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                        {filteredItems.map((item) => {
                          const isSelected = activeItem?.id === item.id;
                          return (
                            <tr
                              key={item.id}
                              onClick={() => setActiveItemId(item.id)}
                              className={`transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-amber-500/5 dark:bg-amber-500/10'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                              }`}
                            >
                              <td className="py-3.5 px-4 max-w-xs">
                                <div className="font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                                  {item.title}
                                </div>
                                {/* Clean unboxed metadata with typographic separators (Zero-Pill discipline) */}
                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                    {item.code}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{item.channel}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">{item.durationSec}s</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{item.owner}</span>
                                </div>
                              </td>

                              <td className="py-3.5 px-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                <select
                                  aria-label={`Zmień etap dla ${item.code}`}
                                  value={item.stage}
                                  onChange={(e) =>
                                    handleStageChange(item.id, e.target.value as ProductionStage)
                                  }
                                  className="px-2.5 py-1 text-xs font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500 cursor-pointer"
                                >
                                  {STAGES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              </td>

                              <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                                <span
                                  className={
                                    item.retention3s >= 80
                                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                      : 'text-slate-800 dark:text-slate-200'
                                  }
                                >
                                  {item.retention3s.toFixed(1)}%
                                </span>
                              </td>

                              <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                {item.projectedViews.toLocaleString('pl-PL')}
                              </td>

                              <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                {item.revenuePLN.toLocaleString('pl-PL')} PLN
                              </td>

                              <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() => setActiveItemId(item.id)}
                                  className="px-2.5 py-1 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  Inspekcja
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Right 4 Columns: Active Unit Inspector & Production Preview */}
            <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
              {activeItem ? (
                <>
                  <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                          {activeItem.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{activeItem.channel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeItem.stage}</span>
                      </div>
                      <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-white font-display">
                        {activeItem.title}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteItem(activeItem.id)}
                      aria-label="Usuń jednostkę produkcyjną"
                      className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Visual Asset Preview with Zero-Broken-Image Policy */}
                  <div className="relative aspect-video w-full rounded-lg overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-800">
                    {activeItem.thumbnailUrl && !failedImages[activeItem.id] ? (
                      <img
                        src={activeItem.thumbnailUrl}
                        alt={`Podgląd produkcyjny: ${activeItem.title}`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [activeItem.id]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center bg-slate-950 font-mono">
                        <span className="text-[11px] font-bold text-amber-400 tracking-wider">
                          {activeItem.protocolSignature || 'CEX11-CORE // IRON-GATE'}
                        </span>
                        <span className="mt-1.5 text-xs font-medium text-slate-200">
                          {activeItem.pillar || 'Gnosis of Power (35%)'}
                        </span>
                        {activeItem.targetErpVector && (
                          <span className="mt-1 text-[11px] text-emerald-400">
                            Wektor: {activeItem.targetErpVector}
                          </span>
                        )}
                        <span className="mt-1.5 text-[11px] tabular-nums text-slate-400">
                          {activeItem.format} · {activeItem.durationSec}s
                          {typeof activeItem.boilingFrogScore === 'number'
                            ? ` · Boiling Frog: ${activeItem.boilingFrogScore}/100`
                            : ''}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 via-black/50 to-transparent flex items-center justify-between text-xs text-white">
                      <span className="font-mono text-[11px]">{activeItem.format}</span>
                      <span className="font-mono tabular-nums">{activeItem.scheduledDate}</span>
                    </div>
                  </div>

                  {/* Hook & Script Inspection */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Otwarcie retencyjne (0:00 – 0:03)
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyText(activeItem.id, activeItem.hookText)}
                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        {copiedId === activeItem.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>Kopiuj</span>
                      </button>
                    </div>
                    <p className="p-3.5 text-xs leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200">
                      “{activeItem.hookText}”
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Wezwanie do działania (CTA)
                    </span>
                    <p className="p-3 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-300">
                      {activeItem.ctaText}
                    </p>
                  </div>

                  {/* Telemetry Breakdown */}
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Osoba odpowiedzialna</span>
                      <div className="mt-1 font-medium text-slate-900 dark:text-white">
                        {activeItem.owner}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Współczynnik konwersji</span>
                      <div className="mt-1 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {activeItem.conversionRate.toFixed(1)}%
                      </div>
                    </div>
                  </div>

                  {/* Direct Stage Action & CMX 3600 EDL NLE Export Buttons */}
                  <div className="pt-2 space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        const currentIndex = STAGES.indexOf(activeItem.stage);
                        const nextStage = STAGES[(currentIndex + 1) % STAGES.length];
                        handleStageChange(activeItem.id, nextStage);
                      }}
                      className="w-full py-2.5 px-4 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Przesuń do kolejnego etapu
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExportProductionItemEdl(activeItem)}
                      className="w-full py-2 px-4 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 text-amber-500" />
                      <span>Eksportuj .EDL (CMX 3600 · DaVinci / Premiere)</span>
                    </button>
                  </div>
                </>
              ) : null}
            </aside>
          </div>
        )}

        {/* SECTION 2: STUDIO SCENARIUSZY & MULTI-AGENT SWARM ENGINE */}
        {activeSection === 'studio' && (
          <div className="space-y-6">
            {/* Autonomous 4-Agent Swarm Engine & Campaign Autopilot */}
            <SwarmExecutionEngine
              onPushToPipeline={handlePushSwarmUnitsToPipeline}
              onToast={triggerToast}
            />

            {/* Real-Time Gemini ERP Threat Classifier (/api/pre-crime-radar) for Studio */}
            <StudioPreCrimeRadarPanel
              currentChannel={studioChannel}
              onApplyToStudioWorkbench={(payload: PreCrimeStudioPayload) => {
                setStudioTitle(payload.title);
                setStudioChannel(payload.channel);
                setStudioDuration(payload.durationSec);
                setStudioHook(payload.hookText);
                setStudioBody(payload.bodyText);
                setStudioCta(payload.ctaText);
                setStudioAudioTargetKey('studio-workbench');
              }}
              onPushClassifiedUnitToPipeline={(newItem: ProductionItem) => {
                setItems((prev) => [newItem, ...prev]);
                fetch('/api/pipeline', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ item: newItem }),
                })
                  .then((res) => res.json())
                  .then((data) => {
                    if (Array.isArray(data?.pipelineItems)) {
                      setItems(data.pipelineItems);
                    }
                  })
                  .catch(() => {});
                setActiveItemId(newItem.id);
                triggerToast(
                  `Zapisano sklasyfikowaną jednostkę ${newItem.code} w serwerowym Pipeline`
                );
              }}
              onToast={triggerToast}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 5 Columns: 9:16 Visual Preview with Safe Zone Overlay + Proven Hook Templates Library */}
              <div className="lg:col-span-5 space-y-4">
                <StudioSafeZone916Preview
                  title={studioTitle}
                  channel={studioChannel}
                  hookText={studioHook}
                  bodyText={studioBody}
                  ctaText={studioCta}
                  cues={studioCaptions150Wpm.cues}
                  totalDurationSec={
                    ttsAudio.audioByKey[studioAudioTargetKey]?.durationSec ||
                    studioCaptions150Wpm.totalDurationSec ||
                    studioDuration
                  }
                  scenes={cex11Generated.scenes}
                  thumbnailUrl={
                    items.find((i) => i.id === studioAudioTargetKey)?.thumbnailUrl ||
                    activeItem?.thumbnailUrl
                  }
                  activeAudioTimeSec={
                    ttsAudio.progressByKey[studioAudioTargetKey]?.currentTimeSec || 0
                  }
                  isAudioPlaying={Boolean(
                    ttsAudio.progressByKey[studioAudioTargetKey]?.isPlaying
                  )}
                  hasSynthesizedWav={Boolean(
                    ttsAudio.audioByKey[studioAudioTargetKey]?.audioDataUrl
                  )}
                  onToggleWavPlay={() =>
                    ttsAudio.togglePlayItemAudio(studioAudioTargetKey)
                  }
                  onSeekWav={(sec) =>
                    ttsAudio.seekItemAudio(studioAudioTargetKey, sec)
                  }
                />

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                      Biblioteka Wzorców Otwarć (0–3s)
                    </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Wybierz zweryfikowany schemat konstrukcyjny, aby załadować go bezpośrednio do edytora scenariusza.
                  </p>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {HOOK_TEMPLATES.map((tpl) => {
                    const isSelected = tpl.id === selectedTemplateId;
                    return (
                      <div key={tpl.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900 dark:text-white">
                            {tpl.name}
                          </span>
                          <span className="text-xs font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                            Retencja 3s: {tpl.avgRetention3s}%
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{tpl.category}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono tabular-nums">
                            Śr. czas oglądania: {tpl.avgWatchTimeSec}s
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {tpl.pattern}
                        </p>

                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTemplateId(tpl.id);
                              setStudioHook(tpl.example);
                              triggerToast(`Załadowano szablon: ${tpl.name}`);
                            }}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-amber-500 text-slate-950 font-semibold'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                          >
                            {isSelected ? 'Aktywny w edytorze' : 'Załaduj do edytora'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right 7 Columns: Live Script & Pacing Workbench */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                    Warsztat Scenariusza i Kontroli Tempa
                  </h2>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span>Tempo referencyjne: 150 słów / min</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-[11px]">
                      {studioDraftStatus === 'saving' && (
                        <span className="text-amber-600 dark:text-amber-400">
                          Auto-zapisywanie szkicu w drafts.studio_workbench...
                        </span>
                      )}
                      {studioDraftStatus === 'saved' && (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          Szkic w pamięci serwera (drafts.studio_workbench)
                          {studioDraftSavedAt
                            ? ` · ${new Date(studioDraftSavedAt).toLocaleTimeString('pl-PL')}`
                            : ''}
                        </span>
                      )}
                      {studioDraftStatus === 'error' && (
                        <span className="text-rose-600 dark:text-rose-400">
                          Błąd zapisu szkicu na serwerze
                        </span>
                      )}
                      {studioDraftStatus === 'idle' && (
                        <span>Auto-save aktywny (drafts.studio_workbench · 850ms)</span>
                      )}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSaveStudioToPipeline}
                  className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Przekaż do Pipeline&apos;u
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Tytuł roboczy materiału
                  </label>
                  <input
                    type="text"
                    value={studioTitle}
                    onChange={(e) => setStudioTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Kanał docelowy
                  </label>
                  <select
                    value={studioChannel}
                    onChange={(e) => setStudioChannel(e.target.value as Channel)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  >
                    {CHANNELS.map((ch) => (
                      <option key={ch} value={ch}>
                        {ch}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-medium text-slate-700 dark:text-slate-300">
                    1. Sekwencja otwierająca (Hook 0:00 – 0:03)
                  </label>
                  <span className="font-mono tabular-nums text-slate-500">
                    {studioHook.trim().split(/\s+/).filter(Boolean).length} słów
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={studioHook}
                  onChange={(e) => setStudioHook(e.target.value)}
                  className="w-full p-3 text-xs leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-medium text-slate-700 dark:text-slate-300">
                    2. Rdzeń merytoryczny & punkty utrzymania uwagi (0:03 – 0:38)
                  </label>
                  <span className="font-mono tabular-nums text-slate-500">
                    {studioBody.trim().split(/\s+/).filter(Boolean).length} słów
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={studioBody}
                  onChange={(e) => setStudioBody(e.target.value)}
                  className="w-full p-3 text-xs leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    3. Domknięcie i pojedyncze CTA (ostatnie 4 sekundy)
                  </label>
                  <input
                    type="text"
                    value={studioCta}
                    onChange={(e) => setStudioCta(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Docelowy czas (sekundy)
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={180}
                    value={studioDuration}
                    onChange={(e) => setStudioDuration(Number(e.target.value) || 45)}
                    className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Pacing Telemetry Bar & 150 WPM Synchronized .SRT / .WEBVTT Caption Generator */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div className="flex flex-wrap items-center gap-2.5 text-slate-600 dark:text-slate-400">
                    <span>Łączna objętość:</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {studioCaptions150Wpm.totalWords} słów
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Czas lektora (150 WPM · 0.40s/słowo):</span>
                    <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                      {studioCaptions150Wpm.totalDurationSec.toFixed(1)} sek ({studioCaptions150Wpm.cues.length} plansz)
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleExportStudioCaptions('srt')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Eksportuj .SRT (150 WPM)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExportStudioCaptions('webvtt')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Eksportuj .WEBVTT (150 WPM)</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleExportStudioWorkbenchEdl}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 border border-amber-500/50 hover:bg-amber-500/15 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 text-amber-500" />
                      <span>Eksportuj .EDL (CMX 3600)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowStudioCaptionPreview((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>
                        {showStudioCaptionPreview ? 'Ukryj kody czasowe' : 'Podgląd Timecode (150 WPM)'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          'studio-full',
                          `HOOK:\n${studioHook}\n\nTREŚĆ:\n${studioBody}\n\nCTA:\n${studioCta}`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Kopiuj scenariusz</span>
                    </button>
                  </div>
                </div>

                {showStudioCaptionPreview && (
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      <span>
                        SYNCHRONIZACJA 150 SŁÓW/MIN (0.400s / słowo · 1.200s / 3-wyrazowa karta)
                      </span>
                      <span>
                        Kanał: {studioChannel} · Zakres: 00:00:00,000 ➔{' '}
                        {studioCaptions150Wpm.cues[studioCaptions150Wpm.cues.length - 1]?.srtTimecode.split(
                          ' --> '
                        )[1] || '00:00:00,000'}
                      </span>
                    </div>

                    <div className="max-h-44 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 text-xs">
                      {studioCaptions150Wpm.cues.map((cue) => (
                        <div
                          key={cue.index}
                          className="px-3 py-1.5 flex items-center justify-between gap-3 font-mono text-[11px]"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="text-amber-600 dark:text-amber-400 font-bold">
                              #{String(cue.index).padStart(2, '0')}
                            </span>
                            <span className="text-slate-400">[{cue.section}]</span>
                            <span className="font-sans font-medium text-slate-900 dark:text-slate-100">
                              {cue.text}
                            </span>
                          </div>
                          <span className="text-slate-500 tabular-nums shrink-0">
                            {cue.srtTimecode}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Gemini TTS Studio WAV Generator & Active Target Playback Controls */}
              {(() => {
                const activeAudioAsset = ttsAudio.audioByKey[studioAudioTargetKey];
                const hasValidWav = Boolean(activeAudioAsset?.audioDataUrl);
                const isTargetGenerating = Boolean(activeAudioAsset?.isGenerating);
                const targetProgressObj = ttsAudio.progressByKey[studioAudioTargetKey];
                const isTargetPlaying = Boolean(targetProgressObj?.isPlaying);
                const currentProgress = targetProgressObj?.currentTimeSec || 0;
                const durationSec = activeAudioAsset?.durationSec || 0;

                return (
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <Volume2 className="w-3.5 h-3.5 text-amber-500" />
                          <span className="font-bold text-slate-900 dark:text-white">
                            Silnik Głosowy Gemini TTS (24kHz 16-bit Mono WAV)
                          </span>
                          <span className="text-slate-400" aria-hidden="true">·</span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            Model: gemini-3.8-flash-lite-tts · Vault:{' '}
                            {
                              Object.values(ttsAudio.audioByKey).filter((a) =>
                                Boolean(a?.audioDataUrl)
                              ).length
                            }{' '}
                            WAV
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Generuj studyjne pliki WAV przypisane do jednostek produkcyjnych i odsłuchuj zsynchronizowane ujęcia bezpośrednio w Studio.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Wybierz jednostkę produkcyjną do syntezy TTS"
                          value={studioAudioTargetKey}
                          onChange={(e) => {
                            const nextKey = e.target.value;
                            setStudioAudioTargetKey(nextKey);
                            const found = items.find((i) => i.id === nextKey);
                            if (found) {
                              handleLoadProductionItemIntoStudio(found);
                            }
                          }}
                          className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        >
                          <option value="studio-workbench">
                            [WARSTWA ROBOCZA] Aktualny scenariusz Studio
                          </option>
                          {items.map((prodItem) => (
                            <option key={prodItem.id} value={prodItem.id}>
                              {prodItem.code} · {prodItem.title.slice(0, 36)}
                              {ttsAudio.audioByKey[prodItem.id]?.audioDataUrl ? ' [WAV GOTOWY]' : ''}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label="Wybierz głos lektora Gemini TTS"
                          value={ttsAudio.selectedVoice}
                          onChange={(e) => ttsAudio.setSelectedVoice(e.target.value as TtsVoiceName)}
                          className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        >
                          <option value="Charon">Głos: Charon (Deep Dark)</option>
                          <option value="Fenrir">Głos: Fenrir (Aggressive)</option>
                          <option value="Kore">Głos: Kore (Cold Precision)</option>
                          <option value="Puck">Głos: Puck (Dynamic)</option>
                          <option value="Zephyr">Głos: Zephyr (Narrative)</option>
                        </select>

                        <button
                          type="button"
                          disabled={isTargetGenerating}
                          onClick={() => handleSynthesizeStudioTargetWav(studioAudioTargetKey)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isTargetGenerating ? 'animate-spin' : ''}`} />
                          <span>
                            {isTargetGenerating
                              ? 'Synteza WAV (Gemini TTS)...'
                              : hasValidWav
                              ? 'Regeneruj WAV (24kHz)'
                              : 'Generuj Studio WAV (Gemini TTS)'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Active Item Interactive WAV Player & Timeline Scrubber */}
                    {hasValidWav && activeAudioAsset ? (
                      <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
                        <audio
                          ref={(el) => ttsAudio.registerAudioElement(studioAudioTargetKey, el)}
                          src={activeAudioAsset.audioDataUrl}
                          onTimeUpdate={(e) =>
                            ttsAudio.handleTimeUpdate(studioAudioTargetKey, e.currentTarget)
                          }
                          onPlay={(e) =>
                            ttsAudio.handleTimeUpdate(studioAudioTargetKey, e.currentTarget)
                          }
                          onPause={(e) =>
                            ttsAudio.handleTimeUpdate(studioAudioTargetKey, e.currentTarget)
                          }
                          onEnded={(e) =>
                            ttsAudio.handleTimeUpdate(studioAudioTargetKey, e.currentTarget)
                          }
                          className="hidden"
                        />

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => ttsAudio.togglePlayItemAudio(studioAudioTargetKey)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-emerald-500 hover:bg-emerald-400 rounded-lg transition-colors cursor-pointer"
                            >
                              {isTargetPlaying ? (
                                <>
                                  <Pause className="w-3.5 h-3.5" />
                                  <span>Pauza</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-3.5 h-3.5" />
                                  <span>Odtwarzaj WAV</span>
                                </>
                              )}
                            </button>

                            <div className="text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
                              <span className="font-bold text-amber-600 dark:text-amber-400">
                                {currentProgress.toFixed(2)}s
                              </span>
                              <span> / {durationSec.toFixed(2)}s</span>
                              <span className="text-slate-400 mx-1.5">·</span>
                              <span className="text-slate-500">
                                {activeAudioAsset.sampleRate} Hz · Głos: {activeAudioAsset.voiceName}
                              </span>
                            </div>
                          </div>

                          <a
                            href={activeAudioAsset.audioDataUrl}
                            download={`ShadowKing_Studio_${studioAudioTargetKey}_${activeAudioAsset.voiceName}_24kHz.wav`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-amber-500 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5 text-amber-500" />
                            <span>Pobierz Master .WAV</span>
                          </a>
                        </div>

                        {/* Interactive Timeline Scrubber */}
                        <div className="space-y-1">
                          <input
                            type="range"
                            min={0}
                            max={Math.max(0.1, durationSec)}
                            step={0.05}
                            value={Math.min(currentProgress, durationSec)}
                            onChange={(e) =>
                              ttsAudio.seekItemAudio(studioAudioTargetKey, Number(e.target.value))
                            }
                            aria-label="Oś czasu odtwarzania WAV"
                            className="w-full accent-amber-500 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg"
                          />
                          {activeAudioAsset.mappedShots && activeAudioAsset.mappedShots.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                              {activeAudioAsset.mappedShots.map((shot) => {
                                const isActiveShot =
                                  currentProgress >= shot.startSec &&
                                  currentProgress <= shot.endSec;
                                return (
                                  <button
                                    key={shot.shotIndex}
                                    type="button"
                                    onClick={() =>
                                      ttsAudio.seekItemAudio(studioAudioTargetKey, shot.startSec)
                                    }
                                    className={`text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                                      isActiveShot
                                        ? 'border-amber-500 bg-amber-500/10'
                                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                                      <span className="font-bold text-amber-600 dark:text-amber-400">
                                        UJĘCIE #{shot.shotIndex + 1}
                                      </span>
                                      <span className="tabular-nums">
                                        {shot.startSec.toFixed(1)}s – {shot.endSec.toFixed(1)}s
                                      </span>
                                    </div>
                                    <p className="mt-0.5 text-[11px] font-mono text-slate-700 dark:text-slate-300 line-clamp-1">
                                      Timecode: {shot.time}
                                    </p>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          Brak wygenerowanego pliku WAV dla wybranej pozycji ({studioAudioTargetKey}). Kliknij „Generuj Studio WAV (Gemini TTS)”, aby zsyntezować głos 24kHz.
                        </span>
                        <span className="font-mono text-[11px]">
                          Persistent Memory: IndexedDB + Server Vault
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Full-Width 12 Columns: Production Items Studio Audio Matrix (Track & Play WAV per Production Item) */}
            <div className="lg:col-span-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                      MATRYCA AUDIO JEDNOSTEK PRODUKCYJNYCH
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Zsyntezowane WAV:{' '}
                      {items.filter((i) => Boolean(ttsAudio.audioByKey[i.id]?.audioDataUrl)).length} /{' '}
                      {items.length} jednostek
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                    Śledzenie i Odtwarzanie Lektora Gemini TTS dla Kolejki Produkcyjnej
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={handleExportAllItemsBatchEdl}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Eksportuj Master Timeline .EDL (CMX 3600 · Wszystkie Jednostki)</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {items.map((prodItem) => {
                  const itemAudio = ttsAudio.audioByKey[prodItem.id];
                  const hasItemWav = Boolean(itemAudio?.audioDataUrl);
                  const isGenerating = Boolean(itemAudio?.isGenerating);
                  const itemProgressObj = ttsAudio.progressByKey[prodItem.id];
                  const isPlaying = Boolean(itemProgressObj?.isPlaying);
                  const itemProgress = itemProgressObj?.currentTimeSec || 0;

                  return (
                    <div
                      key={prodItem.id}
                      className={`p-4 rounded-xl border transition-colors flex flex-col justify-between gap-3 ${
                        studioAudioTargetKey === prodItem.id
                          ? 'border-amber-500/70 bg-amber-500/5'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60'
                      }`}
                    >
                      {hasItemWav && itemAudio && studioAudioTargetKey !== prodItem.id && (
                        <audio
                          ref={(el) => ttsAudio.registerAudioElement(prodItem.id, el)}
                          src={itemAudio.audioDataUrl}
                          onTimeUpdate={(e) =>
                            ttsAudio.handleTimeUpdate(prodItem.id, e.currentTarget)
                          }
                          onPlay={(e) =>
                            ttsAudio.handleTimeUpdate(prodItem.id, e.currentTarget)
                          }
                          onPause={(e) =>
                            ttsAudio.handleTimeUpdate(prodItem.id, e.currentTarget)
                          }
                          onEnded={(e) =>
                            ttsAudio.handleTimeUpdate(prodItem.id, e.currentTarget)
                          }
                          className="hidden"
                        />
                      )}

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                          <span className="font-bold text-amber-600 dark:text-amber-400">
                            {prodItem.code} · {prodItem.channel}
                          </span>
                          <span
                            className={
                              hasItemWav
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-slate-400'
                            }
                          >
                            {hasItemWav && itemAudio
                              ? `WAV GOTOWY · ${itemAudio.durationSec.toFixed(1)}s (${itemAudio.voiceName})`
                              : 'BRAK WAV'}
                          </span>
                        </div>

                        <h3 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                          {prodItem.title}
                        </h3>

                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                          {prodItem.hookText}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isGenerating}
                            onClick={() => handleSynthesizeStudioTargetWav(prodItem.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <RefreshCw
                              className={`w-3 h-3 ${isGenerating ? 'animate-spin' : ''}`}
                            />
                            <span>
                              {isGenerating
                                ? 'Synteza...'
                                : hasItemWav
                                ? 'Regeneruj'
                                : 'Generuj WAV'}
                            </span>
                          </button>

                          {hasItemWav && itemAudio && (
                            <button
                              type="button"
                              onClick={() => ttsAudio.togglePlayItemAudio(prodItem.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-slate-950 bg-emerald-500 hover:bg-emerald-400 rounded-lg transition-colors cursor-pointer"
                            >
                              {isPlaying ? (
                                <>
                                  <Pause className="w-3 h-3" />
                                  <span>
                                    {itemProgress.toFixed(1)}s / {itemAudio.durationSec.toFixed(1)}s
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-3 h-3" />
                                  <span>Odtwórz</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleExportProductionItemEdl(prodItem)}
                            title="Eksportuj plik montażowy CMX 3600 .EDL (DaVinci Resolve / Premiere Pro)"
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded-md transition-colors cursor-pointer"
                          >
                            <Download className="w-3 h-3" />
                            <span>.EDL</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleLoadProductionItemIntoStudio(prodItem)}
                            className="px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-amber-500 transition-colors cursor-pointer"
                          >
                            Wczytaj do Studio
                          </button>

                          {hasItemWav && itemAudio && (
                            <a
                              href={itemAudio.audioDataUrl}
                              download={`${prodItem.code}_${itemAudio.voiceName}_24kHz.wav`}
                              title="Pobierz plik WAV"
                              className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-amber-500 transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Full-Width 12 Columns: CEX11 Dark/Cyberpunk Text-to-Video Prompt Generator */}
            <div className="lg:col-span-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                      Protokół Wizualny CEX11
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Synteza Text-to-Video na żywo z Tytułu i Sekcji Body</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Format {cex11Generated.aspectRatio} · {cex11Generated.scenes.length} ujęcia
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white font-display">
                    Generator Promptów Wideo Dark / Cyberpunk (CEX11)
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const batchText = [
                        `MASTER PROMPT:\n${cex11Generated.masterPrompt}`,
                        ...cex11Generated.scenes.map(
                          (s) =>
                            `SCENA ${s.sceneNumber} (${s.timecodeStart} - ${s.timecodeEnd}):\nŹródło: ${s.sourceSegment}\nPrompt: ${s.promptText}${
                              cex11IncludeNegative ? `\nNegative: ${s.negativePrompt}` : ''
                            }`
                        ),
                      ].join('\n\n---\n\n');
                      handleCopyText('cex11-batch-all', batchText);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copiedId === 'cex11-batch-all' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>Kopiuj wszystkie prompty</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportCex11Json}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Eksportuj JSON (Text-to-Video)</span>
                  </button>
                </div>
              </div>

              {/* CEX11 Optical & Aesthetic Parameter Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Model docelowy Text-to-Video
                  </label>
                  <select
                    value={cex11Engine}
                    onChange={(e) => setCex11Engine(e.target.value as VideoEngineTarget)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="Universal (Veo / Sora)">Universal (Veo / Sora)</option>
                    <option value="Runway Gen-3 Alpha">Runway Gen-3 Alpha</option>
                    <option value="Kling 1.6 Pro">Kling 1.6 Pro</option>
                    <option value="Luma Dream Machine">Luma Dream Machine</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Matryca oświetlenia (CEX11 LUT)
                  </label>
                  <select
                    value={cex11Lighting}
                    onChange={(e) => setCex11Lighting(e.target.value as Cex11LightingPreset)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="Obsidian Neon & Amber Rim">Obsidian Neon & Amber Rim</option>
                    <option value="Bio-Digital Emerald & Wet Asphalt">
                      Bio-Digital Emerald & Wet Asphalt
                    </option>
                    <option value="High-Contrast Monochrome Cyber-Noir">
                      High-Contrast Monochrome Cyber-Noir
                    </option>
                    <option value="Crimson Telemetry & Volumetric Fog">
                      Crimson Telemetry & Volumetric Fog
                    </option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Optyka i prowadzenie kamery
                  </label>
                  <select
                    value={cex11CameraRig}
                    onChange={(e) => setCex11CameraRig(e.target.value as Cex11CameraRig)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="Anamorphic 35mm Low-Angle Push-In">
                      Anamorphic 35mm Low-Angle Push-In
                    </option>
                    <option value="FPV Micro-Drone Precision Orbit">
                      FPV Micro-Drone Precision Orbit
                    </option>
                    <option value="Macro Probe Lens Rack Focus">
                      Macro Probe Lens Rack Focus
                    </option>
                    <option value="Steadicam Tracking Shot 50mm T1.4">
                      Steadicam Tracking Shot 50mm T1.4
                    </option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-medium text-slate-700 dark:text-slate-300">
                      Dynamika ruchu (Motion Scale)
                    </label>
                    <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                      {cex11MotionIntensity} / 10
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={cex11MotionIntensity}
                    onChange={(e) => setCex11MotionIntensity(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer mt-1"
                  />
                  <div className="flex items-center justify-between pt-0.5">
                    <label className="inline-flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cex11IncludeNegative}
                        onChange={(e) => setCex11IncludeNegative(e.target.checked)}
                        className="accent-amber-500 rounded"
                      />
                      <span>Dołącz Negative Prompt</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Master Sequence Prompt Box */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Główny Prompt Sekwencji (Master Visual Prompt — synteza Tytułu i Body)
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyText('cex11-master', cex11Generated.masterPrompt)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    {copiedId === 'cex11-master' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>Kopiuj Master Prompt</span>
                  </button>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200 select-all">
                  {cex11Generated.masterPrompt}
                </div>
              </div>

              {/* Scene-by-Scene Breakdown List (Single-elevation with hairline dividers) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Rozbicie na ujęcia produkcyjne ({cex11Generated.scenes.length} scen wyodrębnionych z Tytułu i Body)
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Każdy nowy wiersz w polu Body tworzy osobną scenę wideo
                  </span>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
                  {cex11Generated.scenes.map((scene) => (
                    <div key={scene.id} className="py-4 space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        {/* Unboxed metadata with typographic separators (Zero-Pill discipline) */}
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400">
                            Scena {String(scene.sceneNumber).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true" className="text-slate-400">
                            ·
                          </span>
                          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {scene.timecodeStart} – {scene.timecodeEnd} ({scene.durationSec}s)
                          </span>
                          <span aria-hidden="true" className="text-slate-400">
                            ·
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {scene.cameraDirective}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(
                              scene.id,
                              cex11IncludeNegative
                                ? `${scene.promptText}\n\nNegative Prompt: ${scene.negativePrompt}`
                                : scene.promptText
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
                        >
                          {copiedId === scene.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>Kopiuj prompt sceny</span>
                        </button>
                      </div>

                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          Segment źródłowy:{' '}
                        </span>
                        <span>{scene.sourceSegment}</span>
                      </div>

                      <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-lg font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                        {scene.promptText}
                        {cex11IncludeNegative && (
                          <div className="mt-2 pt-2 border-t border-slate-200/80 dark:border-slate-800/80 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-semibold text-slate-600 dark:text-slate-300">
                              Negative Prompt:{' '}
                            </span>
                            {scene.negativePrompt}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            </div>
          </div>
        )}

        {/* SECTION 3: HARMONOGRAM PUBLIKACJI */}
        {activeSection === 'schedule' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                    Okna Dystrybucji Wielokanałowej (Listopad 2026)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Synchronizacja godzin szczytowej aktywności dla poszczególnych platform społecznościowych.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2.5">
                    {!failedImages['lead-avatar'] ? (
                      <img
                        src="/src/assets/images/avatar_strategy_lead_1795126973798.jpg"
                        alt="Shadow Strategist — CEX11 Command"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, 'lead-avatar': true }))
                        }
                        className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-500 flex items-center justify-center text-xs font-bold font-mono">
                        SK
                      </div>
                    )}
                    <div className="text-xs">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        Shadow Strategist (CEX11)
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        Autonomiczny Nadzór Rzutu · Iron Gate
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                          {item.scheduledDate}
                        </span>
                        <span>{item.channel}</span>
                      </div>

                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                        {item.title}
                      </h3>

                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{item.code}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{item.stage}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">{item.durationSec} sek</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Odpowiedzialny: {item.owner}
                      </span>
                      {item.stage !== 'Opublikowane' ? (
                        <button
                          type="button"
                          onClick={() => handleStageChange(item.id, 'Opublikowane')}
                          className="px-2.5 py-1 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Opublikuj teraz
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Opublikowano</span>
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SECTION 4: ANALITYKA KANAŁÓW & SYMULATOR ROI */}
        {activeSection === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 7 Columns: Channel Performance Breakdown Table */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="p-5 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                  Wydajność Kanałów Dystrybucji (Ostatnie 30 dni)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Porównanie retencji, kosztu pozyskania leada (CPL) oraz przychodu przypisanego do platformy.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-950/50">
                      <th className="py-3 px-4">Kanał</th>
                      <th className="py-3 px-4 text-right">Retencja 3s</th>
                      <th className="py-3 px-4 text-right">Wyświetlenia</th>
                      <th className="py-3 px-4 text-right">Leady</th>
                      <th className="py-3 px-4 text-right">CPL</th>
                      <th className="py-3 px-4 text-right">Przychód</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                    {CHANNEL_PERFORMANCE.map((row) => (
                      <tr
                        key={row.channel}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {row.channel}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                            <span>{row.activeCampaigns} kampanii</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                row.status === 'Nominal'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }
                            >
                              {row.statusLabel}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {row.avgRetention3s.toFixed(1)}%
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {row.monthlyViews.toLocaleString('pl-PL')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {row.qualifiedLeads.toLocaleString('pl-PL')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {row.costPerLeadPLN.toFixed(2)} PLN
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {row.revenuePLN.toLocaleString('pl-PL')} PLN
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right 5 Columns: Interactive Production Volume & ROI Calculator */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                  Kalkulator Skalowania Produkcji
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Symulacja miesięcznego przepływu ruchu i konwersji przy zmianie częstotliwości publikacji.
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label className="font-medium text-slate-700 dark:text-slate-300">
                      Liczba publikacji tygodniowo
                    </label>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {simVideosPerWeek} wideo / tydz.
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={30}
                    value={simVideosPerWeek}
                    onChange={(e) => setSimVideosPerWeek(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label className="font-medium text-slate-700 dark:text-slate-300">
                      Średni zasięg pojedynczego materiału
                    </label>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {simAvgViews.toLocaleString('pl-PL')} wyśw.
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10000}
                    max={250000}
                    step={5000}
                    value={simAvgViews}
                    onChange={(e) => setSimAvgViews(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label className="font-medium text-slate-700 dark:text-slate-300">
                      CTR do strony docelowej / lejka (%)
                    </label>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {simCtrPercent.toFixed(1)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={6.0}
                    step={0.1}
                    value={simCtrPercent}
                    onChange={(e) => setSimCtrPercent(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label className="font-medium text-slate-700 dark:text-slate-300">
                      Wartość koszyka / pakietu (PLN)
                    </label>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {simOfferValuePLN} PLN
                    </span>
                  </div>
                  <input
                    type="range"
                    min={150}
                    max={2500}
                    step={50}
                    value={simOfferValuePLN}
                    onChange={(e) => setSimOfferValuePLN(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Computed Monthly Projection Output */}
              {(() => {
                const monthlyVideos = simVideosPerWeek * 4;
                const monthlyViews = monthlyVideos * simAvgViews;
                const monthlyClicks = Math.round(monthlyViews * (simCtrPercent / 100));
                const monthlySales = Math.round(monthlyClicks * 0.035); // 3.5% landing conversion
                const monthlyRev = monthlySales * simOfferValuePLN;

                return (
                  <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        Miesięczny wolumen produkcji
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {monthlyVideos} materiałów
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        Łączny zasięg miesięczny
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {monthlyViews.toLocaleString('pl-PL')} wyśw.
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        Kwalifikowany ruch na stronie
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {monthlyClicks.toLocaleString('pl-PL')} wizyt
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-baseline justify-between">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Prognozowany przychód miesięczny (3.5% konwersji)
                      </span>
                      <span className="text-lg font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                        {monthlyRev.toLocaleString('pl-PL')} PLN
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Full-Width 12 Columns: D3.js Reach & Conversion Scaling Projection Chart */}
            <div className="lg:col-span-12">
              <D3ReachProjectionChart
                videosPerWeek={simVideosPerWeek}
                avgViewsPerVideo={simAvgViews}
                ctrPercent={simCtrPercent}
                offerValuePLN={simOfferValuePLN}
                isDark={isDark}
              />
            </div>
          </div>
        )}
      </main>

      {/* Clean Quiet Footer (No fake telemetry tickers) */}
      <footer className="mt-12 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div>
            Shadow King Protocol — System Produkcji i Dystrybucji Kampanii Społecznościowych
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setItems(INITIAL_PRODUCTION_ITEMS);
                fetch('/api/pipeline/reset-cex11', { method: 'POST' })
                  .then((res) => res.json())
                  .then((data) => {
                    if (Array.isArray(data?.pipelineItems)) {
                      setItems(data.pipelineItems);
                    }
                  })
                  .catch(() => {});
                triggerToast('Zresetowano bazę serwera do kanonicznych jednostek CEX11');
              }}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Przywróć kanon CEX11 (Serwer)
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={handleExportCSV}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Pobierz raport CSV
            </button>
          </div>
        </div>
      </footer>

      {/* New Campaign Modal (user-triggered only) */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white font-display">
                Dodaj Jednostkę Produkcyjną
              </h2>
              <button
                type="button"
                onClick={() => setIsNewModalOpen(false)}
                aria-label="Zamknij okno"
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Tytuł materiału wideo
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="np. Jak skrócić czas montażu rolek o 60% dzięki szablonom"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Kanał docelowy
                  </label>
                  <select
                    value={newChannel}
                    onChange={(e) => setNewChannel(e.target.value as Channel)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white"
                  >
                    {CHANNELS.map((ch) => (
                      <option key={ch} value={ch}>
                        {ch}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Etap początkowy
                  </label>
                  <select
                    value={newStage}
                    onChange={(e) => setNewStage(e.target.value as ProductionStage)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Czas (sek)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={300}
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Termin publikacji
                  </label>
                  <input
                    type="text"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Odpowiedzialny
                  </label>
                  <input
                    type="text"
                    value={newOwner}
                    onChange={(e) => setNewOwner(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Treść otwarcia (Hook 0–3s)
                </label>
                <textarea
                  rows={2}
                  value={newHook}
                  onChange={(e) => setNewHook(e.target.value)}
                  placeholder="Pierwsze zdanie zatrzymujące uwagę..."
                  className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Wezwanie do działania (CTA)
                </label>
                <input
                  type="text"
                  value={newCta}
                  onChange={(e) => setNewCta(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer"
                >
                  Zapisz w kolejce
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subtle Feedback Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium rounded-lg shadow-lg border border-slate-700 dark:border-slate-300">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
