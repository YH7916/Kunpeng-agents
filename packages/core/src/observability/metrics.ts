import type { Run, SystemEvent } from "@kunpeng/shared";
import type { Gate } from "../coordination/gate-manager.js";

export interface ClawMetrics {
  clawId: string;
  tasksCompleted: number;
  tasksFailed: number;
  totalDurationMs: number;
  avgDurationMs: number;
  lastActivityAt: string;
}

export interface RunMetrics {
  runId: string;
  startedAt: string;
  artifactCount: number;
  eventCount: number;
  gateCount: number;
  pendingGateCount: number;
  currentMode: string;
  durationMs: number;
}

export class MetricsCollector {
  private clawMetrics = new Map<string, ClawMetrics>();

  recordTask(clawId: string, durationMs: number, success: boolean): void {
    const existing = this.clawMetrics.get(clawId) ?? {
      clawId,
      tasksCompleted: 0,
      tasksFailed: 0,
      totalDurationMs: 0,
      avgDurationMs: 0,
      lastActivityAt: new Date().toISOString(),
    };

    const tasksCompleted = existing.tasksCompleted + (success ? 1 : 0);
    const tasksFailed = existing.tasksFailed + (success ? 0 : 1);
    const totalDurationMs = existing.totalDurationMs + durationMs;
    const totalTasks = tasksCompleted + tasksFailed;
    const avgDurationMs = totalTasks > 0 ? Math.round(totalDurationMs / totalTasks) : 0;

    this.clawMetrics.set(clawId, {
      clawId,
      tasksCompleted,
      tasksFailed,
      totalDurationMs,
      avgDurationMs,
      lastActivityAt: new Date().toISOString(),
    });
  }

  getClawMetrics(clawId: string): ClawMetrics | undefined {
    return this.clawMetrics.get(clawId);
  }

  getAllClawMetrics(): ClawMetrics[] {
    return Array.from(this.clawMetrics.values());
  }

  buildRunMetrics(run: Run, events: SystemEvent[], gates: Gate[]): RunMetrics {
    const now = Date.now();
    const startedAt = run.createdAt;
    const durationMs = now - new Date(startedAt).getTime();
    const artifactCount = events.filter(e => e.type === "artifact.created").length;
    const pendingGateCount = gates.filter(g => g.runId === run.id && g.status === "pending").length;
    const gateCount = gates.filter(g => g.runId === run.id).length;

    return {
      runId: run.id,
      startedAt,
      artifactCount,
      eventCount: events.length,
      gateCount,
      pendingGateCount,
      currentMode: run.mode,
      durationMs,
    };
  }
}
