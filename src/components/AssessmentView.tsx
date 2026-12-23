import { useState } from 'react';
import { ArrowRight, Download, Trash2 } from 'lucide-react';
import { PRESET_PROFILES } from '../engine/presets';
import type { PatientProfile, PredictionResult, RiskTier, SavedAssessment } from '../engine/types';
import { EnsembleWeightsChart } from './EnsembleWeightsChart';
import { PatientInputPanel } from './PatientInputPanel';
import { RiskAnalyticsCharts } from './RiskAnalyticsCharts';

interface AssessmentViewProps {
  patient: PatientProfile;
  result: PredictionResult;
  savedList: SavedAssessment[];
  onChangePatient: (patch: Partial<PatientProfile>) => void;
  onLoadPatient: (p: PatientProfile) => void;
  onResetPatient: () => void;
  onSaveAssessment: () => void;
  onDeleteSaved: (index: number) => void;
  onOpenTreatmentPlan: () => void;
  onDownloadPdf: () => void;
}

const TIER_STYLES: Record<RiskTier, { color: string; symbol: string; note: string }> = {
  Low: { color: 'text-emerald-700', symbol: '●', note: 'Favorable trajectory' },
  Moderate: { color: 'text-blue-700', symbol: '◆', note: 'Standard vigilance' },
  High: { color: 'text-amber-700', symbol: '▲', note: 'Close surveillance' },
  'Very High': { color: 'text-rose-700', symbol: '■', note: 'Accelerated review' },
};

type HorizonKey = '1y' | '2y' | '5y';

export function AssessmentView({
  patient,
  result,
  savedList,
  onChangePatient,
  onLoadPatient,
  onResetPatient,
  onSaveAssessment,
  onDeleteSaved,
  onOpenTreatmentPlan,
  onDownloadPdf,
}: AssessmentViewProps) {
  const [horizon, setHorizon] = useState<HorizonKey>('1y');
  const tierMeta = TIER_STYLES[result.riskTier];

  const probByHorizon =
    horizon === '1y'
      ? { value: result.prob365d, label: '1-year (Day 365)' }
      : horizon === '2y'
      ? { value: result.prob730d, label: '2-year (Day 730)' }
      : { value: result.prob1825d, label: '5-year (Day 1825)' };

  const f = result.features;

  return (
    <div className="space-y-6">
      {/* Intro & Preset Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-hairline">
        <div className="max-w-2xl">
          <p className="text-xs text-ink-faint mb-1.5">
            Landmark Day 99 · Cohort-routed ensemble · Research decision support
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink text-balance">
            Breast cancer progression prediction
          </h1>
          <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">
            Adjust patient demographics, tumor stage, receptor profile, prior systemic care,
            vitals, ECG, and quality-of-life parameters to evaluate progression probability
            and tailored treatment considerations.
          </p>
        </div>

        <div className="flex flex-col items-start lg:items-end gap-1.5 shrink-0">
          <span className="text-[11px] text-ink-faint">Load clinical preset</span>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_PROFILES.map((preset) => {
              const isSelected = patient.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onLoadPatient(preset)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-ink text-white border-ink'
                      : 'bg-surface text-ink-muted border-hairline hover:border-hairline-strong hover:text-ink'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Asymmetric Split Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 xl:col-span-4 lg:sticky lg:top-20">
          <PatientInputPanel
            patient={patient}
            onChange={onChangePatient}
            onReset={onResetPatient}
            onSave={onSaveAssessment}
          />
        </div>

        <div className="lg:col-span-8 xl:col-span-8 space-y-5 min-w-0">
          {/* Primary Readout Strip */}
          <section className="bg-surface border border-hairline rounded-lg p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-hairline">
              <div className="text-xs text-ink-faint">
                Active profile <span className="font-mono text-ink font-medium">{patient.id}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>{result.cohortName}</span>
              </div>

              <div className="inline-flex items-center p-0.5 bg-surface-subtle rounded-md border border-hairline self-start sm:self-auto">
                {(['1y', '2y', '5y'] as const).map((hk) => (
                  <button
                    key={hk}
                    type="button"
                    onClick={() => setHorizon(hk)}
                    className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors cursor-pointer ${
                      horizon === hk
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {hk === '1y' ? '1-Yr' : hk === '2y' ? '2-Yr' : '5-Yr'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-4">
              <div>
                <div className="text-xs text-ink-faint mb-1">Progression probability</div>
                <div className="text-3xl font-mono font-semibold tabular-nums text-ink tracking-tight">
                  {(probByHorizon.value * 100).toFixed(1)}
                  <span className="text-sm font-normal text-ink-faint ml-0.5">%</span>
                </div>
                <div className="text-[11px] text-ink-faint mt-1">{probByHorizon.label}</div>
              </div>

              <div>
                <div className="text-xs text-ink-faint mb-1">Risk tier & percentile</div>
                <div className={`text-xl font-semibold flex items-center gap-1.5 ${tierMeta.color}`}>
                  <span className="text-xs" aria-hidden="true">{tierMeta.symbol}</span>
                  <span>{result.riskTier}</span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-ink-faint mt-1">
                  {(result.riskPercentile * 100).toFixed(0)}th pct · rank {result.riskPercentile.toFixed(2)}
                </div>
              </div>

              <div>
                <div className="text-xs text-ink-faint mb-1">Est. median PFS</div>
                <div className="text-2xl font-mono font-semibold tabular-nums text-ink tracking-tight">
                  {result.medianPfsReached
                    ? (result.medianPfsDays / 30.4).toFixed(1)
                    : '72+'}
                  <span className="text-xs font-normal text-ink-faint ml-1">mo</span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-ink-faint mt-1">
                  {result.medianPfsReached ? `~${result.medianPfsDays} d post-D99` : 'Not reached (>5 yr)'}
                </div>
              </div>

              <div className="flex flex-col justify-between">
                <div>
                  <div className="text-xs text-ink-faint mb-1">Log-hazard index</div>
                  <div className="text-2xl font-mono font-semibold tabular-nums text-ink tracking-tight">
                    {result.totalLogHazard >= 0 ? '+' : ''}
                    {result.totalLogHazard.toFixed(2)}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onOpenTreatmentPlan}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:text-accent-hover transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Treatment plan
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onDownloadPdf}
                    className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    PDF
                  </button>
                </div>
              </div>
            </div>

            {/* Secondary Engineered Biomarker Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-4 border-t border-hairline text-xs">
              <div>
                <span className="text-ink-faint block">Disease burden</span>
                <span className="font-mono text-ink font-medium">
                  {f.isBoneOnly ? 'Bone-only' : `${f.nMeta} sites (${f.visceralCount} visc.)`}
                </span>
              </div>
              <div>
                <span className="text-ink-faint block">Endocrine resistance</span>
                <span
                  className={`font-medium ${
                    f.endoResistance ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {f.endoResistance ? 'Active risk flag' : 'None flagged'}
                </span>
              </div>
              <div>
                <span className="text-ink-faint block">Global QoL reserve</span>
                <span className="font-mono tabular-nums text-ink font-medium">
                  {f.qGlobalReserve.toFixed(1)} pts
                </span>
              </div>
              <div>
                <span className="text-ink-faint block">QTcF · Shock Index</span>
                <span
                  className={`font-mono tabular-nums font-medium ${
                    f.qtcfGt480 ? 'text-rose-700' : f.qtcfGe450 ? 'text-amber-700' : 'text-ink'
                  }`}
                >
                  {f.qtcfClipped.toFixed(0)} ms · {f.shockIndex.toFixed(2)}
                </span>
              </div>
            </div>
          </section>

          {/* Recharts Analytics Suite: Confidence, Recurrence Curve, Risk Factor Radar & Feature Importance */}
          <RiskAnalyticsCharts result={result} />

          {/* Cohort-Routed Ensemble Weights */}
          <EnsembleWeightsChart subModels={result.subModels} studyType={patient.studyType} />

          {/* Saved Assessments Comparison Table */}
          <section className="bg-surface border border-hairline rounded-lg p-5">
            <div className="flex items-baseline justify-between gap-4 mb-3">
              <div>
                <h3 className="text-base font-semibold text-ink">Saved local assessments</h3>
                <p className="text-xs text-ink-faint mt-0.5">
                  Stored locally in this browser for side-by-side comparison
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-ink-faint">
                {savedList.length} saved
              </span>
            </div>

            {savedList.length === 0 ? (
              <p className="text-xs text-ink-faint py-4 border-t border-hairline">
                No saved assessments yet. Click <strong className="text-ink-muted font-medium">Save assessment</strong> in the parameter column to compare patient profiles here.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-hairline text-ink-faint">
                      <th className="py-2 pr-3 font-medium">Patient ID</th>
                      <th className="py-2 px-3 font-medium">Cohort</th>
                      <th className="py-2 px-3 font-medium">Tier</th>
                      <th className="py-2 px-3 font-medium text-right">1-Yr prob</th>
                      <th className="py-2 px-3 font-medium text-right">2-Yr prob</th>
                      <th className="py-2 px-3 font-medium text-right">Percentile</th>
                      <th className="py-2 pl-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline/60">
                    {savedList.map((entry, idx) => (
                      <tr key={`${entry.patient.id}-${entry.savedAt}`} className="hover:bg-surface-subtle/50">
                        <td className="py-2.5 pr-3 font-mono font-medium text-ink whitespace-nowrap">
                          {entry.patient.id}
                        </td>
                        <td className="py-2.5 px-3 text-ink-faint whitespace-nowrap">
                          {entry.patient.studyType === 1 ? 'Trial' : 'Registry'}
                        </td>
                        <td className={`py-2.5 px-3 font-medium whitespace-nowrap ${TIER_STYLES[entry.summary.riskTier].color}`}>
                          {TIER_STYLES[entry.summary.riskTier].symbol} {entry.summary.riskTier}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-ink">
                          {(entry.summary.prob365d * 100).toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-ink">
                          {(entry.summary.prob730d * 100).toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-ink-muted">
                          {(entry.summary.riskPercentile * 100).toFixed(0)}th
                        </td>
                        <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onLoadPatient(entry.patient)}
                            className="text-accent hover:text-accent-hover font-medium mr-3 cursor-pointer"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSaved(idx)}
                            aria-label={`Delete saved assessment ${entry.patient.id}`}
                            className="text-ink-faint hover:text-rose-700 inline-flex items-center align-middle cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
