import { approvalDecisionInputSchema } from "@kunpeng/shared";

import type { KunpengPluginService } from "../services/plugin-service.js";

export function createApprovalsRoutes(service: KunpengPluginService) {
  return {
    list: () => service.listApprovals(),
    get: (runId: string) => service.getApprovalState(runId),
    decide: (runId: string, input: unknown) => {
      const parsed = approvalDecisionInputSchema.parse(input);
      return service.recordApproval(runId, parsed);
    },
  };
}

