import { describe, it, expect, beforeEach } from "vitest";
import { IdempotencyRegistry, DEFAULT_RETRY_POLICY } from "./idempotency.js";

describe("IdempotencyRegistry", () => {
  let registry: IdempotencyRegistry;

  beforeEach(() => {
    registry = new IdempotencyRegistry();
  });

  it("registers a new task", () => {
    const task = registry.register("task1", "key1");
    expect(task.taskId).toBe("task1");
    expect(task.idempotencyKey).toBe("key1");
    expect(task.status).toBe("pending");
    expect(task.attempts).toBe(0);
  });

  it("returns existing task on duplicate registration", () => {
    const t1 = registry.register("task1", "key1");
    const t2 = registry.register("task2", "key1");
    expect(t2.taskId).toBe(t1.taskId);
  });

  it("marks task as running and increments attempts", () => {
    registry.register("task1", "key1");
    registry.markRunning("key1");
    expect(registry.shouldRetry("key1")).toBe(false);
  });

  it("marks task as completed", () => {
    registry.register("task1", "key1");
    registry.markRunning("key1");
    registry.markCompleted("key1", { data: 42 });
    expect(registry.isCompleted("key1")).toBe(true);
    expect(registry.getResult("key1")).toEqual({ data: 42 });
  });

  it("marks task as failed", () => {
    registry.register("task1", "key1");
    registry.markRunning("key1");
    registry.markFailed("key1", "timeout");
    expect(registry.shouldRetry("key1")).toBe(true);
  });

  it("shouldRetry returns false after max attempts", () => {
    registry.register("task1", "key1");
    for (let i = 0; i < DEFAULT_RETRY_POLICY.maxAttempts; i++) {
      registry.markRunning("key1");
      registry.markFailed("key1", "error");
    }
    expect(registry.shouldRetry("key1")).toBe(false);
  });

  it("calculates exponential backoff correctly", () => {
    expect(registry.getNextDelayMs(1)).toBe(1000);
    expect(registry.getNextDelayMs(2)).toBe(2000);
    expect(registry.getNextDelayMs(3)).toBe(4000);
  });

  it("caps backoff at maxBackoffMs", () => {
    expect(registry.getNextDelayMs(100)).toBe(DEFAULT_RETRY_POLICY.maxBackoffMs);
  });

  it("throws when operating on unknown key", () => {
    expect(() => registry.markRunning("unknown")).toThrow();
  });
});
