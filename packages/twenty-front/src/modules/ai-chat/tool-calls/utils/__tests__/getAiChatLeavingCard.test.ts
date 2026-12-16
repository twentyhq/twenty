import { ANIMATION } from 'twenty-ui/theme';

import { getAiChatLeavingCard } from '@/ai-chat/tool-calls/utils/getAiChatLeavingCard';

describe('getAiChatLeavingCard', () => {
  const previous = { id: 'first', startedAt: 50 };
  const fadeBoundary = previous.startedAt + ANIMATION.duration.fast * 1000;

  it('starts a transition from the current card', () => {
    expect(
      getAiChatLeavingCard({
        previous: undefined,
        activeCardId: 'first',
        now: 50,
      }),
    ).toEqual(previous);
  });

  it('keeps the original card and start time for rapid navigation', () => {
    expect(
      getAiChatLeavingCard({
        previous,
        activeCardId: 'second',
        now: fadeBoundary - 1,
      }),
    ).toEqual(previous);
  });

  it('uses the intermediate card once the fast transition ends', () => {
    expect(
      getAiChatLeavingCard({
        previous,
        activeCardId: 'second',
        now: fadeBoundary,
      }),
    ).toEqual({ id: 'second', startedAt: fadeBoundary });
  });
});
