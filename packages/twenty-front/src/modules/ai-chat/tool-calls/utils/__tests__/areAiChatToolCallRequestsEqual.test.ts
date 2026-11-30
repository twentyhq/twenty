import { type ToolUIPart } from 'ai';

import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
import { areAiChatToolCallRequestsEqual } from '@/ai-chat/tool-calls/utils/areAiChatToolCallRequestsEqual';

const buildPendingRequest = (toolCallId: string): AiChatToolCallRequest => ({
  status: 'pending',
  toolCallId,
  pendingToolCall: {
    toolCallId,
    kind: 'question',
    question: {
      header: 'Plan',
      question: 'Which plan?',
      options: [{ label: 'Pro' }, { label: 'Team' }],
    },
  },
});

const buildToolPart = (toolCallId: string): ToolUIPart => ({
  type: 'tool-ask_question',
  toolCallId,
  state: 'output-available',
  input: {},
  output: { result: { status: 'answered' } },
});

const buildAnsweredRequest = (toolPart: ToolUIPart): AiChatToolCallRequest => ({
  status: 'answered',
  toolCallId: toolPart.toolCallId,
  toolPart,
});

describe('areAiChatToolCallRequestsEqual', () => {
  it('treats requests read again from unchanged parts as equal', () => {
    const answeredToolPart = buildToolPart('call-1');

    expect(
      areAiChatToolCallRequestsEqual(
        [buildAnsweredRequest(answeredToolPart), buildPendingRequest('call-2')],
        [buildAnsweredRequest(answeredToolPart), buildPendingRequest('call-2')],
      ),
    ).toBe(true);
  });

  it('sees a request that was answered', () => {
    expect(
      areAiChatToolCallRequestsEqual(
        [buildPendingRequest('call-1')],
        [buildAnsweredRequest(buildToolPart('call-1'))],
      ),
    ).toBe(false);
  });

  it('sees an answered request whose part changed', () => {
    expect(
      areAiChatToolCallRequestsEqual(
        [buildAnsweredRequest(buildToolPart('call-1'))],
        [buildAnsweredRequest(buildToolPart('call-1'))],
      ),
    ).toBe(false);
  });

  it('sees a request added to or removed from the step', () => {
    expect(
      areAiChatToolCallRequestsEqual(
        [buildPendingRequest('call-1')],
        [buildPendingRequest('call-1'), buildPendingRequest('call-2')],
      ),
    ).toBe(false);
  });
});
