import { KunpengAgentClient } from "../../../../packages/agent-client/src/index.js";
import type { CoordinationBroadcast } from "../../../../packages/core/src/index.js";
import { formatForm, formatAgentSignal } from "../utils/format.js";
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
        console.log(`领翼: ${broadcast.leadWing}`);
        const leadSignal = broadcast.signals.find((signal) => signal.agentId === broadcast.leadWing);
        if (leadSignal) {
          console.log(`  └─ 中心性: ${leadSignal.centrality.toFixed(1)}`);
        }
      } else {
        console.log(`领翼: ${dim("无")}`);
      }

      console.log(`\n已连接 Agents: ${broadcast.signals.length}`);

      client.disconnect();
      resolve();
    });
  });
}
