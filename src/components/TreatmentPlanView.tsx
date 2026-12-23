import { ArrowLeft, Download, Printer } from 'lucide-react';
import { generateTreatmentPlan, type RecommendationItem } from '../engine/recommendations';
import type { PatientProfile, PredictionResult } from '../engine/types';

interface TreatmentPlanViewProps {
  patient: PatientProfile;
  result: PredictionResult;
  onBackToAssessment: () => void;
  onDownloadPdf: () => void;
}

const PRIORITY_STYLE: Record<RecommendationItem['priority'], { text: string; symbol: string }> = {
  Immediate: { text: 'text-rose-700', symbol: '■' },
  Recommended: { text: 'text-accent', symbol: '◆' },
  Monitor: { text: 'text-emerald-700', symbol: '●' },
};

function RecommendationBlock({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle: string;
  items: RecommendationItem[];
}) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
        <p className="text-xs text-ink-faint mt-0.5">{subtitle}</p>
      </div>
      <div className="bg-surface border border-hairline rounded-lg divide-y divide-hairline">
        {items.map((item) => {
          const pStyle = PRIORITY_STYLE[item.priority];
          return (
            <article key={item.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <div className={`text-xs font-semibold inline-flex items-center gap-1.5 ${pStyle.text}`}>
                  <span className="text-[10px]" aria-hidden="true">{pStyle.symbol}</span>
                  <span>{item.priority}</span>
                </div>
                <span className="text-[11px] font-mono text-ink-faint">
                  Trigger: {item.triggerFeature}
                </span>
              </div>
              <h3 className="text-base font-semibold text-ink">{item.title}</h3>
              <p className="text-sm text-ink-muted mt-1 leading-relaxed">{item.rationale}</p>
              <ul className="mt-3 space-y-1.5 text-sm text-ink">
                {item.actionSteps.map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs text-ink-faint mt-0.5 shrink-0">
                      0{i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function TreatmentPlanView({
  patient,
  result,
  onBackToAssessment,
  onDownloadPdf,
}: TreatmentPlanViewProps) {
  const plan = generateTreatmentPlan(patient, result);

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-hairline">
        <div>
          <button
            type="button"
            onClick={onBackToAssessment}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-2.5 no-print cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to parameter console
          </button>
          <p className="text-xs text-ink-faint mb-1">
            Patient <span className="font-mono text-ink">{patient.id}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            {result.cohortName}
            <span className="mx-2" aria-hidden="true">·</span>
            {result.riskTier} risk ({(result.riskPercentile * 100).toFixed(0)}th percentile)
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink text-balance">
            {plan.headline}
          </h1>
          <p className="text-sm text-ink-muted mt-2 leading-relaxed max-w-3xl">
            {plan.clinicalSummary}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-end no-print shrink-0">
          <button
            type="button"
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-ink bg-surface border border-hairline rounded-md hover:bg-surface-subtle transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Clinical Notice (no thick left accent border) */}
      <div className="bg-surface-subtle/70 border border-hairline rounded-lg px-4 py-3 text-xs text-ink-muted leading-relaxed">
        <strong className="text-ink font-semibold">Clinical decision-support notice:</strong>{' '}
        These recommendations are algorithmically generated from the entered model covariates
        for educational and research review. They do not constitute medical advice or replace
        evaluation by a licensed oncologist or multidisciplinary tumor board.
      </div>

      {/* Quick Quantitative Snapshot */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 bg-surface border border-hairline rounded-lg p-5">
        <div>
          <div className="text-xs text-ink-faint">90-day risk</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-ink mt-0.5">
            {(result.prob90d * 100).toFixed(1)}%
          </div>
        </div>
        <div>
          <div className="text-xs text-ink-faint">1-year risk</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-ink mt-0.5">
            {(result.prob365d * 100).toFixed(1)}%
          </div>
        </div>
        <div>
          <div className="text-xs text-ink-faint">2-year risk</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-ink mt-0.5">
            {(result.prob730d * 100).toFixed(1)}%
          </div>
        </div>
        <div>
          <div className="text-xs text-ink-faint">5-year risk</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-ink mt-0.5">
            {(result.prob1825d * 100).toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Recommendation Sections */}
      <RecommendationBlock
        title="01. Systemic therapy strategy"
        subtitle="Tailored to receptor profile, prior therapy resistance, and metastatic site burden"
        items={plan.systemicStrategy}
      />

      <RecommendationBlock
        title="02. Safety & cardiac monitoring"
        subtitle="Fridericia-corrected QTcF thresholds and adverse-event dose modification follow-up"
        items={plan.safetyMonitoring}
      />

      <RecommendationBlock
        title="03. Supportive & functional care"
        subtitle="Informed by ECOG trajectory, weight change, hemodynamic shock index, and QoL reserve"
        items={plan.supportiveCare}
      />

      {/* Surveillance Schedule Table */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">04. Surveillance & imaging cadence</h2>
          <p className="text-xs text-ink-faint mt-0.5">
            Aligned directly with the 8-interval discrete-time hazard checkpoints post-Day 99
          </p>
        </div>
        <div className="bg-surface border border-hairline rounded-lg overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-hairline text-ink-faint bg-canvas/60">
                <th className="py-3 px-4 font-medium">Window</th>
                <th className="py-3 px-4 font-medium">Suggested modality</th>
                <th className="py-3 px-4 font-medium">Clinical focus</th>
                <th className="py-3 px-4 font-medium text-right">Interval hazard</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline/70">
              {plan.surveillanceSchedule.map((m) => (
                <tr key={m.window}>
                  <td className="py-3 px-4 font-medium text-ink whitespace-nowrap">
                    {m.window}
                  </td>
                  <td className="py-3 px-4 text-ink whitespace-nowrap">{m.modality}</td>
                  <td className="py-3 px-4 text-ink-muted leading-relaxed">{m.focus}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-right text-ink whitespace-nowrap">
                    {(m.intervalHazard * 100).toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Tumor Board Discussion Checklist */}
      <section className="bg-surface border border-hairline rounded-lg p-5 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Questions for multidisciplinary tumor board review
          </h2>
          <p className="text-xs text-ink-faint mt-0.5">
            Discussion prompts generated from this patient’s active biological risk signals
          </p>
        </div>
        <ul className="divide-y divide-hairline/70 text-sm text-ink">
          {plan.tumorBoardQuestions.map((q, idx) => (
            <li key={idx} className="py-2.5 flex items-start gap-3">
              <span className="font-mono text-xs text-accent mt-0.5 shrink-0">
                Q{idx + 1}
              </span>
              <span className="leading-relaxed">{q}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
