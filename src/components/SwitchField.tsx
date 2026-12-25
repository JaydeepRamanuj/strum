interface SwitchFieldProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** An on/off setting with a line about what it does. */
export function SwitchField({ label, description, checked, onChange, disabled }: SwitchFieldProps) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-[9px] border border-border px-3 py-2.5 has-disabled:cursor-default has-disabled:opacity-60">
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
        <span className="block text-xs text-muted">{description}</span>
      </span>
      <span
        aria-hidden
        className="relative h-[25px] w-10.5 shrink-0 rounded-lg bg-border outline-2 outline-offset-2 outline-transparent transition-colors peer-checked:bg-accent peer-focus-visible:outline-accent after:absolute after:top-[3px] after:left-[3px] after:size-[19px] after:rounded-[5px] after:bg-fg after:transition-transform peer-checked:after:translate-x-[17px] peer-checked:after:bg-accent-fg"
      />
    </label>
  );
}
