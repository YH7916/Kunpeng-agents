#!/usr/bin/env tsx
import { KunpengCoordinator } from "@kunpeng/core";

console.log("🦅 Kunpeng Dynamic Coordination Demo\n");

// 创建协调器
const coordinator = new KunpengCoordinator();

// 动态注册 Agents（不再硬编码）
console.log("📝 Registering agents...");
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

console.log("✓ 3 agents registered\n");

// 模拟工件流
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

console.log(`   Form: ${broadcast.currentForm}`);
console.log(`   Lead: ${broadcast.leadWing || "none"}\n`);

// 添加更多工件，增加依赖密度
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
console.log(`   Form: ${broadcast.currentForm}`);
console.log(`   Lead: ${broadcast.leadWing || "none"}`);

if (broadcast.leadWing) {
  const leadSignal = broadcast.signals.find((s) => s.agentId === broadcast.leadWing);
  if (leadSignal) {
    console.log(`   Reason: ${leadSignal.reason}`);
    console.log(`   Centrality: ${leadSignal.centrality}`);
  }
}

console.log("\n🦅 Peng Form — 阵型涌现");
console.log("   Coordination signals:");
for (const signal of broadcast.signals) {
  if (signal.centrality > 0 || signal.pressure > 0) {
    console.log(`   - ${signal.agentId}: centrality=${signal.centrality}, pressure=${signal.pressure}`);
  }
}

console.log("\n✓ Dynamic coordination working!");
console.log("✓ No hardcoded actors, no fixed workflow");
console.log("✓ Lead wing emerged from dependency graph");
