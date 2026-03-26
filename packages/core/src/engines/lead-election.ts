import {
  AGENT_IDS,
  type AgentId,
  type Artifact,
  type ArtifactEdge,
  type LeadEvaluation,
  type LeadWing,
  type Mode,
} from "@kunpeng/shared";

export interface LeadElectionInput {
  mode: Mode;
  artifacts: Artifact[];
  edges: ArtifactEdge[];
  activeLeadWing?: LeadWing | undefined;
  tick: number;
  reworkOpen: number;
  externalActionPending: boolean;
}

export interface LeadTransition {
  kind: "promote" | "switch" | "demote";
  reason: string;
  previousLead?: LeadWing;
  nextLead?: LeadWing;
}

export interface LeadElectionResult {
  evaluations: LeadEvaluation[];
  nextLead?: LeadWing;
  transition?: LeadTransition;
}

const reliabilityByAgent: Record<AgentId, number> = {
  scout: 0.7,
  composer: 1,
  critic: 0.85,
  envoy: 0.9,
  archivist: 0.65,
};

export class LeadElectionEngine {
  private readonly promotionThreshold = 3.1;
  private readonly switchDelta = 0.8;
  private readonly minHoldTicks = 2;
  private readonly cooldownTicks = 2;
  private lastChangeTick = 0;
  private readonly cooldownUntil: Partial<Record<AgentId, number>> = {};

  public evaluate(input: LeadElectionInput): LeadElectionResult {
    const evaluations = this.buildEvaluations(input);
    const best = evaluations[0];

    if (input.mode !== "peng") {
      if (!input.activeLeadWing) {
        return {
          evaluations,
        };
      }

      return {
        evaluations,
        transition: {
          kind: "demote",
          previousLead: input.activeLeadWing,
          reason: "系统已离开 Peng，领翼自然退场。",
        },
      };
    }

    if (!best || best.score < this.promotionThreshold) {
      if (input.activeLeadWing) {
        const current = evaluations.find(
          (evaluation) => evaluation.agentId === input.activeLeadWing?.agentId,
        );

        return {
          evaluations,
          nextLead: current
            ? this.toLeadWing(current, input.activeLeadWing.promotedAt)
            : input.activeLeadWing,
        };
      }

      return {
        evaluations,
      };
    }

    if (!input.activeLeadWing) {
      const nextLead = this.toLeadWing(best);
      this.lastChangeTick = input.tick;

      return {
        evaluations,
        nextLead,
        transition: {
          kind: "promote",
          nextLead,
          reason: best.reasons[0] ?? "Composite score crossed the promotion threshold.",
        },
      };
    }

    const currentEvaluation =
      evaluations.find((evaluation) => evaluation.agentId === input.activeLeadWing?.agentId) ??
      best;

    if (best.agentId === input.activeLeadWing.agentId) {
      return {
        evaluations,
        nextLead: this.toLeadWing(best, input.activeLeadWing.promotedAt),
      };
    }

    const coolingUntil = this.cooldownUntil[best.agentId] ?? 0;
    const canSwitch =
      input.tick - this.lastChangeTick >= this.minHoldTicks &&
      input.tick >= coolingUntil &&
      best.score - currentEvaluation.score >= this.switchDelta;

    if (!canSwitch) {
      return {
        evaluations,
        nextLead: this.toLeadWing(currentEvaluation, input.activeLeadWing.promotedAt),
      };
    }

    this.cooldownUntil[input.activeLeadWing.agentId] = input.tick + this.cooldownTicks;
    this.lastChangeTick = input.tick;

    const nextLead = this.toLeadWing(best);

    return {
      evaluations,
      nextLead,
        transition: {
          kind: "switch",
          previousLead: input.activeLeadWing,
          nextLead,
          reason: best.reasons[0] ?? "A stronger lead candidate emerged in Peng mode.",
        },
      };
  }

  private buildEvaluations(input: LeadElectionInput): LeadEvaluation[] {
    return [...AGENT_IDS]
      .map((agentId) => this.scoreAgent(agentId, input))
      .sort((left, right) => right.score - left.score);
  }

  private scoreAgent(agentId: AgentId, input: LeadElectionInput): LeadEvaluation {
    const producedArtifacts = input.artifacts.filter((artifact) => artifact.producer === agentId);
    const linkedEdges = input.edges.filter((edge) =>
      producedArtifacts.some(
        (artifact) => artifact.id === edge.fromArtifactId || artifact.id === edge.toArtifactId,
      ),
    );
    const domainCount = new Set(producedArtifacts.map((artifact) => artifact.type)).size;

    const dependencyCentrality = Number((linkedEdges.length * 0.65).toFixed(2));
    const crossDomainDegree = Number((domainCount * 0.75).toFixed(2));
    const externalIoWeight = Number(this.scoreExternalIo(agentId, input.externalActionPending));
    const reworkPressure = Number(this.scoreRework(agentId, input.reworkOpen));
    const reliabilityScore = reliabilityByAgent[agentId];
    const churnPenalty = Number(
      (input.activeLeadWing && input.activeLeadWing.agentId !== agentId ? 0.35 : 0).toFixed(2),
    );

    const score = Number(
      (
        dependencyCentrality +
        crossDomainDegree +
        externalIoWeight +
        reworkPressure +
        reliabilityScore -
        churnPenalty
      ).toFixed(2)
    );

    return {
      agentId,
      score,
      breakdown: {
        dependencyCentrality,
        crossDomainDegree,
        externalIoWeight,
        reworkPressure,
        reliabilityScore,
        churnPenalty,
      },
      reasons: this.buildReasons({
        agentId,
        dependencyCentrality,
        crossDomainDegree,
        externalIoWeight,
        reworkPressure,
      }),
    };
  }

  private scoreExternalIo(agentId: AgentId, externalActionPending: boolean): string {
    if (!externalActionPending) {
      return agentId === "scout" ? "0.3" : "0.1";
    }

    if (agentId === "envoy") {
      return "2.8";
    }

    if (agentId === "composer") {
      return "1.2";
    }

    return "0.2";
  }

  private scoreRework(agentId: AgentId, reworkOpen: number): string {
    if (reworkOpen === 0) {
      return "0";
    }

    if (agentId === "composer") {
      return "1.8";
    }

    if (agentId === "critic") {
      return "1.1";
    }

    if (agentId === "scout") {
      return "0.9";
    }

    return "0.2";
  }

  private buildReasons(input: {
    agentId: AgentId;
    dependencyCentrality: number;
    crossDomainDegree: number;
    externalIoWeight: number;
    reworkPressure: number;
  }): string[] {
    const reasons: string[] = [];

    if (input.reworkPressure >= 1.5) {
      reasons.push("返工压力集中在 Composer，直接修复关键工件最能缩短路径。");
    }

    if (input.externalIoWeight >= 2.5) {
      reasons.push("外部发布窗口已打开，Envoy 对外动作权重最高。");
    }

    if (input.dependencyCentrality >= 1.3) {
      reasons.push("它连接了最多关键工件，处于当前依赖图中心。");
    }

    if (input.crossDomainDegree >= 1.5) {
      reasons.push("它同时触达多个工件域，跨域连接度更高。");
    }

    if (reasons.length === 0) {
      reasons.push(`${input.agentId} 的综合得分当前最高，并且没有触发抖动保护。`);
    }

    return reasons;
  }

  private toLeadWing(evaluation: LeadEvaluation, promotedAt = new Date().toISOString()): LeadWing {
    return {
      agentId: evaluation.agentId,
      score: evaluation.score,
      reasons: evaluation.reasons,
      promotedAt,
    };
  }
}
