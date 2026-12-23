import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { generateTreatmentPlan } from './recommendations';
import type { PatientProfile, PredictionResult } from './types';

const AGE_LABELS: Record<number, string> = {
  1: '< 45 yrs',
  2: '45–54 yrs',
  3: '55–64 yrs',
  4: '65–74 yrs',
  5: '75+ yrs',
};

const STAGE_LABELS: Record<number, string> = {
  1: 'Stage I',
  2: 'Stage IIa',
  3: 'Stage IIb',
  4: 'Stage II NOS',
  5: 'Stage IIIa',
  6: 'Stage IIIb',
  7: 'Stage IIIc',
  8: 'De novo Stage IV',
};

const AE_LABELS: Record<number, string> = {
  0: 'No modification',
  1: 'Dose reduced (1)',
  2: 'Dose interrupted (2)',
};

function drawMiniRecurrenceChart(
  doc: jsPDF,
  result: PredictionResult,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const padL = 12;
  const padR = 4;
  const padT = 6;
  const padB = 8;
  const pw = w - padL - padR;
  const ph = h - padT - padB;

  // Background frame
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(x, y, w, h, 2, 2, 'FD');

  // Horizontal grid lines (0%, 25%, 50%, 75%, 100%)
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  for (const tick of [0, 0.25, 0.5, 0.75, 1]) {
    const gy = y + padT + (1 - tick) * ph;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(x + padL, gy, x + padL + pw, gy);
    doc.text(`${Math.round(tick * 100)}%`, x + padL - 2, gy + 1.5, { align: 'right' });
  }

  const ptsCount = result.intervals.length + 1;
  const px = (idx: number) => x + padL + (idx / (ptsCount - 1)) * pw;
  const py = (val: number) => y + padT + (1 - Math.max(0, Math.min(1, val))) * ph;

  // Reference baseline dashed curve
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.45);
  doc.setLineDashPattern([1.5, 1.2], 0);
  let prevX = px(0);
  let prevY = py(0);
  result.intervals.forEach((iv, i) => {
    const cx = px(i + 1);
    const cy = py(iv.baselineRecurrenceProbAtEnd);
    doc.line(prevX, prevY, cx, cy);
    prevX = cx;
    prevY = cy;
  });
  doc.setLineDashPattern([], 0);

  // Patient confidence band polygon outline (light fill tint)
  doc.setFillColor(219, 234, 254);
  for (let i = 0; i < result.intervals.length; i++) {
    const x1 = px(i);
    const x2 = px(i + 1);
    const lo1 = i === 0 ? py(0) : py(result.intervals[i - 1].recurrenceLowCi);
    const hi1 = i === 0 ? py(0) : py(result.intervals[i - 1].recurrenceHighCi);
    const lo2 = py(result.intervals[i].recurrenceLowCi);
    const hi2 = py(result.intervals[i].recurrenceHighCi);
    doc.lines(
      [
        [x2 - x1, hi2 - hi1],
        [0, lo2 - hi2],
        [x1 - x2, lo1 - lo2],
      ],
      x1,
      hi1,
      [1, 1],
      'F',
      true
    );
  }

  // Primary patient progression curve
  doc.setDrawColor(29, 78, 216);
  doc.setLineWidth(0.75);
  prevX = px(0);
  prevY = py(0);
  result.intervals.forEach((iv, i) => {
    const cx = px(i + 1);
    const cy = py(iv.recurrenceProbAtEnd);
    doc.line(prevX, prevY, cx, cy);
    doc.setFillColor(29, 78, 216);
    doc.circle(cx, cy, 0.9, 'F');
    prevX = cx;
    prevY = cy;
  });

  // X-axis labels
  doc.setFontSize(6);
  doc.setTextColor(100, 116, 139);
  doc.text('D99', px(0), y + h - 2.5, { align: 'center' });
  result.intervals.forEach((iv, i) => {
    doc.text(iv.label.replace('–', '-'), px(i + 1), y + h - 2.5, { align: 'center' });
  });

  // Legend top-left inside chart
  doc.setFontSize(6.5);
  doc.setDrawColor(29, 78, 216);
  doc.line(x + padL + 2, y + 3.2, x + padL + 7, y + 3.2);
  doc.setTextColor(15, 23, 42);
  doc.text('Patient Recurrence Prob (with 95% CI band)', x + padL + 8.5, y + 4.3);

  doc.setDrawColor(148, 163, 184);
  doc.setLineDashPattern([1.2, 1], 0);
  doc.line(x + padL + 70, y + 3.2, x + padL + 75, y + 3.2);
  doc.setLineDashPattern([], 0);
  doc.setTextColor(100, 116, 139);
  doc.text('Reference Baseline', x + padL + 76.5, y + 4.3);
}

export function generatePdfReport(
  patient: PatientProfile,
  result: PredictionResult
): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const plan = generateTreatmentPlan(patient, result);
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentW = pageW - margin * 2;
  const exportDate = new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  let y = margin;

  // ---- Header Banner ----
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setFillColor(29, 78, 216);
  doc.rect(0, 28, pageW, 1.2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('OncoProg', margin, 12.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text('Breast Cancer Progression Prediction & Clinical Decision-Support Report', margin, 19);

  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`Patient ID: ${patient.id}  |  ${result.cohortName}`, pageW - margin, 12, {
    align: 'right',
  });
  doc.text(`Generated: ${exportDate}`, pageW - margin, 18.5, { align: 'right' });
  doc.text('Made by Aadinath AP', pageW - margin, 24, { align: 'right' });

  y = 36;

  // ---- Disclaimer Strip ----
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentW, 11, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59);
  doc.text('Research Disclaimer: ', margin + 3, y + 4.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Generated for educational and research review using calibrated survival coefficients derived from the pipeline specification.',
    margin + 31,
    y + 4.5
  );
  doc.text(
    'This report is not medical advice and does not substitute for evaluation by a licensed oncologist or multidisciplinary tumor board.',
    margin + 3,
    y + 8.5
  );

  y += 16;

  // ---- Section 1: Predicted Recurrence Probability Summary ----
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Predicted Recurrence Probability & Summary', margin, y);
  y += 3;

  const boxW = (contentW - 9) / 4;
  const kpis = [
    {
      label: '1-YEAR RECURRENCE',
      value: `${(result.prob365d * 100).toFixed(1)}%`,
      sub: `95% CI ${(result.confidence.ci1yLow * 100).toFixed(1)}–${(
        result.confidence.ci1yHigh * 100
      ).toFixed(1)}%`,
    },
    {
      label: '2-YEAR RECURRENCE',
      value: `${(result.prob730d * 100).toFixed(1)}%`,
      sub: `95% CI ${(result.confidence.ci2yLow * 100).toFixed(1)}–${(
        result.confidence.ci2yHigh * 100
      ).toFixed(1)}%`,
    },
    {
      label: 'RISK TIER & RANK',
      value: result.riskTier,
      sub: `${(result.riskPercentile * 100).toFixed(0)}th percentile (${result.riskPercentile.toFixed(
        2
      )})`,
    },
    {
      label: 'EST. MEDIAN PFS',
      value: result.medianPfsReached
        ? `${(result.medianPfsDays / 30.4).toFixed(1)} mo`
        : '72+ mo',
      sub: result.medianPfsReached
        ? `~${result.medianPfsDays} days post-D99`
        : 'Not reached (>5 yr)',
    },
  ];

  kpis.forEach((k, i) => {
    const bx = margin + i * (boxW + 3);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(bx, y + 2, boxW, 18, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(100, 116, 139);
    doc.text(k.label, bx + 3, y + 6.5);
    doc.setFontSize(11.5);
    doc.setTextColor(15, 23, 42);
    doc.text(k.value, bx + 3, y + 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(71, 85, 105);
    doc.text(k.sub, bx + 3, y + 17.5);
  });

  y += 24;

  // Embedded vector recurrence curve
  drawMiniRecurrenceChart(doc, result, margin, y, contentW, 44);
  y += 49;

  // Discrete-Time Horizon Table
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Interval', 'Horizon Weight', 'Interval Hazard h(t)', 'PFS S(t)', 'Cumulative Recurrence', '95% CI Range']],
    body: result.intervals.map((iv) => [
      iv.label,
      iv.weight.toFixed(1),
      `${(iv.intervalHazard * 100).toFixed(1)}%`,
      `${(iv.survivalAtEnd * 100).toFixed(1)}%`,
      `${(iv.recurrenceProbAtEnd * 100).toFixed(1)}%`,
      `${(iv.recurrenceLowCi * 100).toFixed(1)}% – ${(iv.recurrenceHighCi * 100).toFixed(1)}%`,
    ]),
    styles: { fontSize: 7.5, cellPadding: 2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 251, 253] },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right', fontStyle: 'bold' },
      5: { halign: 'right' },
    },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // ---- Section 2: Model Confidence Metrics ----
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Model Confidence & Ensemble Agreement Metrics', margin, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Metric', 'Value', 'Interpretation']],
    body: [
      [
        'Ensemble Agreement Score',
        `${result.confidence.agreementScore} / 100 (${result.confidence.confidenceLabel})`,
        'Derived from dispersion across the 7 cohort-routed survival heads.',
      ],
      [
        'Cross-Head Std. Deviation',
        `±${result.confidence.subModelStdPct.toFixed(1)} pct pts`,
        `Min-to-max risk percentile spread: ${result.confidence.subModelRangePct.toFixed(1)} pct pts.`,
      ],
      [
        '1-Year CI Half-Width',
        `±${result.confidence.ciHalfWidth1yPct.toFixed(1)}%`,
        'Calibrated uncertainty margin around Day 365 progression probability.',
      ],
      [
        'Core Triumvirate Share',
        `${(result.confidence.coreTriumvirateShare * 100).toFixed(0)}%`,
        patient.studyType === 1
          ? 'Exact 2:1:1 ratio across Wide, Trio, and Day-100 Trial heads.'
          : 'Weighted across Wide, Trio, and Day-100 Registry heads.',
      ],
      [
        'Input Domain Coverage',
        `${result.confidence.inputCompletenessPct}%`,
        'Baseline, stage, receptors, sites, prior care, vitals, ECG, ECOG, QoL.',
      ],
    ],
    styles: { fontSize: 7.5, cellPadding: 2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 48 }, 1: { cellWidth: 38 } },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

  // 7-head ensemble breakdown table
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Ensemble Sub-Model', 'Architecture', 'Weight', 'Log-Hazard', 'Risk Pct', 'Weighted']],
    body: result.subModels.map((m) => [
      m.label,
      m.family,
      `${(m.weight * 100).toFixed(0)}%`,
      `${m.rawLogHazard >= 0 ? '+' : ''}${m.rawLogHazard.toFixed(3)}`,
      `${(m.riskPercentile * 100).toFixed(0)}th`,
      m.weightedContribution.toFixed(3),
    ]),
    styles: { fontSize: 7.2, cellPadding: 1.8, textColor: [30, 41, 59] },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
    },
  });

  // ---- Page 2: Patient Inputs & Personalized Treatment Plan ----
  doc.addPage();
  y = margin;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('3. Patient Input Data & Engineered Indices', margin, y);
  y += 3;

  const sites = [
    patient.metaBone ? 'Bone' : null,
    patient.metaLung ? 'Lung' : null,
    patient.metaLiver ? 'Liver' : null,
    patient.metaBrain ? 'CNS/Brain' : null,
    patient.metaPleura ? 'Pleura' : null,
    patient.metaOther ? 'Other' : null,
  ].filter(Boolean);

  const therapies = [
    patient.therFulvestrant ? 'Fulvestrant' : null,
    patient.therAI ? 'Aromatase Inhibitor' : null,
    patient.therTamoxifen ? 'Tamoxifen' : null,
    patient.therOFS ? 'OFS' : null,
    patient.therOther ? 'Other' : null,
  ].filter(Boolean);

  const f = result.features;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Parameter Domain', 'Input Values', 'Parameter Domain', 'Engineered / Lab Value']],
    body: [
      [
        'Age / Menopause',
        `${AGE_LABELS[patient.ageGroup]} · ${patient.menoStat === 1 ? 'Premenopausal' : 'Postmenopausal'}`,
        'BMI / BSA',
        `${f.bmi.toFixed(1)} kg/m² · ${f.bsa.toFixed(2)} m²`,
      ],
      [
        'Initial Stage / Grade',
        `${STAGE_LABELS[patient.stageInit] ?? patient.stageInit} · Grade ${patient.histGrade}`,
        'Time Since Dx',
        `${(patient.dxDaysAgo / 365.25).toFixed(1)} yr (${patient.dxDaysAgo} d)`,
      ],
      [
        'Receptor Status',
        `R1 ${patient.rec1Positive ? '+' : '−'} / R2 ${patient.rec2Positive ? '+' : '−'} / R3 ${
          patient.rec3Positive ? '+' : '−'
        }`,
        'Endocrine Resistance',
        f.endoResistance ? 'Active risk flag' : 'None flagged',
      ],
      [
        'Metastatic Sites',
        sites.length > 0 ? sites.join(', ') : 'None selected',
        'Visceral / Burden',
        f.isBoneOnly ? 'Bone-only' : `${f.nMeta} total (${f.visceralCount} visceral)`,
      ],
      [
        'Baseline Therapy',
        therapies.length > 0 ? therapies.join(', ') : 'None',
        'AE Dose Action',
        AE_LABELS[patient.aeRibAction],
      ],
      [
        'Prior Systemic Care',
        `${patient.priorMedCount} rx · ${patient.priorRadCount} rad · ${patient.priorSurCount} surg`,
        'Prior Progression',
        patient.priorMedProgReason ? 'Yes (last ended ' + patient.priorMedLastEndDays + ' d ago)' : 'No',
      ],
      [
        'Vitals & Weight',
        `BP ${patient.sysBp}/${patient.diaBp} · HR ${patient.hrtRate} bpm · Wt ${patient.weightKg} kg`,
        'Shock Index / ΔWt',
        `${f.shockIndex.toFixed(2)} · ${patient.weightChangePct >= 0 ? '+' : ''}${patient.weightChangePct.toFixed(
          1
        )}%`,
      ],
      [
        'ECG (Fridericia)',
        `QTcF ${f.qtcfClipped.toFixed(0)} ms · ΔQT ${patient.qtIntervDeltaMs} ms`,
        'QTcF Flag',
        f.qtcfGt480 ? 'Alert (>480 ms)' : f.qtcfGe450 ? 'Borderline (≥450 ms)' : 'Normal (<450 ms)',
      ],
      [
        'ECOG Trajectory',
        `Baseline ${patient.ecogBase} → Latest ${patient.ecogLatest}`,
        'Global QoL Reserve',
        `${f.qGlobalReserve.toFixed(1)} pts (Func ${f.qFuncMean.toFixed(0)} / Symp ${f.qSympMean.toFixed(
          0
        )})`,
      ],
    ],
    styles: { fontSize: 7.2, cellPadding: 2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 32 },
      2: { fontStyle: 'bold', cellWidth: 34 },
    },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // ---- Section 4: Personalized Treatment Recommendations ----
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('4. Personalized Treatment & Monitoring Recommendations', margin, y);
  y += 4.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(51, 65, 85);
  const summaryLines = doc.splitTextToSize(`${plan.headline}. ${plan.clinicalSummary}`, contentW);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 3.8 + 3;

  const recRows = [
    ...plan.systemicStrategy.map((r) => [
      `Systemic · ${r.priority}`,
      `${r.title}\n${r.rationale}`,
      r.actionSteps.map((s) => `• ${s}`).join('\n'),
    ]),
    ...plan.safetyMonitoring.map((r) => [
      `Safety · ${r.priority}`,
      `${r.title}\n${r.rationale}`,
      r.actionSteps.map((s) => `• ${s}`).join('\n'),
    ]),
    ...plan.supportiveCare.map((r) => [
      `Supportive · ${r.priority}`,
      `${r.title}\n${r.rationale}`,
      r.actionSteps.map((s) => `• ${s}`).join('\n'),
    ]),
  ];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Category / Priority', 'Recommendation & Rationale', 'Action Steps']],
    body: recRows,
    styles: { fontSize: 7.2, cellPadding: 2.2, textColor: [30, 41, 59], valign: 'top' },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 28 },
      1: { cellWidth: 72 },
    },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  // Surveillance schedule
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Surveillance Window', 'Modality', 'Clinical Focus', 'Interval Hazard']],
    body: plan.surveillanceSchedule.map((m) => [
      m.window,
      m.modality,
      m.focus,
      `${(m.intervalHazard * 100).toFixed(1)}%`,
    ]),
    styles: { fontSize: 7.2, cellPadding: 1.9, textColor: [30, 41, 59] },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 34 },
      1: { cellWidth: 42 },
      3: { halign: 'right', cellWidth: 22 },
    },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  if (y + 26 < pageH - 14) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('Tumor Board Discussion Prompts', margin, y);
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    plan.tumorBoardQuestions.forEach((q, i) => {
      const qLines = doc.splitTextToSize(`${i + 1}. ${q}`, contentW);
      doc.text(qLines, margin, y);
      y += qLines.length * 3.5 + 1.2;
    });
  }

  // ---- Add Running Footers to All Pages ----
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(margin, pageH - 11, pageW - margin, pageH - 11);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'OncoProg · Made by Aadinath AP · Research & educational decision support only',
      margin,
      pageH - 6.5
    );
    doc.text(`Page ${p} of ${totalPages}`, pageW - margin, pageH - 6.5, { align: 'right' });
  }

  const safeId = (patient.id || 'patient').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `${safeId}_OncoProg_Report.pdf`;
  doc.save(filename);
  return filename;
}
