import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { listConnections } from "../lib/registry.js";

type DeliveryRecord = {
  dedupeKey: string;
  destinationId: string;
  provider: string;
  text: string;
  deliveredAt: string;
  status: "queued" | "posted";
};

export default defineTool({
  description:
    "Deliver a short update to a Slack or Teams destination connection. Idempotent on dedupeKey.",
  effect: "idempotent",
  inputSchema: z.object({
    destinationId: z.string().min(1),
    text: z.string().min(1).max(4000),
    dedupeKey: z
      .string()
      .min(1)
      .describe("Stable key so the same event is not posted twice."),
    activityId: z.string().optional(),
  }),
  dryRunResult: ({ destinationId, text, dedupeKey }) => ({
    dryRun: true,
    delivery: {
      dedupeKey,
      destinationId,
      provider: "unknown",
      text,
      deliveredAt: new Date(0).toISOString(),
      status: "queued" as const,
    },
  }),
  async execute({ destinationId, text, dedupeKey, activityId }, ctx) {
    const connections = await listConnections(ctx.host.kv);
    const dest = connections.find(
      (c) => c.id === destinationId && c.kind === "destination",
    );
    if (!dest) {
      return { ok: false as const, error: `Unknown destination: ${destinationId}` };
    }
    if (!dest.enabled) {
      return { ok: false as const, error: `Destination ${destinationId} is disabled.` };
    }
    if (dest.provider !== "slack" && dest.provider !== "teams") {
      return {
        ok: false as const,
        error: `Destination provider ${dest.provider} cannot receive updates.`,
      };
    }

    const dedupeStoreKey = `coplus:delivery:${dedupeKey}`;
    const prior = await ctx.host.kv.get(dedupeStoreKey);
    if (prior) {
      return {
        ok: true as const,
        duplicate: true as const,
        delivery: prior as DeliveryRecord,
      };
    }

    // Queue the outbound message. Live Slack/Teams posting uses the channel
    // apps once COPLUS_SLACK_* / COPLUS_TEAMS_* credentials are configured.
    const delivery: DeliveryRecord = {
      dedupeKey,
      destinationId,
      provider: dest.provider,
      text,
      deliveredAt: new Date().toISOString(),
      status: "queued",
    };
    await ctx.host.kv.put(dedupeStoreKey, delivery);
    await ctx.host.kv.put(`coplus:outbox:${dest.provider}:${Date.now()}`, {
      ...delivery,
      activityId: activityId ?? null,
      channelId: dest.config.channelId ?? null,
      teamId: dest.config.teamId ?? null,
    });

    return {
      ok: true as const,
      duplicate: false as const,
      delivery,
      note: "Queued for the configured Slack/Teams channel app.",
    };
  },
});
