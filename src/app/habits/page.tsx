import type { Metadata } from "next";
import { HabitsManager } from "@/components/habits/habits-manager";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "習慣" };

export default function HabitsPage() {
  return (
    <>
      <PageHeader
        title="習慣"
        description="続けたい習慣を登録して、毎日の達成を記録します。"
      />
      <HabitsManager />
    </>
  );
}
