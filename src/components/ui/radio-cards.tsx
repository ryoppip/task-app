import { useId } from "react";

interface RadioCardsProps<T extends string | number> {
  legend: string;
  description?: string;
  options: readonly { value: T; label: string }[];
  value: T;
  disabled: boolean;
  onChange: (value: T) => void;
  /** 横に並べる数(sm 以上) */
  columns?: 2 | 4;
}

/** 見出し付きの、カード型のラジオボタン */
export function RadioCards<T extends string | number>({
  legend,
  description,
  options,
  value,
  disabled,
  onChange,
  columns = 2,
}: RadioCardsProps<T>) {
  const name = useId();

  return (
    <fieldset disabled={disabled}>
      <legend className="font-semibold">{legend}</legend>
      {description && (
        <p className="mt-1 text-sm text-muted">{description}</p>
      )}
      <div
        className={`mt-3 grid grid-cols-2 gap-3 ${columns === 4 ? "sm:grid-cols-4" : ""}`}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-control border px-4 py-2 text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-strong ${
              value === option.value
                ? "border-primary bg-secondary font-semibold"
                : "border-line"
            }`}
          >
            <input
              type="radio"
              name={name}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="size-4 accent-primary-strong"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
