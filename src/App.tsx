import { useEffect, useMemo, useState } from 'react';
import { AssessmentView } from './components/AssessmentView';
import { BatchCsvView } from './components/BatchCsvView';
import { CreatorSection } from './components/CreatorSection';
import { ModelGuideView } from './components/ModelGuideView';
import { TreatmentPlanView } from './components/TreatmentPlanView';
import { generatePdfReport } from './engine/pdfReport';
import { DEFAULT_PATIENT } from './engine/presets';
import { predictProgression } from './engine/scoring';
import type { PatientProfile, SavedAssessment } from './engine/types';

type ActiveTab = 'assessment' | 'treatment' | 'batch' | 'guide';

const STORAGE_KEY = 'oncoprog_saved_assessments_v1';

function loadSavedAssessments(): SavedAssessment[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('assessment');
  const [patient, setPatient] = useState<PatientProfile>(DEFAULT_PATIENT);
  const [savedList, setSavedList] = useState<SavedAssessment[]>(() =>
    typeof window !== 'undefined' ? loadSavedAssessments() : []
  );
  const [notice, setNotice] = useState<string | null>(null);

  const result = useMemo(() => predictProgression(patient), [patient]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedList));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [savedList]);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(id);
  }, [notice]);

  const handlePatchPatient = (patch: Partial<PatientProfile>) => {
    setPatient((prev) => ({ ...prev, ...patch }));
  };

  const handleLoadPatient = (next: PatientProfile) => {
    setPatient({ ...next });
    setActiveTab('assessment');
    setNotice(`Loaded profile ${next.id}`);
  };

  const handleSaveAssessment = () => {
    const entry: SavedAssessment = {
      savedAt: new Date().toISOString(),
      patient: { ...patient },
      summary: {
        riskPercentile: result.riskPercentile,
        riskTier: result.riskTier,
        prob365d: result.prob365d,
        prob730d: result.prob730d,
        medianPfsDays: result.medianPfsDays,
      },
    };
    setSavedList((prev) => [entry, ...prev].slice(0, 25));
    setNotice(`Saved ${patient.id} to local history`);
  };

  const handleDeleteSaved = (index: number) => {
    setSavedList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDownloadPdf = () => {
    try {
      const filename = generatePdfReport(patient, result);
      setNotice(`Downloaded ${filename}`);
    } catch {
      setNotice('Unable to generate PDF report');
    }
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'assessment', label: 'Assessment' },
    { id: 'treatment', label: 'Treatment Plan' },
    { id: 'batch', label: 'Batch CSV' },
    { id: 'guide', label: 'Model Guide' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Strictly 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-xs border-b border-hairline no-print">
        <div className="max-w-[1360px] mx-auto px-5 h-15 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark text element */}
          <button
            type="button"
            onClick={() => setActiveTab('assessment')}
            className="font-display text-lg font-bold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer"
          >
            OncoProg
          </button>

          {/* Zone 2: 4 concise single-line text navigation links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium"
            aria-label="Primary navigation"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-ink border-accent'
                      : 'text-ink-muted border-transparent hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-4 py-2 text-xs font-semibold text-white bg-ink hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Download PDF
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <nav
          className="md:hidden flex items-center gap-4 px-5 pb-2.5 overflow-x-auto text-xs font-medium border-t border-hairline/60 pt-2"
          aria-label="Mobile navigation"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors ${
                  active
                    ? 'text-ink border-accent'
                    : 'text-ink-muted border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-5 py-7">
        {activeTab === 'assessment' && (
          <AssessmentView
            patient={patient}
            result={result}
            savedList={savedList}
            onChangePatient={handlePatchPatient}
            onLoadPatient={handleLoadPatient}
            onResetPatient={() => {
              setPatient(DEFAULT_PATIENT);
              setNotice('Reset to default profile');
            }}
            onSaveAssessment={handleSaveAssessment}
            onDeleteSaved={handleDeleteSaved}
            onOpenTreatmentPlan={() => setActiveTab('treatment')}
            onDownloadPdf={handleDownloadPdf}
          />
        )}

        {activeTab === 'treatment' && (
          <TreatmentPlanView
            patient={patient}
            result={result}
            onBackToAssessment={() => setActiveTab('assessment')}
            onDownloadPdf={handleDownloadPdf}
          />
        )}

        {activeTab === 'batch' && (
          <BatchCsvView onInspectPatient={handleLoadPatient} />
        )}

        {activeTab === 'guide' && <ModelGuideView />}

        {/* Author Attribution Section */}
        <div className="mt-10 no-print">
          <CreatorSection />
        </div>
      </main>

      {/* Quiet Toast Feedback */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 px-4 py-2.5 text-xs font-medium text-white bg-ink rounded-md shadow-md no-print"
        >
          {notice}
        </div>
      )}

      {/* Quiet Footer */}
      <footer className="border-t border-hairline bg-surface mt-8 no-print">
        <div className="max-w-[1360px] mx-auto px-5 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-ink-faint">
          <span>
            OncoProg · Made by <strong className="font-medium text-ink-muted">Aadinath AP</strong>
          </span>
          <span>
            For educational &amp; research use only — not a substitute for clinical oncology care.
          </span>
        </div>
      </footer>
    </div>
  );
}
