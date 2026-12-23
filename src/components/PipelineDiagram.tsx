export function PipelineDiagram() {
  return (
    <div className="w-full overflow-x-auto bg-surface border border-hairline rounded-lg p-5">
      <div className="mb-3">
        <h3 className="text-base font-semibold text-ink">
          End-to-end prediction architecture
        </h3>
        <p className="text-xs text-ink-faint mt-0.5">
          Derived directly from the attached Novartis BC V13 Peak-0.72+ pipeline script
        </p>
      </div>
      <svg
        viewBox="0 0 880 190"
        className="w-full h-auto min-w-[660px]"
        role="img"
        aria-label="Diagram showing 8 input tables flowing into feature engineering, cohort routing, 7 ensemble models, and final rank-weighted progression prediction"
      >
        <defs>
          <marker
            id="arrowHead"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
          </marker>
        </defs>

        {/* Stage 1: Raw Tables */}
        <rect x="12" y="24" width="150" height="140" rx="6" fill="#f8fafc" stroke="#cbd5e1" />
        <text x="24" y="46" className="fill-slate-900 text-[11px] font-semibold">
          1. Eight input tables
        </text>
        <text x="24" y="68" className="fill-slate-600 text-[10px] font-mono">
          Patient · Baseline
        </text>
        <text x="24" y="84" className="fill-slate-600 text-[10px] font-mono">
          VS · ECOG · ECG
        </text>
        <text x="24" y="100" className="fill-slate-600 text-[10px] font-mono">
          QS1 · QS2 (QoL)
        </text>
        <text x="24" y="116" className="fill-slate-600 text-[10px] font-mono">
          PriorMED · PriorRAD
        </text>
        <text x="24" y="132" className="fill-slate-600 text-[10px] font-mono">
          PriorSUR
        </text>
        <text x="24" y="152" className="fill-slate-400 text-[9px]">
          Landmark Day ≤ 99
        </text>

        <line x1="162" y1="94" x2="196" y2="94" stroke="#94a3b8" strokeWidth="1.5" markerEnd="url(#arrowHead)" />

        {/* Stage 2: Feature Views */}
        <rect x="200" y="24" width="176" height="140" rx="6" fill="#f8fafc" stroke="#cbd5e1" />
        <text x="212" y="46" className="fill-slate-900 text-[11px] font-semibold">
          2. Feature engineering
        </text>
        <rect x="212" y="60" width="152" height="38" rx="4" fill="#ffffff" stroke="#e2e8f0" />
        <text x="220" y="76" className="fill-slate-800 text-[10px] font-medium">
          FE v3 Biological (155)
        </text>
        <text x="220" y="90" className="fill-slate-500 text-[9px]">
          Zero schedule / sparse flags
        </text>
        <rect x="212" y="108" width="152" height="38" rx="4" fill="#ffffff" stroke="#e2e8f0" />
        <text x="220" y="124" className="fill-slate-800 text-[10px] font-medium">
          Wide Clinical & DK (43)
        </text>
        <text x="220" y="138" className="fill-slate-500 text-[9px]">
          Longitudinal slope & recency
        </text>

        <line x1="376" y1="94" x2="410" y2="94" stroke="#94a3b8" strokeWidth="1.5" markerEnd="url(#arrowHead)" />

        {/* Stage 3: Cohort Router */}
        <rect x="414" y="24" width="128" height="140" rx="6" fill="#eff6ff" stroke="#93c5fd" />
        <text x="426" y="46" className="fill-blue-900 text-[11px] font-semibold">
          3. Cohort router
        </text>
        <rect x="426" y="60" width="104" height="38" rx="4" fill="#ffffff" stroke="#bfdbfe" />
        <text x="434" y="76" className="fill-blue-900 text-[10px] font-mono font-medium">
          STUDYTYPE = 1
        </text>
        <text x="434" y="90" className="fill-slate-500 text-[9px]">
          Trial (84% core)
        </text>
        <rect x="426" y="108" width="104" height="38" rx="4" fill="#ffffff" stroke="#bfdbfe" />
        <text x="434" y="124" className="fill-blue-900 text-[10px] font-mono font-medium">
          STUDYTYPE = 2
        </text>
        <text x="434" y="138" className="fill-slate-500 text-[9px]">
          Registry (78% core)
        </text>

        <line x1="542" y1="94" x2="576" y2="94" stroke="#94a3b8" strokeWidth="1.5" markerEnd="url(#arrowHead)" />

        {/* Stage 4: 7 Ensemble Heads */}
        <rect x="580" y="24" width="144" height="140" rx="6" fill="#f8fafc" stroke="#cbd5e1" />
        <text x="592" y="46" className="fill-slate-900 text-[11px] font-semibold">
          4. Seven survival heads
        </text>
        <text x="592" y="66" className="fill-slate-700 text-[9.5px] font-mono">
          Wide_Exact (0.42/0.39)
        </text>
        <text x="592" y="81" className="fill-slate-700 text-[9.5px] font-mono">
          Trio_Exact (0.21/0.20)
        </text>
        <text x="592" y="96" className="fill-slate-700 text-[9.5px] font-mono">
          Day100_Head (0.21/0.19)
        </text>
        <text x="592" y="111" className="fill-slate-600 text-[9.5px] font-mono">
          V1_Exact_C3 (0.08/0.10)
        </text>
        <text x="592" y="126" className="fill-slate-600 text-[9.5px] font-mono">
          C3_DiscreteHaz (0.04/0.05)
        </text>
        <text x="592" y="141" className="fill-slate-500 text-[9.5px] font-mono">
          DK_Exact (0.02/0.03)
        </text>
        <text x="592" y="156" className="fill-slate-500 text-[9.5px] font-mono">
          Specialist (0.02/0.04)
        </text>

        <line x1="724" y1="94" x2="754" y2="94" stroke="#94a3b8" strokeWidth="1.5" markerEnd="url(#arrowHead)" />

        {/* Stage 5: Output */}
        <rect x="758" y="42" width="110" height="104" rx="6" fill="#0f172a" />
        <text x="770" y="68" className="fill-white text-[11px] font-semibold">
          5. Output
        </text>
        <text x="770" y="90" className="fill-slate-200 text-[9.5px] font-mono">
          rank01 blend
        </text>
        <text x="770" y="106" className="fill-slate-300 text-[9.5px] font-mono">
          [0.00 – 1.00]
        </text>
        <text x="770" y="128" className="fill-blue-300 text-[9px]">
          Survival + Recs
        </text>
      </svg>
    </div>
  );
}
