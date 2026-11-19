export type Channel = 'TikTok' | 'Instagram Reels' | 'YouTube Shorts' | 'LinkedIn Video' | 'X / Twitter';

export type ProductionStage = 'Scenariusz' | 'Nagranie & Montaż' | 'Gotowe do publikacji' | 'Opublikowane';

export interface ProductionItem {
  id: string;
  code: string;
  title: string;
  channel: Channel;
  format: string;
  durationSec: number;
  stage: ProductionStage;
  scheduledDate: string;
  owner: string;
  hookText: string;
  ctaText: string;
  retention3s: number;
  projectedViews: number;
  conversionRate: number;
  revenuePLN: number;
  thumbnailUrl?: string;
}

export interface HookTemplate {
  id: string;
  category: string;
  name: string;
  pattern: string;
  avgRetention3s: number;
  avgWatchTimeSec: number;
  example: string;
}

export const INITIAL_PRODUCTION_ITEMS: ProductionItem[] = [
  {
    id: 'prod-101',
    code: 'SKP-2026-01',
    title: 'Architektura uwagi: Jak zatrzymać widza w 1.8 sekundy bez taniego clickbaitu',
    channel: 'TikTok',
    format: 'Wideo 9:16 · 4K 60fps',
    durationSec: 48,
    stage: 'Opublikowane',
    scheduledDate: '2026-11-18 18:30',
    owner: 'Marta Kowalska',
    hookText: '94% twórców traci połowę widowni zanim skończy pierwsze zdanie. Zobacz dokładny wykres retencji z naszych ostatnich 40 publikacji.',
    ctaText: 'Pobierz arkusz kontrolny w opisie profilu',
    retention3s: 84.6,
    projectedViews: 312400,
    conversionRate: 3.8,
    revenuePLN: 28450,
    thumbnailUrl: '/src/assets/images/campaign_reel_studio_1795126973740.jpg',
  },
  {
    id: 'prod-102',
    code: 'SKP-2026-02',
    title: 'Test mikrofonu bezprzewodowego w terenie: Surowe porównanie kompresji dźwięku',
    channel: 'Instagram Reels',
    format: 'Wideo 9:16 · Audio 48kHz',
    durationSec: 36,
    stage: 'Gotowe do publikacji',
    scheduledDate: '2026-11-19 19:00',
    owner: 'Kamil Nowak',
    hookText: 'Ten sam kadr, dwie różne ścieżki audio. Posłuchaj różnicy między dźwiękiem z telefonu a torem z separacją szumów.',
    ctaText: 'Sprawdź listę sprzętu studyjnego w komentarzu',
    retention3s: 79.2,
    projectedViews: 185000,
    conversionRate: 4.2,
    revenuePLN: 19800,
    thumbnailUrl: '/src/assets/images/campaign_product_shoot_1795126974408.jpg',
  },
  {
    id: 'prod-103',
    code: 'SKP-2026-03',
    title: 'System seryjnej produkcji 15 rolek w jedną sesję nagraniową (Batching)',
    channel: 'YouTube Shorts',
    format: 'Wideo 9:16 · Master LUT',
    durationSec: 58,
    stage: 'Gotowe do publikacji',
    scheduledDate: '2026-11-20 17:00',
    owner: 'Marta Kowalska',
    hookText: 'Zamiast nagrywać codziennie od zera, zamykamy produkcję na cały miesiąc w 4 godziny. Oto nasz podział na bloki tematyczne.',
    ctaText: 'Skopiuj nasz harmonogram sesji z linku',
    retention3s: 81.0,
    projectedViews: 240000,
    conversionRate: 3.5,
    revenuePLN: 22100,
  },
  {
    id: 'prod-104',
    code: 'SKP-2026-04',
    title: 'Case Study B2B: Od 0 do 420 kwalifikowanych zapytań ofertowych w 90 dni',
    channel: 'LinkedIn Video',
    format: 'Wideo 4:5 · Napisy PL/EN',
    durationSec: 75,
    stage: 'Nagranie & Montaż',
    scheduledDate: '2026-11-21 08:30',
    owner: 'Piotr Wiśniewski',
    hookText: 'Przestaliśmy publikować ogólne porady i przeszliśmy na analizy konkretnych wdrożeń z liczbami. Zobacz wynik po trzech miesiącach.',
    ctaText: 'Umów 15-minutowy audyt lejka dystrybucji',
    retention3s: 73.4,
    projectedViews: 64200,
    conversionRate: 6.4,
    revenuePLN: 46500,
  },
  {
    id: 'prod-105',
    code: 'SKP-2026-05',
    title: 'Anatomia pętli retencyjnej: Jak projektować zwrot akcji w 18. sekundzie',
    channel: 'TikTok',
    format: 'Wideo 9:16 · Dynamic Cut',
    durationSec: 42,
    stage: 'Nagranie & Montaż',
    scheduledDate: '2026-11-22 20:00',
    owner: 'Kamil Nowak',
    hookText: 'Dobry początek nie wystarczy, jeśli w połowie filmu krzywa oglądalności spada poniżej 40%. Zobacz, jak wstawiamy drugi punkt zaczepienia.',
    ctaText: 'Zapisz ten materiał przed kolejnym montażem',
    retention3s: 77.8,
    projectedViews: 158000,
    conversionRate: 3.1,
    revenuePLN: 14200,
  },
  {
    id: 'prod-106',
    code: 'SKP-2026-06',
    title: 'Dekonstrukcja algorytmu dystrybucji organicznej w Q4 2026',
    channel: 'X / Twitter',
    format: 'Wideo 16:9 + Wątek 6 postów',
    durationSec: 90,
    stage: 'Scenariusz',
    scheduledDate: '2026-11-23 12:00',
    owner: 'Piotr Wiśniewski',
    hookText: 'Przeanalizowaliśmy 1 200 publikacji z ostatnich 60 dni. Jeden czynnik decyduje dziś o wyjściu poza bazową grupę odbiorców.',
    ctaText: 'Rozwiń pełny wątek z wykresami poniżej',
    retention3s: 71.5,
    projectedViews: 95000,
    conversionRate: 4.0,
    revenuePLN: 16900,
  },
];

export const HOOK_TEMPLATES: HookTemplate[] = [
  {
    id: 'hook-1',
    category: 'Kontrarianizm oparty na danych',
    name: 'Obietnica weryfikacji (Dowód liczbowy)',
    pattern: 'Przeanalizowaliśmy [LICZBA] [OBIEKTÓW] w [CZAS]. [X]% osób popełnia ten sam błąd w pierwszych 3 sekundach.',
    avgRetention3s: 83.4,
    avgWatchTimeSec: 39.2,
    example: 'Przeanalizowaliśmy 450 kampanii wideo w Q3. 82% marek przepala budżet przez brak wizualnej zmiany kadru w 2. sekundzie.',
  },
  {
    id: 'hook-2',
    category: 'Bezpośrednia demonstracja',
    name: 'Porównanie A/B na żywo',
    pattern: 'Ten sam produkt, dwa różne otwarcia. Zobacz dlaczego wersja po prawej wygenerowała [WYNIK] więcej konwersji.',
    avgRetention3s: 80.1,
    avgWatchTimeSec: 34.8,
    example: 'Ten sam mikrofon, dwa różne ustawienia kompresora. Posłuchaj dlaczego drugie nagranie zatrzymuje 2x więcej widzów.',
  },
  {
    id: 'hook-3',
    category: 'Kulisy procesu (B2B / Eksperckie)',
    name: 'Odkrycie architektury systemu',
    pattern: 'Zamiast [TRADYCYJNA METODA], wdrożyliśmy [NOWY PROCES]. Oto dokładny schemat krok po kroku.',
    avgRetention3s: 76.9,
    avgWatchTimeSec: 46.5,
    example: 'Zamiast pisać scenariusze od zera każdego ranka, budujemy matrycę 20 otwarć w jeden poniedziałek.',
  },
  {
    id: 'hook-4',
    category: 'Eliminacja tarcia',
    name: 'Kosztowny błąd operacyjny',
    pattern: 'Jeśli nadal robisz [CZYNNOŚĆ] podczas publikacji na [KANAŁ], tracisz około [WARTOŚĆ] zasięgu organicznego.',
    avgRetention3s: 78.5,
    avgWatchTimeSec: 31.4,
    example: 'Jeśli nadal wrzucasz ten sam plik MP4 bez natywnych napisów na trzy platformy, tracisz do 45% czasu oglądania.',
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
    channel: 'TikTok',
    activeCampaigns: 14,
    avgRetention3s: 82.4,
    avgCompletionRate: 38.6,
    monthlyViews: 1420000,
    qualifiedLeads: 1840,
    costPerLeadPLN: 6.40,
    revenuePLN: 142500,
    status: 'Nominal',
    statusLabel: 'Optymalny wzrost',
  },
  {
    channel: 'Instagram Reels',
    activeCampaigns: 12,
    avgRetention3s: 78.9,
    avgCompletionRate: 41.2,
    monthlyViews: 980000,
    qualifiedLeads: 1520,
    costPerLeadPLN: 8.15,
    revenuePLN: 118400,
    status: 'Nominal',
    statusLabel: 'Stabilna konwersja',
  },
  {
    channel: 'YouTube Shorts',
    activeCampaigns: 9,
    avgRetention3s: 79.5,
    avgCompletionRate: 44.8,
    monthlyViews: 1150000,
    qualifiedLeads: 1190,
    costPerLeadPLN: 7.20,
    revenuePLN: 94200,
    status: 'Nominal',
    statusLabel: 'Wysoka retencja',
  },
  {
    channel: 'LinkedIn Video',
    activeCampaigns: 6,
    avgRetention3s: 71.8,
    avgCompletionRate: 52.4,
    monthlyViews: 245000,
    qualifiedLeads: 680,
    costPerLeadPLN: 19.50,
    revenuePLN: 186000,
    status: 'Nominal',
    statusLabel: 'Najwyższe LTV B2B',
  },
  {
    channel: 'X / Twitter',
    activeCampaigns: 5,
    avgRetention3s: 68.2,
    avgCompletionRate: 29.1,
    monthlyViews: 310000,
    qualifiedLeads: 340,
    costPerLeadPLN: 14.80,
    revenuePLN: 38900,
    status: 'Warning',
    statusLabel: 'Wymaga testu otwarć',
  },
];
