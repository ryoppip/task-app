import { useCallback, useMemo } from "react";
import type { DateKey } from "@/lib/date/date-key";
import type { ReviewDraft } from "@/lib/domain/review";
import { dailyReviewsQuery } from "@/lib/query/queries";
import { useRepository, useRepositoryQuery } from "./use-repository";

export function useReviews() {
  const { repositories, queryStore } = useRepository();
  const { data, error } = useRepositoryQuery(dailyReviewsQuery);
  /** 新しい日付順 */
  const reviews = useMemo(
    () => data?.toSorted((a, b) => b.reviewDate.localeCompare(a.reviewDate)),
    [data],
  );

  const refresh = useCallback(
    () => queryStore.invalidate([dailyReviewsQuery]),
    [queryStore],
  );

  /** 同じ日の振り返りがあれば上書きする */
  const saveReview = useCallback(
    async (reviewDate: DateKey, draft: ReviewDraft) => {
      try {
        await repositories.dailyReviews.save({ reviewDate, ...draft });
      } finally {
        await refresh();
      }
    },
    [repositories, refresh],
  );

  const removeReview = useCallback(
    async (id: string) => {
      try {
        await repositories.dailyReviews.remove(id);
      } finally {
        await refresh();
      }
    },
    [repositories, refresh],
  );

  return { reviews, error, saveReview, removeReview };
}
