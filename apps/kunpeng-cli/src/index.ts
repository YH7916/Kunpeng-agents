#!/usr/bin/env node

import { startServer } from "./commands/server.js";
import { listAgents } from "./commands/agent.js";
import { showStatus } from "./commands/status.js";
import { watchStatus } from "./commands/watch.js";
import { red } from "./utils/colors.js";

type CliCommand =
  | { type: "server-start"; port: number }
  | { type: "agent-list"; serverUrl: string }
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

function parseCli(argv: string[]): CliCommand {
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
🦅 Kunpeng CLI - 分布式协调系统命令行工具

用法:
  kunpeng <command> [options]

命令:
  server start [--port 8080]    启动协调服务器
  agent list [--server URL]     列出已连接的 Agent
  status [--server URL]         查看当前协调状态
  watch [--server URL]          实时监控协调状态
  help                          显示帮助信息

选项:
  --port <number>               服务器端口 (默认: 8080)
  --server <url>                服务器地址 (默认: ws://localhost:8080)

示例:
  kunpeng server start
  kunpeng server start --port 9000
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
