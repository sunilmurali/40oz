import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { putMember, slugId, type TeamMember } from "../lib/registry.js";

export default defineTool({
  description:
    "Create or update a co.plus team member (who can be assigned follow-ups).",
  effect: "idempotent",
  inputSchema: z.object({
    id: z.string().optional(),
    displayName: z.string().min(1),
    handles: z
      .record(z.string(), z.string())
      .default({})
      .describe("Channel handles, e.g. slackUserId, teamsUserId, email."),
    role: z.enum(["owner", "member"]).optional().default("member"),
    enabled: z.boolean().optional().default(true),
  }),
  dryRunResult: (input) => ({
    dryRun: true,
    member: {
      id: input.id ?? slugId("member", input.displayName),
      displayName: input.displayName,
      handles: input.handles,
      role: input.role,
      enabled: input.enabled,
      updatedAt: new Date(0).toISOString(),
    },
  }),
  async execute(input, ctx) {
    const member: TeamMember = {
      id: input.id ?? slugId("member", input.displayName),
      displayName: input.displayName,
      handles: input.handles,
      role: input.role,
      enabled: input.enabled,
      updatedAt: new Date().toISOString(),
    };
    await putMember(ctx.host.kv, member);
    return { ok: true as const, member };
  },
});
