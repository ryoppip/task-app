# Habit Quest

目標を決めて、そのための習慣を毎日記録する Web アプリです。習慣を記録するほど、目標ごとのかわいい動物キャラクターが、ガリガリ(またはぽってり)からマッチョへ育っていきます。

## できること

- **目標と習慣**: 目標(名前・理由・期間)を決め、そのための習慣(毎日・曜日指定・週◯回)を登録して、毎日チェックする
- **キャラクター**: 目標ごとに8種類の動物から1体を選ぶ。その目標の習慣を達成した日数で育ち、目標の期間(30・60・90・180日)で最終形が決まる
- **積み上げ**: 習慣ごとの枠に、できた日の〇が溜まっていく月のカレンダー
- **コレクション**: 育てたキャラクターと、動物の図鑑
- **タスク**: 目標のための1回きりのやること(期限・優先度つき)
- **レベルと XP**: 習慣の達成1回で 10 XP、1,000 XP ごとに1レベル
- **アカウント**: メールとパスワードで登録(メール確認つき)、二段階認証(認証アプリ)、アカウント削除

## 技術

Next.js 16(App Router)/ React 19 / TypeScript(strict)/ Tailwind CSS v4 / Supabase(Postgres・Auth)/ Vitest

## はじめかた

必要なもの: Node.js 22.12 以上(テストの Vitest の条件。開発は 24 で確認)

```bash
npm install
cp .env.example .env.local   # 値を入れる(下の「Supabase の準備」)
npm run dev                  # http://localhost:3000
```

`.env.local` の値が空のままなら、ログインなしでブラウザ(localStorage)に保存して動きます。画面を試すだけならこれで十分です。

### コマンド

| 用途 | コマンド |
|---|---|
| 開発サーバー | `npm run dev` |
| 本番ビルド | `npm run build` → `npm run start` |
| 型チェック | `npm run typecheck` |
| Lint | `npm run lint` |
| 単体テスト | `npm test` |

## Supabase の準備

1. [Supabase](https://supabase.com/) でプロジェクトを作る
2. **Project Settings → API** の URL と publishable key(`sb_publishable_...`)を `.env.local` に入れる

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxx
   ```

   secret key(`sb_secret_...`)は使いません。アプリにもリポジトリにも入れないでください。

3. **SQL Editor** で、[`supabase/migrations/`](supabase/migrations/) の SQL を**ファイル名の順に**実行する

   | ファイル | 内容 |
   |---|---|
   | `20261202000000_init.sql` | テーブル・RLS・達成/取消などの関数 |
   | `20261203000000_drop_import_local_data.sql` | 使わなくなった関数の削除 |
   | `20261203010000_require_mfa.sql` | 二段階認証を有効にした人はコード確認後でないと読み書きできないようにする |
   | `20261203020000_delete_account.sql` | アカウント削除 |
   | `20261207000000_habit_order.sql` | 習慣の時間帯と並び順 |

4. **Authentication** の設定
   - **Sign In / Providers**: Email を有効にし、**Confirm email** をオン
   - **URL Configuration**: Site URL に公開先の URL、Redirect URLs に `http://localhost:3000/**` と公開先の `https://<公開先>/**`
   - **Emails → Confirm signup**(任意): 確認メールを日本語にする
   - **Emails → SMTP Settings**: ほかの人に使ってもらうなら必須。Supabase 標準のメール送信は、プロジェクトのメンバーにしか届かず、送れる数もごくわずかなため、Resend などのメール送信サービスを設定する
   - パスワードの最低文字数は 8 文字にそろえる(アプリの画面も 8 文字以上を求める)

### データの守り方

- すべてのテーブルに RLS をかけ、自分の行だけを読み書きできる
- 達成の記録と XP 履歴は、関数 `complete_habit` / `cancel_habit` からしか書き込めない(XP を直接書き換えられない)
- 目標を終える・削除する(`end_goal`)、アカウント削除(`delete_account`)も関数で1回の処理として行う
- 二段階認証を有効にした人は、コードを確認したログイン(aal2)でないと、データにも関数にも届かない

## Vercel で公開する

1. [Vercel](https://vercel.com/) で **Add New → Project** を開き、この GitHub リポジトリを選ぶ(設定は自動で Next.js になる)
2. **Environment Variables** に `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` を入れて **Deploy**
3. 公開された URL(`https://<プロジェクト名>.vercel.app` など)を、Supabase の **Authentication → URL Configuration** の Site URL と Redirect URLs に追加する(確認メールのリンクの戻り先になる)
4. 以後は `main` にプッシュするたびに自動で公開される

環境変数を変えたときは、Vercel で再デプロイすると反映されます(`NEXT_PUBLIC_` の値はビルド時に埋め込まれるため)。

## フォルダ構成

```
src/
  app/            画面(ルーティング)。中身は components に置く
  components/     画面の部品(layout / ui / 機能別)
  hooks/          画面とデータをつなぐ
  lib/
    domain/       型と計算(成長段階・XP・頻度・タスクの並びなど。単体テストあり)
    character/    キャラクターの種類と体型の描画
    date/         Asia/Tokyo 基準の日付
    repositories/ データの保存先(Supabase / localStorage)。選ぶのは index.ts だけ
    query/        取得結果の共有と楽観的更新
    supabase/     Supabase のクライアントとログイン関連
supabase/migrations/  テーブル・RLS・関数の SQL
```

開発のルールは [`CLAUDE.md`](CLAUDE.md) にまとめています。

## ホーム画面のアイコン

スマホの「ホーム画面に追加」で使うアイコンは `src/app/apple-icon.png`(iPhone)と `public/icons/`(Android)、アプリとして開く設定は `src/app/manifest.ts` です。ブラウザのタブの小さなアイコンは `src/app/icon.svg` です。

## キャラクターの画像を差し替える

`public/character/<キャラクターID>/<slim|chubby>/stage-1.png` 〜 `stage-5.png` を置くと、その段階は SVG の代わりに画像で表示されます(再ビルドが必要)。キャラクター ID は `src/lib/character/characters.ts` にあります。
