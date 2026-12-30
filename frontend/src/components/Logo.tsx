/** Original mark: two offset bars forming a rising step. */
export function Logo({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="5" fill="#6d7cff" />
      <path d="M6 16.5h5v-4h3v-4h4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="18" cy="8.5" r="1.6" fill="#fff" />
    </svg>
  );
}
