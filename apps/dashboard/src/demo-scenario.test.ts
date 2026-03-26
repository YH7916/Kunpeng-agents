import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { registerKunpengPlugin } from "@kunpeng/openclaw-plugin";
import { afterEach, describe, expect, it } from "vitest";

import { buildShowcaseLinks, seedShowcaseRuns } from "./demo-scenario.js";

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, {
      force: true,
      recursive: true,
    });
  }
});

function makeTempDataDir(): string {
  const dataDir = mkdtempSync(join(tmpdir(), "kunpeng-demo-scenario-"));
  tempDirs.push(dataDir);
  return dataDir;
}

describe("seedShowcaseRuns", () => {
  it("seeds a balanced showcase across approval states and publish targets", () => {
    const plugin = registerKunpengPlugin({
      dataDir: makeTempDataDir(),
    });

    const seeded = seedShowcaseRuns(plugin);
    const approvals = plugin.routes.approvals.list().approvals;
    const runs = plugin.routes.runs.list().runs;

    expect(seeded).toHaveLength(4);
    expect(seeded.filter((item) => item.approvalStatus === "pending")).toHaveLength(2);
    expect(seeded.filter((item) => item.approvalStatus === "approved")).toHaveLength(1);
    expect(seeded.filter((item) => item.approvalStatus === "rejected")).toHaveLength(1);
    expect(seeded.some((item) => item.publishTargetKey === "local-demo")).toBe(true);
    expect(seeded.some((item) => item.publishTargetKey === "local-studio")).toBe(true);
    expect(approvals.filter((item) => item.status === "pending")).toHaveLength(2);
    expect(approvals.some((item) => item.status === "approved")).toBe(true);
    expect(approvals.some((item) => item.status === "rejected")).toBe(true);
    expect(runs).toHaveLength(4);
  });

  it("builds a direct demo route map from showcase runs", () => {
    const links = buildShowcaseLinks(
      [
        {
          approvalStatus: "pending",
          mode: "peng",
          publishTargetKey: "local-demo",
          runId: "run_pending_demo",
          status: "awaiting_approval",
          summary: "pending demo",
        },
        {
          approvalStatus: "approved",
          mode: "roost",
          publishTargetKey: "local-studio",
          runId: "run_approved_studio",
          status: "completed",
          summary: "approved studio",
        },
      ],
      "http://localhost:3100/",
    );

    expect(links[0]).toMatchObject({
      label: "Home",
      url: "http://localhost:3100/",
    });
    expect(links.some((link) => link.label === "Pending Replay" && link.url.endsWith("/runs/run_pending_demo"))).toBe(true);
    expect(
      links.some((link) => link.label === "Approved Replay" && link.url.endsWith("/runs/run_approved_studio")),
    ).toBe(true);
    expect(links.some((link) => link.label === "Studio Slice" && link.url.endsWith("/?target=local-studio"))).toBe(
      true,
    );
  });
});
