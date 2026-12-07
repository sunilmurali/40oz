import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { listFollowUps, listMembers } from "../lib/registry.js";

export default defineTool({
  description:
    "List follow-ups with team members. Filter by status or member.",
  effect: "read",
  inputSchema: z.object({
    status: z
      .enum(["open", "nudged", "done", "cancelled", "active", "all"])
      .optional()
      .default("active"),
    memberId: z.string().optional(),
  }),
  async execute({ status, memberId }, ctx) {
    const members = await listMembers(ctx.host.kv);
    const byId = new Map(members.map((m) => [m.id, m]));
    let items = await listFollowUps(ctx.host.kv);
    if (memberId) items = items.filter((f) => f.memberId === memberId);
    if (status === "active") {
      items = items.filter((f) => f.status === "open" || f.status === "nudged");
    } else if (status !== "all") {
      items = items.filter((f) => f.status === status);
    }
    return {
      count: items.length,
      followUps: items.map((f) => ({
        ...f,
        memberName: byId.get(f.memberId)?.displayName ?? null,
      })),
    };
  },
});
