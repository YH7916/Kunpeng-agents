# Kunpeng CLI 安装指南

## 快速安装（推荐）

在项目根目录运行以下命令，将 `kunpeng` 命令安装到全局：

```bash
# 1. 安装依赖
pnpm install

# 2. 配置 pnpm 全局环境（首次使用需要）
pnpm setup

# 3. 重启终端，然后运行
cd apps/kunpeng-cli
pnpm link --global
```

安装完成后，你可以在任何目录直接使用：

```bash
kunpeng server start    # 启动协调服务器
kunpeng status          # 查看状态
kunpeng agent list      # 查看 Agent 列表
kunpeng watch           # 实时监控
kunpeng help            # 查看帮助
```

## 开发模式（无需安装）

如果不想全局安装，可以在项目根目录使用：

```bash
pnpm kunpeng server start
pnpm kunpeng status
pnpm kunpeng watch
```

## Windows 用户快捷方式

在项目根目录可以直接使用：

```bash
.\kunpeng.bat server start
.\kunpeng.bat status
.\kunpeng.bat watch
```

## 使用示例

### 启动完整的协调系统

```bash
# 终端 1: 启动服务器
kunpeng server start

# 终端 2: 启动 Agent
pnpm exec tsx examples/distributed/wechat-agent.ts

# 终端 3: 实时监控
kunpeng watch
```

### 连接到远程服务器

```bash
kunpeng status --server ws://192.168.1.100:8080
kunpeng watch --server ws://192.168.1.100:8080
```
