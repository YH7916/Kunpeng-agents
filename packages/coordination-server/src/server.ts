import { KunpengCoordinator, type AgentCapability, type ArtifactNode } from "@kunpeng/core";
import { WebSocketServer, WebSocket } from "ws";

interface Message {
  type: "register" | "unregister" | "artifact";
  capability?: AgentCapability;
  agentId?: string;
  artifact?: ArtifactNode;
}

export class CoordinationServer {
  private coordinator = new KunpengCoordinator();
  private connectedAgents = new Map<string, WebSocket>();
  private tickInterval: NodeJS.Timeout | undefined;
  private wss: WebSocketServer | undefined;

  start(port: number): void {
    this.wss = new WebSocketServer({ port });

    this.wss.on("connection", (ws) => {
      console.log("新 Agent 连接");

      ws.on("message", (data) => {
        try {
          const msg: Message = JSON.parse(data.toString());
          this.handleMessage(ws, msg);
        } catch (err) {
          console.error("消息解析失败:", err);
        }
      });

      ws.on("close", () => {
        console.log("Agent 断开连接");
      });
    });

    this.startTicking();
    console.log(`🦅 Kunpeng Coordination Server 运行在 :${port}`);
  }

  private handleMessage(ws: WebSocket, msg: Message): void {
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

      case "unregister":
        if (msg.agentId) {
          this.coordinator.unregisterAgent(msg.agentId);
          this.connectedAgents.delete(msg.agentId);
          console.log(`✓ Agent 注销: ${msg.agentId}`);
        }
        break;
    }
  }

  private startTicking(): void {
    this.tickInterval = setInterval(() => {
      const broadcast = this.coordinator.tick({
        reworkOpen: 0,
        externalActionPending: false,
      });

      this.broadcastToAll({
        type: "coordination",
        payload: broadcast,
      });
    }, 1000);
  }

  private broadcastToAll(msg: any): void {
    const data = JSON.stringify(msg);
    for (const ws of this.connectedAgents.values()) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(data);
      }
    }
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
