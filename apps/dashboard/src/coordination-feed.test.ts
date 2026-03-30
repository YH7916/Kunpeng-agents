import { describe, expect, it } from "vitest";

import { DEFAULT_DASHBOARD_STATE } from "./app.js";
import { applyCoordinationEnvelope } from "./coordination-feed.js";

describe("applyCoordinationEnvelope", () => {
  it("hydrates dashboard state from live coordination data", () => {
    const next = applyCoordinationEnvelope(DEFAULT_DASHBOARD_STATE, {
      type: "coordination",
      payload: {
        currentForm: "peng",
        coordinationFocus: {
          kind: "actor",
          target: "envoy",
          reason: "对外动作窗口已打开",
        },
        suggestedActions: [
          { agentId: "envoy", action: "prepare-publish", priority: 4.8 },
          { agentId: "composer", action: "compress-context", priority: 3.6 },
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
        electionResult: {
          evaluations: [
            {
              agentId: "envoy",
              score: 4.8,
              breakdown: {
                dependencyCentrality: 1,
                crossDomainDegree: 1,
                externalIoWeight: 2.8,
                reworkPressure: 0,
                reliabilityScore: 0.9,
                churnPenalty: 0,
              },
              reasons: ["对外动作窗口已打开"],
            },
          ],
        },
      },
      meta: {
        connectedAgents: 1,
        observers: 1,
        timestamp: "2026-03-30T00:00:00.000Z",
      },
    });

    expect(next.runs[0]?.form).toBe("peng");
    expect(next.consoleHints[0]).toContain("envoy");
    expect(next.claws[0]?.id).toBe("envoy");
    expect(next.artifactFlow[0]?.type).toBe("bridge.message");
  });
});
