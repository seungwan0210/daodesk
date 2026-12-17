export function DartMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <circle cx="16" cy="16" r="13.2" fill="none" stroke="#111111" strokeWidth="1.2" />
      <circle cx="16" cy="16" r="7.4" fill="none" stroke="#111111" strokeWidth="1.2" />
      <circle cx="16" cy="16" r="1.5" fill="#111111" />
    </svg>
  );
}
