export type Channel =
  | 'TikTok'
  | 'Instagram Reels'
  | 'YouTube Shorts'
  | 'LinkedIn Video'
  | 'X / Twitter';

export type ProductionStage =
  | 'Scenariusz'
  | 'Nagranie & Montaż'
  | 'Gotowe do publikacji'
  | 'Opublikowane';

export type DoctrinePillar =
  | 'Aesthetic Temple (35%)'
  | 'Gnosis of Power (35%)'
  | 'Shadow Integration (20%)'
  | 'Manifested Reality (10%)';

export type ProtocolNodeId =
  | 'OMEGA-15_96_34 // PRECRIME-AP'
  | 'CEX11-CORE // IRON-GATE'
  | 'SHADOW-KING // TRIUNE-BRAIN'
  | 'WFP-SENTINEL // ZPULSE-OVERCLOCK';

export interface ProductionItem {
  id: string;
  code: string;
  title: string;
  pillar?: DoctrinePillar;
  protocolSignature?: ProtocolNodeId;
  targetErpVector?: string;
  boilingFrogScore?: number;
  annualApLeakPln?: number;
  cfoNetSavingsPln?: number;
  channel: Channel;
  format: string;
  durationSec: number;
  stage: ProductionStage;
  scheduledDate: string;
  owner: string;
  hookText: string;
  bodyText?: string;
  ctaText: string;
  retention3s: number;
  projectedViews: number;
  conversionRate: number;
  revenuePLN: number;
  thumbnailUrl?: string;
}

export interface HookTemplate {
  id: string;
  protocolNode: ProtocolNodeId;
  pillar: DoctrinePillar;
  category: string;
  name: string;
  pattern: string;
  avgRetention3s: number;
  avgWatchTimeSec: number;
  example: string;
}

/**
 * KANONICZNE JEDNOSTKI OPERACYJNE: CEX11 / SHADOW KING / OMEGA (SYGNATURA 15_96_34)
 * Zero makiet marketingowych. Surowe struktury danych zsynchronizowane z protokołem:
 * - 4 Filary Doktryny: Aesthetic Temple (35%), Gnosis of Power (35%), Shadow Integration (20%), Manifested Reality (10%)
 * - ShadowInbox Pre-Crime ERP Radar (1.18s Zero-IT AP Gateway, Art. 106e VAT FA(2) KSeF)
 * - WFP-SENTINEL & TriuneBrainProcessor (Ouroboros + KaliPurgeSentry + LakshmiExpander)
 */
export const INITIAL_PRODUCTION_ITEMS: ProductionItem[] = [
  {
    id: 'cex11-omega-01',
    code: 'CEX11-15_96_34-01',
    title: 'OMEGA PRE-CRIME // SAP S/4HANA IDoc & Comarch XL: 208 000 PLN wycieku AP przy dekretacji komponentów (32h/tydz.)',
    pillar: 'Gnosis of Power (35%)',
    protocolSignature: 'OMEGA-15_96_34 // PRECRIME-AP',
    targetErpVector: 'SAP S/4HANA IDoc / Comarch ERP XL',
    boilingFrogScore: 96,
    annualApLeakPln: 208000,
    cfoNetSavingsPln: 184120,
    channel: 'LinkedIn Video',
    format: '9:16 RAW · CEX11 Master LUT · 24kHz WAV · -14.0 LUFS',
    durationSec: 46,
    stage: 'Opublikowane',
    scheduledDate: '2026-11-18 18:35',
    owner: 'NODE // OMEGA-15_96_34',
    hookText:
      'Szukasz w ogłoszeniu „Specjalisty SAP S/4HANA IDoc / Comarch XL do ręcznego parowania faktur z dokumentami PZ”? Właśnie ujawniłeś rynkowi wyciek 208 000 PLN rocznie w dziale AP.',
    bodyText:
      '0:03–0:18 [GNOSIS OF POWER]: 32 godziny tygodniowo stracone na ręczną dekretację faktur komponentów, blach i frachtu to nie problem kadrowy — to zator architektoniczny.\n0:18–0:36 [SHADOWINBOX GATEWAY]: Ekstrakcja i dekretacja e-faktury FA(2) KSeF / PDF w 1.18 sekundy w architekturze Zero-IT, 100% zgodności z Art. 106e VAT.\n0:36–0:46 [VERDICT]: +184 120 PLN oszczędności netto dla CFO bez ruszania jądra ERP.',
    ctaText: 'Zastanów się: ile godzin Twój zespół AP spalił w tym tygodniu na ręczne przepisywanie indeksów PZ/WZ?',
    retention3s: 89.4,
    projectedViews: 364000,
    conversionRate: 6.2,
    revenuePLN: 184120,
  },
  {
    id: 'cex11-omega-02',
    code: 'CEX11-15_96_34-02',
    title: 'AESTHETIC TEMPLE // Suwerenność układu nerwowego przed otwarciem pętli wykonawczej (07:00 UTC)',
    pillar: 'Aesthetic Temple (35%)',
    protocolSignature: 'CEX11-CORE // IRON-GATE',
    targetErpVector: 'NEURAL-SOVEREIGNTY // ZERO-DOPAMINE-LEAK',
    boilingFrogScore: 88,
    annualApLeakPln: 0,
    cfoNetSavingsPln: 0,
    channel: 'TikTok',
    format: '9:16 RAW · Anamorphic 35mm · Chiaroscuro · -14.0 LUFS',
    durationSec: 38,
    stage: 'Gotowe do publikacji',
    scheduledDate: '2026-11-19 20:00',
    owner: 'NODE // CEX11-ARCHITECT',
    hookText:
      'Twój system nie przegrywa z brakiem kapitału. Przegrywa z przestymulowanym układem dopaminowym zanim wybije siódma rano.',
    bodyText:
      '0:03–0:15 [AESTHETIC TEMPLE]: Ciało i umysł operatora to pierwsza warstwa infrastruktury. Zimny kontrast, surowe światło boczne i zero reaktywnych bodźców przez pierwsze 180 minut doby.\n0:15–0:30 [DISCIPLINE]: Kiedy tłum reaguje na powiadomienia, architekt operuje na czystym buforze pamięci roboczej.\n0:30–0:38 [QUESTION TO THE SELF]: Kto naprawdę kontroluje Twój pierwszy impuls po przebudzeniu?',
    ctaText: 'Kto naprawdę kontroluje Twój pierwszy impuls po przebudzeniu — Ty czy algorytm cudzej platformy?',
    retention3s: 87.8,
    projectedViews: 445000,
    conversionRate: 5.1,
    revenuePLN: 68400,
  },
  {
    id: 'cex11-omega-03',
    code: 'CEX11-15_96_34-03',
    title: 'WFP-SENTINEL-02 // Anomalia API BaseLinker (Limit 50 000 zapytań) -> Architektura Linker-Free Chrono Ledger',
    pillar: 'Gnosis of Power (35%)',
    protocolSignature: 'WFP-SENTINEL // ZPULSE-OVERCLOCK',
    targetErpVector: 'BaseLinker Cascade API -> Chrono Ledger D2C',
    boilingFrogScore: 91,
    annualApLeakPln: 195000,
    cfoNetSavingsPln: 171120,
    channel: 'YouTube Shorts',
    format: '9:16 RAW · Z-Pulse Telemetry Overlay · -14.0 LUFS',
    durationSec: 48,
    stage: 'Gotowe do publikacji',
    scheduledDate: '2026-11-20 19:30',
    owner: 'NODE // WFP-SENTINEL',
    hookText:
      'Limit 50 000 wywołań API i dopłata 0.05 PLN za każde zapytanie powyżej progu? Przy 10 000 SKU Twój middleware właśnie stał się podatkiem od skalowania.',
    bodyText:
      '0:03–0:18 [Z-PULSE TELEMETRY]: Indeks paniki rynkowej 9/10. Kaskadowe synchro stanów magazynowych w hurtowniach wielokanałowych pożera marżę operacyjną na każdym wywołaniu REST.\n0:18–0:36 [CHRONO LEDGER]: Odcięcie pośrednika przez architekturę Linker-Free i bezpośrednią szynę zdarzeń.\n0:36–0:48 [CLOSER MATRIX]: Zobacz, ile zostaje w bilansie po wyeliminowaniu opłat za zapytania API.',
    ctaText: 'Policzyłeś już koszt zapytań API swojego middleware przy szczycie wolumenu Q4?',
    retention3s: 86.1,
    projectedViews: 312000,
    conversionRate: 5.8,
    revenuePLN: 145120,
  },
  {
    id: 'cex11-omega-04',
    code: 'CEX11-15_96_34-04',
    title: 'SHADOW INTEGRATION // TriuneBrainProcessor & KaliPurgeSentry: Bezlitosna filtracja toksycznego ruchu B2B',
    pillar: 'Shadow Integration (20%)',
    protocolSignature: 'SHADOW-KING // TRIUNE-BRAIN',
    targetErpVector: 'Ouroboros Weights (0.45 / 0.30 / 0.25) + DSU Union-Find',
    boilingFrogScore: 85,
    annualApLeakPln: 169000,
    cfoNetSavingsPln: 145120,
    channel: 'X / Twitter',
    format: '9:16 RAW · Terminal Telemetry · -14.0 LUFS',
    durationSec: 52,
    stage: 'Gotowe do publikacji',
    scheduledDate: '2026-11-21 17:00',
    owner: 'NODE // TRIUNE-BRAIN',
    hookText:
      'Grzeczne lejki sprzedażowe przyciągają grzecznych marzycieli bez budżetu. Zobacz, co dzieje się z konwersją, gdy KaliPurgeSentry odrzuca 70% szumu w pierwszej milisekundzie.',
    bodyText:
      '0:03–0:19 [REPTILIAN LAYER]: Natychmiastowa blokada spamu, konkurencji i pustych zapytań zanim trafią do pamięci operacyjnej.\n0:19–0:37 [LIMBIC & NEOCORTEX]: Pętla Ouroboros dynamicznie koryguje wagi intencji (0.45), roli C-Level (0.30) i budżetu (0.25), a grafowy DSU Sanitizer scala duplikaty domenowe.\n0:37–0:52 [SHADOW INTEGRATION]: Prawdziwa siła systemu to to, czego odmawiasz przetwarzać.',
    ctaText: 'Ile zasobów Twojej organizacji przepala dziś obsługa leadów, które powinny zostać odrzucone na wejściu?',
    retention3s: 84.7,
    projectedViews: 228000,
    conversionRate: 6.9,
    revenuePLN: 119120,
  },
  {
    id: 'cex11-omega-05',
    code: 'CEX11-15_96_34-05',
    title: 'MANIFESTED REALITY // Autonomiczny Kompilator CEX11: FFmpeg Sidechain Ducking + CMX 3600 EDL + 24kHz WAV',
    pillar: 'Manifested Reality (10%)',
    protocolSignature: 'CEX11-CORE // IRON-GATE',
    targetErpVector: 'FFmpeg lanczos 1080x1920 + loudnorm I=-14:TP=-1.5',
    boilingFrogScore: 80,
    annualApLeakPln: 143000,
    cfoNetSavingsPln: 119120,
    channel: 'Instagram Reels',
    format: '9:16 RAW · FFmpeg Sidechain + CMX 3600 EDL',
    durationSec: 44,
    stage: 'Nagranie & Montaż',
    scheduledDate: '2026-11-22 21:00',
    owner: 'NODE // CEX11-COMPILER',
    hookText:
      'Trzy tygodnie na produkcję kampanii wideo to relikt ręcznego montażu. Rój czterech agentów CEX11 zamyka pętlę od wsadu dyskowego do gotowego pliku CMX 3600 EDL w jednym przebiegu.',
    bodyText:
      '0:03–0:16 [4-AGENT SWARM]: Strategist wyznacza wektor, Director buduje matrycę ujęć, Ruthless Critic odrzuca każdą słabą linijkę, a Iron Gate wymusza twardy kontrakt JSON.\n0:16–0:32 [AUDIO & NLE]: Synteza Gemini 24kHz PCM WAV, sidechaincompress pod głos lektora i normalizacja EBU R128 -14.0 LUFS.\n0:32–0:44 [MANIFESTED REALITY]: Czysty kod wykonawczy zamiast pustych slajdów.',
    ctaText: 'Czy Twój potok produkcyjny potrafi wygenerować i zweryfikować 30 jednostek bez udziału człowieka?',
    retention3s: 85.3,
    projectedViews: 284000,
    conversionRate: 5.5,
    revenuePLN: 106120,
  },
  {
    id: 'cex11-omega-06',
    code: 'CEX11-15_96_34-06',
    title: 'OMEGA PRE-CRIME // Enova365 XML & Comarch Optima: 1 495 000 PLN skumulowanego wycieku w 10 celach C-Level',
    pillar: 'Shadow Integration (20%)',
    protocolSignature: 'OMEGA-15_96_34 // PRECRIME-AP',
    targetErpVector: 'Enova365 XML / Comarch Optima XML / DoH MX Verified',
    boilingFrogScore: 94,
    annualApLeakPln: 195000,
    cfoNetSavingsPln: 171120,
    channel: 'LinkedIn Video',
    format: '9:16 RAW · Pre-Crime Radar Matrix · -14.0 LUFS',
    durationSec: 50,
    stage: 'Scenariusz',
    scheduledDate: '2026-11-23 08:00',
    owner: 'NODE // OMEGA-15_96_34',
    hookText:
      'Kiedy zarząd publikuje oficjalne zapytanie RFP na wdrożenie ERP, wyścig jest już rozstrzygnięty. My wchodzimy 18 miesięcy wcześniej — skanując wąskie gardła w ogłoszeniach rekrutacyjnych AP.',
    bodyText:
      '0:03–0:18 [PRE-CRIME RADAR]: 10 zweryfikowanych celów C-Level (DoH MX dns.google + Zero-Role Filter). Skumulowany koszt ręcznej dekretacji w kolejce: 1 495 000 PLN rocznie.\n0:18–0:36 [SURGICAL STRIKE]: Zamiast wielomiesięcznego wdrożenia IT — most XML/IDoc odblokowujący 1 256 200 PLN oszczędności netto dla CFO.\n0:36–0:50 [EXECUTION]: Wykryj dług zanim zorientuje się konkurencja.',
    ctaText: 'Co mówią Twoje własne ogłoszenia rekrutacyjne o ukrytym długu technologicznym Twojej firmy?',
    retention3s: 83.9,
    projectedViews: 198000,
    conversionRate: 7.4,
    revenuePLN: 171120,
  },
];

export const HOOK_TEMPLATES: HookTemplate[] = [
  {
    id: 'hook-cex11-precrime',
    protocolNode: 'OMEGA-15_96_34 // PRECRIME-AP',
    pillar: 'Gnosis of Power (35%)',
    category: 'Gnosis of Power · Pre-Crime ERP Strike (0–3s)',
    name: 'Dekonstrukcja Sygnału Rekrutacyjnego (Boiling Frog)',
    pattern:
      'Szukasz w ogłoszeniu [SYGNAŁ REKRUTACYJNY ERP/SQL]? Właśnie ujawniłeś rynkowi, że Twój dział AP traci [KWOTA PLN] rocznie ([GODZINY]h/tydz.).',
    avgRetention3s: 89.4,
    avgWatchTimeSec: 44.2,
    example:
      'Szukasz w ogłoszeniu specjalisty do ręcznego łatania triggerów MSSQL i klejenia raportów KSeF w Comarch XL? Właśnie ujawniłeś rynkowi, że Twój obieg AP krwawi na 208 000 PLN rocznie.',
  },
  {
    id: 'hook-cex11-temple',
    protocolNode: 'CEX11-CORE // IRON-GATE',
    pillar: 'Aesthetic Temple (35%)',
    category: 'Aesthetic Temple · Suwerenność Operacyjna (0–3s)',
    name: 'Uderzenie w Przestymulowany Układ Dopaminowy',
    pattern:
      'Twój system nie przegrywa z brakiem zasobów. Przegrywa z [UKRYTY WEKTOR ENTOPII] zanim wybije [GODZINA GRANICZNA].',
    avgRetention3s: 87.8,
    avgWatchTimeSec: 39.8,
    example:
      'Twój system nie przegrywa z brakiem kapitału. Przegrywa z przestymulowanym układem dopaminowym zanim wybije siódma rano.',
  },
  {
    id: 'hook-cex11-shadow',
    protocolNode: 'SHADOW-KING // TRIUNE-BRAIN',
    pillar: 'Shadow Integration (20%)',
    category: 'Shadow Integration · Asymetria Decyzyjna (0–3s)',
    name: 'Zimna Filtracja KaliPurgeSentry (Kontrast Władzy)',
    pattern:
      'Większość struktur ukrywa [PARALIŻ DECYZYJNY] za kolejnym komitetem. Zobacz, co zostaje w bilansie, gdy [BEZWZGLĘDNY FILTR / CIĘCIE].',
    avgRetention3s: 85.6,
    avgWatchTimeSec: 45.0,
    example:
      'Większość dyrektorów ukrywa paraliż dekretacji za kolejnym arkuszem Excela. Zobacz, co zostaje w bilansie CFO, gdy ShadowInbox odcina ręczne wprowadzanie faktur w 1.18 sekundy.',
  },
  {
    id: 'hook-cex11-manifest',
    protocolNode: 'WFP-SENTINEL // ZPULSE-OVERCLOCK',
    pillar: 'Manifested Reality (10%)',
    category: 'Manifested Reality · Autonomiczna Egzekucja (0–3s)',
    name: 'Anihilacja Tarcia Middleware (Z-Pulse Overclock)',
    pattern:
      'Tradycyjna architektura pali [KOSZT / CZAS] na [WĄSKIE GARDŁO]. Autonomiczny monolit [WĘZEŁ] zamyka to w [CZAS WYKONANIA] przy zerowym narzucie IT.',
    avgRetention3s: 84.9,
    avgWatchTimeSec: 41.5,
    example:
      'Tradycyjny dział AP pali 32 godziny tygodniowo na ręczne parowanie dokumentów PZ/WZ. Bramka ShadowInbox Zero-IT zamyka ekstrakcję i dekretację FA(2) KSeF w 1.18 sekundy.',
  },
];

export interface ChannelPerformance {
  channel: Channel;
  activeCampaigns: number;
  avgRetention3s: number;
  avgCompletionRate: number;
  monthlyViews: number;
  qualifiedLeads: number;
  costPerLeadPLN: number;
  revenuePLN: number;
  status: 'Nominal' | 'Warning' | 'Alert';
  statusLabel: string;
}

export const CHANNEL_PERFORMANCE: ChannelPerformance[] = [
  {
    channel: 'LinkedIn Video',
    activeCampaigns: 12,
    avgRetention3s: 88.4,
    avgCompletionRate: 61.2,
    monthlyViews: 480000,
    qualifiedLeads: 1120,
    costPerLeadPLN: 11.8,
    revenuePLN: 499360,
    status: 'Nominal',
    statusLabel: 'OMEGA-15_96_34 // Pre-Crime C-Level Strike',
  },
  {
    channel: 'TikTok',
    activeCampaigns: 16,
    avgRetention3s: 87.8,
    avgCompletionRate: 46.4,
    monthlyViews: 1790000,
    qualifiedLeads: 2340,
    costPerLeadPLN: 5.2,
    revenuePLN: 214500,
    status: 'Nominal',
    statusLabel: 'CEX11 // Aesthetic Temple Retention Lock',
  },
  {
    channel: 'YouTube Shorts',
    activeCampaigns: 11,
    avgRetention3s: 86.1,
    avgCompletionRate: 51.8,
    monthlyViews: 1420000,
    qualifiedLeads: 1590,
    costPerLeadPLN: 6.4,
    revenuePLN: 184120,
    status: 'Nominal',
    statusLabel: 'WFP-SENTINEL // Z-Pulse 24kHz WAV',
  },
  {
    channel: 'Instagram Reels',
    activeCampaigns: 14,
    avgRetention3s: 85.3,
    avgCompletionRate: 47.9,
    monthlyViews: 1260000,
    qualifiedLeads: 1740,
    costPerLeadPLN: 6.9,
    revenuePLN: 171120,
    status: 'Nominal',
    statusLabel: 'CEX11 // Sidechain -14.0 LUFS Master',
  },
  {
    channel: 'X / Twitter',
    activeCampaigns: 9,
    avgRetention3s: 84.7,
    avgCompletionRate: 43.5,
    monthlyViews: 540000,
    qualifiedLeads: 680,
    costPerLeadPLN: 9.6,
    revenuePLN: 145120,
    status: 'Nominal',
    statusLabel: 'TRIUNE-BRAIN // Gnosis of Power Threads',
  },
];
