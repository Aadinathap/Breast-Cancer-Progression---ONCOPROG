import { useState } from 'react';
import {
  DATA_TABLE_DOMAINS,
  DISCRETE_HAZARD_EDGES,
  DISCRETE_HAZARD_WEIGHTS,
  EXCLUDED_ARTIFACTS,
  SUB_MODEL_SPECS,
  V1_INTERNAL_FAMILIES,
} from '../engine/modelSpec';
import { PipelineDiagram } from './PipelineDiagram';

export function ModelGuideView() {
  const [selectedDomain, setSelectedDomain] = useState(0);
  const activeDomain = DATA_TABLE_DOMAINS[selectedDomain];

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Intro */}
      <div className="pb-5 border-b border-hairline max-w-3xl">
        <p className="text-xs text-ink-faint mb-1.5">
          Methodology & architecture · Harrell’s C-index survival ranking
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
          How the progression prediction program works
        </h1>
        <p className="text-sm text-ink-muted mt-2 leading-relaxed">
          This interactive application faithfully models the clinical feature engineering,
          cohort routing, discrete-time hazard edges, and ensemble blend structure of the
          attached Python survival pipeline (<span className="font-mono text-xs text-ink">novartis_frontier_program_934deddf.py</span>).
        </p>
      </div>

      {/* Transparency note */}
      <div className="bg-surface-subtle/70 border border-hairline rounded-lg px-4 py-3 text-xs text-ink-muted leading-relaxed">
        <strong className="text-ink font-semibold">Runtime execution note:</strong>{' '}
        The full Python training script fits CatBoost, XGBoost, PyTorch RKHS pairwise kernels,
        and penalized Cox models on the private Kaggle breast cancer dataset (<span className="font-mono">train.csv</span>),
        which is not hosted inside this browser sandbox. This web interface implements the exact
        feature formulas, 8 hazard intervals, cohort routing, and <span className="font-mono">W_T1</span>/<span className="font-mono">W_T2</span> blend
        weights using calibrated survival coefficients for instant interactive exploration.
      </div>

      {/* SVG Pipeline Diagram */}
      <PipelineDiagram />

      {/* Exact Cohort Weight Matrix */}
      <section className="bg-surface border border-hairline rounded-lg overflow-hidden">
        <div className="p-5 border-b border-hairline">
          <h2 className="text-base font-semibold text-ink">
            Exact parabola peak blend weights (W_T1 vs W_T2)
          </h2>
          <p className="text-xs text-ink-faint mt-0.5">
            Core triumvirate accounts for 84% in Clinical Trial (ST1) and 78% in Registry (ST2), maintaining a ~2:1:1 ratio.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-hairline text-ink-faint bg-canvas/50">
                <th className="py-2.5 px-4 font-medium">Ensemble member</th>
                <th className="py-2.5 px-3 font-medium">Learners</th>
                <th className="py-2.5 px-3 font-medium text-right">Trial (ST1)</th>
                <th className="py-2.5 px-3 font-medium text-right">Registry (ST2)</th>
                <th className="py-2.5 px-4 font-medium">Role in pipeline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline/70">
              {SUB_MODEL_SPECS.map((spec) => (
                <tr key={spec.key}>
                  <td className="py-3 px-4 font-medium text-ink whitespace-nowrap">
                    {spec.label}
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-ink-faint whitespace-nowrap">
                    {spec.family}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-accent whitespace-nowrap">
                    {(spec.weightT1 * 100).toFixed(0)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-ink whitespace-nowrap">
                    {(spec.weightT2 * 100).toFixed(0)}%
                  </td>
                  <td className="py-3 px-4 text-ink-muted leading-relaxed">
                    {spec.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Two-Column Breakdown: V1 6-Family & Discrete-Time Hazard Intervals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-surface border border-hairline rounded-lg p-5">
          <h2 className="text-base font-semibold text-ink">
            V1 Probit-Rank internal families
          </h2>
          <p className="text-xs text-ink-faint mt-0.5 mb-4">
            10×5-fold stratified bagging + full-train refit on 155 pure biological FE v3 features
          </p>
          <div className="space-y-3">
            {V1_INTERNAL_FAMILIES.map((fam) => (
              <div key={fam.name}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-ink">{fam.name}</span>
                  <span className="font-mono tabular-nums text-ink-muted">
                    {(fam.weight * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="h-2 w-full bg-surface-subtle rounded-xs overflow-hidden">
                  <div
                    className="h-full bg-accent/85"
                    style={{ width: `${fam.weight * 100}%` }}
                  />
                </div>
                <div className="text-[11px] text-ink-faint mt-0.5">{fam.type}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-surface border border-hairline rounded-lg p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-ink">
              8-Interval discrete-time hazard grid
            </h2>
            <p className="text-xs text-ink-faint mt-0.5 mb-4">
              Person-period CatBoost hazard expansion post-landmark Day 99
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {DISCRETE_HAZARD_WEIGHTS.map((w, idx) => {
                const left = DISCRETE_HAZARD_EDGES[idx];
                const right = DISCRETE_HAZARD_EDGES[idx + 1];
                return (
                  <div
                    key={idx}
                    className="p-2.5 bg-canvas border border-hairline rounded-md"
                  >
                    <div className="text-[11px] font-mono text-ink-faint">
                      {left}–{Number.isFinite(right) ? right : '∞'} d
                    </div>
                    <div className="text-sm font-mono font-semibold tabular-nums text-ink mt-1">
                      w = {w.toFixed(1)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 mt-5 border-t border-hairline">
            <h3 className="text-xs font-semibold text-ink mb-2">
              Protocol artifacts excluded from FE v3
            </h3>
            <ul className="space-y-1 text-xs text-ink-muted">
              {EXCLUDED_ARTIFACTS.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-ink-faint" aria-hidden="true">−</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Interactive 8-Table Domain Explorer */}
      <section className="bg-surface border border-hairline rounded-lg overflow-hidden">
        <div className="p-5 border-b border-hairline">
          <h2 className="text-base font-semibold text-ink">
            Feature engineering domain explorer
          </h2>
          <p className="text-xs text-ink-faint mt-0.5">
            Select any of the 8 clinical source tables to inspect raw columns and derived biological predictors
          </p>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {DATA_TABLE_DOMAINS.map((dom, i) => (
              <button
                key={dom.table}
                type="button"
                onClick={() => setSelectedDomain(i)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  selectedDomain === i
                    ? 'bg-ink text-white border-ink'
                    : 'bg-surface text-ink-muted border-hairline hover:border-hairline-strong hover:text-ink'
                }`}
              >
                {dom.table}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div>
            <div className="text-ink-faint mb-1.5">Clinical rationale</div>
            <p className="text-sm text-ink leading-relaxed">{activeDomain.rationale}</p>
            <div className="mt-3 text-ink-faint">
              Column prefix: <span className="font-mono text-ink">{activeDomain.prefix}*</span>
            </div>
          </div>
          <div>
            <div className="text-ink-faint mb-2">Source schema columns</div>
            <div className="flex flex-wrap gap-x-3 gap-y-1.5 font-mono text-[11px] text-ink">
              {activeDomain.keyColumns.map((col) => (
                <span key={col}>{col}</span>
              ))}
            </div>
          </div>
          <div>
            <div className="text-ink-faint mb-2">Derived biological features</div>
            <div className="flex flex-wrap gap-x-3 gap-y-1.5 font-mono text-[11px] text-accent">
              {activeDomain.engineered.map((col) => (
                <span key={col}>{col}</span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
