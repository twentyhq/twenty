import { getAiChatApprovalBackCardCount } from '@/ai-chat/tool-calls/utils/getAiChatApprovalBackCardCount';

describe('getAiChatApprovalBackCardCount', () => {
  it('counts the pending cards behind the active one', () => {
    expect(
      getAiChatApprovalBackCardCount({
        activeIndex: 1,
        cards: [
          { status: 'pending' },
          { status: 'pending' },
          { status: 'pending' },
        ],
      }),
    ).toBe(2);
  });

  it('leaves answered cards out of the pile', () => {
    expect(
      getAiChatApprovalBackCardCount({
        activeIndex: 0,
        cards: [
          { status: 'pending' },
          { status: 'answered' },
          { status: 'pending' },
          { status: 'success' },
        ],
      }),
    ).toBe(1);
  });

  it('counts every pending card while an answered one is shown', () => {
    expect(
      getAiChatApprovalBackCardCount({
        activeIndex: 0,
        cards: [{ status: 'answered' }, { status: 'pending' }],
      }),
    ).toBe(1);
  });
});
