import { createServer as createNetServer } from "node:net";
import { parseArgs } from "node:util";

import { registerKunpengPlugin } from "@kunpeng/openclaw-plugin";

import { startDashboardServer } from "./app.js";
import { readCliArgs } from "./cli.js";
import type { DemoScenarioRunSummary } from "./demo-scenario.js";
import { buildShowcaseLinks, seedShowcaseRuns } from "./demo-scenario.js";
import { resolveDashboardDataDir } from "./paths.js";

function parseCli() {
  const { values } = parseArgs({
    args: readCliArgs(),
    allowPositionals: true,
    options: {
      dataDir: {
        type: "string",
      },
      port: {
        type: "string",
        default: "3100",
      },
      reseed: {
        type: "boolean",
        default: false,
      },
    },
  });

  return {
    dataDir: resolveDashboardDataDir(values.dataDir),
    port: Number(values.port),
    reseed: values.reseed,
  };
}

async function isPortFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const probe = createNetServer();

    probe.once("error", () => {
      resolve(false);
    });

    probe.listen(port, () => {
      probe.close(() => resolve(true));
    });
  });
}

async function resolveAvailablePort(preferredPort: number, maxOffset = 20): Promise<number> {
  for (let offset = 0; offset <= maxOffset; offset += 1) {
    const candidate = preferredPort + offset;
    if (await isPortFree(candidate)) {
      return candidate;
    }
  }

  throw new Error(`No available port found in range ${preferredPort}-${preferredPort + maxOffset}.`);
}

const cli = parseCli();
const plugin = registerKunpengPlugin({
  dataDir: cli.dataDir,
});
const existingRuns = plugin.routes.runs.list().runs;
let showcaseRuns: DemoScenarioRunSummary[] = existingRuns.map((run) => ({
  approvalStatus: run.approvalStatus ?? "not_required",
  mode: run.mode,
  publishTargetKey: run.publishTargetKey,
  runId: run.runId,
  status: run.status,
  summary: run.summary,
}));

if (existingRuns.length === 0 || cli.reseed) {
  const seeded = seedShowcaseRuns(plugin);
  showcaseRuns = seeded;

  console.log(`Seeded showcase runs: ${seeded.length}`);

  for (const item of seeded) {
    console.log(
      `- ${item.runId} | ${item.publishTargetKey} | ${item.status} | ${item.approvalStatus}`,
    );
  }
} else {
  console.log(`Using existing runs in ${cli.dataDir}: ${existingRuns.length}`);
  console.log("Pass --reseed to append a fresh showcase set.");
}

async function main(): Promise<void> {
  const port = await resolveAvailablePort(cli.port);

  if (port !== cli.port) {
    console.log(`Port ${cli.port} is busy, switched to ${port}.`);
  }

  const baseUrl = `http://localhost:${port}`;
  console.log(`Opening demo dashboard on ${baseUrl}`);

  for (const link of buildShowcaseLinks(showcaseRuns, baseUrl)) {
    console.log(`${link.label}: ${link.url}`);
    console.log(`  ${link.note}`);
  }

  startDashboardServer({
    dataDir: cli.dataDir,
    plugin,
    port,
  });
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Failed to start dashboard demo: ${message}`);
  process.exitCode = 1;
});
