import type { CoordinationSignal } from "../../../../packages/core/src/index.js";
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

export function formatAgentSignal(
  signal: CoordinationSignal,
  isLeadWing: boolean
): string {
  const badge = isLeadWing ? yellow(" [领翼]") : "";
  const id = signal.agentId.padEnd(20);
  const centrality = `中心性: ${signal.centrality.toFixed(1)}`;
  const pressure = `压力: ${signal.pressure.toFixed(1)}`;
  return `  ${green("✓")} ${id} ${centrality}  ${pressure}${badge}`;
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
