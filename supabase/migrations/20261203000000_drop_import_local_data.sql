-- ブラウザ(localStorage)のデータを取り込む機能はアプリからなくしたため、関数も削除する
drop function if exists public.import_local_data(jsonb);
