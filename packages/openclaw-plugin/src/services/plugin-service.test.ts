import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { registerKunpengPlugin } from "../bootstrap/register.js";

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, {
      force: true,
      recursive: true,
    });
  }
});

describe("registerKunpengPlugin", () => {
  it("starts a persisted run and exposes it through routes", () => {
    const dataDir = mkdtempSync(join(tmpdir(), "kunpeng-plugin-"));
    tempDirs.push(dataDir);

    const plugin = registerKunpengPlugin({
      dataDir,
    });

    const started = plugin.tools.startKunpengRun.execute({
      idea: "通过 plugin seam 启动一次 Kunpeng run。",
      publishTargetKey: "local-demo",
    });

    expect(started.status).toBe("awaiting_approval");
    expect(started.publishTargetKey).toBe("local-demo");

    const runs = plugin.routes.runs.list();
    expect(runs.runs).toHaveLength(1);
    expect(runs.runs[0]?.runId).toBe(started.runId);
    expect(runs.runs[0]?.publishTargetKey).toBe("local-demo");

    const replay = plugin.routes.replay.get(started.runId);
    expect(replay.run.id).toBe(started.runId);
    expect(replay.run.status).toBe("awaiting_approval");
    expect(replay.modeJourney).toContain("peng");

    const approvalBefore = plugin.routes.approvals.get(started.runId);
    expect(approvalBefore.status).toBe("pending");

    const approved = plugin.routes.approvals.decide(started.runId, {
      verdict: "approved",
      reviewer: "tester",
      notes: "Ready for manual launch review.",
    });
    expect(approved.status).toBe("approved");

    const completedRun = plugin.routes.runs.get(started.runId);
    expect(completedRun.status).toBe("completed");
    expect(() =>
      plugin.routes.approvals.decide(started.runId, {
        verdict: "rejected",
        reviewer: "tester",
      }),
    ).toThrow(/not awaiting manual approval/i);

    const rerun = plugin.routes.runs.rerun(started.runId);
    expect(rerun.runId).not.toBe(started.runId);
    expect(rerun.status).toBe("awaiting_approval");
    expect(rerun.publishTargetKey).toBe("local-demo");

    const nextRuns = plugin.routes.runs.list();
    expect(nextRuns.runs).toHaveLength(2);
    expect(nextRuns.runs[1]?.approvalStatus).toBe("approved");
  }, 15000);

  it("can persist a rejected manual decision as a failed run", () => {
    const dataDir = mkdtempSync(join(tmpdir(), "kunpeng-plugin-"));
    tempDirs.push(dataDir);

    const plugin = registerKunpengPlugin({
      dataDir,
    });

    const started = plugin.tools.startKunpengRun.execute({
      idea: "测试人工拒绝路径。",
    });

    const rejected = plugin.routes.approvals.decide(started.runId, {
      verdict: "rejected",
      reviewer: "tester",
      notes: "Need a tighter publish narrative.",
    });

    expect(rejected.status).toBe("rejected");
    expect(plugin.routes.runs.get(started.runId).status).toBe("failed");
    expect(plugin.routes.replay.get(started.runId).events.some((event) => event.type === "run.failed")).toBe(true);
  }, 15000);
});
