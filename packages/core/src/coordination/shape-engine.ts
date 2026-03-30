import type { AgentId, Artifact, ArtifactEdge, Mode } from "@kunpeng/shared";
import type { ModeSignals } from "./mode-machine.js";

export interface CoordinationFocus {
  kind: "actor" | "artifact";
  target: string;
  reason: string;
}

export interface ShapeHint {
  agentId: AgentId;
  action: string;
  priority: number;
}

export interface ShapeDirective {
  mode: Mode;
  priority: "explore" | "converge" | "archive";
  preferredActor: AgentId;
  contextPolicy: "local" | "compressed" | "frozen";
  focus?: CoordinationFocus;
  hints: ShapeHint[];
}

export interface ShapeEngineInput {
  mode: Mode;
  artifacts: Artifact[];
  edges: ArtifactEdge[];
  signals: ModeSignals;
}

function hasRejectedSpec(artifacts: Artifact[]): boolean {
  return artifacts.some((artifact) => artifact.type === "spec" && artifact.status === "rejected");
}

export class ShapeEngine {
  public evaluate(input: ShapeEngineInput): ShapeDirective {
    if (input.mode === "roost") {
      return {
        mode: "roost",
        priority: "archive",
        preferredActor: "archivist",
        contextPolicy: "frozen",
        focus: {
          kind: "actor",
          target: "archivist",
          reason: "系统已经进入归巢阶段，优先冻结结果并生成可回放摘要。",
        },
        hints: [
          { agentId: "archivist", action: "write-summary", priority: 4.2 },
        ],
      };
    }

    if (input.mode === "peng" && hasRejectedSpec(input.artifacts)) {
      return {
        mode: "peng",
        priority: "converge",
        preferredActor: "composer",
        contextPolicy: "compressed",
        focus: {
          kind: "actor",
          target: "composer",
          reason: "Peng 下遇到返工压力时，系统优先返修关键工件而不是继续分散探索。",
        },
        hints: [
          { agentId: "composer", action: "revise-spec", priority: 4.6 },
          { agentId: "critic", action: "review-spec", priority: 3.8 },
        ],
      };
    }

    if (input.mode === "peng" && input.signals.externalActionPending) {
      return {
        mode: "peng",
        priority: "converge",
        preferredActor: "envoy",
        contextPolicy: "compressed",
        focus: {
          kind: "actor",
          target: "envoy",
          reason: "外部动作窗口已打开，系统收缩到对外交付路径。",
        },
        hints: [
          { agentId: "envoy", action: "prepare-publish", priority: 4.8 },
          { agentId: "composer", action: "compress-context", priority: 3.4 },
        ],
      };
    }

    if (input.mode === "peng") {
      return {
        mode: "peng",
        priority: "converge",
        preferredActor: "composer",
        contextPolicy: "compressed",
        focus: {
          kind: "artifact",
          target: input.artifacts.at(-1)?.type ?? "artifact",
          reason: "系统进入收束协同，优先压缩关键路径上的最新工件。",
        },
        hints: [
          { agentId: "composer", action: "compress-context", priority: 3.6 },
          { agentId: "critic", action: "review-spec", priority: 3.1 },
        ],
      };
    }

    return {
      mode: "kun",
      priority: "explore",
      preferredActor: "scout",
      contextPolicy: "local",
      focus: {
        kind: "actor",
        target: "scout",
        reason: "Kun 阶段先补齐线索与上下文，再让更多执行节点参与。",
      },
      hints: [
        { agentId: "scout", action: "gather-context", priority: 3.7 },
        { agentId: "composer", action: "create-brief", priority: 2.8 },
      ],
    };
  }
}
