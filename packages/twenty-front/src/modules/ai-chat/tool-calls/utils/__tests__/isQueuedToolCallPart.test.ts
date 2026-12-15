import { type ExtendedUIMessagePart } from 'twenty-shared/ai';

import { isQueuedToolCallPart } from '@/ai-chat/tool-calls/utils/isQueuedToolCallPart';

const toolPart = ({
  toolName,
  status,
}: {
  toolName: string;
  status: string;
}): ExtendedUIMessagePart => ({
  type: `tool-${toolName}`,
  toolCallId: 'call-1',
  state: 'output-available',
  input: {},
  output: { success: true, result: { status } },
});

const proposeToolCallPart = (status: string) =>
  toolPart({ toolName: 'propose_tool_call', status });

const STREAMING_PART: ExtendedUIMessagePart = {
  type: 'tool-propose_tool_call',
  toolCallId: 'call-1',
  state: 'input-streaming',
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
    [
      'another tool reporting a queued status',
      toolPart({ toolName: 'ask_question', status: 'queued' }),
    ],
    ['a call still streaming', STREAMING_PART],
    ['a text part', TEXT_PART],
  ])('ignores %s', (_description, part) => {
    expect(isQueuedToolCallPart(part)).toBe(false);
  });
});
