import {
  BridgeClawAdapter,
  createInterviewCopilotBridgeMapper,
  createKunpengReporter,
  createNanobotCapability,
} from "../../../../packages/agent-client/src/index.js";
import { blue, green, yellow } from "../utils/colors.js";

export interface InterviewCopilotBridgeCommand {
  type: "bridge-interview-copilot";
  serverUrl: string;
  bridgeUrl: string;
  clawId: string;
  token?: string;
}

export interface InterviewCopilotBridgeConfig {
  capability: ReturnType<typeof createNanobotCapability>;
  bridgeUrl: string;
  serverUrl: string;
  token?: string;
}

export function createInterviewCopilotBridgeConfig(
  command: Omit<InterviewCopilotBridgeCommand, "type">,
): InterviewCopilotBridgeConfig {
  return {
    capability: createNanobotCapability({
      id: command.clawId,
      endpoint: command.bridgeUrl,
      canProduce: ["bridge.message", "bridge.status", "bridge.qr", "bridge.error"],
      canConsume: ["reply", "command"],
      reliability: 0.88,
      labels: ["interview-copilot", "bridge"],
      metadata: {
        source: "Interview-Copilot",
      },
    }),
    bridgeUrl: command.bridgeUrl,
    serverUrl: command.serverUrl,
    ...(command.token ? { token: command.token } : {}),
  };
}

export async function startInterviewCopilotBridge(
  command: Omit<InterviewCopilotBridgeCommand, "type">,
): Promise<void> {
  const config = createInterviewCopilotBridgeConfig(command);
  const reporter = createKunpengReporter(config.serverUrl, config.capability);
  const adapter = new BridgeClawAdapter({
    bridgeUrl: config.bridgeUrl,
    reporter,
    mapMessage: createInterviewCopilotBridgeMapper(config.capability.id),
    ...(config.token ? { authToken: config.token } : {}),
  });

  console.log(`${blue("🌉")} 挂载 Interview-Copilot bridge -> Kunpeng`);
  console.log(`执行节点: ${green(config.capability.id)}`);
  console.log(`协调服务器: ${config.serverUrl}`);
  console.log(`本地 bridge: ${config.bridgeUrl}`);
  if (config.token) {
    console.log(`${yellow("已启用 bridge token 认证")}`);
  }

  await adapter.start();
  console.log(`\n${green("✓")} Bridge claw 已连接，按 Ctrl+C 退出\n`);

  process.on("SIGINT", () => {
    console.log("\n正在断开 bridge claw...");
    adapter.stop();
    process.exit(0);
  });

  await new Promise(() => {});
}
