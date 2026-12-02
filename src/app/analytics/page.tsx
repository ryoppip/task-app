import type { Metadata } from "next";
import { AnalyticsOverview } from "@/components/analytics/analytics-overview";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "積み上げ・分析" };

export default function AnalyticsPage() {
  return (
    <>
      <PageHeader
        title="積み上げ・分析"
        description="これまでの記録を、カレンダーとグラフで振り返ります。"
      />
      <AnalyticsOverview />
    </>
  );
}
