import { startKunpengRunInputSchema } from "@kunpeng/shared";

import type { KunpengPluginService } from "../services/plugin-service.js";

export function createStartKunpengRunTool(service: KunpengPluginService) {
  return {
    name: "start-kunpeng-run",
    description: "Start a Kunpeng run from a user idea and persist the replay state.",
    execute(input: unknown) {
      const parsed = startKunpengRunInputSchema.parse(input);
      return service.startRun(parsed);
    },
  };
}

