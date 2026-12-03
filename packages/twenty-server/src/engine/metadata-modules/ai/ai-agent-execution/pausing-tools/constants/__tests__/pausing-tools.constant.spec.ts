import { ASK_QUESTIONS_TOOL_NAME, PAUSING_TOOL_NAMES } from 'twenty-shared/ai';

import { PAUSING_TOOLS } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/constants/pausing-tools.constant';

describe('PAUSING_TOOLS', () => {
  it('pauses on every tool the chat treats as waiting on the member, except the retired ask_questions', () => {
    const offeredPausingToolNames = new Set(PAUSING_TOOL_NAMES);

    offeredPausingToolNames.delete(ASK_QUESTIONS_TOOL_NAME);

    expect(new Set(PAUSING_TOOLS.keys())).toEqual(offeredPausingToolNames);
  });
});
