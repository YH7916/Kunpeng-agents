import { EventEmitter } from "node:events";

import { describe, expect, it, vi } from "vitest";
import type { ArtifactNode } from "@kunpeng/core";

import { BridgeClawAdapter, createInterviewCopilotBridgeMapper } from "./bridge-claw.js";
import type { InterviewCopilotBridgeEvent } from "./bridge-claw.js";

class FakeSocket extends EventEmitter {
  public sent: string[] = [];
  public closed = false;

  send(payload: string): void {
    this.sent.push(payload);
  }

  close(): void {
    this.closed = true;
  }
}

describe("BridgeClawAdapter", () => {
  it("sends auth on bridge open and reports mapped artifacts", async () => {
    const socket = new FakeSocket();
    const reportArtifact = vi.fn();
    const disconnect = vi.fn();

    const adapter = new BridgeClawAdapter<InterviewCopilotBridgeEvent>({
      bridgeUrl: "ws://127.0.0.1:18820",
      authToken: "secret",
      reporter: { reportArtifact, disconnect },
      socketFactory: () => socket as never,
      mapMessage: createInterviewCopilotBridgeMapper("nanobot-gateway"),
    });

    await adapter.start();
    socket.emit("open");
    socket.emit(
      "message",
      Buffer.from(
        JSON.stringify({
          type: "message",
          id: "msg-1",
          sender: "user-1",
          content: "hello",
          timestamp: 123,
        }),
      ),
    );

    expect(socket.sent[0]).toContain('"type":"auth"');
    expect(reportArtifact).toHaveBeenCalledTimes(1);
    expect(reportArtifact.mock.calls[0]?.[0].type).toBe("bridge.message");

    adapter.stop();
    expect(disconnect).toHaveBeenCalled();
    expect(socket.closed).toBe(true);
  });

  it("maps bridge status updates into approved artifacts", () => {
    const mapper = createInterviewCopilotBridgeMapper("nanobot-gateway");
    const artifact = mapper({
      type: "status",
      status: "connected",
    }) as ArtifactNode | null;

    expect(artifact?.type).toBe("bridge.status");
    expect(artifact?.status).toBe("approved");
  });
});
