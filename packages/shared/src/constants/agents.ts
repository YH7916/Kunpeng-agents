export const AGENT_IDS = [
  "scout",
  "composer",
  "critic",
  "envoy",
  "archivist",
] as const;

export const GATE_IDS = ["judge", "gatekeeper"] as const;
export const SYSTEM_ACTORS = ["system", "user"] as const;
export const ACTOR_IDS = [...AGENT_IDS, ...GATE_IDS, ...SYSTEM_ACTORS] as const;

export type AgentId = (typeof AGENT_IDS)[number];
export type GateId = (typeof GATE_IDS)[number];
export type SystemActorId = (typeof SYSTEM_ACTORS)[number];
export type ActorId = (typeof ACTOR_IDS)[number];
