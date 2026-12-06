"use client";

import type { Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { LoginScreen } from "@/components/auth/login-screen";
import { MfaChallengeScreen } from "@/components/auth/mfa-challenge-screen";
import { ResetPasswordScreen } from "@/components/auth/reset-password-screen";
import { useRouter } from "next/navigation";
import { needsMfaChallenge } from "@/lib/supabase/assurance";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { RepositoryProvider } from "./repository-provider";

interface AuthContextValue {
  /** ログイン中のメールアドレス。ログインを使わない(localStorage)なら null */
  email: string | null;
  userId: string | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  email: null,
  userId: null,
  signOut: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

/**
 * Supabase が設定されていれば、ログインしている間だけアプリを表示する。
 * 設定されていなければ、ログインなしで localStorage に保存する
 */
export function AuthGate({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured) {
    return <RepositoryProvider userId={null}>{children}</RepositoryProvider>;
  }
  return <SupabaseAuthGate>{children}</SupabaseAuthGate>;
}

function SupabaseAuthGate({ children }: { children: ReactNode }) {
  // undefined は確認中
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const router = useRouter();
  // パスワード再設定のメールのリンクから来たら、新しいパスワードを決めるまでアプリに入れない
  const [recovering, setRecovering] = useState(
    () => typeof window !== "undefined" && window.location.hash.includes("type=recovery"),
  );

  useEffect(() => {
    const supabase = getSupabase();
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      if (event === "SIGNED_OUT") setRecovering(false);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  if (session === undefined) {
    return (
      <p className="grid min-h-dvh place-items-center text-sm text-muted">
        読み込み中…
      </p>
    );
  }
  if (session === null) return <LoginScreen />;

  const user = session.user;
  // 二段階認証を有効にしている人は、コードを確かめるまでアプリに入れない
  if (needsMfaChallenge(session.access_token, user.factors)) {
    return <MfaChallengeScreen email={user.email ?? null} />;
  }
  if (recovering) {
    return (
      <ResetPasswordScreen
        email={user.email ?? null}
        onDone={() => {
          setRecovering(false);
          router.replace("/");
        }}
      />
    );
  }
  const value: AuthContextValue = {
    email: user.email ?? null,
    userId: user.id,
    signOut: async () => {
      await getSupabase().auth.signOut({ scope: "local" });
    },
  };
  return (
    <AuthContext value={value}>
      {/* ユーザーが変わったら、取得結果ごと作り直す */}
      <RepositoryProvider key={user.id} userId={user.id}>
        {children}
      </RepositoryProvider>
    </AuthContext>
  );
}
