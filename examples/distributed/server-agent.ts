#!/usr/bin/env tsx
import { KunpengAgentClient } from "../../packages/agent-client/src/client.js";

const serverAgent = new KunpengAgentClient("ws://localhost:8080", {
  id: "server-agent",
  canProduce: ["analysis"],
  canConsume: ["wechat_message"],
  reliability: 0.95,
});

serverAgent.onCoordinationUpdate((broadcast) => {
  console.log(`[服务器] 形态: ${broadcast.currentForm}, 领翼: ${broadcast.leadWing || "无"}`);

  if (broadcast.leadWing === "server-agent") {
    console.log("[服务器] 我是领翼，开始协调...");
  }

  const mySignal = broadcast.signals.find((s) => s.agentId === "server-agent");
  if (mySignal && mySignal.centrality > 0) {
    console.log(`[服务器] 中心性: ${mySignal.centrality}`);
  }
});

setTimeout(() => {
  serverAgent.reportArtifact({
    id: "analysis-001",
    type: "analysis",
    producer: "server-agent",
    dependencies: ["msg-001"],
    status: "approved",
  });
  console.log("[服务器] 报告工件: analysis");
}, 4000);
