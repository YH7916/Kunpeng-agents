import {
  externalClawRegistrationSchema,
  type ExternalClawRegistration,
  type ExternalClawRegistrationInput,
} from "@kunpeng/shared";

import type { AgentCapability } from "@kunpeng/core";

type ExternalCapabilityInput = ExternalClawRegistrationInput;

function toAgentCapability(input: ExternalClawRegistration): AgentCapability {
  return {
    id: input.id,
    canProduce: input.canProduce,
    canConsume: input.canConsume,
    reliability: input.reliability,
    adapter: {
      runtime: input.runtime,
      transport: input.transport,
      ...(input.endpoint ? { endpoint: input.endpoint } : {}),
      labels: input.labels,
      metadata: input.metadata,
    },
  };
}

export function createExternalClawCapability(input: ExternalCapabilityInput): AgentCapability {
  return toAgentCapability(externalClawRegistrationSchema.parse(input));
}

export function createZeroClawCapability(
  input: Omit<ExternalCapabilityInput, "runtime" | "transport">,
): AgentCapability {
  return createExternalClawCapability({
    ...input,
    runtime: "zeroclaw",
    transport: "mcp",
    labels: ["zeroclaw", ...(input.labels ?? [])],
  });
}

export function createNanobotCapability(
  input: Omit<ExternalCapabilityInput, "runtime" | "transport">,
): AgentCapability {
  return createExternalClawCapability({
    ...input,
    runtime: "nanobot",
    transport: "bridge-ws",
    labels: ["nanobot", ...(input.labels ?? [])],
  });
}

export function createOpenClawCapability(
  input: Omit<ExternalCapabilityInput, "runtime" | "transport">,
): AgentCapability {
  return createExternalClawCapability({
    ...input,
    runtime: "openclaw",
    transport: "mcp",
    labels: ["openclaw", ...(input.labels ?? [])],
  });
}
