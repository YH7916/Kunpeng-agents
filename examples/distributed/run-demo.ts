#!/usr/bin/env tsx
import { KunpengCoordinator } from "../../packages/core/src/coordination/index.js";
import { KunpengAgentClient } from "../../packages/agent-client/src/index.js";
import { WebSocketServer, WebSocket } from "ws";

const serverUrl = "ws://localhost:8080";

class DemoCoordinationServer {
  private coordinator = new KunpengCoordinator();
  private connectedAgents = new Map<string, WebSocket>();
  private wss: WebSocketServer | undefined;
  private tickInterval: NodeJS.Timeout | undefined;
  private producedArtifacts = new Set<string>();

  start(port: number): void {
    this.wss = new WebSocketServer({ port });

    this.wss.on("connection", (ws) => {
      ws.on("message", (data) => {
        const msg = JSON.parse(data.toString()) as {
          type: "register" | "unregister" | "artifact";
          agentId?: string;
          capability?: Parameters<KunpengCoordinator["registerAgent"]>[0];
          artifact?: Parameters<KunpengCoordinator["addArtifact"]>[0];
        };

        if (msg.type === "register" && msg.capability) {
          this.coordinator.registerAgent(msg.capability);
          this.connectedAgents.set(msg.capability.id, ws);
        }

        if (msg.type === "unregister" && msg.agentId) {
          this.connectedAgents.delete(msg.agentId);
          this.coordinator.unregisterAgent(msg.agentId);
        }

        if (msg.type === "artifact" && msg.artifact) {
          this.producedArtifacts.add(msg.artifact.type);
          this.coordinator.addArtifact(msg.artifact);
        }
      });
    });

    this.tickInterval = setInterval(() => {
      const broadcast = this.coordinator.tick({
        reworkOpen: 0,
        externalActionPending:
          this.producedArtifacts.has("analysis") && !this.producedArtifacts.has("document"),
      });

      const payload = JSON.stringify({ type: "coordination", payload: broadcast });
      for (const ws of this.connectedAgents.values()) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(payload);
        }
      }
    }, 1000);
  }

  stop(): void {
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = undefined;
    }

    for (const ws of this.connectedAgents.values()) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    }

    this.connectedAgents.clear();
    this.wss?.close();
    this.wss = undefined;
  }
}

const server = new DemoCoordinationServer();

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main(): Promise<void> {
  server.start(8080);

  const wechatAgent = new KunpengAgentClient(serverUrl, {
    id: "wechat-agent",
    canProduce: ["wechat_message"],
    canConsume: ["response"],
    reliability: 0.9,
  });

  const serverAgent = new KunpengAgentClient(serverUrl, {
    id: "server-agent",
    canProduce: ["analysis"],
    canConsume: ["wechat_message"],
    reliability: 0.95,
  });

  const feishuAgent = new KunpengAgentClient(serverUrl, {
    id: "feishu-agent",
    canProduce: ["document"],
    canConsume: ["analysis"],
    reliability: 0.85,
  });

  const agents = [wechatAgent, serverAgent, feishuAgent];

  for (const [label, agentId] of [
    ["微信", "wechat-agent"],
    ["服务器", "server-agent"],
    ["飞书", "feishu-agent"],
  ] as const) {
    const client = agents.find((agent) => {
      return (
        (agentId === "wechat-agent" && agent === wechatAgent) ||
        (agentId === "server-agent" && agent === serverAgent) ||
        (agentId === "feishu-agent" && agent === feishuAgent)
      );
    });

    client?.onCoordinationUpdate((broadcast) => {
      const leadWing = broadcast.leadWing ?? "无";
      const signal = broadcast.signals.find((item) => item.agentId === agentId);
      const suffix = signal ? `, 中心性: ${signal.centrality}` : "";
      console.log(`[${label}] 形态: ${broadcast.currentForm}, 领翼: ${leadWing}${suffix}`);
    });
  }

  await delay(1500);
  wechatAgent.reportArtifact({
    id: "msg-001",
    type: "wechat_message",
    producer: "wechat-agent",
    dependencies: [],
    status: "approved",
  });
  console.log("[微信] 报告工件: wechat_message");

  await delay(1500);
  serverAgent.reportArtifact({
    id: "analysis-001",
    type: "analysis",
    producer: "server-agent",
    dependencies: ["msg-001"],
    status: "approved",
  });
  console.log("[服务器] 报告工件: analysis");

  await delay(1500);
  feishuAgent.reportArtifact({
    id: "doc-001",
    type: "document",
    producer: "feishu-agent",
    dependencies: ["analysis-001"],
    status: "approved",
  });
  console.log("[飞书] 报告工件: document");

  await delay(3000);

  for (const agent of agents) {
    agent.disconnect();
  }
  server.stop();
}

main().catch((error) => {
  console.error(error);
  server.stop();
  process.exit(1);
});
