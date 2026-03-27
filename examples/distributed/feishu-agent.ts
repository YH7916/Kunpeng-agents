#!/usr/bin/env tsx
import { KunpengAgentClient } from "../../packages/agent-client/src/client.js";

const feishuAgent = new KunpengAgentClient("ws://localhost:8080", {
  id: "feishu-agent",
  canProduce: ["document"],
  canConsume: ["analysis"],
  reliability: 0.85,
});

feishuAgent.onCoordinationUpdate((broadcast) => {
  console.log(`[飞书] 形态: ${broadcast.currentForm}, 领翼: ${broadcast.leadWing || "无"}`);
});

setTimeout(() => {
  feishuAgent.reportArtifact({
    id: "doc-001",
    type: "document",
    producer: "feishu-agent",
    dependencies: ["analysis-001"],
    status: "approved",
  });
  console.log("[飞书] 报告工件: document");
}, 6000);
