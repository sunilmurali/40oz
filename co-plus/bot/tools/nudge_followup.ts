import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  listConnections,
  listFollowUps,
  listMembers,
  putFollowUp,
} from "../lib/registry.js";

export default defineTool({
  description:
    "Nudge a team member about an open follow-up via their destination (or queue a DM-style outbox item).",
  effect: "idempotent",
  inputSchema: z.object({
    id: z.string().min(1),
    note: z.string().max(1000).optional(),
    dedupeKey: z
      .string()
      .optional()
      .describe("Optional; defaults to followup id + nudge count."),
  }),
  dryRunResult: ({ id, note }) => ({
    dryRun: true,
    id,
    note: note ?? null,
    status: "nudged" as const,
  }),
  async execute({ id, note, dedupeKey }, ctx) {
    const items = await listFollowUps(ctx.host.kv);
    const followUp = items.find((f) => f.id === id);
    if (!followUp) {
      return { ok: false as const, error: `Unknown follow-up: ${id}` };
    }
    if (followUp.status === "done" || followUp.status === "cancelled") {
      return {
        ok: false as const,
        error: `Follow-up ${id} is ${followUp.status}; reopen it first.`,
      };
    }

    const members = await listMembers(ctx.host.kv);
    const member = members.find((m) => m.id === followUp.memberId);
    if (!member || !member.enabled) {
      return {
        ok: false as const,
        error: `Member ${followUp.memberId} is missing or disabled.`,
      };
    }

    const destinationId = followUp.destinationId;
    let destinationLabel: string | null = null;
    if (destinationId) {
      const connections = await listConnections(ctx.host.kv);
      const dest = connections.find(
        (c) => c.id === destinationId && c.kind === "destination",
      );
      destinationLabel = dest?.label ?? destinationId;
      if (!dest || !dest.enabled) {
        return {
          ok: false as const,
          error: `Destination ${destinationId} is missing or disabled.`,
        };
      }
    }

    const nextCount = followUp.nudgeCount + 1;
    const key = dedupeKey ?? `followup:${followUp.id}:nudge:${nextCount}`;
    const prior = await ctx.host.kv.get(`coplus:delivery:${key}`);
    if (prior) {
      return { ok: true as const, duplicate: true as const, delivery: prior };
    }

    const text = [
      `Follow-up for ${member.displayName}: ${followUp.subject}`,
      followUp.context,
      note ? `Note: ${note}` : null,
      followUp.dueAt ? `Due: ${followUp.dueAt}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    const delivery = {
      dedupeKey: key,
      kind: "member_followup",
      followUpId: followUp.id,
      memberId: member.id,
      handles: member.handles,
      destinationId,
      destinationLabel,
      text,
      deliveredAt: new Date().toISOString(),
      status: "queued" as const,
    };
    await ctx.host.kv.put(`coplus:delivery:${key}`, delivery);
    await ctx.host.kv.put(`coplus:outbox:followup:${Date.now()}`, delivery);

    const updated = await putFollowUp(ctx.host.kv, {
      ...followUp,
      status: "nudged",
      nudgeCount: nextCount,
      lastNudgedAt: delivery.deliveredAt,
      updatedAt: delivery.deliveredAt,
    });

    return {
      ok: true as const,
      duplicate: false as const,
      followUp: updated,
      delivery,
      note: "Queued nudge for the member via the configured destination/handles.",
    };
  },
});
