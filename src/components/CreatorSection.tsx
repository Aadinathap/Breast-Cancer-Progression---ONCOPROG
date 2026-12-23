export function CreatorSection() {
  return (
    <section
      aria-label="About the creator"
      className="bg-surface border border-hairline rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="space-y-1">
        <p className="text-xs text-ink-faint">Application authorship</p>
        <h2 className="text-base sm:text-lg font-semibold text-ink">
          Made by Aadinath AP
        </h2>
        <p className="text-sm text-ink-muted leading-relaxed max-w-2xl">
          Designed and developed to translate survival machine-learning pipelines into an
          interpretable breast cancer progression assessment, visualization, and reporting
          workspace.
        </p>
      </div>
      <div className="text-xs font-mono text-ink-faint shrink-0 sm:text-right">
        <div>OncoProg Platform</div>
        <div className="text-ink-muted mt-0.5">Created by Aadinath AP</div>
      </div>
    </section>
  );
}
