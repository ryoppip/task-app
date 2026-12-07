"use client";

import { useAuth } from "@/components/providers/auth-gate";
import { Card } from "@/components/ui/card";

/** ログインなし(ブラウザだけに保存)で使っているときの案内 */
export function LocalModeNote() {
  const { email } = useAuth();
  if (email !== null) return null;
  return (
    <Card>
      <p className="text-sm text-muted">
        ログインせずに使っているため、設定できる項目はありません。記録はこのブラウザにだけ保存されます。
      </p>
    </Card>
  );
}
