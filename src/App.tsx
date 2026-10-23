import { useCallback, useRef, useState } from "react";
import { analyzeTranscript, type FacilitatorReport } from "./lib/analyze";
import { extractTextFromPdf } from "./lib/pdf";
import { LogoMark } from "./components/LogoMark";
import { ResultsPanel } from "./components/ResultsPanel";

const SAMPLE = `10:00 Maya: Welcome everyone. We have 45 minutes — goal is to pick our Q3 priority.
10:02 Jordan: Sounds good.
10:03 Maya: First agenda item is onboarding delays. What patterns are you seeing?
10:05 Sam: The handoff from sales is messy.
10:08 Jordan: That reminds me we still need new laptops for the interns.
10:09 Maya: Good flag — let's park laptops and circle back to onboarding. Sam, what would help most?
10:12 Sam: A single owner for the first week.
10:15 Maya: So what I'm hearing is we need a named owner for week one. Anyone disagree?
10:18 Maya: Time check — about 20 minutes left. Let's move to metrics.
10:28 Maya: To summarize onboarding: owner for week one, sales checklist by Friday.
10:40 Maya: We have five minutes left. Any decisions we haven't captured?
10:42 Jordan: I think we're aligned.
10:43 Maya: Next steps — Sam owns the checklist draft, I'll schedule a follow-up. Any final questions?
10:44 Maya: Thanks everyone — great discussion.`;

export default function App() {
  const [text, setText] = useState("");
  const [report, setReport] = useState<FacilitatorReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const runAnalysis = useCallback(() => {
    setError(null);
    setLoading(true);
    try {
      const result = analyzeTranscript(text);
      setReport(result);
      setLoading(false);
    } catch (e) {
      setReport(null);
      setError(e instanceof Error ? e.message : "Could not analyze transcript.");
      setLoading(false);
    }
  }, [text]);

  const onFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setLoading(true);
    setFileName(file.name);
    try {
      const lower = file.name.toLowerCase();
      let content: string;
      if (lower.endsWith(".pdf")) {
        content = await extractTextFromPdf(file);
      } else if (lower.endsWith(".txt") || file.type.startsWith("text/")) {
        content = await file.text();
      } else {
        throw new Error("Please upload a .txt or .pdf file.");
      }
      if (!content.trim()) throw new Error("That file appears empty.");
      setText(content);
      setLoading(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read file.");
      setLoading(false);
    }
  }, []);

  return (
    <div className="min-h-screen">
      <header className="border-b border-ink-200/60 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl bg-sage-600 flex items-center justify-center text-ink-50 shrink-0"
              aria-hidden
            >
              <LogoMark className="w-[22px] h-[22px]" />
            </div>
            <div>
              <p className="font-display font-semibold text-ink-900 leading-tight">Facilitator Lens</p>
              <p className="text-xs text-ink-500">
                Practice makes almost Perfect! There is always something you can do better...
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10 md:py-14">
        <div className="mb-10">
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink-950 text-balance mb-3">
            How did you facilitate?
          </h1>
          <p className="text-ink-600 leading-relaxed max-w-xl">
            Paste or upload a meeting transcript. You&apos;ll get a quick read on time management,
            focus, summarizing, question types, and how you closed — so your next meeting feels
            clearer for everyone.
          </p>
        </div>

        <div className="rounded-3xl border border-ink-200/80 bg-white shadow-card overflow-hidden mb-6">
          <label htmlFor="transcript" className="block px-5 pt-5 pb-2 text-sm font-medium text-ink-700">
            Meeting transcript
          </label>
          <textarea
            id="transcript"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setFileName(null);
            }}
            placeholder="Paste dialogue with speaker names, e.g.&#10;10:05 Alex: Let's get started…&#10;10:06 Priya: I have a question about…"
            className="w-full min-h-[220px] px-5 pb-4 text-ink-800 placeholder:text-ink-400 resize-y border-0 focus:ring-0 focus:outline-none text-sm leading-relaxed"
            spellCheck={false}
          />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 bg-ink-50/80 border-t border-ink-100">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept=".txt,.pdf,text/plain,application/pdf"
                className="hidden"
                onChange={(e) => onFile(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="text-sm font-medium text-sage-700 hover:text-sage-800 px-3 py-2 rounded-xl border border-sage-200 bg-white hover:bg-sage-50 transition-colors"
              >
                Upload PDF or .txt
              </button>
              <button
                type="button"
                onClick={() => {
                  setText(SAMPLE);
                  setFileName(null);
                  setReport(null);
                  setError(null);
                }}
                className="text-sm text-ink-500 hover:text-ink-700 px-3 py-2"
              >
                Try sample
              </button>
              {fileName && (
                <span className="text-xs text-ink-500 truncate max-w-[160px]">{fileName}</span>
              )}
            </div>
            <button
              type="button"
              onClick={runAnalysis}
              disabled={loading || text.trim().length < 50}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sage-600 hover:bg-sage-700 disabled:opacity-50 disabled:pointer-events-none text-white font-semibold text-sm px-6 py-3 shadow-soft transition-colors"
            >
              {loading ? "Working…" : "Analyze facilitation"}
            </button>
          </div>
        </div>

        {error && (
          <p className="mb-6 text-sm text-coral-600 bg-coral-400/10 border border-coral-400/30 rounded-xl px-4 py-3" role="alert">
            {error}
          </p>
        )}

        {report && <ResultsPanel report={report} />}

        <footer className="mt-16 pt-8 border-t border-ink-200 text-xs text-ink-400 leading-relaxed">
          Analysis runs in your browser; transcripts are not sent to a server. For best results, use
          labeled speakers and timestamps from your recorder or notes.
        </footer>
      </main>
    </div>
  );
}
