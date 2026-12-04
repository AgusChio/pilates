import { useId } from "react";

export default function Logo({ className = "size-9" }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#cb8a72" />
          <stop offset="1" stopColor="#824737" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="10" fill={`url(#${id})`} />
      <circle cx="16" cy="9.5" r="3" fill="white" />
      <path d="M8 23c3-6 13-6 16 0" stroke="white" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}
