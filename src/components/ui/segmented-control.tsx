import { useId } from "react";

interface SegmentedControlProps<T extends string | number> {
  legend: string;
  options: readonly { value: T; label: string }[];
  value: T;
  disabled?: boolean;
  onChange: (value: T) => void;
}

/** 少数の選択肢を横並びのボタンで切り替える(中身はラジオボタン) */
export function SegmentedControl<T extends string | number>({
  legend,
  options,
  value,
  disabled = false,
  onChange,
}: SegmentedControlProps<T>) {
  const name = useId();

  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-1.5 text-sm text-muted">{legend}</legend>
      <div className="flex rounded-control border border-line bg-background p-1">
        {options.map((option) => {
          const checked = value === option.value;
          return (
            <label
              key={option.value}
              className={`flex min-h-10 flex-1 cursor-pointer items-center justify-center rounded-[calc(var(--radius-control)-2px)] px-2 text-sm whitespace-nowrap transition-colors has-focus-visible:outline-2 has-focus-visible:outline-primary-strong ${
                checked
                  ? "bg-card font-semibold text-primary-strong shadow-sm"
                  : "text-muted hover:text-foreground"
              }`}
            >
              <input
                type="radio"
                name={name}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
