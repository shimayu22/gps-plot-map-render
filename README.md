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

## セットアップ（ローカル開発）

```bash
npm install
cp .dev.vars.example .dev.vars
cp wrangler.toml.example wrangler.toml
npm run db:migrate:local
```

`wrangler.toml` は `.gitignore` 対象です。D1 / R2 作成後に `database_id` 等を自分用の `wrangler.toml` に設定してください。

## 開発

### フロント + API（推奨）

ターミナル 1:

```bash
npm run build
npx wrangler pages dev dist --local
```

ターミナル 2:

```bash
npm run dev
```

- フロント: http://localhost:5173/
- Vite のプロキシにより `/api/*` → `http://127.0.0.1:8788`

管理トークン（ローカル）: `.dev.vars` の `ADMIN_TOKEN`（デフォルト `dev-admin-token-change-me`）

### フロントのみ

```bash
npm run dev
```

API なしのため `/` はデータ取得エラーになります。

## 本番デプロイ

**初回セットアップ**（D1 / R2 / Pages / 環境変数）:

→ **[doc/本番初回セットアップ手順.md](./doc/本番初回セットアップ手順.md)**

概要:

1. `wrangler login`
2. D1・R2 作成 → `wrangler.toml` 更新 → `npm run db:migrate:remote`
3. Cloudflare Pages で GitHub 連携（Build: `npm run build`、Output: `dist`）
4. バインディング `DB`（D1）・`ROUTES_BUCKET`（R2）、Secret `ADMIN_TOKEN` を設定

CLI から手動デプロイ:

```bash
npm run pages:deploy
```

## 主要コマンド

| コマンド | 説明 |
|----------|------|
| `npm run dev` | Vite 開発サーバー |
| `npm run build` | 本番ビルド（`dist/`） |
| `npm run dev:cf` | ビルド後に Pages ローカル実行 |
| `npm run db:migrate:local` | ローカル D1 にマイグレーション適用 |
| `npm run db:migrate:remote` | 本番 D1 にマイグレーション適用 |
| `npm run pages:deploy` | ビルド後に Pages へデプロイ |

## ディレクトリ構成

```text
src/           React アプリ（地図・管理画面）
functions/     Cloudflare Pages Functions（API）
shared/        フロント/API 共有型
migrations/    D1 マイグレーション
public/        静的ファイル（SPA フォールバック等）
doc/           公開ドキュメント（本番セットアップ手順など）
```

## 環境変数

| 名前 | 用途 |
|------|------|
| `ADMIN_TOKEN` | `/admin` からの GPX 登録 API 認証 |

| 環境 | 設定場所 |
|------|----------|
| ローカル | `.dev.vars` |
| 本番 | Cloudflare Pages → Settings → Secrets |

## Fork について

MIT License。Fork 後は **自分の Cloudflare アカウント**で D1 / R2 / Pages を用意し、[本番初回セットアップ手順](./doc/本番初回セットアップ手順.md) に従ってデプロイしてください。本家のデータ・運用には依存しません。

## ライセンス

MIT License
