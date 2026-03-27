# 分布式协调演示

## 启动步骤

1. 启动协调服务器：
```bash
corepack pnpm exec tsx examples/distributed/start-server.ts
```

2. 在新终端启动微信 Agent：
```bash
corepack pnpm exec tsx examples/distributed/wechat-agent.ts
```

3. 在新终端启动服务器 Agent：
```bash
corepack pnpm exec tsx examples/distributed/server-agent.ts
```

4. 在新终端启动飞书 Agent：
```bash
corepack pnpm exec tsx examples/distributed/feishu-agent.ts
```

## 预期效果

- 微信 Agent 报告 wechat_message 工件
- 服务器 Agent 消费 wechat_message，成为领翼
- 服务器 Agent 产出 analysis 工件
- 飞书 Agent 消费 analysis，产出 document
- 领翼根据依赖图自动在不同 Agent 间切换
