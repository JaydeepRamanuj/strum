interface ProgressBarProps {
  label: string;
  /** 0–100. */
  value: number;
}

export function ProgressBar({ label, value }: ProgressBarProps) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className="mt-2 mb-1 h-[5px] max-w-105 overflow-hidden rounded-[3px] bg-border"
    >
      <div className="h-full bg-accent transition-[width]" style={{ width: `${value}%` }} />
    </div>
  );
}
