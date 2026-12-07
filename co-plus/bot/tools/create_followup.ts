import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  listConnections,
  listMembers,
  putFollowUp,
  slugId,
  type FollowUp,
} from "../lib/registry.js";

export default defineTool({
  description:
    "Create a follow-up assigned to a team member. Use this to track asks and nudge people later — not only self-reminders.",
  effect: "write",
  inputSchema: z.object({
    memberId: z.string().min(1),
    subject: z.string().min(1).max(200),
    context: z.string().min(1).max(4000),
    destinationId: z
      .string()
      .optional()
      .describe("Optional Slack/Teams destination used when nudging."),
    dueAt: z
      .string()
      .optional()
      .describe("ISO-8601 due time. Omit when open-ended."),
    createdBy: z.string().min(1),
    id: z.string().optional(),
  }),
  dryRunResult: (input) => ({
    dryRun: true,
    followUp: {
      id: input.id ?? slugId("followup", input.subject),
      memberId: input.memberId,
      subject: input.subject,
      context: input.context,
      destinationId: input.destinationId ?? null,
      dueAt: input.dueAt ?? null,
      status: "open" as const,
      createdBy: input.createdBy,
      lastNudgedAt: null,
      nudgeCount: 0,
      updatedAt: new Date(0).toISOString(),
    },
  }),
  async execute(input, ctx) {
    const members = await listMembers(ctx.host.kv);
    const member = members.find((m) => m.id === input.memberId);
    if (!member || !member.enabled) {
      return {
        ok: false as const,
        error: `Unknown or disabled member: ${input.memberId}`,
      };
    }

    if (input.destinationId) {
      const connections = await listConnections(ctx.host.kv);
      const dest = connections.find(
        (c) =>
          c.id === input.destinationId &&
          c.kind === "destination" &&
          c.enabled,
      );
      if (!dest) {
        return {
          ok: false as const,
          error: `Unknown destination: ${input.destinationId}`,
        };
      }
    }

    const followUp: FollowUp = {
      id: input.id ?? slugId("followup", input.subject),
      memberId: input.memberId,
      subject: input.subject,
      context: input.context,
      destinationId: input.destinationId ?? null,
      dueAt: input.dueAt ?? null,
      status: "open",
      createdBy: input.createdBy,
      lastNudgedAt: null,
      nudgeCount: 0,
      updatedAt: new Date().toISOString(),
    };
    await putFollowUp(ctx.host.kv, followUp);
    return { ok: true as const, followUp, member };
  },
});
