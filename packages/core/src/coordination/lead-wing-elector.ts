export interface CoordinationSignal {
  agentId: string;
  centrality: number;
  pressure: number;
  shouldBeLeadWing: boolean;
  reason: string;
}

export interface PressureSignals {
  reworkOpen: number;
  externalActionPending: boolean;
}

export class LeadWingElector {
  private readonly threshold = 3.0;

  evaluate(
    agents: { id: string; reliability: number }[],
    centralities: Map<string, number>,
    pressure: PressureSignals,
  ): CoordinationSignal[] {
    return agents.map((agent) => {
      const centrality = centralities.get(agent.id) || 0;
      const agentPressure = this.calculatePressure(agent.id, pressure);
      const score = centrality + agentPressure + agent.reliability;

      return {
        agentId: agent.id,
        centrality,
        pressure: agentPressure,
        shouldBeLeadWing: score > this.threshold,
        reason: this.explainScore(centrality, agentPressure),
      };
    });
  }

  private calculatePressure(agentId: string, pressure: PressureSignals): number {
    let score = 0;
    if (pressure.reworkOpen > 0) score += 1.5;
    if (pressure.externalActionPending) score += 2.0;
    return score;
  }

  private explainScore(centrality: number, pressure: number): string {
    if (pressure >= 2.0) return "外部动作压力高";
    if (centrality >= 2.0) return "处于依赖图中心";
    return "综合得分最高";
  }
}
