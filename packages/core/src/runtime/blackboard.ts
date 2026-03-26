import { randomUUID } from "node:crypto";

import {
  AGENT_IDS,
  DEFAULT_PUBLISH_TARGET_KEY,
  artifactEdgeSchema,
  artifactSchema,
  runSchema,
  systemEventSchema,
  type ActorId,
  type AgentId,
  type Artifact,
  type ArtifactEdge,
  type ArtifactStatus,
  type ArtifactType,
  type LeadWing,
  type Run,
  type SystemEvent,
  type SystemEventType,
} from "@kunpeng/shared";

export interface CreateArtifactInput {
  runId: string;
  type: ArtifactType;
  title: string;
  payload: Record<string, unknown>;
  producer: ActorId;
  parents?: string[];
  status?: ArtifactStatus;
}

export interface UpdateArtifactPatch {
  title?: string;
  payload?: Record<string, unknown>;
  status?: ArtifactStatus;
}

export interface RecordEventInput {
  runId: string;
  type: SystemEventType;
  actor: ActorId;
  artifactId?: string | undefined;
  payload?: Record<string, unknown>;
}

export interface Blackboard {
  createRun(input: { idea: string; publishTargetKey?: string | undefined }): Run;
  getRun(runId: string): Run;
  updateRun(
    runId: string,
    patch: Partial<Omit<Run, "id" | "createdAt" | "activeLeadWing">> & {
      activeLeadWing?: LeadWing | null | undefined;
    },
  ): Run;
  createArtifact(input: CreateArtifactInput): Artifact;
  updateArtifact(artifactId: string, patch: UpdateArtifactPatch, actor: ActorId): Artifact;
  getArtifact(artifactId: string): Artifact;
  listArtifacts(runId: string): Artifact[];
  getArtifactsByType(runId: string, type: ArtifactType): Artifact[];
  getLatestArtifact(runId: string, type: ArtifactType): Artifact | undefined;
  linkArtifacts(
    runId: string,
    fromArtifactId: string,
    toArtifactId: string,
    edgeType: ArtifactEdge["edgeType"],
  ): ArtifactEdge;
  listEdges(runId: string): ArtifactEdge[];
  recordEvent(input: RecordEventInput): SystemEvent;
  listEvents(runId: string): SystemEvent[];
  getScoutNotes(runId: string): string[];
}

const agentSet = new Set<string>(AGENT_IDS);

function nowIso(): string {
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  return `${prefix}_${randomUUID().slice(0, 8)}`;
}

const allowedArtifactTransitions: Record<ArtifactStatus, ArtifactStatus[]> = {
  created: ["review_required", "in_progress", "approved", "archived"],
  in_progress: ["review_required", "approved", "rejected", "blocked"],
  blocked: ["in_progress", "rejected", "archived"],
  review_required: ["in_progress", "approved", "rejected"],
  approved: ["archived"],
  rejected: ["review_required", "in_progress", "archived"],
  archived: [],
};

export class InMemoryBlackboard implements Blackboard {
  private readonly runs = new Map<string, Run>();
  private readonly artifacts = new Map<string, Artifact>();
  private readonly edges: ArtifactEdge[] = [];
  private readonly events: SystemEvent[] = [];

  public createRun(input: { idea: string; publishTargetKey?: string | undefined }): Run {
    const timestamp = nowIso();
    const run = runSchema.parse({
      id: makeId("run"),
      status: "active",
      mode: "kun",
      idea: input.idea,
      publishTargetKey: input.publishTargetKey ?? DEFAULT_PUBLISH_TARGET_KEY,
      summary: "Run initialized in Kun mode.",
      touchedAgents: [],
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    this.runs.set(run.id, run);
    this.recordEvent({
      runId: run.id,
      type: "run.started",
      actor: "system",
      payload: {
        idea: input.idea,
        publishTargetKey: run.publishTargetKey,
      },
    });

    return run;
  }

  public getRun(runId: string): Run {
    const run = this.runs.get(runId);

    if (!run) {
      throw new Error(`Run not found: ${runId}`);
    }

    return run;
  }

  public updateRun(
    runId: string,
    patch: Partial<Omit<Run, "id" | "createdAt" | "activeLeadWing">> & {
      activeLeadWing?: LeadWing | null | undefined;
    },
  ): Run {
    const current = this.getRun(runId);
    const next = {
      ...current,
      ...patch,
      updatedAt: nowIso(),
    } as Run & { activeLeadWing?: LeadWing | null };

    if (patch.activeLeadWing === null) {
      delete next.activeLeadWing;
    }

    const parsed = runSchema.parse(next);
    this.runs.set(runId, parsed);
    return parsed;
  }

  public createArtifact(input: CreateArtifactInput): Artifact {
    const timestamp = nowIso();
    const artifact = artifactSchema.parse({
      id: makeId("artifact"),
      runId: input.runId,
      type: input.type,
      status: input.status ?? "created",
      title: input.title,
      payload: input.payload,
      producer: input.producer,
      parents: input.parents ?? [],
      version: this.getNextVersion(input.runId, input.type),
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    this.artifacts.set(artifact.id, artifact);
    this.recordEvent({
      runId: artifact.runId,
      type: "artifact.created",
      actor: artifact.producer,
      artifactId: artifact.id,
      payload: {
        artifactType: artifact.type,
        artifactStatus: artifact.status,
        title: artifact.title,
        version: artifact.version,
      },
    });

    this.markTouchedActor(artifact.runId, artifact.producer);
    return artifact;
  }

  public updateArtifact(
    artifactId: string,
    patch: UpdateArtifactPatch,
    actor: ActorId,
  ): Artifact {
    const current = this.getArtifact(artifactId);

    if (patch.status && patch.status !== current.status) {
      const legalNextStatuses = allowedArtifactTransitions[current.status] ?? [];

      if (!legalNextStatuses.includes(patch.status)) {
        throw new Error(
          `Illegal artifact transition: ${current.status} -> ${patch.status} for ${current.type}`,
        );
      }
    }

    const next = artifactSchema.parse({
      ...current,
      ...patch,
      payload: patch.payload ?? current.payload,
      updatedAt: nowIso(),
    });

    this.artifacts.set(artifactId, next);

    const eventType =
      next.status === "approved"
        ? "artifact.approved"
        : next.status === "rejected"
          ? "artifact.rejected"
          : "artifact.updated";

    this.recordEvent({
      runId: next.runId,
      type: eventType,
      actor,
      artifactId,
      payload: {
        artifactType: next.type,
        artifactStatus: next.status,
        title: next.title,
        version: next.version,
      },
    });

    return next;
  }

  public getArtifact(artifactId: string): Artifact {
    const artifact = this.artifacts.get(artifactId);

    if (!artifact) {
      throw new Error(`Artifact not found: ${artifactId}`);
    }

    return artifact;
  }

  public listArtifacts(runId: string): Artifact[] {
    return [...this.artifacts.values()]
      .filter((artifact) => artifact.runId === runId)
      .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
  }

  public getArtifactsByType(runId: string, type: ArtifactType): Artifact[] {
    return this.listArtifacts(runId).filter((artifact) => artifact.type === type);
  }

  public getLatestArtifact(runId: string, type: ArtifactType): Artifact | undefined {
    return this.getArtifactsByType(runId, type).at(-1);
  }

  public linkArtifacts(
    runId: string,
    fromArtifactId: string,
    toArtifactId: string,
    edgeType: ArtifactEdge["edgeType"],
  ): ArtifactEdge {
    const edge = artifactEdgeSchema.parse({
      id: makeId("edge"),
      runId,
      fromArtifactId,
      toArtifactId,
      edgeType,
      createdAt: nowIso(),
    });

    this.edges.push(edge);
    return edge;
  }

  public listEdges(runId: string): ArtifactEdge[] {
    return this.edges
      .filter((edge) => edge.runId === runId)
      .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
  }

  public recordEvent(input: RecordEventInput): SystemEvent {
    const event = systemEventSchema.parse({
      id: makeId("event"),
      runId: input.runId,
      type: input.type,
      actor: input.actor,
      artifactId: input.artifactId,
      payload: input.payload ?? {},
      createdAt: nowIso(),
    });

    this.events.push(event);
    this.markTouchedActor(input.runId, input.actor);
    return event;
  }

  public listEvents(runId: string): SystemEvent[] {
    return this.events
      .filter((event) => event.runId === runId)
      .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
  }

  public getScoutNotes(runId: string): string[] {
    return this.listEvents(runId)
      .filter((event) => event.actor === "scout")
      .map((event) => event.payload.note)
      .filter((value): value is string => typeof value === "string");
  }

  private getNextVersion(runId: string, type: ArtifactType): number {
    return this.getArtifactsByType(runId, type).length + 1;
  }

  private markTouchedActor(runId: string, actor: ActorId): void {
    if (!agentSet.has(actor)) {
      return;
    }

    const run = this.getRun(runId);

    if (run.touchedAgents.includes(actor as AgentId)) {
      return;
    }

    this.updateRun(runId, {
      touchedAgents: [...run.touchedAgents, actor as AgentId],
    });
  }
}
