export interface HeartbeatRecord {
  clawId: string;
  lastSeen: number;
  status: "alive" | "stale" | "dead";
}

export class HeartbeatMonitor {
  private records = new Map<string, HeartbeatRecord>();
  private readonly staleThresholdMs: number;
  private readonly deadThresholdMs: number;

  constructor(staleThresholdMs = 30_000, deadThresholdMs = 60_000) {
    this.staleThresholdMs = staleThresholdMs;
    this.deadThresholdMs = deadThresholdMs;
  }

  register(clawId: string): void {
    this.records.set(clawId, { clawId, lastSeen: Date.now(), status: "alive" });
  }

  ping(clawId: string): void {
    const record = this.records.get(clawId);
    if (!record) throw new Error(`Claw ${clawId} not registered`);
    this.records.set(clawId, { ...record, lastSeen: Date.now(), status: "alive" });
  }

  getStatus(clawId: string): "alive" | "stale" | "dead" | "unknown" {
    const record = this.records.get(clawId);
    if (!record) return "unknown";
    return this.computeStatus(record);
  }

  listStale(): HeartbeatRecord[] {
    return Array.from(this.records.values())
      .map(r => ({ ...r, status: this.computeStatus(r) }))
      .filter(r => r.status === "stale");
  }

  listDead(): HeartbeatRecord[] {
    return Array.from(this.records.values())
      .map(r => ({ ...r, status: this.computeStatus(r) }))
      .filter(r => r.status === "dead");
  }

  unregister(clawId: string): void {
    this.records.delete(clawId);
  }

  private computeStatus(record: HeartbeatRecord): "alive" | "stale" | "dead" {
    const age = Date.now() - record.lastSeen;
    if (age >= this.deadThresholdMs) return "dead";
    if (age >= this.staleThresholdMs) return "stale";
    return "alive";
  }
}
