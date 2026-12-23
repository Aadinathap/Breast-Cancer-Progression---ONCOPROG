import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import {
  SAMPLE_CSV_CONTENT,
  buildSubmissionCsv,
  downloadTextFile,
  parseAndScoreCsv,
  type BatchScoredRow,
} from '../engine/csv';
import type { PatientProfile, RiskTier } from '../engine/types';

interface BatchCsvViewProps {
  onInspectPatient: (patient: PatientProfile) => void;
}

const TIER_COLORS: Record<RiskTier, string> = {
  Low: 'text-emerald-700',
  Moderate: 'text-blue-700',
  High: 'text-amber-700',
  'Very High': 'text-rose-700',
};

export function BatchCsvView({ onInspectPatient }: BatchCsvViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [rows, setRows] = useState<BatchScoredRow[]>(() =>
    parseAndScoreCsv(SAMPLE_CSV_CONTENT)
  );
  const [error, setError] = useState<string | null>(null);
  const [cohortFilter, setCohortFilter] = useState<'all' | 1 | 2>('all');
  const [sortDesc, setSortDesc] = useState(true);
  const [sourceLabel, setSourceLabel] = useState('Sample cohort (10 patients)');

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '');
        const parsed = parseAndScoreCsv(text);
        setRows(parsed);
        setSourceLabel(`${file.name} (${parsed.length} patients)`);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to parse CSV file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const filtered = useMemo(() => {
    const base =
      cohortFilter === 'all'
        ? rows
        : rows.filter((r) => r.patient.studyType === cohortFilter);
    return [...base].sort((a, b) =>
      sortDesc
        ? b.cohortRank01 - a.cohortRank01
        : a.cohortRank01 - b.cohortRank01
    );
  }, [rows, cohortFilter, sortDesc]);

  // Build 5-bin histogram of cohortRank01
  const bins = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    for (const r of filtered) {
      const idx = Math.min(4, Math.floor(r.cohortRank01 * 5));
      counts[idx]++;
    }
    return counts;
  }, [filtered]);

  const maxBin = Math.max(1, ...bins);
  const tierCounts = useMemo(() => {
    const map: Record<RiskTier, number> = { Low: 0, Moderate: 0, High: 0, 'Very High': 0 };
    for (const r of filtered) map[r.result.riskTier]++;
    return map;
  }, [filtered]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-hairline">
        <div className="max-w-2xl">
          <p className="text-xs text-ink-faint mb-1.5">
            Client-side batch scoring · Per-STUDYTYPE rank01 normalization
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Batch CSV cohort scoring
          </h1>
          <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">
            Upload a patient CSV matching the pipeline schema to score multiple patients
            locally, inspect cohort risk distribution, and export a verified{' '}
            <span className="font-mono text-xs text-ink">submission.csv</span> file.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink bg-surface border border-hairline rounded-md hover:bg-surface-subtle transition-colors whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload CSV
          </button>
          <button
            type="button"
            onClick={() =>
              downloadTextFile('sample_patients.csv', SAMPLE_CSV_CONTENT)
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink-muted bg-surface border border-hairline rounded-md hover:text-ink hover:bg-surface-subtle transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Template CSV
          </button>
          <button
            type="button"
            onClick={() =>
              downloadTextFile('submission.csv', buildSubmissionCsv(rows))
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export submission.csv
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-md px-4 py-2.5 text-xs">
          {error}
        </div>
      )}

      {/* Cohort Summary + Distribution Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-surface border border-hairline rounded-lg p-5">
          <div className="text-xs text-ink-faint mb-3">
            Active dataset: <span className="text-ink font-medium">{sourceLabel}</span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-ink-faint">Scored patients</div>
              <div className="text-2xl font-mono font-semibold tabular-nums text-ink mt-0.5">
                {filtered.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-ink-faint">Mean 1-yr risk</div>
              <div className="text-2xl font-mono font-semibold tabular-nums text-ink mt-0.5">
                {filtered.length > 0
                  ? (
                      (filtered.reduce((a, b) => a + b.result.prob365d, 0) /
                        filtered.length) *
                      100
                    ).toFixed(1)
                  : '0.0'}
                %
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 pt-4 mt-4 border-t border-hairline text-xs">
            {(['Low', 'Moderate', 'High', 'Very High'] as const).map((tier) => (
              <div key={tier}>
                <div className={`font-medium ${TIER_COLORS[tier]}`}>{tier}</div>
                <div className="font-mono tabular-nums text-ink text-sm mt-0.5">
                  {tierCounts[tier]}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-surface border border-hairline rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-ink">
              Normalized rank distribution (0.00–1.00)
            </h3>
            <span className="text-[11px] font-mono text-ink-faint">rank01 per STUDYTYPE</span>
          </div>
          <div className="flex items-end gap-3 h-28 pt-2">
            {bins.map((count, i) => {
              const hPct = (count / maxBin) * 100;
              const rangeLabel = `${(i * 0.2).toFixed(1)}–${((i + 1) * 0.2).toFixed(1)}`;
              return (
                <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
                  <span className="text-[11px] font-mono tabular-nums text-ink-muted mb-1">
                    {count}
                  </span>
                  <div className="w-full bg-surface-subtle rounded-t-xs h-full flex items-end overflow-hidden">
                    <div
                      className="w-full bg-accent/80 rounded-t-xs transition-all"
                      style={{ height: `${Math.max(count > 0 ? 10 : 0, hPct)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-ink-faint mt-1.5">
                    {rangeLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filter Toolbar & Scored Table */}
      <section className="bg-surface border border-hairline rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-0.5 bg-surface-subtle rounded-md border border-hairline">
            {([
              { id: 'all', label: 'All cohorts' },
              { id: 1, label: 'Trial (ST1)' },
              { id: 2, label: 'Registry (ST2)' },
            ] as const).map((tab) => (
              <button
                key={String(tab.id)}
                type="button"
                onClick={() => setCohortFilter(tab.id)}
                className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors cursor-pointer ${
                  cohortFilter === tab.id
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSortDesc((v) => !v)}
            className="text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
          >
            Sort by rank: {sortDesc ? 'Highest first' : 'Lowest first'}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-hairline text-ink-faint bg-canvas/50">
                <th className="py-2.5 px-4 font-medium">USUBJID</th>
                <th className="py-2.5 px-3 font-medium">Cohort</th>
                <th className="py-2.5 px-3 font-medium">Burden</th>
                <th className="py-2.5 px-3 font-medium">Tier</th>
                <th className="py-2.5 px-3 font-medium text-right">1-Yr risk</th>
                <th className="py-2.5 px-3 font-medium text-right">2-Yr risk</th>
                <th className="py-2.5 px-3 font-medium text-right">prediction</th>
                <th className="py-2.5 px-4 font-medium text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline/60">
              {filtered.map((row) => (
                <tr key={row.patient.id} className="hover:bg-surface-subtle/50 transition-colors">
                  <td className="py-2.5 px-4 font-mono font-medium text-ink whitespace-nowrap">
                    {row.patient.id}
                  </td>
                  <td className="py-2.5 px-3 text-ink-faint whitespace-nowrap">
                    ST{row.patient.studyType}
                  </td>
                  <td className="py-2.5 px-3 text-ink-muted whitespace-nowrap">
                    {row.result.features.isBoneOnly
                      ? 'Bone-only'
                      : `${row.result.features.nMeta} sites${
                          row.result.features.hasLiverOrBrain ? ' (liver/CNS)' : ''
                        }`}
                  </td>
                  <td className={`py-2.5 px-3 font-medium whitespace-nowrap ${TIER_COLORS[row.result.riskTier]}`}>
                    {row.result.riskTier}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-ink">
                    {(row.result.prob365d * 100).toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-ink">
                    {(row.result.prob730d * 100).toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-accent">
                    {row.cohortRank01.toFixed(4)}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onInspectPatient(row.patient)}
                      className="text-accent hover:text-accent-hover font-medium cursor-pointer"
                    >
                      Open profile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
