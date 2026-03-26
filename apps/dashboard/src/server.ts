import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";

import { startDashboardServer } from "./app.js";
import { readCliArgs } from "./cli.js";
import { resolveDashboardDataDir } from "./paths.js";

function parseCli() {
  const { values } = parseArgs({
    args: readCliArgs(),
    allowPositionals: true,
    options: {
      port: {
        type: "string",
        default: "3100",
      },
      dataDir: {
        type: "string",
      },
    },
  });

  return {
    port: Number(values.port),
    dataDir: resolveDashboardDataDir(values.dataDir),
  };
}

function isMainModule(): boolean {
  const entry = process.argv[1];

  if (!entry) {
    return false;
  }

  return resolve(entry) === fileURLToPath(import.meta.url);
}

if (isMainModule()) {
  const cli = parseCli();
  startDashboardServer(cli);
}
