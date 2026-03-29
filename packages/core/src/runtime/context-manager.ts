import type { Artifact } from "@kunpeng/shared";

export interface ContextWindow {
  artifacts: Artifact[];
  totalCount: number;
  compressed: boolean;
  summaries: string[];
}

export class ContextManager {
  private readonly maxWorkingMemorySize: number;

  constructor(maxWorkingMemorySize = 20) {
    this.maxWorkingMemorySize = maxWorkingMemorySize;
  }

  buildWindow(artifacts: Artifact[]): ContextWindow {
    const totalCount = artifacts.length;
    const compressed = this.needsCompression(artifacts);

    if (!compressed) {
      return { artifacts, totalCount, compressed: false, summaries: [] };
    }

    const recent = artifacts.slice(-this.maxWorkingMemorySize);
    const older = artifacts.slice(0, -this.maxWorkingMemorySize);
    const summaries = older.length > 0 ? [this.summarize(older)] : [];

    return { artifacts: recent, totalCount, compressed: true, summaries };
  }

  summarize(artifacts: Artifact[]): string {
    const byType = new Map<string, number>();
    for (const a of artifacts) {
      byType.set(a.type, (byType.get(a.type) ?? 0) + 1);
    }
    const parts = Array.from(byType.entries()).map(([type, count]) => `${count}x ${type}`);
    return `[compressed: ${artifacts.length} artifacts — ${parts.join(", ")}]`;
  }

  needsCompression(artifacts: Artifact[]): boolean {
    return artifacts.length > this.maxWorkingMemorySize;
  }
}
