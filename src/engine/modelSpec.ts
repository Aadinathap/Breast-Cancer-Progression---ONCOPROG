import type { StudyType } from './types';

export interface SubModelMeta {
  key: string;
  label: string;
  family: string;
  weightT1: number;
  weightT2: number;
  description: string;
  featuresUsed: string;
}

// Exact discrete-time hazard edges (days after Day 99 landmark) from novartis_frontier_program_934deddf.py
export const DISCRETE_HAZARD_EDGES: readonly number[] = [
  0, 90, 180, 365, 540, 730, 1095, 1825, Number.POSITIVE_INFINITY,
];

// Exact interval weights used in fit_pred_discrete_haz_one
export const DISCRETE_HAZARD_WEIGHTS: readonly number[] = [
  1.2, 1.2, 1.1, 1.0, 0.9, 0.8, 0.7, 0.5,
];

export const INTERVAL_LABELS: readonly string[] = [
  '0–90 d',
  '90–180 d',
  '180–365 d',
  '1–1.5 yr',
  '1.5–2 yr',
  '2–3 yr',
  '3–5 yr',
  '5+ yr',
];

// Exact baseline interval hazards calibrated to represent an average HR+/HER2- reference patient post-Day 99
export const BASELINE_INTERVAL_HAZARDS: readonly number[] = [
  0.042, 0.056, 0.112, 0.105, 0.102, 0.158, 0.215, 0.240,
];

// Exact 84/78 Parabola Peak Weights with 2:1:1 Likafu ratio from W_T1 & W_T2
export const SUB_MODEL_SPECS: readonly SubModelMeta[] = [
  {
    key: 'Wide_Exact',
    label: 'Wide Clinical Panel',
    family: 'CoxRidge · XGBCox · ETMart',
    weightT1: 0.42,
    weightT2: 0.39,
    description:
      'Multi-model wide clinical ranker combining ridge-penalized Cox (l2=1.0), bagged XGBoost Cox (4 depths/seeds), ExtraTrees martingale residuals, and a clinical-only booster in a 78/22 blend.',
    featuresUsed: 'CORE & NOSCHED clinical panel (excludes schedule visit counts)',
  },
  {
    key: 'Trio_Exact',
    label: 'Clinical Cox Trio',
    family: 'CatBoost Cox · IPCW · Linear Cox',
    weightT1: 0.21,
    weightT2: 0.20,
    description:
      '5-seed bagged ensemble combining CatBoost Cox, multi-horizon IPCW classifiers (150, 300, 540 days), L2-penalized Cox linear rankers, and compact clinical XGBoost.',
    featuresUsed: 'Core, Extended & Compact views with cohort-specific blending',
  },
  {
    key: 'Day100_Head',
    label: 'Day-100 Specialized Head',
    family: 'Trial Cox / H4 IPCW',
    weightT1: 0.21,
    weightT2: 0.19,
    description:
      'Cohort-specialized head: blends Wide Panel (65%) with low-shrinkage Trial Cox + Opponent-weighted Cox (35%, optional SurvivalPFN v0.1) for Trial, or 4-horizon IPCW HistGradientBoosting (182, 365, 548, 730 d) for Registry.',
    featuresUsed: 'Clinical fields (patient, prior therapy, ECOG, QoL)',
  },
  {
    key: 'V1_Exact_C3',
    label: 'V1 Probit-Rank Ensemble',
    family: '6-Family Pure Biological',
    weightT1: 0.08,
    weightT2: 0.10,
    description:
      '10×5-fold stratified bagged + full-train refit probit-rank ensemble combining Poly2Kernel, GapPoly2, SplinePair, PairENet, CoxRidge, and MultiScale CatBoost AFT.',
    featuresUsed: '155 pure biological FE v3 features (zero protocol artifacts)',
  },
  {
    key: 'C3_DiscreteHaz',
    label: 'Discrete-Time Hazard',
    family: '8-Interval CatBoost Hazard',
    weightT1: 0.04,
    weightT2: 0.05,
    description:
      'Person-period expansion across 8 time intervals post-Day 99 predicting conditional interval hazards h(t), integrated via weighted Kaplan-Meier product S(t) = ∏(1 - h(k)).',
    featuresUsed: 'FE v3 biological features + interval horizon index',
  },
  {
    key: 'DK_Exact',
    label: 'Compact Clinical DK',
    family: 'No-Missing-Flag Cox & ET',
    weightT1: 0.02,
    weightT2: 0.03,
    description:
      '43-feature domain-knowledge CoxRidge (l2=0.3) and ExtraTrees martingale regressor with median imputation, zero missingness flags, and within-cohort percentile-ranked counts.',
    featuresUsed: 'CLIN36 + change & metastatic flags (43 clinical variables)',
  },
  {
    key: 'Cohort_Specialist',
    label: 'Pairwise & IPCW Specialist',
    family: 'OppCox / Compact H7+Pair',
    weightT1: 0.02,
    weightT2: 0.04,
    description:
      'Trial uses Wide_Clin_Super (0.40 Opponent Cox + 0.30 Balanced Pairwise Logit + 0.30 IPCW Wide Horizon). Registry uses Compact_IPCW_P (7-horizon IPCW CatBoost + Pairwise Logit).',
    featuresUsed: 'Clinical fields (ST1) / K2 + MEAS longitudinal summary (ST2)',
  },
];

export const V1_INTERNAL_FAMILIES = [
  { name: 'CatBoost AFT (Multi-Scale)', weight: 0.30, type: 'SurvivalAft Normal (4 scales)' },
  { name: 'Poly2Kernel Pairwise', weight: 0.26, type: 'Degree-2 RKHS L-BFGS ranker' },
  { name: 'GapPoly2 Pairwise', weight: 0.16, type: 'Log-time-gap weighted RKHS' },
  { name: 'SplinePairwise', weight: 0.10, type: 'B-spline (n=4, deg=2) + logit' },
  { name: 'CoxRidge (FE v3)', weight: 0.10, type: 'Breslow NLL with rank-Gauss' },
  { name: 'Pairwise ElasticNet', weight: 0.08, type: 'FISTA proximal L1+L2 ranker' },
] as const;

export const DATA_TABLE_DOMAINS = [
  {
    table: 'Patient Baseline',
    prefix: 'p_',
    keyColumns: ['AGEGROUP', 'MENOSTAT', 'STAGEINIT', 'STAGEBSL', 'STAGEINITDAY', 'METALOC1–6', 'RECSTATUS1–3', 'HISTGRAD', 'AEACNRIB', 'THERAPY1–5'],
    engineered: ['p_denovo', 'p_recurrent_logdx', 'p_recency_rec_dx_1095', 'p_liver_or_brain', 'p_visceral_cnt', 'p_bone_only', 'p_pr_neg', 'p_high_grade_x_pr_neg'],
    rationale: 'Captures core tumor biology, receptor profile, anatomical burden, disease-free interval, and baseline treatment regimen.',
  },
  {
    table: 'VS (Vitals)',
    prefix: 'v_',
    keyColumns: ['HRTRATE', 'DIABP', 'SYSBP', 'WEIGHT', 'HEIGHT'],
    engineered: ['v_BMI_mean', 'v_BSA_mean', 'v_PULSE_PRESSURE_mean', 'v_MEAN_AP_mean', 'v_SHOCK_INDEX_mean', 'v_wpct_last', 'v_wloss_ge3'],
    rationale: 'Tracks physiological stress, hemodynamic reserve, and unintentional weight loss (≥3%) as an early progression signal.',
  },
  {
    table: 'ECOG',
    prefix: 'e_',
    keyColumns: ['ECOGDAY', 'ECOG'],
    engineered: ['e_ECOG_first', 'e_ECOG_last', 'e_ECOG_max', 'e_ECOG_slope', 'e_worse', 'e_ever_ge1', 'e_ever_ge2'],
    rationale: 'Functional performance status deterioration during the first 99 days strongly predicts earlier clinical progression.',
  },
  {
    table: 'ECG',
    prefix: 'g_',
    keyColumns: ['QTCFTIME', 'QTINTERV', 'RRINTERV', 'EGHEARTRAT', 'QTINTERCAT'],
    engineered: ['g_QTCF_R_mean', 'g_QTCF_R_last', 'g_QTCF_R_delta', 'g_RR_R_mean', 'g_qtcf_ge450'],
    rationale: 'Computes Fridericia-corrected QTcF clipped to [300, 650] ms for cardiac safety; excludes protocol-sensitive QRS and PR intervals.',
  },
  {
    table: 'QS1 & QS2 (QoL)',
    prefix: 'q_',
    keyColumns: ['SCORE1', 'SCORE2', 'SCORE3', 'SCORE4', 'SCORE5'],
    engineered: ['q_FUNC_mean', 'q_SYMP_mean', 'q_GLOBAL_RESERVE_mean', 'q_GLOBAL_RESERVE_delta', 'q_ecog_x_symp', 'q_ecog_x_res'],
    rationale: 'Combines patient-reported functioning (1, 2, 5) against symptom burden (3, 4) into a normalized Global Reserve index.',
  },
  {
    table: 'PriorMED',
    prefix: 'm_',
    keyColumns: ['PTMEDSTARTDAY', 'PTMEDENDDAY', 'PTMEDNAM', 'PTMEDSET', 'PTMEDBRESP', 'PTMEDREAS'],
    engineered: ['m_n', 'm_reas_prog', 'm_resp_pd', 'm_endo_res', 'm_endo_primary_res', 'm_recency_end_365', 'm_last_start_over_dx'],
    rationale: 'Quantifies prior systemic treatment burden, treatment-free interval, and primary/acquired endocrine resistance flags.',
  },
  {
    table: 'PriorRAD',
    prefix: 'r_',
    keyColumns: ['RADIOSTARTDAY', 'RADIOENDDAY', 'RADIOSET', 'RADIOLOC'],
    engineered: ['r_n', 'r_log_last_start', 'r_log_last_end', 'r_recency_start_730', 'r_set1_recency'],
    rationale: 'Records prior radiotherapy exposure and recency relative to baseline landmark.',
  },
  {
    table: 'PriorSUR',
    prefix: 's_',
    keyColumns: ['SURGERYDAY', 'SURGERYRESIDIS'],
    engineered: ['s_n', 's_log_last', 's_recency_730', 's_resid'],
    rationale: 'Captures prior surgical intervention timing and residual disease status.',
  },
] as const;

export const EXCLUDED_ARTIFACTS = [
  'Visit schedule counts (n_VS, n_ECOG, n_ECG, n_QS1, n_QS2)',
  'Recording totals (SAECOUNT, CTCCOUNT, MHCOUNT, CMCOUNT) in V1 C3',
  'Sparse MedDRA & ATC flags (SAESOC_, SAEHLG_, CTCSOC_, CMATC_)',
  'QRS and PR ECG intervals (protocol-dependent across trial vs registry)',
  'Registry missingness indicator flags (isna_*) in pure biological models',
] as const;

export function getCohortLabel(studyType: StudyType): string {
  return studyType === 1 ? 'Clinical Trial (ST1)' : 'Registry Cohort (ST2)';
}

export function getSubModelWeight(spec: SubModelMeta, studyType: StudyType): number {
  return studyType === 1 ? spec.weightT1 : spec.weightT2;
}

export function getSubModelLabel(spec: SubModelMeta, studyType: StudyType): string {
  if (spec.key === 'Trio_Exact') {
    return studyType === 1 ? 'Clinical Cox Trio (ST1)' : 'Clinical Cox Trio (ST2)';
  }
  if (spec.key === 'Day100_Head') {
    return studyType === 1 ? 'Day-100 Trial Head' : 'Day-100 Registry Head';
  }
  if (spec.key === 'Cohort_Specialist') {
    return studyType === 1 ? 'Wide_Clin_Super (ST1)' : 'Compact_IPCW_P (ST2)';
  }
  return spec.label;
}
