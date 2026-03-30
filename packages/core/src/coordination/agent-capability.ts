import type { ExternalClawDescriptor } from "@kunpeng/shared";

export interface AgentCapability {
  id: string;
  canProduce: string[];
  canConsume: string[];
  reliability: number;
  adapter?: ExternalClawDescriptor;
}

export interface RegisteredAgent {
  capability: AgentCapability;
  registeredAt: string;
}
