"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

interface DialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** 画面の中央(スマホでは下から)に出るダイアログ。Esc と背景クリックで閉じる */
export function Dialog({ open, title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  // open を false にして閉じたときも close イベントが遅れて届く。
  // そのとき onClose を呼ぶと、直後に開いた別のダイアログまで閉じてしまうため、開いている間だけ呼ぶ
  const openRef = useRef(open);

  useEffect(() => {
    openRef.current = open;
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={() => {
        if (openRef.current) onClose();
      }}
      onClick={(event) => {
        // 背景部分のクリックは dialog 自身がターゲットになる
        if (event.target === event.currentTarget) onClose();
      }}
      className="mx-0 mt-auto mb-0 max-h-[92dvh] w-full max-w-none rounded-t-card bg-card text-foreground backdrop:bg-foreground/40 sm:m-auto sm:max-w-lg sm:rounded-card"
    >
      {open && (
        <div className="px-5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-6">
          <div className="mb-2 flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold">{title}</h2>
            <button
              type="button"
              aria-label="閉じる"
              onClick={onClose}
              className="grid size-11 place-items-center rounded-control text-muted"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
