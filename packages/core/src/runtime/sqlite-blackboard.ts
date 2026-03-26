import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";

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
} from "@kunpeng/shared";

import type {
  Blackboard,
  CreateArtifactInput,
  RecordEventInput,
  UpdateArtifactPatch,
} from "./blackboard.js";

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");

const agentSet = new Set<string>(AGENT_IDS);

const allowedArtifactTransitions: Record<ArtifactStatus, ArtifactStatus[]> = {
  created: ["review_required", "in_progress", "approved", "archived"],
  in_progress: ["review_required", "approved", "rejected", "blocked"],
  blocked: ["in_progress", "rejected", "archived"],
  review_required: ["in_progress", "approved", "rejected"],
  approved: ["archived"],
  rejected: ["review_required", "in_progress", "archived"],
  archived: [],
};

function nowIso(): string {
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  return `${prefix}_${randomUUID().slice(0, 8)}`;
}

function asJson(value: unknown): string {
  return JSON.stringify(value);
}

function fromJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string" || value.length === 0) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export class SqliteBlackboard implements Blackboard {
  private readonly db: import("node:sqlite").DatabaseSync;

  public constructor(private readonly filePath = ":memory:") {
    if (filePath !== ":memory:") {
      mkdirSync(dirname(filePath), {
        recursive: true,
      });
    }

    this.db = new DatabaseSync(filePath);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS runs (
        id TEXT PRIMARY KEY,
        status TEXT NOT NULL,
        mode TEXT NOT NULL,
        idea TEXT NOT NULL,
        publish_target_key TEXT NOT NULL DEFAULT 'local-demo',
        summary TEXT NOT NULL,
        active_lead_wing_json TEXT,
        touched_agents_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS artifacts (
        id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL,
        type TEXT NOT NULL,
        status TEXT NOT NULL,
        title TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        producer TEXT NOT NULL,
        parents_json TEXT NOT NULL,
        version INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS artifact_edges (
        id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL,
        from_artifact_id TEXT NOT NULL,
        to_artifact_id TEXT NOT NULL,
        edge_type TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL,
        type TEXT NOT NULL,
        actor TEXT NOT NULL,
        artifact_id TEXT,
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);

    try {
      this.db.exec(`ALTER TABLE runs ADD COLUMN publish_target_key TEXT NOT NULL DEFAULT 'local-demo';`);
    } catch {
      // Column already exists on newer databases.
    }
  }

  public close(): void {
    this.db.close();
  }

  public getFilePath(): string {
    return this.filePath;
  }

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

    this.insertOrReplaceRun(run);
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
    const row = this.db
      .prepare(
        `SELECT id, status, mode, idea, publish_target_key, summary, active_lead_wing_json, touched_agents_json, created_at, updated_at
         FROM runs WHERE id = ?`,
      )
      .get(runId) as Record<string, unknown> | undefined;

    if (!row) {
      throw new Error(`Run not found: ${runId}`);
    }

    return runSchema.parse({
      id: row.id,
      status: row.status,
      mode: row.mode,
      idea: row.idea,
      publishTargetKey: row.publish_target_key,
      summary: row.summary,
      activeLeadWing: fromJson<LeadWing | undefined>(row.active_lead_wing_json, undefined),
      touchedAgents: fromJson<AgentId[]>(row.touched_agents_json, []),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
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
    this.insertOrReplaceRun(parsed);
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

    this.insertOrReplaceArtifact(artifact);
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

    this.insertOrReplaceArtifact(next);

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
    const row = this.db
      .prepare(
        `SELECT id, run_id, type, status, title, payload_json, producer, parents_json, version, created_at, updated_at
         FROM artifacts WHERE id = ?`,
      )
      .get(artifactId) as Record<string, unknown> | undefined;

    if (!row) {
      throw new Error(`Artifact not found: ${artifactId}`);
    }

    return this.parseArtifactRow(row);
  }

  public listArtifacts(runId: string): Artifact[] {
    const rows = this.db
      .prepare(
        `SELECT id, run_id, type, status, title, payload_json, producer, parents_json, version, created_at, updated_at
         FROM artifacts WHERE run_id = ? ORDER BY created_at ASC`,
      )
      .all(runId) as Record<string, unknown>[];

    return rows.map((row) => this.parseArtifactRow(row));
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

    this.db
      .prepare(
        `INSERT OR REPLACE INTO artifact_edges (id, run_id, from_artifact_id, to_artifact_id, edge_type, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(edge.id, edge.runId, edge.fromArtifactId, edge.toArtifactId, edge.edgeType, edge.createdAt);

    return edge;
  }

  public listEdges(runId: string): ArtifactEdge[] {
    const rows = this.db
      .prepare(
        `SELECT id, run_id, from_artifact_id, to_artifact_id, edge_type, created_at
         FROM artifact_edges WHERE run_id = ? ORDER BY created_at ASC`,
      )
      .all(runId) as Record<string, unknown>[];

    return rows.map((row) =>
      artifactEdgeSchema.parse({
        id: row.id,
        runId: row.run_id,
        fromArtifactId: row.from_artifact_id,
        toArtifactId: row.to_artifact_id,
        edgeType: row.edge_type,
        createdAt: row.created_at,
      }),
    );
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

    this.db
      .prepare(
        `INSERT OR REPLACE INTO events (id, run_id, type, actor, artifact_id, payload_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        event.id,
        event.runId,
        event.type,
        event.actor,
        event.artifactId ?? null,
        asJson(event.payload),
        event.createdAt,
      );

    this.markTouchedActor(input.runId, input.actor);
    return event;
  }

  public listEvents(runId: string): SystemEvent[] {
    const rows = this.db
      .prepare(
        `SELECT id, run_id, type, actor, artifact_id, payload_json, created_at
         FROM events WHERE run_id = ? ORDER BY created_at ASC`,
      )
      .all(runId) as Record<string, unknown>[];

    return rows.map((row) =>
      systemEventSchema.parse({
        id: row.id,
        runId: row.run_id,
        type: row.type,
        actor: row.actor,
        artifactId: row.artifact_id ?? undefined,
        payload: fromJson<Record<string, unknown>>(row.payload_json, {}),
        createdAt: row.created_at,
      }),
    );
  }

  public getScoutNotes(runId: string): string[] {
    return this.listEvents(runId)
      .filter((event) => event.actor === "scout")
      .map((event) => event.payload.note)
      .filter((value): value is string => typeof value === "string");
  }

  private insertOrReplaceRun(run: Run): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO runs (id, status, mode, idea, publish_target_key, summary, active_lead_wing_json, touched_agents_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        run.id,
        run.status,
        run.mode,
        run.idea,
        run.publishTargetKey,
        run.summary,
        run.activeLeadWing ? asJson(run.activeLeadWing) : null,
        asJson(run.touchedAgents),
        run.createdAt,
        run.updatedAt,
      );
  }

  private insertOrReplaceArtifact(artifact: Artifact): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO artifacts (id, run_id, type, status, title, payload_json, producer, parents_json, version, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        artifact.id,
        artifact.runId,
        artifact.type,
        artifact.status,
        artifact.title,
        asJson(artifact.payload),
        artifact.producer,
        asJson(artifact.parents),
        artifact.version,
        artifact.createdAt,
        artifact.updatedAt,
      );
  }

  private parseArtifactRow(row: Record<string, unknown>): Artifact {
    return artifactSchema.parse({
      id: row.id,
      runId: row.run_id,
      type: row.type,
      status: row.status,
      title: row.title,
      payload: fromJson<Record<string, unknown>>(row.payload_json, {}),
      producer: row.producer,
      parents: fromJson<string[]>(row.parents_json, []),
      version: row.version,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
  }

  private getNextVersion(runId: string, type: ArtifactType): number {
    const row = this.db
      .prepare(`SELECT COUNT(*) as count FROM artifacts WHERE run_id = ? AND type = ?`)
      .get(runId, type) as { count?: number } | undefined;

    return (row?.count ?? 0) + 1;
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
