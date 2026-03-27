import { KunpengCoordinator } from "@kunpeng/core";

// 示例：注册两个 OpenClaw Agents
const coordinator = new KunpengCoordinator();

coordinator.registerAgent({
  id: "openclaw-researcher",
  canProduce: ["research_report", "data_analysis"],
  canConsume: ["research_query"],
  reliability: 0.9,
});

coordinator.registerAgent({
  id: "openclaw-writer",
  canProduce: ["draft", "article"],
  canConsume: ["research_report", "outline"],
  reliability: 0.85,
});

// Agent 产出工件
coordinator.addArtifact({
  id: "query-001",
  type: "research_query",
  producer: "user",
  dependencies: [],
  status: "approved",
});

coordinator.addArtifact({
  id: "report-001",
  type: "research_report",
  producer: "openclaw-researcher",
  dependencies: ["query-001"],
  status: "approved",
});

// 每个 tick，获取协调信号
const broadcast = coordinator.tick({
  reworkOpen: 0,
  externalActionPending: false,
});

console.log("Current form:", broadcast.currentForm);
console.log("Lead wing:", broadcast.leadWing);
console.log("Signals:", broadcast.signals);
console.log("Suggested actions:", broadcast.suggestedActions);
