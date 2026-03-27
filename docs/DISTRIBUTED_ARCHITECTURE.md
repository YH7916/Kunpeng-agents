# Kunpeng 分布式协调架构

## 当前状态

现在的 `KunpengCoordinator` 是**单进程内存协调器**：

```typescript
const coordinator = new KunpengCoordinator();
coordinator.registerAgent({ id: "local-agent", ... });
```

所有 Agent 必须在同一个进程里。

---

## 目标架构

支持**跨进程、跨机器、跨服务**的 Agent 协调：

```
┌─────────────────────────────────────────────┐
│         Kunpeng Coordination Server         │
│  (中心协调节点，维护依赖图和领翼评选)        │
└─────────────────────────────────────────────┘
           ↓ WebSocket/HTTP ↓
    ┌──────┴──────┬──────────┴──────┬─────────┐
    │             │                 │         │
┌───▼────┐  ┌────▼─────┐  ┌────────▼───┐  ┌──▼──────┐
│ 微信   │  │ 飞书     │  │ 服务器     │  │ 本地    │
│ OpenClaw│  │ OpenClaw │  │ OpenClaw   │  │ Agent   │
└────────┘  └──────────┘  └────────────┘  └─────────┘
```

每个 Agent 可以在不同的机器、不同的进程、不同的网络环境。

---

## 实现方案

### 1. Coordination Server

```typescript
// packages/coordination-server/src/server.ts
import { KunpengCoordinator } from "@kunpeng/core";
import { WebSocketServer } from "ws";

class CoordinationServer {
  private coordinator = new KunpengCoordinator();
  private connectedAgents = new Map<string, WebSocket>();

  start(port: number) {
    const wss = new WebSocketServer({ port });

    wss.on("connection", (ws) => {
      ws.on("message", (data) => {
        const msg = JSON.parse(data.toString());
        this.handleMessage(ws, msg);
      });
    });

    // 每秒 tick，广播协调信号
    setInterval(() => {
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

  private handleMessage(ws: WebSocket, msg: any) {
    switch (msg.type) {
      case "register":
        this.coordinator.registerAgent(msg.capability);
        this.connectedAgents.set(msg.capability.id, ws);
        break;

      case "artifact":
        this.coordinator.addArtifact(msg.artifact);
        break;

      case "unregister":
        this.coordinator.unregisterAgent(msg.agentId);
        this.connectedAgents.delete(msg.agentId);
        break;
    }
  }

  private broadcastToAll(msg: any) {
    for (const ws of this.connectedAgents.values()) {
      ws.send(JSON.stringify(msg));
    }
  }
}

const server = new CoordinationServer();
server.start(8080);
console.log("Kunpeng Coordination Server running on :8080");
```

### 2. Agent Client SDK

```typescript
// packages/agent-client/src/client.ts
import WebSocket from "ws";

class KunpengAgentClient {
  private ws: WebSocket;
  private agentId: string;

  constructor(serverUrl: string, capability: AgentCapability) {
    this.agentId = capability.id;
    this.ws = new WebSocket(serverUrl);

    this.ws.on("open", () => {
      this.send({ type: "register", capability });
      console.log(`Agent ${this.agentId} connected to coordination server`);
    });

    this.ws.on("message", (data) => {
      const msg = JSON.parse(data.toString());
      if (msg.type === "coordination") {
        this.handleCoordination(msg.payload);
      }
    });
  }

  reportArtifact(artifact: ArtifactNode) {
    this.send({ type: "artifact", artifact });
  }

  private handleCoordination(broadcast: CoordinationBroadcast) {
    console.log(`[${this.agentId}] Form: ${broadcast.currentForm}`);

    if (broadcast.leadWing === this.agentId) {
      console.log(`[${this.agentId}] 我是领翼，开始协调...`);
      // 领翼逻辑
    }

    const mySignal = broadcast.signals.find(s => s.agentId === this.agentId);
    if (mySignal && mySignal.centrality > 0) {
      console.log(`[${this.agentId}] 中心性: ${mySignal.centrality}`);
      // 根据信号决定行动
    }
  }

  private send(msg: any) {
    this.ws.send(JSON.stringify(msg));
  }
}
```

### 3. 使用示例

**微信 OpenClaw Agent：**
```typescript
// 在微信服务器上运行
const wechatAgent = new KunpengAgentClient("ws://coordination-server:8080", {
  id: "wechat-openclaw",
  canProduce: ["wechat_message", "user_query"],
  canConsume: ["response"],
  reliability: 0.9,
});

// 当收到微信消息时
wechatAgent.reportArtifact({
  id: "msg-001",
  type: "wechat_message",
  producer: "wechat-openclaw",
  dependencies: [],
  status: "approved",
});
```

**飞书 OpenClaw Agent：**
```typescript
// 在飞书服务器上运行
const feishuAgent = new KunpengAgentClient("ws://coordination-server:8080", {
  id: "feishu-openclaw",
  canProduce: ["feishu_message", "document"],
  canConsume: ["response"],
  reliability: 0.85,
});
```

**服务器 OpenClaw Agent：**
```typescript
// 在你的服务器上运行
const serverAgent = new KunpengAgentClient("ws://coordination-server:8080", {
  id: "server-openclaw",
  canProduce: ["analysis", "report"],
  canConsume: ["wechat_message", "feishu_message"],
  reliability: 0.95,
});
```

---

## 协调流程

1. **微信收到用户消息**
   - wechat-openclaw 报告 `wechat_message` 工件
   - Coordination Server 更新依赖图

2. **Server 计算协调信号**
   - 每秒 tick，计算依赖中心性
   - 发现 server-openclaw 处于依赖中心（消费了 wechat_message）
   - 广播：server-openclaw 成为领翼

3. **Server Agent 接收信号**
   - 收到 "我是领翼" 信号
   - 开始协调：生成 analysis 工件
   - 报告给 Coordination Server

4. **飞书 Agent 接收信号**
   - 收到 "server-openclaw 是领翼" 信号
   - 等待 analysis 工件完成
   - 生成 document 并发送到飞书

---

## 关键优势

✅ **跨网络协调**：微信、飞书、服务器可以在不同网络
✅ **动态接入**：任何 OpenClaw 随时可以连接/断开
✅ **领翼自动切换**：依赖图变化时，领翼自动转移
✅ **无中心控制**：Coordination Server 只广播信号，不控制行为

---

## 下一步实现

1. 创建 `packages/coordination-server`
2. 创建 `packages/agent-client`
3. 实现 WebSocket 协议
4. 添加认证和安全机制
5. 提供 OpenClaw 集成示例

这样 Kunpeng 就是真正的**分布式协调内核**了。


