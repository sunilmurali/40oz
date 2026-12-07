import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { getTeamPolicy, listActivities } from "../lib/registry.js";

export default defineTool({
  description:
    "List team activities the owner has defined (what the agent may perform).",
  effect: "read",
  inputSchema: z.object({
    enabledOnly: z.boolean().optional().default(false),
  }),
  async execute({ enabledOnly }, ctx) {
    const team = await getTeamPolicy(ctx.host.kv);
    const activities = await listActivities(ctx.host.kv);
    const filtered = enabledOnly
      ? activities.filter((a) => a.enabled)
      : activities;
    return {
      ownerId: team?.ownerId ?? null,
      count: filtered.length,
      activities: filtered,
    };
  },
});
