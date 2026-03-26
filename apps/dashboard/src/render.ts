import type { ReplayPayload } from "@kunpeng/core";
import {
  DEFAULT_PUBLISH_TARGET_KEY,
  describePublishTarget,
  type ApprovalItem,
  type ApprovalStatus,
} from "@kunpeng/shared";

import type { RunApprovalFilter, RunModeFilter, RunTargetFilter } from "./filters.js";
import type { PublishTargetDefinition } from "./publish-targets.js";
import { dashboardCopy } from "./copy.js";
import { buildReplayView } from "./replay-view.js";
import type { RunMatrixItem } from "./run-matrix.js";
import type { PublishTargetDetailView } from "./target-view.js";

function getFlockCanvasScript(): string {
  return `
class FlockCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.boids = [];
    this.animationId = null;
    this.state = { mode: 'Kun', leadAgentId: null, agentCount: 5 };
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.canvas.width = this.canvas.offsetWidth;
    this.canvas.height = this.canvas.offsetHeight;
  }

  updateState(state) {
    this.state = { ...this.state, ...state };
    this.adjustBoidCount();
  }

  adjustBoidCount() {
    const diff = this.state.agentCount - this.boids.length;
    if (diff > 0) {
      for (let i = 0; i < diff; i++) {
        this.boids.push(this.createBoid(\`agent-\${this.boids.length}\`));
      }
    } else if (diff < 0) {
      this.boids = this.boids.slice(0, this.state.agentCount);
    }
  }

  createBoid(agentId) {
    return {
      x: Math.random() * this.canvas.width,
      y: Math.random() * this.canvas.height,
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2,
      isLead: false,
      agentId,
      trail: []
    };
  }

  updateBoids() {
    const { mode } = this.state;
    for (const boid of this.boids) {
      boid.isLead = boid.agentId === this.state.leadAgentId;
      let cx = 0, cy = 0, sx = 0, sy = 0, ax = 0, ay = 0, count = 0;

      for (const other of this.boids) {
        if (other === boid) continue;
        const dx = other.x - boid.x, dy = other.y - boid.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 100) {
          cx += other.x; cy += other.y;
          ax += other.vx; ay += other.vy;
          count++;
          if (dist < 30) { sx -= dx; sy -= dy; }
        }
      }

      if (count > 0) {
        cx /= count; cy /= count; ax /= count; ay /= count;
        const cohesion = mode === 'Peng' ? 0.01 : 0.005;
        const alignment = mode === 'Peng' ? 0.05 : 0.02;
        boid.vx += (cx - boid.x) * cohesion + sx * 0.05 + ax * alignment;
        boid.vy += (cy - boid.y) * cohesion + sy * 0.05 + ay * alignment;
      }

      const speed = Math.sqrt(boid.vx * boid.vx + boid.vy * boid.vy);
      const maxSpeed = mode === 'Peng' ? 3 : 2;
      if (speed > maxSpeed) {
        boid.vx = (boid.vx / speed) * maxSpeed;
        boid.vy = (boid.vy / speed) * maxSpeed;
      }

      boid.x += boid.vx; boid.y += boid.vy;
      if (boid.x < 0) boid.x = this.canvas.width;
      if (boid.x > this.canvas.width) boid.x = 0;
      if (boid.y < 0) boid.y = this.canvas.height;
      if (boid.y > this.canvas.height) boid.y = 0;

      boid.trail.push({ x: boid.x, y: boid.y });
      if (boid.trail.length > 15) boid.trail.shift();
    }
  }

  draw() {
    const { mode } = this.state;
    this.ctx.fillStyle = 'rgba(10, 10, 10, 0.15)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    for (const boid of this.boids) {
      if (boid.trail.length > 1) {
        for (let i = 0; i < boid.trail.length - 1; i++) {
          const alpha = (i / boid.trail.length) * 0.3;
          this.ctx.strokeStyle = boid.isLead ? \`rgba(251, 191, 36, \${alpha})\` :
            mode === 'Peng' ? \`rgba(96, 165, 250, \${alpha})\` : \`rgba(110, 231, 183, \${alpha})\`;
          this.ctx.lineWidth = 1.5;
          this.ctx.beginPath();
          this.ctx.moveTo(boid.trail[i].x, boid.trail[i].y);
          this.ctx.lineTo(boid.trail[i + 1].x, boid.trail[i + 1].y);
          this.ctx.stroke();
        }
      }
    }

    if (mode === 'Peng') {
      this.ctx.strokeStyle = 'rgba(100, 200, 255, 0.2)';
      this.ctx.lineWidth = 1;
      for (let i = 0; i < this.boids.length; i++) {
        for (let j = i + 1; j < this.boids.length; j++) {
          const dx = this.boids[j].x - this.boids[i].x;
          const dy = this.boids[j].y - this.boids[i].y;
          if (Math.sqrt(dx * dx + dy * dy) < 100) {
            this.ctx.beginPath();
            this.ctx.moveTo(this.boids[i].x, this.boids[i].y);
            this.ctx.lineTo(this.boids[j].x, this.boids[j].y);
            this.ctx.stroke();
          }
        }
      }
    }

    for (const boid of this.boids) {
      const size = boid.isLead ? 8 : 5;
      const color = boid.isLead ? '#fbbf24' : mode === 'Peng' ? '#60a5fa' : '#6ee7b7';

      if (boid.isLead) {
        const gradient = this.ctx.createRadialGradient(boid.x, boid.y, 0, boid.x, boid.y, 20);
        gradient.addColorStop(0, 'rgba(251, 191, 36, 0.4)');
        gradient.addColorStop(1, 'rgba(251, 191, 36, 0)');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(boid.x - 20, boid.y - 20, 40, 40);
      }

      this.ctx.fillStyle = color;
      this.ctx.shadowBlur = boid.isLead ? 15 : 8;
      this.ctx.shadowColor = color;
      this.ctx.beginPath();
      this.ctx.arc(boid.x, boid.y, size, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.shadowBlur = 0;
    }
  }

  start() {
    const animate = () => {
      this.updateBoids();
      this.draw();
      this.animationId = requestAnimationFrame(animate);
    };
    animate();
  }

  stop() {
    if (this.animationId) cancelAnimationFrame(this.animationId);
  }
}
`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function compactTime(value: string): string {
  return value.replace("T", " ").replace("Z", "").slice(0, 16);
}

function resolveModeCaption(mode: string): string {
  switch (mode) {
    case "kun":
      return "distributed scouting and weak coupling";
    case "peng":
      return "tight formation and lead compression";
    case "roost":
      return "archival closure and cooldown";
    default:
      return "runtime mode transition";
  }
}

type TimelineTone = "approval" | "lead" | "mode" | "publish" | "system";

function resolveTimelineTone(input: {
  actor: string;
  summary: string;
}): TimelineTone {
  const actor = input.actor.toLowerCase();
  const summary = input.summary.toLowerCase();

  if (summary.includes("approval") || summary.includes("reject") || actor === "user") {
    return "approval";
  }

  if (summary.includes("publish") || summary.includes("draft") || summary.includes("envoy")) {
    return "publish";
  }

  if (summary.includes("lead") || summary.includes("wing") || actor.includes("composer")) {
    return "lead";
  }

  if (summary.includes("mode") || summary.includes("peng") || summary.includes("roost") || summary.includes("kun")) {
    return "mode";
  }

  return "system";
}

function resolveTimelineToneLabel(tone: TimelineTone): string {
  switch (tone) {
    case "approval":
      return "approval gate";
    case "publish":
      return "publish lane";
    case "lead":
      return "lead signal";
    case "mode":
      return "mode shift";
    default:
      return "system pulse";
  }
}

function buildModeCounts(runs: RunMatrixItem[]): Array<{
  count: number;
  key: "kun" | "peng" | "roost";
  label: string;
}> {
  const counts = {
    kun: 0,
    peng: 0,
    roost: 0,
  };

  for (const run of runs) {
    if (run.record.mode === "kun" || run.record.mode === "peng" || run.record.mode === "roost") {
      counts[run.record.mode] += 1;
    }
  }

  return [
    { key: "kun", label: "Kun", count: counts.kun },
    { key: "peng", label: "Peng", count: counts.peng },
    { key: "roost", label: "Roost", count: counts.roost },
  ];
}

function buildLaneCounts(
  runs: RunMatrixItem[],
  targets: PublishTargetDefinition[],
): Array<{
  count: number;
  key: string;
  label: string;
}> {
  return targets
    .filter((target) => target.availability === "active")
    .map((target) => ({
      key: target.key,
      label: target.label,
      count: runs.filter((run) => run.record.publishTargetKey === target.key).length,
    }));
}

function buildRunsFilterHref(input: {
  approval: RunApprovalFilter;
  mode: RunModeFilter;
  target: RunTargetFilter;
}): string {
  const params = new URLSearchParams();

  if (input.approval !== "all") {
    params.set("approval", input.approval);
  }

  if (input.mode !== "all") {
    params.set("mode", input.mode);
  }

  if (input.target !== "all") {
    params.set("target", input.target);
  }

  const query = params.toString();
  return query.length > 0 ? `/?${query}` : "/";
}

function resolveApprovalFilterLabel(filter: RunApprovalFilter): string {
  switch (filter) {
    case "pending":
      return "approval: pending";
    case "approved":
      return "approval: approved";
    case "rejected":
      return "approval: rejected";
    case "not_required":
      return "approval: no manual gate";
    default:
      return "approval: all";
  }
}

function resolveModeFilterLabel(filter: RunModeFilter): string {
  return filter === "all" ? "mode: all" : `mode: ${filter}`;
}

function resolveTargetFilterLabel(filter: RunTargetFilter, targets: PublishTargetDefinition[]): string {
  if (filter === "all") {
    return "target: all";
  }

  return `target: ${targets.find((target) => target.key === filter)?.label ?? filter}`;
}

function resolveRunApprovalLabel(status: string | undefined): string {
  switch (status) {
    case "approved":
      return "approved lane";
    case "rejected":
      return "rejected branch";
    case "not_required":
      return "autonomous lane";
    default:
      return "manual gate open";
  }
}

function resolveRunLaneLabel(targetKey: string | undefined): string {
  switch (targetKey) {
    case "local-demo":
      return "editorial lane";
    case "local-studio":
      return "studio lane";
    case "github-issue-draft":
      return "prototype lane";
    default:
      return "target lane";
  }
}

function resolveRunCardClass(input: {
  approvalStatus: string | undefined;
  mode: string;
  publishTargetKey: string | undefined;
}): string {
  const classes = ["run-card"];
  classes.push(input.approvalStatus ?? "pending");

  if (input.publishTargetKey === "local-demo") {
    classes.push("target-demo");
  } else if (input.publishTargetKey === "local-studio") {
    classes.push("target-studio");
  } else {
    classes.push("target-generic");
  }

  classes.push(`mode-${input.mode}`);

  return classes.join(" ");
}

function matchesRunsFilter(
  current: {
    approval: RunApprovalFilter;
    mode: RunModeFilter;
    target: RunTargetFilter;
  },
  candidate: {
    approval: RunApprovalFilter;
    mode: RunModeFilter;
    target: RunTargetFilter;
  },
): boolean {
  return (
    current.approval === candidate.approval &&
    current.mode === candidate.mode &&
    current.target === candidate.target
  );
}

function buildQuickFilterPresets(
  targets: PublishTargetDefinition[],
): Array<{
  approval: RunApprovalFilter;
  description: string;
  label: string;
  mode: RunModeFilter;
  target: RunTargetFilter;
}> {
  const presets: Array<{
    approval: RunApprovalFilter;
    description: string;
    label: string;
    mode: RunModeFilter;
    target: RunTargetFilter;
  }> = [
    {
      approval: "pending",
      description: "manual review queue",
      label: "Pending Review",
      mode: "all",
      target: "all",
    },
    {
      approval: "all",
      description: "active formation runs",
      label: "Peng Focus",
      mode: "peng",
      target: "all",
    },
    {
      approval: "all",
      description: "completed archive lane",
      label: "Roost Archive",
      mode: "roost",
      target: "all",
    },
  ];

  if (targets.some((target) => target.key === "local-demo")) {
    presets.push({
      approval: "all",
      description: "editorial sandbox path",
      label: "Demo Lane",
      mode: "all",
      target: "local-demo",
    });
  }

  if (targets.some((target) => target.key === "local-studio")) {
    presets.push({
      approval: "all",
      description: "structured studio path",
      label: "Studio Lane",
      mode: "all",
      target: "local-studio",
    });
  }

  return presets;
}

function renderBindingRows(input: {
  items: Array<{
    label: string;
    meta: string;
    value: string;
  }>;
  title: string;
}): string {
  if (input.items.length === 0) {
    return "";
  }

  return `
    <section class="binding-group">
      <div class="binding-title">${escapeHtml(input.title)}</div>
      <div class="binding-stack">
        ${input.items
          .map(
            (item) => `
              <div class="binding-row">
                <span class="meta-label">${escapeHtml(item.label)}</span>
                <strong>${escapeHtml(item.value)}</strong>
                <small>${escapeHtml(item.meta)}</small>
              </div>`,
          )
          .join("")}
      </div>
    </section>`;
}

function renderPublishTargetCard(target: PublishTargetDefinition): string {
  const presentation = describePublishTarget(target);
  const selectorRows = presentation.selectorBindings.map((binding) => ({
    label: binding.label,
    meta: binding.status === "required" ? "required" : "not used",
    value: binding.selector ?? "not used",
  }));
  const prefillRows = presentation.prefillBindings.map((binding) => ({
    label: binding.label,
    meta: binding.mode === "selector" ? "selector" : "query param",
    value: binding.value,
  }));
  const queryDefaultRows = presentation.queryDefaultBindings.map((binding) => ({
    label: binding.label,
    meta: "default",
    value: binding.value,
  }));

  return `
    <article class="target-card ${target.availability === "prototype" ? "prototype" : ""}">
      <div class="run-top">
        <div>
          <span class="badge ${target.availability === "active" ? "approved" : "pending"}">${escapeHtml(presentation.availabilityLabel)}</span>
          <h3 style="margin-top:10px;">${escapeHtml(target.label)}</h3>
        </div>
        <span class="button ghost">${escapeHtml(target.key)}</span>
      </div>
      <p class="summary">${escapeHtml(target.notes ?? "当前 target 已绑定选择器、目标地址和 copy profile，可直接挂进 publish_action contract。")}</p>
      <div class="chip-strip">
        <span class="chip">${escapeHtml(presentation.boundaryChipLabel)}</span>
        <span class="chip">${escapeHtml(presentation.prefillStrategyChipLabel)}</span>
        <span class="chip">${escapeHtml(presentation.runIdChipLabel)}</span>
        <span class="chip">${escapeHtml(presentation.titleChipLabel)}</span>
        <span class="chip">${escapeHtml(presentation.supportPolicyLabel)}</span>
        <span class="chip">${escapeHtml(presentation.footerPolicyLabel)}</span>
      </div>
      ${
        presentation.queryDefaultBindings.length > 0
          ? `<div class="artifact-meta">query defaults: ${escapeHtml(presentation.queryDefaultsLabel)}</div>`
          : ""
      }
      <div class="artifact-meta">prefill bindings: ${escapeHtml(presentation.prefillBindingLabel)}</div>
      <div class="artifact-meta">destination: ${escapeHtml(target.destinationPath)}</div>
      <div class="link-row">
        <a class="button primary" href="/targets/${encodeURIComponent(target.key)}">Inspect Target</a>
        <span class="button ghost">${escapeHtml(presentation.startable ? "startable" : "registry only")}</span>
      </div>
      <details class="binding-panel">
        <summary>Inspect Bindings</summary>
        ${renderBindingRows({
          title: "Prefill Fields",
          items: prefillRows,
        })}
        ${renderBindingRows({
          title: "Selector State",
          items: selectorRows,
        })}
        ${renderBindingRows({
          title: "Query Defaults",
          items: queryDefaultRows,
        })}
      </details>
    </article>`;
}

function buildOperatorDeckItems(input: {
  approvals: ApprovalItem[];
  publishTargets: PublishTargetDefinition[];
  runs: RunMatrixItem[];
}): Array<{
  href: string;
  label: string;
  summary: string;
  title: string;
}> {
  const items: Array<{
    href: string;
    label: string;
    summary: string;
    title: string;
  }> = [
    {
      href: "/api/runs",
      label: "Run API",
      summary: "直接查看当前 run feed，验证筛选和持久化输出。",
      title: "Inspect Run Feed",
    },
    {
      href: "/api/publish-targets",
      label: "Target API",
      summary: "打开共享 target registry，看选择器、query defaults 和边界标签。",
      title: "Read Target Registry",
    },
  ];

  const focusRunId = input.approvals.find((approval) => approval.status === "pending")?.runId ?? input.runs[0]?.record.runId;
  if (focusRunId) {
    items.unshift({
      href: `/runs/${encodeURIComponent(focusRunId)}`,
      label: "Focus Replay",
      summary: "优先跳到最值得看的 replay：有待审批就看待审批，否则直接看最新 run。",
      title: "Open The Live Replay",
    });
  }

  for (const key of ["local-demo", "local-studio"] as const) {
    const target = input.publishTargets.find((candidate) => candidate.key === key && candidate.availability === "active");
    if (!target) {
      continue;
    }

    items.push({
      href: `/targets/${encodeURIComponent(target.key)}`,
      label: target.key,
      summary: `查看 ${target.label} 的 selector binding、目标路径和预填策略。`,
      title: `${target.label} Detail`,
    });
  }

  return items;
}

function layout(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <style>
      :root {
        --bg:#efe8dc; --surface:rgba(255,252,247,.8); --surface-strong:rgba(255,255,255,.88);
        --text:#16241f; --muted:#617067; --line:rgba(22,36,31,.12); --accent:#145844;
        --accent-soft:rgba(20,88,68,.12); --warning:#945524; --danger:#8c3434; --shadow:0 24px 72px rgba(54,46,29,.12);
      }
      *{box-sizing:border-box} html{scroll-behavior:smooth}
      body{
        margin:0; color:var(--text); font-family:"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
        background:
          radial-gradient(circle at 15% 12%, rgba(20,88,68,.12), transparent 0 24rem),
          radial-gradient(circle at 82% 8%, rgba(148,85,36,.1), transparent 0 18rem),
          linear-gradient(180deg,#f8f3ea 0%,var(--bg) 100%);
        min-height:100vh; overflow-x:hidden; position:relative;
      }
      body::before{
        content:""; position:fixed; inset:0; pointer-events:none; opacity:.52;
        background-image:
          linear-gradient(rgba(22,36,31,.04) 1px, transparent 1px),
          linear-gradient(90deg, rgba(22,36,31,.04) 1px, transparent 1px);
        background-size:44px 44px; mask-image:radial-gradient(circle at center, black 42%, transparent 86%);
        animation:gridDrift 18s linear infinite;
      }
      a{color:inherit;text-decoration:none} h1,h2,h3,p{margin:0}
      .shell{width:min(1320px,calc(100vw - 36px));margin:0 auto;padding:26px 0 60px}
      .hero,.panel,.run-card,.approval-card,.artifact,.timeline-row,.timeline-card{
        position:relative; overflow:hidden; border:1px solid var(--line); background:var(--surface); backdrop-filter:blur(12px);
        box-shadow:var(--shadow);
      }
      .hero{
        padding:28px; border-radius:34px; background:
        linear-gradient(135deg, rgba(255,255,255,.9), rgba(244,236,222,.76)),
        radial-gradient(circle at top right, rgba(20,88,68,.18), transparent 38%);
      }
      .hero-grid,.dashboard-grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(320px,.85fr);gap:22px}
      .hero-copy{display:grid;gap:16px;align-content:start}
      .eyebrow,.badge{
        display:inline-flex; width:fit-content; align-items:center; padding:7px 11px; border-radius:999px;
        font-size:12px; font-weight:700; letter-spacing:.1em; text-transform:uppercase;
      }
      .eyebrow{background:rgba(255,255,255,.72); color:var(--accent); border:1px solid rgba(20,88,68,.12)}
      .badge{background:var(--accent-soft); color:var(--accent)}
      .badge.pending{background:rgba(148,85,36,.12);color:var(--warning)}
      .badge.approved{background:rgba(20,88,68,.12);color:var(--accent)}
      .badge.rejected{background:rgba(140,52,52,.12);color:var(--danger)}
      h1{font-size:clamp(2.8rem,7vw,5.7rem);line-height:.92;letter-spacing:-.06em;max-width:9ch}
      h2{font-size:clamp(1.5rem,2vw,2rem);letter-spacing:-.04em}
      .summary,.section-copy,.hero-copy p,.signal-note,.approval-card p,.artifact-meta,.artifact-body,.timeline-row small,.timeline-card small,.meta{color:var(--muted);line-height:1.7}
      .nav,.filter-strip,.form-actions,.link-row,.hero-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
      .filter-grid{display:grid;gap:12px;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:14px}
      .active-filter-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:14px 0 8px}
      .active-filter-chip{
        display:inline-flex;align-items:center;gap:10px;padding:10px 14px;border-radius:999px;background:rgba(20,88,68,.1);
        color:var(--accent);border:1px solid rgba(20,88,68,.12);font-size:12px;letter-spacing:.06em;text-transform:uppercase;
      }
      .quick-filter-row{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));margin:14px 0}
      .quick-filter-chip{
        display:grid;gap:6px;padding:14px 16px;border-radius:22px;border:1px solid rgba(22,36,31,.08);
        background:rgba(255,255,255,.62);transition:transform .18s ease,border-color .18s ease,background .18s ease;
      }
      .quick-filter-chip:hover{transform:translateY(-2px);border-color:rgba(20,88,68,.24)}
      .quick-filter-chip span{color:var(--muted);font-size:12px;letter-spacing:.08em;text-transform:uppercase}
      .quick-filter-chip strong{font-size:15px;line-height:1.45;letter-spacing:-.02em}
      .quick-filter-chip.active{
        border-color:transparent;background:linear-gradient(145deg,#145844,#1f785f);color:white;box-shadow:0 18px 34px rgba(20,88,68,.18);
      }
      .quick-filter-chip.active span{color:rgba(255,255,255,.72)}
      .queue-caption{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
      .button{
        display:inline-flex; align-items:center; justify-content:center; min-height:42px; padding:10px 15px; border-radius:999px;
        border:1px solid var(--line); background:rgba(255,255,255,.78); font:inherit; transition:transform .18s ease, box-shadow .18s ease;
      }
      button.button{cursor:pointer}
      .button:hover{transform:translateY(-1px);box-shadow:0 10px 20px rgba(30,40,30,.08)}
      .button:active{transform:translateY(0)}
      .button.primary{background:linear-gradient(135deg,#145844,#1f785f);border-color:transparent;color:white}
      .button.ghost{background:transparent}
      .signal-board,.publish-form,.panel{padding:22px;border-radius:30px}
      .signal-board{display:grid;gap:16px}
      .signal-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
      .signal-cell{
        min-height:88px; padding:12px; border-radius:18px; border:1px solid rgba(22,36,31,.08); background:rgba(255,255,255,.48);
        display:grid; align-content:space-between;
      }
      .signal-cell,.signal-cluster,.target-card,.run-card,.timeline-card,.journey-node{animation:riseIn .56s cubic-bezier(.2,.8,.2,1) both}
      .signal-detail-grid{display:grid;gap:12px;grid-template-columns:repeat(2,minmax(0,1fr))}
      .signal-cluster{
        display:grid;gap:10px;padding:14px 16px;border-radius:22px;border:1px solid rgba(22,36,31,.08);background:rgba(255,255,255,.52);
      }
      .signal-cluster strong{font-size:15px;line-height:1.45;letter-spacing:-.02em}
      .signal-stack{display:grid;gap:8px}
      .signal-row{
        display:grid;gap:6px;padding:10px 12px;border-radius:16px;border:1px solid rgba(22,36,31,.08);background:rgba(255,255,255,.56);
      }
      .signal-row-top{display:flex;justify-content:space-between;gap:12px;align-items:center}
      .signal-bar{height:8px;border-radius:999px;background:rgba(22,36,31,.08);overflow:hidden}
      .signal-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#145844,#1f785f);transform-origin:left center;animation:barGrow .9s cubic-bezier(.2,.8,.2,1) both}
      .signal-fill.warning{background:linear-gradient(90deg,#945524,#c9843d)}
      .signal-fill.neutral{background:linear-gradient(90deg,#5f6d65,#89958d)}
      .signal-cell span,.meta-label{color:var(--muted);font-size:12px;letter-spacing:.06em;text-transform:uppercase}
      .signal-cell strong,.metric,.run-card h3{font-size:clamp(1.3rem,2vw,2.2rem);line-height:1;letter-spacing:-.05em}
      .signal-cell.accent strong{color:var(--accent)} .signal-cell.warning strong{color:var(--warning)} .signal-cell.danger strong{color:var(--danger)}
      .signal-radar{height:168px;border-radius:24px;border:1px solid rgba(22,36,31,.08);background:radial-gradient(circle, rgba(20,88,68,.14), rgba(255,255,255,.32) 54%, transparent 54%);position:relative}
      .signal-radar::before,.signal-radar::after{
        content:""; position:absolute; inset:50% auto auto 50%; translate:-50% -50%; border-radius:50%;
      }
      .signal-radar::before{width:160px;height:160px;border:1px solid rgba(20,88,68,.16);box-shadow:0 0 0 28px rgba(20,88,68,.05),0 0 0 56px rgba(20,88,68,.03)}
      .signal-radar::after{width:14px;height:14px;background:var(--accent);box-shadow:0 0 0 10px rgba(20,88,68,.12);animation:radarPulse 2.8s ease-out infinite}
      .section{margin-top:22px}
      .section-head{display:flex;justify-content:space-between;gap:14px;align-items:end;flex-wrap:wrap;margin-bottom:14px}
      .publish-form{border:1px solid var(--line);background:var(--surface)}
      form{display:grid;gap:12px} label{display:grid;gap:8px}
      textarea,input[type="text"],select{
        width:100%; padding:13px 15px; border-radius:18px; border:1px solid var(--line); background:rgba(255,255,255,.84); color:var(--text); font:inherit;
      }
      textarea{min-height:128px;resize:vertical;line-height:1.6}
      .panel-note,.target-grid,.chip-strip{display:grid;gap:10px}
      .note-row{display:flex;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:18px;background:rgba(255,255,255,.5);border:1px solid rgba(22,36,31,.08)}
      .demo-path{display:grid;gap:10px;margin-top:12px}
      .demo-step{
        display:grid;gap:6px;padding:12px 14px;border-radius:18px;border:1px solid rgba(22,36,31,.08);background:rgba(255,255,255,.52);
      }
      .demo-step strong{font-size:14px;line-height:1.5;word-break:break-word}
      .ops-grid{display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr));margin-top:12px}
      .ops-card{
        display:grid;gap:6px;padding:14px 16px;border-radius:20px;border:1px solid rgba(22,36,31,.08);background:rgba(255,255,255,.56);
        transition:transform .18s ease,border-color .18s ease,background .18s ease;
      }
      .ops-card:hover{transform:translateY(-2px);border-color:rgba(20,88,68,.22);background:rgba(255,255,255,.72)}
      .ops-card strong{font-size:15px;line-height:1.45;letter-spacing:-.02em}
      .ops-card small,.command-row small{color:var(--muted);line-height:1.6}
      .command-stack{display:grid;gap:10px;margin-top:12px}
      .command-row{
        display:grid;gap:6px;padding:12px 14px;border-radius:18px;border:1px solid rgba(22,36,31,.08);background:rgba(255,255,255,.56);
      }
      .command-row code{width:fit-content}
      .target-grid{grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
      .target-card{padding:16px 18px;border-radius:22px;border:1px solid rgba(22,36,31,.08);background:rgba(255,255,255,.58);display:grid;gap:12px;transition:transform .18s ease,border-color .18s ease}
      .target-card:hover{transform:translateY(-2px);border-color:rgba(20,88,68,.24)}
      .target-card.prototype{border-style:dashed;background:rgba(255,248,238,.72)}
      .chip-strip{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
      .chip{padding:8px 10px;border-radius:999px;background:rgba(22,36,31,.06);color:var(--muted);font-size:12px;letter-spacing:.04em;text-align:center}
      .binding-panel{border:1px solid rgba(22,36,31,.08);border-radius:18px;background:rgba(255,255,255,.46);padding:12px 14px}
      .binding-panel summary{cursor:pointer;list-style:none;font-weight:700;letter-spacing:.03em}
      .binding-panel summary::-webkit-details-marker{display:none}
      .binding-panel[open]{background:rgba(255,255,255,.7)}
      .binding-group{display:grid;gap:8px;margin-top:12px}
      .binding-title{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
      .binding-stack{display:grid;gap:8px}
      .binding-row{display:grid;gap:4px;padding:10px 12px;border-radius:14px;border:1px solid rgba(22,36,31,.08);background:rgba(255,255,255,.64)}
      .binding-row strong{font-size:14px;line-height:1.5;word-break:break-word}
      .binding-row small{color:var(--muted);line-height:1.5}
      .approval-grid,.run-grid,.stack{display:grid;gap:14px}
      .approval-grid{grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
      .run-grid{grid-template-columns:repeat(auto-fit,minmax(300px,1fr))}
      .target-lineup{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
      .target-mini{
        padding:16px 18px;border-radius:22px;border:1px solid rgba(22,36,31,.08);background:rgba(255,255,255,.56);
        display:grid;gap:10px;transition:transform .18s ease,border-color .18s ease;
      }
      .target-mini:hover{transform:translateY(-2px);border-color:rgba(20,88,68,.24)}
      .target-preview{
        display:grid;gap:16px;padding:22px;border-radius:30px;border:1px solid var(--line);
        background:
          linear-gradient(145deg, rgba(18,36,31,.92), rgba(20,88,68,.84)),
          radial-gradient(circle at top right, rgba(255,255,255,.14), transparent 42%);
        color:#f7f2e9;
      }
      .target-preview .eyebrow{background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.16);color:#d5efe4}
      .target-preview .summary,.target-preview .section-copy,.target-preview .artifact-meta,.target-preview .meta-label{color:rgba(247,242,233,.72)}
      .target-preview strong,.target-preview code{color:#fff}
      .target-preview code{background:rgba(255,255,255,.08)}
      .preview-stack,.sample-grid{display:grid;gap:12px}
      .preview-frame{
        display:grid;gap:10px;padding:14px 16px;border-radius:22px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.08);
      }
      .preview-frame pre{
        margin:0;white-space:pre-wrap;word-break:break-word;font:inherit;line-height:1.65;color:#fff;
      }
      .publish-surface,.studio-surface{
        display:grid;gap:22px;grid-template-columns:minmax(0,1.25fr) minmax(280px,.75fr);
      }
      .editor-shell,.studio-shell{
        display:grid;gap:16px;padding:22px;border-radius:30px;border:1px solid var(--line);background:var(--surface-strong);box-shadow:var(--shadow);
      }
      .editor-shell{
        background:
          linear-gradient(180deg, rgba(255,255,255,.94), rgba(248,243,234,.9)),
          radial-gradient(circle at top right, rgba(20,88,68,.08), transparent 38%);
      }
      .studio-shell{
        background:
          linear-gradient(180deg, rgba(248,252,250,.96), rgba(241,247,244,.9)),
          radial-gradient(circle at top right, rgba(20,88,68,.08), transparent 38%);
      }
      .editor-top,.studio-top,.status-strip,.inspector-stack,.story-grid,.kpi-grid,.studio-chip-row{display:grid;gap:12px}
      .editor-top,.studio-top{grid-template-columns:minmax(0,1fr) auto;align-items:start}
      .safe-banner,.surface-note,.inspector-card,.story-card,.studio-card,.studio-band{
        padding:16px 18px;border-radius:22px;border:1px solid rgba(22,36,31,.08);background:rgba(255,255,255,.68);
      }
      .safe-banner{
        background:linear-gradient(135deg, rgba(20,88,68,.1), rgba(255,255,255,.74));
      }
      .surface-note{
        background:linear-gradient(135deg, rgba(148,85,36,.08), rgba(255,255,255,.74));
      }
      .story-grid,.kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
      .story-card strong,.inspector-card strong,.studio-card strong,.studio-band strong{
        display:block;margin-top:6px;font-size:15px;line-height:1.55;word-break:break-word;
      }
      .status-strip{grid-template-columns:repeat(3,minmax(0,1fr))}
      .status-pill,.studio-chip{
        display:inline-flex;align-items:center;justify-content:center;padding:10px 12px;border-radius:999px;background:rgba(22,36,31,.06);
        color:var(--muted);font-size:12px;letter-spacing:.06em;text-transform:uppercase;
      }
      .workspace-form{display:grid;gap:16px}
      .workspace-form label{display:grid;gap:8px}
      .workspace-form textarea{min-height:240px}
      .workspace-form .submission-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
      .field-caption{color:var(--muted);font-size:13px;line-height:1.6}
      .inspector-stack{align-content:start}
      .inspector-card ul,.studio-card ul{
        margin:10px 0 0;padding-left:18px;color:var(--muted);line-height:1.8;
      }
      .run-readout{
        display:inline-flex;align-items:center;gap:10px;padding:10px 14px;border-radius:999px;background:rgba(22,36,31,.06);color:var(--muted);
      }
      .studio-chip-row{grid-template-columns:repeat(2,minmax(0,1fr))}
      .studio-grid{display:grid;gap:16px}
      .studio-band{
        background:linear-gradient(135deg, rgba(20,88,68,.08), rgba(255,255,255,.82));
      }
      .approval-card,.run-card{padding:18px 20px;border-radius:24px;transition:transform .18s ease,border-color .18s ease}
      .approval-card{display:grid;gap:12px;animation:floatTile 7s ease-in-out infinite}
      .run-card:hover,.approval-card:hover{transform:translateY(-3px);border-color:rgba(20,88,68,.24)}
      .run-card{display:grid;gap:16px;background:var(--surface-strong)}
      .run-card::before{
        content:"";position:absolute;inset:0 auto 0 0;width:6px;border-radius:24px 0 0 24px;background:rgba(20,88,68,.16);
      }
      .run-card::after{
        content:"";position:absolute;inset:-30% auto auto -40%;width:50%;height:180%;
        background:linear-gradient(90deg, transparent, rgba(255,255,255,.22), transparent);
        transform:rotate(18deg);opacity:0;transition:transform .45s ease, opacity .45s ease;
      }
      .run-card:hover::after{opacity:1;transform:translateX(210%) rotate(18deg)}
      .run-card.pending::before{background:linear-gradient(180deg, rgba(148,85,36,.76), rgba(148,85,36,.18))}
      .run-card.approved::before{background:linear-gradient(180deg, rgba(20,88,68,.82), rgba(20,88,68,.2))}
      .run-card.rejected::before{background:linear-gradient(180deg, rgba(140,52,52,.82), rgba(140,52,52,.2))}
      .run-card.not_required::before{background:linear-gradient(180deg, rgba(22,36,31,.68), rgba(22,36,31,.16))}
      .run-card.target-demo{background:linear-gradient(180deg, rgba(255,255,255,.92), rgba(248,243,234,.88))}
      .run-card.target-studio{background:linear-gradient(180deg, rgba(248,252,250,.96), rgba(241,247,244,.9))}
      .run-card.rejected{box-shadow:0 24px 72px rgba(140,52,52,.1)}
      .run-card.approved{box-shadow:0 24px 72px rgba(20,88,68,.1)}
      .run-card.pending{box-shadow:0 24px 72px rgba(148,85,36,.08)}
      .run-identity{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
      .lane-pill{
        display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border-radius:999px;background:rgba(22,36,31,.06);
        color:var(--muted);font-size:12px;letter-spacing:.08em;text-transform:uppercase;
      }
      .lane-pill.status.pending{background:rgba(148,85,36,.12);color:var(--warning)}
      .lane-pill.status.approved{background:rgba(20,88,68,.12);color:var(--accent)}
      .lane-pill.status.rejected{background:rgba(140,52,52,.12);color:var(--danger)}
      .lane-pill.status.not_required{background:rgba(22,36,31,.08);color:var(--text)}
      .lane-pill.target-demo{background:rgba(148,85,36,.08);color:var(--warning)}
      .lane-pill.target-studio{background:rgba(20,88,68,.08);color:var(--accent)}
      .lane-pill.target-generic{background:rgba(22,36,31,.06);color:var(--muted)}
      .lane-pill.mode-kun,.lane-pill.mode-peng,.lane-pill.mode-roost{background:rgba(22,36,31,.06);color:var(--text)}
      .run-flow,.run-signal-strip{display:grid;gap:10px}
      .run-flow{padding:14px 16px;border-radius:22px;border:1px solid rgba(22,36,31,.08);background:rgba(255,255,255,.6)}
      .flow-rail{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
      .flow-node{
        display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border-radius:999px;
        background:rgba(22,36,31,.06);color:var(--muted);font-size:12px;letter-spacing:.08em;text-transform:uppercase;
      }
      .flow-node.active{background:linear-gradient(135deg,#145844,#1f785f);color:white}
      .flow-arrow{color:rgba(22,36,31,.28);font-size:12px}
      .run-signal-strip{grid-template-columns:repeat(3,minmax(0,1fr))}
      .run-signal{
        padding:12px 14px;border-radius:18px;border:1px solid rgba(22,36,31,.08);background:rgba(255,255,255,.56);display:grid;gap:6px;
      }
      .run-signal strong{font-size:1rem;line-height:1.45;word-break:break-word}
      .lineage-grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
      .lineage-card{
        display:grid;gap:12px;padding:18px;border-radius:24px;border:1px solid rgba(22,36,31,.08);background:rgba(255,255,255,.62);
        transition:transform .18s ease,border-color .18s ease;
      }
      .lineage-card:hover{transform:translateY(-2px);border-color:rgba(20,88,68,.22)}
      .lineage-legend{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));margin-bottom:14px}
      .legend-card{
        display:grid;gap:6px;padding:14px 16px;border-radius:20px;border:1px solid rgba(22,36,31,.08);background:rgba(255,255,255,.58);
      }
      .legend-card strong{font-size:15px;line-height:1.45;letter-spacing:-.02em}
      .lineage-meta{display:grid;gap:10px}
      .lineage-rail{
        display:grid;gap:8px;padding:12px 14px;border-radius:18px;border:1px solid rgba(22,36,31,.08);background:rgba(255,255,255,.52);
      }
      .lineage-rail strong{font-size:14px;line-height:1.55;word-break:break-word}
      .journey-track{display:grid;gap:14px}
      .journey-flow{display:flex;gap:10px;align-items:stretch;flex-wrap:wrap}
      .journey-step{display:grid;gap:8px;min-width:180px;flex:1 1 180px}
      .journey-node{
        display:grid;gap:6px;padding:16px 18px;border-radius:22px;border:1px solid rgba(22,36,31,.08);background:rgba(255,255,255,.58);
      }
      .journey-node strong{font-size:1.1rem;letter-spacing:-.03em}
      .journey-node.active{
        background:linear-gradient(145deg,#145844,#1f785f);border-color:transparent;color:white;box-shadow:0 18px 34px rgba(20,88,68,.18);
      }
      .journey-node.active .meta-label,.journey-node.active small{color:rgba(255,255,255,.76)}
      .journey-link{
        align-self:center;flex:0 0 48px;height:2px;border-radius:999px;
        background:linear-gradient(90deg, rgba(20,88,68,.2), rgba(20,88,68,.42));
      }
      .timeline-pulse{display:grid;gap:14px}
      .timeline-card{
        display:grid;gap:10px;padding:18px;border-radius:24px;background:rgba(255,255,255,.64);
      }
      .timeline-card:hover{transform:translateY(-2px);border-color:rgba(20,88,68,.18)}
      .timeline-card.approval{border-color:rgba(148,85,36,.18);background:linear-gradient(135deg, rgba(148,85,36,.08), rgba(255,255,255,.72))}
      .timeline-card.publish{border-color:rgba(20,88,68,.18);background:linear-gradient(135deg, rgba(20,88,68,.08), rgba(255,255,255,.72))}
      .timeline-card.lead{border-color:rgba(22,36,31,.18);background:linear-gradient(135deg, rgba(22,36,31,.06), rgba(255,255,255,.72))}
      .timeline-card.mode{border-color:rgba(20,88,68,.14);background:linear-gradient(135deg, rgba(20,88,68,.05), rgba(255,255,255,.72))}
      .timeline-card.system{border-color:rgba(22,36,31,.1)}
      .timeline-card-top{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:start}
      .timeline-pill{
        display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border-radius:999px;background:rgba(22,36,31,.06);
        color:var(--muted);font-size:12px;letter-spacing:.08em;text-transform:uppercase;
      }
      .timeline-card.approval .timeline-pill{background:rgba(148,85,36,.12);color:var(--warning)}
      .timeline-card.publish .timeline-pill{background:rgba(20,88,68,.12);color:var(--accent)}
      .timeline-card.lead .timeline-pill{background:rgba(22,36,31,.08);color:var(--text)}
      .timeline-card.mode .timeline-pill{background:rgba(20,88,68,.08);color:var(--accent)}
      .timeline-card strong{font-size:15px;line-height:1.55;word-break:break-word}
      .run-top,.artifact-top,.timeline-row{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .run-card h3{font-size:clamp(1.35rem,2vw,2rem)}
      .run-meta-grid,.detail-grid,.overview-grid{display:grid;gap:12px;grid-template-columns:repeat(2,minmax(0,1fr))}
      .run-meta-grid strong,.detail-grid strong,.overview-grid strong{display:block;margin-top:6px;font-size:15px;line-height:1.45;word-break:break-word}
      .run-meta-grid .full{grid-column:1 / -1}
      .filter-link{
        display:inline-flex;align-items:center;gap:8px;padding:10px 14px;border-radius:999px;border:1px solid var(--line);background:rgba(255,255,255,.7);color:var(--muted)
      }
      .filter-link.active{background:linear-gradient(135deg,#145844,#1f785f);border-color:transparent;color:white}
      .filter-link strong{margin:0;font-size:12px;color:inherit}
      .artifact,.timeline-row,.panel{padding:18px;border-radius:24px}
      .empty{padding:34px;border-radius:28px;border:1px dashed rgba(22,36,31,.22);background:rgba(255,255,255,.5);text-align:center;color:var(--muted)}
      code{padding:2px 6px;border-radius:8px;background:rgba(22,36,31,.06)}
      .hero-actions{margin-top:18px}
      @keyframes gridDrift{from{transform:translate3d(0,0,0)}to{transform:translate3d(-44px,-44px,0)}}
      @keyframes riseIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
      @keyframes floatTile{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
      @keyframes radarPulse{0%{box-shadow:0 0 0 0 rgba(20,88,68,.16)}70%{box-shadow:0 0 0 20px rgba(20,88,68,0)}100%{box-shadow:0 0 0 0 rgba(20,88,68,0)}}
      @keyframes barGrow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
      @media (max-width:1080px){.hero-grid,.dashboard-grid{grid-template-columns:1fr}.signal-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
      @media (max-width:720px){
        .shell{width:min(100vw - 20px,100%);padding-top:12px} .hero,.panel,.publish-form,.signal-board,.run-card,.approval-card{padding:18px;border-radius:24px}
        h1{max-width:100%;font-size:clamp(2.4rem,15vw,4rem)} .signal-grid,.signal-detail-grid,.run-meta-grid,.detail-grid,.overview-grid,.run-grid,.chip-strip,.target-lineup,.publish-surface,.studio-surface,.story-grid,.kpi-grid,.status-strip,.studio-chip-row,.editor-top,.studio-top,.run-signal-strip,.filter-grid,.lineage-grid,.ops-grid{grid-template-columns:1fr}
        .journey-flow{display:grid}
        .journey-link{width:2px;height:26px;justify-self:center}
      }
    </style>
  </head>
  <body>
    <main class="shell">${body}</main>
    <script type="module">
      ${getFlockCanvasScript()}

      if (document.getElementById('flockCanvas')) {
        const canvas = document.getElementById('flockCanvas');
        window.flockCanvas = new FlockCanvas(canvas);
        window.flockCanvas.updateState({ mode: 'Kun', agentCount: 5 });
        window.flockCanvas.start();
      }
    </script>
  </body>
</html>`;
}

export function renderRunsPage(input: {
  runs: RunMatrixItem[];
  approvals: ApprovalItem[];
  approvalCounts: Record<ApprovalStatus, number>;
  approvalFilter: RunApprovalFilter;
  modeFilter: RunModeFilter;
  publishTargets: PublishTargetDefinition[];
  targetFilter: RunTargetFilter;
  totalRuns: number;
  dataDir: string;
  port: number;
}): string {
  const pendingApprovals = input.approvals.filter((item) => item.status === "pending");
  const filteredPendingRuns = input.runs.filter((item) => item.record.approvalStatus === "pending");
  const quickFilterPresets = buildQuickFilterPresets(input.publishTargets);
  const operatorDeckItems = buildOperatorDeckItems({
    approvals: input.approvals,
    publishTargets: input.publishTargets,
    runs: input.runs,
  });
  const modeCounts = buildModeCounts(input.runs);
  const laneCounts = buildLaneCounts(input.runs, input.publishTargets);
  const signalMax = Math.max(input.runs.length, 1);
  const hasCustomFilters =
    input.approvalFilter !== "all" || input.modeFilter !== "all" || input.targetFilter !== "all";
  const filters: Array<{ count: number; href: string; label: string; value: RunApprovalFilter }> = [
    { value: "all", label: "All", count: input.totalRuns, href: "/" },
    { value: "pending", label: "Pending", count: input.approvalCounts.pending, href: "/?approval=pending" },
    { value: "approved", label: "Approved", count: input.approvalCounts.approved, href: "/?approval=approved" },
    { value: "rejected", label: "Rejected", count: input.approvalCounts.rejected, href: "/?approval=rejected" },
    { value: "not_required", label: "No Manual Gate", count: input.approvalCounts.not_required, href: "/?approval=not_required" },
  ];

  return layout(
    "Kunpeng Dashboard",
    `
      <section class="hero">
        <div class="hero-grid">
          <div class="hero-copy">
            <span class="eyebrow">Kunpeng Dashboard</span>
            <h1>Watch the flock tighten into formation.</h1>
            <p>${escapeHtml(dashboardCopy.home.heroSummary)}</p>
            <div class="nav">
              <a class="button" href="/">Runs</a>
              <span class="button">Data Dir: ${escapeHtml(input.dataDir)}</span>
              <span class="button">Port: ${String(input.port)}</span>
            </div>
          </div>
          <div class="flock-visualization">
            <canvas id="flockCanvas" style="width:100%;height:400px;border-radius:8px;background:#0a0a0a;"></canvas>
            <div class="flock-controls" style="margin-top:12px;display:flex;gap:8px;">
              <button class="button" onclick="window.flockCanvas?.updateState({mode:'Kun'})">Kun Mode</button>
              <button class="button" onclick="window.flockCanvas?.updateState({mode:'Peng',leadAgentId:'agent-0'})">Peng Mode</button>
              <button class="button" onclick="window.flockCanvas?.updateState({mode:'Roost'})">Roost Mode</button>
            </div>
          </div>
        </div>
      </section>
      <section class="signals">
        <div class="container">
          <div class="signal-board">
            <div class="section-head" style="margin:0;">
              <div>
                <span class="eyebrow">Flight Array</span>
                <h2>Signal Wall</h2>
              </div>
              <p class="signal-note">${escapeHtml(dashboardCopy.home.signalNote)}</p>
            </div>
            <div class="signal-grid">
              <article class="signal-cell accent"><span>Live Runs</span><strong>${String(input.runs.length)}</strong></article>
              <article class="signal-cell warning"><span>Approval Queue</span><strong>${String(pendingApprovals.length)}</strong></article>
              <article class="signal-cell accent"><span>Approved</span><strong>${String(input.approvalCounts.approved)}</strong></article>
              <article class="signal-cell danger"><span>Rejected</span><strong>${String(input.approvalCounts.rejected)}</strong></article>
            </div>
            <div class="signal-detail-grid">
              <div class="signal-cluster">
                <span class="meta-label">Mode Mix</span>
                <strong>Current slice by formation</strong>
                <div class="signal-stack">
                  ${modeCounts
                    .map(
                      (item) => `
                        <div class="signal-row">
                          <div class="signal-row-top">
                            <span class="meta-label">${escapeHtml(item.label)}</span>
                            <strong>${String(item.count)}</strong>
                          </div>
                          <div class="signal-bar">
                            <div class="signal-fill ${
                              item.key === "peng" ? "" : item.key === "kun" ? "warning" : "neutral"
                            }" style="width:${String((item.count / signalMax) * 100)}%"></div>
                          </div>
                        </div>`,
                    )
                    .join("")}
                </div>
              </div>
              <div class="signal-cluster">
                <span class="meta-label">Lane Mix</span>
                <strong>Current slice by publish lane</strong>
                <div class="signal-stack">
                  ${laneCounts
                    .map(
                      (item) => `
                        <div class="signal-row">
                          <div class="signal-row-top">
                            <span class="meta-label">${escapeHtml(item.label)}</span>
                            <strong>${String(item.count)}</strong>
                          </div>
                          <div class="signal-bar">
                            <div class="signal-fill ${
                              item.key === "local-demo" ? "warning" : item.key === "local-studio" ? "" : "neutral"
                            }" style="width:${String((item.count / signalMax) * 100)}%"></div>
                          </div>
                        </div>`,
                    )
                    .join("")}
                </div>
              </div>
            </div>
            <div class="signal-radar"></div>
          </div>
        </div>
      </section>

      <section class="dashboard-grid section">
        <div class="publish-form">
          <div class="section-head">
            <div>
              <span class="eyebrow">Launch</span>
              <h2>Start A Run</h2>
            </div>
            <p class="section-copy">${escapeHtml(dashboardCopy.home.launchSummary)}</p>
          </div>
          <form method="post" action="/runs/start">
            <label>
              <span class="meta-label">Publish Target</span>
              <select name="publishTargetKey">
                ${input.publishTargets
                  .map(
                    (target) =>
                      `<option value="${escapeHtml(target.key)}"${
                        target.key === DEFAULT_PUBLISH_TARGET_KEY ? " selected" : ""
                      }${target.availability !== "active" ? " disabled" : ""}>${escapeHtml(
                        target.availability === "active" ? target.label : `${target.label} [prototype]`,
                      )}</option>`,
                  )
                  .join("")}
              </select>
            </label>
            <label>
              <span class="meta-label">Idea</span>
              <textarea name="idea" placeholder="输入一条新的 Kunpeng idea，例如：为 Kunpeng 准备一条更偏技术视角的发布稿，突出 emergent coordination 和 replay。"></textarea>
            </label>
            <div class="form-actions">
              <button class="button primary" type="submit">Start Run</button>
              <a class="button ghost" href="/api/runs">View JSON API</a>
            </div>
          </form>
        </div>
        <aside class="panel panel-note">
          <div class="section-head" style="margin:0;">
            <div>
              <span class="eyebrow">Array Logic</span>
              <h2>Operational Notes</h2>
            </div>
          </div>
          <div class="note-row"><span class="meta-label">Queue State</span><strong>${pendingApprovals.length === 0 ? "Clear" : `${String(pendingApprovals.length)} waiting`}</strong></div>
          <div class="note-row"><span class="meta-label">Default Target</span><strong>${escapeHtml(DEFAULT_PUBLISH_TARGET_KEY)}</strong></div>
          <div class="note-row"><span class="meta-label">Prototype Targets</span><strong>${String(input.publishTargets.filter((target) => target.availability === "prototype").length)}</strong></div>
          <div class="note-row"><span class="meta-label">Manual Gate</span><strong>${String(input.approvalCounts.pending + input.approvalCounts.approved + input.approvalCounts.rejected)} tracked</strong></div>
          <p class="section-copy">Prototype target 会保留在 registry 中用于后续外站适配，但当前启动入口只开放 active target，继续维持“只预填、不自动提交”的安全边界。</p>
          <div class="section-head" style="margin-top:8px;">
            <div>
              <span class="eyebrow">Demo Route</span>
              <h2>${escapeHtml(dashboardCopy.home.walkthroughTitle)}</h2>
            </div>
          </div>
          <div class="demo-path">
            ${dashboardCopy.home.walkthroughSteps
              .map(
                (step, index) => `
                  <div class="demo-step">
                    <span class="meta-label">Step ${String(index + 1)}</span>
                    <strong>${escapeHtml(step)}</strong>
                  </div>`,
              )
              .join("")}
          </div>
          <div class="section-head" style="margin-top:8px;">
            <div>
              <span class="eyebrow">Quick Access</span>
              <h2>Operator Deck</h2>
            </div>
          </div>
          <p class="section-copy">${escapeHtml(dashboardCopy.home.operatorDeckSummary)}</p>
          <div class="ops-grid">
            ${operatorDeckItems
              .map(
                (item) => `
                  <a class="ops-card" href="${escapeHtml(item.href)}">
                    <span class="meta-label">${escapeHtml(item.label)}</span>
                    <strong>${escapeHtml(item.title)}</strong>
                    <small>${escapeHtml(item.summary)}</small>
                  </a>`,
              )
              .join("")}
          </div>
          <div class="command-stack">
            ${dashboardCopy.home.operatorDeckCommands
              .map(
                (command) => `
                  <div class="command-row">
                    <span class="meta-label">${escapeHtml(command.label)}</span>
                    <code>${escapeHtml(command.value)}</code>
                    <small>${escapeHtml(command.note)}</small>
                  </div>`,
              )
              .join("")}
          </div>
        </aside>
      </section>

      <section class="section">
        <div class="section-head">
          <div>
            <span class="eyebrow">Targets</span>
            <h2>Publish Target Matrix</h2>
          </div>
          <p class="section-copy">${escapeHtml(dashboardCopy.home.targetMatrixSummary)}</p>
        </div>
        <div class="target-grid">
          ${input.publishTargets
            .map((target) => renderPublishTargetCard(target))
            .join("")}
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <div>
            <span class="eyebrow">Queue</span>
            <h2>Approval Queue</h2>
          </div>
          <div class="queue-caption">
            <p class="section-copy">${escapeHtml(dashboardCopy.home.approvalQueueSummary)}</p>
            ${
              hasCustomFilters
                ? `<span class="button ghost">filtered view: ${String(filteredPendingRuns.length)} / ${String(pendingApprovals.length)} pending</span>`
                : ""
            }
          </div>
        </div>
        ${
          (hasCustomFilters ? filteredPendingRuns.length : pendingApprovals.length) === 0
            ? `<div class="empty">当前没有待审批 publish_action。</div>`
            : `<div class="approval-grid">
                ${(hasCustomFilters
                  ? filteredPendingRuns.map((item) => ({
                      runId: item.record.runId,
                    }))
                  : pendingApprovals)
                  .map(
                    (item, index) => `
                      <article class="approval-card" style="animation-delay:${String(index * 0.16)}s;">
                        <span class="badge pending">pending approval</span>
                        <h3>${escapeHtml(item.runId)}</h3>
                        <p>这条 run 已通过自动 gate，当前停在人工确认前。</p>
                        <a class="button primary" href="/runs/${encodeURIComponent(item.runId)}">Review</a>
                      </article>`,
                  )
                  .join("")}
              </div>`
        }
      </section>

      <section class="section">
        <div class="section-head">
          <div>
            <span class="eyebrow">Registry</span>
            <h2>Run Registry</h2>
          </div>
          <p class="section-copy">Showing ${String(input.runs.length)} of ${String(input.totalRuns)} runs.</p>
        </div>
        <form class="publish-form" method="get" action="/" style="margin-bottom:14px;">
          <div class="section-head">
            <div><span class="eyebrow">Filters</span><h2>Matrix Controls</h2></div>
            <p class="section-copy">${escapeHtml(dashboardCopy.home.matrixControlsSummary)}</p>
          </div>
          <div class="filter-grid">
            <label>
              <span class="meta-label">Approval</span>
              <select name="approval">
                <option value="all"${input.approvalFilter === "all" ? " selected" : ""}>all approvals</option>
                <option value="pending"${input.approvalFilter === "pending" ? " selected" : ""}>pending</option>
                <option value="approved"${input.approvalFilter === "approved" ? " selected" : ""}>approved</option>
                <option value="rejected"${input.approvalFilter === "rejected" ? " selected" : ""}>rejected</option>
                <option value="not_required"${input.approvalFilter === "not_required" ? " selected" : ""}>no manual gate</option>
              </select>
            </label>
            <label>
              <span class="meta-label">Mode</span>
              <select name="mode">
                <option value="all"${input.modeFilter === "all" ? " selected" : ""}>all modes</option>
                <option value="kun"${input.modeFilter === "kun" ? " selected" : ""}>kun</option>
                <option value="peng"${input.modeFilter === "peng" ? " selected" : ""}>peng</option>
                <option value="roost"${input.modeFilter === "roost" ? " selected" : ""}>roost</option>
              </select>
            </label>
            <label>
              <span class="meta-label">Publish Target</span>
              <select name="target">
                <option value="all"${input.targetFilter === "all" ? " selected" : ""}>all targets</option>
                ${input.publishTargets
                  .map(
                    (target) =>
                      `<option value="${escapeHtml(target.key)}"${
                        input.targetFilter === target.key ? " selected" : ""
                      }>${escapeHtml(target.label)}</option>`,
                  )
                  .join("")}
              </select>
            </label>
          </div>
          <div class="form-actions" style="margin-top:14px;">
            <button class="button primary" type="submit">Apply Filters</button>
            <a class="button ghost" href="/">Reset</a>
          </div>
        </form>
        <div class="active-filter-row">
          <span class="active-filter-chip">${escapeHtml(resolveApprovalFilterLabel(input.approvalFilter))}</span>
          <span class="active-filter-chip">${escapeHtml(resolveModeFilterLabel(input.modeFilter))}</span>
          <span class="active-filter-chip">${escapeHtml(resolveTargetFilterLabel(input.targetFilter, input.publishTargets))}</span>
          ${
            hasCustomFilters
              ? `<a class="button ghost" href="/">Clear Active Filters</a>`
              : ""
          }
        </div>
        <div class="quick-filter-row">
          ${quickFilterPresets
            .map(
              (preset) => `
                <a class="quick-filter-chip ${
                  matchesRunsFilter(
                    {
                      approval: input.approvalFilter,
                      mode: input.modeFilter,
                      target: input.targetFilter,
                    },
                    preset,
                  )
                    ? "active"
                    : ""
                }" href="${buildRunsFilterHref({
                  approval: preset.approval,
                  mode: preset.mode,
                  target: preset.target,
                })}">
                  <span>${escapeHtml(preset.label)}</span>
                  <strong>${escapeHtml(preset.description)}</strong>
                </a>`,
            )
            .join("")}
        </div>
        <div class="filter-strip">
          ${filters
            .map(
              (item) => `
                <a class="filter-link ${item.value === input.approvalFilter ? "active" : ""}" href="${buildRunsFilterHref({
                  approval: item.value,
                  mode: input.modeFilter,
                  target: input.targetFilter,
                })}">
                  <span>${item.label}</span>
                  <strong>${String(item.count)}</strong>
                </a>`,
            )
            .join("")}
        </div>
        ${
          input.runs.length === 0
            ? `<div class="empty">
                <p>${input.totalRuns === 0 ? "还没有持久化 run。" : "当前筛选条件下没有 run。"}</p>
                <p style="margin-top:10px;">${
                  input.totalRuns === 0
                    ? "先执行 <code>corepack pnpm dashboard:seed</code> 或通过 plugin tool 启动一次 run。"
                    : "切换筛选器，或者继续启动新的 run。"
                }</p>
              </div>`
            : `<div class="run-grid">
                ${input.runs
                  .map(
                    (item) => `
                      <article class="${escapeHtml(
                        resolveRunCardClass({
                          approvalStatus: item.record.approvalStatus,
                          mode: item.record.mode,
                          publishTargetKey: item.record.publishTargetKey,
                        }),
                      )}">
                        <div class="run-top">
                          <div>
                            <div class="badge ${escapeHtml(item.record.approvalStatus ?? "pending")}">${escapeHtml(item.record.mode)} · ${escapeHtml(item.record.status)} · ${escapeHtml(item.record.approvalStatus ?? "pending")}</div>
                            <h3 style="margin-top:10px;">${escapeHtml(item.record.runId)}</h3>
                          </div>
                          <div class="link-row">
                            <a class="button primary" href="/runs/${encodeURIComponent(item.record.runId)}">Open Replay</a>
                            <form method="post" action="/runs/${encodeURIComponent(item.record.runId)}/rerun">
                              <button class="button ghost" type="submit">Rerun</button>
                            </form>
                          </div>
                        </div>
                        <p class="summary">${escapeHtml(item.record.summary)}</p>
                        <div class="run-identity">
                          <span class="lane-pill status ${escapeHtml(item.record.approvalStatus ?? "pending")}">${escapeHtml(resolveRunApprovalLabel(item.record.approvalStatus))}</span>
                          <span class="lane-pill ${
                            item.record.publishTargetKey === "local-demo"
                              ? "target-demo"
                              : item.record.publishTargetKey === "local-studio"
                                ? "target-studio"
                                : "target-generic"
                          }">${escapeHtml(resolveRunLaneLabel(item.record.publishTargetKey))}</span>
                          <span class="lane-pill mode-${escapeHtml(item.record.mode)}">${escapeHtml(`${item.record.mode} formation`)}</span>
                        </div>
                        <div class="run-flow">
                          <span class="meta-label">Mode Flow</span>
                          <div class="flow-rail">
                            ${item.modeJourney
                              .map(
                                (mode, index) => `
                                  ${index > 0 ? '<span class="flow-arrow">→</span>' : ""}
                                  <span class="flow-node ${index === item.modeJourney.length - 1 ? "active" : ""}">${escapeHtml(mode)}</span>`,
                              )
                              .join("")}
                          </div>
                        </div>
                        <div class="run-signal-strip">
                          <div class="run-signal">
                            <span class="meta-label">Target</span>
                            <strong>${escapeHtml(item.publishTargetLabel)}</strong>
                          </div>
                          <div class="run-signal">
                            <span class="meta-label">Artifacts / Events</span>
                            <strong>${String(item.artifactCount)} / ${String(item.eventCount)}</strong>
                          </div>
                          <div class="run-signal">
                            <span class="meta-label">Lead History</span>
                            <strong>${escapeHtml(item.leadSummary)}</strong>
                          </div>
                        </div>
                        <div class="run-meta-grid">
                          <div><span class="meta-label">Created</span><strong>${escapeHtml(compactTime(item.record.createdAt))}</strong></div>
                          <div><span class="meta-label">Touched Agents</span><strong>${escapeHtml(item.touchedAgentsLabel)}</strong></div>
                          <div class="full"><span class="meta-label">Target Detail</span><strong><a href="${escapeHtml(item.publishTargetHref)}">${escapeHtml(item.record.publishTargetKey)}</a></strong></div>
                          <div class="full"><span class="meta-label">DB</span><strong>${escapeHtml(item.record.dbPath)}</strong></div>
                        </div>
                      </article>`,
                  )
                  .join("")}
              </div>`
        }
      </section>
    `,
  );
}

export function renderPublishTargetDetailPage(input: {
  targets: PublishTargetDefinition[];
  view: PublishTargetDetailView;
}): string {
  const { presentation, sampleDraft, samplePrefillUrl, target, destinationUrl } = input.view;
  const selectorRows = presentation.selectorBindings.map((binding) => ({
    label: binding.label,
    meta: binding.status === "required" ? "required on page" : "not used for this target",
    value: binding.selector ?? "not used",
  }));
  const prefillRows = presentation.prefillBindings.map((binding) => ({
    label: binding.label,
    meta: binding.mode === "selector" ? "fills DOM field" : "fills URL query",
    value: binding.value,
  }));
  const queryDefaultRows = presentation.queryDefaultBindings.map((binding) => ({
    label: binding.label,
    meta: "always applied",
    value: binding.value,
  }));

  return layout(
    `Publish Target ${target.label}`,
    `
      <section class="hero">
        <div class="hero-grid">
          <div class="hero-copy">
            <span class="eyebrow">Target Detail</span>
            <h1>${escapeHtml(target.label)}</h1>
            <p>${escapeHtml(target.notes ?? "这个 target 由共享 registry 驱动，dashboard 只消费 metadata，不单独维护一套展示逻辑。")}</p>
            <div class="nav">
              <a class="button" href="/">Back to Matrix</a>
              <a class="button ghost" href="/api/publish-targets/${encodeURIComponent(target.key)}">Target JSON</a>
              <span class="button">${escapeHtml(target.key)}</span>
              <span class="badge ${target.availability === "active" ? "approved" : "pending"}">${escapeHtml(presentation.availabilityLabel)}</span>
            </div>
            <div class="chip-strip">
              <span class="chip">${escapeHtml(presentation.boundaryChipLabel)}</span>
              <span class="chip">${escapeHtml(presentation.prefillStrategyChipLabel)}</span>
              <span class="chip">${escapeHtml(presentation.runIdChipLabel)}</span>
              <span class="chip">${escapeHtml(presentation.titleChipLabel)}</span>
              <span class="chip">${escapeHtml(presentation.supportPolicyLabel)}</span>
              <span class="chip">${escapeHtml(presentation.footerPolicyLabel)}</span>
            </div>
          </div>
          <aside class="target-preview">
            <div>
              <span class="eyebrow">Destination Preview</span>
              <h2 style="margin-top:12px;">${escapeHtml(presentation.prefillStrategyLabel)}</h2>
            </div>
            <div class="preview-stack">
              <div class="preview-frame">
                <span class="meta-label">Resolved Destination</span>
                <pre>${escapeHtml(destinationUrl)}</pre>
              </div>
              <div class="preview-frame">
                <span class="meta-label">Sample Prefill URL</span>
                <pre>${escapeHtml(samplePrefillUrl)}</pre>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section class="dashboard-grid section">
        <div class="panel">
          <div class="section-head">
            <div><span class="eyebrow">Posture</span><h2>Operational Profile</h2></div>
            <p class="section-copy">启动资格、边界和草稿策略都从 registry 直接透传。</p>
          </div>
          <div class="detail-grid">
            <div><span class="meta-label">Availability</span><strong>${escapeHtml(presentation.availabilityLabel)}</strong></div>
            <div><span class="meta-label">Startable</span><strong>${escapeHtml(presentation.startable ? "yes" : "no")}</strong></div>
            <div><span class="meta-label">Boundary</span><strong>${escapeHtml(presentation.boundaryLabel)}</strong></div>
            <div><span class="meta-label">Run Id</span><strong>${escapeHtml(presentation.runIdStatusLabel)}</strong></div>
            <div><span class="meta-label">Title Policy</span><strong>${escapeHtml(presentation.titlePolicyLabel)}</strong></div>
            <div><span class="meta-label">Support Policy</span><strong>${escapeHtml(presentation.supportPolicyLabel)}</strong></div>
            <div><span class="meta-label">Footer Policy</span><strong>${escapeHtml(presentation.footerPolicyLabel)}</strong></div>
            <div><span class="meta-label">Destination Kind</span><strong>${escapeHtml(target.destinationKind)}</strong></div>
          </div>
        </div>
        <div class="panel">
          <div class="section-head">
            <div><span class="eyebrow">Bindings</span><h2>Binding Array</h2></div>
            <p class="section-copy">选择器、query 参数和默认值按同一套 shared presenter 展开。</p>
          </div>
          ${renderBindingRows({
            title: "Prefill Fields",
            items: prefillRows,
          })}
          ${renderBindingRows({
            title: "Selector State",
            items: selectorRows,
          })}
          ${
            queryDefaultRows.length > 0
              ? renderBindingRows({
                  title: "Query Defaults",
                  items: queryDefaultRows,
                })
              : `<div class="empty" style="margin-top:12px;">This target does not apply extra query defaults.</div>`
          }
        </div>
      </section>

      <section class="dashboard-grid section">
        <div class="panel">
          <div class="section-head">
            <div><span class="eyebrow">Draft</span><h2>Sample Payload</h2></div>
            <p class="section-copy">这里展示 dashboard 用来预览 URL 与绑定行为的一组示例输入。</p>
          </div>
          <div class="sample-grid">
            <div class="note-row"><span class="meta-label">Title</span><strong>${escapeHtml(sampleDraft.title)}</strong></div>
            <div class="note-row"><span class="meta-label">Run Id</span><strong>${escapeHtml(sampleDraft.runId)}</strong></div>
            <div class="binding-row">
              <span class="meta-label">Body</span>
              <strong>${escapeHtml(sampleDraft.body)}</strong>
              <small>Used only for preview. The runtime path still stays prefill-only.</small>
            </div>
          </div>
        </div>
        <div class="panel">
          <div class="section-head">
            <div><span class="eyebrow">Lineup</span><h2>Registry Lineup</h2></div>
            <p class="section-copy">快速跳转其他 target，方便比较不同站点的预填模型。</p>
          </div>
          <div class="target-lineup">
            ${input.targets
              .map((candidate) => {
                const candidatePresentation = describePublishTarget(candidate);

                return `
                  <a class="target-mini" href="/targets/${encodeURIComponent(candidate.key)}">
                    <div class="run-top">
                      <div>
                        <span class="badge ${candidate.availability === "active" ? "approved" : "pending"}">${escapeHtml(candidatePresentation.availabilityLabel)}</span>
                        <h3 style="margin-top:10px;">${escapeHtml(candidate.label)}</h3>
                      </div>
                      <span class="button ghost">${escapeHtml(candidate.key)}</span>
                    </div>
                    <p class="summary">${escapeHtml(candidatePresentation.prefillStrategyLabel)} · ${escapeHtml(candidatePresentation.boundaryLabel)}</p>
                  </a>`;
              })
              .join("")}
          </div>
        </div>
      </section>
    `,
  );
}

export function renderReplayPage(input: {
  baseUrl: string;
  replay: ReplayPayload;
  dbPath: string;
  approval: ApprovalItem;
}): string {
  const view = buildReplayView(input.replay, input.baseUrl);
  const currentModeIndex = input.replay.modeJourney.length - 1;
  const rootLineageCount = view.artifactLineage.filter((artifact) => artifact.parentIds.length === 0).length;
  const relayLineageCount = view.artifactLineage.filter(
    (artifact) => artifact.parentIds.length > 0 && artifact.childIds.length > 0,
  ).length;
  const terminalLineageCount = view.artifactLineage.filter((artifact) => artifact.childIds.length === 0).length;

  return layout(
    `Kunpeng Replay ${input.replay.run.id}`,
    `
      <section class="hero">
        <div class="hero-grid">
          <div class="hero-copy">
            <span class="eyebrow">Replay</span>
            <h1>${escapeHtml(input.replay.run.id)}</h1>
            <p>${escapeHtml(input.replay.run.summary)}</p>
            <div class="nav">
              <a class="button" href="/">Back to Runs</a>
              <span class="button">Mode: ${escapeHtml(input.replay.run.mode)}</span>
              <span class="button">DB: ${escapeHtml(input.dbPath)}</span>
              <span class="badge ${escapeHtml(input.approval.status)}">${escapeHtml(input.approval.status)}</span>
            </div>
            <div class="hero-actions">
              <a class="button ghost" href="/api/replay/${encodeURIComponent(input.replay.run.id)}">Replay JSON</a>
              <a class="button ghost" href="/exports/${encodeURIComponent(input.replay.run.id)}/replay.json">Download Replay</a>
              <a class="button ghost" href="/exports/${encodeURIComponent(input.replay.run.id)}/artifacts.json">Download Artifacts</a>
              <a class="button ghost" href="/exports/${encodeURIComponent(input.replay.run.id)}/timeline.md">Download Timeline</a>
              ${
                input.approval.status === "approved"
                  ? `<form method="post" action="/runs/${encodeURIComponent(input.replay.run.id)}/publish/open">
                      <button class="button ghost" type="submit">Open ${escapeHtml(view.publishTargetLabel)}</button>
                    </form>`
                  : ""
              }
              <form method="post" action="/runs/${encodeURIComponent(input.replay.run.id)}/rerun">
                <button class="button primary" type="submit">Rerun This Flow</button>
              </form>
            </div>
          </div>
          <div class="panel">
            <div class="overview-grid">
              <div><span class="meta-label">Mode Journey</span><strong>${escapeHtml(view.modeJourneyLabel)}</strong></div>
              <div><span class="meta-label">Lead History</span><strong>${escapeHtml(view.leadSummary)}</strong></div>
              <div><span class="meta-label">Artifacts</span><strong>${String(view.artifactCount)}</strong></div>
              <div><span class="meta-label">Events</span><strong>${String(view.eventCount)}</strong></div>
            </div>
          </div>
        </div>
      </section>

      <section class="dashboard-grid section">
        <div class="panel">
          <div class="section-head">
            <div><span class="eyebrow">Journey</span><h2>Flight Track</h2></div>
            <p class="section-copy">${escapeHtml(dashboardCopy.replay.flightTrackSummary)}</p>
          </div>
          <div class="journey-track">
            <div class="journey-flow">
              ${input.replay.modeJourney
                .map(
                  (mode, index) => `
                    ${index > 0 ? '<div class="journey-link"></div>' : ""}
                    <div class="journey-step">
                      <div class="journey-node ${index === currentModeIndex ? "active" : ""}">
                        <span class="meta-label">Phase ${String(index + 1)}</span>
                        <strong>${escapeHtml(mode)}</strong>
                        <small>${escapeHtml(resolveModeCaption(mode))}</small>
                      </div>
                    </div>`,
                )
                .join("")}
            </div>
            <div class="detail-grid">
              <div><span class="meta-label">Current Mode</span><strong>${escapeHtml(input.replay.run.mode)}</strong></div>
              <div><span class="meta-label">Approval Gate</span><strong>${escapeHtml(input.approval.status)}</strong></div>
              <div><span class="meta-label">Publish Target</span><strong>${escapeHtml(view.publishTargetLabel)}</strong></div>
              <div><span class="meta-label">Last Pulse</span><strong>${escapeHtml(compactTime(input.replay.run.updatedAt))}</strong></div>
            </div>
          </div>
        </div>
        <div class="panel">
          <div class="section-head">
            <div><span class="eyebrow">Pulse</span><h2>Timeline Pulse</h2></div>
            <p class="section-copy">${escapeHtml(dashboardCopy.replay.pulseSummary)}</p>
          </div>
          <div class="overview-grid">
            <div><span class="meta-label">Timeline Entries</span><strong>${String(input.replay.timeline.length)}</strong></div>
            <div><span class="meta-label">Latest Approval</span><strong>${escapeHtml(view.approvalHistory[0]?.status ?? "pending")}</strong></div>
            <div><span class="meta-label">Lead Signal</span><strong>${escapeHtml(view.leadSummary)}</strong></div>
            <div><span class="meta-label">Publish Snapshot</span><strong>${escapeHtml(view.publishSnapshot ? "resolved" : "waiting")}</strong></div>
          </div>
        </div>
      </section>

      <section class="dashboard-grid section">
        <div class="panel">
          <div class="section-head">
            <div><span class="eyebrow">Decision</span><h2>Approval</h2></div>
            <p class="section-copy">${escapeHtml(dashboardCopy.replay.approvalSummary)}</p>
          </div>
          ${
            input.approval.status === "pending"
              ? `
                <p class="summary" style="margin-bottom:14px;">这条 run 的 publish_action 已通过自动 gate，但仍在等待人工审批。</p>
                <form method="post" action="/approvals/${encodeURIComponent(input.replay.run.id)}">
                  <input type="text" name="reviewer" placeholder="reviewer" value="operator" />
                  <textarea name="notes" placeholder="审批备注，可选。"></textarea>
                  <div class="form-actions">
                    <button class="button primary" type="submit" name="verdict" value="approved">Approve</button>
                    <button class="button ghost" type="submit" name="verdict" value="rejected">Reject</button>
                  </div>
                </form>`
              : input.approval.status === "approved" || input.approval.status === "rejected"
                ? `<div class="detail-grid">
                    <div><span class="meta-label">Status</span><strong>${escapeHtml(input.approval.status)}</strong></div>
                    <div><span class="meta-label">Reviewer</span><strong>${escapeHtml(input.approval.reviewer ?? "unknown")}</strong></div>
                    <div><span class="meta-label">Notes</span><strong>${escapeHtml(input.approval.notes ?? "")}</strong></div>
                    <div><span class="meta-label">Decided At</span><strong>${escapeHtml(input.approval.decidedAt ?? "")}</strong></div>
                  </div>`
                : `<p class="summary">当前 run 不需要额外人工审批。</p>`
          }
        </div>
        <div class="panel">
          <div class="section-head">
            <div><span class="eyebrow">Target</span><h2>Publish Profile</h2></div>
            <p class="section-copy">${escapeHtml(dashboardCopy.replay.publishProfileSummary)}</p>
          </div>
          <div class="detail-grid">
            <div><span class="meta-label">Target</span><strong>${escapeHtml(view.publishTargetLabel)}</strong></div>
            <div><span class="meta-label">Key</span><strong>${escapeHtml(view.publishTargetKey)}</strong></div>
            <div><span class="meta-label">Boundary</span><strong>${escapeHtml(view.publishTargetTypeLabel)}</strong></div>
            <div><span class="meta-label">Availability</span><strong>${escapeHtml(view.publishTargetAvailability)}</strong></div>
            <div><span class="meta-label">Prefill Strategy</span><strong>${escapeHtml(view.publishTargetPrefillStrategyLabel)}</strong></div>
            <div><span class="meta-label">Prefill Bindings</span><strong>${escapeHtml(view.publishTargetPrefillBindingLabel)}</strong></div>
            <div><span class="meta-label">Query Defaults</span><strong>${escapeHtml(view.publishTargetQueryDefaultsLabel)}</strong></div>
            <div><span class="meta-label">Title Policy</span><strong>${escapeHtml(view.publishTargetDraftProfileLabel)}</strong></div>
            <div><span class="meta-label">Support Policy</span><strong>${escapeHtml(view.publishTargetSupportLabel)}</strong></div>
            <div><span class="meta-label">Footer Policy</span><strong>${escapeHtml(view.publishTargetFooterLabel)}</strong></div>
            <div><span class="meta-label">Run Id</span><strong>${escapeHtml(view.publishTargetSupportsRunId ? "supported" : "not used")}</strong></div>
            <div><span class="meta-label">Notes</span><strong>${escapeHtml(view.publishTargetNotes ?? "No extra notes.")}</strong></div>
          </div>
          <div class="hero-actions">
            <a class="button ghost" href="/targets/${encodeURIComponent(view.publishTargetKey)}">Open Target Detail</a>
          </div>
        </div>
        <div class="panel">
          <div class="section-head">
            <div><span class="eyebrow">History</span><h2>Approval History</h2></div>
            <p class="section-copy">${escapeHtml(dashboardCopy.replay.approvalHistorySummary)}</p>
          </div>
          ${
            view.approvalHistory.length === 0
              ? `<div class="empty">当前还没有人工审批记录。</div>`
              : `<div class="stack">
                  ${view.approvalHistory
                    .map((decision) => {
                      const reviewer = decision.reviewer;
                      const notes = decision.notes ?? "none";
                      const targetArtifactId = decision.targetArtifactId;

                      return `
                        <article class="artifact">
                          <div class="artifact-top">
                            <div class="artifact-title">${escapeHtml(decision.title)}</div>
                            <div class="badge ${escapeHtml(decision.status)}">${escapeHtml(decision.status)}</div>
                          </div>
                          <div class="artifact-meta">reviewer: ${escapeHtml(reviewer)} · target: ${escapeHtml(targetArtifactId)} · at: ${escapeHtml(decision.createdAt)}</div>
                          <div class="artifact-body">notes: ${escapeHtml(notes)}</div>
                        </article>`;
                    })
                    .join("")}
                </div>`
          }
        </div>
      </section>

      <section class="dashboard-grid section">
        <div class="target-preview">
          <div class="section-head" style="margin:0;">
            <div><span class="eyebrow">Publish</span><h2 style="margin-top:12px;">Resolved Publish Snapshot</h2></div>
            ${
              view.publishSnapshot
                ? `<a class="button ghost" href="${escapeHtml(view.publishSnapshot.targetDetailHref)}">Target Spec</a>`
                : ""
            }
          </div>
          <p class="section-copy">${escapeHtml(dashboardCopy.replay.publishSnapshotSummary)}</p>
          ${
            view.publishSnapshot
              ? `
                <div class="preview-stack">
                  <div class="preview-frame">
                    <span class="meta-label">Target</span>
                    <pre>${escapeHtml(view.publishSnapshot.targetLabel)}</pre>
                  </div>
                  <div class="preview-frame">
                    <span class="meta-label">Resolved Destination</span>
                    <pre>${escapeHtml(view.publishSnapshot.destinationUrl)}</pre>
                  </div>
                  <div class="preview-frame">
                    <span class="meta-label">Title</span>
                    <pre>${escapeHtml(view.publishSnapshot.title)}</pre>
                  </div>
                </div>`
              : `<div class="preview-frame">
                  <span class="meta-label">Status</span>
                  <pre>No resolved publish snapshot is available for this run yet.</pre>
                </div>`
          }
        </div>
        <div class="panel">
          <div class="section-head">
            <div><span class="eyebrow">Payload</span><h2>Resolved Draft Payload</h2></div>
            <p class="section-copy">${escapeHtml(dashboardCopy.replay.payloadSummary)}</p>
          </div>
          ${
            view.publishSnapshot
              ? `
                <div class="detail-grid">
                  <div><span class="meta-label">Prefill Strategy</span><strong>${escapeHtml(view.publishTargetPrefillStrategyLabel)}</strong></div>
                  <div><span class="meta-label">Query Defaults</span><strong>${escapeHtml(view.publishTargetQueryDefaultsLabel)}</strong></div>
                  <div><span class="meta-label">Title Selector</span><strong>${escapeHtml(view.publishSnapshot.titleSelector ?? "not used")}</strong></div>
                  <div><span class="meta-label">Body Selector</span><strong>${escapeHtml(view.publishSnapshot.bodySelector ?? "not used")}</strong></div>
                  <div><span class="meta-label">Run Id Selector</span><strong>${escapeHtml(view.publishSnapshot.runIdSelector ?? "not used")}</strong></div>
                  <div><span class="meta-label">Run Id Value</span><strong>${escapeHtml(view.publishSnapshot.runId)}</strong></div>
                </div>
                <div class="binding-row" style="margin-top:12px;">
                  <span class="meta-label">Body Preview</span>
                  <strong>${escapeHtml(view.publishSnapshot.body)}</strong>
                  <small>Draft body composed from the launch pack and current mode journey.</small>
                </div>`
              : `<div class="empty">当前还没有可解析的 publish snapshot。</div>`
          }
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <div><span class="eyebrow">Lineage</span><h2>Artifact Lineage</h2></div>
          <p class="section-copy">${escapeHtml(dashboardCopy.replay.lineageSummary)}</p>
        </div>
        <div class="lineage-legend">
          <div class="legend-card">
            <span class="meta-label">Run Root</span>
            <strong>${String(rootLineageCount)} artifact${rootLineageCount === 1 ? "" : "s"} start directly from the run.</strong>
          </div>
          <div class="legend-card">
            <span class="meta-label">Relay Node</span>
            <strong>${String(relayLineageCount)} artifact${relayLineageCount === 1 ? "" : "s"} pass work downstream.</strong>
          </div>
          <div class="legend-card">
            <span class="meta-label">Terminal</span>
            <strong>${String(terminalLineageCount)} artifact${terminalLineageCount === 1 ? "" : "s"} close a visible branch.</strong>
          </div>
        </div>
        <div class="lineage-grid">
          ${view.artifactLineage
            .map(
              (artifact) => `
                <article class="lineage-card">
                  <div class="run-top">
                    <div>
                      <span class="badge ${escapeHtml(artifact.status)}">${escapeHtml(artifact.status)}</span>
                      <h3 style="margin-top:10px;">${escapeHtml(artifact.title)}</h3>
                    </div>
                    <span class="button ghost">${escapeHtml(artifact.type)}@v${String(artifact.version)}</span>
                  </div>
                  <p class="summary">${escapeHtml(artifact.relationSummary)}</p>
                  <div class="lineage-meta">
                    <div class="lineage-rail">
                      <span class="meta-label">Incoming</span>
                      <strong>${escapeHtml(artifact.parentLabel)}</strong>
                    </div>
                    <div class="lineage-rail">
                      <span class="meta-label">Outgoing</span>
                      <strong>${escapeHtml(artifact.childLabel)}</strong>
                    </div>
                  </div>
                  <div class="detail-grid">
                    <div><span class="meta-label">Artifact Id</span><strong>${escapeHtml(artifact.id)}</strong></div>
                    <div><span class="meta-label">Producer</span><strong>${escapeHtml(artifact.producer)}</strong></div>
                  </div>
                </article>`,
            )
            .join("")}
        </div>
        ${
          view.artifactEdgeCount > 0
            ? `<div class="artifact-meta" style="margin-top:12px;">declared edges: ${String(view.artifactEdgeCount)}</div>`
            : ""
        }
      </section>

      <section class="section">
        <div class="section-head"><div><span class="eyebrow">Artifacts</span><h2>Artifacts</h2></div></div>
        <div class="stack">
          ${view.artifacts
            .map(
              (artifact) => `
                <article class="artifact">
                  <div class="artifact-top">
                    <div class="artifact-title">${escapeHtml(artifact.type)}@v${artifact.version} · ${escapeHtml(artifact.title)}</div>
                    <div class="badge">${escapeHtml(artifact.status)}</div>
                  </div>
                  <div class="artifact-meta">producer: ${escapeHtml(artifact.producer)} · parents: ${escapeHtml(artifact.parentsLabel)}</div>
                </article>`,
            )
            .join("")}
        </div>
      </section>

      <section class="section">
        <div class="section-head"><div><span class="eyebrow">Timeline</span><h2>Timeline</h2></div></div>
        ${
          input.replay.timeline.length === 0
            ? `<div class="empty">当前 replay 还没有 timeline pulse。</div>`
            : `<div class="timeline-pulse">
                ${input.replay.timeline
                  .map((entry) => {
                    const tone = resolveTimelineTone(entry);

                    return `
                      <article class="timeline-card ${tone}">
                        <div class="timeline-card-top">
                          <span class="timeline-pill">${escapeHtml(resolveTimelineToneLabel(tone))}</span>
                          <small>${escapeHtml(compactTime(entry.at))}</small>
                        </div>
                        <div>
                          <div class="artifact-title">${escapeHtml(entry.summary)}</div>
                          <small>${escapeHtml(entry.actor)}</small>
                        </div>
                      </article>`;
                  })
                  .join("")}
              </div>`
        }
      </section>
    `,
  );
}

export function renderPublishDemoPage(input?: {
  body?: string | undefined;
  runId?: string | undefined;
  title?: string | undefined;
}): string {
  return layout(
    "Kunpeng Publish Demo",
    `
      <section class="hero">
        <div class="hero-grid">
          <div class="hero-copy">
            <span class="eyebrow">Publish Demo</span>
            <h1>Browser-Assisted Publish</h1>
            <p>这是一个更接近真实外站编辑器的本地发布页。Playwright adapter 只做预填，不点最终提交，确保这条链路始终保留人工确认。</p>
            <div class="nav">
              <a class="button" href="/">Back to Dashboard</a>
              <span class="run-readout">Run: ${escapeHtml(input?.runId ?? "manual-preview")}</span>
            </div>
          </div>
          <div class="signal-board">
            <div class="signal-grid">
              <article class="signal-cell accent"><span>Run</span><strong>${escapeHtml(input?.runId ?? "n/a")}</strong></article>
              <article class="signal-cell warning"><span>Action</span><strong>manual</strong></article>
              <article class="signal-cell accent"><span>Submit</span><strong>off</strong></article>
              <article class="signal-cell accent"><span>Mode</span><strong>prefill</strong></article>
            </div>
            <div class="signal-radar"></div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="publish-surface">
          <div class="editor-shell">
            <div class="editor-top">
              <div>
                <span class="eyebrow">Editorial Lane</span>
                <h2 style="margin-top:12px;">Launch Draft Editor</h2>
              </div>
              <span class="status-pill">manual verification lane</span>
            </div>
            <div class="safe-banner">
              <span class="meta-label">Safety Boundary</span>
              <strong>Fields are prefilled for review, but final submission stays entirely manual.</strong>
            </div>
            <form class="workspace-form">
              <label>
                <span class="meta-label">Run Identifier</span>
                <input type="text" name="runId" value="${escapeHtml(input?.runId ?? "")}" placeholder="run id" />
                <span class="field-caption">这个字段保留给本地 sandbox，方便验证 runId 的 selector 注入。</span>
              </label>
              <label>
                <span class="meta-label">Story Title</span>
                <input type="text" name="title" value="${escapeHtml(input?.title ?? "")}" placeholder="draft title" />
                <span class="field-caption">保持主叙事在一行里可读，便于人工确认后再决定是否发布。</span>
              </label>
              <label>
                <span class="meta-label">Narrative Body</span>
                <textarea name="body" placeholder="draft body">${escapeHtml(input?.body ?? "")}</textarea>
                <span class="field-caption">这里模拟真实站点的长文编辑区，adapter 只负责把文案送到这里。</span>
              </label>
              <div class="submission-row">
                <button class="button primary" type="button">Submit Manually</button>
                <span class="button ghost">Prefill only, no auto-submit</span>
              </div>
            </form>
          </div>
          <aside class="inspector-stack">
            <div class="inspector-card">
              <span class="meta-label">Review Signals</span>
              <strong>Operator checks title clarity, body structure, and destination before any final action.</strong>
              <ul>
                <li>hero line should stay legible</li>
                <li>support bullets should preserve rhythm</li>
                <li>run trace must remain visible in review</li>
              </ul>
            </div>
            <div class="story-grid">
              <div class="story-card">
                <span class="meta-label">Selector</span>
                <strong><code>input[name="title"]</code></strong>
              </div>
              <div class="story-card">
                <span class="meta-label">Body Field</span>
                <strong><code>textarea[name="body"]</code></strong>
              </div>
            </div>
            <div class="surface-note">
              <span class="meta-label">Operator Note</span>
              <strong>这个 demo 故意长得像一块真实编辑面，而不是裸表单，方便后续接站点时验证 adapter 的稳定性。</strong>
            </div>
          </aside>
        </div>
      </section>
    `,
  );
}

export function renderPublishStudioPage(input?: {
  body?: string | undefined;
  runId?: string | undefined;
  title?: string | undefined;
}): string {
  return layout(
    "Kunpeng Publish Studio",
    `
      <section class="hero">
        <div class="hero-grid">
          <div class="hero-copy">
            <span class="eyebrow">Publish Studio</span>
            <h1>Structured Draft Studio</h1>
            <p>这是第二种本地 publish target。它更像一个结构化 CMS 工作台，用另一套字段选择器验证多目标预填链路不会依赖单一页面结构。</p>
            <div class="nav">
              <a class="button" href="/">Back to Dashboard</a>
              <span class="run-readout">Run: ${escapeHtml(input?.runId ?? "studio-preview")}</span>
            </div>
          </div>
          <div class="signal-board">
            <div class="signal-grid">
              <article class="signal-cell accent"><span>Run</span><strong>${escapeHtml(input?.runId ?? "n/a")}</strong></article>
              <article class="signal-cell accent"><span>Target</span><strong>studio</strong></article>
              <article class="signal-cell warning"><span>Action</span><strong>manual</strong></article>
              <article class="signal-cell accent"><span>Mode</span><strong>prefill</strong></article>
            </div>
            <div class="signal-radar"></div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="studio-surface">
          <div class="studio-shell">
            <div class="studio-top">
              <div>
                <span class="eyebrow">Studio Schema</span>
                <h2 style="margin-top:12px;">Structured Publishing Workspace</h2>
              </div>
              <span class="status-pill">alternate selector map</span>
            </div>
            <div class="studio-chip-row">
              <span class="studio-chip">headline field</span>
              <span class="studio-chip">content field</span>
            </div>
            <div class="studio-band">
              <span class="meta-label">Why This Exists</span>
              <strong>同一条 Kunpeng 草稿在第二种页面结构里仍能被稳定预填，说明 adapter 依赖的是 target metadata，而不是页面偶然长相。</strong>
            </div>
            <form class="workspace-form studio-grid">
              <label>
                <span class="meta-label">Headline</span>
                <input type="text" data-field="headline" value="${escapeHtml(input?.title ?? "")}" placeholder="structured headline" />
                <span class="field-caption">这里保留 studio target 的 headline selector，不复用 demo 页的 title input。</span>
              </label>
              <label>
                <span class="meta-label">Content Outline</span>
                <textarea data-field="content" placeholder="structured body">${escapeHtml(input?.body ?? "")}</textarea>
                <span class="field-caption">适合承接更紧凑的结构化草稿，所以 copy profile 也与 demo target 不同。</span>
              </label>
              <div class="submission-row">
                <button class="button primary" type="button">Submit Manually</button>
                <span class="button ghost">Alternate selectors, same safe boundary</span>
              </div>
            </form>
          </div>
          <aside class="inspector-stack">
            <div class="inspector-card">
              <span class="meta-label">Schema Inspector</span>
              <strong>Studio target does not expose a runId field, so this page validates a selector map with fewer bindings.</strong>
              <ul>
                <li>headline is required</li>
                <li>content is required</li>
                <li>run id is intentionally absent</li>
              </ul>
            </div>
            <div class="kpi-grid">
              <div class="studio-card">
                <span class="meta-label">Headline Selector</span>
                <strong><code>input[data-field="headline"]</code></strong>
              </div>
              <div class="studio-card">
                <span class="meta-label">Content Selector</span>
                <strong><code>textarea[data-field="content"]</code></strong>
              </div>
            </div>
            <div class="surface-note">
              <span class="meta-label">Studio Policy</span>
              <strong>这里更像 CMS 工作流面板，重点是结构清晰、字段分离和人工确认前的可读性。</strong>
            </div>
          </aside>
        </div>
      </section>
    `,
  );
}
