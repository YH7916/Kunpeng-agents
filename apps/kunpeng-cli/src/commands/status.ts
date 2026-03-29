import { KunpengAgentClient } from "../../../../packages/agent-client/src/index.js";
import type { CoordinationBroadcast } from "../../../../packages/core/src/index.js";
import { formatForm, formatAgentEvaluation } from "../utils/format.js";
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

      if (broadcast.leadWing) {
        console.log(`领翼: ${broadcast.leadWing.agentId}`);
        console.log(`  └─ 得分: ${broadcast.leadWing.score.toFixed(1)}`);
        if (broadcast.leadWing.reasons.length > 0) {
          console.log(`  └─ 原因: ${broadcast.leadWing.reasons.join(", ")}`);
        }
      } else {
        console.log(`领翼: ${dim("无")}`);
      }

      console.log(`\n已连接 Agents: ${broadcast.electionResult.evaluations.length}`);

      client.disconnect();
      resolve();
    });
  });
}
