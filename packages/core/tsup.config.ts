import { defineConfig } from "tsup";

export default defineConfig({
  clean: true,
  dts: true,
  entry: {
    index: "src/index.ts",
    sqlite: "src/sqlite.ts",
    "optimization/index": "src/optimization/index.ts",
  },
  format: ["esm"],
});
