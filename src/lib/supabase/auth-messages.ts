import type { AuthError } from "@supabase/supabase-js";

export const PASSWORD_MIN_LENGTH = 8;

/** Supabase Auth のエラーを、画面に出す日本語にする */
export function toAuthMessage(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "メールアドレスかパスワードが違います。";
    case "email_not_confirmed":
      return "確認メールのリンクを開いてから、ログインしてください。";
    case "user_already_exists":
    case "email_exists":
      return "このメールアドレスはすでに登録されています。ログインしてください。";
    case "weak_password":
      return `パスワードは${PASSWORD_MIN_LENGTH}文字以上で、推測されにくいものにしてください。`;
    case "email_address_invalid":
    case "validation_failed":
      return "メールアドレスの形式が正しくありません。";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "操作が多すぎます。しばらく時間をおいてから、もう一度お試しください。";
    case "email_address_not_authorized":
      return "このメールアドレスには、今は確認メールを送れません。別のメールアドレスをお試しください。";
    case "otp_expired":
      return "確認リンクの期限が切れているか、すでに使われています。ログインして、確認メールを送り直してください。";
    case "signup_disabled":
      return "現在、新規登録を受け付けていません。";
    case "mfa_verification_failed":
      return "コードが違うか、期限が切れています。認証アプリに表示されている新しいコードを入力してください。";
    case "mfa_challenge_expired":
      return "時間がたちすぎました。もう一度コードを入力してください。";
    case "same_password":
      return "今と同じパスワードです。別のパスワードにしてください。";
    case "insufficient_aal":
    case "reauthentication_needed":
      return "安全のため、もう一度ログインしてからお試しください。";
    case "mfa_factor_name_conflict":
    case "too_many_enrolled_mfa_factors":
      return "二段階認証の設定が重なっています。ページを開き直して、もう一度お試しください。";
    default:
      return "うまくいきませんでした。通信状態を確認して、もう一度お試しください。";
  }
}

/** 6桁の数字だけを取り出す(スペースやハイフンを入れて貼り付けても通す) */
export function normalizeOtp(value: string): string {
  return value.replace(/[^0-9]/g, "").slice(0, 6);
}

/**
 * 確認メールのリンクから戻ってきたときの、URL のエラー(#error_code=otp_expired など)。
 * エラーがなければ null
 */
export function readRedirectError(hash: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const code = params.get("error_code");
  if (!code && !params.get("error")) return null;
  if (code === "otp_expired") {
    return "確認リンクの期限が切れているか、すでに使われています。ログインして、確認メールを送り直してください。";
  }
  return "確認リンクを開けませんでした。もう一度ログインするか、確認メールを送り直してください。";
}
