import type { CoordinationBroadcast, LeadElectionResult } from "../../../../packages/core/src/index.js";
import { green, yellow } from "./colors.js";

export function formatForm(form: "kun" | "peng" | "roost"): string {
  const icons = { kun: "🐟", peng: "🦅", roost: "🏠" };
  const names = {
    kun: "Kun (分散探索)",
    peng: "Peng (收束协同)",
    roost: "Roost (归巢沉淀)",
  };
  return `${icons[form]} ${names[form]}`;
}

export function formatAgentEvaluation(
  evaluation: LeadElectionResult["evaluations"][0],
  isCoordinationFocus: boolean
): string {
  const badge = isCoordinationFocus ? yellow(" [协调焦点]") : "";
  const id = evaluation.agentId.padEnd(20);
  const score = `得分: ${evaluation.score.toFixed(1)}`;
  const reasons = evaluation.reasons.length > 0 ? ` (${evaluation.reasons.join(", ")})` : "";
  return `  ${green("✓")} ${id} ${score}${reasons}${badge}`;
}

export function formatCoordinationFocus(leadWing?: CoordinationBroadcast["leadWing"]): string {
  if (!leadWing) {
    return "协调焦点: 无单点焦点，系统保持分散协同";
  }

  const primaryReason = leadWing.reasons[0] ?? "关键路径上出现了新的协同中心";
  return `协调焦点: ${leadWing.agentId} (${primaryReason})`;
}

export function formatCoordinationHints(
  suggestedActions: CoordinationBroadcast["suggestedActions"],
): string[] {
  return suggestedActions.map((action, index) => {
    return `协调提示 ${index + 1}: ${action.agentId} -> ${action.action} (优先级 ${action.priority.toFixed(1)})`;
  });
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
