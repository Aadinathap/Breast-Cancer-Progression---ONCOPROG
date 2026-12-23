import { useState } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PredictionResult } from '../engine/types';

interface RiskAnalyticsChartsProps {
  result: PredictionResult;
}

type ImportanceView = 'global' | 'patient';

export function RiskAnalyticsCharts({ result }: RiskAnalyticsChartsProps) {
  const [importanceView, setImportanceView] = useState<ImportanceView>('global');
  const [trajectoryView, setTrajectoryView] = useState<'recurrence' | 'survival' | 'hazard'>(
    'recurrence'
  );

  // Format data for Recurrence Probability / Survival / Hazard chart
  const curveData = [
    {
      label: 'D99',
      recurrence: 0,
      survival: 100,
      baselineRec: 0,
      baselineSurv: 100,
      ciRange: [0, 0] as [number, number],
      hazard: 0,
      weight: 0,
    },
    ...result.intervals.map((iv) => ({
      label: iv.label,
      recurrence: Number((iv.recurrenceProbAtEnd * 100).toFixed(1)),
      survival: Number((iv.survivalAtEnd * 100).toFixed(1)),
      baselineRec: Number((iv.baselineRecurrenceProbAtEnd * 100).toFixed(1)),
      baselineSurv: Number((iv.baselineSurvivalAtEnd * 100).toFixed(1)),
      ciRange: [
        Number((iv.recurrenceLowCi * 100).toFixed(1)),
        Number((iv.recurrenceHighCi * 100).toFixed(1)),
      ] as [number, number],
      hazard: Number((iv.intervalHazard * 100).toFixed(1)),
      weight: iv.weight,
    })),
  ];

  // Format data for Feature Importance horizontal bar chart
  const importanceData = result.featureImportances.map((item) => ({
    name: item.label,
    domain: item.domain,
    importance: item.importance,
    patientImpact: Number(item.patientImpact.toFixed(3)),
  }));

  const conf = result.confidence;
  const confTone =
    conf.confidenceLabel === 'High'
      ? 'text-emerald-700'
      : conf.confidenceLabel === 'Moderate'
      ? 'text-blue-700'
      : 'text-amber-700';

  return (
    <div className="space-y-5">
      {/* Model Confidence Metrics Panel */}
      <section className="bg-surface border border-hairline rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 border-b border-hairline">
          <div>
            <h3 className="text-base font-semibold text-ink">Model confidence metrics</h3>
            <p className="text-xs text-ink-faint mt-0.5">
              Cross-ensemble dispersion and calibrated uncertainty bounds
            </p>
          </div>
          <span className={`text-xs font-semibold ${confTone}`}>
            {conf.confidenceLabel} agreement · {conf.agreementScore}/100
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-4 text-xs">
          <div>
            <span className="text-ink-faint block">Ensemble agreement</span>
            <span className="text-xl font-mono font-semibold tabular-nums text-ink mt-0.5 block">
              {conf.agreementScore}
              <span className="text-xs font-normal text-ink-faint ml-1">/ 100</span>
            </span>
            <span className="text-[11px] text-ink-faint">7 survival heads</span>
          </div>

          <div>
            <span className="text-ink-faint block">Cross-head std. dev.</span>
            <span className="text-xl font-mono font-semibold tabular-nums text-ink mt-0.5 block">
              ±{conf.subModelStdPct.toFixed(1)}
              <span className="text-xs font-normal text-ink-faint ml-1">pts</span>
            </span>
            <span className="text-[11px] text-ink-faint font-mono tabular-nums">
              Range {conf.subModelRangePct.toFixed(1)} pts
            </span>
          </div>

          <div>
            <span className="text-ink-faint block">1-year 95% CI</span>
            <span className="text-xl font-mono font-semibold tabular-nums text-ink mt-0.5 block">
              {(conf.ci1yLow * 100).toFixed(0)}–{(conf.ci1yHigh * 100).toFixed(0)}
              <span className="text-xs font-normal text-ink-faint ml-0.5">%</span>
            </span>
            <span className="text-[11px] text-ink-faint font-mono tabular-nums">
              ±{conf.ciHalfWidth1yPct.toFixed(1)}% margin
            </span>
          </div>

          <div>
            <span className="text-ink-faint block">Domain coverage</span>
            <span className="text-xl font-mono font-semibold tabular-nums text-ink mt-0.5 block">
              {conf.inputCompletenessPct}
              <span className="text-xs font-normal text-ink-faint ml-0.5">%</span>
            </span>
            <span className="text-[11px] text-ink-faint">
              Core {(conf.coreTriumvirateShare * 100).toFixed(0)}% weight
            </span>
          </div>
        </div>
      </section>

      {/* Recharts 1: Recurrence Probability Over Time */}
      <section className="bg-surface border border-hairline rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-ink">
              Recurrence probability over time (Day 99 onward)
            </h3>
            <p className="text-xs text-ink-faint mt-0.5">
              Interactive Recharts curve with 95% confidence band · {result.cohortName}
            </p>
          </div>

          <div
            className="inline-flex items-center p-0.5 bg-surface-subtle rounded-md border border-hairline self-start sm:self-auto"
            role="tablist"
            aria-label="Trajectory chart view"
          >
            {([
              { id: 'recurrence', label: 'Recurrence %' },
              { id: 'survival', label: 'Survival S(t)' },
              { id: 'hazard', label: 'Interval Hazard' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={trajectoryView === tab.id}
                onClick={() => setTrajectoryView(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  trajectoryView === tab.id
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full h-[290px]">
          <ResponsiveContainer width="100%" height="100%">
            {trajectoryView === 'hazard' ? (
              <BarChart
                data={curveData.slice(1)}
                margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'IBM Plex Mono' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono',
                  }}
                  formatter={(value: unknown) => [`${Number(value).toFixed(1)}%`, 'Interval hazard h(t)']}
                />
                <Bar dataKey="hazard" radius={[3, 3, 0, 0]} fill="#1d4ed8" fillOpacity={0.85} />
              </BarChart>
            ) : (
              <ComposedChart
                data={curveData}
                margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'IBM Plex Mono' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown, name: unknown) => {
                    if (Array.isArray(value)) {
                      return [`${value[0]}% – ${value[1]}%`, '95% CI band'];
                    }
                    const label =
                      name === 'recurrence'
                        ? 'Patient recurrence'
                        : name === 'survival'
                        ? 'Patient PFS S(t)'
                        : name === 'baselineRec'
                        ? 'Reference baseline'
                        : 'Reference PFS';
                    return [`${Number(value).toFixed(1)}%`, label];
                  }}
                />
                {trajectoryView === 'recurrence' && (
                  <>
                    <Area
                      type="monotone"
                      dataKey="ciRange"
                      stroke="none"
                      fill="#1d4ed8"
                      fillOpacity={0.12}
                    />
                    <Line
                      type="monotone"
                      dataKey="baselineRec"
                      stroke="#94a3b8"
                      strokeWidth={1.75}
                      strokeDasharray="4 4"
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="recurrence"
                      stroke="#1d4ed8"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#ffffff', stroke: '#1d4ed8', strokeWidth: 2 }}
                      activeDot={{ r: 5.5, fill: '#1d4ed8' }}
                    />
                  </>
                )}
                {trajectoryView === 'survival' && (
                  <>
                    <ReferenceLine
                      y={50}
                      stroke="#64748b"
                      strokeDasharray="3 3"
                      label={{
                        value: 'Median PFS (50%)',
                        position: 'insideTopRight',
                        fill: '#64748b',
                        fontSize: 10,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="baselineSurv"
                      stroke="#94a3b8"
                      strokeWidth={1.75}
                      strokeDasharray="4 4"
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="survival"
                      stroke="#0f172a"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#ffffff', stroke: '#0f172a', strokeWidth: 2 }}
                      activeDot={{ r: 5.5, fill: '#0f172a' }}
                    />
                  </>
                )}
              </ComposedChart>
            )}
          </ResponsiveContainer>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-[11px] text-ink-faint mt-2 pt-2 border-t border-hairline/60">
          {trajectoryView === 'recurrence' && (
            <>
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-0.5 bg-accent inline-block" aria-hidden="true" />
                Patient recurrence probability
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-2.5 bg-accent/15 inline-block rounded-xs" aria-hidden="true" />
                95% confidence band
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-4 border-t border-dashed border-slate-400 inline-block" aria-hidden="true" />
                Reference cohort baseline
              </span>
            </>
          )}
          {trajectoryView === 'survival' && (
            <>
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-0.5 bg-ink inline-block" aria-hidden="true" />
                Patient PFS S(t)
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-4 border-t border-dashed border-slate-400 inline-block" aria-hidden="true" />
                Reference cohort S(t)
              </span>
            </>
          )}
          {trajectoryView === 'hazard' && (
            <span>
              Conditional interval failure rate across the exact 8 discrete-time edges post-Day 99.
            </span>
          )}
        </div>
      </section>

      {/* Recharts 2 & 3: Patient Risk Factors Radar + Feature Importance Bar */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Patient Risk Factors Radar */}
        <section className="bg-surface border border-hairline rounded-lg p-5">
          <div className="mb-3">
            <h3 className="text-base font-semibold text-ink">Patient risk factor profile</h3>
            <p className="text-xs text-ink-faint mt-0.5">
              Normalized severity (0–100) across 6 clinical domains vs cohort baseline
            </p>
          </div>

          <div className="w-full h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={result.domainRiskFactors} outerRadius="72%">
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis
                  dataKey="domain"
                  tick={{ fontSize: 10.5, fill: '#334155', fontFamily: 'IBM Plex Sans' }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 100]}
                  tick={{ fontSize: 9, fill: '#94a3b8' }}
                  axisLine={false}
                />
                <Radar
                  name="Reference baseline"
                  dataKey="baseline"
                  stroke="#94a3b8"
                  fill="#94a3b8"
                  fillOpacity={0.12}
                  strokeDasharray="3 3"
                />
                <Radar
                  name="Active patient"
                  dataKey="score"
                  stroke="#1d4ed8"
                  fill="#1d4ed8"
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] pt-2 border-t border-hairline/70">
            {result.domainRiskFactors.map((d) => (
              <div key={d.domain} className="flex items-center justify-between gap-2">
                <span className="text-ink-muted truncate">{d.domain}</span>
                <span className="font-mono tabular-nums font-medium text-ink shrink-0">
                  {d.score}/100
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Feature Importance / Patient Impact Horizontal BarChart */}
        <section className="bg-surface border border-hairline rounded-lg p-5 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="text-base font-semibold text-ink">
                {importanceView === 'global'
                  ? 'ML model feature importance'
                  : 'Patient signed risk impact'}
              </h3>
              <p className="text-xs text-ink-faint mt-0.5">
                {importanceView === 'global'
                  ? 'Relative global weight across ensemble families (0–100)'
                  : 'Log-hazard Δ (+ increases risk, − protective)'}
              </p>
            </div>
            <div className="inline-flex items-center p-0.5 bg-surface-subtle rounded-md border border-hairline self-start shrink-0">
              <button
                type="button"
                onClick={() => setImportanceView('global')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded whitespace-nowrap transition-colors cursor-pointer ${
                  importanceView === 'global'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Global
              </button>
              <button
                type="button"
                onClick={() => setImportanceView('patient')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded whitespace-nowrap transition-colors cursor-pointer ${
                  importanceView === 'patient'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                This patient
              </button>
            </div>
          </div>

          <div className="w-full h-[300px] flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={importanceData}
                layout="vertical"
                margin={{ top: 4, right: 18, left: 6, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  domain={importanceView === 'global' ? [0, 100] : ['auto', 'auto']}
                  tick={{ fontSize: 10.5, fill: '#64748b', fontFamily: 'IBM Plex Mono' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={132}
                  tick={{ fontSize: 10.5, fill: '#334155', fontFamily: 'IBM Plex Sans' }}
                  axisLine={false}
                  tickLine={false}
                />
                {importanceView === 'patient' && (
                  <ReferenceLine x={0} stroke="#64748b" strokeWidth={1} />
                )}
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono',
                  }}
                  formatter={(value: unknown) =>
                    importanceView === 'global'
                      ? [`${Number(value)} / 100`, 'Relative importance']
                      : [
                          `${Number(value) >= 0 ? '+' : ''}${Number(value).toFixed(3)}`,
                          'Log-hazard Δ',
                        ]
                  }
                />
                {importanceView === 'global' ? (
                  <Bar dataKey="importance" fill="#1d4ed8" radius={[0, 3, 3, 0]} barSize={14} />
                ) : (
                  <Bar dataKey="patientImpact" radius={[2, 2, 2, 2]} barSize={14}>
                    {importanceData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={
                          entry.patientImpact > 0.004
                            ? '#e11d48'
                            : entry.patientImpact < -0.004
                            ? '#059669'
                            : '#94a3b8'
                        }
                      />
                    ))}
                  </Bar>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
