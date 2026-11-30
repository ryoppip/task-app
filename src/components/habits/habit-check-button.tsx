import { Check } from "lucide-react";

interface HabitCheckButtonProps {
  habitName: string;
  achieved: boolean;
  disabled?: boolean;
  onToggle: () => void;
}

/** 今日の達成チェック。押すとすぐに見た目が切り替わる */
export function HabitCheckButton({
  habitName,
  achieved,
  disabled = false,
  onToggle,
}: HabitCheckButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={achieved}
      aria-label={`${habitName}を${achieved ? "未達成に戻す" : "達成にする"}`}
      disabled={disabled}
      onClick={onToggle}
      className={`grid size-11 shrink-0 place-items-center rounded-full border-2 transition-colors disabled:cursor-wait ${
        achieved
          ? "border-primary bg-primary text-card"
          : "border-muted/40 bg-card text-transparent hover:border-primary"
      }`}
    >
      <Check aria-hidden className="size-6" strokeWidth={3} />
    </button>
  );
}
