import { describe, expect, it } from "vitest";

import { renderDashboard } from "./app.js";

describe("renderDashboard", () => {
  it("renders both Task Desk and Console surfaces", () => {
    const html = renderDashboard();

    expect(html).toContain("任务台");
    expect(html).toContain("控制台");
  });

  it("surfaces form transitions and coordination hints in the product shell", () => {
    const html = renderDashboard();

    expect(html).toContain("形态变化");
    expect(html).toContain("协调提示");
    expect(html).toContain("工件流");
    expect(html).toContain("桥接工件");
  });
});
