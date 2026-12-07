import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  model: {
    id: "grok-4.7",
    params: [
      { id: "reasoning_effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
  // Assistant reach-back: wake this conversation later. Member follow-ups use create_followup/nudge_followup.
  builtinTools: { reminders: true },
});

