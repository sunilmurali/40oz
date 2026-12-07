---
description: How team owners define and change co.plus activities.
---

# Team activities

co.plus runs in a **team context**. The **team owner** decides which agentic
activities the platform may perform. Other members can chat, inspect
connections, and ask questions; they cannot enable or rewrite activities.

## Setup order

1. `set_team_owner` — claim ownership (`ownerId` = `actorId`) if none exists.
2. `upsert_connection` — register Jira sources and Slack/Teams destinations.
3. `upsert_activity` — owner-only: name the process, link connection ids, set
   `allowedActions`, and `enabled`.
4. `list_activities` — confirm what is live.

## Rules

- Refuse activity edits when `actorId` is not the owner; explain who owns the team.
- Do not run actions outside an activity's `allowedActions` when executing that activity.
- Schedules only run **enabled** owner-defined activities.
- Reach-back reminders are conversational; they do not bypass owner activity gates for channel posts.
