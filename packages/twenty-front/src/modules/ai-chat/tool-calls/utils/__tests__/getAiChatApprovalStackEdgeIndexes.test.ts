import { getAiChatApprovalStackEdgeIndexes } from '@/ai-chat/tool-calls/utils/getAiChatApprovalStackEdgeIndexes';

const FOURTEEN_PENDING_INDEXES = Array.from(
  { length: 14 },
  (_, index) => index + 1,
);

describe('getAiChatApprovalStackEdgeIndexes', () => {
  it('shows at most nine edges', () => {
    expect(
      getAiChatApprovalStackEdgeIndexes({
        pendingIndexes: FOURTEEN_PENDING_INDEXES,
        grabbedIndex: undefined,
      }),
    ).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('keeps a held card past the limit on the back edge', () => {
    expect(
      getAiChatApprovalStackEdgeIndexes({
        pendingIndexes: FOURTEEN_PENDING_INDEXES,
        grabbedIndex: 12,
      }),
    ).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 12]);
  });

  it('leaves the edges alone when the held card is already visible', () => {
    expect(
      getAiChatApprovalStackEdgeIndexes({
        pendingIndexes: FOURTEEN_PENDING_INDEXES,
        grabbedIndex: 3,
      }),
    ).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});
