import { useCallback, useState } from "react";
import type { FacilitatorReport } from "../lib/analyze";
import { formatAnalysisPlainText } from "../lib/formatAnalysis";
import { exportReportPdf } from "../lib/exportPdf";
import { DimensionCard } from "./DimensionCard";
import { ScoreRing } from "./ScoreRing";

export function ResultsPanel({ report }: { report: FacilitatorReport }) {
  const [copied, setCopied] = useState(false);

  const copyAnalysis = useCallback(async () => {
    const text = formatAnalysisPlainText(report);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  }, [report]);

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={copyAnalysis}
          className="inline-flex items-center gap-2 rounded-xl border border-ink-200 bg-white hover:bg-ink-50 text-ink-800 text-sm font-medium px-4 py-2.5 shadow-soft transition-colors"
        >
          <CopyIcon />
          {copied ? "Copied!" : "Copy analysis"}
        </button>
        <button
          type="button"
          onClick={() => exportReportPdf(report)}
          className="inline-flex items-center gap-2 rounded-xl border border-ink-200 bg-white hover:bg-ink-50 text-ink-800 text-sm font-medium px-4 py-2.5 shadow-soft transition-colors"
        >
          <DownloadIcon />
          Export PDF
        </button>
      </div>
      <div className="rounded-3xl border border-ink-200/80 bg-white p-8 shadow-card">
        <div className="grid gap-8 md:grid-cols-[auto_1fr] md:items-center">
          <ScoreRing score={report.overallScore} level={report.overallLevel} />
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink-900 text-balance mb-2">
              {report.headline}
            </h2>
            <p className="text-ink-600 text-sm md:text-base leading-relaxed mb-4">
              Scores are heuristic signals from language patterns — best with speaker-labeled
              transcripts and timestamps (e.g.{" "}
              <code className="text-xs bg-ink-100 px-1.5 py-0.5 rounded">10:05 Alex: …</code>).
              {report.facilitatorLabel && (
                <>
                  {" "}
                  Inferred facilitator: <strong className="font-medium">{report.facilitatorLabel}</strong>.
                </>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              {report.strengths.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center rounded-full bg-sage-100 text-sage-800 text-xs font-medium px-3 py-1"
                >
                  Strength: {s}
                </span>
              ))}
              {report.growthAreas.map((g) => (
                <span
                  key={g}
                  className="inline-flex items-center rounded-full bg-coral-400/15 text-coral-600 text-xs font-medium px-3 py-1"
                >
                  Focus: {g}
                </span>
              ))}
            </div>
          </div>
        </div>
        <dl className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-ink-100">
          <Stat label="Words" value={report.stats.wordCount.toLocaleString()} />
          <Stat
            label="Est. length"
            value={
              report.stats.estimatedMinutes != null
                ? `${report.stats.estimatedMinutes} min`
                : "—"
            }
          />
          <Stat label="Open questions" value={String(report.stats.openQuestions)} />
          <Stat label="Redirects" value={String(report.stats.redirectSignals)} />
        </dl>
      </div>

      <div>
        <h2 className="font-display text-xl font-semibold text-ink-900 mb-4">Dimension breakdown</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {report.dimensions.map((d) => (
            <DimensionCard key={d.id} dimension={d} />
          ))}
        </div>
      </div>
    </section>
  );
}

function CopyIcon() {
  return (
    <svg
      className="w-4 h-4 text-sage-600"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" strokeLinecap="round" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg
      className="w-4 h-4 text-sage-600"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M12 3v12m0 0l4-4m-4 4l-4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-ink-400">{label}</dt>
      <dd className="text-lg font-semibold text-ink-900 tabular-nums">{value}</dd>
    </div>
  );
}
