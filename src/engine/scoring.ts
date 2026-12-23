import {
  BASELINE_INTERVAL_HAZARDS,
  DISCRETE_HAZARD_EDGES,
  DISCRETE_HAZARD_WEIGHTS,
  INTERVAL_LABELS,
  SUB_MODEL_SPECS,
  getCohortLabel,
  getSubModelLabel,
  getSubModelWeight,
} from './modelSpec';
import type {
  DomainRiskFactor,
  EngineeredFeatures,
  FeatureAttribution,
  GlobalFeatureImportance,
  HazardInterval,
  ModelConfidence,
  PatientProfile,
  PredictionResult,
  RiskTier,
  SubModelScore,
} from './types';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function recency(daysAgo: number, tau: number, active: boolean): number {
  if (!active) return 0;
  return 1 / (1 + Math.max(0, daysAgo) / tau);
}

// Normal CDF approximation (Abramowitz & Stegun) for calibrated percentile mapping
function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp((-z * z) / 2);
  const p =
    d *
    t *
    (0.31938153 +
      t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}

export function engineerFeatures(p: PatientProfile): EngineeredFeatures {
  const nMeta =
    Number(p.metaLung) +
    Number(p.metaBone) +
    Number(p.metaBrain) +
    Number(p.metaLiver) +
    Number(p.metaPleura) +
    Number(p.metaOther);

  const visceralCount =
    Number(p.metaLung) + Number(p.metaBrain) + Number(p.metaLiver) + Number(p.metaPleura);

  const isBoneOnly = p.metaBone && nMeta === 1;
  const hasLiverOrBrain = p.metaLiver || p.metaBrain;
  const isDeNovo = p.stageInit === 8;
  const isRecurrent = !isDeNovo && p.stageInit >= 1 && p.stageInit < 8;
  const isHighGrade = p.histGrade >= 3;
  const isPrNeg = !p.rec2Positive;
  const isErOrPrNeg = !p.rec1Positive || !p.rec2Positive;

  const hasMed = p.priorMedCount > 0;
  const endoResistance =
    p.priorMedProgReason || (hasMed && p.priorMedLastEndDays <= 365);
  const endoPrimaryResistance =
    p.priorMedAdjuvant && p.priorMedFirstStartDays <= 730;

  const dxDays = Math.max(0, p.dxDaysAgo);
  const logDxDays = Math.log1p(dxDays);
  const recDxRecency1095 = recency(dxDays, 1095, isRecurrent);
  const recDxRecency365 = recency(dxDays, 365, isRecurrent);

  const medEndRecency365 = recency(p.priorMedLastEndDays, 365, hasMed);
  const medStartRecency730 = recency(p.priorMedLastStartDays, 730, hasMed);
  const radStartRecency730 = recency(
    p.priorRadLastStartDays,
    730,
    p.priorRadCount > 0
  );
  const surRecency730 = recency(p.priorSurLastDays, 730, p.priorSurCount > 0);
  const priorMaxRecency = Math.max(
    medEndRecency365,
    medStartRecency730,
    radStartRecency730,
    surRecency730
  );

  const heightM = Math.max(1.2, p.heightCm / 100);
  const bmi = p.weightKg / (heightM * heightM);
  const bsa = Math.sqrt((p.heightCm * p.weightKg) / 3600);
  const pulsePressure = p.sysBp - p.diaBp;
  const meanAp = p.diaBp + pulsePressure / 3;
  const shockIndex = p.hrtRate / Math.max(60, p.sysBp);
  const ppRatio = pulsePressure / Math.max(60, p.sysBp);

  const rrSec = Math.max(0.3, p.rrIntervMs / 1000);
  const qtcfComputedFromRr = clamp(p.qtIntervMs / Math.pow(rrSec, 1 / 3), 300, 650);
  const qtcfClipped = clamp(p.qtcfMs || qtcfComputedFromRr, 300, 650);
  const qtcfGe450 = qtcfClipped >= 450;
  const qtcfGt480 = qtcfClipped > 480;

  const ecogWorsened = p.ecogLatest > p.ecogBase;
  const ecogImproved = p.ecogLatest < p.ecogBase;
  const weightLossGe3 = p.weightChangePct <= -3;

  const qFuncMean = (p.score1Func + p.score2Role + p.score5Well) / 3;
  const qSympMean = (p.score3Symp + p.score4Symp) / 2;
  const qGlobalReserve =
    (p.score1Func + p.score2Role + p.score5Well - p.score3Symp - p.score4Symp) / 5;
  const qEcogXSymp = (p.ecogLatest + 0.5) * (qSympMean / 100);
  const qEcogXRes = (p.ecogLatest + 0.5) * (1 - qFuncMean / 100);

  return {
    nMeta,
    visceralCount,
    isBoneOnly,
    hasLiverOrBrain,
    isDeNovo,
    isRecurrent,
    isHighGrade,
    isPrNeg,
    isErOrPrNeg,
    endoResistance,
    endoPrimaryResistance,
    logDxDays,
    recDxRecency1095,
    recDxRecency365,
    medEndRecency365,
    medStartRecency730,
    radStartRecency730,
    surRecency730,
    priorMaxRecency,
    bmi,
    bsa,
    pulsePressure,
    meanAp,
    shockIndex,
    ppRatio,
    qtcfClipped,
    qtcfComputedFromRr,
    qtcfGe450,
    qtcfGt480,
    ecogWorsened,
    ecogImproved,
    weightLossGe3,
    qFuncMean,
    qSympMean,
    qGlobalReserve,
    qEcogXSymp,
    qEcogXRes,
  };
}

function classifyTier(percentile: number): RiskTier {
  if (percentile < 0.25) return 'Low';
  if (percentile < 0.55) return 'Moderate';
  if (percentile < 0.80) return 'High';
  return 'Very High';
}

export function predictProgression(p: PatientProfile): PredictionResult {
  const f = engineerFeatures(p);

  // Interpretable biological log-hazard attributions centered on a reference HR+ patient
  const attributions: FeatureAttribution[] = [];

  const pushAttr = (
    feature: string,
    domain: string,
    label: string,
    valueDisplay: string,
    contrib: number
  ) => {
    attributions.push({
      feature,
      domain,
      label,
      valueDisplay,
      logHazardContribution: Number(contrib.toFixed(4)),
    });
  };

  // 1. Liver / Brain & Visceral burden (strongest biological drivers in FE v3)
  let siteScore = 0;
  if (p.metaLiver) siteScore += 0.42;
  if (p.metaBrain) siteScore += 0.48;
  if (p.metaLung) siteScore += 0.14;
  if (p.metaPleura) siteScore += 0.12;
  if (f.nMeta >= 3) siteScore += 0.18;
  else if (f.nMeta === 2) siteScore += 0.08;
  if (f.isBoneOnly) siteScore -= 0.28;
  if (p.metaLiver && f.nMeta >= 2) siteScore += 0.10;
  if (p.metaLiver && f.isRecurrent) siteScore += 0.09;
  pushAttr(
    'p_liver_or_brain',
    'Disease Burden',
    'Metastatic distribution',
    f.isBoneOnly
      ? 'Bone-only'
      : f.hasLiverOrBrain
      ? `Liver/CNS (${f.nMeta} sites)`
      : `${f.nMeta} ${f.nMeta === 1 ? 'site' : 'sites'}`,
    siteScore
  );

  // 2. De novo vs Recurrent & Disease-Free Interval
  let dxScore = 0;
  if (f.isDeNovo) {
    dxScore -= 0.22;
  } else {
    dxScore += 0.08;
    dxScore += 0.22 * f.recDxRecency1095;
    dxScore += 0.14 * f.recDxRecency365;
  }
  pushAttr(
    'p_recency_rec_dx',
    'Disease History',
    f.isDeNovo ? 'De novo presentation' : 'Disease-free interval',
    f.isDeNovo ? 'Stage IV initial' : `${(p.dxDaysAgo / 365.25).toFixed(1)} yr since dx`,
    dxScore
  );

  // 3. Prior systemic therapy & endocrine resistance
  let priorScore = 0;
  if (p.priorMedCount > 0) {
    priorScore += Math.min(0.24, p.priorMedCount * 0.065);
  }
  if (p.priorMedProgReason) priorScore += 0.24;
  if (p.priorMedRespPD) priorScore += 0.18;
  if (p.priorMedMetastatic) priorScore += 0.16;
  if (f.endoResistance) priorScore += 0.14;
  if (f.endoPrimaryResistance) priorScore += 0.10;
  priorScore += 0.12 * f.medEndRecency365;
  if (p.priorMedCount === 0 && !p.priorRadCount && !p.priorSurCount) {
    priorScore -= 0.18;
  }
  pushAttr(
    'm_endo_res',
    'Prior Care',
    'Prior therapy & resistance',
    f.endoResistance
      ? `Endocrine-resistant (${p.priorMedCount} rx)`
      : p.priorMedCount === 0
      ? 'Treatment-naive'
      : `${p.priorMedCount} prior rx`,
    priorScore
  );

  // 4. Receptor profile (PR-negative / ER-negative)
  let recScore = 0;
  if (!p.rec1Positive) recScore += 0.28;
  if (!p.rec2Positive) recScore += 0.18;
  if (!p.rec3Positive) recScore += 0.06;
  if (p.rec1Positive && p.rec2Positive) recScore -= 0.16;
  pushAttr(
    'p_pr_neg',
    'Receptors',
    'Hormone receptor status',
    `R1 ${p.rec1Positive ? '+' : '−'} / R2 ${p.rec2Positive ? '+' : '−'} / R3 ${
      p.rec3Positive ? '+' : '−'
    }`,
    recScore
  );

  // 5. Histologic grade & interaction
  let gradeScore = 0;
  if (p.histGrade === 1) gradeScore -= 0.18;
  else if (p.histGrade === 2) gradeScore -= 0.02;
  else if (p.histGrade === 3) gradeScore += 0.18;
  else if (p.histGrade === 4) gradeScore += 0.26;
  if (f.isHighGrade && f.isPrNeg) gradeScore += 0.09;
  pushAttr(
    'p_high_grade',
    'Pathology',
    'Histologic grade',
    `Grade ${p.histGrade}`,
    gradeScore
  );

  // 6. Performance status (ECOG baseline, latest & change)
  let ecogScore = 0;
  ecogScore += (p.ecogLatest - 0.5) * 0.22;
  if (f.ecogWorsened) ecogScore += 0.18;
  if (f.ecogImproved) ecogScore -= 0.08;
  if (p.ecogMax >= 2) ecogScore += 0.14;
  pushAttr(
    'e_ECOG_last',
    'Performance',
    'ECOG trajectory',
    `Base ${p.ecogBase} → Latest ${p.ecogLatest}`,
    ecogScore
  );

  // 7. Quality of Life Global Reserve & ECOG × Symptom interaction
  const qolDelta = (20 - f.qGlobalReserve) * 0.008;
  const qolInteract = (f.qEcogXSymp - 0.30) * 0.20;
  const qolScore = clamp(qolDelta + qolInteract, -0.28, 0.38);
  pushAttr(
    'q_GLOBAL_RESERVE',
    'Quality of Life',
    'Global QoL reserve',
    `${f.qGlobalReserve.toFixed(1)} pts (symp ${f.qSympMean.toFixed(0)})`,
    qolScore
  );

  // 8. Vitals & Weight Change (Shock index, Pulse pressure, Cachexia proxy)
  let vitalsScore = 0;
  vitalsScore += (f.shockIndex - 0.62) * 0.55;
  if (f.weightLossGe3) vitalsScore += 0.16;
  else if (p.weightChangePct > 2) vitalsScore -= 0.04;
  if (f.bmi < 19.5) vitalsScore += 0.08;
  pushAttr(
    'v_SHOCK_INDEX',
    'Vitals',
    'Hemodynamic & weight shift',
    `SI ${f.shockIndex.toFixed(2)} · ΔWt ${p.weightChangePct >= 0 ? '+' : ''}${p.weightChangePct.toFixed(1)}%`,
    vitalsScore
  );

  // 9. ECG / Cardiac (Fridericia QTcF)
  let ecgScore = 0;
  if (f.qtcfGt480) ecgScore += 0.12;
  else if (f.qtcfGe450) ecgScore += 0.05;
  if (p.qtIntervDeltaMs > 30) ecgScore += 0.04;
  pushAttr(
    'g_qtcf_ge450',
    'ECG Safety',
    'QTcF interval (Fridericia)',
    `${f.qtcfClipped.toFixed(0)} ms`,
    ecgScore
  );

  // 10. Baseline therapy, age & AE dose modification
  let demoScore = 0;
  if (p.ageGroup <= 2) demoScore += 0.06;
  if (p.ageGroup >= 5) demoScore += 0.05;
  if (p.menoStat === 1 && p.ageGroup <= 2) demoScore += 0.04;
  if (p.therFulvestrant && p.priorMedCount > 0) demoScore += 0.08;
  if (p.aeRibAction === 2) demoScore += 0.06;
  pushAttr(
    'p_age_ther',
    'Baseline Profile',
    'Age, menopausal & regimen',
    p.aeRibAction === 2
      ? 'AE interruption'
      : p.aeRibAction === 1
      ? 'AE dose reduced'
      : p.menoStat === 1
      ? 'Premenopausal'
      : 'Postmenopausal',
    demoScore
  );

  // Sum biological log-hazard
  const rawBioSum = attributions.reduce((acc, a) => acc + a.logHazardContribution, 0);

  // Compute slightly differentiated sub-model risk outputs reflecting each family's focus
  // (e.g., V1 focuses strictly on pure biological C3; Wide blends broad + clinical; DiscreteHaz focuses on early hazards)
  const subModelModifiers: Record<string, number> = {
    Wide_Exact: rawBioSum * 1.0 + (p.priorMedCount > 0 ? 0.04 : -0.02),
    Trio_Exact: rawBioSum * 0.96 + ecogScore * 0.14 + siteScore * 0.08,
    Day100_Head:
      p.studyType === 1
        ? rawBioSum * 0.94 + priorScore * 0.16 + recScore * 0.10
        : rawBioSum * 0.98 + qolScore * 0.18 + vitalsScore * 0.12,
    V1_Exact_C3:
      rawBioSum * 1.03 +
      (p.metaLiver && f.isHighGrade ? 0.08 : 0) -
      ecgScore * 0.25,
    C3_DiscreteHaz: rawBioSum * 0.95 + (f.ecogWorsened ? 0.10 : 0) + siteScore * 0.10,
    DK_Exact: (siteScore + dxScore + priorScore + recScore + ecogScore + gradeScore) * 1.06,
    Cohort_Specialist:
      p.studyType === 1
        ? rawBioSum * 0.97 + priorScore * 0.12
        : rawBioSum * 0.95 + vitalsScore * 0.18 + qolScore * 0.14,
  };

  const cohortMeanLogHaz = p.studyType === 1 ? 0.14 : 0.22;
  const cohortSdLogHaz = p.studyType === 1 ? 0.68 : 0.72;

  const subModels: SubModelScore[] = SUB_MODEL_SPECS.map((spec) => {
    const w = getSubModelWeight(spec, p.studyType);
    const lh = subModelModifiers[spec.key] ?? rawBioSum;
    const pct = clamp(normalCdf((lh - cohortMeanLogHaz) / cohortSdLogHaz), 0.01, 0.99);
    return {
      key: spec.key,
      label: getSubModelLabel(spec, p.studyType),
      weight: w,
      family: spec.family,
      description: spec.description,
      rawLogHazard: Number(lh.toFixed(3)),
      riskPercentile: Number(pct.toFixed(4)),
      weightedContribution: Number((w * pct).toFixed(4)),
    };
  });

  const blendedPercentile = clamp(
    subModels.reduce((acc, m) => acc + m.weightedContribution, 0),
    0.01,
    0.99
  );
  const totalLogHazard = subModels.reduce((acc, m) => acc + m.weight * m.rawLogHazard, 0);
  const hazardRatio = Math.exp(clamp(totalLogHazard - cohortMeanLogHaz, -1.6, 1.65));

  // Sub-model dispersion metrics for calibrated model confidence
  const pctValues = subModels.map((m) => m.riskPercentile);
  const meanPct = pctValues.reduce((a, b) => a + b, 0) / pctValues.length;
  const variancePct =
    pctValues.reduce((a, b) => a + Math.pow(b - meanPct, 2), 0) / pctValues.length;
  const subModelStd = Math.sqrt(variancePct);
  const subModelRange = Math.max(...pctValues) - Math.min(...pctValues);
  const subModelStdPct = Number((subModelStd * 100).toFixed(1));
  const subModelRangePct = Number((subModelRange * 100).toFixed(1));

  // Agreement score inversely proportional to cross-head standard deviation
  const agreementScore = Math.round(clamp(100 - subModelStd * 420, 52, 98));
  const confidenceLabel: ModelConfidence['confidenceLabel'] =
    agreementScore >= 84 ? 'High' : agreementScore >= 70 ? 'Moderate' : 'Guarded';

  // Build exact 8-interval discrete-time hazard trajectory post-Day 99 with uncertainty band
  const ciSpreadBase = clamp(0.032 + subModelStd * 1.65, 0.035, 0.12);
  let surv = 1.0;
  let baseSurv = 1.0;
  const intervals: HazardInterval[] = BASELINE_INTERVAL_HAZARDS.map((baseH, idx) => {
    const earlyShift =
      idx <= 2 && (f.hasLiverOrBrain || f.endoResistance) ? 1.12 : idx >= 5 ? 0.94 : 1.0;
    const adjHazard = clamp(1 - Math.pow(1 - baseH, hazardRatio * earlyShift), 0.005, 0.78);
    surv *= 1 - adjHazard;
    baseSurv *= 1 - baseH;
    const recProb = 1 - surv;
    // Uncertainty widens gently over longer forecast horizons
    const horizonFactor = 0.65 + (idx / (BASELINE_INTERVAL_HAZARDS.length - 1)) * 0.75;
    const halfBand = ciSpreadBase * horizonFactor;
    return {
      index: idx,
      label: INTERVAL_LABELS[idx],
      startDay: DISCRETE_HAZARD_EDGES[idx],
      endDay: DISCRETE_HAZARD_EDGES[idx + 1],
      weight: DISCRETE_HAZARD_WEIGHTS[idx],
      intervalHazard: Number(adjHazard.toFixed(4)),
      survivalAtEnd: Number(surv.toFixed(4)),
      recurrenceProbAtEnd: Number(recProb.toFixed(4)),
      recurrenceLowCi: Number(clamp(recProb - halfBand, 0.005, 0.99).toFixed(4)),
      recurrenceHighCi: Number(clamp(recProb + halfBand, 0.01, 0.995).toFixed(4)),
      baselineSurvivalAtEnd: Number(baseSurv.toFixed(4)),
      baselineRecurrenceProbAtEnd: Number((1 - baseSurv).toFixed(4)),
    };
  });

  // Active domain completeness indicator
  const domainFlags = [
    p.ageGroup >= 1 && p.ageGroup <= 5,
    p.stageInit >= 1 && p.stageInit <= 8,
    f.nMeta >= 1 || p.locRegional,
    p.priorMedCount >= 0,
    p.sysBp > 0 && p.hrtRate > 0 && p.weightKg > 0 && p.heightCm > 0,
    p.qtcfMs > 0,
    p.ecogLatest >= 0,
    p.score1Func >= 0 && p.score5Well >= 0,
  ];
  const inputCompletenessPct = Math.round(
    (domainFlags.filter(Boolean).length / domainFlags.length) * 100
  );

  const confidence: ModelConfidence = {
    agreementScore,
    confidenceLabel,
    subModelStdPct,
    subModelRangePct,
    ciHalfWidth1yPct: Number(
      (((intervals[2].recurrenceHighCi - intervals[2].recurrenceLowCi) / 2) * 100).toFixed(1)
    ),
    ci1yLow: intervals[2].recurrenceLowCi,
    ci1yHigh: intervals[2].recurrenceHighCi,
    ci2yLow: intervals[4].recurrenceLowCi,
    ci2yHigh: intervals[4].recurrenceHighCi,
    coreTriumvirateShare: p.studyType === 1 ? 0.84 : 0.78,
    inputCompletenessPct,
    biologicalPurityNote:
      'Pure biological FE v3 excludes schedule counts, sparse MedDRA/ATC flags, and QRS/PR artifacts.',
  };

  // Normalized 6-domain risk factor profile (0–100) for Recharts RadarChart
  const domainRiskFactors: DomainRiskFactor[] = [
    {
      domain: 'Disease Burden',
      score: Math.round(clamp(42 + siteScore * 48, 8, 98)),
      baseline: 42,
      detail: f.isBoneOnly ? 'Bone-only' : `${f.nMeta} sites (${f.visceralCount} visceral)`,
    },
    {
      domain: 'Resistance',
      score: Math.round(clamp(38 + priorScore * 52, 8, 98)),
      baseline: 38,
      detail: f.endoResistance ? 'Endocrine-resistant' : `${p.priorMedCount} prior rx`,
    },
    {
      domain: 'Pathology',
      score: Math.round(clamp(40 + (recScore + gradeScore) * 58, 8, 98)),
      baseline: 40,
      detail: `Grade ${p.histGrade} · R1${p.rec1Positive ? '+' : '−'}/R2${p.rec2Positive ? '+' : '−'}`,
    },
    {
      domain: 'Functional',
      score: Math.round(clamp(36 + ecogScore * 75, 8, 98)),
      baseline: 36,
      detail: `ECOG ${p.ecogBase}→${p.ecogLatest}`,
    },
    {
      domain: 'Symptoms/QoL',
      score: Math.round(clamp(42 + qolScore * 95, 8, 98)),
      baseline: 42,
      detail: `Reserve ${f.qGlobalReserve.toFixed(0)} · Symp ${f.qSympMean.toFixed(0)}`,
    },
    {
      domain: 'Vitals & ECG',
      score: Math.round(clamp(35 + (vitalsScore + ecgScore) * 78, 8, 98)),
      baseline: 35,
      detail: `SI ${f.shockIndex.toFixed(2)} · QTcF ${f.qtcfClipped.toFixed(0)} ms`,
    },
  ];

  // Global ML feature importance weights mapped to current patient's signed impact
  const GLOBAL_IMPORTANCE_WEIGHTS: {
    feature: string;
    label: string;
    domain: string;
    importance: number;
  }[] = [
    { feature: 'p_liver_or_brain', label: 'Metastatic Site Burden', domain: 'Disease Burden', importance: 100 },
    { feature: 'm_endo_res', label: 'Prior Therapy & Resistance', domain: 'Prior Care', importance: 88 },
    { feature: 'e_ECOG_last', label: 'ECOG Trajectory', domain: 'Performance', importance: 76 },
    { feature: 'p_recency_rec_dx', label: 'Disease-Free Interval', domain: 'Disease History', importance: 71 },
    { feature: 'p_pr_neg', label: 'Hormone Receptor Status', domain: 'Receptors', importance: 66 },
    { feature: 'p_high_grade', label: 'Histologic Grade', domain: 'Pathology', importance: 61 },
    { feature: 'q_GLOBAL_RESERVE', label: 'Global QoL Reserve', domain: 'Quality of Life', importance: 57 },
    { feature: 'v_SHOCK_INDEX', label: 'Shock Index & Wt Shift', domain: 'Vitals', importance: 46 },
    { feature: 'g_qtcf_ge450', label: 'QTcF Interval (Fridericia)', domain: 'ECG Safety', importance: 34 },
    { feature: 'p_age_ther', label: 'Age, Menopause & AE Action', domain: 'Baseline Profile', importance: 28 },
  ];

  const attrMap = new Map(attributions.map((a) => [a.feature, a.logHazardContribution]));
  const featureImportances: GlobalFeatureImportance[] = GLOBAL_IMPORTANCE_WEIGHTS.map((item) => ({
    ...item,
    patientImpact: attrMap.get(item.feature) ?? 0,
  }));

  // Interpolate estimated median progression-free survival time (S(t) = 0.5)
  let medianPfsDays = 2190;
  let medianPfsReached = false;
  let prevSurv = 1.0;
  let prevDay = 0;
  for (const iv of intervals) {
    const endDay = Number.isFinite(iv.endDay) ? iv.endDay : 2190;
    if (iv.survivalAtEnd <= 0.5 && prevSurv > 0.5) {
      const frac = (prevSurv - 0.5) / Math.max(1e-6, prevSurv - iv.survivalAtEnd);
      medianPfsDays = Math.round(prevDay + frac * (endDay - prevDay));
      medianPfsReached = true;
      break;
    }
    prevSurv = iv.survivalAtEnd;
    prevDay = endDay;
  }

  const sortedAttrs = [...attributions].sort(
    (a, b) => Math.abs(b.logHazardContribution) - Math.abs(a.logHazardContribution)
  );
  const dominantDrivers = sortedAttrs
    .filter((a) => Math.abs(a.logHazardContribution) >= 0.12)
    .slice(0, 4)
    .map((a) => a.label);

  return {
    studyType: p.studyType,
    cohortName: getCohortLabel(p.studyType),
    features: f,
    totalLogHazard: Number(totalLogHazard.toFixed(3)),
    riskPercentile: Number(blendedPercentile.toFixed(4)),
    riskTier: classifyTier(blendedPercentile),
    prob90d: intervals[0].recurrenceProbAtEnd,
    prob180d: intervals[1].recurrenceProbAtEnd,
    prob365d: intervals[2].recurrenceProbAtEnd,
    prob540d: intervals[3].recurrenceProbAtEnd,
    prob730d: intervals[4].recurrenceProbAtEnd,
    prob1095d: intervals[5].recurrenceProbAtEnd,
    prob1825d: intervals[6].recurrenceProbAtEnd,
    medianPfsDays,
    medianPfsReached,
    confidence,
    domainRiskFactors,
    featureImportances,
    intervals,
    subModels,
    attributions: sortedAttrs,
    dominantDrivers,
  };
}

// Per-cohort rank01 normalization matching submission.csv pipeline contract
export function rank01Batch(values: number[]): number[] {
  const n = values.length;
  if (n === 0) return [];
  if (n === 1) return [0.5];
  const indexed = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array<number>(n);
  let i = 0;
  while (i < n) {
    let j = i;
    while (j + 1 < n && indexed[j + 1].v === indexed[i].v) j++;
    const avgRank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) {
      ranks[indexed[k].i] = avgRank / n;
    }
    i = j + 1;
  }
  return ranks;
}
