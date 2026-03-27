import type { AgentCapability, RegisteredAgent } from "./agent-capability.js";
import { DependencyGraph, type ArtifactNode } from "./dependency-graph.js";
import { LeadWingElector, type CoordinationSignal, type PressureSignals } from "./lead-wing-elector.js";

export interface CoordinationBroadcast {
  currentForm: "kun" | "peng" | "roost";
  leadWing?: string | undefined;
  signals: CoordinationSignal[];
  suggestedActions: SuggestedAction[];
}

export interface SuggestedAction {
  agentId: string;
  action: string;
  priority: number;
}

export class KunpengCoordinator {
  private agents = new Map<string, RegisteredAgent>();
  private graph = new DependencyGraph();
  private elector = new LeadWingElector();
  private currentForm: "kun" | "peng" | "roost" = "kun";
  private currentLeadWing?: string | undefined;

  registerAgent(capability: AgentCapability): void {
    this.agents.set(capability.id, {
      capability,
      registeredAt: new Date().toISOString(),
    });
  }

  unregisterAgent(id: string): void {
    this.agents.delete(id);
  }

  addArtifact(artifact: ArtifactNode): void {
    this.graph.addArtifact(artifact);
  }

  tick(pressure: PressureSignals): CoordinationBroadcast {
    // 计算每个 agent 的中心性
    const centralities = new Map<string, number>();
    for (const [id] of this.agents) {
      centralities.set(id, this.graph.getCentrality(id));
    }

    // 评选领翼
    const agentList = Array.from(this.agents.values()).map((a) => ({
      id: a.capability.id,
      reliability: a.capability.reliability,
    }));

    const signals = this.elector.evaluate(agentList, centralities, pressure);
    const leadCandidate = signals.find((s) => s.shouldBeLeadWing);

    // 更新形态
    this.updateForm(pressure, leadCandidate);

    return {
      currentForm: this.currentForm,
      leadWing: this.currentLeadWing,
      signals,
      suggestedActions: this.suggestActions(signals),
    };
  }

  private updateForm(pressure: PressureSignals, leadCandidate?: CoordinationSignal): void {
    if (this.currentForm === "kun" && leadCandidate) {
      this.currentForm = "peng";
      this.currentLeadWing = leadCandidate.agentId;
    } else if (this.currentForm === "peng" && !pressure.externalActionPending) {
      this.currentForm = "roost";
      this.currentLeadWing = undefined;
    }
  }

  private suggestActions(signals: CoordinationSignal[]): SuggestedAction[] {
    return signals
      .filter((s) => s.centrality > 0 || s.pressure > 0)
      .map((s) => ({
        agentId: s.agentId,
        action: "continue",
        priority: s.centrality + s.pressure,
      }));
  }
}
