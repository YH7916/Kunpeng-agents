import { startKunpengRunInputSchema } from "@kunpeng/shared";

import type { KunpengPluginService } from "../services/plugin-service.js";

export function createRunsRoutes(service: KunpengPluginService) {
  return {
    list: () => service.listRuns(),
    get: (runId: string) => {
      const run = service.getRun(runId);

      if (!run) {
        throw new Error(`Run not found: ${runId}`);
      }

      return run;
    },
    start: (input: unknown) => {
      const parsed = startKunpengRunInputSchema.parse(input);
      return service.startRun(parsed);
    },
    rerun: (runId: string) => service.rerun(runId),
    approvals: () => service.listApprovals(),
    approval: (runId: string) => service.getApprovalState(runId),
  };
}
