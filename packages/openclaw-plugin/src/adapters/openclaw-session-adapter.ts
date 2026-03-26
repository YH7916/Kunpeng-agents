import type { StartKunpengRunInput } from "@kunpeng/shared";

import type { KunpengPluginService } from "../services/plugin-service.js";

export interface OpenClawSessionContext {
  workspaceRoot: string;
  sessionId?: string | undefined;
  userId?: string | undefined;
}

export class OpenClawSessionAdapter {
  public constructor(
    private readonly service: KunpengPluginService,
    private readonly _context: OpenClawSessionContext,
  ) {}

  public startRun(input: StartKunpengRunInput) {
    return this.service.startRun(input);
  }

  public listRuns() {
    return this.service.listRuns();
  }

  public getReplay(runId: string) {
    return this.service.getReplay(runId);
  }

  public rerun(runId: string) {
    return this.service.rerun(runId);
  }

  public listApprovals() {
    return this.service.listApprovals();
  }

  public recordApproval(runId: string, input: Parameters<KunpengPluginService["recordApproval"]>[1]) {
    return this.service.recordApproval(runId, input);
  }
}
