import { assign, createActor, setup } from "xstate";

import type { Mode } from "@kunpeng/shared";

export interface ModeSignals {
  dependencyDensity: number;
  crossAgentHandoffs: number;
  reworkOpen: number;
  externalActionPending: boolean;
  publishApproved: boolean;
  summaryWritten: boolean;
}

export interface ModeTransitionResult {
  from: Mode;
  to: Mode;
  reason: string;
}

interface ModeContext {
  reason: string;
}

type ModeEvent = {
  type: "signals.updated";
  signals: ModeSignals;
};

function shouldEnterPeng(signals: ModeSignals): boolean {
  return (
    signals.reworkOpen > 0 ||
    signals.externalActionPending ||
    signals.dependencyDensity >= 0.9 ||
    signals.crossAgentHandoffs >= 3
  );
}

function shouldEnterRoost(signals: ModeSignals): boolean {
  return signals.publishApproved || signals.summaryWritten;
}

function describePengReason(signals: ModeSignals): string {
  if (signals.reworkOpen > 0) {
    return "Spec 被打回后返工压力上升，系统进入 Peng 以加速收敛。";
  }

  if (signals.externalActionPending) {
    return "对外发布窗口已经打开，系统进入 Peng 以聚合执行。";
  }

  return "依赖密度和跨角色交接都在上升，系统开始从分散探索转向收敛。";
}

function describeRoostReason(signals: ModeSignals): string {
  if (signals.summaryWritten) {
    return "归档工件已生成，本轮 run 进入 Roost。";
  }

  if (signals.publishApproved) {
    return "对外动作已经准备完成，系统切入 Roost 做归档与复盘。";
  }

  return "关键收敛动作已经完成，系统开始归巢。";
}

const modeMachine = setup({
  types: {
    context: {} as ModeContext,
    events: {} as ModeEvent,
    input: {} as { initialReason: string },
  },
}).createMachine({
  id: "kunpeng-mode",
  context: ({ input }) => ({
    reason: input.initialReason,
  }),
  initial: "kun",
  states: {
    kun: {
      on: {
        "signals.updated": {
          guard: ({ event }) => shouldEnterPeng(event.signals),
          target: "peng",
          actions: assign({
            reason: ({ event }) => describePengReason(event.signals),
          }),
        },
      },
    },
    peng: {
      on: {
        "signals.updated": {
          guard: ({ event }) => shouldEnterRoost(event.signals),
          target: "roost",
          actions: assign({
            reason: ({ event }) => describeRoostReason(event.signals),
          }),
        },
      },
    },
    roost: {},
  },
});

export class ModeCoordinator {
  private readonly actor = createActor(modeMachine, {
    input: {
      initialReason: "Run starts in Kun mode.",
    },
  });

  public constructor() {
    this.actor.start();
  }

  public getMode(): Mode {
    return this.actor.getSnapshot().value as Mode;
  }

  public update(signals: ModeSignals): ModeTransitionResult | null {
    const before = this.actor.getSnapshot();
    const from = before.value as Mode;

    this.actor.send({
      type: "signals.updated",
      signals,
    });

    const after = this.actor.getSnapshot();
    const to = after.value as Mode;

    if (from === to) {
      return null;
    }

    return {
      from,
      to,
      reason: after.context.reason,
    };
  }
}

