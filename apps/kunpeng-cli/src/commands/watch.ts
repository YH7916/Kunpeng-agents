import { KunpengAgentClient } from "../../../../packages/agent-client/src/index.js";
import type { CoordinationBroadcast } from "../../../../packages/core/src/index.js";
import {
  formatAgentEvaluation,
  formatCoordinationFocus,
  formatCoordinationHints,
  formatForm,
  formatTimestamp,
} from "../utils/format.js";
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
    console.log(formatCoordinationFocus(broadcast.leadWing));

    const hints = formatCoordinationHints(broadcast.suggestedActions);
    if (hints.length > 0) {
      console.log(`\n${hints.join("\n")}`);
    }

    console.log(`\n执行节点评估:`);
    if (broadcast.electionResult.evaluations.length === 0) {
      console.log(`  ${dim("(暂无已连接的执行节点)")}`);
    } else {
      for (const evaluation of broadcast.electionResult.evaluations) {
        const isCoordinationFocus = broadcast.leadWing?.agentId === evaluation.agentId;
        console.log(formatAgentEvaluation(evaluation, isCoordinationFocus));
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
