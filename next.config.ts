import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";

// public/character/<キャラクターID>/<体型>/stage-N.png を置くと、SVG より優先される(要再ビルド)
const imageRoot = join(process.cwd(), "public", "character");
const characterImages = existsSync(imageRoot)
  ? readdirSync(imageRoot, { recursive: true, encoding: "utf8" })
      .map((path) => path.replaceAll("\\", "/"))
      .filter((path) => /^[a-z]+\/[a-z]+\/stage-[1-5]\.png$/.test(path))
  : [];

/** 公開時のセキュリティ用ヘッダー(すべてのページ) */
const securityHeaders = [
  // ほかのサイトの枠(iframe)の中に表示させない(クリックジャッキング対策)
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  // ファイルの種類をブラウザに推測させない
  { key: "X-Content-Type-Options", value: "nosniff" },
  // ほかのサイトへ移るとき、URL のパスを渡さない
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // 使わない端末の機能を止める
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  env: {
    CHARACTER_IMAGES: characterImages.join(","),
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
