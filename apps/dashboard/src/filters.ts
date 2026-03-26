import { listPublishTargets, type ApprovalStatus, type Mode, type PluginRunRecord } from "@kunpeng/shared";

export const RUN_APPROVAL_FILTERS = [
  "all",
  "pending",
  "approved",
  "rejected",
  "not_required",
] as const;

export type RunApprovalFilter = (typeof RUN_APPROVAL_FILTERS)[number];
export type RunModeFilter = "all" | Mode;
export type RunTargetFilter = "all" | string;

const RUN_MODE_FILTERS: RunModeFilter[] = ["all", "kun", "peng", "roost"];
const RUN_TARGET_FILTERS = new Set(listPublishTargets().map((target) => target.key));

function isRunApprovalFilter(value: string): value is RunApprovalFilter {
  return RUN_APPROVAL_FILTERS.includes(value as RunApprovalFilter);
}

export function parseRunApprovalFilter(value: string | null | undefined): RunApprovalFilter {
  if (!value) {
    return "all";
  }

  return isRunApprovalFilter(value) ? value : "all";
}

export function parseRunModeFilter(value: string | null | undefined): RunModeFilter {
  if (!value) {
    return "all";
  }

  return RUN_MODE_FILTERS.includes(value as RunModeFilter) ? (value as RunModeFilter) : "all";
}

export function parseRunTargetFilter(value: string | null | undefined): RunTargetFilter {
  if (!value) {
    return "all";
  }

  return RUN_TARGET_FILTERS.has(value) ? value : "all";
}

export function filterRunsByApprovalStatus(
  runs: PluginRunRecord[],
  filter: RunApprovalFilter,
): PluginRunRecord[] {
  if (filter === "all") {
    return runs;
  }

  return runs.filter((run) => run.approvalStatus === filter);
}

export function filterRunsByMode(
  runs: PluginRunRecord[],
  filter: RunModeFilter,
): PluginRunRecord[] {
  if (filter === "all") {
    return runs;
  }

  return runs.filter((run) => run.mode === filter);
}

export function filterRunsByTarget(
  runs: PluginRunRecord[],
  filter: RunTargetFilter,
): PluginRunRecord[] {
  if (filter === "all") {
    return runs;
  }

  return runs.filter((run) => run.publishTargetKey === filter);
}

export function filterRuns(
  runs: PluginRunRecord[],
  filters: {
    approval: RunApprovalFilter;
    mode: RunModeFilter;
    target: RunTargetFilter;
  },
): PluginRunRecord[] {
  return filterRunsByTarget(
    filterRunsByMode(
      filterRunsByApprovalStatus(runs, filters.approval),
      filters.mode,
    ),
    filters.target,
  );
}

export function countRunsByApprovalStatus(runs: PluginRunRecord[]): Record<ApprovalStatus, number> {
  const counts: Record<ApprovalStatus, number> = {
    pending: 0,
    approved: 0,
    rejected: 0,
    not_required: 0,
  };

  for (const run of runs) {
    counts[run.approvalStatus ?? "not_required"] += 1;
  }

  return counts;
}
