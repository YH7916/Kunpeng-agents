import { resolve } from "node:path";

export function resolveDashboardDataDir(input?: string): string {
  if (input) {
    return resolve(input);
  }

  return resolve(process.env.INIT_CWD ?? process.cwd(), ".kunpeng-plugin");
}

