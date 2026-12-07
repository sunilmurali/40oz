import { teamsChannel } from "@grok/agent-sdk/channels/teams";

// Credentials: COPLUS_TEAMS_APP_ID / COPLUS_TEAMS_APP_PASSWORD / COPLUS_TEAMS_TENANT_ID
// Write with: npx @grok/agent-sdk channels teams init --dir ./co-plus --prefix COPLUS ...
export default teamsChannel({
  envPrefix: "COPLUS",
  reply: { mode: "post" },
});
