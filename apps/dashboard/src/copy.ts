export const dashboardCopy = {
  home: {
    heroSummary: "把持久化 run 压成一面飞行阵列，直接看模式收束、领翼变化和人工门的停顿位置。",
    signalNote: "小而美的本地阵列视图，不额外引入前端重依赖。",
    launchSummary: "启动时绑定 publish target，让主线对外落点清晰可控。",
    targetMatrixSummary: "把选择器、边界和文案策略明牌展示；后续扩 target metadata，不改主线 workflow。",
    approvalQueueSummary: "所有待人工确认的 publish_action 会在这里排成一条可扫描队列。",
    matrixControlsSummary: "用 approval、mode 和 target 组合筛选阵列，不需要跳出首页。",
    operatorDeckSummary: "把 demo 命令、关键 API、target detail 和重点 replay 收在同一块操作甲板里，第一次看效果不用再来回翻文档。",
    operatorDeckCommands: [
      {
        label: "Demo Seed",
        note: "一条命令拉起适合演示的阵列数据和 dashboard。",
        value: "corepack pnpm dashboard:demo",
      },
      {
        label: "Manual Gate",
        note: "生成一个会停在人工审批位的 run，方便直接看 replay 主线。",
        value: "corepack pnpm simulate -- --await-approval --target local-studio",
      },
    ],
    walkthroughTitle: "60-Second Walkthrough",
    walkthroughSteps: [
      "Start with `corepack pnpm dashboard:demo` to load a balanced showcase set.",
      "Scan Signal Wall first to read mode mix, lane mix, and approval pressure.",
      "Open one pending replay and one approved replay to compare manual gate versus resolved publish.",
    ],
  },
  replay: {
    flightTrackSummary: "把模式推进压成一条轨道，快速看到 run 如何从分散探索走到发布收束。",
    pulseSummary: "把系统脉冲压成几种语义颜色，区分审批、发布、领翼变化和普通推进。",
    approvalSummary: "这里收口人工门状态；pending 时可直接做决定，已决时则保留 reviewer、notes 和时间戳。",
    publishProfileSummary: "把当前 run 实际命中的 publish target 规则展开，方便确认边界、预填方式和 copy 策略。",
    approvalHistorySummary: "每次人工决策都会沉成 decision artifact，并沿着 replay 时间线保留下来。",
    publishSnapshotSummary: "批准后的 publish_action 会在这里解析成最终可打开的目标地址和草稿快照。",
    payloadSummary: "这里展示当前 run 实际解析出的预填字段，而不是 target 的静态能力说明。",
    lineageSummary: "把 artifact 上下游关系压成可扫描链路，快速看清 run 如何走到 publish 和人工决策。",
  },
} as const;
