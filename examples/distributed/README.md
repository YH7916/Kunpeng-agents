# 分布式协调演示

## 单命令体验

```bash
corepack pnpm demo:distributed
```

这条命令会在本地启动协调服务器，并按顺序接入微信、服务器、飞书三个 Agent，直接展示工件依赖如何把领翼推到关键节点。

## 启动步骤

1. 启动协调服务器：
```bash
corepack pnpm demo:distributed:server
```

2. 在新终端启动微信 Agent：
```bash
corepack pnpm demo:distributed:wechat
```

3. 在新终端启动服务器 Agent：
```bash
corepack pnpm demo:distributed:server-agent
```

4. 在新终端启动飞书 Agent：
```bash
corepack pnpm demo:distributed:feishu
```

## 预期效果

- 微信 Agent 报告 wechat_message 工件
- 服务器 Agent 消费 wechat_message，成为领翼
- 服务器 Agent 产出 analysis 工件
- 飞书 Agent 消费 analysis，产出 document
- 领翼根据依赖图自动在不同 Agent 间切换
