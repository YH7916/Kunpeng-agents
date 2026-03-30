import type { CoordinationBroadcast } from "@kunpeng/core";
import {
  coordinationEnvelopeSchema,
  type CoordinationArtifactContract,
  type CoordinationEnvelope,
} from "@kunpeng/shared";

export interface CoordinationEnvelopeStats {
  connectedAgents: number;
  observers: number;
  artifacts?: CoordinationArtifactContract[];
}

export function buildCoordinationEnvelope(
  broadcast: CoordinationBroadcast,
  stats: CoordinationEnvelopeStats,
): CoordinationEnvelope {
  return coordinationEnvelopeSchema.parse({
    type: "coordination",
    payload: {
      ...broadcast,
      artifacts: stats.artifacts ?? [],
    },
    meta: {
      connectedAgents: stats.connectedAgents,
      observers: stats.observers,
      timestamp: new Date().toISOString(),
    },
  });
}
