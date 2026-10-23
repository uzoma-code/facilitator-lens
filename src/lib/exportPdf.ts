import { jsPDF } from "jspdf";
import type { FacilitatorReport, ScoreLevel } from "./analyze";
import { formatQuoteForExport } from "./formatAnalysis";

const MARGIN = 48;
const PAGE_H = 792;
const LINE = 14;

const LEVEL_LABEL: Record<ScoreLevel, string> = {
  strong: "Strong",
  developing: "Developing",
  needs_attention: "Room to grow",
};

export function exportReportPdf(report: FacilitatorReport): void {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const pageW = doc.internal.pageSize.getWidth();
  const contentW = pageW - MARGIN * 2;
  let y = MARGIN;

  const newPageIfNeeded = (height = LINE) => {
    if (y + height > PAGE_H - MARGIN) {
      doc.addPage();
      y = MARGIN;
    }
  };

  const gap = (n = 8) => {
    y += n;
  };

  const heading = (text: string, size = 14) => {
    newPageIfNeeded(size + 8);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(size);
    doc.setTextColor(31, 29, 26);
    doc.text(text, MARGIN, y);
    y += size + 6;
  };

  const body = (text: string, size = 10) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(size);
    doc.setTextColor(63, 90, 79);
    const lines = doc.splitTextToSize(text, contentW) as string[];
    for (const line of lines) {
      newPageIfNeeded(LINE);
      doc.text(line, MARGIN, y);
      y += LINE;
    }
  };

  const bulletList = (items: string[], size = 10) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(size);
    doc.setTextColor(59, 55, 50);
    for (const item of items) {
      const lines = doc.splitTextToSize(`• ${item}`, contentW - 8) as string[];
      for (const line of lines) {
        newPageIfNeeded(LINE);
        doc.text(line, MARGIN + 4, y);
        y += LINE;
      }
    }
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(31, 29, 26);
  doc.text("Facilitator Lens", MARGIN, y);
  y += 26;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(122, 111, 98);
  doc.text(`Generated ${new Date().toLocaleString()}`, MARGIN, y);
  y += 22;

  heading("Summary", 16);
  body(
    `Overall score: ${report.overallScore} / 100 (${LEVEL_LABEL[report.overallLevel]})`,
    12
  );
  gap(4);
  body(report.headline);

  if (report.facilitatorLabel) {
    gap(4);
    body(`Inferred facilitator: ${report.facilitatorLabel}`);
  }

  gap(8);
  const statsLine = [
    `Words: ${report.stats.wordCount.toLocaleString()}`,
    report.stats.estimatedMinutes != null
      ? `Est. length: ${report.stats.estimatedMinutes} min`
      : null,
    `Open questions: ${report.stats.openQuestions}`,
    `Closed questions: ${report.stats.closedQuestions}`,
    `Redirects: ${report.stats.redirectSignals}`,
    `Summaries: ${report.stats.summarizeSignals}`,
    `Time checks: ${report.stats.timeCheckSignals}`,
    `Closing signals: ${report.stats.closingSignals}`,
  ]
    .filter(Boolean)
    .join(" · ");
  body(statsLine, 9);

  if (report.strengths.length > 0 || report.growthAreas.length > 0) {
    gap(10);
    heading("Highlights", 13);
    if (report.strengths.length > 0) {
      body(`Strengths: ${report.strengths.join(", ")}`);
      gap(4);
    }
    if (report.growthAreas.length > 0) {
      body(`Focus areas: ${report.growthAreas.join(", ")}`);
    }
  }

  gap(12);
  heading("Dimension breakdown", 16);

  for (const dim of report.dimensions) {
    newPageIfNeeded(40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(31, 29, 26);
    doc.text(`${dim.title} — ${dim.score}/100 (${LEVEL_LABEL[dim.level]})`, MARGIN, y);
    y += LINE + 2;

    body(dim.summary);
    gap(4);

    if (dim.evidence.length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(122, 111, 98);
      newPageIfNeeded(LINE);
      doc.text("From your transcript", MARGIN, y);
      y += LINE;
      bulletList(dim.evidence.map((e) => formatQuoteForExport(e)), 9);
      gap(4);
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(122, 111, 98);
    newPageIfNeeded(LINE);
    doc.text("Try next time", MARGIN, y);
    y += LINE;
    bulletList(dim.tips, 9);
    gap(10);
  }

  gap(4);
  body(
    "Scores are heuristic signals from language patterns in your transcript. For best results, use speaker labels and timestamps.",
    8
  );

  const date = new Date().toISOString().slice(0, 10);
  doc.save(`facilitator-lens-report-${date}.pdf`);
}
