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
  printSection("Run");
console.log(`Idea: ${replay.run.idea}`);
  console.log(`Publish target: ${replay.run.publishTargetKey}`);
  console.log(`Status: ${replay.run.status}`);
  console.log(`Mode journey: ${replay.modeJourney.join(" -> ")}`);
  console.log(
    `Lead history: ${
      replay.leadHistory.length > 0
        ? replay.leadHistory.map((lead) => `${lead.agentId}(${lead.score})`).join(" -> ")
        : "none"
    }`,
  );
  console.log(`Summary: ${replay.run.summary}`);

  printSection("Artifacts");
  for (const artifact of replay.artifacts) {
    console.log(
      `${artifact.type}@v${artifact.version} [${artifact.status}] by ${artifact.producer} - ${artifact.title}`,
    );
  }

  printSection("Timeline");
  for (const entry of replay.timeline) {
    console.log(`${entry.at} | ${entry.actor.padEnd(10)} | ${entry.summary}`);
  }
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
