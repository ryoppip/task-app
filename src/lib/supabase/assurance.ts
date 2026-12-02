/** アクセストークン(JWT)の中身から、認証の強さ(aal1 / aal2)を読む */
export function readAal(accessToken: string): string | null {
  const payload = accessToken.split(".")[1];
  if (!payload) return null;
  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const claims: unknown = JSON.parse(json);
    return typeof claims === "object" && claims !== null && "aal" in claims
      ? String(claims.aal)
      : null;
  } catch {
    return null;
  }
}

/**
 * 二段階認証のコード入力がまだ必要か。
 * 確認済みの認証アプリがあるのに、ログインがパスワードだけ(aal1)なら必要
 */
export function needsMfaChallenge(
  accessToken: string,
  factors: { status: string }[] | undefined,
): boolean {
  const hasVerified = (factors ?? []).some((factor) => factor.status === "verified");
  return hasVerified && readAal(accessToken) !== "aal2";
}
