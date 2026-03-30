import { defineConfig } from "tsup";

export default defineConfig({
  clean: true,
  dts: true,
  entry: {
    index: "src/index.ts",
    server: "src/server.ts",
    cli: "src/cli.ts",
    demo: "src/demo.ts",
    "mcp-server": "src/mcp-server.ts",
    "llm-client": "src/llm-client.ts",
  },
  format: ["esm"],
});
