import { DEFAULT_PATIENT } from './presets';
import { predictProgression, rank01Batch } from './scoring';
import type { PatientProfile, PredictionResult, StudyType } from './types';

export interface BatchScoredRow {
  patient: PatientProfile;
  result: PredictionResult;
  cohortRank01: number; // matches submission.csv normalized per-STUDYTYPE prediction in (0, 1]
}

export const SAMPLE_CSV_CONTENT = `USUBJID,STUDYTYPE,AGEGROUP,MENOSTAT,STAGEINIT,STAGEBSL,STAGEINITDAY,HISTGRAD,METALOC1,METALOC2,METALOC3,METALOC4,METALOC5,METALOC6,RECSTATUS1,RECSTATUS2,RECSTATUS3,THERAPY1,THERAPY2,THERAPY4,AEACNRIB,PRIORMED_N,PRIORMED_PROG,PRIORMED_ENDDAY,SYSBP,DIABP,HRTRATE,WEIGHT,HEIGHT,WT_CHG_PCT,QTCFTIME,ECOG_BASE,ECOG_LAST,SCORE1,SCORE2,SCORE3,SCORE4,SCORE5
SUBJ-001,1,3,2,8,8,-42,2,0,1,0,0,0,0,1,1,1,0,1,0,0,0,0,0,124,76,72,66,164,0.5,418,0,0,82,80,18,15,78
SUBJ-002,1,2,1,6,8,-540,3,1,1,0,1,0,0,1,0,1,1,0,1,2,3,1,-80,110,70,94,53,162,-5.8,468,1,2,42,38,70,60,40
SUBJ-003,1,4,2,3,8,-1820,2,0,1,0,0,0,0,1,1,1,0,1,0,0,1,0,-900,132,78,70,70,161,-0.4,426,0,0,76,74,24,20,72
SUBJ-004,1,3,2,5,8,-920,3,1,0,1,0,0,0,1,0,0,1,0,0,1,2,1,-240,116,74,88,58,165,-3.6,445,1,1,54,50,52,44,48
SUBJ-005,2,3,2,3,8,-1400,2,1,1,0,0,0,0,1,1,0,1,0,0,1,2,0,-450,128,80,76,65,163,-1.2,434,0,1,68,64,34,26,62
SUBJ-006,2,5,2,2,8,-2600,1,0,1,0,0,0,0,1,1,1,0,1,0,0,1,0,-1200,138,82,66,73,159,0.0,420,0,0,78,76,20,16,75
SUBJ-007,2,2,1,7,8,-380,3,0,1,0,1,1,0,0,0,1,1,0,0,2,3,1,-60,108,68,98,51,160,-6.5,486,1,2,38,34,74,64,36
SUBJ-008,2,4,2,8,8,-30,2,0,1,0,0,0,0,1,1,1,0,1,0,0,0,0,0,126,74,74,69,165,0.2,412,0,0,85,82,16,12,84
SUBJ-009,2,3,2,4,8,-1050,2,1,0,0,1,0,0,1,1,1,1,0,0,0,2,0,-310,122,78,82,62,164,-2.5,441,0,1,62,58,42,36,56
SUBJ-010,1,2,1,4,8,-800,3,1,1,0,0,0,0,1,0,1,1,0,1,1,2,1,-180,118,74,84,60,167,-3.1,452,1,1,58,54,48,38,52`;

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function num(val: string | undefined, fallback: number): number {
  if (val === undefined || val === '') return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function bool(val: string | undefined, fallback: boolean): boolean {
  if (val === undefined || val === '') return fallback;
  const n = Number(val);
  if (Number.isFinite(n)) return n > 0;
  return val.toLowerCase() === 'true' || val.toLowerCase() === 'yes';
}

export function parseAndScoreCsv(text: string): BatchScoredRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) {
    throw new Error('CSV must include a header row and at least one patient row.');
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toUpperCase());
  const patients: PatientProfile[] = [];

  for (let r = 1; r < lines.length; r++) {
    const cols = parseCsvLine(lines[r]);
    if (cols.length === 0 || (cols.length === 1 && cols[0] === '')) continue;

    const get = (key: string): string | undefined => {
      const idx = headers.indexOf(key);
      return idx >= 0 ? cols[idx] : undefined;
    };

    const stRaw = num(get('STUDYTYPE'), 1);
    const studyType: StudyType = stRaw === 2 ? 2 : 1;
    const ageRaw = Math.max(1, Math.min(5, Math.round(num(get('AGEGROUP'), DEFAULT_PATIENT.ageGroup)))) as
      | 1
      | 2
      | 3
      | 4
      | 5;
    const menoRaw = num(get('MENOSTAT'), DEFAULT_PATIENT.menoStat) === 1 ? 1 : 2;
    const stageInitDay = num(get('STAGEINITDAY'), -DEFAULT_PATIENT.dxDaysAgo);
    const gradeRaw = Math.max(1, Math.min(4, Math.round(num(get('HISTGRAD'), DEFAULT_PATIENT.histGrade)))) as
      | 1
      | 2
      | 3
      | 4;
    const aeRaw = Math.max(0, Math.min(2, Math.round(num(get('AEACNRIB'), 0)))) as 0 | 1 | 2;
    const ecogBase = Math.max(0, Math.min(3, Math.round(num(get('ECOG_BASE') ?? get('ECOG'), 0)))) as
      | 0
      | 1
      | 2
      | 3;
    const ecogLatest = Math.max(
      0,
      Math.min(3, Math.round(num(get('ECOG_LAST') ?? get('ECOG'), ecogBase)))
    ) as 0 | 1 | 2 | 3;

    const pmCount = Math.max(0, Math.round(num(get('PRIORMED_N'), 0)));
    const pmEndDayRaw = num(get('PRIORMED_ENDDAY'), -400);
    const id = get('USUBJID') || `ROW-${String(r).padStart(3, '0')}`;

    const metaLung = bool(get('METALOC1'), false);
    const metaBone = bool(get('METALOC2'), true);
    const metaBrain = bool(get('METALOC3'), false);
    const metaLiver = bool(get('METALOC4'), false);
    const metaPleura = bool(get('METALOC5'), false);
    const metaOther = bool(get('METALOC6'), false);

    patients.push({
      ...DEFAULT_PATIENT,
      id,
      label: id,
      studyType,
      ageGroup: ageRaw,
      menoStat: menoRaw,
      stageInit: num(get('STAGEINIT'), 4),
      stageBsl: num(get('STAGEBSL'), 8),
      dxDaysAgo: Math.max(0, Math.abs(stageInitDay)),
      histGrade: gradeRaw,
      meta: metaLung || metaBone || metaBrain || metaLiver || metaPleura || metaOther,
      metaLung,
      metaBone,
      metaBrain,
      metaLiver,
      metaPleura,
      metaOther,
      rec1Positive: bool(get('RECSTATUS1'), true),
      rec2Positive: bool(get('RECSTATUS2'), true),
      rec3Positive: bool(get('RECSTATUS3'), true),
      therFulvestrant: bool(get('THERAPY1'), false),
      therAI: bool(get('THERAPY2'), true),
      therTamoxifen: bool(get('THERAPY3'), false),
      therOFS: bool(get('THERAPY4'), false),
      therOther: bool(get('THERAPY5'), false),
      aeRibAction: aeRaw,
      priorMedCount: pmCount,
      priorMedProgReason: bool(get('PRIORMED_PROG'), false),
      priorMedRespPD: bool(get('PRIORMED_PD'), bool(get('PRIORMED_PROG'), false)),
      priorMedAdjuvant: pmCount > 0,
      priorMedMetastatic: pmCount >= 2 && bool(get('PRIORMED_PROG'), false),
      priorMedLastStartDays: Math.max(0, Math.abs(pmEndDayRaw) + 180),
      priorMedLastEndDays: Math.max(0, Math.abs(pmEndDayRaw)),
      priorMedFirstStartDays: Math.max(0, Math.abs(pmEndDayRaw) + 360),
      sysBp: num(get('SYSBP'), 124),
      diaBp: num(get('DIABP'), 76),
      hrtRate: num(get('HRTRATE'), 74),
      weightKg: num(get('WEIGHT'), 66),
      heightCm: num(get('HEIGHT'), 163),
      weightChangePct: num(get('WT_CHG_PCT'), -0.8),
      qtcfMs: num(get('QTCFTIME'), 424),
      ecogBase,
      ecogLatest,
      ecogMax: Math.max(ecogBase, ecogLatest) as 0 | 1 | 2 | 3,
      score1Func: num(get('SCORE1'), 70),
      score2Role: num(get('SCORE2'), 68),
      score3Symp: num(get('SCORE3'), 30),
      score4Symp: num(get('SCORE4'), 25),
      score5Well: num(get('SCORE5'), 68),
    });
  }

  if (patients.length === 0) {
    throw new Error('No valid patient rows found in CSV.');
  }

  const results = patients.map((pt) => predictProgression(pt));
  const cohortRanks = new Array<number>(patients.length).fill(0.5);

  for (const st of [1, 2] as const) {
    const indices = patients
      .map((pt, i) => (pt.studyType === st ? i : -1))
      .filter((i) => i >= 0);
    if (indices.length > 0) {
      const r01 = rank01Batch(indices.map((i) => results[i].totalLogHazard));
      indices.forEach((origIdx, j) => {
        cohortRanks[origIdx] = Number(r01[j].toFixed(6));
      });
    }
  }

  return patients.map((patient, i) => ({
    patient,
    result: results[i],
    cohortRank01: cohortRanks[i],
  }));
}

export function buildSubmissionCsv(rows: BatchScoredRow[]): string {
  const header = 'USUBJID,prediction';
  const body = rows.map((r) => `${r.patient.id},${r.cohortRank01.toFixed(6)}`);
  return [header, ...body].join('\n');
}

export function downloadTextFile(filename: string, content: string, mime = 'text/csv;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
