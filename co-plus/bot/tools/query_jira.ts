import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { listConnections } from "../lib/registry.js";

type JiraIssue = {
  key: string;
  summary: string;
  status: string;
  updated: string;
  assignee: string | null;
  priority: string | null;
  url: string | null;
};

function fixtureIssues(projectKey: string): JiraIssue[] {
  const now = new Date().toISOString();
  return [
    {
      key: `${projectKey}-101`,
      summary: "Checkout fails for guest cart",
      status: "In Progress",
      updated: now,
      assignee: "alex",
      priority: "High",
      url: null,
    },
    {
      key: `${projectKey}-98`,
      summary: "Add webhook retry metrics",
      status: "To Do",
      updated: now,
      assignee: null,
      priority: "Medium",
      url: null,
    },
  ];
}

async function fetchJiraIssues(args: {
  baseUrl: string;
  email: string;
  apiToken: string;
  jql: string;
  limit: number;
}): Promise<JiraIssue[]> {
  const url = new URL("/rest/api/3/search", args.baseUrl.replace(/\/$/, ""));
  url.searchParams.set("jql", args.jql);
  url.searchParams.set("maxResults", String(args.limit));
  url.searchParams.set("fields", "summary,status,updated,assignee,priority");

  const auth = Buffer.from(`${args.email}:${args.apiToken}`).toString("base64");
  const res = await fetch(url, {
    headers: {
      authorization: `Basic ${auth}`,
      accept: "application/json",
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Jira HTTP ${res.status}: ${body.slice(0, 400)}`);
  }
  const data = (await res.json()) as {
    issues?: Array<{
      key: string;
      fields?: {
        summary?: string;
        status?: { name?: string };
        updated?: string;
        assignee?: { displayName?: string } | null;
        priority?: { name?: string } | null;
      };
    }>;
  };
  return (data.issues ?? []).map((issue) => ({
    key: issue.key,
    summary: issue.fields?.summary ?? "",
    status: issue.fields?.status?.name ?? "Unknown",
    updated: issue.fields?.updated ?? "",
    assignee: issue.fields?.assignee?.displayName ?? null,
    priority: issue.fields?.priority?.name ?? null,
    url: `${args.baseUrl.replace(/\/$/, "")}/browse/${issue.key}`,
  }));
}

export default defineTool({
  description:
    "Query issues from a Jira source connection. Uses live Jira when JIRA_EMAIL + JIRA_API_TOKEN are set; otherwise returns fixtures for the connection's project.",
  effect: "read",
  inputSchema: z.object({
    connectionId: z.string().min(1),
    jql: z.string().optional(),
    limit: z.number().int().min(1).max(50).optional().default(10),
  }),
  async execute({ connectionId, jql, limit }, ctx) {
    const connections = await listConnections(ctx.host.kv);
    const source = connections.find(
      (c) => c.id === connectionId && c.kind === "source" && c.provider === "jira",
    );
    if (!source) {
      return {
        ok: false as const,
        error: `No enabled Jira source named ${connectionId}.`,
      };
    }
    if (!source.enabled) {
      return { ok: false as const, error: `Source ${connectionId} is disabled.` };
    }

    const projectKey = source.config.projectKey ?? "DEMO";
    const baseUrl = source.config.baseUrl ?? process.env.JIRA_BASE_URL ?? "";
    const resolvedJql =
      jql ?? source.config.jql ?? `project = ${projectKey} ORDER BY updated DESC`;

    const email = process.env.JIRA_EMAIL;
    const apiToken = process.env.JIRA_API_TOKEN;
    if (baseUrl && email && apiToken) {
      const issues = await fetchJiraIssues({
        baseUrl,
        email,
        apiToken,
        jql: resolvedJql,
        limit,
      });
      return {
        ok: true as const,
        mode: "live" as const,
        connectionId,
        jql: resolvedJql,
        issues,
      };
    }

    return {
      ok: true as const,
      mode: "fixture" as const,
      connectionId,
      jql: resolvedJql,
      issues: fixtureIssues(projectKey).slice(0, limit),
      note: "Set JIRA_BASE_URL, JIRA_EMAIL, and JIRA_API_TOKEN for live queries.",
    };
  },
});
