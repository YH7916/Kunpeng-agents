import { registerKunpengPlugin } from "@kunpeng/openclaw-plugin";

export interface DemoScenarioRunSummary {
  approvalStatus: string;
  mode: string;
  publishTargetKey: string | undefined;
  runId: string;
  status: string;
  summary: string;
}

export interface DemoScenarioLink {
  label: string;
  note: string;
  url: string;
}

function captureRunSummary(
  plugin: ReturnType<typeof registerKunpengPlugin>,
  runId: string,
): DemoScenarioRunSummary {
  const record = plugin.routes.runs.get(runId);

  if (!record) {
    throw new Error(`Expected seeded run ${runId} to exist.`);
  }

  return {
    approvalStatus: record.approvalStatus ?? "not_required",
    mode: record.mode,
    publishTargetKey: record.publishTargetKey,
    runId: record.runId,
    status: record.status,
    summary: record.summary,
  };
}

export function seedShowcaseRuns(
  plugin: ReturnType<typeof registerKunpengPlugin>,
): DemoScenarioRunSummary[] {
  const pendingDemo = plugin.routes.runs.start({
    idea: "为 Kunpeng 准备一条待人工审批的首发稿，突出 artifact-first 和 emergent coordination。",
    publishTargetKey: "local-demo",
  });

  const approvedStudio = plugin.routes.runs.start({
    idea: "为结构化 studio target 准备一条已经批准的技术稿，强调 replay 与 selector map。",
    publishTargetKey: "local-studio",
  });
  plugin.routes.approvals.decide(approvedStudio.runId, {
    verdict: "approved",
    reviewer: "demo-operator",
    notes: "Structured lane looks clear.",
  });

  const rejectedDemo = plugin.routes.runs.start({
    idea: "为本地 demo lane 准备一条需要被打回的草稿，测试 rejection 与 replay lineage。",
    publishTargetKey: "local-demo",
  });
  plugin.routes.approvals.decide(rejectedDemo.runId, {
    verdict: "rejected",
    reviewer: "demo-operator",
    notes: "Hook is fine, but the narrative is still too loose.",
  });

  const pendingStudio = plugin.routes.runs.start({
    idea: "为 local studio 再准备一条待审核稿，方便首页直接切换 Studio Lane。",
    publishTargetKey: "local-studio",
  });

  return [
    captureRunSummary(plugin, pendingDemo.runId),
    captureRunSummary(plugin, approvedStudio.runId),
    captureRunSummary(plugin, rejectedDemo.runId),
    captureRunSummary(plugin, pendingStudio.runId),
  ];
}

export function buildShowcaseLinks(
  runs: DemoScenarioRunSummary[],
  baseUrl: string,
): DemoScenarioLink[] {
  const normalizedBaseUrl = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
  const pendingReplay =
    runs.find((run) => run.approvalStatus === "pending" && run.publishTargetKey === "local-demo") ??
    runs.find((run) => run.approvalStatus === "pending");
  const approvedReplay =
    runs.find((run) => run.approvalStatus === "approved" && run.publishTargetKey === "local-studio") ??
    runs.find((run) => run.approvalStatus === "approved");

  const links: DemoScenarioLink[] = [
    {
      label: "Home",
      note: "先看 Signal Wall、Operator Deck 和 Run Registry。",
      url: `${normalizedBaseUrl}/`,
    },
    {
      label: "Pending Slice",
      note: "快速切到待人工审批视角。",
      url: `${normalizedBaseUrl}/?approval=pending`,
    },
    {
      label: "Studio Slice",
      note: "直接看 local-studio lane 的阵列分布。",
      url: `${normalizedBaseUrl}/?target=local-studio`,
    },
    {
      label: "Demo Target",
      note: "查看 local-demo 的 selector binding 与文案策略。",
      url: `${normalizedBaseUrl}/targets/local-demo`,
    },
    {
      label: "Studio Target",
      note: "查看 local-studio 的目标详情与 sample prefill URL。",
      url: `${normalizedBaseUrl}/targets/local-studio`,
    },
  ];

  if (pendingReplay) {
    links.splice(1, 0, {
      label: "Pending Replay",
      note: "优先演示人工审批停顿位、Flight Track 和 Timeline Pulse。",
      url: `${normalizedBaseUrl}/runs/${encodeURIComponent(pendingReplay.runId)}`,
    });
  }

  if (approvedReplay) {
    links.splice(Math.min(links.length, 3), 0, {
      label: "Approved Replay",
      note: "演示 resolved publish snapshot 和本地 publish 预填入口。",
      url: `${normalizedBaseUrl}/runs/${encodeURIComponent(approvedReplay.runId)}`,
    });
  }

  return links;
}
