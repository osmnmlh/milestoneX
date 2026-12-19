/** MilestoneX mark: three ascending steps (milestones) on a sunset tile. */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id="mx-tile" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff3d9a" />
          <stop offset="1" stopColor="#ff8a3d" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="#ff3d9a" />
      <rect x="7" y="19" width="5" height="6" rx="1.5" fill="#14071f" opacity="0.45" />
      <rect x="13.5" y="14" width="5" height="11" rx="1.5" fill="#14071f" opacity="0.7" />
      <rect x="20" y="8" width="5" height="17" rx="1.5" fill="#14071f" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span lang="en" className="font-poster text-[22px] uppercase leading-none tracking-[0.02em] text-ink">
        Milestone<span className="text-accent">X</span>
      </span>
    </span>
  );
}
