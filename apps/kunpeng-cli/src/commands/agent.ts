import { KunpengAgentClient } from "../../../../packages/agent-client/src/index.js";
import type { CoordinationBroadcast } from "../../../../packages/core/src/index.js";
import { formatAgentEvaluation } from "../utils/format.js";
import { blue } from "../utils/colors.js";

export async function listAgents(serverUrl: string = "ws://localhost:8080"): Promise<void> {
  console.log(`${blue("已连接的执行节点:")}\n`);

  const client = new KunpengAgentClient(serverUrl, {
    id: "cli-agent-list",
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

      if (broadcast.electionResult.evaluations.length === 0) {
        console.log("  (暂无已连接的执行节点)");
      } else {
        for (const evaluation of broadcast.electionResult.evaluations) {
          const isCoordinationFocus = broadcast.leadWing?.agentId === evaluation.agentId;
          console.log(formatAgentEvaluation(evaluation, isCoordinationFocus));
        }
      }

      client.disconnect();
      resolve();
    });
  });
}
