export interface AgentCapability {
  id: string;
  canProduce: string[];
  canConsume: string[];
  reliability: number;
}

export interface RegisteredAgent {
  capability: AgentCapability;
  registeredAt: string;
}
