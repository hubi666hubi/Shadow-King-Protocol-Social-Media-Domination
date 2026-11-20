import React, { useState } from 'react';
import {
  ShieldAlert,
  RefreshCw,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  Check,
  Terminal,
} from 'lucide-react';
import { Channel, DoctrinePillar, ProtocolNodeId, ProductionItem } from '../data/campaigns';

export interface ClassifiedErpThreatVector {
  vectorName: string;
  category: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | string;
  leakEstimatePln: number;
  technicalEvidence: string;
}

export interface PreCrimeThreatClassification {
  id: string;
  scannedAt: string;
  company: string;
  industry: string;
  jobTitle: string;
  decisionMaker: string;
  decisionMakerRole: string;
  email: string;
  threatLevel: 'CRITICAL' | 'HIGH' | 'ELEVATED' | 'LOW';
  protocolNode: ProtocolNodeId | string;
  detectedLegacyErp: string;
  boilingFrogScore: number;
  urgencyWindow: string;
  weeklyHoursLost: number;
  annualApLeakPln: number;
  cfoNetSavingsPln: number;
  threatVectors: ClassifiedErpThreatVector[];
  painSignals: string[];
  architecturalDiagnosis: string;
  preCrimeColdEmailSubject: string;
  preCrimeColdEmailBody: string;
}

export interface PreCrimeStudioPayload {
  title: string;
  pillar: DoctrinePillar | string;
  channel: Channel;
  durationSec: number;
  hookText: string;
  bodyText: string;
  ctaText: string;
}

export interface StudioPreCrimeRadarPanelProps {
  currentChannel: Channel;
  onApplyToStudioWorkbench: (payload: PreCrimeStudioPayload) => void;
  onPushClassifiedUnitToPipeline: (item: ProductionItem) => void;
  onToast: (msg: string) => void;
}

const ERP_SIGNAL_PRESETS = [
  {
    label: 'SAP S/4HANA IDoc + Paraliż AP (32h/tydz.)',
    company: 'Amica-Industrial S.A.',
    industry: 'Produkcja AGD / Przemysł Elektromaszynowy',
    jobTitle: 'Specjalista SAP S/4HANA IDoc & Konsultant Obiegu Faktur AP',
    text: 'Pilnie zatrudnimy Specjalistę SAP S/4HANA (komunikaty IDoc INVOIC02 / ORDERS05) do wsparcia działu księgowości AP. Zakres zadań: ręczne wyjaśnianie błędów parowania faktur komponentów grzejnych, blach i frachtu z dokumentami PZ (32h tygodniowo), odblokowywanie zawieszonych kolejek IDoc w transakcji WE02/BD87 oraz przygotowanie arkuszy korekt VAT pod KSeF FA(2).',
  },
  {
    label: 'Comarch ERP XL + Strażak T-SQL (42h/tydz.)',
    company: 'Pol-Met-Odlewnia Sp. z o.o.',
    industry: 'Przemysł Ciężki / Obróbka CNC',
    jobTitle: 'Administrator Comarch ERP XL / Programista T-SQL (Wsparcie WMS i KSeF)',
    text: 'Poszukujemy Administratora Comarch ERP XL z biegłą znajomością MSSQL 2016 i Crystal Reports. Obowiązki: codzienne odblokowywanie zakleszczonych sesji magazynowych WMS, naprawa rozjazdów w dokumentach WZ/PZ skryptami T-SQL na żywej bazie, ręczne sklejanie raportów marży w Excelu (VBA) dla Zarządu oraz utrzymanie plików CSV pod KSeF.',
  },
  {
    label: 'Enova365 XML + Logistyka 4Trans (26h/tydz.)',
    company: 'Codognotto-Transit Sp. z o.o.',
    industry: 'Transport Międzynarodowy & Spedycja TSL',
    jobTitle: 'Specjalista Enova365 XML / Analityk Rozliczeń Przewoźników AP',
    text: 'Zatrudnimy specjalistę ds. integracji Enova365 (moduł Handel i Księgowość) z systemem 4Trans. Wymagana umiejętność ręcznego importu paczek XML, uzgadniania masowych faktur przewoźników, opłat drogowych i not obciążeniowych (ponad 26 godzin pracy manualnej tygodniowo) oraz znajomość schematów XSD dla e-faktur KSeF.',
  },
];

export const StudioPreCrimeRadarPanel: React.FC<StudioPreCrimeRadarPanelProps> = ({
  currentChannel,
  onApplyToStudioWorkbench,
  onPushClassifiedUnitToPipeline,
  onToast,
}) => {
  const [company, setCompany] = useState<string>(ERP_SIGNAL_PRESETS[0].company);
  const [industry, setIndustry] = useState<string>(ERP_SIGNAL_PRESETS[0].industry);
  const [jobTitle, setJobTitle] = useState<string>(ERP_SIGNAL_PRESETS[0].jobTitle);
  const [erpText, setErpText] = useState<string>(ERP_SIGNAL_PRESETS[0].text);
  const [autoLoadIntoStudio, setAutoLoadIntoStudio] = useState<boolean>(true);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [classification, setClassification] = useState<PreCrimeThreatClassification | null>({
    id: 'precrime-init-01',
    scannedAt: '2026-11-20T10:20:00.000Z',
    company: 'Amica-Industrial S.A.',
    industry: 'Produkcja AGD / Przemysł Elektromaszynowy',
    jobTitle: 'Specjalista SAP S/4HANA IDoc & Konsultant Obiegu Faktur AP',
    decisionMaker: 'Robert Stobiński',
    decisionMakerRole: 'Prezes Zarządu / CFO',
    email: 'cfo@amicaindustrial.pl',
    threatLevel: 'CRITICAL',
    protocolNode: 'OMEGA-15_96_34 // PRECRIME-AP',
    detectedLegacyErp: 'SAP S/4HANA IDoc (WE02/BD87 Manual Queue) + Excel KSeF Glue',
    boilingFrogScore: 96,
    urgencyWindow: '3–5 miesięcy do blokady rozliczeń KSeF FA(2) i zatoru łańcucha dostaw',
    weeklyHoursLost: 32,
    annualApLeakPln: 208000,
    cfoNetSavingsPln: 184120,
    threatVectors: [
      {
        vectorName: 'Ręczne re-procesowanie zakleszczonych kolejek IDoc (WE02 / BD87)',
        category: 'Szyna Integracyjna SAP IDoc',
        severity: 'CRITICAL',
        leakEstimatePln: 96000,
        technicalEvidence: 'Odblokowywanie zawieszonych komunikatów INVOIC02/ORDERS05 przez operatora IT',
      },
      {
        vectorName: 'Brak automatycznego 3-Way Matchingu faktur komponentów i frachtu z PZ',
        category: 'Obieg Dokumentów AP',
        severity: 'CRITICAL',
        leakEstimatePln: 74000,
        technicalEvidence: '32h tygodniowo stracone na ręczne wyjaśnianie rozbieżności cenowo-ilościowych',
      },
      {
        vectorName: 'Arkusze korekt VAT w Excelu zamiast natywnej walidacji FA(2) KSeF',
        category: 'Zgodność Podatkowa Art. 106e VAT',
        severity: 'HIGH',
        leakEstimatePln: 38000,
        technicalEvidence: 'Ręczne przygotowywanie arkuszy korekt pod KSeF poza jądrem SAP',
      },
    ],
    painSignals: [
      'Ręczna interwencja w transakcjach WE02/BD87 przy każdym błędzie IDoc',
      '32h/tydz. spalone na parowanie faktur surowcowych i frachtowych z dokumentami PZ',
      'Zewnętrzne arkusze Excel łatające transformację do schematu FA(2) KSeF',
    ],
    architecturalDiagnosis:
      'Krytyczny stan Boiling Frog (96/100): pomimo posiadania licencji SAP S/4HANA firma utrzymuje ręczny bufor naprawczy dla komunikatów IDoc i parowania PZ. Koszt pracy manualnej AP wynosi 208 000 PLN/rok, a bramka ShadowInbox Zero-IT (1.18s) odzyskuje 184 120 PLN netto w pierwszym roku.',
    preCrimeColdEmailSubject:
      '208 000 PLN wycieku AP przy kolejkach IDoc WE02/BD87 — wakat SAP S/4HANA w Amica-Industrial',
    preCrimeColdEmailBody:
      'Panie Robercie, przeanalizowaliśmy Państwa ogłoszenie na Specjalistę SAP S/4HANA IDoc do ręcznego odblokowywania transakcji WE02/BD87 i parowania faktur z dokumentami PZ (32h/tydz.). Zatrudnienie kolejnego konsultanta nie usunie wąskiego gardła — ten proces kosztuje dziś Państwa dział AP 208 000 PLN rocznie. Nasza bramka ShadowInbox Zero-IT (1.18s, 100% Art. 106e VAT FA(2) KSeF) automatyzuje dekretację IDoc bez ingerencji w jądro SAP, generując +184 120 PLN oszczędności netto dla CFO w 1. roku.',
  });

  const [lastStudioPayload, setLastStudioPayload] = useState<PreCrimeStudioPayload>({
    title:
      'PRE-CRIME [CRITICAL] // SAP S/4HANA IDoc WE02/BD87: 208 000 PLN wycieku AP na ręcznym parowaniu PZ',
    pillar: 'Gnosis of Power (35%)',
    channel: currentChannel,
    durationSec: 46,
    hookText:
      'Masz SAP S/4HANA, a w ogłoszeniu szukasz człowieka do ręcznego pchania kolejek IDoc w transakcji BD87? Właśnie przyznałeś rynkowi, że Twój dział AP pali 208 000 PLN rocznie.',
    bodyText:
      '1. 0:03–0:16 [GNOSIS OF POWER]: 32 godziny tygodniowo stracone na ręczne parowanie faktur komponentów i frachtu z dokumentami PZ to nie brak ludzi — to zator szyny IDoc.\n2. 0:16–0:33 [SHADOWINBOX 1.18s]: Zamiast łatać korekty KSeF w Excelu, bramka Zero-IT ekstrahuje i dekretuje FA(2) bezpośrednio do SAP w 1.18 sekundy.\n3. 0:33–0:46 [VERDICT]: +184 120 PLN oszczędności netto dla CFO w pierwszym roku bez wielomiesięcznego projektu IT.',
    ctaText:
      'Sprawdź w swoich kolejkach WE02/BD87: ile faktur czeka dziś na ręczne odblokowanie przez człowieka?',
  });

  const handleRunRadarClassification = async () => {
    if (!erpText.trim() || erpText.trim().length < 15) {
      setErrorMsg('Wprowadź min. 15 znaków surowego tekstu ERP / ogłoszenia rekrutacyjnego.');
      return;
    }

    setIsScanning(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/pre-crime-radar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: erpText,
          company,
          industry,
          jobTitle,
          targetChannel: currentChannel,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Błąd analizy /api/pre-crime-radar');
      }

      if (data.classification) {
        setClassification(data.classification);
      }

      if (data.studioPayload) {
        const payload: PreCrimeStudioPayload = {
          title: data.studioPayload.title,
          pillar: data.studioPayload.pillar || 'Gnosis of Power (35%)',
          channel: (data.studioPayload.channel as Channel) || currentChannel,
          durationSec: Number(data.studioPayload.durationSec) || 46,
          hookText: data.studioPayload.hookText,
          bodyText: data.studioPayload.bodyText,
          ctaText: data.studioPayload.ctaText,
        };
        setLastStudioPayload(payload);

        if (autoLoadIntoStudio) {
          onApplyToStudioWorkbench(payload);
        }
      }

      window.dispatchEvent(new CustomEvent('skp-pipeline-updated'));
      onToast(
        `Sklasyfikowano zagrożenie [${data.classification?.threatLevel || 'CRITICAL'}]: ${
          data.classification?.detectedLegacyErp || 'Legacy ERP'
        } (Boiling Frog ${data.classification?.boilingFrogScore || 90}/100)`
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Błąd połączenia z endpointem /api/pre-crime-radar';
      setErrorMsg(msg);
      onToast(msg);
    } finally {
      setIsScanning(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    onToast('Skopiowano ładunek Pre-Crime do schowka');
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleCreatePipelineUnit = () => {
    if (!classification) return;
    const newItem: ProductionItem = {
      id: `cex11-precrime-${Date.now()}`,
      code: `CEX11-15_96_34-${String(Math.floor(10 + Math.random() * 89))}`,
      title: lastStudioPayload.title,
      pillar: (lastStudioPayload.pillar as DoctrinePillar) || 'Gnosis of Power (35%)',
      protocolSignature: 'OMEGA-15_96_34 // PRECRIME-AP',
      targetErpVector: classification.detectedLegacyErp,
      boilingFrogScore: classification.boilingFrogScore,
      annualApLeakPln: classification.annualApLeakPln,
      cfoNetSavingsPln: classification.cfoNetSavingsPln,
      channel: lastStudioPayload.channel || currentChannel,
      format: '9:16 RAW · Pre-Crime Radar Strike · -14.0 LUFS',
      durationSec: lastStudioPayload.durationSec || 46,
      stage: 'Gotowe do publikacji',
      scheduledDate: '2026-11-24 18:35',
      owner: 'NODE // OMEGA-15_96_34',
      hookText: lastStudioPayload.hookText,
      bodyText: lastStudioPayload.bodyText,
      ctaText: lastStudioPayload.ctaText,
      retention3s: 88.6,
      projectedViews: 275000,
      conversionRate: 6.5,
      revenuePLN: classification.cfoNetSavingsPln || 165000,
    };
    onPushClassifiedUnitToPipeline(newItem);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
              POST /api/pre-crime-radar
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">GEMINI REAL-TIME ERP THREAT CLASSIFIER</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-emerald-600 dark:text-emerald-400">
              SQLite + shadow_king_memory.json
            </span>
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-white font-display">
            Klasyfikator Zagrożeń Pre-Crime ERP dla Modułu Studio
          </h2>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={autoLoadIntoStudio}
            onChange={(e) => setAutoLoadIntoStudio(e.target.checked)}
            className="accent-amber-500 rounded cursor-pointer"
          />
          <span>Automatycznie wstrzykuj wynik do Warsztatu Studio 9:16</span>
        </label>
      </div>

      {/* Signal Presets & Input Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Próbki sygnałów ERP:
            </span>
            {ERP_SIGNAL_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setCompany(preset.company);
                  setIndustry(preset.industry);
                  setJobTitle(preset.jobTitle);
                  setErpText(preset.text);
                }}
                className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/20 text-slate-700 dark:text-slate-200 rounded-md transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Podmiot / Cel przemysłowy
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Stanowisko / Źródło logu
              </label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Surowy tekst ERP (ogłoszenie rekrutacyjne IT/AP, opis wdrożenia, log IDoc/T-SQL/XML)
            </label>
            <textarea
              rows={4}
              value={erpText}
              onChange={(e) => setErpText(e.target.value)}
              placeholder="Wklej surowy tekst ogłoszenia ERP lub opis wąskiego gardła AP..."
              className="w-full p-2.5 text-xs font-mono leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          {errorMsg && (
            <div className="p-2.5 text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isScanning}
              onClick={handleRunRadarClassification}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {isScanning ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Klasyfikacja zagrożeń Gemini (/api/pre-crime-radar)...</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Analizuj Tekst ERP i Klasyfikuj Zagrożenie (Gemini Live)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right 7 Columns: Real-Time Threat Classification Matrix */}
        <div className="lg:col-span-7 space-y-4">
          {classification && (
            <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
              {/* Top Telemetry Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`font-mono font-bold ${
                        classification.threatLevel === 'CRITICAL'
                          ? 'text-rose-600 dark:text-rose-400'
                          : classification.threatLevel === 'HIGH'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      ZAGROŻENIE: {classification.threatLevel}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      {classification.protocolNode}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {classification.company}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-amber-600 dark:text-amber-400">
                    Wykryty stos: {classification.detectedLegacyErp} · Okno: {classification.urgencyWindow}
                  </div>
                </div>

                <div className="flex items-center gap-3 font-mono tabular-nums text-xs">
                  <div className="text-right">
                    <div className="text-[10px] text-slate-500">BOILING FROG</div>
                    <div className="text-sm font-bold text-rose-600 dark:text-rose-400">
                      {classification.boilingFrogScore}/100
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-500">WYCIEK AP / ROK</div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {classification.annualApLeakPln.toLocaleString('pl-PL')} PLN
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-500">NETTO CFO (1.18s)</div>
                    <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      +{classification.cfoNetSavingsPln.toLocaleString('pl-PL')} PLN
                    </div>
                  </div>
                </div>
              </div>

              {/* Classified Threat Vectors Table */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                  <span>Sklasyfikowane Wektory Zagrożeń Architektonicznych ({classification.threatVectors.length})</span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-500">
                    Strata czasu: {classification.weeklyHoursLost}h / tydz.
                  </span>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
                  {classification.threatVectors.map((vec, i) => (
                    <div key={i} className="p-2.5 text-xs space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono font-bold text-[11px] ${
                              vec.severity === 'CRITICAL'
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            [{vec.severity}]
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {vec.vectorName}
                          </span>
                        </div>
                        <div className="font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300">
                          {vec.category} ·{' '}
                          <span className="font-semibold text-rose-600 dark:text-rose-400">
                            {Number(vec.leakEstimatePln || 0).toLocaleString('pl-PL')} PLN/rok
                          </span>
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        Dowód: {vec.technicalEvidence}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Architectural Diagnosis */}
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="font-semibold text-slate-900 dark:text-white">
                  Diagnoza Pre-Crime:{' '}
                </span>
                {classification.architecturalDiagnosis}
              </p>

              {/* Direct Studio & Pipeline Action Bar */}
              <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onApplyToStudioWorkbench(lastStudioPayload);
                      onToast('Załadowano scenariusz Pre-Crime do Warsztatu Studio 9:16');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer"
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Wstrzyknij do Warsztatu Studio 9:16</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCreatePipelineUnit}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Zapisz jako Jednostkę CEX11 w Pipeline (Serwer)</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      classification.id,
                      `TEMAT: ${classification.preCrimeColdEmailSubject}\n\n${classification.preCrimeColdEmailBody}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-200/70 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                >
                  {copiedId === classification.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>Kopiuj Cold Email Pre-Crime</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
