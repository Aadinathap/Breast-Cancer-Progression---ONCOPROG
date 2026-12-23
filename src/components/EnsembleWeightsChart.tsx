import type { StudyType, SubModelScore } from '../engine/types';

interface EnsembleWeightsChartProps {
  subModels: SubModelScore[];
  studyType: StudyType;
}

export function EnsembleWeightsChart({ subModels, studyType }: EnsembleWeightsChartProps) {
  const coreShare = studyType === 1 ? '84%' : '78%';

  return (
    <section className="bg-surface border border-hairline rounded-lg p-5">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-semibold text-ink">
            Cohort-routed ensemble breakdown
          </h3>
          <p className="text-xs text-ink-faint mt-0.5">
            {studyType === 1 ? 'Trial weights (W_T1)' : 'Registry weights (W_T2)'} ·{' '}
            {coreShare} core triumvirate in 2:1:1 ratio
          </p>
        </div>
        <span className="text-[11px] font-mono text-ink-faint">
          Weighted blend = rank01(∑ wᵢ · rᵢ)
        </span>
      </div>

      {/* Stacked proportion bar */}
      <div className="w-full h-3 rounded-xs overflow-hidden flex gap-px bg-surface-subtle mb-4">
        {subModels.map((m, idx) => {
          const shades = [
            'bg-blue-700',
            'bg-blue-600',
            'bg-blue-500',
            'bg-slate-600',
            'bg-slate-500',
            'bg-slate-400',
            'bg-slate-300',
          ];
          return (
            <div
              key={m.key}
              className={`${shades[idx % shades.length]} h-full transition-opacity hover:opacity-85`}
              style={{ width: `${m.weight * 100}%` }}
              title={`${m.label}: ${(m.weight * 100).toFixed(0)}% weight`}
            />
          );
        })}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead>
            <tr className="border-b border-hairline text-ink-faint">
              <th className="py-2 pr-3 font-medium">Sub-model</th>
              <th className="py-2 px-3 font-medium">Architecture</th>
              <th className="py-2 px-3 font-medium text-right">Weight</th>
              <th className="py-2 px-3 font-medium text-right">Risk pct</th>
              <th className="py-2 pl-3 font-medium text-right">Contribution</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline/60">
            {subModels.map((m) => (
              <tr key={m.key} className="hover:bg-surface-subtle/50 transition-colors">
                <td className="py-2.5 pr-3 font-medium text-ink whitespace-nowrap">
                  {m.label}
                </td>
                <td className="py-2.5 px-3 text-ink-faint whitespace-nowrap">
                  {m.family}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-ink">
                  {(m.weight * 100).toFixed(0)}%
                </td>
                <td className="py-2.5 px-3 text-right">
                  <div className="inline-flex items-center gap-2 justify-end">
                    <div className="w-14 h-1.5 bg-surface-subtle rounded-full overflow-hidden hidden sm:block">
                      <div
                        className="h-full bg-accent"
                        style={{ width: `${Math.round(m.riskPercentile * 100)}%` }}
                      />
                    </div>
                    <span className="font-mono tabular-nums text-ink w-10 text-right">
                      {(m.riskPercentile * 100).toFixed(0)}th
                    </span>
                  </div>
                </td>
                <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-ink-muted">
                  {m.weightedContribution.toFixed(3)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
