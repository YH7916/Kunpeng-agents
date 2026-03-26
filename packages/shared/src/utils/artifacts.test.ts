import { describe, expect, it } from "vitest";

import type { Artifact } from "../schemas/artifact.js";
import { getLatestArtifact } from "./artifacts.js";

const createdAt = "2026-03-25T00:00:00.000Z";

function artifact(input: Partial<Artifact> & Pick<Artifact, "id" | "type">): Artifact {
  return {
    id: input.id,
    runId: "run_demo",
    type: input.type,
    status: "approved",
    title: input.title ?? input.type,
    payload: input.payload ?? {},
    producer: input.producer ?? "composer",
    parents: input.parents ?? [],
    version: input.version ?? 1,
    createdAt,
    updatedAt: createdAt,
  };
}

describe("getLatestArtifact", () => {
  it("returns the last artifact of the requested type", () => {
    const latest = getLatestArtifact(
      [
        artifact({ id: "artifact_1", type: "brief" }),
        artifact({ id: "artifact_2", type: "launch_pack", version: 1 }),
        artifact({ id: "artifact_3", type: "launch_pack", version: 2 }),
      ],
      "launch_pack",
    );

    expect(latest?.id).toBe("artifact_3");
  });

  it("returns undefined when the type does not exist", () => {
    expect(getLatestArtifact([artifact({ id: "artifact_1", type: "brief" })], "publish_action")).toBeUndefined();
  });
});
