import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TasksManager } from "@/components/tasks/tasks-manager";

export const metadata: Metadata = { title: "タスク" };

export default function TasksPage() {
  return (
    <>
      <PageHeader
        title="タスク"
        description="目標のために、1回やれば終わることを整理します。"
      />
      {/* ?goal= の絞り込みを読むため、Suspense の中で描画する */}
      <Suspense fallback={<p className="text-sm text-muted">読み込み中…</p>}>
        <TasksManager />
      </Suspense>
    </>
  );
}
