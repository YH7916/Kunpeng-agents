import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { afterEach, describe, expect, it } from "vitest";

import { SqliteBlackboard } from "../runtime/sqlite-blackboard.js";
import { KunpengEngine } from "./kunpeng-engine.js";

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, {
      force: true,
      recursive: true,
    });
  }
});

describe("KunpengEngine with SqliteBlackboard", () => {
  it("persists a manually approved run into sqlite storage", () => {
    const dir = mkdtempSync(join(tmpdir(), "kunpeng-sqlite-"));
    tempDirs.push(dir);

    const dbPath = join(dir, "kunpeng.db");
    const blackboard = new SqliteBlackboard(dbPath);
    const engine = new KunpengEngine({
      blackboard,
    });

    const replay = engine.runIdea("验证 SQLite 持久化是否能完整保存一次 Kunpeng run。", {
      stopBeforeManualApproval: true,
    });

    expect(replay.run.status).toBe("awaiting_approval");

    const publishAction = blackboard.getLatestArtifact(replay.run.id, "publish_action");

    if (!publishAction) {
      throw new Error("Expected publish_action to exist before manual approval.");
    }

    blackboard.createArtifact({
      runId: replay.run.id,
      type: "decision",
      status: "approved",
      producer: "user",
      title: "Manual Approval",
      parents: [publishAction.id],
      payload: {
        verdict: "approved",
        reviewer: "tester",
      },
    });

    const finalized = engine.finalizeManualDecision(replay.run.id);

    expect(finalized.run.status).toBe("completed");
    expect(blackboard.listArtifacts(finalized.run.id).length).toBe(finalized.artifacts.length);
    expect(blackboard.listEvents(finalized.run.id).length).toBe(finalized.events.length);

    blackboard.close();
  }, 15000);
});
