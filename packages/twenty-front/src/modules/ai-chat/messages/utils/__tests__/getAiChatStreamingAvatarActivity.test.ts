import { type ExtendedUIMessagePart } from 'twenty-shared/ai';

import { getAiChatStreamingAvatarActivity } from '@/ai-chat/messages/utils/getAiChatStreamingAvatarActivity';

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

describe('getAiChatStreamingAvatarActivity', () => {
  it('gives unfinished tools priority until their results arrive', () => {
    expect(getAiChatStreamingAvatarActivity([])).toBe('busy');
    expect(
      getAiChatStreamingAvatarActivity([ACTIVE_TOOL, STREAMING_TEXT]),
    ).toBe('busy');
    const toolResult = {
      ...ACTIVE_TOOL,
      state: 'output-available',
      output: [],
    } as const;
    expect(getAiChatStreamingAvatarActivity([toolResult])).toBe('busy');
    expect(getAiChatStreamingAvatarActivity([toolResult, STREAMING_TEXT])).toBe(
      'static',
    );
  });
});
