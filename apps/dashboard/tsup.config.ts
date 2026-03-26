import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/server.ts", "src/seed.ts", "src/demo.ts"],
  format: ["esm"],
  clean: true,
  noExternal: [
    "@kunpeng/openclaw-plugin",
    "@kunpeng/core",
    "@kunpeng/core/sqlite",
    "@kunpeng/shared",
  ],
});
