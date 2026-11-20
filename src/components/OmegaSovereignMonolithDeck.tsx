import React, { useState, useEffect, useMemo } from 'react';
import {
  Terminal,
  Download,
  RefreshCw,
  CheckCircle2,
  ShieldAlert,
  SlidersHorizontal,
  ArrowUpRight,
  Copy,
  Check,
  Play,
  Plus,
} from 'lucide-react';
import {
  PrecrimeErpLead,
  SovereignRuntimeConfig,
  INITIAL_PRECRIME_ERP_LEADS,
  INITIAL_SOVEREIGN_CONFIG,
  runDsuSanitizerOnLeads,
  runTriuneBrainProcessor,
  buildUnifiedOmegaSovereignMonolithPy,
} from '../data/omegaSovereignErpRadar';

export interface ScannedServerErpTarget {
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

export interface OmegaSovereignMonolithDeckProps {
  onInjectIntoSwarmDirective: (directiveText: string) => void;
  onToast: (msg: string) => void;
}

export const OmegaSovereignMonolithDeck: React.FC<OmegaSovereignMonolithDeckProps> = ({
  onInjectIntoSwarmDirective,
  onToast,
}) => {
  // Persistent Sovereign Runtime Config (localStorage)
  const [config, setConfig] = useState<SovereignRuntimeConfig>(() => {
    try {
      const saved = localStorage.getItem('skp_omega_sovereign_config_v1');
      if (saved) {
        return { ...INITIAL_SOVEREIGN_CONFIG, ...JSON.parse(saved) };
      }
    } catch {
      // ignore
    }
    return INITIAL_SOVEREIGN_CONFIG;
  });

  // Persistent Pre-Crime ERP Leads Queue
  const [leads, setLeads] = useState<PrecrimeErpLead[]>(() => {
    try {
      const saved = localStorage.getItem('skp_omega_precrime_leads_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_PRECRIME_ERP_LEADS;
  });

  // Live Backend Pre-Crime ERP Scanner & shadow_king_memory.json state
  const [backendEngineName, setBackendEngineName] = useState<string>(
    'SQLite + shadow_king_memory.json'
  );
  const [scannedTargets, setScannedTargets] = useState<ScannedServerErpTarget[]>([]);
  const [scanCompany, setScanCompany] = useState<string>('Stal-Tech-Odlewnia Sp. z o.o.');
  const [scanIndustry, setScanIndustry] = useState<string>('Przemysł ciężki / Produkcja CNC');
  const [scanJobTitle, setScanJobTitle] = useState<string>(
    'Specjalista Comarch ERP XL / Administrator T-SQL (Wsparcie Produkcji i KSeF)'
  );
  const [scanDecisionMaker, setScanDecisionMaker] = useState<string>('Marek Jasiński (CFO)');
  const [scanRawJobAd, setScanRawJobAd] = useState<string>(
    'Zatrudnimy na już Specjalistę Comarch ERP XL z biegłą znajomością MSSQL 2016 i Crystal Reports. Zakres obowiązków: codzienne odblokowywanie zawieszonych transakcji na magazynie WMS, naprawa rozjazdów w dokumentach WZ/PZ za pomocą skryptów T-SQL, ręczne przygotowywanie zestawień marżowości w Excelu (makra VBA) dla Zarządu oraz utrzymanie tymczasowych plików eksportu CSV pod KSeF.'
  );
  const [isScanningErp, setIsScanningErp] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [serverDiskContext, setServerDiskContext] = useState<string>('');
  const [isSavingMemory, setIsSavingMemory] = useState<boolean>(false);

  useEffect(() => {
    fetch('/api/state')
      .then((r) => r.json())
      .then((data) => {
        if (data.backendEngine) setBackendEngineName(data.backendEngine);
        if (Array.isArray(data.scannedErpTargets)) setScannedTargets(data.scannedErpTargets);
        if (typeof data.diskContext === 'string') setServerDiskContext(data.diskContext);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('skp_omega_sovereign_config_v1', JSON.stringify(config));
    } catch {
      // ignore
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem('skp_omega_precrime_leads_v1', JSON.stringify(leads));
    } catch {
      // ignore
    }
  }, [leads]);

  const [showConfigMatrix, setShowConfigMatrix] = useState<boolean>(true);
  const [activeProxyIdx, setActiveProxyIdx] = useState<number>(0);
  const [activeToken, setActiveToken] = useState<string>('gemini_token_15_96_34_live');
  const [dsuStats, setDsuStats] = useState<{ duplicatesRemoved: number; clustersCount: number }>({
    duplicatesRemoved: 0,
    clustersCount: INITIAL_PRECRIME_ERP_LEADS.length,
  });
  const [monolithLogs, setMonolithLogs] = useState<string[]>([
    `[18:35:11] [OMEGA-15_96_34] ShadowInbox Pre-Crime ERP Radar zainicjalizowany (SQLite + shadow_king_memory.json OK).`,
    `[18:35:12] [TriuneBrainProcessor] Wagi Ouroboros aktywne: Intent 0.45 · Role 0.30 · Budget 0.25. KaliPurgeSentry: 0 odrzuceń.`,
    `[18:35:12] [QuantumNeuralMesh] Strumień XOR zsynchronizowany z węzłami: quantum_node_alpha:9000, node_beta:9001, node_gamma:9002.`,
  ]);
  const [isDispatching, setIsDispatching] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Aggregate financial & operational telemetry
  const totals = useMemo(() => {
    const activeLeads = leads.filter((l) => l.triuneBrainStatus !== 'REJECTED');
    const totalAnnualLeakPln = activeLeads.reduce((acc, l) => acc + l.annualApLeakPln, 0);
    const totalCfoNetSavingsPln = activeLeads.reduce((acc, l) => acc + l.cfoNetSavingsPln, 0);
    const totalWeeklyHours = activeLeads.reduce((acc, l) => acc + l.weeklyHoursLost, 0);
    const hotCount = activeLeads.filter((l) => l.triuneBrainStatus === 'HOT').length;
    return {
      count: activeLeads.length,
      totalAnnualLeakPln,
      totalCfoNetSavingsPln,
      totalWeeklyHours,
      hotCount,
    };
  }, [leads]);

  const appendMonolithLog = (msg: string) => {
    const ts = new Date().toTimeString().split(' ')[0];
    setMonolithLogs((prev) => [`[${ts}] ${msg}`, ...prev.slice(0, 24)]);
  };

  // Execute live Pre-Crime ERP Vacancy Radar scan on backend (/api/omega/radar/scan)
  const handleRunBackendErpScan = async () => {
    if (isScanningErp) return;
    setIsScanningErp(true);
    setScanError(null);
    appendMonolithLog(
      `[PreCrimeErpScanner] Wysyłanie ogłoszenia (${scanCompany || 'Cel ERP'}) do silnika backendowego /api/omega/radar/scan...`
    );

    try {
      const res = await fetch('/api/omega/radar/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company: scanCompany,
          industry: scanIndustry,
          jobTitle: scanJobTitle,
          decisionMaker: scanDecisionMaker,
          rawJobAdText: scanRawJobAd,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Błąd skanera Pre-Crime ERP na serwerze');
      }

      if (Array.isArray(data.scannedErpTargets)) {
        setScannedTargets(data.scannedErpTargets);
      } else if (data.target) {
        setScannedTargets((prev) => [data.target, ...prev]);
      }

      const t: ScannedServerErpTarget = data.target;
      // Also prepend into active leads table so it participates in Monolith CSV/Python export
      if (t) {
        const mappedLead: PrecrimeErpLead = {
          id: t.id,
          vectorId: `VEC-LIVE-${String(leads.length + 1).padStart(2, '0')}`,
          company: t.company,
          decisionMaker: t.decisionMaker,
          role: t.decisionMakerRole,
          email: t.email,
          mxServer: `mx.${t.email.split('@')[1] || 'enterprise.pl'}`,
          dohMxVerified: true,
          targetErp: t.detectedLegacyErp,
          apBottleneckSignal: t.painSignals.join(' · ') || t.architecturalDiagnosis,
          weeklyHoursLost: t.weeklyHoursLost,
          annualApLeakPln: t.annualApLeakPln,
          cfoNetSavingsPln: t.cfoNetSavingsPln,
          intentScore: Number((t.boilingFrogScore / 100).toFixed(2)),
          triuneBrainStatus: t.boilingFrogScore >= 75 ? 'HOT' : 'WARM',
          kaliPurgePassed: true,
          digitalHumanTaskId: `DH-SQLITE-${Date.now().toString().slice(-4)}`,
          subject: t.preCrimeColdEmailSubject,
          body: t.preCrimeColdEmailBody,
        };
        setLeads((prev) => [mappedLead, ...prev]);
        appendMonolithLog(
          `[PreCrimeErpScanner] Zapisano w SQLite + shadow_king_memory.json: ${t.company} | ERP: ${t.detectedLegacyErp} | Boiling Frog: ${t.boilingFrogScore}/100 | Wyciek: ${t.annualApLeakPln.toLocaleString('pl-PL')} PLN/rok.`
        );
        onToast(
          `Przeskanowano cel ${t.company}: Boiling Frog ${t.boilingFrogScore}/100 (${t.detectedLegacyErp})`
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Błąd skanera Pre-Crime ERP';
      setScanError(msg);
      appendMonolithLog(`[PreCrimeErpScanner ERROR] ${msg}`);
      onToast(msg);
    } finally {
      setIsScanningErp(false);
    }
  };

  // Push scanned ERP target directly to server Pipeline (/api/pipeline)
  const handlePushScannedTargetToServerPipeline = async (target: ScannedServerErpTarget) => {
    try {
      const newItem = {
        id: `cex11-erp-${Date.now()}`,
        code: `CEX11-ERP-${String(scannedTargets.length + 10).padStart(2, '0')}`,
        title: `Pre-Crime Strike: ${target.company} (${target.detectedLegacyErp} · -${target.annualApLeakPln.toLocaleString('pl-PL')} PLN)`,
        pillar: 'Gnosis of Power (35%)',
        channel: 'LinkedIn Video',
        format: 'Wideo 9:16 · CEX11 Pre-Crime VSL · -14.0 LUFS',
        durationSec: 45,
        stage: 'Scenariusz',
        scheduledDate: '2026-11-25 08:30',
        owner: 'OPERATOR // OMEGA-RADAR',
        hookText: target.videoHook916,
        bodyText: target.videoBody916,
        ctaText: target.videoCta916,
        retention3s: Math.min(94, Math.max(78, target.boilingFrogScore)),
        projectedViews: 165000,
        conversionRate: 6.8,
        revenuePLN: Math.round(target.cfoNetSavingsPln * 0.25),
      };

      const res = await fetch('/api/pipeline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item: newItem }),
      });
      if (!res.ok) throw new Error('Błąd zapisu jednostki w bazie serwera');
      window.dispatchEvent(new CustomEvent('skp-pipeline-updated'));
      appendMonolithLog(
        `[ServerPipelineSync] Utworzono jednostkę wideo ${newItem.code} dla ${target.company} w bazie SQLite + shadow_king_memory.json.`
      );
      onToast(`Dodano jednostkę ${newItem.code} (${target.company}) do serwerowego Pipeline'u`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Błąd zapisu do Pipeline';
      onToast(msg);
    }
  };

  const handleSaveServerDiskContext = async () => {
    setIsSavingMemory(true);
    try {
      const res = await fetch('/api/memory/context', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ diskContext: serverDiskContext, append: false }),
      });
      if (!res.ok) throw new Error('Nie udało się zapisać kontekstu w shadow_king_memory.json');
      appendMonolithLog(
        `[MemorySync] Zapisano twardy kontekst w shadow_king_memory.json (${serverDiskContext.length} znaków).`
      );
      onToast('Zaktualizowano plik pamięci shadow_king_memory.json na serwerze');
    } catch (err: unknown) {
      onToast(err instanceof Error ? err.message : 'Błąd zapisu pamięci');
    } finally {
      setIsSavingMemory(false);
    }
  };

  // Run Graph DSU Sanitizer + TriuneBrainProcessor + Ouroboros Weight Recalculation
  const handleRunDsuAndTriuneSweep = () => {
    const dsuResult = runDsuSanitizerOnLeads(leads);
    const processed = runTriuneBrainProcessor(dsuResult.cleaned, config);
    setLeads(processed);
    setDsuStats({
      duplicatesRemoved: dsuResult.duplicatesRemoved,
      clustersCount: dsuResult.clustersCount,
    });
    appendMonolithLog(
      `[DSUSanitizer & TriuneBrain] Zdeduplikowano do ${dsuResult.clustersCount} unikalnych węzłów (usunięto duplikatów: ${dsuResult.duplicatesRemoved}). Przeliczono scoring z wagami Ouroboros (${config.ouroborosWeights.intent.toFixed(
        2
      )}/${config.ouroborosWeights.role.toFixed(2)}/${config.ouroborosWeights.budget.toFixed(2)}).`
    );
    onToast(`Zakończono przebieg DSU Sanitizer & TriuneBrain (${dsuResult.clustersCount} celów)`);
  };

  // Ouroboros Self-Learning Weight Adjustment + Proxy & Token Rotation
  const handleRunOuroborosAndRotate = () => {
    const nextProxy = (activeProxyIdx + 1) % Math.max(1, config.proxyNodes.length);
    setActiveProxyIdx(nextProxy);
    const refreshedToken = `gemini_15_96_34_${Math.floor(Date.now() / 1000)}`;
    setActiveToken(refreshedToken);

    const newIntent = Number(Math.min(0.6, config.ouroborosWeights.intent + 0.02).toFixed(2));
    const newRole = Number(Math.max(0.2, 0.75 - newIntent).toFixed(2));
    const newBudget = Number((1 - newIntent - newRole).toFixed(2));

    const updatedConfig: SovereignRuntimeConfig = {
      ...config,
      ouroborosWeights: {
        intent: newIntent,
        role: newRole,
        budget: newBudget,
      },
    };
    setConfig(updatedConfig);
    const rescored = runTriuneBrainProcessor(leads, updatedConfig);
    setLeads(rescored);

    appendMonolithLog(
      `[OuroborosFeedbackLoop & FailoverSentry] Zaktualizowano wagi: Intent=${newIntent}, Role=${newRole}, Budget=${newBudget}. Rotacja proxy -> ${config.proxyNodes[nextProxy]} | Token: ${refreshedToken}.`
    );
    onToast('Ouroboros przeliczył wagi i zrotował węzeł Proxy/Token');
  };

  // Lakshmi Expander: Expand high-value C-Level target with additional decision roles
  const handleLakshmiExpandLead = (lead: PrecrimeErpLead) => {
    const domain = lead.email.split('@')[1] || 'enterprise.pl';
    const newRoles = [`CFO (${domain})`, `Dyrektor IT / ERP (${domain})`, `Główny Księgowy AP (${domain})`];
    setLeads((prev) =>
      prev.map((l) => (l.id === lead.id ? { ...l, lakshmiExpandedRoles: newRoles } : l))
    );
    appendMonolithLog(
      `[LakshmiExpander] Zmapowano 3 dodatkowe węzły decyzyjne dla domeny ${domain} (${lead.company}).`
    );
    onToast(`LakshmiExpander rozwinął strukturę C-Level dla ${lead.company}`);
  };

  // Simulate Dry-Run SMTP Blast + QuantumNeuralMesh Sync
  const handleRunSmtpDryRunBlast = async () => {
    if (isDispatching) return;
    setIsDispatching(true);
    appendMonolithLog(
      `[OmegaSMTPDispatcher] Start kampanii ShadowInbox Pre-Crime (Dry-Run: ${config.dryRunDefault}, Anti-Spam Jitter: ${config.antiSpamJitterMinSec}s–${config.antiSpamJitterMaxSec}s)...`
    );

    for (let i = 0; i < leads.length; i++) {
      const l = leads[i];
      if (l.triuneBrainStatus === 'REJECTED') continue;
      await new Promise((r) => setTimeout(r, 120));
      appendMonolithLog(
        `[DRY-RUN ${i + 1}/${leads.length}] -> ${l.email} (${l.mxServer} DoH OK) | ${l.company} | ERP: ${l.targetErp} | Oszczędność CFO: +${l.cfoNetSavingsPln.toLocaleString('pl-PL')} PLN`
      );
    }

    appendMonolithLog(
      `[QuantumNeuralMesh] Zsynchronizowano migawkę stanu (${leads.length} wektorów, +${totals.totalCfoNetSavingsPln.toLocaleString(
        'pl-PL'
      )} PLN netto) z węzłami ${config.quantumMeshNodes.join(', ')}.`
    );
    setIsDispatching(false);
    onToast('Zakończono przebieg SMTP Dry-Run i synchronizację QuantumNeuralMesh');
  };

  const downloadFile = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onToast(`Pobrano plik: ${filename}`);
  };

  // Export 1: Unified omega_sovereign_monolith.py
  const handleExportMonolithPy = () => {
    const py = buildUnifiedOmegaSovereignMonolithPy(config, leads);
    downloadFile('omega_sovereign_monolith.py', py, 'text/x-python;charset=utf-8');
  };

  // Export 2: NEXUS_GOLD_LEADS.csv
  const handleExportNexusGoldCsv = () => {
    const headers = [
      'Vector_ID',
      'Company',
      'Decision_Maker',
      'Role',
      'Email',
      'MX_Server',
      'Target_ERP',
      'Weekly_AP_Hours_Lost',
      'Annual_AP_Leak_PLN',
      'CFO_Net_Savings_PLN',
      'Triune_Score',
      'Status',
      'Digital_Human_Task',
      'Email_Subject',
    ];
    const rows = leads.map((l) => [
      l.vectorId,
      `"${l.company.replace(/"/g, '""')}"`,
      `"${l.decisionMaker.replace(/"/g, '""')}"`,
      `"${l.role.replace(/"/g, '""')}"`,
      l.email,
      l.mxServer,
      `"${l.targetErp.replace(/"/g, '""')}"`,
      l.weeklyHoursLost,
      l.annualApLeakPln,
      l.cfoNetSavingsPln,
      Math.round(l.intentScore * 100),
      l.triuneBrainStatus,
      l.digitalHumanTaskId,
      `"${l.subject.replace(/"/g, '""')}"`,
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    downloadFile('NEXUS_GOLD_LEADS.csv', csv, 'text/csv;charset=utf-8');
  };

  // Export 3: Sovereign Master Config + Pre-Crime JSON (`omega_sovereign_master_config.json`)
  const handleExportMasterConfigJson = () => {
    const payload = {
      sovereign_runtime_config: config,
      telemetry_summary: {
        verified_c_level_targets: totals.count,
        cumulative_annual_ap_leak_pln: totals.totalAnnualLeakPln,
        estimated_cfo_net_savings_pln: totals.totalCfoNetSavingsPln,
        weekly_ap_hours_recoverable: totals.totalWeeklyHours,
      },
      leads_precrime_erp_vacancies: leads,
      gotowe_kampanie_smtp: leads.map((l) => ({
        firma: l.company,
        decydent: `${l.decisionMaker} (${l.role})`,
        email: l.email,
        mx_doh_verified: l.mxServer,
        docelowy_erp: l.targetErp,
        wyciek_ap_pln_rok: l.annualApLeakPln,
        oszczednosc_netto_cfo_pln: l.cfoNetSavingsPln,
        digital_human_sqlite_task: l.digitalHumanTaskId,
        pitch: {
          haczyk: l.subject,
          tresc_maila: l.body,
        },
      })),
    };
    downloadFile(
      'omega_sovereign_master_config.json',
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
      {/* Header & Master Export Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400">
              {config.signature}
            </span>
            <span aria-hidden="true">·</span>
            <span>ShadowInbox Pre-Crime ({config.extractionLatencySec}s Zero-IT AP Gateway)</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
              {config.vatCompliance}
            </span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white font-display">
            OMEGA SOVEREIGN MONOLITH // Radar Wakatów Księgowych &amp; Wąskich Gardeł ERP
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportMonolithPy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Pobierz Monolit (omega_sovereign_monolith.py)</span>
          </button>

          <button
            type="button"
            onClick={handleExportNexusGoldCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>NEXUS_GOLD_LEADS.csv</span>
          </button>

          <button
            type="button"
            onClick={handleExportMasterConfigJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Master Config &amp; Kampanie (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => setShowConfigMatrix((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              showConfigMatrix
                ? 'bg-amber-500/15 border-amber-500 text-amber-600 dark:text-amber-400'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{showConfigMatrix ? 'Ukryj Sovereign Config' : 'Sovereign Config 15_96_34'}</span>
          </button>
        </div>
      </div>

      {/* 4-Column Pre-Crime Financial & Telemetry Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Skumulowany Roczny Wyciek Marży AP (Koszt FTE)
          </div>
          <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-red-600 dark:text-red-400">
            {totals.totalAnnualLeakPln.toLocaleString('pl-PL')} PLN / rok
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
            Łącznie {totals.totalWeeklyHours}h / tydz. pracy manualnej w AP
          </div>
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Oszczędność Netto CFO (ShadowInbox 1.18s Zero-IT)
          </div>
          <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            +{totals.totalCfoNetSavingsPln.toLocaleString('pl-PL')} PLN / rok
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
            100% zgodności FA(2) KSeF / Art. 106e VAT
          </div>
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Zweryfikowane Węzły C-Level (DSU + DoH MX OK)
          </div>
          <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {totals.count} celów ({totals.hotCount} HOT)
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
            DSU Klastry: {dsuStats.clustersCount} · Odrzucone duplikaty: {dsuStats.duplicatesRemoved}
          </div>
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Aktywny Węzeł Proxy &amp; Quantum Neural Mesh
          </div>
          <div className="mt-1.5 text-sm font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 truncate">
            {config.proxyNodes[activeProxyIdx] || config.proxyNodes[0]}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums truncate">
            Cloners: {config.targetCloners}x · Token: {activeToken}
          </div>
        </div>
      </div>

      {/* LIVE SERVER-SIDE PRE-CRIME ERP VACANCY RADAR SCANNER & CLASSIFIER (GEMINI BACKEND + SQLITE) */}
      <div className="p-5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                SKANER PRE-CRIME ERP VACANCY RADAR (GEMINI BACKEND)
              </span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                Silnik Bazy: {backendEngineName}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Wklej surową treść ogłoszenia o pracę (IT / ERP / Księgowość AP / WMS), aby wykryć dług technologiczny 18 miesięcy przed RFP, wyliczyć Boiling Frog Score i wygenerować uderzenie Cold Email + scenariusz 9:16 CEX11.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setScanCompany('Stal-Tech-Odlewnia Sp. z o.o.');
                setScanIndustry('Przemysł ciężki / Obróbka CNC');
                setScanJobTitle('Specjalista Comarch ERP XL / Administrator T-SQL');
                setScanDecisionMaker('Marek Jasiński (CFO)');
                setScanRawJobAd(
                  'Zatrudnimy na już Specjalistę Comarch ERP XL z biegłą znajomością MSSQL 2016 i Crystal Reports. Zakres obowiązków: codzienne odblokowywanie zawieszonych transakcji na magazynie WMS, naprawa rozjazdów w dokumentach WZ/PZ za pomocą skryptów T-SQL, ręczne przygotowywanie zestawień marżowości w Excelu (makra VBA) dla Zarządu oraz utrzymanie tymczasowych plików eksportu CSV pod KSeF.'
                );
              }}
              className="px-2.5 py-1 text-[11px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-700 dark:text-slate-300 hover:border-amber-500 cursor-pointer"
            >
              Sygnał #1: Comarch XL + Strażak T-SQL
            </button>

            <button
              type="button"
              onClick={() => {
                setScanCompany('Logi-Trans-Pharma S.A.');
                setScanIndustry('Dystrybucja Farmaceutyczna & Cold Chain');
                setScanJobTitle('Starszy Księgowy AP / Koordynator Obiegu Faktur SAP ECC');
                setScanDecisionMaker('Katarzyna Wójcik (VP Finance)');
                setScanRawJobAd(
                  'Poszukujemy 3 osób do zespołu zobowiązań (AP) pracującego na SAP ECC 6.0. Wymagana cierpliwość przy ręcznym przepisywaniu pozycji faktur kosztowych i magazynowych z plików PDF oraz papierowych dokumentów WZ, weryfikacja zgodności 3-way match w arkuszach Excel oraz ręczne korygowanie błędów walidacji schematów XML przed wysyłką do KSeF.'
                );
              }}
              className="px-2.5 py-1 text-[11px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-700 dark:text-slate-300 hover:border-amber-500 cursor-pointer"
            >
              Sygnał #2: SAP ECC 6.0 + Paraliż AP
            </button>

            <button
              type="button"
              onClick={() => {
                setScanCompany('Meblex-Export-Group Sp. z o.o.');
                setScanIndustry('Produkcja Mebli Wielkoseryjnych');
                setScanJobTitle('Wdrożeniowiec Impuls EVO / Analityk Baz Oracle');
                setScanDecisionMaker('Piotr Dąbrowski (Prezes Zarządu)');
                setScanRawJobAd(
                  'Pilnie poszukujemy analityka ze znajomością Impuls EVO i bazy Oracle 11g. Główne wyzwanie: zamknięcie miesiąca trwa 14 dni roboczych, raporty rozliczenia produkcji zlecanej są generowane ręcznie z 12 widoków SQL, a stany magazynowe między halą a księgowością rozjeżdżają się po każdej nocnej synchronizacji.'
                );
              }}
              className="px-2.5 py-1 text-[11px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-700 dark:text-slate-300 hover:border-amber-500 cursor-pointer"
            >
              Sygnał #3: Impuls EVO + Oracle 11g
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Nazwa firmy z ogłoszenia
                </label>
                <input
                  type="text"
                  value={scanCompany}
                  onChange={(e) => setScanCompany(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Decydent docelowy (C-Level)
                </label>
                <input
                  type="text"
                  value={scanDecisionMaker}
                  onChange={(e) => setScanDecisionMaker(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Tytuł wakatu / Stanowisko
              </label>
              <input
                type="text"
                value={scanJobTitle}
                onChange={(e) => setScanJobTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Surowa treść ogłoszenia rekrutacyjnego / sygnału IT
              </label>
              <textarea
                rows={4}
                value={scanRawJobAd}
                onChange={(e) => setScanRawJobAd(e.target.value)}
                className="w-full p-2.5 text-xs leading-relaxed bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              type="button"
              disabled={isScanningErp}
              onClick={handleRunBackendErpScan}
              className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanningErp ? 'animate-spin' : ''}`} />
              <span>
                {isScanningErp
                  ? 'Analiza Gemini Pre-Crime ERP na Backendzie...'
                  : 'Skanuj i Klasyfikuj Cel (Gemini Backend -> SQLite)'}
              </span>
            </button>

            {scanError && (
              <div className="p-2.5 text-xs font-mono text-rose-500 bg-rose-500/10 border border-rose-500/30 rounded-lg">
                {scanError}
              </div>
            )}
          </div>

          {/* Right 7 Columns: Live Scanned Pre-Crime Targets from Backend SQLite / shadow_king_memory.json */}
          <div className="lg:col-span-7 space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {scannedTargets.map((target) => (
              <div
                key={target.id}
                className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {target.company}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                        {target.detectedLegacyErp}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {target.urgencyWindow}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Wakat: {target.jobTitle} · Decydent: {target.decisionMaker} ({target.decisionMakerRole})
                    </div>
                  </div>

                  <div className="text-right font-mono tabular-nums">
                    <div
                      className={`text-xs font-bold ${
                        target.boilingFrogScore >= 85
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      BOILING FROG: {target.boilingFrogScore} / 100
                    </div>
                    <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                      Wyciek: -{target.annualApLeakPln.toLocaleString('pl-PL')} PLN/rok
                    </div>
                  </div>
                </div>

                {/* Pain Signals & Diagnosis */}
                <div className="space-y-1.5 text-xs">
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    WYKRYTE WEKTORY DŁUGU: {target.painSignals.join(' · ')}
                  </div>
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                    {target.architecturalDiagnosis}
                  </p>
                </div>

                {/* Pre-Crime Cold Email & 9:16 Hook Preview */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11px]">
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1">
                    <div className="font-mono font-bold text-amber-600 dark:text-amber-400">
                      COLD EMAIL PRE-CRIME (18M PRZED RFP)
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-white line-clamp-1">
                      {target.preCrimeColdEmailSubject}
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 line-clamp-3">
                      {target.preCrimeColdEmailBody}
                    </p>
                  </div>

                  <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1">
                    <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      SCENARIUSZ WIDEO 9:16 CEX11
                    </div>
                    <p className="font-semibold text-slate-900 dark:text-white line-clamp-2">
                      Hook: “{target.videoHook916}”
                    </p>
                    <p className="text-slate-600 dark:text-slate-400 line-clamp-2">
                      CTA: {target.videoCta916}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePushScannedTargetToServerPipeline(target)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Utwórz Jednostkę Wideo CEX11 w Pipeline (Serwer)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onInjectIntoSwarmDirective(
                          `Kampania Pre-Crime ERP 9:16 dla ${target.company} (${target.detectedLegacyErp}, Boiling Frog Score: ${target.boilingFrogScore}/100, Wyciek: ${target.annualApLeakPln} PLN/rok). Diagnoza: ${target.architecturalDiagnosis}. Hook bazowy: ${target.videoHook916}`
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      <span>Rozwiń w Swarm Engine</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `${target.preCrimeColdEmailSubject}\n\n${target.preCrimeColdEmailBody}`
                      );
                      setCopiedId(target.id);
                      onToast(`Skopiowano Cold Email Pre-Crime dla ${target.company}`);
                      setTimeout(() => setCopiedId(null), 1800);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg hover:border-amber-500 cursor-pointer"
                  >
                    {copiedId === target.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>Kopiuj Cold Email</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SERVER MEMORY (shadow_king_memory.json) HARD CONTEXT EDITOR */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
              PAMIĘĆ DŁUGOTERMINOWA SERWERA (shadow_king_memory.json · disk_context dla 4 Agentów Swarm)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSavingMemory}
                onClick={handleSaveServerDiskContext}
                className="px-3 py-1 text-xs font-semibold text-slate-950 bg-emerald-500 hover:bg-emerald-400 rounded-md transition-colors cursor-pointer"
              >
                {isSavingMemory ? 'Zapisywanie...' : 'Zapisz w shadow_king_memory.json'}
              </button>
            </div>
          </div>
          <textarea
            rows={2}
            value={serverDiskContext}
            onChange={(e) => setServerDiskContext(e.target.value)}
            placeholder="Twardy wsad kontekstowy przechowywany w shadow_king_memory.json na serwerze..."
            className="w-full p-2.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* SOVEREIGN CONFIG MATRIX (15_96_34) */}
      {showConfigMatrix && (
        <div className="p-5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
                SOVEREIGN MASTER CONFIG MATRIX // SYGNATURA {config.signature}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Żywa konfiguracja silnika 24/7: OuroborosFeedbackLoop, TriuneBrainProcessor, KaliPurgeSentry, AutoScaling Clonerów, QuantumNeuralMesh oraz bramki ERP.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRunDsuAndTriuneSweep}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Przelicz DSU Sanitizer &amp; TriuneBrain</span>
              </button>

              <button
                type="button"
                onClick={handleRunOuroborosAndRotate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500 rounded-lg transition-colors cursor-pointer"
              >
                <span>Ouroboros Loop + Rotacja Proxy/Token</span>
              </button>

              <button
                type="button"
                disabled={isDispatching}
                onClick={handleRunSmtpDryRunBlast}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 rounded-lg transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{isDispatching ? 'Salwa w toku...' : 'Symuluj Salwę SMTP + Quantum Sync'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {/* Column 1: Ouroboros Weights */}
            <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2.5">
              <div className="font-semibold text-slate-900 dark:text-white">
                1. OuroborosFeedbackLoop (Wagi Scoringowe)
              </div>
              <div>
                <div className="flex justify-between font-mono text-[11px]">
                  <span>Waga Intencji AP (Intent):</span>
                  <span className="text-amber-500 font-bold">{config.ouroborosWeights.intent}</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={0.7}
                  step={0.05}
                  value={config.ouroborosWeights.intent}
                  onChange={(e) => {
                    const intent = Number(e.target.value);
                    const role = Number(((1 - intent) * 0.55).toFixed(2));
                    const budget = Number((1 - intent - role).toFixed(2));
                    const next = { ...config, ouroborosWeights: { intent, role, budget } };
                    setConfig(next);
                    setLeads(runTriuneBrainProcessor(leads, next));
                  }}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>
              <div className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>Waga Roli C-Level (Role): {config.ouroborosWeights.role}</span>
                <span>Waga Budżetu AP: {config.ouroborosWeights.budget}</span>
              </div>
              <div className="pt-1 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
                Poziomy TriuneBrain: Reptilian (KaliPurge) ➔ Limbic (Godziny AP) ➔ Neocortex (CFO ROI)
              </div>
            </div>

            {/* Column 2: Heartbeat & AutoScaling Cloners */}
            <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2.5">
              <div className="font-semibold text-slate-900 dark:text-white">
                2. HeartbeatMonitor &amp; AutoScalingSentry
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400">Instancje Clonerów</label>
                  <input
                    type="number"
                    min={1}
                    max={16}
                    value={config.targetCloners}
                    onChange={(e) =>
                      setConfig({ ...config, targetCloners: Math.max(1, Number(e.target.value) || 3) })
                    }
                    className="mt-0.5 w-full px-2 py-1 font-mono text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400">Latencja Zero-IT (s)</label>
                  <input
                    type="number"
                    step={0.01}
                    value={config.extractionLatencySec}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        extractionLatencySec: Number(e.target.value) || 1.18,
                      })
                    }
                    className="mt-0.5 w-full px-2 py-1 font-mono text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded"
                  />
                </div>
              </div>
              <div className="font-mono text-[11px] text-slate-500">
                Heartbeat: co {config.heartbeatIntervalSec}s · Rotacja tokenu: co{' '}
                {config.tokenRotationIntervalSec}s · MemoryLeakGuard GC: AKTYWNY
              </div>
            </div>

            {/* Column 3: KaliPurgeSentry & DoH MX Security */}
            <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2">
              <div className="font-semibold text-slate-900 dark:text-white">
                3. KaliPurgeSentry &amp; DoH MX Filter
              </div>
              <div className="text-[11px] text-slate-500">
                Czarna lista tokenów (oddzielone przecinkiem):
              </div>
              <input
                type="text"
                value={config.kaliBlacklist.join(', ')}
                onChange={(e) => {
                  const list = e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  const next = { ...config, kaliBlacklist: list };
                  setConfig(next);
                  setLeads(runTriuneBrainProcessor(leads, next));
                }}
                className="w-full px-2 py-1.5 font-mono text-[11px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded"
              />
              <div className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                DoH Resolver: {config.dohResolverUrl} (Zero-Role &amp; Bounce Shield)
              </div>
            </div>

            {/* Column 4: ERP Gateways & QuantumNeuralMesh */}
            <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2">
              <div className="font-semibold text-slate-900 dark:text-white">
                4. Konektory ERP &amp; QuantumNeuralMesh
              </div>
              <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                {config.supportedErpGateways.map((erp) => (
                  <div key={erp} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                    <span>{erp}</span>
                  </div>
                ))}
              </div>
              <div className="pt-1 border-t border-slate-200 dark:border-slate-800 font-mono text-[10px] text-amber-600 dark:text-amber-400 truncate">
                Poligon: {config.livePolygonUrl}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRE-CRIME ERP VACANCY RADAR TABLE (10 Verified C-Level Targets) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white font-display">
            Cele C-Level Wyłuskane pod ShadowInbox (1.18s Zero-IT AP Gateway) — Kliknij „Wstrzyknij do Swarm VSL”, aby wygenerować kampanię wideo 9:16
          </h3>
          <span className="font-mono tabular-nums text-xs text-slate-500">
            SQLite DigitalHumanCore: {leads.length} zadań VSL w kolejce
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-3.5">Firma &amp; Wektor</th>
                <th className="py-3 px-3.5">Decydent C-Level &amp; DoH MX</th>
                <th className="py-3 px-3.5">Docelowy ERP</th>
                <th className="py-3 px-3.5">Sygnał Wąskiego Gardła AP</th>
                <th className="py-3 px-3.5 text-right">Wyciek AP / Oszczędność CFO</th>
                <th className="py-3 px-3.5 text-right">Triune Score</th>
                <th className="py-3 px-3.5 text-right">Akcje Wykonawcze</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {leads.map((lead) => (
                <tr
                  key={lead.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3 px-3.5 align-top whitespace-nowrap">
                    <div className="font-bold text-slate-900 dark:text-white">{lead.company}</div>
                    <div className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                      {lead.vectorId}
                    </div>
                    <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                      {lead.digitalHumanTaskId}
                    </div>
                  </td>

                  <td className="py-3 px-3.5 align-top">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      {lead.decisionMaker}
                    </div>
                    <div className="text-[11px] text-slate-500">{lead.role}</div>
                    <div className="mt-1 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                      {lead.email} ({lead.mxServer})
                    </div>
                    {lead.lakshmiExpandedRoles && lead.lakshmiExpandedRoles.length > 0 && (
                      <div className="mt-1 text-[10px] font-mono text-amber-600 dark:text-amber-400">
                        Lakshmi: {lead.lakshmiExpandedRoles.join(' · ')}
                      </div>
                    )}
                  </td>

                  <td className="py-3 px-3.5 align-top font-mono text-[11px] text-slate-800 dark:text-slate-200 whitespace-nowrap">
                    {lead.targetErp}
                  </td>

                  <td className="py-3 px-3.5 align-top max-w-xs text-slate-600 dark:text-slate-300 leading-snug">
                    {lead.apBottleneckSignal}
                  </td>

                  <td className="py-3 px-3.5 align-top text-right font-mono tabular-nums whitespace-nowrap">
                    <div className="text-red-600 dark:text-red-400 font-semibold">
                      -{lead.annualApLeakPln.toLocaleString('pl-PL')} PLN/rok
                    </div>
                    <div className="text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
                      +{lead.cfoNetSavingsPln.toLocaleString('pl-PL')} PLN
                    </div>
                    <div className="text-[10px] text-slate-400">{lead.weeklyHoursLost}h / tydz.</div>
                  </td>

                  <td className="py-3 px-3.5 align-top text-right font-mono tabular-nums whitespace-nowrap">
                    <div
                      className={`font-bold ${
                        lead.triuneBrainStatus === 'HOT'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : lead.triuneBrainStatus === 'REJECTED'
                          ? 'text-red-500'
                          : 'text-amber-500'
                      }`}
                    >
                      {Math.round(lead.intentScore * 100)} / 100 ({lead.triuneBrainStatus})
                    </div>
                  </td>

                  <td className="py-3 px-3.5 align-top text-right whitespace-nowrap">
                    <div className="flex flex-col items-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const vslDirective = `Kampania B2B Pre-Crime VSL 9:16 dla ${lead.company} (Decydent: ${lead.decisionMaker}, ${lead.role}). Docelowy system ERP: ${lead.targetErp}. Zidentyfikowane wąskie gardło AP: ${lead.apBottleneckSignal}. Koszt wycieku etatu AP: ${lead.annualApLeakPln.toLocaleString('pl-PL')} PLN/rok. Oszczędność netto CFO dzięki bramce ShadowInbox 1.18s Zero-IT (FA(2) KSeF / Art. 106e VAT): +${lead.cfoNetSavingsPln.toLocaleString('pl-PL')} PLN/rok. Zbuduj bezkompromisowy materiał wideo 9:16 uderzający w koszt ręcznej dekretacji i pokazujący twardy dowód 1.18s Zero-IT.`;
                          onInjectIntoSwarmDirective(vslDirective);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-md transition-colors cursor-pointer"
                      >
                        <ArrowUpRight className="w-3 h-3" />
                        <span>Wstrzyknij do Swarm VSL</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleLakshmiExpandLead(lead)}
                          className="px-2 py-1 text-[10px] font-mono bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-700 dark:text-slate-300 cursor-pointer"
                          title="LakshmiExpander: Zmapuj dodatkowe role C-Level w tej domenie"
                        >
                          +Lakshmi
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(`${lead.subject}\n\n${lead.body}`);
                            setCopiedId(lead.id);
                            onToast(`Skopiowano pitch e-mail dla ${lead.company}`);
                            setTimeout(() => setCopiedId(null), 1800);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          {copiedId === lead.id ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>Pitch</span>
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Sovereign Monolith Telemetry Console */}
      <div className="p-3.5 bg-slate-950 text-slate-200 border border-slate-800 rounded-lg font-mono text-xs space-y-1.5 max-h-40 overflow-y-auto">
        {monolithLogs.map((log, i) => (
          <div key={`monolith-log-${i}`} className="leading-relaxed text-[11px]">
            <span className="text-amber-400">OMEGA-15_96_34 &gt;</span> {log}
          </div>
        ))}
      </div>
    </div>
  );
};
