import { getInboxReferencePreviewText } from '@/ai/utils/get-inbox-reference-preview-text.util';

describe('getInboxReferencePreviewText', () => {
  it('reads at most the first 1,000 characters of a long answer', () => {
    expect(
      getInboxReferencePreviewText({
        text: '1. Company: Acme\n'.repeat(2_000),
        assistantDisplayName: 'Scout',
      }),
    ).toBe(`${'1. Company: Acme '.repeat(58)}1. Company: Ac`);
  });
});
