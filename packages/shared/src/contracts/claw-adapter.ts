import { z } from "zod";

export const externalClawRuntimeSchema = z.enum([
  "kunpeng-native",
  "zeroclaw",
  "openclaw",
  "nanobot",
  "generic",
]);

export const externalClawTransportSchema = z.enum([
  "embedded",
  "websocket",
  "bridge-ws",
  "mcp",
  "stdio",
  "http",
]);

export const externalClawDescriptorSchema = z.object({
  runtime: externalClawRuntimeSchema,
  transport: externalClawTransportSchema,
  endpoint: z.string().min(1).optional(),
  labels: z.array(z.string().min(1)).default([]),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export const externalClawRegistrationSchema = externalClawDescriptorSchema.extend({
  id: z.string().min(1),
  canProduce: z.array(z.string().min(1)).default([]),
  canConsume: z.array(z.string().min(1)).default([]),
  reliability: z.number().min(0).max(1).default(0.8),
});

export type ExternalClawRuntime = z.infer<typeof externalClawRuntimeSchema>;
export type ExternalClawTransport = z.infer<typeof externalClawTransportSchema>;
export type ExternalClawDescriptor = z.infer<typeof externalClawDescriptorSchema>;
export type ExternalClawRegistration = z.infer<typeof externalClawRegistrationSchema>;
export type ExternalClawRegistrationInput = z.input<typeof externalClawRegistrationSchema>;
