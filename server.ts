import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { INITIAL_PRODUCTION_ITEMS, ProductionItem } from './src/data/campaigns';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-4-hydrogen';
const MEMORY_FILE_PATH = path.join(__dirname, 'shadow_king_memory.json');
const SQLITE_DB_PATH = path.join(__dirname, 'shadow_king_engine.sqlite');
const TTS_VAULT_PATH = path.join(__dirname, 'shadow_king_tts_vault.json');

function getGenAIClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error(
      'Brak klucza GEMINI_API_KEY w środowisku serwera. Skonfiguruj klucz w panelu Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// ============================================================================
// SERVER-SIDE PERSISTENCE ENGINE: SQLite (node:sqlite) + shadow_king_memory.json
// ============================================================================

export interface MemoryHistoryEntry {
  timestamp: string;
  command: string;
  batch_title?: string;
  units_count?: number;
  output_summary: string;
}

export interface ScannedPrecrimeErpTarget {
  id: string;
  scannedAt: string;
  company: string;
  industry: string;
  jobTitle: string;
  rawJobAdText: string;
  decisionMaker: string;
  decisionMakerRole: string;
  email: string;
  detectedLegacyErp: string;
  boilingFrogScore: number;
  urgencyWindow: string;
  weeklyHoursLost: number;
  annualApLeakPln: number;
  cfoNetSavingsPln: number;
  painSignals: string[];
  architecturalDiagnosis: string;
  preCrimeColdEmailSubject: string;
  preCrimeColdEmailBody: string;
  videoHook916: string;
  videoBody916: string;
  videoCta916: string;
}

export interface StudioWorkbenchDraft {
  draftKey: string;
  title: string;
  hook: string;
  body: string;
  cta: string;
  channel?: string;
  durationSec?: number;
  updatedAt: string;
}

export interface ShadowKingMemoryState {
  last_state: Record<string, unknown> | null;
  disk_context: string;
  history: MemoryHistoryEntry[];
  pipeline_items: ProductionItem[];
  scanned_erp_targets: ScannedPrecrimeErpTarget[];
  drafts: Record<string, StudioWorkbenchDraft>;
  updated_at: string;
}

const DEFAULT_SCANNED_ERP_TARGETS: ScannedPrecrimeErpTarget[] = [
  {
    id: 'erp-scan-01',
    scannedAt: '2026-11-20T04:10:00.000Z',
    company: 'Pol-Met-Stal Sp. z o.o.',
    industry: 'Przemysł ciężki & Obróbka CNC',
    jobTitle: 'Administrator Comarch ERP XL / Specjalista T-SQL (Naprawa Raportów Produkcyjnych)',
    rawJobAdText:
      'Poszukujemy specjalisty ERP do utrzymania bazy MSSQL 2014 dla Comarch ERP XL. Zakres: ręczne odblokowywanie sesji magazynowych, pisanie triggerów naprawczych dla dokumentów WZ/PZ, sklejanie raportów marżowości w Excelu dla Zarządu oraz przygotowanie konektora CSV pod KSeF.',
    decisionMaker: 'Tomasz Kaczmarek',
    decisionMakerRole: 'CFO / Członek Zarządu ds. Finansowych',
    email: 't.kaczmarek@polmetstal.pl',
    detectedLegacyErp: 'Comarch ERP XL + MSSQL 2014 (Legacy Triggers)',
    boilingFrogScore: 94,
    urgencyWindow: '3–6 miesięcy do krytycznego zatoru KSeF i paraliżu WMS',
    weeklyHoursLost: 42,
    annualApLeakPln: 360360,
    cfoNetSavingsPln: 263980,
    painSignals: [
      'Ręczne odblokowywanie sesji MSSQL na żywej bazie produkcyjnej',
      'Triggery naprawcze łatające niespójność dokumentów WZ/PZ',
      'Konektor CSV w Excelu zamiast natywnej szyny API pod KSeF',
    ],
    architecturalDiagnosis:
      'Klasyczny Syndrom Gotującej się Żaby: firma rekrutuje „strażaka T-SQL” do reanimacji zakleszczonych tabel Comarch XL zamiast odciąć ręczne procesy AP/WMS. Koszt opóźnień zamknięcia miesiąca i błędów indeksowania przekracza 360 tys. PLN rocznie.',
    preCrimeColdEmailSubject:
      '360 360 PLN wycieku w Pol-Met-Stal — ogłoszenie na strażaka Comarch XL / MSSQL',
    preCrimeColdEmailBody:
      'Panie Tomaszu, widziałem Państwa wakat na Administratora Comarch XL do ręcznego odblokowywania sesji MSSQL i klejenia raportów KSeF w CSV. To nie jest problem kadrowy — to krwawienie architektury, które kosztuje Wasz dział finansowy ok. 42h tygodniowo (360 360 PLN/rok). Zamiast szukać kolejnego strażaka na 6 miesięcy przed paraliżem KSeF, wdrożymy bezinwazyjny most automatyzacji AP/WMS w 21 dni z gwarancją +263 980 PLN oszczędności netto w pierwszym roku.',
    videoHook916:
      'Rekrutujesz specjalistę T-SQL do ręcznego odblokowywania tabel w Comarch XL? Właśnie ogłosiłeś rynkowi, że Twój magazyn i księgowość tracą 360 tysięcy złotych rocznie.',
    videoBody916:
      'Kiedy w ogłoszeniu o pracę pojawia się „naprawa triggerów WZ/PZ” oraz „eksporty CSV do KSeF”, diagnoza jest jednoznaczna: system ERP przestał wspierać biznes i stał się wąskim gardłem. Zamiast zatrudniać kolejnego strażaka do łatania bazy MSSQL, odetnij ręczne wprowadzanie dokumentów.',
    videoCta916:
      'Wrzuć treść ogłoszenia do skanera Pre-Crime ERP i policz dokładny koszt długu technologicznego.',
  },
];

// Optional Node 22 native SQLite mirror
let sqliteDb: any = null;
let sqliteActive = false;

async function initSqliteEngine() {
  try {
    // Dynamically import node:sqlite if available in Node 22 runtime
    const sqliteMod: any = await import('node:sqlite');
    if (sqliteMod && sqliteMod.DatabaseSync) {
      sqliteDb = new sqliteMod.DatabaseSync(SQLITE_DB_PATH);
      sqliteDb.exec(`
        CREATE TABLE IF NOT EXISTS kv_store (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
      sqliteActive = true;
      console.log('[Shadow King Backend] Native SQLite Engine active:', SQLITE_DB_PATH);
    }
  } catch {
    sqliteActive = false;
  }
}

function isLegacyCorporateMock(items: ProductionItem[]): boolean {
  if (!Array.isArray(items) || items.length === 0) return true;
  return items.some(
    (i) =>
      i.owner === 'Marta Kowalska' ||
      i.owner === 'Kamil Nowak' ||
      i.id === 'cex11-101' ||
      Boolean(i.thumbnailUrl && i.thumbnailUrl.includes('campaign_')) ||
      i.title.includes('Test mikrofonu bezprzewodowego')
  );
}

function loadMemoryStateSync(): ShadowKingMemoryState {
  // 1. Try reading from SQLite kv_store first if active
  if (sqliteActive && sqliteDb) {
    try {
      const stmt = sqliteDb.prepare('SELECT value FROM kv_store WHERE key = ?');
      const row = stmt.get('shadow_king_memory_v4') as { value?: string } | undefined;
      if (row && row.value) {
        const parsed = JSON.parse(row.value) as ShadowKingMemoryState;
        if (!isLegacyCorporateMock(parsed.pipeline_items)) {
          parsed.drafts = parsed.drafts && typeof parsed.drafts === 'object' ? parsed.drafts : {};
          return parsed;
        }
      }
    } catch {
      // Fallback to JSON file
    }
  }

  // 2. Try reading from shadow_king_memory.json on disk
  try {
    if (fs.existsSync(MEMORY_FILE_PATH)) {
      const raw = fs.readFileSync(MEMORY_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<ShadowKingMemoryState>;
      const validItems =
        Array.isArray(parsed.pipeline_items) && !isLegacyCorporateMock(parsed.pipeline_items)
          ? parsed.pipeline_items
          : INITIAL_PRODUCTION_ITEMS;

      const state: ShadowKingMemoryState = {
        last_state: parsed.last_state || null,
        disk_context:
          typeof parsed.disk_context === 'string'
            ? parsed.disk_context
            : 'DOKTRYNA SHADOW KING // CEX11: 4 Filary (Aesthetic Temple 35%, Gnosis of Power 35%, Shadow Integration 20%, Manifested Reality 10%). Pre-Crime ERP Vacancy Radar: Wykrywanie długu Comarch XL / SAP ECC / Symfonia 18 miesięcy przed RFP.',
        history: Array.isArray(parsed.history) ? parsed.history : [],
        pipeline_items: validItems,
        scanned_erp_targets:
          Array.isArray(parsed.scanned_erp_targets) && parsed.scanned_erp_targets.length > 0
            ? parsed.scanned_erp_targets
            : DEFAULT_SCANNED_ERP_TARGETS,
        drafts: parsed.drafts && typeof parsed.drafts === 'object' ? parsed.drafts : {},
        updated_at: parsed.updated_at || new Date().toISOString(),
      };
      saveMemoryStateSync(state);
      return state;
    }
  } catch {
    // ignore and initialize clean state
  }

  const initialState: ShadowKingMemoryState = {
    last_state: {
      engine: 'SHADOW_KING_CEX11_OMEGA_MONOLITH',
      doctrine: 'Aesthetic Temple 35% | Gnosis of Power 35% | Shadow Integration 20% | Manifested Reality 10%',
      status: 'ARMED_AND_SYNCHRONIZED',
    },
    disk_context:
      'DOKTRYNA SHADOW KING // CEX11: 4 Filary (Aesthetic Temple 35%, Gnosis of Power 35%, Shadow Integration 20%, Manifested Reality 10%). Reguła Hooka: Challenge + Intrigue. Reguła Captionu: Statement + Deepening + Question to the Self. Pre-Crime ERP Vacancy Radar: Wykrywanie długu technologicznego Comarch XL, SAP ECC, Impuls EVO, Symfonia na podstawie ogłoszeń rekrutacyjnych IT/Finanse.',
    history: [
      {
        timestamp: new Date().toISOString(),
        command: 'SYSTEM_BOOT // CEX11_PURGE_CORPORATE_MOCKS',
        batch_title: 'Inicjalizacja Serwerowej Bazy CEX11 & Pre-Crime ERP Radar',
        units_count: INITIAL_PRODUCTION_ITEMS.length,
        output_summary:
          'Wyczyszczono korporacyjne makiety i zainicjalizowano serwerową bazę stanu (SQLite + shadow_king_memory.json).',
      },
    ],
    pipeline_items: INITIAL_PRODUCTION_ITEMS,
    scanned_erp_targets: DEFAULT_SCANNED_ERP_TARGETS,
    drafts: {},
    updated_at: new Date().toISOString(),
  };

  saveMemoryStateSync(initialState);
  return initialState;
}

function saveMemoryStateSync(state: ShadowKingMemoryState): void {
  state.updated_at = new Date().toISOString();
  state.history = (state.history || []).slice(-30);
  const serialized = JSON.stringify(state, null, 2);

  // 1. Write to shadow_king_memory.json on disk
  try {
    fs.writeFileSync(MEMORY_FILE_PATH, serialized, 'utf-8');
  } catch (err) {
    console.warn('[shadow_king_memory.json Write Warning]', err);
  }

  // 2. Mirror to SQLite kv_store if active
  if (sqliteActive && sqliteDb) {
    try {
      const stmt = sqliteDb.prepare(
        'INSERT OR REPLACE INTO kv_store (key, value, updated_at) VALUES (?, ?, ?)'
      );
      stmt.run('shadow_king_memory_v4', serialized, state.updated_at);
    } catch (err) {
      console.warn('[SQLite Write Warning]', err);
    }
  }
}

// Reusable responseSchema for SwarmProductionUnit array
const SWARM_UNIT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.INTEGER },
    code: { type: Type.STRING },
    pillar: {
      type: Type.STRING,
      description:
        'Dokładnie jeden z 4 filarów: Aesthetic Temple (35%), Gnosis of Power (35%), Shadow Integration (20%), Manifested Reality (10%)',
    },
    format: {
      type: Type.STRING,
      description: 'Format produkcyjny np. Short/Reel 9:16 (45s) lub Story Sequence 9:16',
    },
    hook: {
      type: Type.STRING,
      description: 'Otwarcie 0-3s według reguły Challenge + Intrigue. Zero ogólników.',
    },
    voiceover_30_45s: {
      type: Type.STRING,
      description:
        'Czysty tekst pod syntezator TTS na 30-45 sekund. BEZ didaskaliów i bez nawiasów [pauza].',
    },
    shots: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          time: { type: Type.STRING, description: 'Przedział czasu np. 00:00 - 00:03' },
          visual: {
            type: Type.STRING,
            description: 'Kadr 9:16 z zachowaniem bezpiecznych stref UI (Safe Zones)',
          },
          audio: {
            type: Type.STRING,
            description: 'Warstwa audio: dark synth, SFX, uderzenia basu, pauzy oddechowe',
          },
          voiceover: {
            type: Type.STRING,
            description: 'Czysta kwestia lektora w tym ujęciu pod TTS',
          },
        },
        required: ['time', 'visual', 'audio', 'voiceover'],
      },
    },
    visual_9_16_prompt: {
      type: Type.STRING,
      description:
        'Techniczny prompt graficzny/wideo 9:16 (1080x1920) w estetyce mrocznego realizmu / CEX11 cyberpunk',
    },
    visual_16_9_prompt: {
      type: Type.STRING,
      description:
        'Techniczny prompt graficzny/wideo 16:9 (1920x1080) w estetyce mrocznego realizmu / CEX11 cyberpunk',
    },
    caption: {
      type: Type.STRING,
      description:
        'Opis posta złożony z 3 części: Statement + Deepening + Question to the Self',
    },
    title_pl: {
      type: Type.STRING,
      description: 'Tytuł publikacyjny po polsku, MAKSYMALNIE 58 znaków',
    },
    title_en: {
      type: Type.STRING,
      description: 'Tytuł publikacyjny po angielsku, MAKSYMALNIE 58 znaków',
    },
    tags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    critic_note: {
      type: Type.STRING,
      description: 'Notatka co zostało zaostrzone lub wyczyszczone z frazesów AI',
    },
  },
  required: [
    'id',
    'code',
    'pillar',
    'format',
    'hook',
    'voiceover_30_45s',
    'shots',
    'visual_9_16_prompt',
    'visual_16_9_prompt',
    'caption',
    'title_pl',
    'title_en',
    'tags',
  ],
};

async function startServer() {
  await initSqliteEngine();
  // Ensure memory state is initialized on startup
  loadMemoryStateSync();

  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // ==========================================================================
  // 1. BACKEND STATE, PIPELINE CRUD & LONG-TERM MEMORY (shadow_king_memory.json)
  // ==========================================================================

  app.get('/api/state', (_req, res) => {
    const state = loadMemoryStateSync();
    return res.json({
      backendEngine: sqliteActive
        ? 'SQLite (shadow_king_engine.sqlite) + shadow_king_memory.json'
        : 'Disk State Engine (shadow_king_memory.json)',
      sqliteActive,
      memoryFilePath: 'shadow_king_memory.json',
      updatedAt: state.updated_at,
      pipelineItems: state.pipeline_items,
      scannedErpTargets: state.scanned_erp_targets,
      drafts: state.drafts || {},
      diskContext: state.disk_context,
      history: state.history,
      lastState: state.last_state,
    });
  });

  // Upsert one or multiple ProductionItems into server database
  app.post('/api/pipeline', (req, res) => {
    const { item, items } = req.body || {};
    const state = loadMemoryStateSync();

    if (Array.isArray(items)) {
      const incomingIds = new Set(items.map((i: ProductionItem) => i.id));
      state.pipeline_items = [
        ...items,
        ...state.pipeline_items.filter((existing) => !incomingIds.has(existing.id)),
      ];
    } else if (item && typeof item === 'object' && item.id) {
      const existsIdx = state.pipeline_items.findIndex((i) => i.id === item.id);
      if (existsIdx >= 0) {
        state.pipeline_items[existsIdx] = { ...state.pipeline_items[existsIdx], ...item };
      } else {
        state.pipeline_items = [item, ...state.pipeline_items];
      }
    } else {
      return res.status(400).json({ error: 'Brak poprawnego obiektu item lub tablicy items.' });
    }

    state.history.push({
      timestamp: new Date().toISOString(),
      command: 'PIPELINE_UPSERT',
      units_count: state.pipeline_items.length,
      output_summary: `Zaktualizowano kolejkę Pipeline na serwerze (${state.pipeline_items.length} jednostek CEX11).`,
    });

    saveMemoryStateSync(state);
    return res.json({ pipelineItems: state.pipeline_items, updatedAt: state.updated_at });
  });

  // Update stage or properties of a specific ProductionItem
  app.patch('/api/pipeline/:id', (req, res) => {
    const { id } = req.params;
    const updates = req.body || {};
    const state = loadMemoryStateSync();

    state.pipeline_items = state.pipeline_items.map((item) =>
      item.id === id ? { ...item, ...updates } : item
    );

    saveMemoryStateSync(state);
    return res.json({ pipelineItems: state.pipeline_items, updatedAt: state.updated_at });
  });

  // Delete a ProductionItem from server database
  app.delete('/api/pipeline/:id', (req, res) => {
    const { id } = req.params;
    const state = loadMemoryStateSync();
    state.pipeline_items = state.pipeline_items.filter((item) => item.id !== id);
    saveMemoryStateSync(state);
    return res.json({ pipelineItems: state.pipeline_items, updatedAt: state.updated_at });
  });

  // Reset Pipeline to clean CEX11 / Shadow King / Omega units
  app.post('/api/pipeline/reset-cex11', (_req, res) => {
    const state = loadMemoryStateSync();
    state.pipeline_items = INITIAL_PRODUCTION_ITEMS;
    state.history.push({
      timestamp: new Date().toISOString(),
      command: 'PIPELINE_RESET_CEX11',
      units_count: INITIAL_PRODUCTION_ITEMS.length,
      output_summary: 'Przywrócono kanoniczne jednostki CEX11 / Shadow King / Omega na serwerze.',
    });
    saveMemoryStateSync(state);
    return res.json({ pipelineItems: state.pipeline_items, updatedAt: state.updated_at });
  });

  // Update or append hard disk context in shadow_king_memory.json
  app.post('/api/memory/context', (req, res) => {
    const { diskContext, append = false } = req.body || {};
    if (typeof diskContext !== 'string') {
      return res.status(400).json({ error: 'Pole diskContext musi być ciągiem tekstowym.' });
    }
    const state = loadMemoryStateSync();
    state.disk_context = append
      ? `${state.disk_context}\n\n${diskContext}`.slice(0, 32000)
      : diskContext.slice(0, 32000);

    state.history.push({
      timestamp: new Date().toISOString(),
      command: 'DISK_CONTEXT_INJECT',
      output_summary: `Zaktualizowano twardy wsad kontekstowy w shadow_king_memory.json (${state.disk_context.length} znaków).`,
    });
    saveMemoryStateSync(state);
    return res.json({
      diskContext: state.disk_context,
      history: state.history,
      updatedAt: state.updated_at,
    });
  });

  // Hidden 'drafts' persistence in server-side memory (SQLite + shadow_king_memory.json)
  // Auto-saves Studio Workbench script state (title, hook, body, cta) without pushing to active pipeline
  app.get('/api/studio/drafts', (_req, res) => {
    const state = loadMemoryStateSync();
    return res.json({
      drafts: state.drafts || {},
      activeDraft: state.drafts?.['studio_workbench'] || null,
      updatedAt: state.updated_at,
    });
  });

  const handleSaveStudioDraft = (req: express.Request, res: express.Response) => {
    const {
      draftKey = 'studio_workbench',
      title = '',
      hook = '',
      body = '',
      cta = '',
      channel = 'TikTok',
      durationSec = 45,
    } = req.body || {};

    const state = loadMemoryStateSync();
    if (!state.drafts || typeof state.drafts !== 'object') {
      state.drafts = {};
    }

    const updatedAt = new Date().toISOString();
    const draftRecord: StudioWorkbenchDraft = {
      draftKey: String(draftKey || 'studio_workbench'),
      title: String(title ?? ''),
      hook: String(hook ?? ''),
      body: String(body ?? ''),
      cta: String(cta ?? ''),
      channel: String(channel || 'TikTok'),
      durationSec: Number(durationSec) || 45,
      updatedAt,
    };

    state.drafts[draftRecord.draftKey] = draftRecord;
    saveMemoryStateSync(state);

    return res.json({
      saved: true,
      draft: draftRecord,
      drafts: state.drafts,
      updatedAt: state.updated_at,
    });
  };

  app.put('/api/studio/drafts', handleSaveStudioDraft);
  app.post('/api/studio/drafts', handleSaveStudioDraft);

  app.delete('/api/studio/drafts/:draftKey', (req, res) => {
    const { draftKey } = req.params;
    const state = loadMemoryStateSync();
    if (state.drafts && state.drafts[draftKey]) {
      delete state.drafts[draftKey];
      saveMemoryStateSync(state);
    }
    return res.json({ drafts: state.drafts || {}, updatedAt: state.updated_at });
  });

  // ==========================================================================
  // 2. LIVE BACKEND PRE-CRIME ERP VACANCY RADAR SCANNER & CLASSIFIER (Gemini)
  // ==========================================================================

  app.post('/api/omega/radar/scan', async (req, res) => {
    try {
      const {
        company = '',
        industry = 'Przemysł / Produkcja / Logistyka',
        jobTitle = '',
        rawJobAdText = '',
        decisionMaker = 'Dyrektor Finansowy (CFO) / CTO',
        email = '',
      } = req.body || {};

      if (!rawJobAdText || typeof rawJobAdText !== 'string' || rawJobAdText.trim().length < 15) {
        return res.status(400).json({
          error:
            'Wklej treść ogłoszenia rekrutacyjnego IT/ERP lub opis sygnału technologicznego (min. 15 znaków).',
        });
      }

      const ai = getGenAIClient();

      const systemInstruction = [
        'Jesteś silnikiem wywiadowczym PRE-CRIME ERP VACANCY RADAR w architekturze Shadow King / Omega-CEX11.',
        'Analizujesz surowe ogłoszenia o pracę (IT, ERP, Księgowość AP, Magazyn WMS, Controlling) oraz sygnały z firm produkcyjno-handlowych, aby wykryć ukryty kryzys i dług technologiczny 12-18 miesięcy zanim firma ogłosi przetarg (RFP) na nowy system.',
        'Szukasz konkretnych symptomów Syndromu Gotującej się Żaby (Boiling Frog Syndrome):',
        '- Przestarzałe systemy: Comarch ERP XL / Optima, SAP R/3 / ECC 6.0, Impuls EVO, Symfonia, Enova, Teta.',
        '- Dłubanie na żywej bazie: ręczne triggery T-SQL/PL-SQL, odblokowywanie sesji, Crystal Reports, sklejanie raportów w Excelu/VBA, ręczne konektory CSV do KSeF lub WMS.',
        '- Paraliż działu AP (Accounts Payable): ręczne wklepywanie faktur, brak 3-way matchingu, opóźnienia zamknięcia miesiąca.',
        'Zero korporacyjnego bełkotu. Diagnoza ma być chirurgiczna, policzalna finansowo (w PLN) i gotowa do uderzenia bezpośrednio do CFO / Prezesa Zarządu oraz do wygenerowania scenariusza wideo 9:16.',
      ].join('\n');

      const prompt = [
        `Firma docelowa: ${company || '[Wyekstrahuj z ogłoszenia lub nazwij Cel Przemysłowy]'}`,
        `Branża: ${industry}`,
        `Stanowisko z ogłoszenia: ${jobTitle || '[Wyekstrahuj ze źródła]'}`,
        `Osoba decyzyjna: ${decisionMaker}`,
        `Surowa treść ogłoszenia / sygnału rekrutacyjnego:\n${rawJobAdText}`,
      ].join('\n\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              company: { type: Type.STRING },
              industry: { type: Type.STRING },
              jobTitle: { type: Type.STRING },
              decisionMaker: { type: Type.STRING },
              decisionMakerRole: { type: Type.STRING },
              detectedLegacyErp: {
                type: Type.STRING,
                description: 'Wykryty stos Legacy ERP i bazy danych np. Comarch ERP XL + MSSQL 2016',
              },
              boilingFrogScore: {
                type: Type.INTEGER,
                description: 'Indeks paraliżu technologicznego od 1 do 100',
              },
              urgencyWindow: {
                type: Type.STRING,
                description: 'Okno czasowe do krytycznego zatoru np. 4-8 miesięcy do paraliżu KSeF/WMS',
              },
              weeklyHoursLost: {
                type: Type.INTEGER,
                description: 'Szacowana liczba godzin traconych tygodniowo przez zespół AP/IT/WMS',
              },
              annualApLeakPln: {
                type: Type.INTEGER,
                description: 'Roczny koszt wycieku operacyjnego w PLN',
              },
              cfoNetSavingsPln: {
                type: Type.INTEGER,
                description: 'Możliwa oszczędność netto dla CFO w pierwszym roku po automatyzacji w PLN',
              },
              painSignals: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3-5 konkretnych technicznych czerwonych flag wyciągniętych z ogłoszenia',
              },
              architecturalDiagnosis: {
                type: Type.STRING,
                description: 'Bezkompromisowa diagnoza techniczno-finansowa długu ERP (2-3 zdania)',
              },
              preCrimeColdEmailSubject: {
                type: Type.STRING,
                description: 'Krótki, uderzeniowy temat maila do CFO/Prezesa z kwotą wycieku PLN',
              },
              preCrimeColdEmailBody: {
                type: Type.STRING,
                description:
                  'Gotowy Cold Email Pre-Crime (bez korpo-waty) nawiązujący wprost do ich ogłoszenia o pracę i pokazujący policzalny zwrot w PLN',
              },
              videoHook916: {
                type: Type.STRING,
                description: 'Hook 0-3s (Challenge + Intrigue) do materiału wideo 9:16 na bazie tego case study',
              },
              videoBody916: {
                type: Type.STRING,
                description: 'Rdzeń scenariusza 9:16 (30s) punktujący błąd rekrutacji strażaka ERP',
              },
              videoCta916: {
                type: Type.STRING,
                description: 'Domknięcie CTA do materiału 9:16',
              },
            },
            required: [
              'company',
              'industry',
              'jobTitle',
              'decisionMaker',
              'decisionMakerRole',
              'detectedLegacyErp',
              'boilingFrogScore',
              'urgencyWindow',
              'weeklyHoursLost',
              'annualApLeakPln',
              'cfoNetSavingsPln',
              'painSignals',
              'architecturalDiagnosis',
              'preCrimeColdEmailSubject',
              'preCrimeColdEmailBody',
              'videoHook916',
              'videoBody916',
              'videoCta916',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const domainSlug =
        (parsed.company || company || 'target')
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '')
          .slice(0, 14) || 'enterprise';

      const newTarget: ScannedPrecrimeErpTarget = {
        id: `erp-scan-${Date.now()}`,
        scannedAt: new Date().toISOString(),
        company: parsed.company || company || 'Cel Przemysłowy ERP',
        industry: parsed.industry || industry,
        jobTitle: parsed.jobTitle || jobTitle || 'Specjalista ERP / Bazy Danych',
        rawJobAdText: rawJobAdText.trim(),
        decisionMaker: parsed.decisionMaker || decisionMaker,
        decisionMakerRole: parsed.decisionMakerRole || 'CFO / Dyrektor Finansowy',
        email: email || `cfo@${domainSlug}.pl`,
        detectedLegacyErp: parsed.detectedLegacyErp || 'Legacy ERP + Ręczny SQL',
        boilingFrogScore: Math.min(100, Math.max(10, Number(parsed.boilingFrogScore) || 85)),
        urgencyWindow: parsed.urgencyWindow || '6–12 miesięcy do blokady operacyjnej',
        weeklyHoursLost: Number(parsed.weeklyHoursLost) || 38,
        annualApLeakPln: Number(parsed.annualApLeakPln) || 320000,
        cfoNetSavingsPln: Number(parsed.cfoNetSavingsPln) || 235000,
        painSignals: Array.isArray(parsed.painSignals) ? parsed.painSignals : [],
        architecturalDiagnosis: parsed.architecturalDiagnosis || '',
        preCrimeColdEmailSubject: parsed.preCrimeColdEmailSubject || '',
        preCrimeColdEmailBody: parsed.preCrimeColdEmailBody || '',
        videoHook916: parsed.videoHook916 || '',
        videoBody916: parsed.videoBody916 || '',
        videoCta916: parsed.videoCta916 || '',
      };

      const state = loadMemoryStateSync();
      state.scanned_erp_targets = [newTarget, ...state.scanned_erp_targets];
      state.last_state = {
        last_operation: 'PRECRIME_ERP_RADAR_SCAN',
        company: newTarget.company,
        detected_erp: newTarget.detectedLegacyErp,
        boiling_frog_score: newTarget.boilingFrogScore,
        annual_leak_pln: newTarget.annualApLeakPln,
      };
      state.history.push({
        timestamp: new Date().toISOString(),
        command: `PRECRIME_RADAR_SCAN // ${newTarget.company}`,
        output_summary: `Wykryto: ${newTarget.detectedLegacyErp} | Boiling Frog: ${newTarget.boilingFrogScore}/100 | Wyciek: ${newTarget.annualApLeakPln.toLocaleString('pl-PL')} PLN/rok`,
      });
      saveMemoryStateSync(state);

      return res.json({
        target: newTarget,
        scannedErpTargets: state.scanned_erp_targets,
        history: state.history,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Błąd skanera Pre-Crime ERP Vacancy Radar na serwerze';
      console.error('[Pre-Crime ERP Radar Error]', msg);
      return res.status(500).json({ error: msg });
    }
  });

  // Delete a scanned ERP target
  app.delete('/api/omega/radar/:id', (req, res) => {
    const { id } = req.params;
    const state = loadMemoryStateSync();
    state.scanned_erp_targets = state.scanned_erp_targets.filter((t) => t.id !== id);
    saveMemoryStateSync(state);
    return res.json({ scannedErpTargets: state.scanned_erp_targets });
  });

  // ==========================================================================
  // 2B. /api/pre-crime-radar — REAL-TIME GEMINI ERP THREAT CLASSIFIER FOR STUDIO
  // ==========================================================================

  app.get('/api/pre-crime-radar', (_req, res) => {
    const state = loadMemoryStateSync();
    return res.json({
      protocol: 'OMEGA-15_96_34 // PRECRIME-AP',
      scannedErpTargets: state.scanned_erp_targets,
      updatedAt: state.updated_at,
    });
  });

  app.post('/api/pre-crime-radar', async (req, res) => {
    try {
      const {
        text = '',
        rawJobAdText = '',
        company = '',
        industry = 'Przemysł / Produkcja / Logistyka',
        jobTitle = '',
        decisionMaker = 'Dyrektor Finansowy (CFO) / Prezes Zarządu',
        email = '',
        targetChannel = 'LinkedIn Video',
      } = req.body || {};

      const sourceErpText = (text || rawJobAdText || '').trim();
      if (!sourceErpText || sourceErpText.length < 15) {
        return res.status(400).json({
          error:
            'Przekaż tekst ogłoszenia ERP/IT, log systemowy lub opis wąskiego gardła AP (min. 15 znaków).',
        });
      }

      const ai = getGenAIClient();

      const systemInstruction = [
        'Jesteś silnikiem klasyfikacji zagrożeń PRE-CRIME ERP RADAR (Sygnatura OMEGA-15_96_34) zasilającym bezpośrednio Warsztat Studio CEX11.',
        'Twoim zadaniem jest analiza w czasie rzeczywistym surowych tekstów ERP (ogłoszeń rekrutacyjnych IT/Księgowość AP, opisów wdrożeń, logów błędów MSSQL/IDoc/XML) i zwrócenie:',
        '1. Twardej klasyfikacji zagrożeń architektonicznych (poziom zagrożenia CRITICAL/HIGH/ELEVATED/LOW, Boiling Frog Score 0-100, lista sklasyfikowanych wektorów zagrożeń z dowodami technicznymi oraz wyceną rocznego wycieku marży w PLN).',
        '2. Gotowego wsadu produkcyjnego dla modułu Studio Scenariuszy 9:16 (tytuł CEX11, filar doktryny, otwarcie Hook 0-3s wg reguły Challenge + Intrigue, 3-aktowy rdzeń scenariusza z kodami czasowymi oraz domknięcie CTA wg reguły Statement + Deepening + Question to the Self).',
        'Zero korporacyjnych ogólników. Operuj na konkretnych nazwach systemów (SAP S/4HANA IDoc, Comarch ERP XL/Optima, Enova365 XML, Impuls EVO, Symfonia, T-SQL, KSeF FA(2)) i kwotach w PLN.',
      ].join('\n');

      const prompt = [
        `Firma / Podmiot: ${company || '[Wyekstrahuj z tekstu lub oznacz jako Cel Przemysłowy ERP]'}`,
        `Branża: ${industry}`,
        `Stanowisko / Źródło sygnału: ${jobTitle || '[Wyekstrahuj z tekstu]'}`,
        `Decydent docelowy: ${decisionMaker}`,
        `Docelowy kanał dystrybucji Studio: ${targetChannel}`,
        `Surowy tekst ERP do analizy:\n${sourceErpText}`,
      ].join('\n\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              company: { type: Type.STRING },
              industry: { type: Type.STRING },
              jobTitle: { type: Type.STRING },
              decisionMaker: { type: Type.STRING },
              decisionMakerRole: { type: Type.STRING },
              detectedLegacyErp: {
                type: Type.STRING,
                description: 'Wykryty system ERP i warstwa bazy danych np. Comarch ERP XL + MSSQL 2016',
              },
              threatLevel: {
                type: Type.STRING,
                description: 'Klasyfikacja zagrożenia: CRITICAL, HIGH, ELEVATED lub LOW',
              },
              protocolNode: {
                type: Type.STRING,
                description:
                  'Węzeł protokołu: OMEGA-15_96_34 // PRECRIME-AP, CEX11-CORE // IRON-GATE, SHADOW-KING // TRIUNE-BRAIN lub WFP-SENTINEL // ZPULSE-OVERCLOCK',
              },
              boilingFrogScore: {
                type: Type.INTEGER,
                description: 'Indeks paraliżu technologicznego Boiling Frog od 1 do 100',
              },
              urgencyWindow: {
                type: Type.STRING,
                description: 'Czas do krytycznego zatoru np. 3-6 miesięcy do blokady KSeF FA(2) / WMS',
              },
              weeklyHoursLost: {
                type: Type.INTEGER,
                description: 'Szacowane godziny tracone tygodniowo przez zespół AP/IT/WMS',
              },
              annualApLeakPln: {
                type: Type.INTEGER,
                description: 'Skumulowany roczny wyciek finansowy AP/ERP w PLN',
              },
              cfoNetSavingsPln: {
                type: Type.INTEGER,
                description: 'Szacowana oszczędność netto dla CFO w 1. roku po wdrożeniu ShadowInbox Zero-IT w PLN',
              },
              threatVectors: {
                type: Type.ARRAY,
                description: '3-4 sklasyfikowane wektory zagrożeń wykryte w tekście ERP',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    vectorName: {
                      type: Type.STRING,
                      description: 'Nazwa wektora zagrożenia np. Zakleszczenie sesji T-SQL na tabelach WZ/PZ',
                    },
                    category: {
                      type: Type.STRING,
                      description: 'Kategoria np. Baza Danych / Obieg AP / Integracja KSeF / Middleware API',
                    },
                    severity: {
                      type: Type.STRING,
                      description: 'Poziom krytyczności: CRITICAL, HIGH lub MEDIUM',
                    },
                    leakEstimatePln: {
                      type: Type.INTEGER,
                      description: 'Roczny koszt tego konkretnego wektora w PLN',
                    },
                    technicalEvidence: {
                      type: Type.STRING,
                      description: 'Konkretny dowód techniczny wyekstrahowany z analizowanego tekstu',
                    },
                  },
                  required: [
                    'vectorName',
                    'category',
                    'severity',
                    'leakEstimatePln',
                    'technicalEvidence',
                  ],
                },
              },
              painSignals: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Krótkie wypunktowanie czerwonych flag technicznych',
              },
              architecturalDiagnosis: {
                type: Type.STRING,
                description: 'Zwięzła, chirurgiczna diagnoza długu technologicznego i skutków dla marży',
              },
              preCrimeColdEmailSubject: {
                type: Type.STRING,
                description: 'Uderzeniowy temat wiadomości Cold Email Pre-Crime z kwotą wycieku PLN',
              },
              preCrimeColdEmailBody: {
                type: Type.STRING,
                description: 'Treść wiadomości Cold Email Pre-Crime dla CFO / Prezesa Zarządu',
              },
              studioTitle: {
                type: Type.STRING,
                description: 'Tytuł roboczy jednostki wideo 9:16 dla modułu Studio Scenariuszy',
              },
              studioPillar: {
                type: Type.STRING,
                description:
                  'Jeden z 4 filarów: Gnosis of Power (35%), Aesthetic Temple (35%), Shadow Integration (20%), Manifested Reality (10%)',
              },
              studioDurationSec: {
                type: Type.INTEGER,
                description: 'Rekomendowany czas trwania materiału w sekundach (38-55s)',
              },
              studioHook: {
                type: Type.STRING,
                description: 'Sekwencja otwierająca Hook 0:00-0:03 (Challenge + Intrigue)',
              },
              studioBody: {
                type: Type.STRING,
                description:
                  'Rdzeń scenariusza 9:16 podzielony na 3 segmenty czasowe (0:03-0:16, 0:16-0:32, 0:32-0:45) gotowy do lektora 150 słów/min i eksportera .SRT/.EDL',
              },
              studioCta: {
                type: Type.STRING,
                description: 'Wezwanie do działania (Statement + Deepening + Question to the Self)',
              },
            },
            required: [
              'company',
              'industry',
              'jobTitle',
              'decisionMaker',
              'decisionMakerRole',
              'detectedLegacyErp',
              'threatLevel',
              'protocolNode',
              'boilingFrogScore',
              'urgencyWindow',
              'weeklyHoursLost',
              'annualApLeakPln',
              'cfoNetSavingsPln',
              'threatVectors',
              'painSignals',
              'architecturalDiagnosis',
              'preCrimeColdEmailSubject',
              'preCrimeColdEmailBody',
              'studioTitle',
              'studioPillar',
              'studioDurationSec',
              'studioHook',
              'studioBody',
              'studioCta',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const domainSlug =
        (parsed.company || company || 'target')
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '')
          .slice(0, 14) || 'enterprise';

      const normalizedScore = Math.min(
        100,
        Math.max(10, Number(parsed.boilingFrogScore) || 88)
      );
      const rawThreatLevel = String(parsed.threatLevel || '').toUpperCase();
      const threatLevel: 'CRITICAL' | 'HIGH' | 'ELEVATED' | 'LOW' =
        rawThreatLevel === 'CRITICAL' ||
        rawThreatLevel === 'HIGH' ||
        rawThreatLevel === 'ELEVATED' ||
        rawThreatLevel === 'LOW'
          ? (rawThreatLevel as 'CRITICAL' | 'HIGH' | 'ELEVATED' | 'LOW')
          : normalizedScore >= 85
            ? 'CRITICAL'
            : normalizedScore >= 70
              ? 'HIGH'
              : 'ELEVATED';

      const newTarget: ScannedPrecrimeErpTarget = {
        id: `erp-scan-${Date.now()}`,
        scannedAt: new Date().toISOString(),
        company: parsed.company || company || 'Cel Przemysłowy ERP',
        industry: parsed.industry || industry,
        jobTitle: parsed.jobTitle || jobTitle || 'Specjalista ERP / Bazy Danych',
        rawJobAdText: sourceErpText,
        decisionMaker: parsed.decisionMaker || decisionMaker,
        decisionMakerRole: parsed.decisionMakerRole || 'CFO / Członek Zarządu',
        email: email || `cfo@${domainSlug}.pl`,
        detectedLegacyErp: parsed.detectedLegacyErp || 'Legacy ERP + Ręczny SQL',
        boilingFrogScore: normalizedScore,
        urgencyWindow: parsed.urgencyWindow || '3–6 miesięcy do blokady KSeF / WMS',
        weeklyHoursLost: Number(parsed.weeklyHoursLost) || 34,
        annualApLeakPln: Number(parsed.annualApLeakPln) || 245000,
        cfoNetSavingsPln: Number(parsed.cfoNetSavingsPln) || 198000,
        painSignals: Array.isArray(parsed.painSignals) ? parsed.painSignals : [],
        architecturalDiagnosis: parsed.architecturalDiagnosis || '',
        preCrimeColdEmailSubject: parsed.preCrimeColdEmailSubject || '',
        preCrimeColdEmailBody: parsed.preCrimeColdEmailBody || '',
        videoHook916: parsed.studioHook || '',
        videoBody916: parsed.studioBody || '',
        videoCta916: parsed.studioCta || '',
      };

      const state = loadMemoryStateSync();
      state.scanned_erp_targets = [newTarget, ...state.scanned_erp_targets];
      state.last_state = {
        last_operation: 'PRECRIME_RADAR_THREAT_CLASSIFICATION',
        company: newTarget.company,
        threat_level: threatLevel,
        detected_erp: newTarget.detectedLegacyErp,
        boiling_frog_score: newTarget.boilingFrogScore,
        annual_leak_pln: newTarget.annualApLeakPln,
      };
      state.history.push({
        timestamp: new Date().toISOString(),
        command: `PRECRIME_RADAR_CLASSIFY // ${newTarget.company} [${threatLevel}]`,
        output_summary: `Klasyfikacja: ${threatLevel} | ERP: ${newTarget.detectedLegacyErp} | Boiling Frog: ${newTarget.boilingFrogScore}/100 | Wyciek: ${newTarget.annualApLeakPln.toLocaleString('pl-PL')} PLN/rok`,
      });
      saveMemoryStateSync(state);

      return res.json({
        classification: {
          id: newTarget.id,
          scannedAt: newTarget.scannedAt,
          company: newTarget.company,
          industry: newTarget.industry,
          jobTitle: newTarget.jobTitle,
          decisionMaker: newTarget.decisionMaker,
          decisionMakerRole: newTarget.decisionMakerRole,
          email: newTarget.email,
          threatLevel,
          protocolNode: parsed.protocolNode || 'OMEGA-15_96_34 // PRECRIME-AP',
          detectedLegacyErp: newTarget.detectedLegacyErp,
          boilingFrogScore: newTarget.boilingFrogScore,
          urgencyWindow: newTarget.urgencyWindow,
          weeklyHoursLost: newTarget.weeklyHoursLost,
          annualApLeakPln: newTarget.annualApLeakPln,
          cfoNetSavingsPln: newTarget.cfoNetSavingsPln,
          threatVectors: Array.isArray(parsed.threatVectors) ? parsed.threatVectors : [],
          painSignals: newTarget.painSignals,
          architecturalDiagnosis: newTarget.architecturalDiagnosis,
          preCrimeColdEmailSubject: newTarget.preCrimeColdEmailSubject,
          preCrimeColdEmailBody: newTarget.preCrimeColdEmailBody,
        },
        studioPayload: {
          title:
            parsed.studioTitle ||
            `PRE-CRIME [${threatLevel}] // ${newTarget.company}: ${newTarget.annualApLeakPln.toLocaleString('pl-PL')} PLN wycieku w ${newTarget.detectedLegacyErp}`,
          pillar: parsed.studioPillar || 'Gnosis of Power (35%)',
          channel: targetChannel,
          durationSec: Math.min(90, Math.max(25, Number(parsed.studioDurationSec) || 46)),
          hookText: newTarget.videoHook916,
          bodyText: newTarget.videoBody916,
          ctaText: newTarget.videoCta916,
        },
        target: newTarget,
        scannedErpTargets: state.scanned_erp_targets,
        history: state.history,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Błąd klasyfikatora zagrożeń /api/pre-crime-radar na serwerze';
      console.error('[/api/pre-crime-radar Error]', msg);
      return res.status(500).json({ error: msg });
    }
  });

  // ==========================================================================
  // 3. MULTI-AGENT SWARM PIPELINE (Strategist -> Director -> Critic -> Gate)
  // ==========================================================================

  /**
   * AGENT 1: SHADOW STRATEGIST (Planner)
   * Deconstructs user directive into a strict 4-Pillar production plan
   */
  app.post('/api/swarm/strategist', async (req, res) => {
    try {
      const { directive, count = 4, diskContext = '', avoidHooks = [] } = req.body || {};
      if (!directive || typeof directive !== 'string') {
        return res.status(400).json({ error: 'Brak polecenia produkcyjnego (directive).' });
      }

      const memoryState = loadMemoryStateSync();
      const mergedContext = [memoryState.disk_context, diskContext].filter(Boolean).join('\n\n');

      const ai = getGenAIClient();
      const safeCount = Math.min(21, Math.max(1, Number(count) || 4));

      const avoidBlock =
        Array.isArray(avoidHooks) && avoidHooks.length > 0
          ? `NIE POWTARZAJ tych wcześniejszych otwarć (Hooków):\n- ${avoidHooks.slice(-12).join('\n- ')}\n\n`
          : '';

      const systemInstruction = [
        'Jesteś AGENTEM 1: SHADOW STRATEGIST (Planner) w autonomicznym silniku produkcyjnym Shadow King / CEX11.',
        'Twoim zadaniem jest analiza celu użytkownika i rozbicie go na bezkompromisowy plan produkcyjny.',
        'Obowiązuje żelazna doktryna 4 filarów:',
        '1. Aesthetic Temple (35%) — dyscyplina wizualna, forma, architektura siły i obecności.',
        '2. Gnosis of Power (35%) — mechanika wpływu, asymetria informacji, suwerenność decyzyjna.',
        '3. Shadow Integration (20%) — konfrontacja z własnym cieniem, eliminacja iluzji i słabości.',
        '4. Manifested Reality (10%) — twarde dowody, rezultaty, przełożenie doktryny na materię.',
        'Reguła Hooka: Challenge + Intrigue (wyzwanie poznawcze + luka informacyjna).',
        'Reguła Captionu: Statement + Deepening + Question to the Self.',
        'Zero korporacyjnych ogólników, zero pustych frazesów motywacyjnych.',
      ].join('\n');

      const prompt = [
        avoidBlock,
        `Zlecenie produkcyjne: ${directive}`,
        `Wymagana liczba jednostek w planie: ${safeCount}`,
        `Ostatni stan pamięci silnika (shadow_king_memory.json):\n${JSON.stringify(
          memoryState.last_state || {},
          null,
          2
        )}`,
        mergedContext
          ? `Twardy kontekst z pamięci serwera i plików wsadowych:\n${String(mergedContext).slice(0, 18000)}`
          : '[Brak zewnętrznych plików wsadowych — operuj na czystej doktrynie Shadow King / CEX11]',
      ].join('\n\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              batch_title: { type: Type.STRING },
              strategic_doctrine_summary: { type: Type.STRING },
              pillar_distribution: {
                type: Type.OBJECT,
                properties: {
                  aesthetic_temple_pct: { type: Type.INTEGER },
                  gnosis_of_power_pct: { type: Type.INTEGER },
                  shadow_integration_pct: { type: Type.INTEGER },
                  manifested_reality_pct: { type: Type.INTEGER },
                },
                required: [
                  'aesthetic_temple_pct',
                  'gnosis_of_power_pct',
                  'shadow_integration_pct',
                  'manifested_reality_pct',
                ],
              },
              planned_units: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.INTEGER },
                    pillar: { type: Type.STRING },
                    format: { type: Type.STRING },
                    core_angle: { type: Type.STRING },
                    target_hook_direction: { type: Type.STRING },
                  },
                  required: ['id', 'pillar', 'format', 'core_angle', 'target_hook_direction'],
                },
              },
            },
            required: [
              'batch_title',
              'strategic_doctrine_summary',
              'pillar_distribution',
              'planned_units',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Błąd wykonania Agenta 1 (Shadow Strategist)';
      console.error('[Swarm Strategist Error]', msg);
      return res.status(500).json({ error: msg });
    }
  });

  /**
   * AGENT 2: VISUAL & AUDIO DIRECTOR (Builder)
   * Builds full shot-by-shot timelines, pure TTS voiceovers, 9:16 & 16:9 prompts, and PL+EN metadata
   */
  app.post('/api/swarm/director', async (req, res) => {
    try {
      const { directive, plan, diskContext = '' } = req.body || {};
      if (!plan || !Array.isArray(plan.planned_units)) {
        return res.status(400).json({ error: 'Brak planu strategicznego dla Agenta 2.' });
      }

      const memoryState = loadMemoryStateSync();
      const mergedContext = [memoryState.disk_context, diskContext].filter(Boolean).join('\n\n');

      const ai = getGenAIClient();

      const systemInstruction = [
        'Jesteś AGENTEM 2: VISUAL & AUDIO DIRECTOR (Builder) w silniku produkcyjnym Shadow King / CEX11.',
        'Na podstawie planu od Shadow Strategist budujesz kompletny materiał produkcyjny dla każdej jednostki:',
        '1. Hook (0-3s): Challenge + Intrigue — natychmiastowe uderzenie poznawcze.',
        '2. voiceover_30_45s: Czysty tekst pod syntezator TTS (30-45 sekund). ZAKAZ jakichkolwiek didaskaliów w nawiasach [pauza] lub (szepty) w tym polu.',
        '3. shots: Rozbicie ujęcie po ujęciu (minimum 3 ujęcia na jednostkę: 00:00-00:03 Hook, 00:03-00:30 Core, 00:30-00:42 Climax/Self-Inquiry) z polami time, visual (framing 9:16 + bezpieczne strefy UI), audio (muzyka/SFX/pauzy), voiceover (czysta kwestia TTS).',
        '4. visual_9_16_prompt (1080x1920) oraz visual_16_9_prompt (1920x1080) po angielsku w estetyce mrocznego realizmu / CEX11 dark cyberpunk.',
        '5. caption: Statement + Deepening + Question to the Self.',
        '6. Dwujęzyczne tytuły: title_pl (<58 znaków) oraz title_en (<58 znaków) i lista tagów.',
      ].join('\n');

      const prompt = [
        `Pierwotne zlecenie: ${directive}`,
        `Plan od Agenta 1 (Shadow Strategist):\n${JSON.stringify(plan, null, 2)}`,
        mergedContext ? `Kontekst źródłowy z pamięci serwera:\n${String(mergedContext).slice(0, 12000)}` : '',
      ].join('\n\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              batch_title: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: SWARM_UNIT_SCHEMA,
              },
            },
            required: ['batch_title', 'items'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Błąd wykonania Agenta 2 (Visual & Audio Director)';
      console.error('[Swarm Director Error]', msg);
      return res.status(500).json({ error: msg });
    }
  });

  /**
   * AGENT 3: RUTHLESS CRITIC (Anti-Slop Filter)
   * Audits and rewrites weak hooks, purges AI clichés, enforces psychological tension and <58 char titles,
   * and persists the completed iteration into shadow_king_memory.json + SQLite.
   */
  app.post('/api/swarm/critic', async (req, res) => {
    try {
      const { draftBatch, directive } = req.body || {};
      if (!draftBatch || !Array.isArray(draftBatch.items)) {
        return res.status(400).json({ error: 'Brak materiału wejściowego dla Agenta 3 (Critic).' });
      }

      const ai = getGenAIClient();

      const systemInstruction = [
        'Jesteś AGENTEM 3: RUTHLESS CRITIC (Anti-Slop Filter) w silniku Shadow King / CEX11.',
        'Twoim zadaniem jest bezwzględny audyt materiału wygenerowanego przez Directora:',
        '- Wykryj i przepisz wszelkie miękkie frazesy AI, ogólniki ("w dzisiejszym świecie", "kluczem do sukcesu", "odkryj swój potencjał").',
        '- Zaostrz każdy Hook tak, aby realizował zasadę Challenge + Intrigue z maksymalnym napięciem psychologicznym.',
        '- Upewnij się, że pole voiceover_30_45s oraz pola shots[].voiceover zawierają wyłącznie czysty tekst mówiony pod TTS (zero nawiasów i didaskaliów).',
        '- Dopilnuj, aby title_pl oraz title_en miały bezwzględnie poniżej 58 znaków.',
        '- W polu critic_note każdej jednostki zapisz krótko, co dokładnie zaostrzyłeś.',
      ].join('\n');

      const prompt = [
        `Zlecenie bazowe: ${directive || ''}`,
        `Materiał do audytu i zaostrzenia:\n${JSON.stringify(draftBatch, null, 2)}`,
      ].join('\n\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              batch_title: { type: Type.STRING },
              critic_summary: { type: Type.STRING },
              slop_phrases_purged: { type: Type.INTEGER },
              items: {
                type: Type.ARRAY,
                items: SWARM_UNIT_SCHEMA,
              },
            },
            required: ['batch_title', 'critic_summary', 'slop_phrases_purged', 'items'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());

      // Persist iteration into shadow_king_memory.json + SQLite
      const state = loadMemoryStateSync();
      state.last_state = {
        batch_title: parsed.batch_title,
        critic_summary: parsed.critic_summary,
        slop_phrases_purged: parsed.slop_phrases_purged,
        units_count: Array.isArray(parsed.items) ? parsed.items.length : 0,
        timestamp: new Date().toISOString(),
      };
      state.history.push({
        timestamp: new Date().toISOString(),
        command: String(directive || parsed.batch_title || 'SWARM_EXECUTION'),
        batch_title: parsed.batch_title,
        units_count: Array.isArray(parsed.items) ? parsed.items.length : 0,
        output_summary: `${parsed.critic_summary || 'Zakończono audyt Ruthless Critic'} (Usunięto frazesów AI: ${parsed.slop_phrases_purged ?? 0})`,
      });
      saveMemoryStateSync(state);

      return res.json(parsed);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Błąd wykonania Agenta 3 (Ruthless Critic)';
      console.error('[Swarm Critic Error]', msg);
      return res.status(500).json({ error: msg });
    }
  });

  /**
   * AGENT 4: IRON VERIFICATION GATE (Auto-Repair Endpoint)
   * Triggered automatically if deterministic schema/constraint check detects missing or invalid fields
   */
  app.post('/api/swarm/repair', async (req, res) => {
    try {
      const { items, issues } = req.body || {};
      if (!Array.isArray(items)) {
        return res.status(400).json({ error: 'Brak tablicy items do naprawy.' });
      }

      const ai = getGenAIClient();

      const systemInstruction = [
        'Jesteś AGENTEM 4: IRON VERIFICATION GATE (Auto-Repair Loop) w silniku Shadow King / CEX11.',
        'Napraw wszystkie zgłoszone błędy walidacji deterministycznej w przekazanych jednostkach JSON.',
        'Każda jednostka MUSI posiadać kompletne pola: id, code, pillar (jeden z 4 filarów), format, hook, voiceover_30_45s (czysty TTS bez nawiasów), shots (min. 3 ujęcia), visual_9_16_prompt, visual_16_9_prompt, caption, title_pl (<58 znaków), title_en (<58 znaków), tags.',
      ].join('\n');

      const prompt = [
        `Wykryte błędy walidacji do naprawy:\n- ${(issues || []).join('\n- ')}`,
        `Obecne dane JSON:\n${JSON.stringify(items, null, 2)}`,
      ].join('\n\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: SWARM_UNIT_SCHEMA,
              },
            },
            required: ['items'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Błąd pętli naprawczej Iron Verification Gate';
      console.error('[Swarm Repair Error]', msg);
      return res.status(500).json({ error: msg });
    }
  });

  /**
   * REGENERATE WITH EDGE (Single Unit Tactical Overdrive)
   */
  app.post('/api/swarm/edge-regenerate', async (req, res) => {
    try {
      const { unit, mode = 'sharpen_hook' } = req.body || {};
      if (!unit || typeof unit !== 'object') {
        return res.status(400).json({ error: 'Brak jednostki do przeliczenia (unit).' });
      }

      const ai = getGenAIClient();

      const modeDirective =
        mode === 'sharpen_hook'
          ? 'ZAOSTRZ HOOK I CAPTION: Zwiększ prowokację poznawczą (Challenge + Intrigue), usuń wszelką miękkość, skróć pierwsze zdanie do uderzenia poniżej 2.2 sekundy.'
          : mode === 'condense_tts'
          ? 'SKRÓĆ I ZAGĘŚĆ VOICEOVER TTS: Skondensuj tekst lektora o 25% przy zachowaniu 100% gęstości merytorycznej. Krótkie, rytmiczne zdania pod głęboki głos TTS.'
          : mode === 'amplify_cex11_darkness'
          ? 'PODKRĘĆ MROK I CYBER-KLIMAT CEX11: Rozbuduj prompty 9:16 i 16:9 oraz opisy wizualne ujęć o brutalistyczną architekturę obsydianu, anamorficzne flary, deszcz, wolumetryczny dym i kontrast chiaroscuro.'
          : 'PEŁNA REKONSTRUKCJA Z KRAWĘDZIĄ (EDGE): Przepisz całą jednostkę na wyższy poziom ostrości, precyzji i autorytetu.';

      const systemInstruction = [
        'Jesteś modułem taktycznym REGENERATE WITH EDGE w silniku Shadow King / CEX11.',
        modeDirective,
        'Zwróć kompletną, zaktualizowaną jednostkę zgodną ze schematem JSON (tytuły PL/EN <58 znaków, czysty TTS bez didaskaliów).',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Jednostka wejściowa:\n${JSON.stringify(unit, null, 2)}`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: SWARM_UNIT_SCHEMA,
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Błąd podczas operacji Regenerate with Edge';
      console.error('[Swarm Edge Regenerate Error]', msg);
      return res.status(500).json({ error: msg });
    }
  });

  /**
   * SERVER-SIDE GEMINI TTS SERVICE & PERSISTENT WAV VAULT
   */
  interface PersistedTtsRecord {
    unitKey: string;
    batchId: string;
    unitId: number;
    unitCode: string;
    voiceName: string;
    mimeType: string;
    audioBase64: string;
    durationSec: number;
    sampleRate: number;
    targetLufs: number;
    synthesizedAt: string;
    mappedShots: Array<{
      shotIndex: number;
      startSec: number;
      endSec: number;
      time: string;
    }>;
  }

  async function readTtsVault(): Promise<Record<string, PersistedTtsRecord>> {
    try {
      const fsPromises = await import('fs/promises');
      const raw = await fsPromises.readFile(TTS_VAULT_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  async function writeTtsVault(vault: Record<string, PersistedTtsRecord>): Promise<void> {
    try {
      const fsPromises = await import('fs/promises');
      const entries = Object.entries(vault).sort((a, b) =>
        (b[1].synthesizedAt || '').localeCompare(a[1].synthesizedAt || '')
      );
      const trimmed = Object.fromEntries(entries.slice(0, 40));
      await fsPromises.writeFile(TTS_VAULT_PATH, JSON.stringify(trimmed, null, 2), 'utf-8');
    } catch (err) {
      console.warn('[TTS Vault Write Warning]', err);
    }
  }

  function formatShotWindow(startSec: number, endSec: number): string {
    const fmt = (s: number) => {
      const total = Math.max(0, Math.round(s));
      const mm = String(Math.floor(total / 60)).padStart(2, '0');
      const ss = String(total % 60).padStart(2, '0');
      return `${mm}:${ss}`;
    };
    return `${fmt(startSec)} - ${fmt(endSec)}`;
  }

  function computeMappedTimelineShots(
    shots: Array<{ time?: string; visual?: string; audio?: string; voiceover?: string }>,
    totalDurationSec: number
  ): Array<{ shotIndex: number; startSec: number; endSec: number; time: string }> {
    if (!Array.isArray(shots) || shots.length === 0) {
      return [
        {
          shotIndex: 0,
          startSec: 0,
          endSec: totalDurationSec,
          time: formatShotWindow(0, totalDurationSec),
        },
      ];
    }

    const weights = shots.map((s) => {
      const vo = (s.voiceover || '').trim();
      return Math.max(8, vo.length);
    });
    const totalWeight = weights.reduce((acc, w) => acc + w, 0) || 1;

    let cursor = 0;
    return shots.map((_, idx) => {
      const dur = (weights[idx] / totalWeight) * totalDurationSec;
      const startSec = Number(cursor.toFixed(2));
      cursor += dur;
      const endSec =
        idx === shots.length - 1
          ? Number(totalDurationSec.toFixed(2))
          : Number(Math.min(totalDurationSec, cursor).toFixed(2));
      return {
        shotIndex: idx,
        startSec,
        endSec,
        time: formatShotWindow(startSec, endSec),
      };
    });
  }

  app.get('/api/swarm/tts/vault', async (_req, res) => {
    const vault = await readTtsVault();
    return res.json({ records: vault });
  });

  app.post('/api/swarm/tts', async (req, res) => {
    try {
      const {
        text,
        voiceName = 'Charon',
        unitKey = '',
        batchId = 'default-batch',
        unitId = 1,
        unitCode = 'CEX11-01',
        shots = [],
      } = req.body || {};

      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Brak tekstu lektorskiego do syntezy TTS.' });
      }

      const allowedVoices = ['Charon', 'Fenrir', 'Kore', 'Puck', 'Zephyr'];
      const selectedVoice = allowedVoices.includes(voiceName) ? voiceName : 'Charon';
      const cleanText = text.replace(/\[.*?\]|\(.*?\)/g, '').replace(/\s+/g, ' ').trim();

      const ai = getGenAIClient();

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: 'Deep, authoritative, controlled dark cinematic narrator',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        return res.status(500).json({
          error: 'Model gemini-3.8-flash-lite-tts nie zwrócił strumienia audio WAV.',
        });
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      const pcmByteLength = Math.max(0, wavBuffer.length - 44);
      const durationSec = Math.max(
        1,
        Number((pcmByteLength / (24000 * 2)).toFixed(2))
      );

      const mappedShots = computeMappedTimelineShots(shots, durationSec);
      const resolvedUnitKey = unitKey || `${batchId}-${unitId}`;
      const synthesizedAt = new Date().toISOString();

      const record: PersistedTtsRecord = {
        unitKey: resolvedUnitKey,
        batchId,
        unitId: Number(unitId) || 1,
        unitCode: String(unitCode || 'CEX11-01'),
        voiceName: selectedVoice,
        mimeType: 'audio/wav',
        audioBase64: base64Audio,
        durationSec,
        sampleRate: 24000,
        targetLufs: -14.0,
        synthesizedAt,
        mappedShots,
      };

      const vault = await readTtsVault();
      vault[resolvedUnitKey] = record;
      await writeTtsVault(vault);

      return res.json(record);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Błąd syntezy głosu Gemini TTS (WAV)';
      console.error('[Swarm TTS Error]', msg);
      return res.status(500).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*all', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(3000, '0.0.0.0', () => {
    console.log(
      '[Shadow King Protocol] Server, SQLite + shadow_king_memory.json & Pre-Crime ERP Radar listening on 0.0.0.0:3000'
    );
  });
}

startServer();
