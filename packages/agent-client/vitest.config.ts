import { resolve } from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: [
      { find: "@kunpeng/core", replacement: resolve(__dirname, "../core/src/index.ts") },
      { find: "@kunpeng/shared", replacement: resolve(__dirname, "../shared/src/index.ts") },
    ],
  },
});
