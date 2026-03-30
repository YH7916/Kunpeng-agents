import type { ArtifactNode, AgentCapability } from "@kunpeng/core";
import { WebSocket } from "ws";

import { KunpengAgentClient } from "./client.js";

export interface ArtifactReporter {
  reportArtifact(artifact: ArtifactNode): void;
  disconnect(): void;
}

export type BridgeMessageMapper<TMessage extends object> = (
  message: TMessage,
) => ArtifactNode | ArtifactNode[] | null;

export interface WebSocketLike {
  on(event: string, listener: (...args: any[]) => void): this;
  send(data: string): void;
  close(): void;
}

export interface BridgeClawAdapterOptions<TMessage extends object> {
  bridgeUrl: string;
  authToken?: string;
  reporter: ArtifactReporter;
  mapMessage: BridgeMessageMapper<TMessage>;
  socketFactory?: (url: string) => WebSocketLike;
}

function ensureArray<T>(value: T | T[] | null): T[] {
  if (!value) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

export interface InterviewCopilotBridgeEvent {
  type: "message" | "status" | "qr" | "error";
  id?: string;
  sender?: string;
  content?: string;
  status?: string;
  qr?: string;
  error?: string;
  timestamp?: number;
}

export function createInterviewCopilotBridgeMapper(
  clawId: string,
): BridgeMessageMapper<InterviewCopilotBridgeEvent> {
  return (message): ArtifactNode | null => {
    const base = {
      producer: clawId,
      dependencies: [] as string[],
    };

    switch (message.type) {
      case "message":
        return {
          ...base,
          id: message.id ?? `${clawId}-message-${message.timestamp ?? Date.now()}`,
          type: "bridge.message",
          status: "approved",
          payload: {
            sender: message.sender,
            content: message.content,
            timestamp: message.timestamp,
          },
        };
      case "status":
        return {
          ...base,
          id: `${clawId}-status-${message.status ?? "unknown"}`,
          type: "bridge.status",
          status: "approved",
          payload: {
            status: message.status,
          },
        };
      case "qr":
        return {
          ...base,
          id: `${clawId}-qr`,
          type: "bridge.qr",
          status: "pending",
          payload: {
            qr: message.qr,
          },
        };
      case "error":
        return {
          ...base,
          id: `${clawId}-error-${Date.now()}`,
          type: "bridge.error",
          status: "rejected",
          payload: {
            error: message.error,
          },
        };
      default:
        return null;
    }
  };
}

export class BridgeClawAdapter<TMessage extends object> {
  private socket: WebSocketLike | null = null;

  public constructor(private readonly options: BridgeClawAdapterOptions<TMessage>) {}

  public async start(): Promise<void> {
    const socketFactory =
      this.options.socketFactory ??
      ((url: string) => new WebSocket(url) as unknown as WebSocketLike);

    this.socket = socketFactory(this.options.bridgeUrl);

    this.socket.on("open", () => {
      if (this.options.authToken) {
        this.socket?.send(JSON.stringify({ type: "auth", token: this.options.authToken }));
      }
    });

    this.socket.on("message", (data) => {
      const raw = typeof data === "string" ? data : data.toString();
      const parsed = JSON.parse(raw) as TMessage;
      const artifacts = ensureArray(this.options.mapMessage(parsed));

      for (const artifact of artifacts) {
        this.options.reporter.reportArtifact(artifact);
      }
    });
  }

  public stop(): void {
    this.options.reporter.disconnect();
    this.socket?.close();
  }
}

export function createKunpengReporter(serverUrl: string, capability: AgentCapability): ArtifactReporter {
  return new KunpengAgentClient(serverUrl, capability);
}
