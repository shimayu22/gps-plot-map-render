# gps-plot-map-render

GPX 形式の GPS ログを読み込み、地図上にルートを表示する Web サイトです。

## 技術スタック

- フロント: Vite + React + TypeScript + Leaflet
- API: Cloudflare Pages Functions
- データ: Cloudflare D1（メタデータ）+ R2（GeoJSON）
- ホスティング: Cloudflare Pages

## 前提

- Node.js 20 以上
- npm

## セットアップ

```bash
npm install
cp .dev.vars.example .dev.vars
npm run db:migrate:local
```

## 開発

### フロントのみ（API なし）

```bash
npm run dev
```

`http://localhost:5173` で React アプリが起動します。API は別途必要です。

### フロント + API（Cloudflare ローカル）

ターミナル 1:

```bash
npm run build
npx wrangler pages dev dist --local
```

ターミナル 2:

```bash
npm run dev
```

Vite のプロキシ設定により、`/api/*` は `http://127.0.0.1:8788` に転送されます。

## 主要コマンド

| コマンド | 説明 |
|----------|------|
| `npm run dev` | Vite 開発サーバー |
| `npm run build` | 本番ビルド（`dist/`） |
| `npm run dev:cf` | ビルド後に Pages ローカル実行 |
| `npm run db:migrate:local` | ローカル D1 にマイグレーション適用 |

## ディレクトリ構成

```text
src/           React アプリ（地図・管理画面）
functions/     Cloudflare Pages Functions（API）
shared/        フロント/API 共有型
migrations/    D1 マイグレーション
public/        静的ファイル（SPA フォールバック等）
```

## 環境変数

| 名前 | 用途 |
|------|------|
| `ADMIN_TOKEN` | `/admin` からの GPX 登録 API 認証 |

ローカル: `.dev.vars`  
本番: Cloudflare Pages の環境変数 / Secrets

## ライセンス

MIT License
