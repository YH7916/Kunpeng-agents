import { createApprovalsRoutes } from "../routes/approvals.js";
import { createHealthRoute } from "../routes/health.js";
import { createReplayRoutes } from "../routes/replay.js";
import { createRunsRoutes } from "../routes/runs.js";
import { KunpengPluginService, type KunpengPluginServiceOptions } from "../services/plugin-service.js";
import { createStartKunpengRunTool } from "../tools/start-kunpeng-run.js";

export function registerKunpengPlugin(options: KunpengPluginServiceOptions) {
  const service = new KunpengPluginService(options);

  return {
    name: "kunpeng",
    version: "0.1.0",
    service,
    routes: {
      health: createHealthRoute(service),
      approvals: createApprovalsRoutes(service),
      runs: createRunsRoutes(service),
      replay: createReplayRoutes(service),
    },
    tools: {
      startKunpengRun: createStartKunpengRunTool(service),
    },
  };
}
