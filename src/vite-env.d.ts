/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** サイト名（ヘッダー・ブラウザタブ） */
  readonly VITE_SITE_NAME?: string;
  /** サイト名の上に表示する短い説明 */
  readonly VITE_SITE_TAGLINE?: string;
  /** 公開 URL（canonical 用。末尾スラッシュは省略可） */
  readonly VITE_SITE_URL?: string;
  readonly VITE_GITHUB_URL?: string;
  /** GitHub セクションの見出し（「おすすめ」と同じ位置に表示） */
  readonly VITE_GITHUB_HEADING?: string;
  /** 商品リンク（枠1〜4）。形式: 表示名|URL */
  readonly VITE_AMAZON_LINK_1?: string;
  readonly VITE_AMAZON_LINK_2?: string;
  readonly VITE_AMAZON_LINK_3?: string;
  readonly VITE_AMAZON_LINK_4?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
