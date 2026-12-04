interface ProgressRingProps {
  completed: number;
  total: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export function ProgressRing({
  completed,
  total,
  size = 48,
  strokeWidth = 4.5,
  label,
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? Math.min(1, Math.max(0, completed / total)) : 0;
  const dashOffset = circumference * (1 - ratio);
  const percent = total > 0 ? Math.round(ratio * 100) : 0;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `${completed} of ${total} habits completed (${percent}%)`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgb(var(--color-surface-muted))"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={ratio === 1 && total > 0 ? 'rgb(var(--color-success))' : 'rgb(var(--color-accent))'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset,stroke] duration-300 ease-out"
        />
      </svg>
      <span className="absolute text-[11px] font-semibold tabular-nums text-text">
        {percent}%
      </span>
    </div>
  );
}
