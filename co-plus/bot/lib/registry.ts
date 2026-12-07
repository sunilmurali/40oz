import type { HostKvApi, JsonValue } from "@grok/agent-sdk";

export type ConnectionKind = "source" | "destination";
export type ConnectionProvider = "jira" | "slack" | "teams";

export type Connection = {
  id: string;
  kind: ConnectionKind;
  provider: ConnectionProvider;
  label: string;
  /** Opaque config the tools understand (site URL, project key, channel id…). */
  config: Record<string, string>;
  enabled: boolean;
  updatedAt: string;
};

/** An owner-approved agentic activity linking sources → destinations. */
export type Activity = {
  id: string;
  name: string;
  description: string;
  sourceIds: string[];
  destinationIds: string[];
  /** What the agent may do when this activity runs. */
  allowedActions: string[];
  enabled: boolean;
  /** Cursor account / team user id of the owner who approved this activity. */
  ownerId: string;
  updatedAt: string;
};

export type TeamPolicy = {
  /** Only this principal may enable/disable or rewrite activities. */
  ownerId: string;
  updatedAt: string;
};

export type TeamMember = {
  id: string;
  displayName: string;
  /** Slack user id, Teams AAD id, email, etc. */
  handles: Record<string, string>;
  role: "owner" | "member";
  enabled: boolean;
  updatedAt: string;
};

export type FollowUpStatus = "open" | "nudged" | "done" | "cancelled";

/** A tracked ask to a specific teammate (not just a self-reminder). */
export type FollowUp = {
  id: string;
  memberId: string;
  subject: string;
  context: string;
  /** Preferred destination connection for the nudge, if any. */
  destinationId: string | null;
  dueAt: string | null;
  status: FollowUpStatus;
  createdBy: string;
  lastNudgedAt: string | null;
  nudgeCount: number;
  updatedAt: string;
};

const CONNECTIONS_KEY = "coplus:connections";
const ACTIVITIES_KEY = "coplus:activities";
const TEAM_KEY = "coplus:team";
const MEMBERS_KEY = "coplus:members";
const FOLLOWUPS_KEY = "coplus:followups";

function asRecord(value: JsonValue | undefined): Record<string, JsonValue> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, JsonValue>;
  }
  return {};
}

export async function listConnections(kv: HostKvApi): Promise<Connection[]> {
  const bag = asRecord(await kv.get(CONNECTIONS_KEY));
  return Object.values(bag).filter(
    (v): v is Connection =>
      !!v && typeof v === "object" && !Array.isArray(v) && typeof (v as Connection).id === "string",
  ) as Connection[];
}

export async function putConnection(kv: HostKvApi, connection: Connection): Promise<Connection> {
  const bag = asRecord(await kv.get(CONNECTIONS_KEY));
  bag[connection.id] = connection as unknown as JsonValue;
  await kv.put(CONNECTIONS_KEY, bag);
  return connection;
}

export async function listActivities(kv: HostKvApi): Promise<Activity[]> {
  const bag = asRecord(await kv.get(ACTIVITIES_KEY));
  return Object.values(bag).filter(
    (v): v is Activity =>
      !!v && typeof v === "object" && !Array.isArray(v) && typeof (v as Activity).id === "string",
  ) as Activity[];
}

export async function putActivity(kv: HostKvApi, activity: Activity): Promise<Activity> {
  const bag = asRecord(await kv.get(ACTIVITIES_KEY));
  bag[activity.id] = activity as unknown as JsonValue;
  await kv.put(ACTIVITIES_KEY, bag);
  return activity;
}

export async function getTeamPolicy(kv: HostKvApi): Promise<TeamPolicy | undefined> {
  const value = await kv.get(TEAM_KEY);
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const policy = value as TeamPolicy;
  if (typeof policy.ownerId !== "string" || !policy.ownerId) return undefined;
  return policy;
}

export async function putTeamPolicy(kv: HostKvApi, policy: TeamPolicy): Promise<TeamPolicy> {
  await kv.put(TEAM_KEY, policy as unknown as JsonValue);
  return policy;
}

export async function listMembers(kv: HostKvApi): Promise<TeamMember[]> {
  const bag = asRecord(await kv.get(MEMBERS_KEY));
  return Object.values(bag).filter(
    (v): v is TeamMember =>
      !!v && typeof v === "object" && !Array.isArray(v) && typeof (v as TeamMember).id === "string",
  ) as TeamMember[];
}

export async function putMember(kv: HostKvApi, member: TeamMember): Promise<TeamMember> {
  const bag = asRecord(await kv.get(MEMBERS_KEY));
  bag[member.id] = member as unknown as JsonValue;
  await kv.put(MEMBERS_KEY, bag);
  return member;
}

export async function listFollowUps(kv: HostKvApi): Promise<FollowUp[]> {
  const bag = asRecord(await kv.get(FOLLOWUPS_KEY));
  return Object.values(bag).filter(
    (v): v is FollowUp =>
      !!v && typeof v === "object" && !Array.isArray(v) && typeof (v as FollowUp).id === "string",
  ) as FollowUp[];
}

export async function putFollowUp(kv: HostKvApi, followUp: FollowUp): Promise<FollowUp> {
  const bag = asRecord(await kv.get(FOLLOWUPS_KEY));
  bag[followUp.id] = followUp as unknown as JsonValue;
  await kv.put(FOLLOWUPS_KEY, bag);
  return followUp;
}

export function slugId(prefix: string, label: string): string {
  const base = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `${prefix}-${base || "item"}`;
}
