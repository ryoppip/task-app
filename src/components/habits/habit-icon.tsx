import {
  Apple,
  Bike,
  BookOpen,
  Brain,
  CircleCheck,
  Code,
  Droplet,
  Dumbbell,
  Footprints,
  Heart,
  Languages,
  Laptop,
  Moon,
  Music,
  PenLine,
  PersonStanding,
  PiggyBank,
  Sparkles,
  Sun,
  type LucideIcon,
} from "lucide-react";

/** 習慣に選べるアイコン。保存するのは id(Lucide のアイコン名) */
export const HABIT_ICONS: readonly {
  id: string;
  label: string;
  Icon: LucideIcon;
}[] = [
  { id: "circle-check", label: "チェック", Icon: CircleCheck },
  { id: "dumbbell", label: "ダンベル", Icon: Dumbbell },
  { id: "person-standing", label: "ストレッチ", Icon: PersonStanding },
  { id: "footprints", label: "ウォーキング", Icon: Footprints },
  { id: "bike", label: "自転車", Icon: Bike },
  { id: "code", label: "プログラミング", Icon: Code },
  { id: "laptop", label: "パソコン", Icon: Laptop },
  { id: "pen-line", label: "ペン", Icon: PenLine },
  { id: "book-open", label: "本", Icon: BookOpen },
  { id: "languages", label: "語学", Icon: Languages },
  { id: "brain", label: "頭", Icon: Brain },
  { id: "music", label: "音楽", Icon: Music },
  { id: "droplet", label: "水", Icon: Droplet },
  { id: "apple", label: "食事", Icon: Apple },
  { id: "moon", label: "睡眠", Icon: Moon },
  { id: "sun", label: "朝", Icon: Sun },
  { id: "piggy-bank", label: "貯金", Icon: PiggyBank },
  { id: "heart", label: "ハート", Icon: Heart },
  { id: "sparkles", label: "そうじ", Icon: Sparkles },
];

interface HabitIconProps {
  icon: string;
  className?: string;
}

/** 習慣のアイコンを、丸い背景付きで表示する */
export function HabitIcon({ icon, className = "" }: HabitIconProps) {
  const { Icon } =
    HABIT_ICONS.find((item) => item.id === icon) ?? HABIT_ICONS[0] ?? {
      Icon: CircleCheck,
    };
  return (
    <span
      className={`grid size-10 shrink-0 place-items-center rounded-full bg-secondary ${className}`}
    >
      <Icon aria-hidden className="size-5" />
    </span>
  );
}
