import { useState } from "react";
import type { TranscriptQuote } from "../lib/analyze";

export function TranscriptQuoteLine({ quote }: { quote: TranscriptQuote }) {
  const [open, setOpen] = useState(false);

  if (!quote.fromTranscript) {
    return <span>{quote.text}</span>;
  }

  const timeLabel =
    quote.timestamp != null
      ? `${quote.timestamp}${quote.speaker ? ` · ${quote.speaker}` : ""}`
      : null;

  return (
    <span className="block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-left w-full rounded-lg -mx-1 px-1 py-0.5 hover:bg-sage-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sage-400/60 transition-colors"
        aria-expanded={open}
      >
        <span className="text-ink-800 underline decoration-sage-300/80 decoration-1 underline-offset-2">
          &ldquo;{quote.text}&rdquo;
        </span>
        <span className="ml-1.5 text-xs text-sage-600 font-medium whitespace-nowrap">
          {open ? "Hide time" : "Show time"}
        </span>
      </button>
      {open && (
        <p
          className="mt-1.5 text-xs font-medium text-ink-600 bg-ink-50 rounded-lg px-2.5 py-2 border border-ink-100"
          role="status"
        >
          {timeLabel ?? (
            <>
              No timestamp on this line. Add times like{" "}
              <code className="text-[11px] bg-white px-1 rounded">10:05 Name: …</code> in your
              transcript.
            </>
          )}
        </p>
      )}
    </span>
  );
}
