import { KunpengAgentClient } from "../../../../packages/agent-client/src/index.js";
import type { CoordinationBroadcast } from "../../../../packages/core/src/index.js";
import { formatCoordinationFocus, formatCoordinationHints, formatForm } from "../utils/format.js";
import { blue, dim } from "../utils/colors.js";

export async function showStatus(serverUrl: string = "ws://localhost:8080"): Promise<void> {
  console.log(`${blue("🦅")} Kunpeng 协调状态\n`);

  const client = new KunpengAgentClient(serverUrl, {
    id: "cli-status",
    canProduce: [],
    canConsume: [],
    reliability: 1.0,
  });

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      client.disconnect();
      reject(new Error("连接超时：无法连接到服务器"));
    }, 5000);

    client.onCoordinationUpdate((broadcast: CoordinationBroadcast) => {
      clearTimeout(timeout);

      console.log(`形态: ${formatForm(broadcast.currentForm)}`);
      console.log(formatCoordinationFocus(broadcast.leadWing));
      console.log(`已连接执行节点: ${broadcast.electionResult.evaluations.length}`);

      const hints = formatCoordinationHints(broadcast.suggestedActions);
      if (hints.length > 0) {
        console.log(`\n${hints.join("\n")}`);
      } else {
        console.log(`\n${dim("当前没有额外协调提示")}`);
      }

      client.disconnect();
      resolve();
    });
  });
}
