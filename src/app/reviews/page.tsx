import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { ReviewsManager } from "@/components/reviews/reviews-manager";

export const metadata: Metadata = { title: "振り返り" };

export default function ReviewsPage() {
  return (
    <>
      <PageHeader
        title="振り返り"
        description="1日の終わりに、できたことと明日のことを書き残します。"
      />
      <ReviewsManager />
    </>
  );
}
