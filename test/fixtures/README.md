# テスト用 GPX ファイル

`/admin` や API の動作確認に使うサンプル GPX です。  
**架空の座標**であり、実際の走行ログではありません。

| ファイル | 用途 |
|----------|------|
| `sample.gpx` | 最小（3 点・三角形）。curl / API の smoke test 向け |
| `tokyo-station-loop.gpx` | 東京駅〜皇居外周のループ（13 点）。地図表示の基本確認 |
| `odaiba-toyosu.gpx` | お台場〜豊洲（11 点）。**別エリア**の 2 本目ルート用 |
| `multi-trk.gpx` | `<trk>` が 2 本。連結して 1 ルートになることの確認用 |

## アップロード例（ローカル API）

```bash
curl -X POST http://127.0.0.1:8788/api/routes \
  -H "Authorization: Bearer dev-admin-token-change-me" \
  -F "gpx=@test/fixtures/tokyo-station-loop.gpx" \
  -F "title=東京駅ループ（テスト）" \
  -F "date=2026-07-03"
```

## 登録時のメタデータ例

| ファイル | タイトル例 | 日付例 |
|----------|-----------|--------|
| `tokyo-station-loop.gpx` | 東京駅ループ（テスト） | 2026-07-03 |
| `odaiba-toyosu.gpx` | お台場〜豊洲（テスト） | 2026-07-03 |
| `multi-trk.gpx` | 複数 trk 連結テスト | 2026-07-03 |
