import type { Metadata } from "next";
import { GoalsManager } from "@/components/goals/goals-manager";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "目標と習慣" };

export default function HabitsPage() {
  return (
    <>
      <PageHeader
        title="目標と習慣"
        description="まず目標を決めて、それを達成するための習慣を設定します。"
      />
      <GoalsManager />
    </>
  );
}
