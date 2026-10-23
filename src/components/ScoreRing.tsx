import type { ScoreLevel } from "../lib/analyze";

const levelColors: Record<ScoreLevel, string> = {
  strong: "stroke-sage-500",
  developing: "stroke-ink-400",
  needs_attention: "stroke-coral-500",
};

const levelLabels: Record<ScoreLevel, string> = {
  strong: "Strong",
  developing: "Developing",
  needs_attention: "Room to grow",
};

interface ScoreRingProps {
  score: number;
  level: ScoreLevel;
  size?: number;
}

export function ScoreRing({ score, level, size = 140 }: ScoreRingProps) {
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            className="text-ink-200"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            className={`${levelColors[level]} transition-all duration-700`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-4xl font-semibold text-ink-900">{score}</span>
          <span className="text-xs text-ink-500 uppercase tracking-wide">/ 100</span>
        </div>
      </div>
      <span
        className={`text-sm font-medium ${
          level === "strong"
            ? "text-sage-600"
            : level === "developing"
              ? "text-ink-600"
              : "text-coral-600"
        }`}
      >
        {levelLabels[level]}
      </span>
    </div>
  );
}
