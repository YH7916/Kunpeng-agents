import { describe, expect, it } from "vitest";

import { buildCoordinationEnvelope } from "./coordination-envelope.js";

describe("buildCoordinationEnvelope", () => {
  it("adds observer and agent counts to coordination broadcasts", () => {
    const envelope = buildCoordinationEnvelope(
      {
        currentForm: "peng",
        coordinationFocus: {
          kind: "actor",
          target: "composer",
          reason: "关键路径收束",
        },
        shapeDirective: {
          mode: "peng",
          priority: "converge",
          preferredActor: "composer",
          contextPolicy: "compressed",
          hints: [],
        },
        electionResult: {
          evaluations: [],
        },
        suggestedActions: [],
      },
      {
        connectedAgents: 3,
        observers: 2,
        artifacts: [
          {
            id: "bridge-status",
            type: "bridge.status",
            producer: "nanobot-gateway",
            status: "approved",
            payload: {
              status: "connected",
            },
          },
        ],
      },
    );

    expect(envelope.type).toBe("coordination");
    expect(envelope.meta.connectedAgents).toBe(3);
    expect(envelope.meta.observers).toBe(2);
    expect(envelope.payload.artifacts).toHaveLength(1);
  });
});
