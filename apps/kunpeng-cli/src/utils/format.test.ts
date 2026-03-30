import { describe, expect, it } from "vitest";

import { formatAgentEvaluation, formatCoordinationFocus, formatCoordinationHints, formatForm } from "./format.js";

describe("CLI coordination wording", () => {
  it("describes Peng as a form transition instead of an emergent leader state", () => {
    expect(formatForm("peng")).toContain("收束协同");
    expect(formatForm("peng")).not.toContain("阵型涌现");
  });

  it("uses coordination focus wording instead of lead wing wording", () => {
    const text = formatCoordinationFocus({
      agentId: "composer",
      score: 4.2,
      reasons: ["关键路径开始收束"],
      promotedAt: "2026-03-30T00:00:00.000Z",
    });

    expect(text).toContain("协调焦点");
    expect(text).not.toContain("领翼");
  });

  it("marks focused evaluations without leader wording", () => {
    const line = formatAgentEvaluation(
      {
        agentId: "envoy",
        score: 4.8,
        breakdown: {
          dependencyCentrality: 1,
          crossDomainDegree: 1,
          externalIoWeight: 2.8,
          reworkPressure: 0,
          reliabilityScore: 0.9,
          churnPenalty: 0,
        },
        reasons: ["外部动作窗口已打开"],
      },
      true,
    );

    expect(line).toContain("[协调焦点]");
    expect(line).not.toContain("领翼");
  });

  it("renders coordination hints from suggested actions", () => {
    const lines = formatCoordinationHints([
      { agentId: "envoy", action: "prepare-publish", priority: 4.2 },
      { agentId: "composer", action: "compress-context", priority: 3.1 },
    ]);

    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("协调提示");
    expect(lines[0]).toContain("envoy");
  });
});
