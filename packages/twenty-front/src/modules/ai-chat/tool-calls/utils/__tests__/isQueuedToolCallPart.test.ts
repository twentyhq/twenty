import { type ExtendedUIMessagePart } from 'twenty-shared/ai';

import { isQueuedToolCallPart } from '@/ai-chat/tool-calls/utils/isQueuedToolCallPart';

const proposeToolCallPart = (status: string): ExtendedUIMessagePart => ({
  type: 'tool-propose_tool_call',
  toolCallId: 'call-1',
  state: 'output-available',
  input: {},
  output: { success: true, result: { status } },
});

const STREAMING_PART: ExtendedUIMessagePart = {
  type: 'tool-propose_tool_call',
  toolCallId: 'call-1',
  state: 'input-available',
  input: {},
};

const TEXT_PART: ExtendedUIMessagePart = { type: 'text', text: 'Done' };

describe('isQueuedToolCallPart', () => {
  it('reads an approved call waiting on the rest of its step', () => {
    expect(isQueuedToolCallPart(proposeToolCallPart('queued'))).toBe(true);
  });

  it.each<[string, ExtendedUIMessagePart]>([
    ['a call still waiting on an answer', proposeToolCallPart('pending')],
    ['a call that already ran', proposeToolCallPart('approved')],
    ['a call still streaming', STREAMING_PART],
    ['a text part', TEXT_PART],
  ])('ignores %s', (_description, part) => {
    expect(isQueuedToolCallPart(part)).toBe(false);
  });
});
