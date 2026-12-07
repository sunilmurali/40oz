import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Owner can claim the team and list activities.",
  async test(t) {
    await t.send(
      'Call set_team_owner with ownerId "owner@co.plus" and actorId "owner@co.plus", then call list_activities.',
    );
    t.succeeded();
    t.calledTool("set_team_owner");
    t.calledTool("list_activities");
  },
});
