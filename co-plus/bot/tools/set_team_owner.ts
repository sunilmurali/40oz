import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { getTeamPolicy, putTeamPolicy } from "../lib/registry.js";

export default defineTool({
  description:
    "Set or claim the co.plus team owner. Only the current owner may transfer ownership; an empty team accepts the first claim.",
  effect: "idempotent",
  inputSchema: z.object({
    ownerId: z
      .string()
      .min(1)
      .describe("Stable principal id for the team owner (email or user id)."),
    actorId: z
      .string()
      .min(1)
      .describe("Who is performing this change (must match owner when transferring)."),
  }),
  dryRunResult: ({ ownerId }) => ({
    dryRun: true,
    team: { ownerId, updatedAt: new Date(0).toISOString() },
  }),
  async execute({ ownerId, actorId }, ctx) {
    const existing = await getTeamPolicy(ctx.host.kv);
    if (existing && existing.ownerId !== actorId) {
      return {
        ok: false as const,
        error: "Only the current team owner can transfer ownership.",
        ownerId: existing.ownerId,
      };
    }
    const team = await putTeamPolicy(ctx.host.kv, {
      ownerId,
      updatedAt: new Date().toISOString(),
    });
    return { ok: true as const, team };
  },
});
