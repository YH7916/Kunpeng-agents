import type { LeadElectionResult } from "../../../../packages/core/src/index.js";
import { green, yellow } from "./colors.js";

export function formatForm(form: "kun" | "peng" | "roost"): string {
  const icons = { kun: "🐟", peng: "🦅", roost: "🏠" };
  const names = {
    kun: "Kun (分散探索)",
    peng: "Peng (阵型涌现)",
    roost: "Roost (归巢)",
  };
  return `${icons[form]} ${names[form]}`;
}

export function formatAgentEvaluation(
  evaluation: LeadElectionResult["evaluations"][0],
  isLeadWing: boolean
): string {
  const badge = isLeadWing ? yellow(" [领翼]") : "";
  const id = evaluation.agentId.padEnd(20);
  const score = `得分: ${evaluation.score.toFixed(1)}`;
  const reasons = evaluation.reasons.length > 0 ? ` (${evaluation.reasons.join(", ")})` : "";
  return `  ${green("✓")} ${id} ${score}${reasons}${badge}`;
}

export function formatTimestamp(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hour = String(now.getHours()).padStart(2, "0");
  const minute = String(now.getMinutes()).padStart(2, "0");
  const second = String(now.getSeconds()).padStart(2, "0");
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}
