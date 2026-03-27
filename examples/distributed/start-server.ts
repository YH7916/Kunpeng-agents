#!/usr/bin/env tsx
import { KunpengCoordinator } from "../../packages/core/src/coordination/index.js";
import { WebSocketServer, WebSocket } from "ws";

class CoordinationServer {
  private coordinator = new KunpengCoordinator();
  private connectedAgents = new Map<string, WebSocket>();

  start(port: number): void {
    const wss = new WebSocketServer({ port });

    wss.on("connection", (ws) => {
      console.log("新 Agent 连接");

      ws.on("message", (data) => {
        try {
          const msg = JSON.parse(data.toString());
          this.handleMessage(ws, msg);
        } catch (err) {
          console.error("消息解析失败:", err);
        }
      });
    });

    setInterval(() => {
      const broadcast = this.coordinator.tick({
        reworkOpen: 0,
        externalActionPending: false,
      });

      const data = JSON.stringify({ type: "coordination", payload: broadcast });
      for (const ws of this.connectedAgents.values()) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(data);
        }
      }
    }, 1000);

    console.log(`🦅 Kunpeng Coordination Server 运行在 :${port}\n`);
  }

  private handleMessage(ws: WebSocket, msg: any): void {
    switch (msg.type) {
      case "register":
        if (msg.capability) {
          this.coordinator.registerAgent(msg.capability);
          this.connectedAgents.set(msg.capability.id, ws);
          console.log(`✓ Agent 注册: ${msg.capability.id}`);
        }
        break;

      case "artifact":
        if (msg.artifact) {
          this.coordinator.addArtifact(msg.artifact);
          console.log(`✓ 工件添加: ${msg.artifact.type} by ${msg.artifact.producer}`);
        }
        break;
    }
  }
}

const server = new CoordinationServer();
server.start(8080);
