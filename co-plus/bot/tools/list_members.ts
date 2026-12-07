import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { listMembers } from "../lib/registry.js";

export default defineTool({
  description: "List co.plus team members available for follow-ups.",
  effect: "read",
  inputSchema: z.object({
    enabledOnly: z.boolean().optional().default(true),
  }),
  async execute({ enabledOnly }, ctx) {
    const members = await listMembers(ctx.host.kv);
    const filtered = enabledOnly ? members.filter((m) => m.enabled) : members;
    return { count: filtered.length, members: filtered };
  },
});
