import type { KunpengPluginService } from "../services/plugin-service.js";

export function createReplayRoutes(service: KunpengPluginService) {
  return {
    get: (runId: string) => service.getReplay(runId),
  };
}

