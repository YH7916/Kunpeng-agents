import { parseArgs } from "node:util";

import { registerKunpengPlugin } from "@kunpeng/openclaw-plugin";

import { readCliArgs } from "./cli.js";
import { resolveDashboardDataDir } from "./paths.js";

const { values } = parseArgs({
  args: readCliArgs(),
  allowPositionals: true,
  options: {
    dataDir: {
      type: "string",
    },
    idea: {
      type: "string",
      default: "为 Kunpeng 准备一条 demo 首发稿，突出 artifact-first、Lead Wing 和 replay。",
    },
  },
});

const plugin = registerKunpengPlugin({
  dataDir: resolveDashboardDataDir(values.dataDir),
});

const started = plugin.tools.startKunpengRun.execute({
  idea: values.idea,
});

console.log(`Seeded run: ${started.runId}`);
console.log(`Status: ${started.status}`);
console.log(`Mode: ${started.mode}`);
