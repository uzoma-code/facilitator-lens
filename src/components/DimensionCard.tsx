import type { DimensionScore } from "../lib/analyze";
import { TranscriptQuoteLine } from "./TranscriptQuoteLine";

const barColor: Record<DimensionScore["level"], string> = {
  strong: "bg-sage-500",
  developing: "bg-ink-400",
  needs_attention: "bg-coral-500",
};

export function DimensionCard({ dimension }: { dimension: DimensionScore }) {
  return (
    <article className="rounded-2xl border border-ink-200/80 bg-white p-5 shadow-soft">
      <div className="flex items-start justify-between gap-4 mb-3">
        <h3 className="font-semibold text-ink-900">{dimension.title}</h3>
        <span className="text-sm font-medium text-ink-600 tabular-nums">{dimension.score}</span>
      </div>
      <div className="h-2 rounded-full bg-ink-100 mb-4 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor[dimension.level]}`}
          style={{ width: `${dimension.score}%` }}
        />
      </div>
      <p className="text-sm text-ink-600 leading-relaxed mb-4">{dimension.summary}</p>
      {dimension.evidence.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-400 mb-2">
            From your transcript
          </p>
          <ul className="space-y-1.5 text-sm text-ink-700">
            {dimension.evidence.map((e, i) => (
              <li key={i} className="pl-3 border-l-2 border-sage-200">
                <TranscriptQuoteLine quote={e} />
              </li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-ink-400 mb-2">Try next time</p>
        <ul className="space-y-1 text-sm text-ink-600 list-disc pl-4">
          {dimension.tips.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      </div>
    </article>
  );
}
