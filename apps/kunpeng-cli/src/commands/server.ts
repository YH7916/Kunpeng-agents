import { CoordinationServer } from "../../../../packages/coordination-server/src/index.js";
import { green, blue } from "../utils/colors.js";

export async function startServer(port: number = 8080): Promise<void> {
  console.log(`${blue("🦅")} 启动 Kunpeng Coordination Server...`);

  const server = new CoordinationServer();
  server.start(port);

  console.log(`${green("✓")} Kunpeng Coordination Server 运行在 :${port}`);
  console.log(`\n按 Ctrl+C 停止服务器\n`);

  // 保持进程运行
  process.on("SIGINT", () => {
    console.log("\n正在停止服务器...");
    process.exit(0);
  });

  // 防止进程退出
  await new Promise(() => {});
}
