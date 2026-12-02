"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/providers/auth-gate";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/** ログイン中のアカウントとログアウト。ログインを使わないときは出さない */
export function AccountSection() {
  const { email, signOut } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (email === null) return null;

  return (
    <Card title="アカウント">
      <p className="text-sm">
        <span className="text-muted">ログイン中:</span> <b className="break-all">{email}</b>
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      <Button
        variant="secondary"
        className="mt-4"
        disabled={isSigningOut}
        onClick={() => {
          setIsSigningOut(true);
          setError(null);
          void signOut()
            .catch(() => setError("ログアウトできませんでした。もう一度お試しください。"))
            .finally(() => setIsSigningOut(false));
        }}
      >
        <LogOut aria-hidden className="size-4" />
        ログアウト
      </Button>
    </Card>
  );
}
