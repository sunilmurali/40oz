import { defineConnection } from "@grok/agent-sdk/connections";

// Shared Cursor-account MCP connectors (Jira/Slack/etc. linked in Cursor).
// Shared (not individual) so schedule fires can use connectors without a chat user.
// File must be account.ts — never cursor.ts.
export default defineConnection({
  cursorAccount: true,
  advertiseTools: true,
});
