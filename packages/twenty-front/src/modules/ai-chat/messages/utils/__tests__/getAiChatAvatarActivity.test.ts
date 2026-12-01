import { type ExtendedUIMessagePart } from 'twenty-shared/ai';

import { getAiChatAvatarActivity } from '@/ai-chat/messages/utils/getAiChatAvatarActivity';

const ACTIVE_TOOL: ExtendedUIMessagePart = {
  type: 'dynamic-tool',
  toolName: 'search',
  toolCallId: 'search-1',
  state: 'input-available',
  input: {},
};
const STREAMING_TEXT: ExtendedUIMessagePart = {
  type: 'text',
  text: 'Here are',
  state: 'streaming',
};

describe('getAiChatAvatarActivity', () => {
  it('gives unfinished tools priority until their results arrive', () => {
    const reply = (parts: ExtendedUIMessagePart[]) =>
      getAiChatAvatarActivity({ parts, isStreaming: true, isHovered: true });

    expect(reply([])).toBe('thinking');
    expect(reply([ACTIVE_TOOL, STREAMING_TEXT])).toBe('working');
    const toolResult = {
      ...ACTIVE_TOOL,
      state: 'output-available',
      output: [],
    } as const;
    expect(reply([toolResult])).toBe('thinking');
    expect(reply([toolResult, STREAMING_TEXT])).toBe('static');
  });

  it('treats a stopped turn with unfinished tools like any historical message', () => {
    const stopped = { parts: [ACTIVE_TOOL], isStreaming: false };

    expect(getAiChatAvatarActivity({ ...stopped, isHovered: false })).toBe(
      'static',
    );
    expect(getAiChatAvatarActivity({ ...stopped, isHovered: true })).toBe(
      'idle',
    );
  });
});
