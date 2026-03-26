import {
  createPublishActionPayload,
  launchPackPayloadSchema,
  resolvePublishActionPayload,
  resolveLaunchPackPayload,
  type Artifact,
} from "@kunpeng/shared";

import type { PlannedAction } from "../engines/routing-engine.js";
import type { Blackboard } from "../runtime/blackboard.js";
import { finalizeApprovedRun } from "../services/run-finalizer.js";

interface ActorExecutionInput {
  blackboard: Blackboard;
  runId: string;
  action: PlannedAction;
}

function mustGetLatestArtifact(
  blackboard: Blackboard,
  runId: string,
  type: Artifact["type"],
): Artifact {
  const artifact = blackboard.getLatestArtifact(runId, type);

  if (!artifact) {
    throw new Error(`Expected artifact ${type} to exist before continuing.`);
  }

  return artifact;
}

function readString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function readStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function trimIdea(idea: string): string {
  return idea.length > 36 ? `${idea.slice(0, 36)}...` : idea;
}

function validateRequiredString(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function validateRequiredStringArray(value: unknown, minLength = 1): boolean {
  return readStringArray(value).length >= minLength;
}

export function executePlannedAction(input: ActorExecutionInput): void {
  const { action } = input;

  switch (action.kind) {
    case "gather-context":
      executeScout(input);
      return;
    case "create-brief":
      createBrief(input);
      return;
    case "judge-brief":
      judgeBrief(input);
      return;
    case "create-spec":
    case "revise-spec":
      createSpec(input);
      return;
    case "judge-spec":
      judgeSpec(input);
      return;
    case "review-spec":
      reviewSpec(input);
      return;
    case "create-launch-pack":
      createLaunchPack(input);
      return;
    case "polish-launch-pack":
      polishLaunchPack(input);
      return;
    case "check-launch-pack":
      checkLaunchPack(input);
      return;
    case "prepare-publish":
      preparePublish(input);
      return;
    case "check-publish-action":
      checkPublishAction(input);
      return;
    case "write-summary":
      writeSummary(input);
      return;
    default:
      throw new Error(`Unsupported action kind: ${JSON.stringify(action)}`);
  }
}

function executeScout({ blackboard, runId, action }: ActorExecutionInput): void {
  const run = blackboard.getRun(runId);
  const note = `围绕“${trimIdea(run.idea)}”，建议突出 thesis、差异点、最小 workflow、领翼切换和可回放演示。`;

  blackboard.recordEvent({
    runId,
    type: "action.executed",
    actor: "scout",
    payload: {
      kind: action.kind,
      note,
    },
  });
}

function createBrief({ blackboard, runId, action }: ActorExecutionInput): void {
  const run = blackboard.getRun(runId);
  const ideaArtifact = mustGetLatestArtifact(blackboard, runId, "idea");
  const scoutNotes = blackboard.getScoutNotes(runId);

  const brief = blackboard.createArtifact({
    runId,
    type: "brief",
    status: "review_required",
    producer: "composer",
    title: "Workflow Brief",
    parents: [ideaArtifact.id],
    payload: {
      summary: `把“${trimIdea(run.idea)}”收束成一个可解释、可回放的最小 Kunpeng 演示。`,
      audience: "对多 Agent 协作、可观测性和 AI runtime 感兴趣的开发者",
      promise: "不让 agent 闲聊，让 artifact 流动；不写死中枢，让领翼在压力中涌现。",
      constraints: [
        "只做一条窄 workflow",
        "浏览器动作仅做辅助预填",
        "所有对外动作都走固定 gate",
      ],
      scoutNotes,
    },
  });

  blackboard.linkArtifacts(runId, ideaArtifact.id, brief.id, "derives");
  blackboard.recordEvent({
    runId,
    type: "action.executed",
    actor: "composer",
    artifactId: brief.id,
    payload: {
      kind: action.kind,
      artifactType: "brief",
      note: "Composer 将 idea 压缩为可执行 brief。",
    },
  });
}

function judgeBrief({ blackboard, runId, action }: ActorExecutionInput): void {
  const brief = blackboard.getArtifact(action.targetArtifactId ?? mustGetLatestArtifact(blackboard, runId, "brief").id);
  const passed =
    validateRequiredString(brief.payload.summary) &&
    validateRequiredString(brief.payload.audience) &&
    validateRequiredString(brief.payload.promise);

  blackboard.recordEvent({
    runId,
    type: "gate.checked",
    actor: "judge",
    artifactId: brief.id,
    payload: {
      gateName: "judge",
      result: passed ? "approved" : "rejected",
      reason: passed ? "Brief 的目标、受众和承诺都完整。" : "Brief 缺少最小结构字段。",
    },
  });

  blackboard.updateArtifact(
    brief.id,
    {
      status: passed ? "approved" : "rejected",
    },
    "judge",
  );

  blackboard.recordEvent({
    runId,
    type: "action.executed",
    actor: "judge",
    artifactId: brief.id,
    payload: {
      kind: action.kind,
      result: passed ? "approved" : "rejected",
    },
  });
}

function createSpec({ blackboard, runId, action }: ActorExecutionInput): void {
  const run = blackboard.getRun(runId);
  const brief = mustGetLatestArtifact(blackboard, runId, "brief");
  const previousSpec = blackboard.getLatestArtifact(runId, "spec");
  const latestCritique = blackboard.getLatestArtifact(runId, "critique");
  const scoutNotes = blackboard.getScoutNotes(runId);

  const parents =
    action.kind === "revise-spec" && previousSpec
      ? [previousSpec.id, latestCritique?.id ?? brief.id]
      : [brief.id];

  const spec = blackboard.createArtifact({
    runId,
    type: "spec",
    status: "review_required",
    producer: "composer",
    title: action.kind === "revise-spec" ? "Revised Launch Spec" : "Launch Spec",
    parents,
    payload: {
      objective: "证明 Kunpeng 的领翼机制会真实改变调度，而不只是 UI 换皮。",
      narrative:
        action.kind === "revise-spec"
          ? "在被 Critic 打回后，补上发布叙事、风险护栏和 demo 顺序，让 workflow 能真正对外表达。"
          : "先用最小 workflow 验证 artifact-first 和 emergent lead 是否成立。",
      deliverables: [
        "brief",
        "spec",
        "critique",
        "launch_pack",
        "publish_action",
        "run_summary",
      ],
      channel: "browser-assisted publish",
      successSignal: "用户能在 15 秒内看懂 Kun -> Peng -> Roost 和 Lead Wing 切换。",
      guardrails: [
        "只预填浏览器，不自动提交",
        "领翼只能改调度，不能绕过治理",
        "所有重要切换都进入 replay",
      ],
      scoutNotes,
      critiqueIncorporated: latestCritique
        ? readStringArray(latestCritique.payload.requestedChanges)
        : [],
      sourceBrief: readString(brief.payload.summary, run.summary),
      revisionStrategy:
        action.kind === "revise-spec" ? "incorporated critique" : "first-pass draft",
    },
  });

  if (action.kind === "revise-spec" && previousSpec) {
    blackboard.linkArtifacts(runId, previousSpec.id, spec.id, "derives");
  } else {
    blackboard.linkArtifacts(runId, brief.id, spec.id, "derives");
  }

  if (latestCritique && action.kind === "revise-spec") {
    blackboard.linkArtifacts(runId, latestCritique.id, spec.id, "reviews");
  }

  blackboard.recordEvent({
    runId,
    type: "action.executed",
    actor: "composer",
    artifactId: spec.id,
    payload: {
      kind: action.kind,
      artifactType: "spec",
    },
  });
}

function judgeSpec({ blackboard, runId, action }: ActorExecutionInput): void {
  const spec = blackboard.getArtifact(action.targetArtifactId ?? mustGetLatestArtifact(blackboard, runId, "spec").id);
  const passed =
    validateRequiredString(spec.payload.objective) &&
    validateRequiredString(spec.payload.narrative) &&
    validateRequiredString(spec.payload.channel) &&
    validateRequiredStringArray(spec.payload.deliverables, 3) &&
    validateRequiredStringArray(spec.payload.guardrails, 2);

  blackboard.recordEvent({
    runId,
    type: "gate.checked",
    actor: "judge",
    artifactId: spec.id,
    payload: {
      gateName: "judge",
      result: passed ? "approved" : "rejected",
      reason: passed ? "Spec 的目标、交付物和护栏都完整。" : "Spec 缺少执行必需字段。",
    },
  });

  blackboard.updateArtifact(
    spec.id,
    {
      status: passed ? "in_progress" : "rejected",
    },
    "judge",
  );

  blackboard.recordEvent({
    runId,
    type: "action.executed",
    actor: "judge",
    artifactId: spec.id,
    payload: {
      kind: action.kind,
      result: passed ? "approved" : "rejected",
    },
  });
}

function reviewSpec({ blackboard, runId, action }: ActorExecutionInput): void {
  const spec = mustGetLatestArtifact(blackboard, runId, "spec");
  const rejected = spec.version === 1;

  const critique = blackboard.createArtifact({
    runId,
    type: "critique",
    status: rejected ? "rejected" : "approved",
    producer: "critic",
    title: rejected ? "Critical Gaps" : "Spec Approved",
    parents: [spec.id],
    payload: {
      verdict: rejected ? "rejected" : "approved",
      highlights: rejected
        ? [
            "Spec 讲清了 thesis，但还没有把对外发布叙事压到足够简洁。",
            "发布阶段的风险护栏还不够显式，无法直接进入 browser-assisted publish。",
          ]
        : [
            "修订版已经补上发布叙事、护栏和 demo 顺序。",
            "可以继续收敛 launch pack 并准备对外动作。",
          ],
      requestedChanges: rejected
        ? [
            "补上 15 秒可讲清的发布叙事",
            "显式写出浏览器辅助发布的安全边界",
            "说明领翼切换如何改变下一步调度",
          ]
        : [],
      summary: rejected ? "先返工再推进。" : "准许进入发布准备。",
    },
  });

  blackboard.linkArtifacts(runId, spec.id, critique.id, "reviews");
  blackboard.updateArtifact(
    spec.id,
    {
      status: rejected ? "rejected" : "approved",
    },
    "critic",
  );

  blackboard.recordEvent({
    runId,
    type: "action.executed",
    actor: "critic",
    artifactId: critique.id,
    payload: {
      kind: action.kind,
      verdict: rejected ? "rejected" : "approved",
    },
  });
}

function createLaunchPack({ blackboard, runId, action }: ActorExecutionInput): void {
  const spec = mustGetLatestArtifact(blackboard, runId, "spec");

  const launchPack = blackboard.createArtifact({
    runId,
    type: "launch_pack",
    status: "review_required",
    producer: "composer",
    title: "Launch Pack",
    parents: [spec.id],
    payload: launchPackPayloadSchema.parse({
      heroLine: "Kunpeng 把多 Agent 协作从闲聊，收束成可解释的 artifact 流。",
      supportLines: [
        "Kun 负责分散探索，Peng 负责强收敛，Roost 负责沉淀回放。",
        "Lead Wing 不是固定职位，而是依赖压力下的临时协调中心。",
      ],
      publishDraft:
        "Kunpeng 是一个 artifact-first 的群飞式多 Agent 系统：平时分散探索，压力上升时自动涌现领翼，对外动作完成后再归巢沉淀。",
      checklist: [
        "突出 artifact-first thesis",
        "解释 Kun / Peng / Roost",
        "说明领翼为什么出现、为什么退场",
      ],
      polished: false,
    }),
  });

  blackboard.linkArtifacts(runId, spec.id, launchPack.id, "derives");
  blackboard.recordEvent({
    runId,
    type: "action.executed",
    actor: "composer",
    artifactId: launchPack.id,
    payload: {
      kind: action.kind,
      artifactType: "launch_pack",
    },
  });
}

function polishLaunchPack({ blackboard, runId, action }: ActorExecutionInput): void {
  const currentLaunchPack = mustGetLatestArtifact(blackboard, runId, "launch_pack");

  const polished = blackboard.createArtifact({
    runId,
    type: "launch_pack",
    status: "review_required",
    producer: "composer",
    title: "Polished Launch Pack",
    parents: [currentLaunchPack.id],
    payload: launchPackPayloadSchema.parse({
      heroLine: "Kunpeng 让多 Agent 以 artifact 流协作，并让领翼在压力中自然涌现。",
      supportLines: [
        "它不是 AI 公司模拟器，而是可观测、可回放的 flock control plane。",
        "固定治理不动，动态变化的只有协调权和优先级。",
      ],
      publishDraft:
        "Kunpeng 用黑板工件流代替 agent 闲聊，用 Kun / Peng / Roost 约束组织形态，再让 Lead Wing 在依赖压力和外部动作临近时临时出现。",
      checklist: [
        "突出 artifact-first thesis",
        "强调 emergent lead 不是固定身份",
        "说明 browser-assisted publish 只做预填",
      ],
      polished: true,
    }),
  });

  blackboard.linkArtifacts(runId, currentLaunchPack.id, polished.id, "derives");
  blackboard.recordEvent({
    runId,
    type: "action.executed",
    actor: "composer",
    artifactId: polished.id,
    payload: {
      kind: action.kind,
      artifactType: "launch_pack",
    },
  });
}

function checkLaunchPack({ blackboard, runId, action }: ActorExecutionInput): void {
  const launchPack = blackboard.getArtifact(
    action.targetArtifactId ?? mustGetLatestArtifact(blackboard, runId, "launch_pack").id,
  );
  const passed = (() => {
    try {
      resolveLaunchPackPayload(launchPack.payload);
      return true;
    } catch {
      return false;
    }
  })();

  blackboard.recordEvent({
    runId,
    type: "gate.checked",
    actor: "gatekeeper",
    artifactId: launchPack.id,
    payload: {
      gateName: "gatekeeper",
      result: passed ? "approved" : "rejected",
      reason: passed
        ? "Launch pack 具备完整文案和显式边界。"
        : "Launch pack 仍缺少对外表达所需字段。",
    },
  });

  blackboard.updateArtifact(
    launchPack.id,
    {
      status: passed ? "approved" : "rejected",
    },
    "gatekeeper",
  );

  blackboard.recordEvent({
    runId,
    type: "action.executed",
    actor: "gatekeeper",
    artifactId: launchPack.id,
    payload: {
      kind: action.kind,
      result: passed ? "approved" : "rejected",
    },
  });
}

function preparePublish({ blackboard, runId, action }: ActorExecutionInput): void {
  const run = blackboard.getRun(runId);
  const launchPack = mustGetLatestArtifact(blackboard, runId, "launch_pack");
  const copyPreview = resolveLaunchPackPayload(launchPack.payload).publishDraft;

  const publishAction = blackboard.createArtifact({
    runId,
    type: "publish_action",
    status: "review_required",
    producer: "envoy",
    title: "Browser-Assisted Publish",
    parents: [launchPack.id],
    payload: createPublishActionPayload({
      targetKey: run.publishTargetKey,
      copyPreview,
    }),
  });

  blackboard.linkArtifacts(runId, launchPack.id, publishAction.id, "publishes");
  blackboard.recordEvent({
    runId,
    type: "action.executed",
    actor: "envoy",
    artifactId: publishAction.id,
    payload: {
      kind: action.kind,
      artifactType: "publish_action",
    },
  });
}

function checkPublishAction({ blackboard, runId, action }: ActorExecutionInput): void {
  const publishAction = blackboard.getArtifact(
    action.targetArtifactId ?? mustGetLatestArtifact(blackboard, runId, "publish_action").id,
  );
  const payload = resolvePublishActionPayload({
    payload: publishAction.payload,
    targetKey: blackboard.getRun(runId).publishTargetKey,
  });
  const passed =
    payload.mode === "prefill-only" &&
    validateRequiredString(payload.destination) &&
    validateRequiredString(payload.targetKey) &&
    validateRequiredString(payload.destinationPath) &&
    validateRequiredString(payload.titleSelector) &&
    validateRequiredString(payload.bodySelector) &&
    validateRequiredStringArray(payload.steps, 3);

  blackboard.recordEvent({
    runId,
    type: "gate.checked",
    actor: "gatekeeper",
    artifactId: publishAction.id,
    payload: {
      gateName: "gatekeeper",
      result: passed ? "approved" : "rejected",
      reason: passed
        ? "Publish action 只做预填，且保留人工确认。"
        : "Publish action 超出边界或缺少执行步骤。",
    },
  });

  blackboard.updateArtifact(
    publishAction.id,
    {
      status: passed ? "approved" : "rejected",
    },
    "gatekeeper",
  );

  blackboard.recordEvent({
    runId,
    type: "action.executed",
    actor: "gatekeeper",
    artifactId: publishAction.id,
    payload: {
      kind: action.kind,
      result: passed ? "approved" : "rejected",
    },
  });
}

function writeSummary({ blackboard, runId, action }: ActorExecutionInput): void {
  const publishAction = mustGetLatestArtifact(blackboard, runId, "publish_action");
  const events = blackboard.listEvents(runId);
  const modeJourney = events
    .filter((event) => event.type === "mode.changed")
    .map((event) => readString(event.payload.to))
    .filter((value): value is string => Boolean(value));
  const leadJourney = events
    .filter((event) => event.type === "lead.promoted")
    .map((event) => readString(event.payload.agentId))
    .filter((value): value is string => Boolean(value));
  const summaryText = `本轮 run 从 Kun 出发，经过 ${modeJourney.join(" -> ") || "Kun"}，最终用 ${leadJourney.join(" -> ") || "无显式领翼"} 推进到 browser-assisted publish。`;

  finalizeApprovedRun(blackboard, runId, publishAction.id, summaryText);
}
