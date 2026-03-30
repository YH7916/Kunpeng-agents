#!/usr/bin/env node

import { startServer } from "./commands/server.js";
import { listAgents } from "./commands/agent.js";
import { startInterviewCopilotBridge, type InterviewCopilotBridgeCommand } from "./commands/bridge.js";
import {
  startInterviewCopilotDevStack,
  type InterviewCopilotDevCommand,
} from "./commands/dev.js";
import { showStatus } from "./commands/status.js";
import { watchStatus } from "./commands/watch.js";
import { red } from "./utils/colors.js";

type CliCommand =
  | { type: "server-start"; port: number }
  | { type: "agent-list"; serverUrl: string }
  | InterviewCopilotBridgeCommand
  | InterviewCopilotDevCommand
  | { type: "status"; serverUrl: string }
  | { type: "watch"; serverUrl: string }
  | { type: "help" };

function parsePort(args: string[]): number {
  const portIndex = args.indexOf("--port");
  const portValue = portIndex !== -1 ? args[portIndex + 1] : undefined;
  if (portValue) {
    const port = parseInt(portValue, 10);
    if (isNaN(port)) {
      throw new Error(`Invalid port: ${portValue}`);
    }
    return port;
  }
  return 8080;
}

function parseServerUrl(args: string[]): string {
  const urlIndex = args.indexOf("--server");
  const serverUrl = urlIndex !== -1 ? args[urlIndex + 1] : undefined;
  if (serverUrl) {
    return serverUrl;
  }
  return "ws://localhost:8080";
}

function parseBridgeUrl(args: string[]): string {
  const urlIndex = args.indexOf("--bridge");
  const bridgeUrl = urlIndex !== -1 ? args[urlIndex + 1] : undefined;
  return bridgeUrl ?? "ws://127.0.0.1:3001";
}

function parseNamedNumber(args: string[], flag: string, fallback: number): number {
  const index = args.indexOf(flag);
  const value = index !== -1 ? args[index + 1] : undefined;
  if (!value) {
    return fallback;
  }
  const parsed = parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`Invalid number for ${flag}: ${value}`);
  }
  return parsed;
}

function parseBridgeCwd(args: string[]): string {
  const index = args.indexOf("--bridge-cwd");
  return index !== -1 && args[index + 1]
    ? args[index + 1]!
    : "D:\\Projects\\Interview-Copilot\\bridge";
}

function parseToken(args: string[]): string | undefined {
  const tokenIndex = args.indexOf("--token");
  return tokenIndex !== -1 ? args[tokenIndex + 1] : undefined;
}

function parseClawId(args: string[]): string {
  const idIndex = args.indexOf("--claw-id");
  const clawId = idIndex !== -1 ? args[idIndex + 1] : undefined;
  return clawId ?? "nanobot-gateway";
}

export function parseCli(argv: string[]): CliCommand {
  const [command, subcommand, ...args] = argv;

  if (!command || command === "help" || command === "--help" || command === "-h") {
    return { type: "help" };
  }

  if (command === "server") {
    if (subcommand === "start") {
      const port = parsePort(args);
      return { type: "server-start", port };
    }
    throw new Error(`Unknown server subcommand: ${subcommand}`);
  }

  if (command === "agent" && subcommand === "list") {
    const serverUrl = parseServerUrl(args);
    return { type: "agent-list", serverUrl };
  }

  if (command === "bridge" && subcommand === "interview-copilot") {
    const token = parseToken(args);
    return {
      type: "bridge-interview-copilot",
      serverUrl: parseServerUrl(args),
      bridgeUrl: parseBridgeUrl(args),
      clawId: parseClawId(args),
      ...(token ? { token } : {}),
    };
  }

  if (command === "dev" && subcommand === "interview-copilot") {
    const token = parseToken(args);
    return {
      type: "dev-interview-copilot",
      serverPort: parseNamedNumber(args, "--server-port", 8080),
      bridgeUrl: parseBridgeUrl(args),
      bridgeCwd: parseBridgeCwd(args),
      dashboardPort: parseNamedNumber(args, "--dashboard-port", 4173),
      clawId: parseClawId(args),
      ...(token ? { token } : {}),
    };
  }

  if (command === "status") {
    const serverUrl = parseServerUrl(subcommand ? [subcommand, ...args] : args);
    return { type: "status", serverUrl };
  }

  if (command === "watch") {
    const serverUrl = parseServerUrl(subcommand ? [subcommand, ...args] : args);
    return { type: "watch", serverUrl };
  }

  throw new Error(`Unknown command: ${command}`);
}

function showHelp(): void {
  console.log(`
🦅 Kunpeng CLI - 形态变化协调系统命令行工具

用法:
  kunpeng <command> [options]

命令:
  server start [--port 8080]    启动协调服务器
  agent list [--server URL]     列出已连接的 Agent
  bridge interview-copilot      挂载本地 Interview-Copilot bridge
  dev interview-copilot         启动本地 Interview-Copilot 联调栈
  status [--server URL]         查看当前形态与协调提示
  watch [--server URL]          实时监控形态变化
  help                          显示帮助信息

选项:
  --port <number>               服务器端口 (默认: 8080)
  --server <url>                服务器地址 (默认: ws://localhost:8080)
  --bridge <url>                本地 bridge 地址 (默认: ws://127.0.0.1:3001)
  --server-port <number>        本地协调服务端口 (默认: 8080)
  --dashboard-port <number>     Dashboard 端口 (默认: 4173)
  --bridge-cwd <path>           Interview-Copilot bridge 工作目录
  --claw-id <id>                注册到 Kunpeng 的执行节点 id
  --token <value>               bridge token（如启用）

示例:
  kunpeng server start
  kunpeng server start --port 9000
  kunpeng bridge interview-copilot --bridge ws://127.0.0.1:3001
  kunpeng dev interview-copilot --bridge-cwd D:\\Projects\\Interview-Copilot\\bridge
  kunpeng status
  kunpeng watch
  kunpeng agent list --server ws://192.168.1.100:8080
`);
}

async function main() {
  try {
    const command = parseCli(process.argv.slice(2));

    switch (command.type) {
      case "server-start":
        await startServer(command.port);
        break;
      case "agent-list":
        await listAgents(command.serverUrl);
        break;
      case "bridge-interview-copilot":
        await startInterviewCopilotBridge(command);
        break;
      case "dev-interview-copilot":
        await startInterviewCopilotDevStack(command);
        break;
      case "status":
        await showStatus(command.serverUrl);
        break;
      case "watch":
        await watchStatus(command.serverUrl);
        break;
      case "help":
        showHelp();
        break;
      default:
        console.error(red("Unknown command"));
        process.exit(1);
    }
  } catch (error) {
    console.error(red(`错误: ${error instanceof Error ? error.message : String(error)}`));
    process.exit(1);
  }
}

main();
