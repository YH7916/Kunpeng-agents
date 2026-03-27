#!/usr/bin/env tsx
import { KunpengCoordinator } from "../packages/core/src/coordination/index.js";

console.log("🦅 Kunpeng 动态协调演示\n");

const coordinator = new KunpengCoordinator();

console.log("📝 注册 Agents...");
coordinator.registerAgent({
  id: "researcher",
  canProduce: ["research_report", "data_analysis"],
  canConsume: ["query"],
  reliability: 0.9,
});

coordinator.registerAgent({
  id: "writer",
  canProduce: ["draft", "article"],
  canConsume: ["research_report", "outline"],
  reliability: 0.85,
});

coordinator.registerAgent({
  id: "reviewer",
  canProduce: ["review", "feedback"],
  canConsume: ["draft", "article"],
  reliability: 0.8,
});

console.log("✓ 已注册 3 个 Agents\n");

console.log("🐟 Kun Form — 分散探索");
coordinator.addArtifact({
  id: "query-001",
  type: "query",
  producer: "user",
  dependencies: [],
  status: "approved",
});

let broadcast = coordinator.tick({
  reworkOpen: 0,
  externalActionPending: false,
});

console.log(`   形态: ${broadcast.currentForm}`);
console.log(`   领翼: ${broadcast.leadWing || "无"}\n`);

coordinator.addArtifact({
  id: "report-001",
  type: "research_report",
  producer: "researcher",
  dependencies: ["query-001"],
  status: "approved",
});

coordinator.addArtifact({
  id: "draft-001",
  type: "draft",
  producer: "writer",
  dependencies: ["report-001"],
  status: "approved",
});

broadcast = coordinator.tick({
  reworkOpen: 1,
  externalActionPending: false,
});

console.log("⚡ 压力上升，形变触发");
console.log(`   形态: ${broadcast.currentForm}`);
console.log(`   领翼: ${broadcast.leadWing || "无"}`);

if (broadcast.leadWing) {
  const leadSignal = broadcast.signals.find((s) => s.agentId === broadcast.leadWing);
  if (leadSignal) {
    console.log(`   原因: ${leadSignal.reason}`);
    console.log(`   中心性: ${leadSignal.centrality}`);
  }
}

console.log("\n🦅 Peng Form — 阵型涌现");
console.log("   协调信号:");
for (const signal of broadcast.signals) {
  if (signal.centrality > 0 || signal.pressure > 0) {
    console.log(`   - ${signal.agentId}: 中心性=${signal.centrality}, 压力=${signal.pressure}`);
  }
}

console.log("\n✓ 动态协调运行成功！");
console.log("✓ 无硬编码角色，无固定工作流");
console.log("✓ 领翼从依赖图中自然涌现");
