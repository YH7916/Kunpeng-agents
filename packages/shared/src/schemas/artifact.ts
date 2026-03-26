import { z } from "zod";

import { ACTOR_IDS } from "../constants/agents.js";
import { ARTIFACT_STATUSES, ARTIFACT_TYPES } from "../constants/artifacts.js";

const timestampSchema = z.string().min(1);
const payloadSchema = z.record(z.string(), z.unknown());
const producerSchema = z.enum(ACTOR_IDS);

export const artifactSchema = z.object({
  id: z.string().min(1),
  runId: z.string().min(1),
  type: z.enum(ARTIFACT_TYPES),
  status: z.enum(ARTIFACT_STATUSES),
  title: z.string().min(1),
  payload: payloadSchema,
  producer: producerSchema,
  parents: z.array(z.string().min(1)).default([]),
  version: z.number().int().positive(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});

export const artifactEdgeSchema = z.object({
  id: z.string().min(1),
  runId: z.string().min(1),
  fromArtifactId: z.string().min(1),
  toArtifactId: z.string().min(1),
  edgeType: z.enum(["derives", "blocks", "reviews", "publishes"]),
  createdAt: timestampSchema,
});

export type Artifact = z.infer<typeof artifactSchema>;
export type ArtifactEdge = z.infer<typeof artifactEdgeSchema>;
