export type FormState = "kun" | "peng" | "roost";

export interface MissionRun {
  id: string;
  title: string;
  summary: string;
  status: "active" | "awaiting_approval" | "completed";
  form: FormState;
  urgency: "normal" | "high" | "critical";
  updatedAt: string;
  artifacts: number;
  hints: string[];
}

export interface ArtifactFlowItem {
  id: string;
  type: string;
  producer: string;
  state: "settled" | "moving" | "blocked";
}

export interface BridgeArtifactDetail {
  id: string;
  type: string;
  producer: string;
  status: "pending" | "approved" | "rejected";
  preview: string;
}

export interface ClawHealth {
  id: string;
  role: string;
  health: "healthy" | "busy" | "degraded";
  throughput: string;
}

export interface DashboardState {
  missionDraft: string;
  activeFormFilter: FormState | "all";
  selectedRunId: string;
  runs: MissionRun[];
  artifactFlow: ArtifactFlowItem[];
  bridgeArtifacts: BridgeArtifactDetail[];
  consoleHints: string[];
  claws: ClawHealth[];
}

const FORM_LABELS: Record<FormState, string> = {
  kun: "Kun / 分散探索",
  peng: "Peng / 收束协同",
  roost: "Roost / 归巢沉淀",
};

const FORM_TONES: Record<FormState, string> = {
  kun: "低耦合、高探索",
  peng: "关键路径压缩",
  roost: "冻结结果与复盘",
};

export const DEFAULT_DASHBOARD_STATE: DashboardState = {
  missionDraft: "把最新用户需求压成一个可执行 run，并在关键路径进入 Peng 时收束上下文与外部动作。",
  activeFormFilter: "all",
  selectedRunId: "run-peng-01",
  runs: [
    {
      id: "run-peng-01",
      title: "OpenClaw 优化插件发布准备",
      summary: "已经进入 Peng，系统正在压缩上下文并准备对外动作。",
      status: "awaiting_approval",
      form: "peng",
      urgency: "critical",
      updatedAt: "刚刚",
      artifacts: 14,
      hints: ["envoy -> prepare-publish", "composer -> compress-context"],
    },
    {
      id: "run-kun-02",
      title: "多 claw 接入协议探索",
      summary: "仍处于 Kun，多个执行节点并行补齐协议边界和错误恢复策略。",
      status: "active",
      form: "kun",
      urgency: "high",
      updatedAt: "4 分钟前",
      artifacts: 9,
      hints: ["scout -> gather-context", "critic -> probe-edge-cases"],
    },
    {
      id: "run-roost-03",
      title: "本地控制台首版交付",
      summary: "已进入 Roost，任务结果、回放和经验摘要已经沉淀。",
      status: "completed",
      form: "roost",
      urgency: "normal",
      updatedAt: "18 分钟前",
      artifacts: 21,
      hints: ["archivist -> write-summary"],
    },
  ],
  artifactFlow: [
    { id: "brief-17", type: "brief", producer: "scout", state: "settled" },
    { id: "spec-22", type: "spec", producer: "composer", state: "moving" },
    { id: "critique-23", type: "critique", producer: "critic", state: "moving" },
    { id: "launch-pack-31", type: "launch_pack", producer: "composer", state: "blocked" },
    { id: "publish-action-32", type: "publish_action", producer: "envoy", state: "moving" },
  ],
  bridgeArtifacts: [
    {
      id: "bridge-message-1",
      type: "bridge.message",
      producer: "nanobot-gateway",
      status: "approved",
      preview: "hello from bridge",
    },
  ],
  consoleHints: [
    "Peng 已触发：关键路径从 spec -> launch_pack -> publish_action 收束。",
    "Gate 正在等待人工批准，系统保持协同焦点但不越过治理边界。",
    "当前建议优先处理 envoy 的对外动作，再回收 composer 的压缩上下文。",
  ],
  claws: [
    { id: "scout", role: "线索补料", health: "healthy", throughput: "18 artifacts / h" },
    { id: "composer", role: "压缩成形", health: "busy", throughput: "11 artifacts / h" },
    { id: "critic", role: "质量回路", health: "healthy", throughput: "9 reviews / h" },
    { id: "envoy", role: "外部动作", health: "degraded", throughput: "3 actions / h" },
  ],
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderRunCard(run: MissionRun, isSelected: boolean): string {
  return `
    <button class="run-card${isSelected ? " is-selected" : ""}" data-run-card="${run.id}">
      <div class="run-card__meta">
        <span class="run-card__chip is-${run.form}">${FORM_LABELS[run.form]}</span>
        <span class="run-card__urgency is-${run.urgency}">${run.urgency}</span>
      </div>
      <h3>${escapeHtml(run.title)}</h3>
      <p>${escapeHtml(run.summary)}</p>
      <div class="run-card__footer">
        <span>${run.artifacts} artifacts</span>
        <span>${escapeHtml(run.updatedAt)}</span>
      </div>
    </button>
  `;
}

function renderArtifact(item: ArtifactFlowItem): string {
  return `
    <div class="artifact is-${item.state}">
      <span class="artifact__type">${escapeHtml(item.type)}</span>
      <span class="artifact__producer">${escapeHtml(item.producer)}</span>
      <span class="artifact__state">${escapeHtml(item.state)}</span>
    </div>
  `;
}

function renderClaw(claw: ClawHealth): string {
  return `
    <div class="claw">
      <div>
        <strong>${escapeHtml(claw.id)}</strong>
        <p>${escapeHtml(claw.role)}</p>
      </div>
      <div class="claw__metrics">
        <span class="claw__health is-${claw.health}">${escapeHtml(claw.health)}</span>
        <span>${escapeHtml(claw.throughput)}</span>
      </div>
    </div>
  `;
}

function renderBridgeArtifact(artifact: BridgeArtifactDetail): string {
  return `
    <div class="bridge-artifact">
      <div class="bridge-artifact__meta">
        <strong>${escapeHtml(artifact.type)}</strong>
        <span>${escapeHtml(artifact.status)}</span>
      </div>
      <p>${escapeHtml(artifact.preview)}</p>
      <span class="bridge-artifact__source">${escapeHtml(artifact.producer)} · ${escapeHtml(artifact.id)}</span>
    </div>
  `;
}

export function renderDashboard(state: DashboardState = DEFAULT_DASHBOARD_STATE): string {
  const visibleRuns =
    state.activeFormFilter === "all"
      ? state.runs
      : state.runs.filter((run) => run.form === state.activeFormFilter);

  const selectedRun =
    state.runs.find((run) => run.id === state.selectedRunId) ?? state.runs[0] ?? null;

  const selectedForm = selectedRun?.form ?? "kun";

  return `
    <div class="shell">
      <header class="shell__header">
        <div>
          <p class="eyebrow">Kunpeng Local Control Surface</p>
          <h1>任务台与控制台</h1>
        </div>
        <div class="header-stats">
          <div>
            <span>当前形态</span>
            <strong>${FORM_LABELS[selectedForm]}</strong>
          </div>
          <div>
            <span>运行中的 run</span>
            <strong>${state.runs.filter((run) => run.status !== "completed").length}</strong>
          </div>
        </div>
      </header>

      <main class="layout">
        <section class="panel panel-mission">
          <div class="panel__header">
            <div>
              <p class="eyebrow">Mission Desk</p>
              <h2>任务台</h2>
            </div>
            <p class="panel__summary">
              业务侧只需要提交任务、选择模板、跟踪结果。复杂编排和形态变化留给 Kunpeng 内核。
            </p>
          </div>

          <div class="composer">
            <label for="mission-draft">新任务草案</label>
            <textarea id="mission-draft" data-mission-draft>${escapeHtml(state.missionDraft)}</textarea>
            <div class="composer__footer">
              <div class="filter-bar">
                <button class="filter-button${state.activeFormFilter === "all" ? " is-active" : ""}" data-form-filter="all">全部</button>
                <button class="filter-button${state.activeFormFilter === "kun" ? " is-active" : ""}" data-form-filter="kun">Kun</button>
                <button class="filter-button${state.activeFormFilter === "peng" ? " is-active" : ""}" data-form-filter="peng">Peng</button>
                <button class="filter-button${state.activeFormFilter === "roost" ? " is-active" : ""}" data-form-filter="roost">Roost</button>
              </div>
              <button class="primary-action" data-action="draft-run">生成试运行</button>
            </div>
          </div>

          <div class="run-stack">
            ${visibleRuns.map((run) => renderRunCard(run, run.id === selectedRun?.id)).join("")}
          </div>
        </section>

        <section class="panel panel-console">
          <div class="panel__header">
            <div>
              <p class="eyebrow">Control Console</p>
              <h2>控制台</h2>
            </div>
            <p class="panel__summary">
              观察形态变化、工件流、协调提示与 claw 健康度。这里不是看 leader，而是看系统怎样变形。
            </p>
          </div>

          <div class="console-hero">
            <div>
              <span class="console-hero__label">形态变化</span>
              <strong>${FORM_LABELS[selectedForm]}</strong>
              <p>${FORM_TONES[selectedForm]}</p>
            </div>
            <div class="console-hero__focus">
              <span>协调焦点</span>
              <strong>${selectedRun ? escapeHtml(selectedRun.hints[0] ?? "系统保持分散协同") : "暂无活动 run"}</strong>
            </div>
          </div>

          <div class="console-grid">
            <article class="console-card">
              <h3>协调提示</h3>
              <ul>
                ${state.consoleHints.map((hint) => `<li>${escapeHtml(hint)}</li>`).join("")}
              </ul>
            </article>

            <article class="console-card">
              <h3>工件流</h3>
              <div class="artifact-flow">
                ${state.artifactFlow.map(renderArtifact).join("")}
              </div>
            </article>

            <article class="console-card">
              <h3>桥接工件</h3>
              <div class="bridge-artifact-list">
                ${state.bridgeArtifacts.map(renderBridgeArtifact).join("")}
              </div>
            </article>

            <article class="console-card">
              <h3>执行节点健康</h3>
              <div class="claw-grid">
                ${state.claws.map(renderClaw).join("")}
              </div>
            </article>

            <article class="console-card console-card--run">
              <h3>当前选中 run</h3>
              ${
                selectedRun
                  ? `
                    <div class="selected-run">
                      <strong>${escapeHtml(selectedRun.title)}</strong>
                      <p>${escapeHtml(selectedRun.summary)}</p>
                      <div class="selected-run__meta">
                        <span>${escapeHtml(selectedRun.status)}</span>
                        <span>${selectedRun.artifacts} artifacts</span>
                        <span>${escapeHtml(selectedRun.updatedAt)}</span>
                      </div>
                    </div>
                  `
                  : "<p>当前筛选条件下没有 run。</p>"
              }
            </article>
          </div>
        </section>
      </main>
    </div>
  `;
}
