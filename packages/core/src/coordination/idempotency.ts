import { randomUUID } from "node:crypto";

export type TaskStatus = "pending" | "running" | "completed" | "failed";

export interface IdempotentTask {
  taskId: string;
  idempotencyKey: string;
  status: TaskStatus;
  result?: unknown;
  error?: string;
  attempts: number;
  createdAt: string;
  completedAt?: string;
}

export interface RetryPolicy {
  maxAttempts: number;
  backoffMs: number;
  backoffMultiplier: number;
  maxBackoffMs: number;
}

export const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxAttempts: 3,
  backoffMs: 1000,
  backoffMultiplier: 2,
  maxBackoffMs: 30000,
};

export class IdempotencyRegistry {
  private tasks = new Map<string, IdempotentTask>();

  register(taskId: string, idempotencyKey: string): IdempotentTask {
    const existing = this.findByKey(idempotencyKey);
    if (existing) return existing;
    const task: IdempotentTask = {
      taskId,
      idempotencyKey,
      status: "pending",
      attempts: 0,
      createdAt: new Date().toISOString(),
    };
    this.tasks.set(idempotencyKey, task);
    return task;
  }

  isCompleted(idempotencyKey: string): boolean {
    return this.tasks.get(idempotencyKey)?.status === "completed";
  }

  getResult(idempotencyKey: string): unknown {
    return this.tasks.get(idempotencyKey)?.result;
  }

  markRunning(idempotencyKey: string): void {
    const task = this.requireTask(idempotencyKey);
    this.tasks.set(idempotencyKey, { ...task, status: "running", attempts: task.attempts + 1 });
  }

  markCompleted(idempotencyKey: string, result: unknown): void {
    const task = this.requireTask(idempotencyKey);
    this.tasks.set(idempotencyKey, {
      ...task,
      status: "completed",
      result,
      completedAt: new Date().toISOString(),
    });
  }

  markFailed(idempotencyKey: string, error: string): void {
    const task = this.requireTask(idempotencyKey);
    this.tasks.set(idempotencyKey, { ...task, status: "failed", error });
  }

  getNextDelayMs(attempts: number, policy: RetryPolicy = DEFAULT_RETRY_POLICY): number {
    const delay = policy.backoffMs * Math.pow(policy.backoffMultiplier, attempts - 1);
    return Math.min(delay, policy.maxBackoffMs);
  }

  shouldRetry(idempotencyKey: string, policy: RetryPolicy = DEFAULT_RETRY_POLICY): boolean {
    const task = this.tasks.get(idempotencyKey);
    if (!task) return false;
    return task.status === "failed" && task.attempts < policy.maxAttempts;
  }

  private findByKey(idempotencyKey: string): IdempotentTask | undefined {
    return this.tasks.get(idempotencyKey);
  }

  private requireTask(idempotencyKey: string): IdempotentTask {
    const task = this.tasks.get(idempotencyKey);
    if (!task) throw new Error(`Task with key ${idempotencyKey} not found`);
    return task;
  }
}
