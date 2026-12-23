import { useState, type ReactNode } from 'react';
import { ChevronDown, RotateCcw, Save } from 'lucide-react';
import type { PatientProfile } from '../engine/types';

interface PatientInputPanelProps {
  patient: PatientProfile;
  onChange: (patch: Partial<PatientProfile>) => void;
  onReset: () => void;
  onSave: () => void;
}

type SectionKey = 'stage' | 'receptors' | 'prior' | 'vitals' | 'qol';

function AccordionSection({
  title,
  subtitle,
  open,
  onToggle,
  children,
}: {
  title: string;
  subtitle: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="border-b border-hairline">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 py-3.5 px-4 text-left hover:bg-surface-subtle/60 transition-colors cursor-pointer"
      >
        <div className="min-w-0">
          <div className="text-sm font-semibold text-ink">{title}</div>
          <div className="text-[11px] text-ink-faint truncate">{subtitle}</div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-ink-faint shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      {open && <div className="px-4 pb-4 space-y-3.5">{children}</div>}
    </div>
  );
}

function SliderRow({
  label,
  value,
  unit,
  min,
  max,
  step = 1,
  onChange,
  display,
}: {
  label: string;
  value: number;
  unit?: string;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  display?: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1.5">
        <span className="text-ink-muted font-medium">{label}</span>
        <span className="font-mono tabular-nums text-ink font-medium">
          {display ?? value}
          {unit ? <span className="text-ink-faint ml-0.5 text-[11px]">{unit}</span> : null}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="precision-slider"
      />
    </div>
  );
}

function ToggleChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        active
          ? 'bg-accent-soft border-accent/40 text-accent'
          : 'bg-surface border-hairline text-ink-muted hover:border-hairline-strong hover:text-ink'
      }`}
    >
      {label}
    </button>
  );
}

export function PatientInputPanel({
  patient,
  onChange,
  onReset,
  onSave,
}: PatientInputPanelProps) {
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    stage: true,
    receptors: true,
    prior: false,
    vitals: false,
    qol: false,
  });

  const toggleSection = (key: SectionKey) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <aside className="bg-surface border border-hairline rounded-lg overflow-hidden">
      <div className="px-4 py-3.5 border-b border-hairline flex items-center justify-between gap-2 bg-canvas/70">
        <div>
          <h2 className="text-sm font-semibold text-ink">Patient parameters</h2>
          <p className="text-[11px] text-ink-faint">Edit any domain to recompute</p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink border border-hairline rounded-md bg-surface hover:bg-surface-subtle transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      {/* Patient ID & Study Cohort */}
      <div className="px-4 py-3.5 border-b border-hairline space-y-3">
        <div>
          <label htmlFor="patient-id-input" className="block text-xs font-medium text-ink-muted mb-1">
            Patient identifier
          </label>
          <input
            id="patient-id-input"
            type="text"
            value={patient.id}
            onChange={(e) => onChange({ id: e.target.value, label: e.target.value || 'Patient' })}
            className="w-full px-3 py-1.5 text-xs font-mono bg-surface border border-hairline rounded-md text-ink focus:border-accent focus:outline-none"
            placeholder="PT-1042"
          />
        </div>

        <div>
          <div className="text-xs font-medium text-ink-muted mb-1.5">Study cohort routing</div>
          <div className="grid grid-cols-2 gap-1 p-0.5 bg-surface-subtle rounded-md border border-hairline">
            <button
              type="button"
              onClick={() => onChange({ studyType: 1 })}
              className={`py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors cursor-pointer ${
                patient.studyType === 1
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Trial (ST1)
            </button>
            <button
              type="button"
              onClick={() => onChange({ studyType: 2 })}
              className={`py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors cursor-pointer ${
                patient.studyType === 2
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Registry (ST2)
            </button>
          </div>
        </div>
      </div>

      {/* Section 1: Stage & Demographics */}
      <AccordionSection
        title="Baseline & disease stage"
        subtitle="Age, menopause, initial stage & grade"
        open={openSections.stage}
        onToggle={() => toggleSection('stage')}
      >
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="age-group" className="block text-xs text-ink-muted mb-1">
              Age group
            </label>
            <select
              id="age-group"
              value={patient.ageGroup}
              onChange={(e) => onChange({ ageGroup: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 })}
              className="w-full px-2.5 py-1.5 text-xs bg-surface border border-hairline rounded-md text-ink"
            >
              <option value={1}>&lt; 45 yrs (1)</option>
              <option value={2}>45–54 yrs (2)</option>
              <option value={3}>55–64 yrs (3)</option>
              <option value={4}>65–74 yrs (4)</option>
              <option value={5}>75+ yrs (5)</option>
            </select>
          </div>
          <div>
            <label htmlFor="meno-stat" className="block text-xs text-ink-muted mb-1">
              Menopausal status
            </label>
            <select
              id="meno-stat"
              value={patient.menoStat}
              onChange={(e) => onChange({ menoStat: Number(e.target.value) as 1 | 2 })}
              className="w-full px-2.5 py-1.5 text-xs bg-surface border border-hairline rounded-md text-ink"
            >
              <option value={1}>Premenopausal</option>
              <option value={2}>Postmenopausal</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="stage-init" className="block text-xs text-ink-muted mb-1">
              Initial stage
            </label>
            <select
              id="stage-init"
              value={patient.stageInit}
              onChange={(e) => onChange({ stageInit: Number(e.target.value) })}
              className="w-full px-2.5 py-1.5 text-xs bg-surface border border-hairline rounded-md text-ink"
            >
              <option value={1}>Stage I</option>
              <option value={2}>Stage IIa</option>
              <option value={3}>Stage IIb</option>
              <option value={4}>Stage II NOS</option>
              <option value={5}>Stage IIIa</option>
              <option value={6}>Stage IIIb</option>
              <option value={7}>Stage IIIc</option>
              <option value={8}>De novo IV</option>
            </select>
          </div>
          <div>
            <label htmlFor="hist-grade" className="block text-xs text-ink-muted mb-1">
              Histologic grade
            </label>
            <select
              id="hist-grade"
              value={patient.histGrade}
              onChange={(e) => onChange({ histGrade: Number(e.target.value) as 1 | 2 | 3 | 4 })}
              className="w-full px-2.5 py-1.5 text-xs bg-surface border border-hairline rounded-md text-ink"
            >
              <option value={1}>Grade 1 (Low)</option>
              <option value={2}>Grade 2 (Mod)</option>
              <option value={3}>Grade 3 (High)</option>
              <option value={4}>Grade 4 (Undiff)</option>
            </select>
          </div>
        </div>

        <SliderRow
          label="Time since diagnosis"
          value={patient.dxDaysAgo}
          min={15}
          max={4000}
          step={15}
          display={`${(patient.dxDaysAgo / 365.25).toFixed(1)} yr (${patient.dxDaysAgo} d)`}
          onChange={(v) => onChange({ dxDaysAgo: v })}
        />
      </AccordionSection>

      {/* Section 2: Receptors, Metastatic Sites & Therapy */}
      <AccordionSection
        title="Receptors & metastatic sites"
        subtitle="RECSTATUS1–3, METALOC1–6 & AE actions"
        open={openSections.receptors}
        onToggle={() => toggleSection('receptors')}
      >
        <div>
          <div className="text-xs text-ink-muted font-medium mb-1.5">Receptor status</div>
          <div className="flex flex-wrap gap-1.5">
            <ToggleChip
              label={`ER / R1: ${patient.rec1Positive ? '+' : '−'}`}
              active={patient.rec1Positive}
              onClick={() => onChange({ rec1Positive: !patient.rec1Positive })}
            />
            <ToggleChip
              label={`PR / R2: ${patient.rec2Positive ? '+' : '−'}`}
              active={patient.rec2Positive}
              onClick={() => onChange({ rec2Positive: !patient.rec2Positive })}
            />
            <ToggleChip
              label={`R3: ${patient.rec3Positive ? '+' : '−'}`}
              active={patient.rec3Positive}
              onClick={() => onChange({ rec3Positive: !patient.rec3Positive })}
            />
          </div>
        </div>

        <div>
          <div className="text-xs text-ink-muted font-medium mb-1.5">Metastatic involvement</div>
          <div className="flex flex-wrap gap-1.5">
            <ToggleChip
              label="Bone"
              active={patient.metaBone}
              onClick={() => onChange({ metaBone: !patient.metaBone })}
            />
            <ToggleChip
              label="Lung"
              active={patient.metaLung}
              onClick={() => onChange({ metaLung: !patient.metaLung })}
            />
            <ToggleChip
              label="Liver"
              active={patient.metaLiver}
              onClick={() => onChange({ metaLiver: !patient.metaLiver })}
            />
            <ToggleChip
              label="CNS / Brain"
              active={patient.metaBrain}
              onClick={() => onChange({ metaBrain: !patient.metaBrain })}
            />
            <ToggleChip
              label="Pleura"
              active={patient.metaPleura}
              onClick={() => onChange({ metaPleura: !patient.metaPleura })}
            />
            <ToggleChip
              label="Other"
              active={patient.metaOther}
              onClick={() => onChange({ metaOther: !patient.metaOther })}
            />
          </div>
        </div>

        <div>
          <div className="text-xs text-ink-muted font-medium mb-1.5">Baseline therapy flags</div>
          <div className="flex flex-wrap gap-1.5">
            <ToggleChip
              label="Fulvestrant"
              active={patient.therFulvestrant}
              onClick={() => onChange({ therFulvestrant: !patient.therFulvestrant })}
            />
            <ToggleChip
              label="AI"
              active={patient.therAI}
              onClick={() => onChange({ therAI: !patient.therAI })}
            />
            <ToggleChip
              label="Tamoxifen"
              active={patient.therTamoxifen}
              onClick={() => onChange({ therTamoxifen: !patient.therTamoxifen })}
            />
            <ToggleChip
              label="OFS"
              active={patient.therOFS}
              onClick={() => onChange({ therOFS: !patient.therOFS })}
            />
          </div>
        </div>

        <div>
          <label htmlFor="ae-rib" className="block text-xs text-ink-muted mb-1">
            Adverse-event dose action (AEACNRIB)
          </label>
          <select
            id="ae-rib"
            value={patient.aeRibAction}
            onChange={(e) => onChange({ aeRibAction: Number(e.target.value) as 0 | 1 | 2 })}
            className="w-full px-2.5 py-1.5 text-xs bg-surface border border-hairline rounded-md text-ink"
          >
            <option value={0}>No modification</option>
            <option value={1}>Dose reduced (1)</option>
            <option value={2}>Dose interrupted (2)</option>
          </select>
        </div>
      </AccordionSection>

      {/* Section 3: Prior Systemic, Radiation & Surgery */}
      <AccordionSection
        title="Prior care history"
        subtitle="PriorMED, PriorRAD & PriorSUR recency"
        open={openSections.prior}
        onToggle={() => toggleSection('prior')}
      >
        <SliderRow
          label="Prior systemic regimens"
          value={patient.priorMedCount}
          min={0}
          max={6}
          step={1}
          onChange={(v) => onChange({ priorMedCount: v })}
        />

        {patient.priorMedCount > 0 && (
          <>
            <SliderRow
              label="Days since last regimen ended"
              value={patient.priorMedLastEndDays}
              unit="d"
              min={0}
              max={2200}
              step={30}
              onChange={(v) => onChange({ priorMedLastEndDays: v })}
            />
            <div className="flex flex-wrap gap-1.5">
              <ToggleChip
                label="Stopped for progression"
                active={patient.priorMedProgReason}
                onClick={() => onChange({ priorMedProgReason: !patient.priorMedProgReason })}
              />
              <ToggleChip
                label="Best response PD"
                active={patient.priorMedRespPD}
                onClick={() => onChange({ priorMedRespPD: !patient.priorMedRespPD })}
              />
              <ToggleChip
                label="Prior metastatic"
                active={patient.priorMedMetastatic}
                onClick={() => onChange({ priorMedMetastatic: !patient.priorMedMetastatic })}
              />
            </div>
          </>
        )}

        <div className="grid grid-cols-2 gap-3 pt-1">
          <SliderRow
            label="Prior radiation"
            value={patient.priorRadCount}
            min={0}
            max={4}
            onChange={(v) => onChange({ priorRadCount: v })}
          />
          <SliderRow
            label="Prior surgeries"
            value={patient.priorSurCount}
            min={0}
            max={4}
            onChange={(v) => onChange({ priorSurCount: v })}
          />
        </div>
      </AccordionSection>

      {/* Section 4: Vitals & ECG */}
      <AccordionSection
        title="Vitals & ECG intervals"
        subtitle="Hemodynamics, weight shift & Fridericia QTcF"
        open={openSections.vitals}
        onToggle={() => toggleSection('vitals')}
      >
        <div className="grid grid-cols-2 gap-3">
          <SliderRow
            label="Systolic BP"
            value={patient.sysBp}
            unit="mmHg"
            min={85}
            max={175}
            onChange={(v) => onChange({ sysBp: v })}
          />
          <SliderRow
            label="Heart rate"
            value={patient.hrtRate}
            unit="bpm"
            min={48}
            max={120}
            onChange={(v) => onChange({ hrtRate: v })}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <SliderRow
            label="Weight"
            value={patient.weightKg}
            unit="kg"
            min={38}
            max={125}
            onChange={(v) => onChange({ weightKg: v })}
          />
          <SliderRow
            label="Height"
            value={patient.heightCm}
            unit="cm"
            min={140}
            max={190}
            onChange={(v) => onChange({ heightCm: v })}
          />
        </div>
        <SliderRow
          label="Landmark weight change"
          value={patient.weightChangePct}
          unit="%"
          min={-15}
          max={10}
          step={0.5}
          display={`${patient.weightChangePct >= 0 ? '+' : ''}${patient.weightChangePct.toFixed(1)}`}
          onChange={(v) => onChange({ weightChangePct: v })}
        />
        <SliderRow
          label="QTcF interval (Fridericia)"
          value={patient.qtcfMs}
          unit="ms"
          min={360}
          max={530}
          step={2}
          onChange={(v) => onChange({ qtcfMs: v })}
        />
      </AccordionSection>

      {/* Section 5: ECOG & QoL Scores */}
      <AccordionSection
        title="ECOG & patient-reported QoL"
        subtitle="Performance trajectory & QS1/QS2 scores"
        open={openSections.qol}
        onToggle={() => toggleSection('qol')}
      >
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="ecog-base" className="block text-xs text-ink-muted mb-1">
              Baseline ECOG
            </label>
            <select
              id="ecog-base"
              value={patient.ecogBase}
              onChange={(e) => {
                const v = Number(e.target.value) as 0 | 1 | 2 | 3;
                onChange({ ecogBase: v, ecogMax: Math.max(v, patient.ecogLatest) as 0 | 1 | 2 | 3 });
              }}
              className="w-full px-2.5 py-1.5 text-xs bg-surface border border-hairline rounded-md text-ink"
            >
              <option value={0}>0 — Fully active</option>
              <option value={1}>1 — Restricted</option>
              <option value={2}>2 — Ambulatory</option>
              <option value={3}>3 — Limited care</option>
            </select>
          </div>
          <div>
            <label htmlFor="ecog-latest" className="block text-xs text-ink-muted mb-1">
              Latest ECOG (D99)
            </label>
            <select
              id="ecog-latest"
              value={patient.ecogLatest}
              onChange={(e) => {
                const v = Number(e.target.value) as 0 | 1 | 2 | 3;
                onChange({ ecogLatest: v, ecogMax: Math.max(v, patient.ecogBase) as 0 | 1 | 2 | 3 });
              }}
              className="w-full px-2.5 py-1.5 text-xs bg-surface border border-hairline rounded-md text-ink"
            >
              <option value={0}>0 — Fully active</option>
              <option value={1}>1 — Restricted</option>
              <option value={2}>2 — Ambulatory</option>
              <option value={3}>3 — Limited care</option>
            </select>
          </div>
        </div>

        <SliderRow
          label="Score 1 · Physical functioning"
          value={patient.score1Func}
          min={0}
          max={100}
          onChange={(v) => onChange({ score1Func: v })}
        />
        <SliderRow
          label="Score 2 · Role / emotional"
          value={patient.score2Role}
          min={0}
          max={100}
          onChange={(v) => onChange({ score2Role: v })}
        />
        <SliderRow
          label="Score 3 · Fatigue / pain burden"
          value={patient.score3Symp}
          min={0}
          max={100}
          onChange={(v) => onChange({ score3Symp: v })}
        />
        <SliderRow
          label="Score 4 · Distress / GI symptoms"
          value={patient.score4Symp}
          min={0}
          max={100}
          onChange={(v) => onChange({ score4Symp: v })}
        />
        <SliderRow
          label="Score 5 · Global wellness"
          value={patient.score5Well}
          min={0}
          max={100}
          onChange={(v) => onChange({ score5Well: v })}
        />
      </AccordionSection>

      {/* Footer Save Trigger */}
      <div className="p-4 bg-canvas/50">
        <button
          type="button"
          onClick={onSave}
          className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-md transition-colors cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          Save assessment
        </button>
      </div>
    </aside>
  );
}
