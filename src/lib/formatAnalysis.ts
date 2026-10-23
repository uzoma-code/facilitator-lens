import type { FacilitatorReport, ScoreLevel, TranscriptQuote } from "./analyze";

const LEVEL_LABEL: Record<ScoreLevel, string> = {
  strong: "Strong",
  developing: "Developing",
  needs_attention: "Room to grow",
};

export function formatQuoteForExport(q: TranscriptQuote): string {
  const quoted = `"${q.text}"`;
  if (!q.fromTranscript) return quoted;
  if (q.timestamp) {
    const who = q.speaker ? ` · ${q.speaker}` : "";
    return `${quoted} [${q.timestamp}${who}]`;
  }
  const who = q.speaker ? ` (${q.speaker})` : "";
  return `${quoted}${who} [no timestamp on this line]`;
}

export function formatAnalysisPlainText(report: FacilitatorReport): string {
  const lines: string[] = [
    "FACILITATOR LENS — ANALYSIS",
    `Generated: ${new Date().toLocaleString()}`,
    "",
    "SUMMARY",
    `Overall: ${report.overallScore}/100 (${LEVEL_LABEL[report.overallLevel]})`,
    report.headline,
  ];

  if (report.facilitatorLabel) {
    lines.push(`Inferred facilitator: ${report.facilitatorLabel}`);
  }

  lines.push(
    "",
    "STATS",
    `Words: ${report.stats.wordCount.toLocaleString()}`,
    report.stats.estimatedMinutes != null
      ? `Estimated length: ${report.stats.estimatedMinutes} min`
      : "Estimated length: —",
    `Open questions: ${report.stats.openQuestions}`,
    `Closed questions: ${report.stats.closedQuestions}`,
    `Redirects: ${report.stats.redirectSignals}`,
    `Summaries: ${report.stats.summarizeSignals}`,
    `Time checks: ${report.stats.timeCheckSignals}`,
    `Closing signals: ${report.stats.closingSignals}`
  );

  if (report.strengths.length > 0) {
    lines.push("", `Strengths: ${report.strengths.join(", ")}`);
  }
  if (report.growthAreas.length > 0) {
    lines.push(`Focus areas: ${report.growthAreas.join(", ")}`);
  }

  lines.push("", "DIMENSION BREAKDOWN", "");

  for (const dim of report.dimensions) {
    lines.push(`${dim.title} — ${dim.score}/100 (${LEVEL_LABEL[dim.level]})`);
    lines.push(dim.summary);
    if (dim.evidence.length > 0) {
      lines.push("From your transcript:");
      for (const e of dim.evidence) {
        lines.push(`  • ${formatQuoteForExport(e)}`);
      }
    }
    lines.push("Try next time:");
    for (const tip of dim.tips) {
      lines.push(`  • ${tip}`);
    }
    lines.push("");
  }

  lines.push(
    "---",
    "Scores are heuristic signals from language patterns in your transcript."
  );

  return lines.join("\n");
}
