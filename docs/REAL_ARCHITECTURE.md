# Kunpeng Real Architecture — 真正的动态协调内核

## 当前问题

现在的实现是一个**硬编码的 demo**：

```typescript
// 固定的 5 个角色
const actors = [Scout, Composer, Critic, Envoy, Archivist];

// 固定的工件流
idea → brief → spec → critique → launch_pack → publish_action

// 硬编码的路由规则
if (hasIdea && !hasBrief) return "create-brief";
if (hasBrief && !hasSpec) return "create-spec";
```

这不是真正的"涌现式协调"，只是一个状态机。

---

## 真正需要的架构

### 核心理念

**Kunpeng 应该是一个协调内核，而不是一个完整的 Agent 系统。**

它的职责：
1. 维护工件依赖图
2. 根据依赖图计算领翼
3. 提供协调信号给外部 Agent
4. 记录形变过程

它**不应该**：
- 硬编码 Agent 角色
- 硬编码工件类型
- 硬编码工作流
- 直接执行 Agent 逻辑

---

## 新架构设计

### 1. Agent 注册机制

```typescript
interface AgentCapability {
  id: string;
  canProduce: string[];  // 能产出什么工件
  canConsume: string[];  // 能消费什么工件
  reliability: number;   // 历史可靠性
}

class KunpengCoordinator {
  private agents: Map<string, AgentCapability> = new Map();

  registerAgent(capability: AgentCapability) {
    this.agents.set(capability.id, capability);
  }

  unregisterAgent(id: string) {
    this.agents.delete(id);
  }
}
```

**任何 Agent 都可以注册进来**，只需要声明自己的能力。

### 2. 工件依赖图

```typescript
interface ArtifactNode {
  id: string;
  type: string;           // 不再限制类型
  producer: string;       // 哪个 Agent 产出的
  dependencies: string[]; // 依赖哪些工件
  status: "pending" | "approved" | "rejected";
}

class DependencyGraph {
  private nodes: Map<string, ArtifactNode> = new Map();
  private edges: [string, string][] = [];

  addArtifact(artifact: ArtifactNode) {
    this.nodes.set(artifact.id, artifact);
    for (const depId of artifact.dependencies) {
      this.edges.push([depId, artifact.id]);
    }
  }

  // 计算中心性
  getCentrality(agentId: string): number {
    const agentArtifacts = Array.from(this.nodes.values())
      .filter(n => n.producer === agentId);

    let centrality = 0;
    for (const artifact of agentArtifacts) {
      centrality += this.edges.filter(([from, to]) =>
        from === artifact.id || to === artifact.id
      ).length;
    }
    return centrality;
  }
}
```

**工件类型不再固定**，依赖关系由 Agent 自己声明。

### 3. 动态领翼评选

```typescript
interface CoordinationSignal {
  agentId: string;
  centrality: number;      // 依赖中心性
  pressure: number;        // 当前压力（返工、外部动作等）
  shouldBeLeadWing: boolean;
  reason: string;
}

class LeadWingElector {
  evaluate(
    agents: AgentCapability[],
    graph: DependencyGraph,
    pressure: PressureSignals
  ): CoordinationSignal[] {
    return agents.map(agent => {
      const centrality = graph.getCentrality(agent.id);
      const agentPressure = this.calculatePressure(agent, pressure);
      const score = centrality + agentPressure + agent.reliability;

      return {
        agentId: agent.id,
        centrality,
        pressure: agentPressure,
        shouldBeLeadWing: score > THRESHOLD,
        reason: this.explainScore(centrality, agentPressure)
      };
    });
  }
}
```

**领翼评选基于实时依赖图**，不是硬编码规则。

### 4. 协调信号广播

```typescript
interface CoordinationBroadcast {
  currentForm: "kun" | "peng" | "roost";
  leadWing?: string;
  signals: CoordinationSignal[];
  suggestedActions: {
    agentId: string;
    action: string;
    priority: number;
  }[];
}

class KunpengCoordinator {
  // 每个 tick，广播当前协调状态
  tick(): CoordinationBroadcast {
    const form = this.modeCoordinator.getForm();
    const signals = this.leadElector.evaluate(
      Array.from(this.agents.values()),
      this.graph,
      this.pressure
    );

    const leadWing = signals.find(s => s.shouldBeLeadWing)?.agentId;

    return {
      currentForm: form,
      leadWing,
      signals,
      suggestedActions: this.suggestActions(signals, form)
    };
  }
}
```

**Kunpeng 只负责广播协调信号**，不直接控制 Agent。

---

## 与 OpenClaw 集成

```typescript
// OpenClaw Agent 注册到 Kunpeng
const coordinator = new KunpengCoordinator();

coordinator.registerAgent({
  id: "openclaw-researcher",
  canProduce: ["research_report", "data_analysis"],
  canConsume: ["research_query"],
  reliability: 0.9
});

coordinator.registerAgent({
  id: "openclaw-writer",
  canProduce: ["draft", "article"],
  canConsume: ["research_report", "outline"],
  reliability: 0.85
});

// 每个 tick，OpenClaw Agents 接收协调信号
const broadcast = coordinator.tick();

if (broadcast.leadWing === "openclaw-researcher") {
  // 这个 Agent 当前是领翼，应该主动协调
  console.log("I'm lead wing, coordinating...");
}

// Agent 产出工件后，通知 Kunpeng
coordinator.addArtifact({
  id: "report-001",
  type: "research_report",
  producer: "openclaw-researcher",
  dependencies: ["query-001"],
  status: "approved"
});
```

**OpenClaw Agents 可以动态接入，Kunpeng 只负责协调信号。**

---

## 关键区别

| 当前实现 | 真正的架构 |
|---------|-----------|
| 5 个固定角色 | 任意 Agent 可注册 |
| 固定工件流 | 动态依赖图 |
| 硬编码路由规则 | 基于依赖中心性 |
| 直接执行 Actor | 只广播协调信号 |
| 无法接入外部 Agent | OpenClaw/任意 Agent 可接入 |

---

## 下一步

1. 重构 `KunpengEngine` 为 `KunpengCoordinator`
2. 移除硬编码的 Actor 和 RoutingEngine
3. 实现 Agent 注册机制
4. 实现动态依赖图
5. 实现协调信号广播
6. 提供 OpenClaw 集成示例

这样 Kunpeng 才是真正的**协调内核**，而不是一个 demo。
