import { WebSocket } from "ws";
import type { AgentCapability, ArtifactNode, CoordinationBroadcast } from "@kunpeng/core";

export class KunpengAgentClient {
  private ws: WebSocket;
  private agentId: string;
  private onCoordination?: (broadcast: CoordinationBroadcast) => void;

  constructor(serverUrl: string, capability: AgentCapability) {
    this.agentId = capability.id;
    this.ws = new WebSocket(serverUrl);

    this.ws.on("open", () => {
      this.send({ type: "register", capability });
      console.log(`[${this.agentId}] 已连接到协调服务器`);
    });

    this.ws.on("message", (data) => {
      const msg = JSON.parse(data.toString());
      if (msg.type === "coordination" && this.onCoordination) {
        this.onCoordination(msg.payload);
      }
    });

    this.ws.on("close", () => {
      console.log(`[${this.agentId}] 与协调服务器断开连接`);
    });
  }

  reportArtifact(artifact: ArtifactNode): void {
    this.send({ type: "artifact", artifact });
  }

  onCoordinationUpdate(handler: (broadcast: CoordinationBroadcast) => void): void {
    this.onCoordination = handler;
  }

  disconnect(): void {
    this.send({ type: "unregister", agentId: this.agentId });
    this.ws.close();
  }

  private send(msg: any): void {
    this.ws.send(JSON.stringify(msg));
  }
}
