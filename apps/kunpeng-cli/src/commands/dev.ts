import { spawn, type ChildProcess } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export interface DevStep {
  label: string;
  command: string;
  cwd?: string;
}

export interface InterviewCopilotDevCommand {
  type: "dev-interview-copilot";
  serverPort: number;
  bridgeUrl: string;
  bridgeCwd: string;
  dashboardPort: number;
  clawId: string;
  token?: string;
}

export interface InterviewCopilotDevPlan {
  steps: DevStep[];
  dashboardUrl: string;
}

export interface PowerShellLaunch {
  command: string;
  args: string[];
}

export function createInterviewCopilotDevPlan(
  command: Omit<InterviewCopilotDevCommand, "type">,
): InterviewCopilotDevPlan {
  return {
    steps: [
      {
        label: "启动 Kunpeng 协调服务器",
        command: `corepack pnpm kunpeng server start --port ${command.serverPort}`,
      },
      {
        label: "启动 Interview-Copilot bridge",
        command: "npm run dev",
        cwd: command.bridgeCwd,
      },
      {
        label: "挂载 bridge claw",
        command:
          `corepack pnpm kunpeng bridge interview-copilot --server ws://127.0.0.1:${command.serverPort} ` +
          `--bridge ${command.bridgeUrl} --claw-id ${command.clawId}` +
          (command.token ? ` --token ${command.token}` : ""),
      },
      {
        label: "启动 Dashboard",
        command: `corepack pnpm dashboard:dev -- --host 127.0.0.1 --port ${command.dashboardPort}`,
      },
    ],
    dashboardUrl: `http://127.0.0.1:${command.dashboardPort}`,
  };
}

export function createInterviewCopilotDevLaunch(
  command: Omit<InterviewCopilotDevCommand, "type">,
): PowerShellLaunch {
  const scriptPath = resolve(
    dirname(fileURLToPath(import.meta.url)),
    "../../../scripts/start-interview-copilot-dev.ps1",
  );

  const args = [
    "-ExecutionPolicy",
    "Bypass",
    "-File",
    scriptPath,
    "-ServerPort",
    String(command.serverPort),
    "-DashboardPort",
    String(command.dashboardPort),
    "-BridgeUrl",
    command.bridgeUrl,
    "-BridgeCwd",
    command.bridgeCwd,
    "-ClawId",
    command.clawId,
  ];

  if (command.token) {
    args.push("-Token", command.token);
  }

  return {
    command: "powershell",
    args,
  };
}

export async function startInterviewCopilotDevStack(
  command: Omit<InterviewCopilotDevCommand, "type">,
  spawnImpl: typeof spawn = spawn,
): Promise<void> {
  const launch = createInterviewCopilotDevLaunch(command);

  await new Promise<void>((resolvePromise, rejectPromise) => {
    const child: ChildProcess = spawnImpl(launch.command, launch.args, {
      cwd: resolve(dirname(fileURLToPath(import.meta.url)), "../../.."),
      stdio: "inherit",
    });

    child.once("error", rejectPromise);
    child.once("exit", (code) => {
      if (code === 0) {
        resolvePromise();
        return;
      }

      rejectPromise(new Error(`Interview-Copilot dev stack launcher exited with code ${code}`));
    });
  });
}
