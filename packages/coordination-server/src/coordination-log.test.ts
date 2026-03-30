import { describe, expect, it } from "vitest";

import { describeCoordinationShift } from "./coordination-log.js";

describe("describeCoordinationShift", () => {
  it("announces form changes and coordination focus without leader wording", () => {
    const lines = describeCoordinationShift(
      {
        currentForm: "kun",
        leadWing: undefined,
        suggestedActions: [],
      },
      {
        currentForm: "peng",
        leadWing: {
          agentId: "composer",
          score: 4.4,
          reasons: ["关键路径收束"],
          promotedAt: "2026-03-30T00:00:00.000Z",
        },
        suggestedActions: [],
      },
    );

    expect(lines.some((line) => line.includes("形态变化"))).toBe(true);
    expect(lines.some((line) => line.includes("协调焦点"))).toBe(true);
    expect(lines.join("\n")).not.toContain("领翼");
  });
});
