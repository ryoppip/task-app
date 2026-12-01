import { ListChecks } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "タスク" };

export default function TasksPage() {
  return (
    <>
      <PageHeader
        title="タスク"
        description="目標のための、1回きりのやることを整理します。"
      />
      <EmptyState
        icon={ListChecks}
        title="タスクは準備中です"
        description="タスクの管理を STEP 7 で追加します。目標と習慣は「目標と習慣」で設定できます。"
      />
    </>
  );
}
