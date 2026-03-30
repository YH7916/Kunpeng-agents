import type { CoordinationBroadcast } from "@kunpeng/core";

function formatFormName(form: CoordinationBroadcast["currentForm"]): string {
  const labels = {
    kun: "Kun",
    peng: "Peng",
    roost: "Roost",
  } as const;

  return labels[form];
}

function formatSuggestions(
  broadcast: Partial<Pick<CoordinationBroadcast, "suggestedActions">>,
): string | null {
  const suggestions = broadcast.suggestedActions ?? [];

  if (suggestions.length === 0) {
    return null;
  }

  const summary = suggestions
    .slice(0, 2)
    .map((action) => `${action.agentId} -> ${action.action}`)
    .join(" | ");

  return `协调提示: ${summary}`;
}

export function describeCoordinationShift(
  previous: Pick<CoordinationBroadcast, "currentForm" | "leadWing" | "suggestedActions"> | null,
  next: Pick<CoordinationBroadcast, "currentForm" | "leadWing" | "suggestedActions">,
): string[] {
  const lines: string[] = [];

  if (!previous || previous.currentForm !== next.currentForm) {
    const from = previous ? formatFormName(previous.currentForm) : "Init";
    const to = formatFormName(next.currentForm);
    lines.push(`形态变化: ${from} -> ${to}`);
  }

  if (!previous || previous.leadWing?.agentId !== next.leadWing?.agentId) {
    if (next.leadWing) {
      const reason = next.leadWing.reasons[0] ?? "关键路径出现新的协调焦点";
      lines.push(`协调焦点: ${next.leadWing.agentId} (${reason})`);
    } else {
      lines.push("协调焦点: 系统回到分散协同");
    }
  }

  const suggestions = formatSuggestions(next);
  if (suggestions && (!previous || previous.currentForm !== next.currentForm)) {
    lines.push(suggestions);
  }

  return lines;
}
