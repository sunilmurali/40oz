---
cron: "*/30 * * * *"
---

You are running a co.plus scheduled check for this team.

1. Call `list_activities` with enabledOnly=true.
2. For each enabled activity, stay inside its `allowedActions` and linked connections.
3. Use `query_jira` on linked sources when `query_source` / querying is allowed.
4. Only call `deliver_update` when the activity allows delivery and the change is worth posting. Use a stable dedupeKey per issue+status (or similar).
5. Call `list_followups` with status=active. For any past-due open/nudged items, call `nudge_followup` once (do not spam).
6. If nothing material changed, do not post. Summarize what you checked in your final reply.

Team owners define activities — do not invent new ones on a schedule fire.

