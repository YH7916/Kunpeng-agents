import "./styles.css";

import { DEFAULT_DASHBOARD_STATE, renderDashboard, type DashboardState, type FormState, type MissionRun } from "./app.js";
import { applyCoordinationEnvelope, connectCoordinationFeed } from "./coordination-feed.js";

const rootElement = document.querySelector<HTMLDivElement>("#app");

if (!rootElement) {
  throw new Error("Dashboard root element not found.");
}

const root = rootElement;

const state: DashboardState = structuredClone(DEFAULT_DASHBOARD_STATE);
const coordinationUrl = "ws://127.0.0.1:8080";

function createDraftRun(missionDraft: string): MissionRun {
  const id = `run-${Date.now()}`;
  return {
    id,
    title: missionDraft.slice(0, 18) || "新任务",
    summary: "从任务台发起的新 run，初始处于 Kun，等待系统补齐上下文后再切换形态。",
    status: "active",
    form: "kun",
    urgency: "high",
    updatedAt: "刚刚",
    artifacts: 3,
    hints: ["scout -> gather-context", "composer -> create-brief"],
  };
}

function bindInteractions(): void {
  const textarea = document.querySelector<HTMLTextAreaElement>("[data-mission-draft]");
  textarea?.addEventListener("input", () => {
    state.missionDraft = textarea.value;
  });

  document.querySelectorAll<HTMLButtonElement>("[data-form-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeFormFilter = button.dataset.formFilter as FormState | "all";
      rerender();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-run-card]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedRunId = button.dataset.runCard ?? state.selectedRunId;
      rerender();
    });
  });

  document.querySelector<HTMLButtonElement>("[data-action='draft-run']")?.addEventListener("click", () => {
    const newRun = createDraftRun(state.missionDraft);
    state.runs.unshift(newRun);
    state.selectedRunId = newRun.id;
    state.activeFormFilter = "all";
    state.consoleHints = [
      "新的 run 已经生成，系统将在 Kun 下先补齐素材与约束。",
      "如果依赖开始收紧，控制台会把当前 run 推入 Peng 的关键路径收束视图。",
      "你可以继续添加任务，也可以在控制台观察工件流。",
    ];
    rerender();
  });
}

function rerender(): void {
  root.innerHTML = renderDashboard(state);
  bindInteractions();
}

rerender();

connectCoordinationFeed(coordinationUrl, (envelope) => {
  const next = applyCoordinationEnvelope(state, envelope);
  Object.assign(state, next);
  rerender();
});
