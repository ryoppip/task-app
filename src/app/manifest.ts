import type { MetadataRoute } from "next";

/** スマホの「ホーム画面に追加」で、アプリのように開くための設定 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Habit Quest",
    short_name: "Habit Quest",
    description: "目標を決めて習慣を記録するほど、キャラクターがたくましく育つ習慣アプリ。",
    lang: "ja",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#faf9f6",
    theme_color: "#faf9f6",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // 丸や角丸に切り抜かれても欠けないよう、キャラクターを小さめにしたもの
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
