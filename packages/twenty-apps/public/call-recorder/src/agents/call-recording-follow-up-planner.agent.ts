import { defineAgent } from 'twenty-sdk/define';

import { DEFAULT_CALL_RECORDING_FOLLOW_UP_PLANNER_PROMPT } from 'src/constants/default-call-recording-follow-up-planner-prompt';
import { CALL_RECORDING_FOLLOW_UP_PLANNER_AGENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

// No role on purpose: an agent without one gets no tools, so it can only propose.
export default defineAgent({
  universalIdentifier:
    CALL_RECORDING_FOLLOW_UP_PLANNER_AGENT_UNIVERSAL_IDENTIFIER,
  name: 'call-recording-follow-up-planner',
  label: 'Call Recording Follow-up Planner',
  icon: 'IconCheckbox',
  description:
    'Picks the follow-up actions a call recap proposes to each member, from the transcript and the notes.',
  prompt: DEFAULT_CALL_RECORDING_FOLLOW_UP_PLANNER_PROMPT,
  responseFormat: { type: 'text' },
});
