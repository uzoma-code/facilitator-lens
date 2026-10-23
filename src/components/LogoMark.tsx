/** Person at a podium — used in header and matches favicon */
export function LogoMark({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <circle cx="12" cy="6.75" r="2.35" fill="currentColor" />
      <path
        d="M8.25 13.25c.65-2.35 2.15-3.5 3.75-3.5s3.1 1.15 3.75 3.5"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      <path
        fill="currentColor"
        d="M5.5 14.25h13L16.75 18.5H7.25L5.5 14.25z"
      />
      <rect x="7" y="18.5" width="10" height="2.25" rx="0.6" fill="currentColor" opacity="0.85" />
    </svg>
  );
}
