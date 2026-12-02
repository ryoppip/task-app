"use client";

import { Check, Pencil, Target, Trash2 } from "lucide-react";
import type { DateKey } from "@/lib/date/date-key";
import { priorityLabel, taskDueLabel, type DueTone } from "@/lib/domain/task";
import type { Task, TaskPriority } from "@/lib/domain/types";

interface TaskItemProps {
  task: Task;
  today: DateKey;
  /** 関連する目標の名前(なければ null) */
  goalName: string | null;
  disabled: boolean;
  onToggle: (task: Task) => void;
  onEdit?: (task: Task) => void;
  onDelete?: (task: Task) => void;
}

const DUE_CLASS: Record<DueTone, string> = {
  overdue: "font-semibold text-danger",
  today: "font-semibold text-primary-strong",
  soon: "text-foreground",
  later: "text-muted",
};

const PRIORITY_CLASS: Record<TaskPriority, string> = {
  high: "border-danger text-danger",
  medium: "border-line text-foreground",
  low: "border-line text-muted",
};

const ICON_BUTTON =
  "grid size-11 shrink-0 place-items-center rounded-control text-muted hover:bg-background hover:text-foreground";

export function TaskItem({
  task,
  today,
  goalName,
  disabled,
  onToggle,
  onEdit,
  onDelete,
}: TaskItemProps) {
  const done = task.completedAt !== null;
  const due = taskDueLabel(task, today);

  return (
    <li className="flex items-start gap-3 py-3">
      <button
        type="button"
        aria-pressed={done}
        aria-label={`${task.name}を${done ? "未完了に戻す" : "完了にする"}`}
        disabled={disabled}
        onClick={() => onToggle(task)}
        className="grid size-11 shrink-0 place-items-center disabled:cursor-wait"
      >
        <span
          className={`grid size-6 place-items-center rounded-md border-2 transition-colors ${
            done ? "border-primary bg-primary text-card" : "border-muted/50 bg-card"
          }`}
        >
          {done && <Check aria-hidden className="size-4" strokeWidth={3} />}
        </span>
      </button>
      <div className="min-w-0 flex-1 py-2">
        <p
          className={`break-words font-medium ${done ? "text-muted line-through decoration-muted/60" : ""}`}
        >
          {task.name}
        </p>
        {task.description && (
          <p className="mt-0.5 text-sm break-words whitespace-pre-line text-muted">
            {task.description}
          </p>
        )}
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span
            className={`rounded-full border px-2 py-0.5 ${PRIORITY_CLASS[task.priority]}`}
          >
            優先度 {priorityLabel(task.priority)}
          </span>
          {due && <span className={DUE_CLASS[due.tone]}>{due.label}</span>}
          {goalName && (
            <span className="inline-flex items-center gap-1 text-muted">
              <Target aria-hidden className="size-3.5" />
              {goalName}
            </span>
          )}
        </p>
      </div>
      {onEdit && (
        <button
          type="button"
          aria-label={`${task.name}を編集`}
          onClick={() => onEdit(task)}
          className={ICON_BUTTON}
        >
          <Pencil aria-hidden className="size-4" />
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          aria-label={`${task.name}を削除`}
          onClick={() => onDelete(task)}
          className={`${ICON_BUTTON} -ml-2`}
        >
          <Trash2 aria-hidden className="size-4" />
        </button>
      )}
    </li>
  );
}
