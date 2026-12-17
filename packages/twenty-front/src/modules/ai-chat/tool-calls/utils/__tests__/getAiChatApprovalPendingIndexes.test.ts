import { getAiChatApprovalPendingIndexes } from '@/ai-chat/tool-calls/utils/getAiChatApprovalPendingIndexes';

const PENDING = { isPending: true };
const ANSWERED = { isPending: false };

describe('getAiChatApprovalPendingIndexes', () => {
  it('lists the other pending cards starting after the active one', () => {
    expect(
      getAiChatApprovalPendingIndexes({
        activeIndex: 2,
        cards: [PENDING, PENDING, PENDING, PENDING],
      }),
    ).toEqual([3, 0, 1]);
  });

  it('skips answered cards', () => {
    expect(
      getAiChatApprovalPendingIndexes({
        activeIndex: 0,
        cards: [PENDING, ANSWERED, PENDING, ANSWERED],
      }),
    ).toEqual([2]);
  });

  it('returns nothing for a single card', () => {
    expect(
      getAiChatApprovalPendingIndexes({ activeIndex: 0, cards: [PENDING] }),
    ).toEqual([]);
  });
});
