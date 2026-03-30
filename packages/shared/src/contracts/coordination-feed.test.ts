import { describe, expect, it } from "vitest";

import { coordinationEnvelopeSchema } from "./coordination-feed.js";

describe("coordination feed contract", () => {
  it("parses a coordination envelope for dashboard observers", () => {
    const parsed = coordinationEnvelopeSchema.parse({
      type: "coordination",
      payload: {
        currentForm: "peng",
        coordinationFocus: {
          kind: "actor",
          target: "envoy",
          reason: "外部动作窗口已打开",
        },
        suggestedActions: [
          { agentId: "envoy", action: "prepare-publish", priority: 4.8 },
        ],
        artifacts: [
          {
            id: "bridge-message-1",
            type: "bridge.message",
            producer: "nanobot-gateway",
            status: "approved",
            payload: {
              content: "hello from bridge",
            },
          },
        ],
        shapeDirective: {
          mode: "peng",
          priority: "converge",
          preferredActor: "envoy",
          contextPolicy: "compressed",
        },
      },
      meta: {
        connectedAgents: 2,
        observers: 1,
        timestamp: "2026-03-30T00:00:00.000Z",
      },
    });

    expect(parsed.payload.currentForm).toBe("peng");
    expect(parsed.meta.connectedAgents).toBe(2);
    expect(parsed.payload.artifacts[0]?.type).toBe("bridge.message");
  });
});
