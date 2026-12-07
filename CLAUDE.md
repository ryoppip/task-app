# CLAUDE.md

このファイルは、このリポジトリで作業する Claude Code への指示です。

## プロジェクト概要

- 名称: Habit Quest(習慣・目標・成長記録を一元管理する Web アプリ)
- 技術: Next.js(App Router)/ React / TypeScript(strict)/ Tailwind CSS v4 / Vitest。Supabase は STEP 9、Recharts は使う STEP で導入
- 中心となる体験: 習慣を記録するほど、目標ごとのガリガリ(またはぽってり)のかわいい動物キャラクターが、マッチョに成長していく様子を見せる
- 使い方の流れ: まず目標を決め、それを達成するための習慣を設定する。目標はいくつでも持て、名前・理由(任意)・期限(任意)を持つ
- 対象外: 筋トレ・ジム記録(種目・重量・回数など)。筋トレも、ほかと同じ1つの習慣として扱う
- 進め方: STEP 1〜10 の順に実装し(STEP 5 のキャラクター成長は STEP 2 に統合、STEP 6 の筋トレ・ジム記録は欠番。STEP 7 の目標は「目標と習慣」画面に前倒しで実装済みで、STEP 7 はタスクのみ。STEP 4 のチャレンジは、期限のある目標として実装したが、分かりにくいため画面からは一旦外している。STEP 8 の積み上げ・分析は、育てたキャラクターのコレクション画面に置き換えた)、各 STEP の完了ごとに報告してユーザーの確認を待つ

Next.js は学習データと仕様が異なる場合がある。詳細は @AGENTS.md を参照。

## コマンド

| 用途 | コマンド |
|---|---|
| セットアップ | `npm install` |
| 開発サーバー | `npm run dev` |
| ビルド | `npm run build` |
| 型チェック | `npm run typecheck` |
| Lint | `npm run lint` |
| テスト | `npm test`(`npx vitest` の直接実行は、パスが小文字の `c:` だと失敗する) |

## 構成

- `src/app/`: ルーティング。画面の中身は `src/components/` に置く
- `src/components/`: `layout` / `ui`(汎用部品)/ 機能別
- `src/hooks/`: UI とデータ層をつなぐ
- `src/lib/domain/`: 型と純粋な計算ロジック(単体テスト必須)
- `src/lib/repositories/`: データアクセス。UI は `types.ts` のインターフェースだけに依存し、実装の選択は `index.ts` に限定する
- `src/lib/query/`: 取得結果の共有と楽観的更新
- `supabase/migrations/`: テーブル・RLS・関数の SQL。変えるときは新しいファイルを足す(適用済みのファイルは書き換えない)

## 設計上の決まりごと

- `any` を使わない
- 日付は Asia/Tokyo 基準の `YYYY-MM-DD`。`src/lib/date/date-key.ts` の関数を使い、`Date` の日付計算を直接書かない
- 色は `src/app/globals.css`(キャラクターの配色は `src/app/characters.css`)のトークンだけを使う(Tailwind の既定パレットは無効)。文字とボタンの緑は `primary-strong`、図形は `primary`
- 習慣は必ず取り組み中の目標に1つ属する(`goalId` 必須)。目標を終える・削除すると、その目標の習慣もアーカイブされる(記録と XP は残す)。削除は `deletedAt` を付けて画面から隠すだけで、目標・習慣とも物理削除しない
- チャレンジ(期限のある目標の経過日数・達成率・一時停止)は画面から一旦外している。計算は `src/lib/domain/challenge.ts`、一時停止はリポジトリ(`goals.pause`・`resume`)に残してあり、戻すときに使う
- 習慣には時間帯(朝・昼・夜・いつでも、`timeOfDay`)と並び順(`sortOrder`)がある。目標カードの上へ・下へで並べ替え(`habits.reorder`)、ホームの今日の習慣は時間帯ごと→目標の順→並び順(`groupByTimeOfDay`)
- タスクは1回きりのやること(関連する目標は任意)。習慣の達成とは別物で、完了しても XP は付けない。並び順と期限の表示は `src/lib/domain/task.ts`
- コレクション(育てたキャラクターと動物の図鑑)は `src/lib/domain/collection.ts`。積み上げ(習慣ごとの枠に、その月のできた日に〇が付くスタンプカード。状態は「できた」「まだ」「やらない日(曜日指定の休み・作る前)」で、濃淡は付けない。数字のまとめや絞り込みは置かない)は `src/lib/domain/stack.ts`。グラフは置かず、シンプルに保つ。振り返り機能はなくした(Supabase の `daily_reviews` テーブルは残っているが使わない)
- 累計 XP は `xpTransactions` の合計を正とする。達成・取消は必ず `repositories.achievements` を通す
- データの保存先は `src/lib/repositories/index.ts` だけで選ぶ。`.env.local` に `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` があれば Supabase(メールとパスワードでログイン)、空なら localStorage。Supabase では全テーブルに RLS をかけ、達成・取消(`complete_habit`/`cancel_habit`)、目標を終える・削除(`end_goal`)は1つのトランザクションの関数で行う。ログイン前に localStorage へ記録したデータを Supabase へ取り込む機能は置かない(ほかのユーザーには不要なため)。達成記録と XP 履歴は関数からしか書き込めない。secret key はアプリに入れない。二段階認証(認証アプリの TOTP)は各自が設定で有効にでき、有効な人はコード確認後(aal2)でないとアプリにもデータにも入れない(RLS の restrictive ポリシーと関数の `is_mfa_satisfied`)。ログアウトはその端末だけ(`scope: "local"`)。パスワードを忘れたら、ログイン画面からメールで再設定する(リンクから戻ると、新しいパスワードを決めるまでアプリに入れない)。アカウント削除は関数 `delete_account`(パスワードを確かめて auth.users を消し、データは cascade で消える)
- e2e などで localStorage 版を確かめるときは、`NEXT_PUBLIC_SUPABASE_URL=` のように空にしてビルドする
- キャラクターは目標ごとに1体(`Goal` の `characterId`・`bodyType`・`growthPeriod`)。体型は、その目標の習慣(削除済みも含む)を1つ以上達成した日の累計で決まる(`getGoalGrowth`)。成長期間は30・60・90・180日で、目標の期間を選ぶとそろう(期限なし・日付指定なら目標ごとに選ぶ)。段階はスタート→がっちり→細マッチョ→マッチョ→ゴリマッチョで、期間ごとに最終形が決まり(30日: がっちり、60日: 細マッチョ、90日: マッチョ、180日: ゴリマッチョ)、期間を等分した日が節目。判定は `src/lib/domain/growth.ts`、体型の描画は `src/lib/character/figure.ts` にまとめる。レベルと XP は全体で1つ
- キャラクターは万人受けするかわいいオリジナルの動物(大きなもち型の頭、低い位置の顔、短い手足)で、既存作品のキャラクターに似せない。追加するときは `src/lib/character/characters.ts`、`characters.css`、`src/components/character/` の頭の部品と `PARTS` に足す。体の骨格は全キャラクター共通で、スタートの体型は `slim` と `chubby` の2種類
- `public/character/<キャラクターID>/<slim|chubby>/stage-1.png`〜`stage-5.png` を置くと、その段階は SVG より優先される(要再ビルド)
- ゲーム要素を増やしすぎず、「必ず習慣になる」と保証する文言は使わない

## Git 運用ルール

**コードを変更するたびに、コミットして GitHub にプッシュすること。** ユーザーへの都度確認は不要。

### 手順

1. 変更が動作することを確認する(テスト・Lint・ビルドがあれば実行する)
2. `git status` と `git diff` で、意図しない変更が含まれていないか確認する
3. 関係するファイルだけをステージしてコミットする
4. 現在のブランチを `git push` する(初回は `git push -u origin <ブランチ名>`)
5. プッシュの結果をユーザーに報告する

「変更するたび」とは、1 つの依頼や機能など、意味のあるまとまりごとを指す。1 ファイルの編集ごとではない。複数の独立した変更は、コミットを分ける。

### ブランチ

- 特に指示がなければ `main` に直接コミットしてプッシュしてよい
- ユーザーがブランチや PR を指定した場合はそれに従う

### コミットメッセージ

- 日本語で、何をなぜ変えたかを簡潔に書く
- 先頭に種別を付ける: `feat:` 機能追加 / `fix:` 不具合修正 / `refactor:` 整理 / `docs:` 文書 / `test:` テスト / `chore:` その他
- 例: `feat: タスクの期限設定を追加`

### 禁止事項

- `.env`、API キー、パスワードなどの秘密情報をコミットしない
- `node_modules/` などの依存パッケージやビルド生成物をコミットしない(`.gitignore` に追加する)
- ユーザーの明示的な指示なしに、強制プッシュ(`--force`)、`git reset --hard`、プッシュ済み履歴の書き換えをしない
- `--no-verify` でフックを回避しない

### うまくいかないとき

- テストやビルドが失敗したら、直してからプッシュする。直せない場合はプッシュせずユーザーに報告する
- リモートが先行していてプッシュが拒否されたら、`git pull --rebase` で取り込んでから再度プッシュする。競合の解決に判断が必要な場合はユーザーに確認する
- リポジトリやリモート(`origin`)が未設定、または認証エラーの場合は、勝手にリポジトリを作成せずユーザーに報告する
