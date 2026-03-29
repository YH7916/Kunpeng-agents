import { describe, it, expect } from "vitest";
import { TerminationManager } from "./termination.js";

function ago(ms: number): string {
  return new Date(Date.now() - ms).toISOString();
}

describe("TerminationManager", () => {
  it("does not terminate a fresh run", () => {
    const mgr = new TerminationManager();
    const result = mgr.check(ago(1000), 10, "kun", ago(1000));
    expect(result.shouldTerminate).toBe(false);
  });

  it("terminates when run exceeds max duration", () => {
    const mgr = new TerminationManager({ maxRunDurationMs: 100 });
    const result = mgr.check(ago(200), 10, "kun", ago(50));
    expect(result.shouldTerminate).toBe(true);
    expect(result.reason).toBe("max_duration");
  });

  it("terminates when event count exceeds limit", () => {
    const mgr = new TerminationManager({ maxEvents: 50 });
    const result = mgr.check(ago(1000), 51, "kun", ago(1000));
    expect(result.shouldTerminate).toBe(true);
    expect(result.reason).toBe("max_events");
  });

  it("terminates when kun mode exceeds duration", () => {
    const mgr = new TerminationManager({ maxKunDurationMs: 100 });
    const result = mgr.check(ago(1000), 10, "kun", ago(200));
    expect(result.shouldTerminate).toBe(true);
    expect(result.reason).toBe("max_kun_duration");
  });

  it("terminates when peng mode exceeds duration", () => {
    const mgr = new TerminationManager({ maxPengDurationMs: 100 });
    const result = mgr.check(ago(1000), 10, "peng", ago(200));
    expect(result.shouldTerminate).toBe(true);
    expect(result.reason).toBe("max_peng_duration");
  });

  it("does not terminate roost mode on peng duration limit", () => {
    const mgr = new TerminationManager({ maxPengDurationMs: 100 });
    const result = mgr.check(ago(1000), 10, "roost", ago(200));
    expect(result.shouldTerminate).toBe(false);
  });

  it("respects custom policy overrides", () => {
    const mgr = new TerminationManager({ maxEvents: 5 });
    expect(mgr.check(ago(100), 6, "kun", ago(100)).shouldTerminate).toBe(true);
    expect(mgr.check(ago(100), 4, "kun", ago(100)).shouldTerminate).toBe(false);
  });
});
