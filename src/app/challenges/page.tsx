import type { Metadata } from "next";
import { ChallengesOverview } from "@/components/goals/challenges-overview";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "チャレンジ" };

export default function ChallengesPage() {
  return (
    <>
      <PageHeader
        title="チャレンジ"
        description="期間を決めた目標を、習慣化の目標期間として振り返ります。"
      />
      <ChallengesOverview />
    </>
  );
}
