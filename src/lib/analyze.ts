export type ScoreLevel = "strong" | "developing" | "needs_attention";

export interface TranscriptQuote {
  text: string;
  timestamp: string | null;
  speaker: string | null;
  /** True when tied to a parsed transcript turn (clickable for time). */
  fromTranscript: boolean;
}

export interface DimensionScore {
  id: string;
  title: string;
  score: number;
  level: ScoreLevel;
  summary: string;
  evidence: TranscriptQuote[];
  tips: string[];
}

export interface FacilitatorReport {
  overallScore: number;
  overallLevel: ScoreLevel;
  headline: string;
  facilitatorLabel: string | null;
  hasTimestamps: boolean;
  stats: {
    wordCount: number;
    estimatedMinutes: number | null;
    facilitatorTurns: number;
    openQuestions: number;
    closedQuestions: number;
    redirectSignals: number;
    summarizeSignals: number;
    timeCheckSignals: number;
    closingSignals: number;
  };
  dimensions: DimensionScore[];
  strengths: string[];
  growthAreas: string[];
}

const REDIRECT_PATTERNS = [
  /\b(let'?s|we should) (park|table|circle back|return to|get back to|move on)\b/i,
  /\b(back to (the )?(agenda|topic|main point|goal))\b/i,
  /\b(that'?s (important|a good point), but)\b/i,
  /\b(we'?re (running|getting) (short on time|off track))\b/i,
  /\b(save that for (later|another time|the end))\b/i,
  /\b(staying on (track|topic))\b/i,
];

const SUMMARIZE_PATTERNS = [
  /\b(so (far|to recap|in summary)|to summarize|let me summarize)\b/i,
  /\b(what i'?m hearing is|sounds like we)\b/i,
  /\b(the key (takeaway|point)s? (are|is))\b/i,
  /\b(in other words)\b/i,
  /\b(recap(ping)?)\b/i,
];

const TIME_PATTERNS = [
  /\b(\d+)\s*(minutes?|mins?)\s*(left|remaining)\b/i,
  /\bwe have (about )?\d+\s*(minutes?|mins?)\b/i,
  /\b(time check|checking (the )?time)\b/i,
  /\b(agenda|schedule|timebox)\b/i,
  /\b(we need to wrap|running (out of|low on) time)\b/i,
];

const CLOSING_PATTERNS = [
  /\b(action items?|next steps?|who owns|follow[- ]?up)\b/i,
  /\b(any (final|other) questions?)\b/i,
  /\b(thanks everyone|thank you all|great (meeting|session|discussion))\b/i,
  /\b(before we (close|end|wrap))\b/i,
  /\b(decisions? (we )?made)\b/i,
];

const OPEN_QUESTION_START =
  /^(what|how|why|tell me|walk me through|describe|in what way|where do you)/i;
const CLOSED_QUESTION_START =
  /^(is|are|do|does|did|can|could|would|will|have|has|was|were|should|anyone|anybody)\b/i;

interface Turn {
  speaker: string;
  text: string;
  startMs: number | null;
  timestampLabel: string | null;
}

function levelFromScore(score: number): ScoreLevel {
  if (score >= 75) return "strong";
  if (score >= 50) return "developing";
  return "needs_attention";
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function countMatches(text: string, patterns: RegExp[]): number {
  let count = 0;
  for (const p of patterns) {
    const m = text.match(new RegExp(p.source, "gi"));
    if (m) count += m.length;
  }
  return count;
}

function parseTimestampToMs(raw: string): number | null {
  const parts = raw.trim().split(":").map((p) => parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n))) return null;
  if (parts.length === 2) return (parts[0] * 60 + parts[1]) * 1000;
  if (parts.length === 3) return (parts[0] * 3600 + parts[1] * 60 + parts[2]) * 1000;
  return null;
}

function parseTurns(transcript: string): Turn[] {
  const lines = transcript.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const turns: Turn[] = [];

  const linePatterns = [
    /^(\d{1,2}:\d{2}(?::\d{2})?)\s*[-–—]?\s*([^:]+):\s*(.+)$/,
    /^([^:]+):\s*(.+)$/,
    /^\[(\d{1,2}:\d{2}(?::\d{2})?)\]\s*([^:]+):\s*(.+)$/,
  ];

  for (const line of lines) {
    let matched = false;
    for (const pat of linePatterns) {
      const m = line.match(pat);
      if (m) {
        if (m.length === 4) {
          const ts = m[1].trim();
          turns.push({
            startMs: parseTimestampToMs(ts),
            timestampLabel: ts,
            speaker: m[2].trim(),
            text: m[3].trim(),
          });
        } else {
          turns.push({
            startMs: null,
            timestampLabel: null,
            speaker: m[1].trim(),
            text: m[2].trim(),
          });
        }
        matched = true;
        break;
      }
    }
    if (!matched && turns.length > 0) {
      turns[turns.length - 1].text += " " + line.trim();
    }
  }

  if (turns.length === 0 && transcript.trim().length > 80) {
    return [
      {
        speaker: "Facilitator",
        text: transcript.trim(),
        startMs: null,
        timestampLabel: null,
      },
    ];
  }

  return turns;
}

function pickFacilitator(turns: Turn[]): string | null {
  const scores = new Map<string, number>();
  for (const t of turns) {
    const key = t.speaker;
    let s = scores.get(key) ?? 0;
    s += 1;
    const lower = t.text.toLowerCase();
    if (/\b(agenda|let'?s start|welcome|time check|next up|wrap up)\b/.test(lower)) s += 2;
    if (/\?$/.test(t.text.trim()) || /\?/.test(t.text)) s += 0.5;
    scores.set(key, s);
  }
  if (scores.size === 0) return null;
  return [...scores.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

function facilitatorTurns(turns: Turn[], facilitator: string | null): Turn[] {
  if (!facilitator) return turns;
  return turns.filter((t) => t.speaker === facilitator);
}

function extractQuestions(text: string): { open: number; closed: number } {
  const sentences = text.split(/(?<=[.?!])\s+|\n+/);
  let open = 0;
  let closed = 0;
  for (const s of sentences) {
    const q = s.trim();
    if (!q.includes("?")) continue;
    const core = q.replace(/^[^a-zA-Z]*/, "");
    if (OPEN_QUESTION_START.test(core)) open++;
    else if (CLOSED_QUESTION_START.test(core)) closed++;
    else if (/^(who|which|when)\b/i.test(core)) closed++;
    else open++;
  }
  return { open, closed };
}

function meetingDurationMs(turns: Turn[]): number | null {
  const stamped = turns.filter((t) => t.startMs != null);
  if (stamped.length < 2) return null;
  const first = stamped[0].startMs!;
  const last = stamped[stamped.length - 1].startMs!;
  return last > first ? last - first : null;
}

function closingSlice(turns: Turn[], facilitator: string | null): Turn[] {
  const fac = facilitatorTurns(turns, facilitator);
  const slice = fac.length > 0 ? fac : turns;
  const n = Math.max(2, Math.ceil(slice.length * 0.15));
  return slice.slice(-n);
}

export function analyzeTranscript(transcript: string): FacilitatorReport {
  const trimmed = transcript.trim();
  if (trimmed.length < 50) {
    throw new Error("Please paste a longer transcript (at least a few lines of dialogue).");
  }

  const turns = parseTurns(trimmed);
  const facilitator = pickFacilitator(turns);
  const facTurns = facilitatorTurns(turns, facilitator);
  const facText = facTurns.map((t) => t.text).join(" ");
  const allText = turns.map((t) => t.text).join(" ");

  const hasTimestamps = turns.some((t) => t.startMs != null);
  const durationMs = meetingDurationMs(turns);
  const estimatedMinutes =
    durationMs != null ? Math.round(durationMs / 60000) : Math.round(trimmed.split(/\s+/).length / 130);

  const redirectSignals = countMatches(facText, REDIRECT_PATTERNS);
  const summarizeSignals = countMatches(facText, SUMMARIZE_PATTERNS);
  const timeCheckSignals = countMatches(facText, TIME_PATTERNS);
  const closingTurns = closingSlice(turns, facilitator);
  const closingText = closingTurns.map((t) => t.text).join(" ");
  const closingSignals = countMatches(closingText, CLOSING_PATTERNS);

  const questions = extractQuestions(facText);
  const totalQ = questions.open + questions.closed;
  const openRatio = totalQ > 0 ? questions.open / totalQ : 0;

  const tangentMentions = countMatches(allText, [
    /\b(off topic|tangent|side (track|conversation))\b/i,
    /\b(great point).{0,40}(but|however)\b/i,
  ]);

  const facWordShare =
    facText.split(/\s+/).filter(Boolean).length /
    Math.max(1, allText.split(/\s+/).filter(Boolean).length);

  // Dimension scores (0–100)
  const timeScore = clamp(
    (hasTimestamps ? 25 : 10) +
      Math.min(40, timeCheckSignals * 12) +
      (timeCheckSignals > 0 ? 20 : 0),
    0,
    100
  );

  const focusScore = clamp(
    45 +
      Math.min(35, redirectSignals * 14) -
      Math.min(20, tangentMentions * 5) +
      (facWordShare > 0.12 && facWordShare < 0.45 ? 15 : 0),
    0,
    100
  );

  const summarizeScore = clamp(35 + Math.min(50, summarizeSignals * 16), 0, 100);

  const questionScore = clamp(
    totalQ === 0
      ? 40
      : 30 + openRatio * 55 + Math.min(15, totalQ >= 3 ? 15 : totalQ * 5),
    0,
    100
  );

  const closingScore = clamp(
    25 +
      Math.min(45, closingSignals * 12) +
      (closingTurns.length >= 2 ? 15 : 0) +
      (/\b(rushed|quickly|out of time)\b/i.test(closingText) ? -15 : 10),
    0,
    100
  );

  const participationScore = clamp(
    50 +
      (turns.length >= 8 ? 20 : turns.length * 2) +
      (facWordShare < 0.55 ? 20 : 5) -
      (facWordShare > 0.7 ? 25 : 0),
    0,
    100
  );

  const dimensions: DimensionScore[] = [
    {
      id: "time",
      title: "Time awareness",
      score: timeScore,
      level: levelFromScore(timeScore),
      summary: hasTimestamps
        ? "Timestamps detected — time checks and pacing cues were scanned in facilitator speech."
        : "No reliable timestamps — score leans on explicit time-check language in the transcript.",
      evidence: buildEvidence(facTurns, TIME_PATTERNS, 3),
      tips: [
        "Name remaining time at the halfway point and again ~5 minutes before the end.",
        "Tie each agenda block to a timebox and announce when you are moving on.",
      ],
    },
    {
      id: "focus",
      title: "Keeping the group on track",
      score: focusScore,
      level: levelFromScore(focusScore),
      summary:
        redirectSignals > 0
          ? "Signals of redirecting or parking tangents appeared in facilitator language."
          : "Few explicit redirects — the group may have stayed on topic, or tangents were not named.",
      evidence: buildEvidence(facTurns, REDIRECT_PATTERNS, 3),
      tips: [
        "Use a neutral phrase: “Let’s park that and return to…”",
        "Capture off-topic items in a visible “parking lot” so people feel heard.",
      ],
    },
    {
      id: "summarize",
      title: "Summarizing & clarity",
      score: summarizeScore,
      level: levelFromScore(summarizeScore),
      summary:
        summarizeSignals > 0
          ? "Periodic synthesis helps the group align on what was decided."
          : "Little explicit summarizing — participants may leave with different interpretations.",
      evidence: buildEvidence(facTurns, SUMMARIZE_PATTERNS, 3),
      tips: [
        "Recap after each major topic: decision, open question, owner.",
        "Try “What I’m hearing is…” before asking for corrections.",
      ],
    },
    {
      id: "questions",
      title: "Open vs closed questions",
      score: questionScore,
      level: levelFromScore(questionScore),
      summary:
        totalQ === 0
          ? "Few facilitator questions detected — more inquiry can deepen discussion."
          : `About ${Math.round(openRatio * 100)}% of facilitator questions look open-ended (${questions.open} open, ${questions.closed} closed).`,
      evidence: extractQuestionSnippets(facTurns, 4),
      tips: [
        "Prefer “What” and “How” over yes/no questions when you want participation.",
        "Use closed questions to confirm decisions: “Are we aligned on this owner?”",
      ],
    },
    {
      id: "closing",
      title: "Closing & wrap-up",
      score: closingScore,
      level: levelFromScore(closingScore),
      summary:
        closingSignals >= 2
          ? "The final portion includes wrap-up elements like next steps or final questions."
          : "The closing may feel abrupt — strengthen decisions, actions, and appreciation.",
      evidence: buildEvidence(closingTurns, CLOSING_PATTERNS, 3),
      tips: [
        "Reserve the last 3–5 minutes only for summary, actions, and “what’s unclear?”",
        "Avoid new topics in the final minutes; name them for a follow-up instead.",
      ],
    },
    {
      id: "participation",
      title: "Space for the group",
      score: participationScore,
      level: levelFromScore(participationScore),
      summary:
        facWordShare > 0.55
          ? "Facilitator talk time is relatively high — consider shorter prompts and more silence."
          : "Facilitator speech balance suggests room for others to contribute.",
      evidence: [
        {
          text: `${turns.length} speaking turns across the transcript.`,
          timestamp: null,
          speaker: null,
          fromTranscript: false,
        },
        {
          text: facilitator
            ? `Likely facilitator: ${facilitator} (${facTurns.length} turns).`
            : "Could not infer a single facilitator name — scores use whole transcript.",
          timestamp: null,
          speaker: null,
          fromTranscript: false,
        },
      ],
      tips: [
        "Ask one question, then pause — count to five before rephrasing.",
        "Invite quieter voices by name when you have not heard from them recently.",
      ],
    },
  ];

  const overallScore = Math.round(
    dimensions.reduce((a, d) => a + d.score, 0) / dimensions.length
  );
  const overallLevel = levelFromScore(overallScore);

  const strengths: string[] = [];
  const growthAreas: string[] = [];
  for (const d of [...dimensions].sort((a, b) => b.score - a.score)) {
    if (d.level === "strong" && strengths.length < 3) strengths.push(d.title);
    if (d.level === "needs_attention" && growthAreas.length < 3) growthAreas.push(d.title);
  }
  if (strengths.length === 0 && dimensions[0]) strengths.push(dimensions.sort((a, b) => b.score - a.score)[0].title);
  if (growthAreas.length === 0) {
    const weakest = [...dimensions].sort((a, b) => a.score - b.score)[0];
    if (weakest && weakest.score < 75) growthAreas.push(weakest.title);
  }

  const headline =
    overallLevel === "strong"
      ? "Solid facilitation habits show up in this transcript."
      : overallLevel === "developing"
        ? "Good foundation — a few shifts could make meetings feel clearer and calmer."
        : "Several facilitation moves may be missing — small changes can help the group a lot.";

  return {
    overallScore,
    overallLevel,
    headline,
    facilitatorLabel: facilitator,
    hasTimestamps,
    stats: {
      wordCount: trimmed.split(/\s+/).filter(Boolean).length,
      estimatedMinutes: hasTimestamps ? estimatedMinutes : null,
      facilitatorTurns: facTurns.length,
      openQuestions: questions.open,
      closedQuestions: questions.closed,
      redirectSignals,
      summarizeSignals,
      timeCheckSignals,
      closingSignals,
    },
    dimensions,
    strengths,
    growthAreas,
  };
}

function quoteFromTurn(t: Turn, text: string): TranscriptQuote {
  return {
    text,
    timestamp: t.timestampLabel,
    speaker: t.speaker,
    fromTranscript: true,
  };
}

function buildEvidence(turns: Turn[], patterns: RegExp[], max: number): TranscriptQuote[] {
  const out: TranscriptQuote[] = [];
  for (const t of turns) {
    for (const p of patterns) {
      if (p.test(t.text)) {
        const snippet = t.text.length > 120 ? t.text.slice(0, 117) + "…" : t.text;
        out.push(quoteFromTurn(t, snippet));
        if (out.length >= max) return out;
      }
    }
  }
  if (out.length === 0) {
    return [
      {
        text: "No clear phrases matched — try richer dialogue labels in the transcript.",
        timestamp: null,
        speaker: null,
        fromTranscript: false,
      },
    ];
  }
  return out;
}

function extractQuestionSnippets(turns: Turn[], max: number): TranscriptQuote[] {
  const out: TranscriptQuote[] = [];
  for (const t of turns) {
    const parts = t.text.split(/(?<=[.?!])\s+/);
    for (const p of parts) {
      if (p.includes("?")) {
        const s = p.trim();
        const snippet = s.length > 100 ? s.slice(0, 97) + "…" : s;
        out.push(quoteFromTurn(t, snippet));
        if (out.length >= max) return out;
      }
    }
  }
  if (out.length === 0) {
    return [
      {
        text: "No facilitator questions found in parsed turns.",
        timestamp: null,
        speaker: null,
        fromTranscript: false,
      },
    ];
  }
  return out;
}
