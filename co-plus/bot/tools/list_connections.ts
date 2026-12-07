import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { listConnections } from "../lib/registry.js";

export default defineTool({
  description:
    "List registered co.plus data-source and communication connections for this team.",
  effect: "read",
  inputSchema: z.object({
    kind: z.enum(["source", "destination", "all"]).optional().default("all"),
  }),
  async execute({ kind }, ctx) {
    const all = await listConnections(ctx.host.kv);
    const connections =
      kind === "all" ? all : all.filter((c) => c.kind === kind);
    return { count: connections.length, connections };
  },
});
