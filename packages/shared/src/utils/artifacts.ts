import type { Artifact } from "../schemas/artifact.js";

export function getLatestArtifact(
  artifacts: Artifact[],
  type: Artifact["type"],
): Artifact | undefined {
  return artifacts.filter((artifact) => artifact.type === type).at(-1);
}
