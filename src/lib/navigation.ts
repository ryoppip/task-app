import {
  CalendarCheck,
  House,
  ListChecks,
  Settings,
  Sparkles,
  Target,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  /** ボトムナビ用の短い名称 */
  shortLabel: string;
  icon: LucideIcon;
}

/** スマホのボトムナビに常時表示する画面 */
export const PRIMARY_NAV: NavItem[] = [
  { href: "/", label: "ホーム", shortLabel: "ホーム", icon: House },
  {
    href: "/habits",
    label: "目標と習慣",
    shortLabel: "目標と習慣",
    icon: Target,
  },
  { href: "/stack", label: "積み上げ", shortLabel: "積み上げ", icon: CalendarCheck },
  {
    href: "/collection",
    label: "コレクション",
    shortLabel: "コレクション",
    icon: Sparkles,
  },
];

/** スマホでは「その他」にまとめる画面 */
export const SECONDARY_NAV: NavItem[] = [
  { href: "/tasks", label: "タスク", shortLabel: "タスク", icon: ListChecks },
  { href: "/settings", label: "設定", shortLabel: "設定", icon: Settings },
];

export const ALL_NAV: NavItem[] = [...PRIMARY_NAV, ...SECONDARY_NAV];

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
