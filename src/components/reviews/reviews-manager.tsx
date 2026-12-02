"use client";

import { ChevronLeft, ChevronRight, ListPlus } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { useAnalyticsData } from "@/hooks/use-analytics-data";
import { useReviews } from "@/hooks/use-reviews";
import { useTasks } from "@/hooks/use-tasks";
import { addDays, isDateKey, toDateKey, type DateKey } from "@/lib/date/date-key";
import { formatDateLabel } from "@/lib/date/format";
import {
  appendRecords,
  isSameReview,
  REVIEW_FIELD_MAX_LENGTH,
  REVIEW_FIELDS,
  reviewPreview,
  toReviewDraft,
  validateReviewDraft,
  type ReviewDraft,
  type ReviewFieldKey,
} from "@/lib/domain/review";
import { dayDetail } from "@/lib/domain/stats";
import type { DailyReview } from "@/lib/domain/types";
import { toErrorMessage } from "@/lib/repositories/errors";

/** 1日1件の振り返り。過去の分も開いて直せる */
export function ReviewsManager() {
  const { data, error: dataError } = useAnalyticsData();
  const { reviews, error, saveReview, removeReview } = useReviews();
  const { tasks } = useTasks();
  const [date, setDate] = useState<DateKey | null>(null);
  const [dirty, setDirty] = useState(false);
  const [blocked, setBlocked] = useState(false);

  const loadError = error ?? dataError;
  if (loadError) {
    return (
      <p role="alert" className="text-sm text-danger">
        {toErrorMessage(loadError)}
      </p>
    );
  }
  if (!data || !reviews || !tasks) {
    return <p className="text-sm text-muted">読み込み中…</p>;
  }

  const { today } = data;
  const current = date ?? today;
  const review = reviews.find((item) => item.reviewDate === current) ?? null;
  const habitRecords = dayDetail(current, data.logs, data.habits, data.goals);
  const doneTasks = tasks.filter(
    (task) =>
      task.completedAt !== null && toDateKey(new Date(task.completedAt)) === current,
  );

  function moveTo(next: DateKey) {
    if (next > today || !isDateKey(next)) return;
    if (dirty) {
      setBlocked(true);
      return;
    }
    setBlocked(false);
    setDate(next);
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
      <Card>
        <div className="mb-4 flex items-center justify-between gap-2">
          <button
            type="button"
            aria-label="前の日"
            onClick={() => moveTo(addDays(current, -1))}
            className="grid size-11 place-items-center rounded-control hover:bg-background"
          >
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          <div className="text-center">
            <h2 className="font-semibold" aria-live="polite">
              {formatDateLabel(current)}
              {current === today && "(今日)"}の振り返り
            </h2>
            <label className="text-xs text-muted">
              <span className="sr-only">日付を選ぶ</span>
              <input
                type="date"
                value={current}
                max={today}
                onChange={(event) => moveTo(event.target.value)}
                className="mt-1 rounded-control border border-line bg-card px-2 py-1 text-sm"
              />
            </label>
          </div>
          <button
            type="button"
            aria-label="次の日"
            disabled={current >= today}
            onClick={() => moveTo(addDays(current, 1))}
            className="grid size-11 place-items-center rounded-control hover:bg-background disabled:opacity-30"
          >
            <ChevronRight aria-hidden className="size-5" />
          </button>
        </div>

        {blocked && (
          <p role="alert" className="mb-4 rounded-control bg-line px-3 py-2 text-sm">
            保存していない変更があります。保存するか、「元に戻す」を押してから日付を変えてください。
          </p>
        )}

        <ReviewEditor
          key={current}
          date={current}
          review={review}
          records={[
            ...habitRecords.map((item) => item.habitName),
            ...doneTasks.map((task) => `${task.name}(タスク)`),
          ]}
          onDirtyChange={(value) => {
            setDirty(value);
            if (!value) setBlocked(false);
          }}
          onSave={async (draft) => {
            await saveReview(current, draft);
            setDirty(false);
            setBlocked(false);
          }}
          onRemove={async () => {
            if (review) await removeReview(review.id);
            setDirty(false);
          }}
        />
      </Card>

      <Card title={`これまでの振り返り(${reviews.length}件)`}>
        {reviews.length === 0 ? (
          <p className="text-sm text-muted">
            まだ振り返りはありません。1日の終わりに、できたことを1行書くところから始めてみましょう。
          </p>
        ) : (
          <ul className="-mx-2 max-h-[32rem] overflow-y-auto">
            {reviews.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={item.reviewDate === current ? "date" : undefined}
                  onClick={() => moveTo(item.reviewDate)}
                  className={`w-full rounded-control px-2 py-2.5 text-left hover:bg-background ${
                    item.reviewDate === current ? "bg-secondary" : ""
                  }`}
                >
                  <span className="block text-sm font-semibold">
                    {formatDateLabel(item.reviewDate)}
                  </span>
                  <span className="block truncate text-sm text-muted">
                    {reviewPreview(toReviewDraft(item))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

interface ReviewEditorProps {
  date: DateKey;
  review: DailyReview | null;
  /** その日に達成した習慣・完了したタスク */
  records: string[];
  onDirtyChange: (dirty: boolean) => void;
  onSave: (draft: ReviewDraft) => Promise<void>;
  onRemove: () => Promise<void>;
}

function ReviewEditor({
  date,
  review,
  records,
  onDirtyChange,
  onSave,
  onRemove,
}: ReviewEditorProps) {
  const id = useId();
  const saved = toReviewDraft(review);
  const [draft, setDraft] = useState<ReviewDraft>(saved);
  const [errors, setErrors] = useState<Partial<Record<ReviewFieldKey, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function change(next: ReviewDraft) {
    setDraft(next);
    setMessage(null);
    setSaveError(null);
    onDirtyChange(!isSameReview(next, saved));
  }

  async function save() {
    const result = validateReviewDraft(draft);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setIsSaving(true);
    try {
      await onSave(result.value);
      setMessage("保存しました。");
    } catch (cause) {
      setSaveError(toErrorMessage(cause));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      className="space-y-4"
    >
      <div className="rounded-control bg-background px-3 py-2.5 text-sm">
        <p className="font-medium">この日の記録</p>
        {records.length === 0 ? (
          <p className="text-muted">記録した習慣・完了したタスクはありません。</p>
        ) : (
          <>
            <p className="text-muted">{records.join("、")}</p>
            <button
              type="button"
              onClick={() =>
                change({
                  ...draft,
                  accomplishments: appendRecords(draft.accomplishments, records),
                })
              }
              className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary-strong"
            >
              <ListPlus aria-hidden className="size-4" />
              「今日できたこと」に入れる
            </button>
          </>
        )}
      </div>

      {REVIEW_FIELDS.map(({ key, label, placeholder }) => {
        const errorId = `${id}-${key}-error`;
        return (
          <div key={key}>
            <label htmlFor={`${id}-${key}`} className="mb-1.5 block text-sm font-medium">
              {label}
            </label>
            <textarea
              id={`${id}-${key}`}
              value={draft[key]}
              rows={key === "memo" ? 2 : 3}
              maxLength={REVIEW_FIELD_MAX_LENGTH + 100}
              placeholder={placeholder}
              aria-invalid={errors[key] ? true : undefined}
              aria-describedby={errors[key] ? errorId : undefined}
              onChange={(event) => change({ ...draft, [key]: event.target.value })}
              className={`w-full rounded-control border bg-card px-3 py-2 text-base ${
                errors[key] ? "border-danger" : "border-muted/40"
              }`}
            />
            {errors[key] && (
              <p id={errorId} className="mt-1.5 text-sm text-danger">
                {errors[key]}
              </p>
            )}
          </div>
        );
      })}

      {saveError && (
        <p role="alert" className="text-sm text-danger">
          {saveError}
        </p>
      )}
      <p role="status" className="text-sm text-primary-strong">
        {message}
      </p>

      <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-4">
        {review && (
          <Button
            variant="secondary"
            className="mr-auto text-danger"
            onClick={() => setConfirmDelete(true)}
          >
            削除
          </Button>
        )}
        <Button
          variant="secondary"
          disabled={isSameReview(draft, saved)}
          onClick={() => {
            change(saved);
            setErrors({});
          }}
        >
          元に戻す
        </Button>
        <Button type="submit" disabled={isSaving}>
          保存
        </Button>
      </div>

      <Dialog
        open={confirmDelete}
        title="振り返りを削除"
        onClose={() => setConfirmDelete(false)}
      >
        <div className="space-y-4">
          <p>{formatDateLabel(date)}の振り返りを削除しますか?</p>
          <p className="text-sm text-muted">削除すると元に戻せません。</p>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              キャンセル
            </Button>
            <Button
              className="bg-danger hover:bg-danger/90"
              onClick={() => {
                void onRemove()
                  .then(() => {
                    setConfirmDelete(false);
                    setDraft(toReviewDraft(null));
                    onDirtyChange(false);
                    setMessage("削除しました。");
                  })
                  .catch((cause: unknown) => {
                    setConfirmDelete(false);
                    setSaveError(toErrorMessage(cause));
                  });
              }}
            >
              削除する
            </Button>
          </div>
        </div>
      </Dialog>
    </form>
  );
}
