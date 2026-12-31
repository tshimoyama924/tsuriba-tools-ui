# 釣り場ツール UI

このプロジェクトは、Vite + React + TypeScript を使用した釣り場ツールのUIです。Cloudflare Pages にデプロイ可能で、潮汐情報と天気予報を表示します。

## 機能

- 港選択: `/api/v1/stations` から取得した港リストから選択
- 日付選択: 日本時間の今日が初期値。「今日」「明日」または日付欄で指定
- 検索: `/api/v1/fishing-forecast` を使用してデータを取得
- 表示:
  - 潮汐データ表 (時刻 / 潮位(cm)、高潮・低潮強調)
  - 潮汐グラフ (Recharts 使用)
  - 天気・釣り予報情報 (天気、風向・風速、降水確率、気温)

## API

- 本番のベースURL: 保護付きCloudflare Worker（`VITE_API_BASE` に既存のWorker URLを設定）。Azureのカスタムドメインへブラウザから直接接続しない。
- 使用エンドポイント:
  - `GET /api/v1/stations`
  - `GET /api/v1/fishing-forecast?station_code=...&date=...`

## ローカル開発

1. 依存関係をインストール:
   ```bash
   npm ci
   ```

2. 開発サーバーを起動:
   ```bash
   npm run dev
   ```

   地点1だけを選ぶと通常検索、地点2も選ぶと同じ日本時間の日付で2地点を比較できます。比較は既存APIに地点ごとに問い合わせ、一方で失敗しても取得できた地点を表示します。

   Vite proxy が `/api` を `https://api.tsuriba-guide.com` に転送します。

## Cloudflare Pages デプロイ

構築時の設定は GitHub 連携、React (Vite)、ビルド `npm run build`、出力 `dist/`、本番ブランチ `main`。
本番設定が変わっていないことを反映時に確認する。PRは作業ブランチから作り、オーナーの承認前に `main` にマージしない。

- 反映前: 前回の正常なデプロイを Cloudflare Pages の Deployments で特定する。
- 反映後: [WordPressの埋め込み](https://tsuriba-guide.com/tools/tide-dashboard/)で港の選択、日付、満干潮とグラフ、天気、当日データがない場合の表示を確認する。
- 不具合時: Pages の Deployments から既知の正常な本番デプロイに [切り戻す](https://developers.cloudflare.com/pages/configuration/rollbacks/)。原因となったコミットも確認し、別PRで修正する。Azure APIやBlobデータの切り戻しとは別作業。

### 環境変数

Cloudflare Pages のダッシュボードで `VITE_API_BASE` を設定:
- 値: 既存のCloudflare Worker URL（公開情報のみ。関数キーは設定しない）

コードの既定fallbackは `https://api.tsuriba-guide.com` だが、現行Azureはキー認証のため本番では使わない。既存PagesのWorker URL設定を維持・確認してから公開する。

## 技術スタック

- React 19
- TypeScript
- Vite
- Recharts (グラフ表示)
- Fetch API

## テスト

Node.js 24 を使い、`npm run build`、`npm run lint`、`node --test tests/*.test.mjs` を実行する。
日付の日本時間境界、満干潮の正確な高さ・分単位の時刻、届いたイベントの件数、天気予報の欠損値と降水確率0%をテストする。

## 既知の課題と次の改修

- 潮位は観測値ではなく予測値。年次データの投入はAzure側の運用で、フロントのデプロイでは追加されない。
- WordPressの埋め込みを実機で確認し、次に記事から参照観測地点を選択済みで開く導線を検討する。

## 第1段階・非公開候補
新しい釣り場選択は stations?include_spots=1 と spot_id/date の明示モードを利用。旧観測地点と区別し、旧gatewayへの一覧フォールバックを維持する。表示は参照点・基準面・JST・出典・気象地域・現地精度未検証・潮流/安全非保証。公開ビルドは既存のWorkerを VITE_API_BASE に設定し、関数キーはブラウザへ渡さない。実行・公開は別承認。

## 地域風予報（非公開候補）
当日・翌日の検索条件に「3時間ごとの風予報」を追加（初期OFF、選択可）。`include_wind=1` を明示した検索のみ。気象庁公式区域の代表風向・最大風速階級を表で表示、発表/対象時間・区域・出典・転載を明示。期限超過・取得失敗・対象外は非表示または理由、旧UI/旧Worker/API互換を維持。旧Workerの400のみ旧クエリで1回fallback。候補の公開は本人の別承認、復旧先1584409のPages本番配備36007d6f。
