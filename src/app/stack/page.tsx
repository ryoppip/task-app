import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { StackOverview } from "@/components/stack/stack-overview";

export const metadata: Metadata = { title: "積み上げ" };

export default function StackPage() {
  return (
    <>
      <PageHeader title="積み上げ" description="毎日の記録が、どれだけ積み上がったかを見られます。" />
      <StackOverview />
    </>
  );
}
