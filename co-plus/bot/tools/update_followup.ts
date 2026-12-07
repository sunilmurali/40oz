import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { listFollowUps, putFollowUp } from "../lib/registry.js";

export default defineTool({
  description:
    "Mark a team-member follow-up done or cancelled, or refresh its due time.",
  effect: "idempotent",
  inputSchema: z.object({
    id: z.string().min(1),
    status: z.enum(["done", "cancelled", "open"]).optional(),
    dueAt: z.string().nullable().optional(),
  }),
  dryRunResult: ({ id, status, dueAt }) => ({
    dryRun: true,
    id,
    status: status ?? "unchanged",
    dueAt: dueAt === undefined ? "unchanged" : dueAt,
  }),
  async execute({ id, status, dueAt }, ctx) {
    const items = await listFollowUps(ctx.host.kv);
    const current = items.find((f) => f.id === id);
    if (!current) {
      return { ok: false as const, error: `Unknown follow-up: ${id}` };
    }
    const next = {
      ...current,
      status: status ?? current.status,
      dueAt: dueAt === undefined ? current.dueAt : dueAt,
      updatedAt: new Date().toISOString(),
    };
    await putFollowUp(ctx.host.kv, next);
    return { ok: true as const, followUp: next };
  },
});
