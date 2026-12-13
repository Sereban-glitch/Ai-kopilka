import type { NextConfig } from "next";

// Два режима сборки:
//  — по умолчанию (песочница/сервер): standalone-сервер с API
//  — BUILD_MODE=static: полностью статический сайт в out/ (деплой на surge.sh)
const isStatic = process.env.BUILD_MODE === "static";

const nextConfig: NextConfig = {
  output: isStatic ? "export" : "standalone",
  distDir: isStatic ? ".next-static" : ".next",
  images: isStatic ? { unoptimized: true } : undefined,
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // Отключаем плавающий dev-индикатор — он перекрывал контент на превью
  devIndicators: false,
};

export default nextConfig;
