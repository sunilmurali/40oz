---
description: Assign and nudge follow-ups to team members (not just self-reminders).
---

# Member follow-ups

co.plus can chase **other teammates**, not only wake the current chat.

## Flow

1. Ensure the person exists: `list_members` → `upsert_member` if needed
   (store `slackUserId` / `teamsUserId` / `email` in `handles`).
2. `create_followup` with a clear subject, context, optional `dueAt`, and
   optional `destinationId` for where the nudge should land.
3. When it is time to chase: `nudge_followup` (idempotent per nudge count).
4. When resolved: `update_followup` with `status: "done"`.

## Vs reminders

| | Reminders | Member follow-ups |
| --- | --- | --- |
| Who | This conversation (you) | A teammate |
| Tool family | `reminders_*` | `create_followup` / `nudge_followup` / … |
| Typical use | Re-check state later | Ask someone for an answer/action |

Use a reminder to wake yourself, then `nudge_followup` if the teammate is
still outstanding.
