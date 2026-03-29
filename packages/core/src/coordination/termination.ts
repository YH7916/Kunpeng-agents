export interface TerminationPolicy {
  maxRunDurationMs: number;
  maxEvents: number;
  maxKunDurationMs: number;
  maxPengDurationMs: number;
}

export const DEFAULT_TERMINATION_POLICY: TerminationPolicy = {
  maxRunDurationMs: 30 * 60 * 1000,
  maxEvents: 1000,
  maxKunDurationMs: 10 * 60 * 1000,
  maxPengDurationMs: 10 * 60 * 1000,
};

export type TerminationReason =
  | "max_duration"
  | "max_events"
  | "max_kun_duration"
  | "max_peng_duration"
  | "manual";

export interface TerminationResult {
  shouldTerminate: boolean;
  reason?: TerminationReason;
  message?: string;
}

export class TerminationManager {
  private readonly policy: TerminationPolicy;

  constructor(policy: Partial<TerminationPolicy> = {}) {
    this.policy = { ...DEFAULT_TERMINATION_POLICY, ...policy };
  }

  check(
    runCreatedAt: string,
    eventCount: number,
    currentMode: string,
    modeEnteredAt: string,
  ): TerminationResult {
    const now = Date.now();
    const runAge = now - new Date(runCreatedAt).getTime();
    const modeAge = now - new Date(modeEnteredAt).getTime();

    if (runAge > this.policy.maxRunDurationMs) {
      return { shouldTerminate: true, reason: "max_duration", message: `Run exceeded ${this.policy.maxRunDurationMs}ms` };
    }

    if (eventCount > this.policy.maxEvents) {
      return { shouldTerminate: true, reason: "max_events", message: `Event count ${eventCount} exceeded limit ${this.policy.maxEvents}` };
    }

    if (currentMode === "kun" && modeAge > this.policy.maxKunDurationMs) {
      return { shouldTerminate: true, reason: "max_kun_duration", message: `Kun mode exceeded ${this.policy.maxKunDurationMs}ms` };
    }

    if (currentMode === "peng" && modeAge > this.policy.maxPengDurationMs) {
      return { shouldTerminate: true, reason: "max_peng_duration", message: `Peng mode exceeded ${this.policy.maxPengDurationMs}ms` };
    }

    return { shouldTerminate: false };
  }
}
