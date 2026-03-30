import { KunpengCoordinator, type AgentCapability, type ArtifactNode } from "@kunpeng/core";
import { WebSocketServer, WebSocket } from "ws";
import type { CoordinationEnvelope } from "@kunpeng/shared";

import { describeCoordinationShift } from "./coordination-log.js";
import { buildCoordinationEnvelope } from "./coordination-envelope.js";

interface Message {
  type: "register" | "unregister" | "artifact";
  capability?: AgentCapability;
  agentId?: string;
  artifact?: ArtifactNode;
}

export class CoordinationServer {
  private coordinator = new KunpengCoordinator();
  private connections = new Set<WebSocket>();
  private connectedAgents = new Map<string, WebSocket>();
  private tickInterval: NodeJS.Timeout | undefined;
  private wss: WebSocketServer | undefined;
  private lastBroadcast: ReturnType<KunpengCoordinator["tick"]> | null = null;
  private lastEnvelope: CoordinationEnvelope | null = null;

  start(port: number): void {
    this.wss = new WebSocketServer({ port });

    this.wss.on("connection", (ws) => {
      console.log("新执行节点连接");
      this.connections.add(ws);

      if (this.lastEnvelope) {
        ws.send(JSON.stringify(this.lastEnvelope));
      }

      ws.on("message", (data) => {
        try {
          const msg: Message = JSON.parse(data.toString());
          this.handleMessage(ws, msg);
        } catch (err) {
          console.error("消息解析失败:", err);
        }
      });

      ws.on("close", () => {
        console.log("执行节点断开连接");
        this.connections.delete(ws);
        for (const [agentId, socket] of this.connectedAgents.entries()) {
          if (socket === ws) {
            this.connectedAgents.delete(agentId);
          }
        }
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
          console.log(`✓ 执行节点注册: ${msg.capability.id}`);
        }
        break;

      case "artifact":
        if (msg.artifact) {
          this.coordinator.addArtifact(msg.artifact);
          console.log(`✓ 工件流入: ${msg.artifact.type} <- ${msg.artifact.producer}`);
        }
        break;

      case "unregister":
        if (msg.agentId) {
          this.coordinator.unregisterAgent(msg.agentId);
          this.connectedAgents.delete(msg.agentId);
          console.log(`✓ 执行节点注销: ${msg.agentId}`);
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

      for (const line of describeCoordinationShift(this.lastBroadcast, broadcast)) {
        console.log(line);
      }
      this.lastBroadcast = broadcast;

      const envelope = buildCoordinationEnvelope(broadcast, {
        connectedAgents: this.connectedAgents.size,
        observers: Math.max(this.connections.size - this.connectedAgents.size, 0),
        artifacts: this.coordinator.getArtifactNodes().slice(-10).map((artifact) => ({
          id: artifact.id,
          type: artifact.type,
          producer: artifact.producer,
          status: artifact.status,
          payload: artifact.payload ?? {},
        })),
      });
      this.lastEnvelope = envelope;

      this.broadcastToAll(envelope);
    }, 1000);
  }

  private broadcastToAll(msg: any): void {
    const data = JSON.stringify(msg);
    for (const ws of this.connections.values()) {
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

    this.connections.clear();
    this.connectedAgents.clear();
    this.wss?.close();
    this.wss = undefined;
  }
}
