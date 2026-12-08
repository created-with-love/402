import { defineConfig } from 'vitest/config';

// Тести проганяють усі авто каталогу, а на раннері CI це в кілька разів довше, ніж локально
export default defineConfig({ test: { testTimeout: 60_000 } });
