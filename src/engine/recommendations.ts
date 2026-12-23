import type { PatientProfile, PredictionResult } from './types';

export interface RecommendationItem {
  id: string;
  priority: 'Immediate' | 'Recommended' | 'Monitor';
  title: string;
  rationale: string;
  triggerFeature: string;
  actionSteps: string[];
}

export interface SurveillanceMilestone {
  window: string;
  modality: string;
  focus: string;
  intervalHazard: number;
}

export interface TreatmentPlan {
  headline: string;
  clinicalSummary: string;
  systemicStrategy: RecommendationItem[];
  safetyMonitoring: RecommendationItem[];
  supportiveCare: RecommendationItem[];
  surveillanceSchedule: SurveillanceMilestone[];
  tumorBoardQuestions: string[];
}

export function generateTreatmentPlan(
  p: PatientProfile,
  res: PredictionResult
): TreatmentPlan {
  const f = res.features;
  const systemicStrategy: RecommendationItem[] = [];
  const safetyMonitoring: RecommendationItem[] = [];
  const supportiveCare: RecommendationItem[] = [];

  // ---- Headline & Summary ----
  let headline = '';
  if (res.riskTier === 'Very High') {
    headline = 'Escalated systemic evaluation and short-interval response monitoring';
  } else if (res.riskTier === 'High') {
    headline = 'Proactive therapy optimization with structured 90-day surveillance';
  } else if (res.riskTier === 'Moderate') {
    headline = 'Balanced endocrine-backbone continuation with periodic reassessment';
  } else {
    headline = 'Standard endocrine-based maintenance with routine imaging cadence';
  }

  const cohortDesc = p.studyType === 1 ? 'clinical trial' : 'registry';
  const clinicalSummary = `Based on ${cohortDesc} cohort routing, predicted 1-year progression probability is ${(
    res.prob365d * 100
  ).toFixed(1)}% (2-year ${(res.prob730d * 100).toFixed(1)}%, ensemble percentile ${(
    res.riskPercentile * 100
  ).toFixed(0)}th). ${
    f.hasLiverOrBrain
      ? 'Hepatic or CNS involvement substantially elevates early hazard risk.'
      : f.isBoneOnly
      ? 'Bone-only disease distribution aligns with a more favorable progression trajectory.'
      : 'Multi-domain clinical burden suggests moderate-to-elevated progression risk.'
  }`;

  // ---- 1. Systemic Therapy Strategy ----
  if (p.metaBrain) {
    systemicStrategy.push({
      id: 'cns-eval',
      priority: 'Immediate',
      title: 'Multidisciplinary CNS-directed local and systemic planning',
      rationale:
        'CNS metastatic involvement carries the highest baseline interval hazard weight in the progression model.',
      triggerFeature: 'METALOC3 (Brain)',
      actionSteps: [
        'Coordinate neuro-oncology and radiation oncology review for stereotactic radiosurgery versus whole-brain options.',
        'Prioritize systemic agents with demonstrated blood-brain barrier penetration and CNS objective response data.',
        'Obtain baseline and serial contrast-enhanced brain MRI.',
      ],
    });
  }

  if (p.metaLiver && (f.isHighGrade || f.endoResistance)) {
    systemicStrategy.push({
      id: 'visceral-crisis',
      priority: 'Immediate',
      title: 'Assess for visceral crisis and biomarker-guided next-line systemic therapy',
      rationale:
        'Liver metastasis paired with high-grade histology or prior endocrine progression identifies a rapid-progression phenotype (p_liver_x_grade / p_liver_x_pm_rec).',
      triggerFeature: 'METALOC4 + Grade / Resistance',
      actionSteps: [
        'Evaluate liver function tests (AST, ALT, total bilirubin, INR) and clinical symptoms for impending visceral crisis.',
        'Consider comprehensive molecular profiling (PIK3CA, ESR1, AKT1, PTEN, BRCA1/2) to guide targeted combination therapy.',
        'If rapid organ compromise is present, discuss cytotoxic chemotherapy versus antibody-drug conjugate options.',
      ],
    });
  }

  if (f.endoResistance || p.priorMedRespPD) {
    systemicStrategy.push({
      id: 'endo-resist',
      priority: 'Recommended',
      title: 'Evaluate endocrine resistance bypass pathway',
      rationale:
        'Recent progression on prior systemic therapy or therapy ending within 12 months activates both m_endo_res and m_recency_end_365 risk factors.',
      triggerFeature: 'm_endo_res = 1',
      actionSteps: [
        'Assess eligibility for SERD switch (e.g., fulvestrant or oral SERD) rather than repeating the prior aromatase inhibitor backbone.',
        'Order circulating tumor DNA (ctDNA) testing for ESR1 and PIK3CA/AKT1/PTEN alterations.',
        'Discuss PI3K/AKT/mTOR inhibitor or CDK4/6 re-challenge criteria in tumor board review.',
      ],
    });
  } else if (f.isDeNovo && p.rec1Positive && p.rec2Positive) {
    systemicStrategy.push({
      id: 'denovo-hr',
      priority: 'Recommended',
      title: 'Maintain first-line hormone-receptor targeted backbone',
      rationale:
        'De novo Stage IV, hormone-receptor positive (R1+/R2+), treatment-naive patients demonstrate markedly lower early recurrence hazard.',
      triggerFeature: 'p_denovo = 1 · R1+/R2+',
      actionSteps: [
        'Continue guideline-recommended CDK4/6 inhibitor plus endocrine therapy (aromatase inhibitor or fulvestrant backbone).',
        p.menoStat === 1
          ? 'Ensure concurrent ovarian function suppression (OFS) given pre/perimenopausal status.'
          : 'Maintain postmenopausal endocrine backbone with bone-health monitoring.',
        'Reconfirm adherence and avoid unindicated early switching while responding.',
      ],
    });
  }

  if (!p.rec2Positive || !p.rec1Positive) {
    systemicStrategy.push({
      id: 'receptor-discord',
      priority: 'Recommended',
      title: 'Confirm receptor discordance and low-ER/PR tumor biology',
      rationale:
        'Negative PR (RECSTATUS2=0) or ER/PR discordance increases intrinsic endocrine resistance risk, especially with grade 3–4 tumors.',
      triggerFeature: 'p_er_or_pr_neg = 1',
      actionSteps: [
        'Review pathology or obtain biopsy of the most accessible progressing metastatic lesion to verify ER, PR, and HER2 (including HER2-low) status.',
        'Factor lower endocrine responsiveness into imaging frequency and backup systemic line planning.',
      ],
    });
  }

  if (f.isBoneOnly && p.metaBone) {
    systemicStrategy.push({
      id: 'bone-protect',
      priority: 'Recommended',
      title: 'Bone-modifying therapy and skeletal-related event prevention',
      rationale:
        'Bone-only metastatic burden carries a lower hazard than visceral spread; preserving skeletal integrity directly maintains functional status.',
      triggerFeature: 'p_bone_only = 1',
      actionSteps: [
        'Ensure bone-modifying agent (zoledronic acid or denosumab) with calcium and vitamin D supplementation.',
        'Complete dental clearance and monitor renal function and serum calcium prior to infusions.',
        'Consider palliative radiotherapy only for symptomatic lesions or impending fracture risk.',
      ],
    });
  }

  if (p.menoStat === 1 && !p.therOFS) {
    systemicStrategy.push({
      id: 'ofs-check',
      priority: 'Recommended',
      title: 'Verify ovarian function suppression status',
      rationale:
        'Premenopausal patients (MENOSTAT=1) on endocrine therapy generally require confirmed ovarian suppression when paired with aromatase inhibition or CDK4/6 therapy.',
      triggerFeature: 'MENOSTAT = 1 · THERAPY4 = 0',
      actionSteps: [
        'Confirm baseline serum estradiol and FSH levels if surgical oophorectomy has not been performed.',
        'Evaluate adding GnRH agonist therapy if clinically indicated by the current endocrine backbone.',
      ],
    });
  }

  if (systemicStrategy.length === 0) {
    systemicStrategy.push({
      id: 'std-continue',
      priority: 'Recommended',
      title: 'Continue current endocrine-based systemic therapy',
      rationale:
        'No urgent resistance or visceral crisis flags are active in the entered patient profile.',
      triggerFeature: 'Baseline profile',
      actionSteps: [
        'Maintain scheduled dosing and assess clinical tolerance at routine visits.',
        'Document baseline tumor markers and cross-sectional imaging for longitudinal comparison.',
      ],
    });
  }

  // ---- 2. Safety & Cardiac Monitoring ----
  if (f.qtcfGt480) {
    safetyMonitoring.push({
      id: 'qtcf-high',
      priority: 'Immediate',
      title: 'Cardiac QTcF prolongation alert (>480 ms) — pause & re-evaluate',
      rationale:
        'Fridericia-corrected QTcF exceeds 480 ms, crossing a critical safety threshold for CDK4/6 inhibitors and QT-prolonging co-medications.',
      triggerFeature: `g_QTCF_R = ${f.qtcfClipped.toFixed(0)} ms`,
      actionSteps: [
        'Repeat triplicate 12-lead ECG to confirm QTcF accuracy using Fridericia formula.',
        'Review and correct serum potassium, magnesium, and calcium; discontinue non-essential QT-prolonging drugs.',
        'Consult drug label guidance regarding temporary hold and dose reduction.',
      ],
    });
  } else if (f.qtcfGe450 || p.qtIntervDeltaMs > 30) {
    safetyMonitoring.push({
      id: 'qtcf-border',
      priority: 'Monitor',
      title: 'Heightened ECG & electrolyte surveillance (QTcF ≥450 ms or ΔQT >30 ms)',
      rationale:
        'Borderline QTcF elevation or positive QT drift warrants closer cardiac monitoring during ongoing targeted therapy.',
      triggerFeature: `g_QTCF_R = ${f.qtcfClipped.toFixed(0)} ms`,
      actionSteps: [
        'Schedule follow-up ECG prior to next cycle initiation and monitor electrolyte balance.',
        'Screen concomitant medications (antiemetics, antibiotics, antidepressants) for additive QT prolongation.',
      ],
    });
  } else {
    safetyMonitoring.push({
      id: 'qtcf-ok',
      priority: 'Monitor',
      title: 'Routine cardiac interval surveillance',
      rationale:
        'Current Fridericia-corrected QTcF is below the 450 ms warning threshold.',
      triggerFeature: `g_QTCF_R = ${f.qtcfClipped.toFixed(0)} ms`,
      actionSteps: [
        'Continue standard protocol ECG monitoring per systemic regimen schedule.',
        'Recheck electrolytes if clinically indicated by GI symptoms or new co-medications.',
      ],
    });
  }

  if (p.aeRibAction > 0) {
    safetyMonitoring.push({
      id: 'ae-dose',
      priority: 'Monitor',
      title:
        p.aeRibAction === 2
          ? 'Post-interruption re-initiation and relative dose-intensity tracking'
          : 'Confirm tolerability following prior dose reduction',
      rationale:
        p.aeRibAction === 2
          ? 'Treatment interruption (AEACNRIB=2) requires verification of recovery to avoid prolonged sub-therapeutic exposure.'
          : 'Dose reduction (AEACNRIB=1) helps maintain long-term adherence; confirm CBC/hepatic recovery.',
      triggerFeature: `AEACNRIB = ${p.aeRibAction}`,
      actionSteps: [
        'Verify absolute neutrophil count (ANC) and hepatic transaminases prior to next cycle.',
        'Reinforce patient education on fever precautions, mucositis, and early reporting of adverse events.',
      ],
    });
  }

  // ---- 3. Supportive & Functional Care ----
  if (f.ecogWorsened || p.ecogLatest >= 2) {
    supportiveCare.push({
      id: 'ecog-decline',
      priority: 'Immediate',
      title: 'Early palliative and functional rehabilitation referral',
      rationale:
        'ECOG performance deterioration or score ≥2 strongly correlates with shorter progression-free survival and increased treatment toxicity.',
      triggerFeature: `ECOG ${p.ecogBase} → ${p.ecogLatest}`,
      actionSteps: [
        'Screen for reversible causes: uncontrolled pain, anemia, infection, hypercalcemia, or CNS progression.',
        'Refer to early supportive/palliative care and physical therapy to preserve functional independence.',
        'Reassess treatment intensity against patient goals and physiologic reserve.',
      ],
    });
  }

  if (f.weightLossGe3 || f.bmi < 19.5) {
    supportiveCare.push({
      id: 'nutrition-cachexia',
      priority: 'Recommended',
      title: 'Targeted oncology nutrition & cachexia intervention',
      rationale:
        'Unintentional weight loss ≥3% (v_wloss_ge3) or low BMI reflects catabolic stress associated with earlier progression.',
      triggerFeature: `ΔWt ${p.weightChangePct >= 0 ? '+' : ''}${p.weightChangePct.toFixed(1)}% · BMI ${f.bmi.toFixed(1)}`,
      actionSteps: [
        'Refer to an oncology dietitian for protein-calorie optimization and sarcopenia screening.',
        'Assess for GI toxicity, stomatitis, early satiety, or hepatomegaly affecting oral intake.',
      ],
    });
  }

  if (f.qGlobalReserve < 10 || f.qSympMean >= 50) {
    supportiveCare.push({
      id: 'qol-symp',
      priority: 'Recommended',
      title: 'Structured symptom-control and distress management',
      rationale:
        'Low Global QoL Reserve or high symptom burden amplifies ECOG × Symptom progression risk (q_ecog_x_symp).',
      triggerFeature: `QoL Reserve ${f.qGlobalReserve.toFixed(1)}`,
      actionSteps: [
        'Administer targeted pain, fatigue, nausea, and psychosocial distress assessments at each visit.',
        'Integrate behavioral sleep hygiene, light aerobic exercise as tolerated, and symptom-directed pharmacotherapy.',
      ],
    });
  }

  if (f.shockIndex >= 0.85) {
    supportiveCare.push({
      id: 'hemo-watch',
      priority: 'Monitor',
      title: 'Evaluate elevated hemodynamic shock index',
      rationale:
        'Heart rate to systolic blood pressure ratio ≥0.85 may signal occult dehydration, anemia, pain, infection, or cardiopulmonary strain.',
      triggerFeature: `Shock Index = ${f.shockIndex.toFixed(2)}`,
      actionSteps: [
        'Verify orthostatic vitals, hydration status, hemoglobin, and cardiopulmonary symptoms.',
        'Evaluate for pulmonary embolism risk if tachycardia is accompanied by dyspnea or pleuritic pain.',
      ],
    });
  }

  if (supportiveCare.length === 0) {
    supportiveCare.push({
      id: 'qol-maintain',
      priority: 'Monitor',
      title: 'Maintain wellness, activity, and longitudinal QoL tracking',
      rationale:
        'Patient exhibits preserved ECOG status, stable weight, and favorable Global QoL Reserve.',
      triggerFeature: `QoL Reserve ${f.qGlobalReserve.toFixed(1)}`,
      actionSteps: [
        'Encourage regular moderate physical activity and balanced nutrition.',
        'Continue serial patient-reported outcome questionnaires (QS1/QS2) to detect early symptomatic shifts.',
      ],
    });
  }

  // ---- 4. Surveillance Schedule aligned with Discrete-Time Hazard Edges ----
  const isAccelerated = res.riskTier === 'High' || res.riskTier === 'Very High';
  const surveillanceSchedule: SurveillanceMilestone[] = [
    {
      window: 'Day 90 post-landmark',
      modality: isAccelerated ? 'CT CAP + targeted MRI/labs' : 'Clinical exam + labs + ECG',
      focus: isAccelerated
        ? 'Early progression rule-out during highest weighted hazard window (weight 1.2).'
        : 'Confirm drug tolerance, blood counts, and symptom stability.',
      intervalHazard: res.intervals[0].intervalHazard,
    },
    {
      window: 'Day 180 (6 months)',
      modality: 'Contrast CT CAP ± bone scan',
      focus: 'RECIST-style objective disease reassessment and QoL trajectory check.',
      intervalHazard: res.intervals[1].intervalHazard,
    },
    {
      window: 'Day 365 (1 year)',
      modality: 'Full restaging CT CAP ± brain MRI if indicated',
      focus: `Cumulative progression checkpoint (${(res.prob365d * 100).toFixed(1)}% estimated).`,
      intervalHazard: res.intervals[2].intervalHazard,
    },
    {
      window: 'Days 540–730 (1.5–2 yr)',
      modality: isAccelerated ? 'Every 12–16 wk imaging' : 'Every 4–6 mo imaging',
      focus: 'Monitor for acquired endocrine resistance or emergent visceral sites.',
      intervalHazard: res.intervals[4].intervalHazard,
    },
    {
      window: 'Days 1095–1825 (3–5 yr)',
      modality: 'Long-term maintenance surveillance',
      focus: 'Bone health, cardiac reserve, late toxicity, and cumulative survivorship planning.',
      intervalHazard: res.intervals[6].intervalHazard,
    },
  ];

  // ---- 5. Tumor Board Questions ----
  const tumorBoardQuestions: string[] = [
    `Does the patient's ${p.stageInit === 8 ? 'de novo Stage IV' : 'recurrent'} history and ${f.nMeta}-site metastatic burden warrant molecular sequencing (ESR1/PIK3CA/AKT1/BRCA) at this time?`,
    f.endoResistance
      ? 'Should the endocrine backbone be switched now given evidence of recent treatment progression?'
      : 'Is current endocrine + targeted therapy adherence optimal, or is dose adjustment needed for tolerability?',
    f.qtcfGe450
      ? `Given QTcF ${f.qtcfClipped.toFixed(0)} ms, which concomitant medications should be reviewed or substituted?`
      : 'What imaging cadence best balances early progression detection against cumulative radiation/cost burden?',
    f.ecogWorsened || f.weightLossGe3
      ? 'Which reversible contributors (pain, anemia, nutrition, depression) can be addressed to restore functional reserve?'
      : 'Are relevant clinical trial protocols available matching receptor status and prior therapy line?',
  ];

  return {
    headline,
    clinicalSummary,
    systemicStrategy,
    safetyMonitoring,
    supportiveCare,
    surveillanceSchedule,
    tumorBoardQuestions,
  };
}
