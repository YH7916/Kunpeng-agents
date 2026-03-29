import { KunpengAgentClient } from "../../../../packages/agent-client/src/index.js";
import type { CoordinationBroadcast } from "../../../../packages/core/src/index.js";
import { formatForm, formatAgentEvaluation, formatTimestamp } from "../utils/format.js";
import { blue, dim } from "../utils/colors.js";

export async function watchStatus(serverUrl: string = "ws://localhost:8080"): Promise<void> {
  console.log(`${blue("🦅")} Kunpeng 实时监控 ${dim("(按 Ctrl+C 退出)")}\n`);

  const client = new KunpengAgentClient(serverUrl, {
    id: "cli-watch",
    canProduce: [],
    canConsume: [],
    reliability: 1.0,
  });

  let isFirstUpdate = true;

  client.onCoordinationUpdate((broadcast: CoordinationBroadcast) => {
    // 清屏（除了第一次）
    if (!isFirstUpdate) {
      process.stdout.write("\x1b[2J\x1b[H");
      console.log(`${blue("🦅")} Kunpeng 实时监控 ${dim("(按 Ctrl+C 退出)")}\n`);
    }
    isFirstUpdate = false;

    console.log(`${dim(`[${formatTimestamp()}]`)}\n`);
    console.log(`形态: ${formatForm(broadcast.currentForm)}`);

    if (broadcast.leadWing) {
      console.log(`领翼: ${broadcast.leadWing.agentId}`);
    } else {
      console.log(`领翼: ${dim("无")}`);
    }

    console.log(`\nAgents:`);
    if (broadcast.electionResult.evaluations.length === 0) {
      console.log(`  ${dim("(暂无已连接的 Agent)")}`);
    } else {
      for (const evaluation of broadcast.electionResult.evaluations) {
        const isLeadWing = broadcast.leadWing?.agentId === evaluation.agentId;
        console.log(formatAgentEvaluation(evaluation, isLeadWing));
      }
    }
  });

  // 优雅退出
  process.on("SIGINT", () => {
    console.log("\n\n正在退出...");
    client.disconnect();
    process.exit(0);
  });
}
