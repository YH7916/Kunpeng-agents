import { describe, expect, it } from "vitest";

import { resolvePublishActionPayload } from "@kunpeng/shared";

import { InMemoryBlackboard } from "../runtime/blackboard.js";
import { KunpengEngine } from "./kunpeng-engine.js";

describe("KunpengEngine", () => {
  it("runs the narrow workflow end-to-end", () => {
    const engine = new KunpengEngine();
    const replay = engine.runIdea(
      "为 Kunpeng 写一条首发介绍，重点讲 artifact-first、Lead Wing 和 browser-assisted publish。",
    );

    expect(replay.run.status).toBe("completed");
    expect(replay.modeJourney).toContain("peng");
    expect(replay.modeJourney.at(-1)).toBe("roost");
    expect(replay.artifacts.some((artifact) => artifact.type === "run_summary")).toBe(true);
    expect(replay.events.some((event) => event.type === "shape.updated")).toBe(true);
    expect(replay.events.some((event) => event.type === "lead.promoted")).toBe(false);
  });

  it("can pause before manual approval and finalize after a decision", () => {
    const blackboard = new InMemoryBlackboard();
    const engine = new KunpengEngine({
      blackboard,
    });
    const replay = engine.runIdea("验证内核能在人工审批前暂停。", {
      stopBeforeManualApproval: true,
    });

    expect(replay.run.status).toBe("awaiting_approval");
    expect(replay.events.some((event) => event.type === "approval.requested")).toBe(true);
    expect(replay.artifacts.some((artifact) => artifact.type === "run_summary")).toBe(false);

    const publishAction = blackboard.getLatestArtifact(replay.run.id, "publish_action");

    if (!publishAction) {
      throw new Error("Expected publish_action before finalizing a manual decision.");
    }

    blackboard.createArtifact({
      runId: replay.run.id,
      type: "decision",
      status: "rejected",
      producer: "user",
      title: "Manual Rejection",
      parents: [publishAction.id],
      payload: {
        verdict: "rejected",
        reviewer: "tester",
      },
    });

    const finalized = engine.finalizeManualDecision(replay.run.id);

    expect(finalized.run.status).toBe("failed");
    expect(finalized.run.mode).toBe("roost");
    expect(finalized.events.some((event) => event.type === "run.failed")).toBe(true);
    expect(finalized.artifacts.some((artifact) => artifact.type === "run_summary")).toBe(true);
  });

  it("produces a publish_action payload that resolves against the shared contract", () => {
    const engine = new KunpengEngine();
    const replay = engine.runIdea("验证 publish_action 合同。", {
      publishTargetKey: "local-studio",
      stopBeforeManualApproval: true,
    });
    const publishAction = replay.artifacts.find((artifact) => artifact.type === "publish_action");

    if (!publishAction) {
      throw new Error("Expected publish_action artifact to exist.");
    }

    const payload = resolvePublishActionPayload({
      payload: publishAction.payload,
      targetKey: replay.run.publishTargetKey,
    });

    expect(payload.targetKey).toBe("local-studio");
    expect(payload.targetLabel).toBe("Local Publish Studio");
    expect(payload.bodySelector).toBe('textarea[data-field="content"]');
    expect(payload.runIdSelector).toBeUndefined();
  });
});
