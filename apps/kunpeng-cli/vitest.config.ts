import { resolve } from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: [
      { find: "@kunpeng/core", replacement: resolve(__dirname, "../../packages/core/src/index.ts") },
      { find: "@kunpeng/core/sqlite", replacement: resolve(__dirname, "../../packages/core/src/sqlite.ts") },
      { find: "@kunpeng/core/optimization", replacement: resolve(__dirname, "../../packages/core/src/optimization/index.ts") },
      { find: "@kunpeng/shared", replacement: resolve(__dirname, "../../packages/shared/src/index.ts") },
    ],
  },
});
