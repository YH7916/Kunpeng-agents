#!/usr/bin/env tsx
import { KunpengAgentClient } from "../../packages/agent-client/src/client.js";

const wechatAgent = new KunpengAgentClient("ws://localhost:8080", {
  id: "wechat-agent",
  canProduce: ["wechat_message"],
  canConsume: ["response"],
  reliability: 0.9,
});

wechatAgent.onCoordinationUpdate((broadcast) => {
  console.log(`[微信] 形态: ${broadcast.currentForm}, 领翼: ${broadcast.leadWing || "无"}`);

  if (broadcast.leadWing === "wechat-agent") {
    console.log("[微信] 我是领翼！");
  }
});

// 模拟收到用户消息
setTimeout(() => {
  wechatAgent.reportArtifact({
    id: "msg-001",
    type: "wechat_message",
    producer: "wechat-agent",
    dependencies: [],
    status: "approved",
  });
  console.log("[微信] 报告工件: wechat_message");
}, 2000);
