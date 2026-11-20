import React, { useState, useMemo, useRef, useEffect } from 'react';
import * as d3 from 'd3';

export type ChartMetricType = 'reach' | 'clicks' | 'revenue';

export interface D3ReachProjectionChartProps {
  videosPerWeek: number;
  avgViewsPerVideo: number;
  ctrPercent: number;
  offerValuePLN: number;
  isDark: boolean;
}

interface ProjectionPoint {
  week: number;
  totalVideos: number;
  linearReach: number;
  compoundReach: number;
  linearClicks: number;
  compoundClicks: number;
  linearRevenue: number;
  compoundRevenue: number;
}

export const D3ReachProjectionChart: React.FC<D3ReachProjectionChartProps> = ({
  videosPerWeek,
  avgViewsPerVideo,
  ctrPercent,
  offerValuePLN,
  isDark,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(820);
  const [horizonWeeks, setHorizonWeeks] = useState<12 | 24>(12);
  const [metric, setMetric] = useState<ChartMetricType>('reach');
  const [compoundBoostPct, setCompoundBoostPct] = useState<number>(6.5);
  const [hoveredWeekIndex, setHoveredWeekIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry && entry.contentRect.width > 260) {
        setContainerWidth(Math.floor(entry.contentRect.width));
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Build time-series projection data
  const series = useMemo<ProjectionPoint[]>(() => {
    const points: ProjectionPoint[] = [];
    const conversionRate = 0.035; // 3.5% landing conversion
    const weeklyGrowthFactor = 1 + compoundBoostPct / 100;

    let cumulativeCompoundReach = 0;

    for (let w = 1; w <= horizonWeeks; w++) {
      const totalVideos = w * videosPerWeek;
      const weeklyBaseReach = videosPerWeek * avgViewsPerVideo;
      const linearReach = Math.round(w * weeklyBaseReach);

      // Compound algorithmic snowball effect based on publishing cadence + retention synergy
      const cadenceMultiplier = 1 + Math.min(0.35, (videosPerWeek / 30) * 0.25);
      const thisWeekCompound =
        weeklyBaseReach * Math.pow(weeklyGrowthFactor, (w - 1) * 0.55) * cadenceMultiplier;
      cumulativeCompoundReach += thisWeekCompound;
      const compoundReach = Math.round(cumulativeCompoundReach);

      const linearClicks = Math.round(linearReach * (ctrPercent / 100));
      const compoundClicks = Math.round(compoundReach * (ctrPercent / 100));

      const linearRevenue = Math.round(linearClicks * conversionRate * offerValuePLN);
      const compoundRevenue = Math.round(compoundClicks * conversionRate * offerValuePLN);

      points.push({
        week: w,
        totalVideos,
        linearReach,
        compoundReach,
        linearClicks,
        compoundClicks,
        linearRevenue,
        compoundRevenue,
      });
    }
    return points;
  }, [videosPerWeek, avgViewsPerVideo, ctrPercent, offerValuePLN, horizonWeeks, compoundBoostPct]);

  const getLinearValue = (p: ProjectionPoint): number => {
    if (metric === 'clicks') return p.linearClicks;
    if (metric === 'revenue') return p.linearRevenue;
    return p.linearReach;
  };

  const getCompoundValue = (p: ProjectionPoint): number => {
    if (metric === 'clicks') return p.compoundClicks;
    if (metric === 'revenue') return p.compoundRevenue;
    return p.compoundReach;
  };

  const formatMetricValue = (val: number): string => {
    if (metric === 'revenue') {
      return `${val.toLocaleString('pl-PL')} PLN`;
    }
    if (metric === 'clicks') {
      return `${val.toLocaleString('pl-PL')} wizyt`;
    }
    return `${val.toLocaleString('pl-PL')} wyśw.`;
  };

  const formatCompactTick = (val: number): string => {
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
    if (val >= 1_000) return `${(val / 1_000).toFixed(0)}k`;
    return String(val);
  };

  // D3 dimensions & scales
  const height = 340;
  const margin = { top: 20, right: 24, bottom: 36, left: 64 };
  const innerWidth = Math.max(200, containerWidth - margin.left - margin.right);
  const innerHeight = height - margin.top - margin.bottom;

  const xScale = useMemo(() => {
    return d3.scaleLinear().domain([1, horizonWeeks]).range([0, innerWidth]);
  }, [horizonWeeks, innerWidth]);

  const yMax = useMemo(() => {
    const maxVal = d3.max(series, (d) => Math.max(getLinearValue(d), getCompoundValue(d))) || 1000;
    return maxVal * 1.1;
  }, [series, metric]);

  const yScale = useMemo(() => {
    return d3.scaleLinear().domain([0, yMax]).nice().range([innerHeight, 0]);
  }, [yMax, innerHeight]);

  // D3 Line and Area generators
  const compoundLinePath = useMemo(() => {
    const lineGen = d3
      .line<ProjectionPoint>()
      .x((d) => xScale(d.week))
      .y((d) => yScale(getCompoundValue(d)))
      .curve(d3.curveMonotoneX);
    return lineGen(series) || '';
  }, [series, xScale, yScale, metric]);

  const compoundAreaPath = useMemo(() => {
    const areaGen = d3
      .area<ProjectionPoint>()
      .x((d) => xScale(d.week))
      .y0(innerHeight)
      .y1((d) => yScale(getCompoundValue(d)))
      .curve(d3.curveMonotoneX);
    return areaGen(series) || '';
  }, [series, xScale, yScale, innerHeight, metric]);

  const linearLinePath = useMemo(() => {
    const lineGen = d3
      .line<ProjectionPoint>()
      .x((d) => xScale(d.week))
      .y((d) => yScale(getLinearValue(d)))
      .curve(d3.curveMonotoneX);
    return lineGen(series) || '';
  }, [series, xScale, yScale, metric]);

  const xTicks = useMemo(() => {
    return xScale.ticks(horizonWeeks === 12 ? 12 : 12);
  }, [xScale, horizonWeeks]);

  const yTicks = useMemo(() => {
    return yScale.ticks(5);
  }, [yScale]);

  const handleMouseMove = (e: React.MouseEvent<SVGRectElement>) => {
    const [mx] = d3.pointer(e);
    const hoveredWeek = xScale.invert(mx);
    const bisect = d3.bisector((d: ProjectionPoint) => d.week).center;
    const idx = bisect(series, hoveredWeek);
    setHoveredWeekIndex(Math.max(0, Math.min(series.length - 1, idx)));
  };

  const activePoint =
    hoveredWeekIndex !== null ? series[hoveredWeekIndex] : series[series.length - 1];
  const activeLinearVal = activePoint ? getLinearValue(activePoint) : 0;
  const activeCompoundVal = activePoint ? getCompoundValue(activePoint) : 0;
  const activeDeltaPct =
    activeLinearVal > 0
      ? (((activeCompoundVal - activeLinearVal) / activeLinearVal) * 100).toFixed(1)
      : '0.0';

  const gridStroke = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)';
  const axisTextColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
              Silnik Wizualizacji D3.js
            </span>
            <span aria-hidden="true">·</span>
            <span>Modelowanie Liniowe vs. Akumulacja Algorytmiczna</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{videosPerWeek} wideo/tydz.</span>
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-white font-display">
            Trajektoria Skalowania Zasięgów i Konwersji w Czasie
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Metric Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setMetric('reach')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                metric === 'reach'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Zasięg (Wyśw.)
            </button>
            <button
              type="button"
              onClick={() => setMetric('clicks')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                metric === 'clicks'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Ruch (CTR)
            </button>
            <button
              type="button"
              onClick={() => setMetric('revenue')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                metric === 'revenue'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Przychód (PLN)
            </button>
          </div>

          {/* Time Horizon Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setHorizonWeeks(12)}
              className={`px-3 py-1.5 text-xs font-mono tabular-nums font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                horizonWeeks === 12
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              12 Tygodni
            </button>
            <button
              type="button"
              onClick={() => setHorizonWeeks(24)}
              className={`px-3 py-1.5 text-xs font-mono tabular-nums font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                horizonWeeks === 24
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              24 Tygodnie
            </button>
          </div>
        </div>
      </div>

      {/* Live Inspection Telemetry Strip + Compound Boost Slider */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs">
        <div>
          <span className="text-slate-500 dark:text-slate-400">
            Punkt inspekcji ({hoveredWeekIndex !== null ? 'Kursorem' : 'Koniec okresu'})
          </span>
          <div className="mt-1 font-mono tabular-nums font-bold text-slate-900 dark:text-white text-sm">
            Tydzień {activePoint?.week} · {activePoint?.totalVideos} opublikowanych wideo
          </div>
        </div>

        <div>
          <span className="text-slate-500 dark:text-slate-400">
            Wzrost Skumulowany (CEX11 Snowball)
          </span>
          <div className="mt-1 font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400 text-sm">
            {formatMetricValue(activeCompoundVal)}
          </div>
        </div>

        <div>
          <span className="text-slate-500 dark:text-slate-400">
            Wzrost Liniowy (Bez akumulacji)
          </span>
          <div className="mt-1 font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300 text-sm">
            {formatMetricValue(activeLinearVal)}{' '}
            <span className="text-emerald-600 dark:text-emerald-400">
              (+{activeDeltaPct}% premii skali)
            </span>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-slate-500 dark:text-slate-400">
              Mnożnik retencji / wiralności
            </label>
            <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
              +{compoundBoostPct.toFixed(1)}% / tydz.
            </span>
          </div>
          <input
            type="range"
            min={1.0}
            max={15.0}
            step={0.5}
            value={compoundBoostPct}
            onChange={(e) => setCompoundBoostPct(Number(e.target.value))}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </div>
      </div>

      {/* Responsive D3 SVG Canvas */}
      <div ref={containerRef} className="w-full overflow-hidden">
        <svg
          width={containerWidth}
          height={height}
          className="select-none overflow-visible"
          role="img"
          aria-label="Wykres liniowy D3 prognozowanego wzrostu zasięgów i przychodów"
        >
          <defs>
            <linearGradient id="cex11-d3-area-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity={isDark ? 0.34 : 0.25} />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.0} />
            </linearGradient>
          </defs>

          <g transform={`translate(${margin.left},${margin.top})`}>
            {/* Horizontal Y Grid Lines & Labels */}
            {yTicks.map((tickVal) => {
              const y = yScale(tickVal);
              return (
                <g key={`y-tick-${tickVal}`} transform={`translate(0,${y})`}>
                  <line
                    x1={0}
                    x2={innerWidth}
                    y1={0}
                    y2={0}
                    stroke={gridStroke}
                    strokeDasharray="3 3"
                  />
                  <text
                    x={-10}
                    y={4}
                    textAnchor="end"
                    fill={axisTextColor}
                    className="text-[11px] font-mono tabular-nums"
                  >
                    {formatCompactTick(tickVal)}
                  </text>
                </g>
              );
            })}

            {/* X Axis Ticks & Labels */}
            {xTicks.map((weekTick) => {
              const x = xScale(weekTick);
              return (
                <g key={`x-tick-${weekTick}`} transform={`translate(${x},${innerHeight})`}>
                  <line y1={0} y2={5} stroke={gridStroke} />
                  <text
                    y={20}
                    textAnchor="middle"
                    fill={axisTextColor}
                    className="text-[11px] font-mono tabular-nums"
                  >
                    T{weekTick}
                  </text>
                </g>
              );
            })}

            {/* Compound Area Fill */}
            <path d={compoundAreaPath} fill="url(#cex11-d3-area-grad)" />

            {/* Linear Baseline Curve (Dashed) */}
            <path
              d={linearLinePath}
              fill="none"
              stroke={isDark ? '#64748b' : '#94a3b8'}
              strokeWidth={2}
              strokeDasharray="6 4"
            />

            {/* Compound Algorithmic Curve (Solid Amber) */}
            <path
              d={compoundLinePath}
              fill="none"
              stroke="#f59e0b"
              strokeWidth={2.75}
              strokeLinecap="round"
            />

            {/* Data Nodes on Compound Curve */}
            {series.map((pt, idx) => {
              const cx = xScale(pt.week);
              const cy = yScale(getCompoundValue(pt));
              const isHighlighted =
                hoveredWeekIndex === idx ||
                (hoveredWeekIndex === null && idx === series.length - 1);
              return (
                <circle
                  key={`node-${pt.week}`}
                  cx={cx}
                  cy={cy}
                  r={isHighlighted ? 5 : 2.75}
                  fill={isHighlighted ? '#f59e0b' : isDark ? '#0f172a' : '#ffffff'}
                  stroke="#f59e0b"
                  strokeWidth={2}
                />
              );
            })}

            {/* Active Crosshair Inspection Vertical Guide */}
            {activePoint && (
              <g transform={`translate(${xScale(activePoint.week)},0)`}>
                <line
                  y1={0}
                  y2={innerHeight}
                  stroke="#f59e0b"
                  strokeWidth={1}
                  strokeDasharray="2 2"
                  opacity={0.75}
                />
                <circle
                  cx={0}
                  cy={yScale(activeLinearVal)}
                  r={4}
                  fill={isDark ? '#64748b' : '#94a3b8'}
                  stroke={isDark ? '#0f172a' : '#ffffff'}
                  strokeWidth={1.5}
                />
              </g>
            )}

            {/* Transparent Pointer Capture Layer */}
            <rect
              width={innerWidth}
              height={innerHeight}
              fill="transparent"
              className="cursor-crosshair"
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setHoveredWeekIndex(null)}
            />
          </g>
        </svg>
      </div>

      {/* Legend Footer (Zero-Pill clean unboxed typography) */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex items-center gap-2">
            <span className="inline-block w-4 h-0.5 bg-amber-500" />
            <span className="font-medium text-slate-800 dark:text-slate-200">
              Krzywa Skumulowana (Efekt algorytmiczny + retencja 3s)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-4 h-0.5 border-b-2 border-dashed border-slate-400" />
            <span>Krzywa Bazowa (Wzrost czysto liniowy)</span>
          </div>
        </div>
        <span className="font-mono tabular-nums">
          Najedź kursorem na wykres, aby porównać dowolny tydzień T1–T{horizonWeeks}
        </span>
      </div>
    </div>
  );
};
