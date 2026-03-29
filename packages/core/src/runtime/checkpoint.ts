import type { Artifact, Run, SystemEvent } from "@kunpeng/shared";

export interface RunCheckpoint {
  id: string;
  runId: string;
  timestamp: string;
  artifacts: Artifact[];
  events: SystemEvent[];
  currentForm: "kun" | "peng" | "roost";
  leadWing?: string;
  metadata: Record<string, unknown>;
}

export interface CheckpointStorage {
  save(checkpoint: RunCheckpoint): Promise<void>;
  load(checkpointId: string): Promise<RunCheckpoint>;
  list(runId: string): Promise<RunCheckpoint[]>;
  delete(checkpointId: string): Promise<void>;
}

export class CheckpointManager {
  constructor(private storage: CheckpointStorage) {}

  async createCheckpoint(
    runId: string,
    artifacts: Artifact[],
    events: SystemEvent[],
    currentForm: "kun" | "peng" | "roost",
    leadWing?: string,
    metadata: Record<string, unknown> = {},
  ): Promise<RunCheckpoint> {
    const checkpoint: RunCheckpoint = {
      id: `ckpt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      runId,
      timestamp: new Date().toISOString(),
      artifacts,
      events,
      currentForm,
      metadata,
      ...(leadWing !== undefined && { leadWing }),
    };

    await this.storage.save(checkpoint);
    return checkpoint;
  }

  async restoreFromCheckpoint(checkpointId: string): Promise<RunCheckpoint> {
    return await this.storage.load(checkpointId);
  }

  async listCheckpoints(runId: string): Promise<RunCheckpoint[]> {
    return await this.storage.list(runId);
  }

  async deleteCheckpoint(checkpointId: string): Promise<void> {
    await this.storage.delete(checkpointId);
  }
}
