export type StudyType = 1 | 2;

export type RiskTier = 'Low' | 'Moderate' | 'High' | 'Very High';

export interface PatientProfile {
  id: string;
  label: string;
  studyType: StudyType; // 1 = Clinical Trial, 2 = Registry

  // Baseline patient table
  ageGroup: 1 | 2 | 3 | 4 | 5; // 1=<45, 2=45-54, 3=55-64, 4=65-74, 5=75+
  menoStat: 1 | 2; // 1 = Pre/Perimenopausal, 2 = Postmenopausal
  stageInit: number; // 1-4 = Stage I/II, 5-7 = Stage III, 8 = De novo Stage IV
  stageBsl: number; // 4 = III, 8 = IV
  dxDaysAgo: number; // -STAGEINITDAY (>= 0)
  histGrade: 1 | 2 | 3 | 4; // 1-4 histological grade
  meta: boolean;
  locRegional: boolean; // LOC

  // Metastatic sites METALOC1..6
  metaLung: boolean; // METALOC1 (visceral)
  metaBone: boolean; // METALOC2
  metaBrain: boolean; // METALOC3 (CNS / visceral)
  metaLiver: boolean; // METALOC4 (visceral)
  metaPleura: boolean; // METALOC5 (visceral)
  metaOther: boolean; // METALOC6

  // Receptor status RECSTATUS1..3 (1 = positive, 0 = negative)
  rec1Positive: boolean; // ER-like
  rec2Positive: boolean; // PR-like
  rec3Positive: boolean; // HR/secondary marker

  // Baseline therapy flags & AE dose modification
  therFulvestrant: boolean; // THERAPY1
  therAI: boolean; // THERAPY2
  therTamoxifen: boolean; // THERAPY3
  therOFS: boolean; // THERAPY4
  therOther: boolean; // THERAPY5
  aeRibAction: 0 | 1 | 2; // 0 = None, 1 = Dose reduced, 2 = Interrupted

  // PriorMED, PriorRAD, PriorSUR
  priorMedCount: number; // m_n
  priorMedProgReason: boolean; // PTMEDREAS == 1
  priorMedRespPD: boolean; // PTMEDBRESP == 4
  priorMedAdjuvant: boolean; // PTMEDSET == 1
  priorMedNeoadjuvant: boolean; // PTMEDSET == 2
  priorMedMetastatic: boolean; // PTMEDSET == 3
  priorMedLastStartDays: number; // -max(PTMEDSTARTDAY)
  priorMedLastEndDays: number; // -max(PTMEDENDDAY)
  priorMedFirstStartDays: number; // -min(PTMEDSTARTDAY)
  priorMedOngoing: boolean;
  priorRadCount: number;
  priorRadLastStartDays: number;
  priorSurCount: number;
  priorSurLastDays: number;
  priorSurResidual: boolean;

  // Longitudinal Vitals (VS)
  sysBp: number;
  diaBp: number;
  hrtRate: number;
  weightKg: number;
  heightCm: number;
  weightChangePct: number; // v_wpct_last (%)

  // ECG (Fridericia QTcF)
  qtcfMs: number;
  qtIntervMs: number;
  rrIntervMs: number;
  qtIntervDeltaMs: number;

  // ECOG Performance Status
  ecogBase: 0 | 1 | 2 | 3;
  ecogLatest: 0 | 1 | 2 | 3;
  ecogMax: 0 | 1 | 2 | 3;

  // QoL Scores (QS1: SCORE1-3, QS2: SCORE4-5)
  score1Func: number; // 0-100 higher better (physical/global)
  score2Role: number; // 0-100 higher better (role/emotional)
  score3Symp: number; // 0-100 higher worse (fatigue/pain)
  score4Symp: number; // 0-100 higher worse (distress/GI)
  score5Well: number; // 0-100 higher better (overall wellness)
}

export interface EngineeredFeatures {
  nMeta: number;
  visceralCount: number;
  isBoneOnly: boolean;
  hasLiverOrBrain: boolean;
  isDeNovo: boolean;
  isRecurrent: boolean;
  isHighGrade: boolean;
  isPrNeg: boolean;
  isErOrPrNeg: boolean;
  endoResistance: boolean;
  endoPrimaryResistance: boolean;
  logDxDays: number;
  recDxRecency1095: number;
  recDxRecency365: number;
  medEndRecency365: number;
  medStartRecency730: number;
  radStartRecency730: number;
  surRecency730: number;
  priorMaxRecency: number;
  bmi: number;
  bsa: number;
  pulsePressure: number;
  meanAp: number;
  shockIndex: number;
  ppRatio: number;
  qtcfClipped: number;
  qtcfComputedFromRr: number;
  qtcfGe450: boolean;
  qtcfGt480: boolean;
  ecogWorsened: boolean;
  ecogImproved: boolean;
  weightLossGe3: boolean;
  qFuncMean: number;
  qSympMean: number;
  qGlobalReserve: number;
  qEcogXSymp: number;
  qEcogXRes: number;
}

export interface HazardInterval {
  index: number;
  label: string;
  startDay: number;
  endDay: number;
  weight: number;
  intervalHazard: number;
  survivalAtEnd: number;
  recurrenceProbAtEnd: number;
  recurrenceLowCi: number;
  recurrenceHighCi: number;
  baselineSurvivalAtEnd: number;
  baselineRecurrenceProbAtEnd: number;
}

export interface ModelConfidence {
  agreementScore: number; // 0..100 based on dispersion across the 7 ensemble heads
  confidenceLabel: 'High' | 'Moderate' | 'Guarded';
  subModelStdPct: number; // standard deviation in percentage points (0..100 scale)
  subModelRangePct: number; // max - min spread across sub-models
  ciHalfWidth1yPct: number; // 95% interval half-width at 1 year in %
  ci1yLow: number; // 0..1
  ci1yHigh: number; // 0..1
  ci2yLow: number; // 0..1
  ci2yHigh: number; // 0..1
  coreTriumvirateShare: number; // 0.84 (ST1) or 0.78 (ST2)
  inputCompletenessPct: number; // % of clinical domains actively parameterized
  biologicalPurityNote: string;
}

export interface DomainRiskFactor {
  domain: string;
  score: number; // 0..100 normalized risk severity
  baseline: number; // reference cohort average 0..100
  detail: string;
}

export interface GlobalFeatureImportance {
  feature: string;
  label: string;
  domain: string;
  importance: number; // normalized 0..100 relative weight in ensemble
  patientImpact: number; // signed log-hazard contribution for this patient
}

export interface SubModelScore {
  key: string;
  label: string;
  weight: number;
  family: string;
  description: string;
  rawLogHazard: number;
  riskPercentile: number; // 0..1
  weightedContribution: number;
}

export interface FeatureAttribution {
  feature: string;
  domain: string;
  label: string;
  valueDisplay: string;
  logHazardContribution: number; // + increases risk, - decreases risk
}

export interface PredictionResult {
  studyType: StudyType;
  cohortName: string;
  features: EngineeredFeatures;
  totalLogHazard: number;
  riskPercentile: number; // 0..1 calibrated against synthetic cohort distribution
  riskTier: RiskTier;
  prob90d: number;
  prob180d: number;
  prob365d: number;
  prob540d: number;
  prob730d: number;
  prob1095d: number;
  prob1825d: number;
  medianPfsDays: number;
  medianPfsReached: boolean;
  confidence: ModelConfidence;
  domainRiskFactors: DomainRiskFactor[];
  featureImportances: GlobalFeatureImportance[];
  intervals: HazardInterval[];
  subModels: SubModelScore[];
  attributions: FeatureAttribution[];
  dominantDrivers: string[];
}

export interface SavedAssessment {
  savedAt: string;
  patient: PatientProfile;
  summary: {
    riskPercentile: number;
    riskTier: RiskTier;
    prob365d: number;
    prob730d: number;
    medianPfsDays: number;
  };
}
