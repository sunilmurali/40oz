import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { putConnection, slugId, type Connection } from "../lib/registry.js";

export default defineTool({
  description:
    "Create or update a co.plus connection (Jira source, or Slack/Teams destination).",
  effect: "idempotent",
  inputSchema: z.object({
    id: z.string().optional(),
    kind: z.enum(["source", "destination"]),
    provider: z.enum(["jira", "slack", "teams"]),
    label: z.string().min(1),
    config: z.record(z.string(), z.string()).default({}),
    enabled: z.boolean().optional().default(true),
  }),
  dryRunResult: (input) => ({
    dryRun: true,
    connection: {
      id: input.id ?? slugId(input.provider, input.label),
      ...input,
      updatedAt: new Date(0).toISOString(),
    },
  }),
  async execute(input, ctx) {
    if (input.kind === "source" && input.provider !== "jira") {
      return {
        ok: false as const,
        error: "Sources currently support provider=jira only.",
      };
    }
    if (input.kind === "destination" && input.provider === "jira") {
      return {
        ok: false as const,
        error: "Destinations support provider=slack or teams.",
      };
    }

    const connection: Connection = {
      id: input.id ?? slugId(input.provider, input.label),
      kind: input.kind,
      provider: input.provider,
      label: input.label,
      config: input.config,
      enabled: input.enabled,
      updatedAt: new Date().toISOString(),
    };
    await putConnection(ctx.host.kv, connection);
    return { ok: true as const, connection };
  },
});
