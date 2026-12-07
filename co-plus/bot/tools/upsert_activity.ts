import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  getTeamPolicy,
  listConnections,
  putActivity,
  slugId,
  type Activity,
} from "../lib/registry.js";

export default defineTool({
  description:
    "Create or update a team activity. Only the team owner may define which agentic activities run.",
  effect: "idempotent",
  inputSchema: z.object({
    id: z.string().optional(),
    name: z.string().min(1),
    description: z.string().min(1),
    sourceIds: z.array(z.string()).default([]),
    destinationIds: z.array(z.string()).default([]),
    allowedActions: z
      .array(z.string())
      .default(["query_source", "deliver_update"])
      .describe("Actions this activity may perform when it runs."),
    enabled: z.boolean().optional().default(true),
    actorId: z
      .string()
      .min(1)
      .describe("Caller principal; must be the team owner."),
  }),
  dryRunResult: (input) => ({
    dryRun: true,
    activity: {
      id: input.id ?? slugId("activity", input.name),
      name: input.name,
      description: input.description,
      sourceIds: input.sourceIds,
      destinationIds: input.destinationIds,
      allowedActions: input.allowedActions,
      enabled: input.enabled,
      ownerId: input.actorId,
      updatedAt: new Date(0).toISOString(),
    },
  }),
  async execute(input, ctx) {
    const team = await getTeamPolicy(ctx.host.kv);
    if (!team) {
      return {
        ok: false as const,
        error: "No team owner yet. Call set_team_owner first.",
      };
    }
    if (team.ownerId !== input.actorId) {
      return {
        ok: false as const,
        error: "Only the team owner can decide which activities to perform.",
        ownerId: team.ownerId,
      };
    }

    const connections = await listConnections(ctx.host.kv);
    const byId = new Map(connections.map((c) => [c.id, c]));
    for (const id of input.sourceIds) {
      const c = byId.get(id);
      if (!c || c.kind !== "source") {
        return { ok: false as const, error: `Unknown source connection: ${id}` };
      }
    }
    for (const id of input.destinationIds) {
      const c = byId.get(id);
      if (!c || c.kind !== "destination") {
        return {
          ok: false as const,
          error: `Unknown destination connection: ${id}`,
        };
      }
    }

    const activity: Activity = {
      id: input.id ?? slugId("activity", input.name),
      name: input.name,
      description: input.description,
      sourceIds: input.sourceIds,
      destinationIds: input.destinationIds,
      allowedActions: input.allowedActions,
      enabled: input.enabled,
      ownerId: team.ownerId,
      updatedAt: new Date().toISOString(),
    };
    await putActivity(ctx.host.kv, activity);
    return { ok: true as const, activity };
  },
});
