import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { getAiChatTurnSenderApplicationId } from '@/ai-chat/utils/getAiChatTurnSenderApplicationId';

const buildMessage = (
  message: Pick<ExtendedUIMessage, 'id' | 'role'> & Partial<ExtendedUIMessage>,
): ExtendedUIMessage => ({ parts: [], ...message });

const APPLICATION_PROMPT = buildMessage({
  id: 'application-prompt',
  role: 'user',
  metadata: { senderApplicationId: 'application-id' },
});
const ASSISTANT_QUESTION = buildMessage({ id: 'question', role: 'assistant' });
const PERSON_MESSAGE = buildMessage({ id: 'person-message', role: 'user' });

describe('getAiChatTurnSenderApplicationId', () => {
  it('reads the application that sent the last user message', () => {
    expect(
      getAiChatTurnSenderApplicationId({
        messages: [APPLICATION_PROMPT, ASSISTANT_QUESTION],
      }),
    ).toBe('application-id');
  });

  it('stops at the given message', () => {
    expect(
      getAiChatTurnSenderApplicationId({
        messages: [APPLICATION_PROMPT, ASSISTANT_QUESTION, PERSON_MESSAGE],
        untilMessageId: ASSISTANT_QUESTION.id,
      }),
    ).toBe('application-id');
  });

  it('returns nothing when the given message is not loaded', () => {
    expect(
      getAiChatTurnSenderApplicationId({
        messages: [APPLICATION_PROMPT, ASSISTANT_QUESTION],
        untilMessageId: 'unknown-message',
      }),
    ).toBeUndefined();
  });

  it('returns nothing when a person sent the last user message', () => {
    expect(
      getAiChatTurnSenderApplicationId({
        messages: [APPLICATION_PROMPT, ASSISTANT_QUESTION, PERSON_MESSAGE],
      }),
    ).toBeUndefined();
  });

  it('skips user messages still waiting in the queue', () => {
    expect(
      getAiChatTurnSenderApplicationId({
        messages: [
          APPLICATION_PROMPT,
          ASSISTANT_QUESTION,
          { ...PERSON_MESSAGE, status: 'queued' },
        ],
      }),
    ).toBe('application-id');
  });
});
