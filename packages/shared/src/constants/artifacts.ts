export const ARTIFACT_TYPES = [
  "idea",
  "brief",
  "spec",
  "task",
  "draft",
  "critique",
  "decision",
  "launch_pack",
  "publish_action",
  "run_summary",
] as const;

export const ARTIFACT_STATUSES = [
  "created",
  "in_progress",
  "blocked",
  "review_required",
  "approved",
  "rejected",
  "archived",
] as const;

export const WORKFLOW_SEQUENCE = [
  "idea",
  "brief",
  "spec",
  "critique",
  "launch_pack",
  "publish_action",
  "run_summary",
] as const;

export type ArtifactType = (typeof ARTIFACT_TYPES)[number];
export type ArtifactStatus = (typeof ARTIFACT_STATUSES)[number];

