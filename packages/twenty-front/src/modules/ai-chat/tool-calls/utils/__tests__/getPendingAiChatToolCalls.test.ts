import { type ExtendedUIMessagePart } from 'twenty-shared/ai';

import { getPendingAiChatToolCalls } from '@/ai-chat/tool-calls/utils/getPendingAiChatToolCalls';

const QUESTION = {
  question: 'Which plan?',
  options: [{ label: 'Pro' }, { label: 'Team' }],
};

const askQuestionPart = ({
  toolCallId,
  status = 'pending',
}: {
  toolCallId: string;
  status?: string;
}): ExtendedUIMessagePart => ({
  type: 'tool-ask_question',
  toolCallId,
  state: 'output-available',
  input: QUESTION,
  output: { success: true, result: { status } },
});

describe('getPendingAiChatToolCalls', () => {
  it('returns the pending calls of every message in order', () => {
    expect(
      getPendingAiChatToolCalls([
        {
          id: 'head',
          role: 'assistant',
          parts: [
            askQuestionPart({ toolCallId: 'answered', status: 'answered' }),
            askQuestionPart({ toolCallId: 'first' }),
          ],
        },
        {
          id: 'resumed',
          role: 'assistant',
          parts: [askQuestionPart({ toolCallId: 'second' })],
        },
      ]).map(({ toolCallId }) => toolCallId),
    ).toEqual(['first', 'second']);
  });
});
