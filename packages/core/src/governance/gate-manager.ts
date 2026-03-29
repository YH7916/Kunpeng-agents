import { randomUUID } from "node:crypto";

export type GateType = "approval" | "validation" | "security";
export type GateStatus = "pending" | "approved" | "rejected" | "skipped";

export interface Gate {
  id: string;
  runId: string;
  artifactId: string;
  type: GateType;
  status: GateStatus;
  createdAt: string;
  decidedAt?: string;
  decidedBy?: string;
  reason?: string;
}

const GATE_RULES: Record<string, GateType> = {
  publish_action: "approval",
  launch_pack: "validation",
};

export class GateManager {
  private gates = new Map<string, Gate>();

  createGate(runId: string, artifactId: string, type: GateType): Gate {
    const gate: Gate = {
      id: `gate_${randomUUID().slice(0, 8)}`,
      runId,
      artifactId,
      type,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    this.gates.set(gate.id, gate);
    return gate;
  }

  approve(gateId: string, decidedBy: string, reason?: string): Gate {
    const gate = this.requireGate(gateId);
    if (gate.status !== "pending") throw new Error(`Gate ${gateId} is not pending`);
    const updated: Gate = { ...gate, status: "approved", decidedAt: new Date().toISOString(), decidedBy, ...(reason !== undefined ? { reason } : {}) };
    this.gates.set(gateId, updated);
    return updated;
  }

  reject(gateId: string, decidedBy: string, reason: string): Gate {
    const gate = this.requireGate(gateId);
    if (gate.status !== "pending") throw new Error(`Gate ${gateId} is not pending`);
    const updated: Gate = { ...gate, status: "rejected", decidedAt: new Date().toISOString(), decidedBy, reason };
    this.gates.set(gateId, updated);
    return updated;
  }

  skip(gateId: string, reason: string): Gate {
    const gate = this.requireGate(gateId);
    if (gate.status !== "pending") throw new Error(`Gate ${gateId} is not pending`);
    const updated: Gate = { ...gate, status: "skipped", decidedAt: new Date().toISOString(), reason };
    this.gates.set(gateId, updated);
    return updated;
  }

  getGate(gateId: string): Gate | undefined {
    return this.gates.get(gateId);
  }

  listPendingGates(runId: string): Gate[] {
    return Array.from(this.gates.values()).filter(g => g.runId === runId && g.status === "pending");
  }

  listGates(runId: string): Gate[] {
    return Array.from(this.gates.values()).filter(g => g.runId === runId);
  }

  requiresGate(artifactType: string): GateType | null {
    return GATE_RULES[artifactType] ?? null;
  }

  private requireGate(gateId: string): Gate {
    const gate = this.gates.get(gateId);
    if (!gate) throw new Error(`Gate ${gateId} not found`);
    return gate;
  }
}
