import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// Окрема папка для dev, щоб `pnpm build` не ламав запущений dev-сервер
export default (phase: string): NextConfig => ({
  poweredByHeader: false,
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
});
