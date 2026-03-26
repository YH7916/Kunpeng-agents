import type { GateId, Run, SystemEvent, Artifact, LeadWing, AgentId } from "@kunpeng/shared";

export type PlannedActionActor = AgentId | GateId;

export type PlannedActionKind =
  | "gather-context"
  | "create-brief"
  | "judge-brief"
  | "create-spec"
  | "judge-spec"
  | "review-spec"
  | "revise-spec"
  | "create-launch-pack"
  | "polish-launch-pack"
  | "check-launch-pack"
  | "prepare-publish"
  | "check-publish-action"
  | "write-summary";

export interface PlannedAction {
  actor: PlannedActionActor;
  kind: PlannedActionKind;
  reason: string;
  chosenByLead: boolean;
  targetArtifactId?: string;
}

export interface RoutingInput {
  run: Run;
  artifacts: Artifact[];
  events: SystemEvent[];
  scoutNotes: string[];
  activeLeadWing?: LeadWing | undefined;
}

interface CandidateAction {
  actor: PlannedActionActor;
  kind: PlannedActionKind;
  reason: string;
}

export class RoutingEngine {
  public planNextAction(input: RoutingInput): PlannedAction | null {
    if (input.run.status === "awaiting_approval" || input.run.status === "completed" || input.run.status === "failed") {
      return null;
    }

    const latest = (type: Artifact["type"]): Artifact | undefined =>
      input.artifacts.filter((artifact) => artifact.type === type).at(-1);

    const brief = latest("brief");
    const spec = latest("spec");
    const launchPack = latest("launch_pack");
    const publishAction = latest("publish_action");
    const runSummary = latest("run_summary");

    if (input.scoutNotes.length === 0) {
      return {
        actor: "scout",
        kind: "gather-context",
        reason: "Kun 阶段先补齐上下文，避免 Composer 在信息不足时过早收敛。",
        chosenByLead: false,
      };
    }

    if (!brief) {
      return {
        actor: "composer",
        kind: "create-brief",
        reason: "Scout 已经给出线索，下一步应该先把 idea 压缩成 brief。",
        chosenByLead: false,
      };
    }

    if (brief.status === "review_required") {
      return {
        actor: "judge",
        kind: "judge-brief",
        reason: "Brief 需要先通过结构校验，后续 spec 才不会建立在松散输入上。",
        chosenByLead: false,
        targetArtifactId: brief.id,
      };
    }

    if (!spec) {
      return {
        actor: "composer",
        kind: "create-spec",
        reason: "Brief 已经稳定，可以继续压成可执行 spec。",
        chosenByLead: false,
      };
    }

    if (spec.status === "review_required") {
      return {
        actor: "judge",
        kind: "judge-spec",
        reason: "Spec 先过 Judge，确保结构完整后再进入 Critic。",
        chosenByLead: false,
        targetArtifactId: spec.id,
      };
    }

    if (spec.status === "in_progress") {
      return {
        actor: "critic",
        kind: "review-spec",
        reason: "Spec 已通过结构校验，进入 Critic 做质量审查。",
        chosenByLead: false,
        targetArtifactId: spec.id,
      };
    }

    if (spec.status === "rejected") {
      return this.pickCandidate(
        [
          {
            actor: "scout",
            kind: "gather-context",
            reason: "默认会先回头补证据，避免在错误假设上继续加速。",
          },
          {
            actor: "composer",
            kind: "revise-spec",
            reason: "Composer 作为领翼时会直接优先返工，缩短 rejection loop。",
          },
        ],
        input.activeLeadWing,
      );
    }

    if (spec.status === "approved" && !launchPack) {
      return {
        actor: "composer",
        kind: "create-launch-pack",
        reason: "Spec 已稳定，开始收敛对外发布所需的 launch pack。",
        chosenByLead: false,
      };
    }

    if (launchPack?.status === "review_required") {
      return {
        actor: "gatekeeper",
        kind: "check-launch-pack",
        reason: "对外材料在出手前先过 Gatekeeper，保证边界和完整性。",
        chosenByLead: false,
        targetArtifactId: launchPack.id,
      };
    }

    if (launchPack?.status === "approved" && !publishAction) {
      const canPolish = launchPack.payload.polished !== true;

      return this.pickCandidate(
        canPolish
          ? [
              {
                actor: "composer",
                kind: "polish-launch-pack",
                reason: "没有领翼干预时，系统会先继续压缩叙事质量。",
              },
              {
                actor: "envoy",
                kind: "prepare-publish",
                reason: "Envoy 成为领翼后，会把可选润色让位给对外动作。",
              },
            ]
          : [
              {
                actor: "envoy",
                kind: "prepare-publish",
                reason: "Launch pack 已经足够稳定，进入浏览器辅助发布。",
              },
            ],
        input.activeLeadWing,
      );
    }

    if (publishAction?.status === "review_required") {
      return {
        actor: "gatekeeper",
        kind: "check-publish-action",
        reason: "发布动作必须在执行前固定过 Gatekeeper。",
        chosenByLead: false,
        targetArtifactId: publishAction.id,
      };
    }

    if (publishAction?.status === "approved" && !runSummary) {
      return {
        actor: "archivist",
        kind: "write-summary",
        reason: "外部动作已准备完成，Archivist 应该把本轮 run 收束成 replay 友好的 summary。",
        chosenByLead: false,
      };
    }

    return null;
  }

  private pickCandidate(candidates: CandidateAction[], activeLeadWing?: LeadWing): PlannedAction {
    const fallback = candidates[0];

    if (!fallback) {
      throw new Error("RoutingEngine received an empty candidate list.");
    }

    if (activeLeadWing) {
      const leadOwned = candidates.find((candidate) => candidate.actor === activeLeadWing.agentId);

      if (leadOwned) {
        return {
          ...leadOwned,
          chosenByLead: true,
        };
      }
    }

    return {
      ...fallback,
      chosenByLead: false,
    };
  }
}
