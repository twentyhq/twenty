import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { getAiChatTurnSenderApplicationId } from '@/ai-chat/utils/getAiChatTurnSenderApplicationId';

const buildMessage = ({
  id,
  role,
  turnId,
  senderApplicationId = null,
}: {
  id: string;
  role: ExtendedUIMessage['role'];
  turnId: string;
  senderApplicationId?: string | null;
}): ExtendedUIMessage => ({
  id,
  role,
  parts: [],
  metadata: { turnId, senderApplicationId },
});

const MESSAGES = [
  buildMessage({ id: 'person-prompt', role: 'user', turnId: 'person-turn' }),
  buildMessage({
    id: 'person-reply',
    role: 'assistant',
    turnId: 'person-turn',
  }),
  buildMessage({
    id: 'application-prompt',
    role: 'user',
    turnId: 'application-turn',
    senderApplicationId: 'application-id',
  }),
  buildMessage({
    id: 'application-reply',
    role: 'assistant',
    turnId: 'application-turn',
  }),
];

describe('getAiChatTurnSenderApplicationId', () => {
  it('returns the application that sent the prompt starting the turn', () => {
    expect(
      getAiChatTurnSenderApplicationId({
        messages: MESSAGES,
        turnId: 'application-turn',
      }),
    ).toBe('application-id');
  });

  it('returns null for a turn a person started', () => {
    expect(
      getAiChatTurnSenderApplicationId({
        messages: MESSAGES,
        turnId: 'person-turn',
      }),
    ).toBeNull();
  });

  it('returns null when the turn is unknown', () => {
    expect(
      getAiChatTurnSenderApplicationId({ messages: MESSAGES, turnId: null }),
    ).toBeNull();
  });
});
