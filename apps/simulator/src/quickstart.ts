import { KunpengEngine } from "@kunpeng/core";

// ─── helpers ───────────────────────────────────────────────────────────────

const dim = (s: string) => `\x1b[2m${s}\x1b[0m`;
const bold = (s: string) => `\x1b[1m${s}\x1b[0m`;
const green = (s: string) => `\x1b[32m${s}\x1b[0m`;
const blue = (s: string) => `\x1b[34m${s}\x1b[0m`;
const yellow = (s: string) => `\x1b[33m${s}\x1b[0m`;

const MODE_LABEL: Record<string, string> = {
  kun: green("🐟 Kun"),
  peng: blue("🦅 Peng"),
  roost: yellow("🏠 Roost"),
};

// ─── run ───────────────────────────────────────────────────────────────────

console.log(bold("\nKunpeng — agents don't chat. Artifacts flow. Leadership emerges.\n"));

const engine = new KunpengEngine();

const replay = engine.runIdea("Create a landing page for an AI coding assistant", {
  publishTargetKey: "local-demo",
  stopBeforeManualApproval: true,
});

// ─── print timeline ────────────────────────────────────────────────────────

console.log(bold("Timeline\n") + "─".repeat(60));

for (const entry of replay.timeline.slice(0, 15)) {
  console.log(`  ${dim(entry.actor.padEnd(10))}  ${entry.summary}`);
}

if (replay.timeline.length > 15) {
  console.log(dim(`  ... ${replay.timeline.length - 15} more events`));
}

// ─── mode journey ─────────────────────────────────────────────────────────

console.log("\n" + bold("Mode journey\n") + "─".repeat(60));
const journey = replay.modeJourney.map((m) => MODE_LABEL[m] ?? m).join(" → ");
console.log(`  ${journey}`);

// ─── lead wing history ────────────────────────────────────────────────────

if (replay.leadHistory.length > 0) {
  console.log("\n" + bold("Lead Wing elections\n") + "─".repeat(60));
  for (const lead of replay.leadHistory) {
    const reasons = lead.reasons.join(", ");
    console.log(`  ${blue("→")} ${bold(lead.agentId)}  ${dim(`score: ${lead.score.toFixed(2)}`)}`);
    console.log(`     ${dim(reasons)}`);
  }
}

// ─── artifact summary ─────────────────────────────────────────────────────

const byType: Record<string, number> = {};
for (const a of replay.artifacts) {
  byType[a.type] = (byType[a.type] ?? 0) + 1;
}

console.log("\n" + bold("Artifacts produced\n") + "─".repeat(60));
for (const [type, count] of Object.entries(byType)) {
  console.log(`  ${count}x ${type}`);
}

console.log("\n" + dim(`Final mode: ${replay.run.mode}`) + "\n");
