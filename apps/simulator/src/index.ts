import { InMemoryBlackboard, KunpengEngine } from "@kunpeng/core";
import { SqliteBlackboard } from "@kunpeng/core/sqlite";
import { createManualDecisionPayload } from "@kunpeng/shared";

type ManualDecision = "approved" | "rejected";

interface CliInput {
  dbPath?: string | undefined;
  decision?: ManualDecision | undefined;
  idea: string;
  publishTargetKey?: string | undefined;
  stopBeforeApproval: boolean;
}

function printSection(title: string): void {
  console.log(`\n${title}`);
  console.log("-".repeat(title.length));
}

function parseCli(argv: string[]): CliInput {
  const args = [...argv];
  let dbPath: string | undefined;
  let decision: ManualDecision | undefined;
  let publishTargetKey: string | undefined;
  let stopBeforeApproval = false;
  const ideaParts: string[] = [];

  while (args.length > 0) {
    const token = args.shift();

    if (!token || token === "--") {
      continue;
    }

    if (token === "--db") {
      dbPath = args.shift();
      continue;
    }

    if (token === "--target") {
      publishTargetKey = args.shift();
      continue;
    }

    if (token === "--await-approval") {
      stopBeforeApproval = true;
      continue;
    }

    if (token === "--approve") {
      decision = "approved";
      stopBeforeApproval = true;
      continue;
    }

    if (token === "--reject") {
      decision = "rejected";
      stopBeforeApproval = true;
      continue;
    }

    ideaParts.push(token);
  }

  return {
    idea: ideaParts.join(" ").trim(),
    dbPath,
    decision,
    publishTargetKey,
    stopBeforeApproval,
  };
}

function printReplay(replay: ReturnType<KunpengEngine["runIdea"]>): void {
  console.log("\n🦅 Kunpeng Transformation\n");
  console.log(`💡 ${replay.run.idea}\n`);

  // 按模式分组 timeline
  const kunEvents = replay.timeline.filter((e) => e.summary.includes("kun") || e.actor === "scout");
  const pengEvents = replay.timeline.filter((e) =>
    e.summary.includes("peng") || e.summary.includes("领翼") || e.actor === "composer" || e.actor === "critic"
  );
  const roostEvents = replay.timeline.filter((e) =>
    e.summary.includes("roost") || e.summary.includes("归档") || e.actor === "archivist"
  );

  if (kunEvents.length > 0) {
    console.log("🐟 Kun Form — 分散感知");
    console.log("├─ 各 agent 独立探索");
    console.log("├─ 工件在黑板上沉积");
    console.log("└─ 依赖关系尚未收紧\n");
  }

  const pengTransition = replay.timeline.find((e) => e.summary.includes("kun -> peng"));
  if (pengTransition) {
    console.log("⚡ 压力上升，形变触发");
    const leadPromotion = replay.timeline.find((e) => e.summary.includes("成为领翼"));
    if (leadPromotion) {
      const leadAgent = replay.leadHistory[0];
      console.log(`   └─ ${leadAgent?.agentId} 被推到依赖中心 (score: ${leadAgent?.score})\n`);
    }
  }

  if (pengEvents.length > 0) {
    console.log("🦅 Peng Form — 阵型涌现");
    const lead = replay.leadHistory[0];
    if (lead) {
      console.log(`├─ lead wing: ${lead.agentId}`);
      console.log(`│  └─ ${lead.reasons[0] || "处于依赖图中心"}`);
    }
    console.log("├─ 工件流向关键路径压缩");
    console.log("└─ 系统作为整体在飞行\n");
  }

  const roostTransition = replay.timeline.find((e) => e.summary.includes("peng -> roost"));
  if (roostTransition) {
    console.log("⚡ 任务完成，形态解散\n");
  }

  if (roostEvents.length > 0) {
    console.log("🏠 Roost Form — 归巢沉淀");
    console.log("├─ 领翼退场");
    console.log("├─ run 归档");
    console.log("└─ 系统恢复无中心状态\n");
  }

  console.log(`✓ 形变路径: ${replay.modeJourney.join(" → ")}`);
  console.log(`✓ 领翼历史: ${replay.leadHistory.map((l) => l.agentId).join(" → ") || "无"}`);
  console.log(`✓ 工件产出: ${replay.artifacts.filter((a) => a.status === "approved").length} 个\n`);
}

const cli = parseCli(process.argv.slice(2));
const idea =
  cli.idea ||
  "为 Kunpeng 写一条首发介绍，突出 artifact-first、多 Agent 群飞、Lead Wing 和 browser-assisted publish。";

const blackboard = cli.dbPath ? new SqliteBlackboard(cli.dbPath) : new InMemoryBlackboard();
const engine = new KunpengEngine({
  blackboard,
});

let replay = engine.runIdea(idea, {
  publishTargetKey: cli.publishTargetKey,
  stopBeforeManualApproval: cli.stopBeforeApproval,
});

if (cli.decision) {
  const publishAction = blackboard.getLatestArtifact(replay.run.id, "publish_action");

  if (!publishAction) {
    throw new Error("Expected publish_action to exist before applying a manual decision.");
  }

  const decision = blackboard.createArtifact({
    runId: replay.run.id,
    type: "decision",
    status: cli.decision,
    producer: "user",
    title: cli.decision === "approved" ? "Manual Approval" : "Manual Rejection",
    parents: [publishAction.id],
    payload: createManualDecisionPayload({
      verdict: cli.decision,
      reviewer: "simulator",
      notes:
        cli.decision === "approved"
          ? "Simulator auto-approved this run."
          : "Simulator auto-rejected this run.",
      targetArtifactId: publishAction.id,
    }),
  });
  blackboard.linkArtifacts(replay.run.id, publishAction.id, decision.id, "reviews");
  blackboard.recordEvent({
    runId: replay.run.id,
    type: "approval.recorded",
    actor: "user",
    artifactId: decision.id,
    payload: {
      verdict: cli.decision,
      reviewer: "simulator",
    },
  });
  replay = engine.finalizeManualDecision(replay.run.id);
}

if (blackboard instanceof SqliteBlackboard) {
  console.log(`SQLite: ${blackboard.getFilePath()}`);
}

printReplay(replay);

if (blackboard instanceof SqliteBlackboard) {
  blackboard.close();
}
