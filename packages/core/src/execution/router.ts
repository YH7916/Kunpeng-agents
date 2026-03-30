import type { GateId, Run, SystemEvent, Artifact, AgentId } from "@kunpeng/shared";
import type { ShapeDirective } from "../coordination/shape-engine.js";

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
  shapedByForm: boolean;
  form: Run["mode"];
  targetArtifactId?: string;
}

export interface RoutingInput {
  run: Run;
  artifacts: Artifact[];
  events: SystemEvent[];
  scoutNotes: string[];
  shapeDirective?: ShapeDirective;
}

interface CandidateAction {
  actor: PlannedActionActor;
  kind: PlannedActionKind;
  reason: string;
  preferredModes?: Run["mode"][];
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
      return this.toAction(input.run.mode, {
        actor: "scout",
        kind: "gather-context",
        reason: "Kun 阶段先补齐上下文，避免 Composer 在信息不足时过早收敛。",
      });
    }

    if (!brief) {
      return this.toAction(input.run.mode, {
        actor: "composer",
        kind: "create-brief",
        reason: "Scout 已经给出线索，下一步应该先把 idea 压缩成 brief。",
      });
    }

    if (brief.status === "review_required") {
      return this.toAction(input.run.mode, {
        actor: "judge",
        kind: "judge-brief",
        reason: "Brief 需要先通过结构校验，后续 spec 才不会建立在松散输入上。",
        targetArtifactId: brief.id,
      });
    }

    if (!spec) {
      return this.toAction(input.run.mode, {
        actor: "composer",
        kind: "create-spec",
        reason: "Brief 已经稳定，可以继续压成可执行 spec。",
      });
    }

    if (spec.status === "review_required") {
      return this.toAction(input.run.mode, {
        actor: "judge",
        kind: "judge-spec",
        reason: "Spec 先过 Judge，确保结构完整后再进入 Critic。",
        targetArtifactId: spec.id,
      });
    }

    if (spec.status === "in_progress") {
      return this.toAction(input.run.mode, {
        actor: "critic",
        kind: "review-spec",
        reason: "Spec 已通过结构校验，进入 Critic 做质量审查。",
        targetArtifactId: spec.id,
      });
    }

    if (spec.status === "rejected") {
      return this.pickCandidate(
        [
          {
            actor: "scout",
            kind: "gather-context",
            reason: "默认会先回头补证据，避免在错误假设上继续加速。",
            preferredModes: ["kun"],
          },
          {
            actor: "composer",
            kind: "revise-spec",
            reason: "Peng 形态下系统开始收敛，直接返工关键工件以缩短 rejection loop。",
            preferredModes: ["peng", "roost"],
          },
        ],
        input.run.mode,
        input.shapeDirective,
      );
    }

    if (spec.status === "approved" && !launchPack) {
      return this.toAction(input.run.mode, {
        actor: "composer",
        kind: "create-launch-pack",
        reason: "Spec 已稳定，开始收敛对外发布所需的 launch pack。",
      });
    }

    if (launchPack?.status === "review_required") {
      return this.toAction(input.run.mode, {
        actor: "gatekeeper",
        kind: "check-launch-pack",
        reason: "对外材料在出手前先过 Gatekeeper，保证边界和完整性。",
        targetArtifactId: launchPack.id,
      });
    }

    if (launchPack?.status === "approved" && !publishAction) {
      const canPolish = launchPack.payload.polished !== true;

      return this.pickCandidate(
        canPolish
          ? [
              {
                actor: "composer",
                kind: "polish-launch-pack",
                reason: "Kun 形态下优先继续压缩叙事质量，再准备对外动作。",
                preferredModes: ["kun"],
              },
              {
                actor: "envoy",
                kind: "prepare-publish",
                reason: "Peng 形态下优先收缩关键路径，把可选润色让位给对外动作。",
                preferredModes: ["peng", "roost"],
              },
            ]
          : [
              {
                actor: "envoy",
                kind: "prepare-publish",
                reason: "Launch pack 已经足够稳定，进入浏览器辅助发布。",
              },
            ],
        input.run.mode,
        input.shapeDirective,
      );
    }

    if (publishAction?.status === "review_required") {
      return this.toAction(input.run.mode, {
        actor: "gatekeeper",
        kind: "check-publish-action",
        reason: "发布动作必须在执行前固定过 Gatekeeper。",
        targetArtifactId: publishAction.id,
      });
    }

    if (publishAction?.status === "approved" && !runSummary) {
      return this.toAction(input.run.mode, {
        actor: "archivist",
        kind: "write-summary",
        reason: "外部动作已准备完成，Archivist 应该把本轮 run 收束成 replay 友好的 summary。",
      });
    }

    return null;
  }

  private pickCandidate(
    candidates: CandidateAction[],
    mode: Run["mode"],
    shapeDirective?: ShapeDirective,
  ): PlannedAction {
    const fallback = candidates[0];

    if (!fallback) {
      throw new Error("RoutingEngine received an empty candidate list.");
    }

    const shapeOwned =
      shapeDirective &&
      candidates.find((candidate) => candidate.actor === shapeDirective.preferredActor);

    if (shapeOwned) {
      return this.toAction(shapeDirective.mode, shapeOwned, true);
    }

    const modeOwned = candidates.find((candidate) => candidate.preferredModes?.includes(mode));

    return this.toAction(mode, modeOwned ?? fallback, Boolean(modeOwned));
  }

  private toAction(
    form: Run["mode"],
    candidate: CandidateAction & { targetArtifactId?: string },
    shapedByForm = false,
  ): PlannedAction {
    return {
      actor: candidate.actor,
      kind: candidate.kind,
      reason: candidate.reason,
      shapedByForm,
      form,
      ...(candidate.targetArtifactId ? { targetArtifactId: candidate.targetArtifactId } : {}),
    };
  }
}
