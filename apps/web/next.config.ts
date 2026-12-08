import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// Окрема папка для dev, щоб `pnpm build` не ламав запущений dev-сервер
export default (phase: string): NextConfig => ({
  poweredByHeader: false,
  serverExternalPackages: ["@napi-rs/canvas"],
  outputFileTracingIncludes: { "/og": ["./assets/*.ttf"] },
  // Без цього браузер перепитує кожне фото, і воно вискакує під час гортання. Музика вечірки важка, хай теж лежить у кеші
  headers: async () => ["/cars/:path*", "/party/:path*"].map((source) => ({ source, headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] })),
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
});
