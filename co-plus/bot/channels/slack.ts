import { slackChannel } from "@grok/agent-sdk/channels/slack";

// Credentials: COPLUS_SLACK_BOT_TOKEN + COPLUS_SLACK_APP_TOKEN
// Mint with: npx @grok/agent-sdk slack create --dir ./co-plus --name "co.plus" --prefix COPLUS
export default slackChannel({
  envPrefix: "COPLUS",
  reply: { mode: "agentic" },
});
