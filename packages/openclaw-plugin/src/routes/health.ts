import type { KunpengPluginService } from "../services/plugin-service.js";

export function createHealthRoute(service: KunpengPluginService) {
  return {
    get: () => service.getHealth(),
  };
}

