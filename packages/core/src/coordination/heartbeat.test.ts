import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { HeartbeatMonitor } from "./heartbeat.js";

describe("HeartbeatMonitor", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("registers a claw as alive", () => {
    const monitor = new HeartbeatMonitor();
    monitor.register("claw1");
    expect(monitor.getStatus("claw1")).toBe("alive");
  });

  it("returns unknown for unregistered claw", () => {
    const monitor = new HeartbeatMonitor();
    expect(monitor.getStatus("unknown")).toBe("unknown");
  });

  it("marks claw as stale after threshold", () => {
    const monitor = new HeartbeatMonitor(1000, 2000);
    monitor.register("claw1");
    vi.advanceTimersByTime(1500);
    expect(monitor.getStatus("claw1")).toBe("stale");
  });

  it("marks claw as dead after dead threshold", () => {
    const monitor = new HeartbeatMonitor(1000, 2000);
    monitor.register("claw1");
    vi.advanceTimersByTime(2500);
    expect(monitor.getStatus("claw1")).toBe("dead");
  });

  it("resets to alive after ping", () => {
    const monitor = new HeartbeatMonitor(1000, 2000);
    monitor.register("claw1");
    vi.advanceTimersByTime(1500);
    expect(monitor.getStatus("claw1")).toBe("stale");
    monitor.ping("claw1");
    expect(monitor.getStatus("claw1")).toBe("alive");
  });

  it("lists stale claws", () => {
    const monitor = new HeartbeatMonitor(1000, 2000);
    monitor.register("claw1");
    monitor.register("claw2");
    vi.advanceTimersByTime(1500);
    monitor.ping("claw2");
    expect(monitor.listStale().map(r => r.clawId)).toEqual(["claw1"]);
  });

  it("lists dead claws", () => {
    const monitor = new HeartbeatMonitor(1000, 2000);
    monitor.register("claw1");
    monitor.register("claw2");
    vi.advanceTimersByTime(2500);
    monitor.ping("claw2");
    expect(monitor.listDead().map(r => r.clawId)).toEqual(["claw1"]);
  });

  it("unregisters a claw", () => {
    const monitor = new HeartbeatMonitor();
    monitor.register("claw1");
    monitor.unregister("claw1");
    expect(monitor.getStatus("claw1")).toBe("unknown");
  });

  it("throws when pinging unregistered claw", () => {
    const monitor = new HeartbeatMonitor();
    expect(() => monitor.ping("unknown")).toThrow();
  });
});
